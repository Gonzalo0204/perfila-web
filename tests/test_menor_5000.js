// tests/test_menor_5000.js — informe de la vía menor a 5.000 UTM (node tests/test_menor_5000.js)
// No necesita clave ni gasta IA: las respuestas del modelo son simuladas (ver ia_simulada.js).
// El presupuesto es ficticio: el repositorio es público y no debe llevar cifras de proyectos reales.
import assert from 'assert/strict';
import { generarConIASimulada } from './ia_simulada.js';

const proyecto = (cambios = {}) => ({
  project_id: 'PRUEBA-M5K',
  nombre: 'Mejoramiento Plaza Demo',
  comuna: 'Puente Alto',
  region: 'Metropolitana de Santiago',
  sector: 'Sector Demo',
  tipologia: 'deporte',
  proceso: 'Mejoramiento',
  espacio_deportivo_en_plaza: true,
  linea_financiamiento: 'fndr_menor_5000',
  etapa: 'ejecucion',
  tipo_iniciativa: 'publica',
  anio_base: '2026',
  tasa_descuento: 0.055,
  horizonte_evaluacion_anios: 10,
  presupuesto: [
    { codigo: 'A', partida: 'Multicancha', categoria: 'Obras civiles', monto_clp: 180000000, deportivo: true },
    { codigo: 'B', partida: 'Senderos y riego', categoria: 'Obras civiles', monto_clp: 90000000 },
    { codigo: 'C', partida: 'Mobiliario', categoria: 'Equipamiento', monto_clp: 30000000 }
  ],
  om: [{ componente: 'Aseo y riego', monto_anual_clp: 6000000 }],
  ...cambios
});
let n = 0;
const ok = async (nombre, fn) => { await fn(); n++; console.log('  ✓', nombre); };
const bloquea = async (cambios, motivo) => {
  const r = await generarConIASimulada(proyecto(cambios), () => 'no debe pedirse');
  assert.equal(r.archivo, null);
  assert.equal(r.pedidos.length, 0, 'no debe gastar IA en un proyecto bloqueado');
  assert.match(r.consola, motivo);
};

console.log('\nInforme menor a 5.000 UTM (IA simulada)');

await ok('redacta los 4 capítulos con el monto, las tablas y la regla deportiva del motor', async () => {
  const r = await generarConIASimulada(proyecto(), () => 'Texto por $300.000.000.');
  assert.equal(r.pedidos.length, 4);
  assert.equal(r.informe.match(/^## \d\. /gm).length, 4);
  assert.match(r.informe, /\$300\.000\.000 = 4\.301,01 UTM/);
  r.pedidos.forEach(({ prompt }) => {
    assert.match(prompt, /MENOR A 5\.000 UTM 2026/);
    assert.match(prompt, /\| A \| Multicancha \| [^|]+ \| 180\.000\.000 \|/);
    assert.match(prompt, /Componente deportivo: \$180\.000\.000 = 60,00 %/);
    assert.match(prompt, /\*\*Total anual\*\* \| \*\*6\.000\.000\*\*/);
  });
  assert.doesNotMatch(r.consola, /Observaciones encontradas/);
});

await ok('sin costos de operación y mantención se detiene', () => bloquea({ om: [] }, /QA-06 OPEX/));

await ok('5.000 UTM exactas quedan fuera; un peso menos entra', async () => {
  const con = (monto_clp) => ({ presupuesto: [{ partida: 'Cancha', categoria: 'Obras civiles', monto_clp, deportivo: true }] });
  await bloquea(con(348755000), /BLOQUEADO EN ELEGIBILIDAD[^]*5\.000 UTM/);
  const r = await generarConIASimulada(proyecto(con(348754999)), () => 'Texto por $348.754.999.');
  assert.ok(r.archivo, r.consola);
});

await ok('menos de 50 % deportivo en una plaza se detiene', () => bloquea({
  presupuesto: [
    { partida: 'Cancha', categoria: 'Obras civiles', monto_clp: 49000000, deportivo: true },
    { partida: 'Paisajismo', categoria: 'Obras civiles', monto_clp: 51000000 }
  ]
}, /QA-M5K-05 50% DEPORTIVO/));

await ok('fraccionamiento, EIA/DIA y monto que no cuadra se detienen', async () => {
  await bloquea({ es_fraccionamiento: true }, /QA-M5K-02/);
  await bloquea({ requiere_eia_dia: true }, /QA-M5K-04/);
  await bloquea({ monto_utm: 4200 }, /QA-PRES-01/);
});

console.log(`\n${n} pruebas OK\n`);
