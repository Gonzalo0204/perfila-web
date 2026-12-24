// tests/test_generar_informe.js — informe FRIL completo, de los datos al Markdown (node tests/test_generar_informe.js)
// No necesita clave ni gasta IA: las respuestas del modelo son simuladas (ver ia_simulada.js).
import fs from 'fs';
import assert from 'assert/strict';
import { generarConIASimulada } from './ia_simulada.js';

const demo = () => ({ ...JSON.parse(fs.readFileSync(new URL('./caso_fril_demo.json', import.meta.url), 'utf8')), project_id: 'PRUEBA-FRIL' });
const titulo = (prompt) => prompt.match(/EXCLUSIVAMENTE el capítulo "([^"]+)"/)[1];
let n = 0;
const ok = async (nombre, fn) => { await fn(); n++; console.log('  ✓', nombre); };

console.log('\nInforme FRIL completo (IA simulada)');

await ok('redacta los 4 capítulos y los ensambla en orden, con el monto del motor', async () => {
  const r = await generarConIASimulada(demo(), (p) => `## ${titulo(p)}\n\nTexto de «${titulo(p)}» por $313.879.500.`);
  assert.equal(r.pedidos.length, 4);
  const titulos = r.informe.match(/^## .+$/gm);
  assert.deepEqual(titulos.map((t) => t.slice(3, 5)), ['1.', '2.', '3.', '4.'], 'cada título aparece una sola vez y en orden');
  titulos.forEach((t) => assert.ok(r.informe.includes(`${t}\n\nTexto de «${t.slice(3)}»`), `el texto de "${t}" quedó en otro capítulo`));
  assert.match(r.informe, /\$313\.879\.500 = 4\.500 UTM \(UTM .*: \$69\.751\)/);
  assert.doesNotMatch(r.consola, /Observaciones encontradas/);
});

await ok('cada pedido lleva los parámetros FRIL y prohíbe inventar cifras', async () => {
  const r = await generarConIASimulada(demo(), () => 'Texto por $313.879.500.');
  r.pedidos.forEach(({ url, prompt }) => {
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    assert.match(prompt, /PARÁMETROS OFICIALES FRIL 2026/);
    assert.match(prompt, /Monto total de la iniciativa: \$313\.879\.500 = 4\.500,00 UTM/);
    assert.match(prompt, /NO inventes partidas, montos/);
  });
});

await ok('avisa si el modelo inventa un monto, pide RS o deja datos por completar', async () => {
  const r = await generarConIASimulada(demo(), (p, i) => ['Cuesta $313.879.500.', 'Suma $77.777.777.', 'Se adjuntará la RS del proyecto.', '[completar: responsable]'][i]);
  assert.match(r.consola, /no vienen del motor de cálculo[^\n]*\$77\.777\.777/);
  assert.match(r.consola, /Menciona RS, RATE o SEREMI/);
  assert.match(r.consola, /Quedan 1 marcador/);
});

await ok('sobre 5.000 UTM se detiene sin llamar a la IA', async () => {
  const r = await generarConIASimulada({ ...demo(), monto_utm: 5001 }, () => 'no debe pedirse');
  assert.equal(r.archivo, null);
  assert.equal(r.pedidos.length, 0);
  assert.match(r.consola, /BLOQUEADO EN/);
});

await ok('si la API falla, el error se informa sin mostrar la clave', async () => {
  await assert.rejects(
    generarConIASimulada(demo(), () => ({ status: 401, error: 'clave sk-ant-clave-de-prueba no válida' })),
    (e) => /Error API Claude \(401\)/.test(e.message) && !e.message.includes('clave-de-prueba')
  );
});

console.log(`\n${n} pruebas OK\n`);
