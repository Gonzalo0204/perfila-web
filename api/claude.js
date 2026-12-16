// Proxy de Perfila hacia la API de Claude. La clave vive solo en Vercel
// (variable ANTHROPIC_API_KEY). Solo atiende a usuarios con sesión válida de Supabase.
import Anthropic from '@anthropic-ai/sdk';

export const config = { maxDuration: 300 };

const MODELO = process.env.PERFILA_MODEL || 'claude-opus-5-5';
const MAX_PROMPT = 400000; // caracteres

async function usuario(req) {
  const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY;
  const auth = req.headers.authorization || '';
  if (!url || !anon || !auth.startsWith('Bearer ')) return null;
  const r = await fetch(url + '/auth/v1/user', { headers: { apikey: anon, Authorization: auth } });
  if (!r.ok) return null;
  return r.json();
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
  // Permiso según la cuenta (admin.sql); si esa función aún no existe, se usa el cupo diario simple.
  let permiso = await rpc('permiso_llamada').then(async (r) => (r.ok ? r.json() : r.status === 404 ? null : 'error')).catch(() => 'error');
  if (permiso === null) permiso = await rpc('consumir_llamada').then((r) => (r.ok ? r.json() : false)).then((x) => (x === true ? 'ok' : 'limite')).catch(() => 'error');
  const NO = {
    suspendido: [403, 'Tu cuenta está suspendida. Escribe al administrador de Perfila.'],
    vencido: [402, 'Tu plan venció. Renuévalo para seguir usando los agentes.'],
    limite: [429, 'Llegaste al límite diario de uso de los agentes'],
  };
  if (permiso !== 'ok') { const [c, m] = NO[permiso] || [503, 'No se pudo verificar tu cuenta']; res.status(c).json({ error: m, motivo: permiso }); return; }
  const prompt = req.body && req.body.prompt;
  if (typeof prompt !== 'string' || !prompt || prompt.length > MAX_PROMPT) { res.status(400).json({ error: 'Solicitud inválida' }); return; }

  const client = new Anthropic();
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  try {
    const stream = client.beta.messages.stream({
      model: MODELO,
      max_tokens: 32000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [{ role: 'user', content: prompt }],
    });
    stream.on('text', (d) => res.write(d));
    const msg = await stream.finalMessage();
    const us = msg.usage || {};
    await rpc('registrar_tokens', { t_in: (us.input_tokens || 0) + (us.cache_read_input_tokens || 0) + (us.cache_creation_input_tokens || 0), t_out: us.output_tokens || 0 }).catch(() => {});
    if (msg.stop_reason === 'refusal') res.write('\u0000ERROR:Claude no pudo responder esta solicitud');
    res.end();
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) { if (!res.headersSent) { res.status(429).json({ error: 'Límite alcanzado' }); return; } }
    console.error('api/claude', e && e.status, e && e.message);
    if (!res.headersSent) res.status(502).json({ error: 'Error al llamar a Claude' });
    else { res.write('\u0000ERROR:Error al llamar a Claude'); res.end(); }
  }
}
