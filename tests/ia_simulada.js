// tests/ia_simulada.js — corre generarInformeCompleto sin clave, sin red y sin gastar IA.
// Reemplaza fetch por una respuesta simulada: así también se prueba la llamada a la API del redactor.
import fs from 'fs';
import path from 'path';
import { generarInformeCompleto } from '../core/llm_writer.js';

/** responder(prompt, i) → texto del capítulo, o { status, error } para simular una falla de la API. */
export async function generarConIASimulada(proyecto, responder) {
  const antes = { fetch: globalThis.fetch, clave: process.env.ANTHROPIC_API_KEY, log: console.log };
  const pedidos = [], consola = [];
  let archivo = null;
  process.env.ANTHROPIC_API_KEY = 'sk-ant-clave-de-prueba';
  console.log = (...a) => consola.push(a.join(' '));
  globalThis.fetch = async (url, opciones) => {
    const cuerpo = JSON.parse(opciones.body), prompt = cuerpo.messages[0].content;
    pedidos.push({ url: String(url), prompt });
    const r = responder(prompt, pedidos.length - 1);
    if (typeof r === 'string') return new Response(JSON.stringify({ content: [{ type: 'text', text: r }] }), { status: 200 });
    return new Response(r.error, { status: r.status });
  };
  try {
    archivo = await generarInformeCompleto(proyecto);
    return { archivo, informe: archivo && fs.readFileSync(archivo, 'utf8'), pedidos, consola: consola.join('\n') };
  } finally {
    globalThis.fetch = antes.fetch;
    console.log = antes.log;
    if (antes.clave === undefined) delete process.env.ANTHROPIC_API_KEY; else process.env.ANTHROPIC_API_KEY = antes.clave;
    if (archivo) fs.rmSync(path.dirname(archivo), { recursive: true, force: true });
  }
}
