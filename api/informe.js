// Motor Core de Perfila en Vercel: QA, matriz numérica (calc_engine) y pedidos por capítulo. NO usa IA.
// El navegador pide después cada capítulo a /api/claude (en paralelo, con streaming, sesión y cupo), así
// ninguna función de Vercel espera los 4 capítulos seguidos y no hay timeouts.
//
// POST { accion: 'preparar', proyecto }            → { listo, errores, advertencias, matriz, capitulos:[{capitulo_id, titulo, prompt}] }
// POST { accion: 'ensamblar', proyecto, textos[] } → { markdown, revision, guardado }  (guarda en Supabase si hay tablas)
// POST { accion: 'parametros' }                    → parámetros normativos vigentes
// En 'preparar' y 'ensamblar' se puede mandar `web` (el proyecto tal como lo guarda la app) en vez de `proyecto`:
// core/desde_web.js lo traduce a los datos del motor.
import { proyectoDesdeWeb } from '../core/desde_web.js';
import { prepararInforme, ensamblarInforme } from '../core/llm_writer.js';
import { cargarMasterParams } from '../core/chapter_runner.js';
import { ejecutarEditorCoherencia } from '../core/agents/editor_agent.js';
import { runQATextos } from '../core/qa_validator.js';

export const config = { maxDuration: 30 };

async function usuario(req) {
  const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY;
  const auth = req.headers.authorization || '';
  if (!url || !anon || !auth.startsWith('Bearer ')) return null;
  const r = await fetch(url + '/auth/v1/user', { headers: { apikey: anon, Authorization: auth } });
  return r.ok ? r.json() : null;
}

// Parámetros normativos: los de la tabla `parametros` de Supabase (editable por el administrador sin publicar
// código) y, si la tabla aún no existe o está vacía, los de core/sni_master_params.json.
let cache = null;
async function parametros(req) {
  if (cache && Date.now() - cache.t < 60000) return cache.p;
  let p = null;
  const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY;
  if (url && anon) {
    try {
      const r = await fetch(url + '/rest/v1/parametros?clave=eq.sni_master_params&select=json', {
        headers: { apikey: anon, Authorization: req.headers.authorization },
      });
      if (r.ok) { const f = await r.json(); if (f[0] && f[0].json) p = f[0].json; }
    } catch { /* se usa el archivo */ }
  }
  p = p || cargarMasterParams();
  cache = { t: Date.now(), p };
  return p;
}

async function guardar(req, u, proyecto, prep, markdown, revision) {
  const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY;
  if (!url || !anon) return false;
  const h = { apikey: anon, Authorization: req.headers.authorization };
  const id = crypto.randomUUID();
  const ruta = `${u.id}/${id}.md`;
  const st = await fetch(`${url}/storage/v1/object/informes/${ruta}`, {
    method: 'POST', headers: { ...h, 'Content-Type': 'text/markdown; charset=utf-8' }, body: markdown,
  }).catch(() => null);
  const r = await fetch(url + '/rest/v1/informes', {
    method: 'POST',
    headers: { ...h, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({
      id, proyecto_id: String(proyecto.project_id || ''), nombre: String(proyecto.nombre || ''),
      linea: String(proyecto.linea_financiamiento || ''), estado: revision.aprobado ? 'completo' : 'con_observaciones',
      qa: { advertencias: prep.advertencias || [], editor: revision.hallazgos }, matriz: prep.matriz,
      archivo_md: st && st.ok ? ruta : null,
    }),
  }).catch(() => null);
  return Boolean(r && r.ok) ? id : false;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).end(); return; }
  const u = await usuario(req);
  if (!u) { res.status(401).json({ error: 'Inicia sesión para usar el motor' }); return; }
  const b = req.body || {};
  try {
    const MP = await parametros(req);
    if (b.accion === 'parametros') { res.status(200).json(MP); return; }
    let proyecto = b.proyecto;
    if (b.web) {
      const t = proyectoDesdeWeb(b.web);
      if (!t.ok) { res.status(422).json({ error: t.error }); return; }
      proyecto = t.proyecto;
    }
    if (!proyecto || typeof proyecto !== 'object') { res.status(400).json({ error: 'Falta el proyecto' }); return; }
    const prep = prepararInforme(proyecto, MP);
    if (b.accion === 'ensamblar') {
      if (!prep.listo) { res.status(409).json({ error: 'El proyecto no pasa la QA', errores: prep.errores }); return; }
      const textos = Array.isArray(b.textos) ? b.textos.map((t) => String(t || '')) : [];
      if (textos.length !== prep.capitulos.length) { res.status(400).json({ error: `Se esperaban ${prep.capitulos.length} capítulos` }); return; }
      const markdown = ensamblarInforme(proyecto, prep, textos);
      const revision = ejecutarEditorCoherencia(proyecto, prep.capitulos.map((c, i) => ({ ...c, texto: textos[i] })), prep.matriz);
      const qaT = runQATextos(Object.fromEntries(prep.capitulos.map((c, i) => [c.titulo, textos[i]])), proyecto, prep.matriz);
      if (!qaT.aprobado) { revision.aprobado = false; revision.hallazgos = (revision.hallazgos || []).concat(qaT.errores); }
      const guardado = await guardar(req, u, proyecto, prep, markdown, revision);
      res.status(200).json({ markdown, revision, guardado, matriz: prep.matriz, proyecto });
      return;
    }
    // 'preparar' (por defecto)
    res.status(200).json({
      listo: prep.listo, etapa_detenida: prep.etapa_detenida || null, errores: prep.errores || [],
      advertencias: prep.advertencias || [], ruta_metodologia: prep.ruta_metodologia || null, matriz: prep.matriz,
      capitulos: prep.capitulos || [], proyecto,
    });
  } catch (e) {
    console.error('api/informe', e);
    res.status(500).json({ error: 'Error del motor: ' + String((e && e.message) || e).slice(0, 300) });
  }
}
