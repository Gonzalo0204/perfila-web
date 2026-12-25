// Proxy de Perfila hacia la API de Claude. La clave vive solo en Vercel
// (variable ANTHROPIC_API_KEY). Solo atiende a usuarios con sesión válida de Supabase.
import Anthropic from '@anthropic-ai/sdk';

export const config = { maxDuration: 300 };

const MODELO = process.env.PERFILA_MODEL || 'claude-opus-5-5';
// Revisiones y ajustes mecánicos (auditor, correcciones puntuales, pasada de coherencia) van a un modelo más económico.
// La redacción del documento y el árbol de problemas siguen en Opus. PERFILA_MODEL_REVISION=opus vuelve todo a Opus.
const REVISION = process.env.PERFILA_MODEL_REVISION === 'opus' ? null : (process.env.PERFILA_MODEL_REVISION || 'claude-sonnet-5-5');
const TAREAS = {
  redactar: { model: MODELO },
  arbol: { model: MODELO },
  auditor: { model: REVISION, effort: 'medium' },
  corregir: { model: REVISION, effort: 'medium' },
  coherencia: { model: REVISION, effort: 'low' },
  partidas: { model: REVISION, effort: 'low' }, // lectura de un presupuesto en PDF (app/ppto.js)
};
const CORTE = '\u0001'; // separa la parte común del pedido (se guarda en caché) de la parte propia
const MAX_PROMPT = 400000; // caracteres

async function usuario(req) {
  const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY;
  const auth = req.headers.authorization || '';
  if (!url || !anon || !auth.startsWith('Bearer ')) return null;
  const r = await fetch(url + '/auth/v1/user', { headers: { apikey: anon, Authorization: auth } });
  if (!r.ok) return null;
  return r.json();
}

// Mensaje de error de la API de Anthropic, sin la clave: estado HTTP y texto (por ejemplo, saldo insuficiente o clave inválida).
function detalle(e) {
  const m = (e && e.error && e.error.error && e.error.error.message) || (e && e.message) || String(e);
  return (e && e.status ? e.status + ' ' : '') + String(m).replace(/sk-ant-[\w-]+/g, 'sk-ant-…').slice(0, 300);
}

