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
  const cupo = await fetch(process.env.SUPABASE_URL + '/rest/v1/rpc/consumir_llamada', {
    method: 'POST', body: '{}',
    headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: req.headers.authorization, 'Content-Type': 'application/json' },
  }).then((r) => (r.ok ? r.json() : false)).catch(() => false);
  if (cupo !== true) { res.status(429).json({ error: 'Llegaste al límite diario de uso de los agentes' }); return; }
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
    if (msg.stop_reason === 'refusal') res.write('\u0000ERROR:Claude no pudo responder esta solicitud');
    res.end();
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) { if (!res.headersSent) { res.status(429).json({ error: 'Límite alcanzado' }); return; } }
    console.error('api/claude', e && e.status, e && e.message);
    if (!res.headersSent) res.status(502).json({ error: 'Error al llamar a Claude' });
    else { res.write('\u0000ERROR:Error al llamar a Claude'); res.end(); }
  }
}