async function diagnostico() {
  const k = process.env.ANTHROPIC_API_KEY || '';
  const out = { clave: k ? 'termina en …' + k.slice(-4) : 'no configurada', pruebas: [] };
  if (!k) return out;
  const client = new Anthropic();
  for (const tarea of ['redactar', 'auditor']) {
    const t = TAREAS[tarea], model = t.model || MODELO, t0 = Date.now();
    try {
      const msg = await client.beta.messages.create({
        model, max_tokens: 400, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        ...(t.model && t.effort ? { output_config: { effort: t.effort } } : { output_config: { effort: 'low' } }),
        messages: [{ role: 'user', content: 'Responde solo la palabra OK.' }],
      });
      const u = msg.usage || {};
      out.pruebas.push({ tarea, modelo: msg.model || model, ok: true, ms: Date.now() - t0, entrada: u.input_tokens || 0, salida: u.output_tokens || 0, texto: (msg.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('').slice(0, 40) });
    } catch (e) { out.pruebas.push({ tarea, modelo: model, ok: false, ms: Date.now() - t0, error: detalle(e) }); }
  }
  return out;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  if (!process.env.ANTHROPIC_API_KEY) { res.status(503).json({ error: 'Claude no está configurado en el servidor' }); return; }
  const u = await usuario(req);
  if (!u) { res.status(401).json({ error: 'Inicia sesión para usar los agentes' }); return; }
  const rpc = (fn, body) => fetch(process.env.SUPABASE_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST', body: JSON.stringify(body || {}),
    headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: req.headers.authorization, 'Content-Type': 'application/json' },
  });
  // Permiso según el plan de la cuenta (planes.sql). Si esa función aún no existe, el de la cuenta (admin.sql) o el cupo diario simple.
  const texto = (x) => (typeof x === 'string' ? x.slice(0, 100) : '');
  const proyecto = texto(req.body && req.body.proyecto), via = texto(req.body && req.body.via);
  let permiso = await rpc('permiso_ia', { p_proyecto: proyecto, p_via: via }).then(async (r) => (r.ok ? r.json() : r.status === 404 ? null : 'error')).catch(() => 'error');
  const conPlan = permiso !== null;
  if (permiso === null) permiso = await rpc('permiso_llamada').then(async (r) => (r.ok ? r.json() : r.status === 404 ? null : 'error')).catch(() => 'error');
  if (permiso === null) permiso = await rpc('consumir_llamada').then((r) => (r.ok ? r.json() : false)).then((x) => (x === true ? 'ok' : 'limite')).catch(() => 'error');
  const NO = {
    suspendido: [403, 'Tu cuenta está suspendida. Escribe al administrador de Perfila.'],
    vencido: [402, 'Tu plan o tu prueba gratis venció. Renuévalo para seguir usando la IA. El modo manual sigue disponible.'],
    cupo: [402, 'Ya usaste todos los preinversionales con IA de tu plan. Los proyectos que ya empezaste siguen disponibles y el modo manual no tiene límite.'],
    via: [402, 'Tu plan no incluye la IA para esta línea de financiamiento. El modo manual sí está disponible.'],
    sin_proyecto: [409, 'Recarga la página y abre un proyecto para usar la IA.'],
    limite: [429, 'Llegaste al límite diario de uso de los agentes'],
  };
  if (permiso !== 'ok') { const [c, m] = NO[permiso] || [503, 'No se pudo verificar tu cuenta']; res.status(c).json({ error: m, motivo: permiso }); return; }
  // Prueba de conexión (consola de administración): una llamada mínima a cada modelo con los mismos parámetros que usan los agentes.
  if (req.body && req.body.tarea === 'diag') { res.status(200).json(await diagnostico()); return; }
  const prompt = req.body && req.body.prompt;
  if (typeof prompt !== 'string' || !prompt || prompt.length > MAX_PROMPT) { res.status(400).json({ error: 'Solicitud inválida' }); return; }

  const client = new Anthropic();
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  try {
    const t = TAREAS[req.body.tarea] || {};
    const model = t.model || MODELO;
    const i = prompt.indexOf(CORTE);
    let content = i > 0
      ? [{ type: 'text', text: prompt.slice(0, i), cache_control: { type: 'ephemeral' } }, { type: 'text', text: prompt.slice(i + 1).split(CORTE).join('') }]
      : prompt.split(CORTE).join('');
    // Un PDF adjunto (presupuesto por partida) va como documento antes del pedido.
    const pdf = req.body.pdf;
    if (typeof pdf === 'string' && pdf.length > 0 && pdf.length < 4400000 && /^[A-Za-z0-9+/=]+$/.test(pdf.slice(0, 200))) {
      content = [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdf } }, ...(typeof content === 'string' ? [{ type: 'text', text: content }] : content)];
    }
    const stream = client.beta.messages.stream({
      model,
      max_tokens: 32000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      ...(t.model && t.effort ? { output_config: { effort: t.effort } } : {}),
      messages: [{ role: 'user', content }],
    });
    // El cupo del plan se descuenta recién cuando la IA empieza a responder: una llamada que falla no lo gasta.
    let confirma = null;
    stream.on('text', (d) => { if (conPlan && !confirma) confirma = rpc('confirmar_ia', { p_proyecto: proyecto }).catch(() => {}); res.write(d); });
    const msg = await stream.finalMessage();
    await confirma;
    const us = msg.usage || {};
    // El panel de administración calcula el costo con el precio de Opus (US$ 4 / 20 por millón): se registran tokens
    // equivalentes a ese precio, para que el costo mostrado sea el real aunque se use otro modelo o la caché.
    const P = /sonnet/.test(model) ? { in: 2, out: 10 } : /haiku/.test(model) ? { in: 0.1, out: 0.5 } : { in: 4, out: 20 };
    const usdIn = ((us.input_tokens || 0) * P.in + (us.cache_creation_input_tokens || 0) * P.in * 1.25 + (us.cache_read_input_tokens || 0) * P.in * 0.05) / 1e6;
    await rpc('registrar_tokens', { t_in: Math.round(usdIn * 1e6 / 4), t_out: Math.round((us.output_tokens || 0) * P.out / 20) }).catch(() => {});
    if (msg.stop_reason === 'refusal') res.write('\u0000ERROR:Claude no pudo responder esta solicitud');
    res.end();
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) { if (!res.headersSent) { res.status(429).json({ error: 'Límite alcanzado' }); return; } }
    console.error('api/claude', e && e.status, e && e.message);
    const det = detalle(e);
    if (!res.headersSent) res.status(502).json({ error: 'Error al llamar a Claude: ' + det, detalle: det });
    else { res.write('\u0000ERROR:Error al llamar a Claude: ' + det); res.end(); }
  }
}
