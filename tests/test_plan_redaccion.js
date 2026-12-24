// tests/test_plan_redaccion.js — cada caso demo llega a su metodología o se detiene en la compuerta que corresponde (node tests/test_plan_redaccion.js)
import assert from 'assert/strict';
import fs from 'fs';
import { prepararPlanRedaccion } from '../core/chapter_runner.js';

const ESPERADO = {
  'caso_salud_cesfam_demo.json': { ruta: 'salud/cesfam', capitulos: 4 },
  'caso_fril_demo.json': { ruta: 'fril', capitulos: 4 },
  'caso_c33_conservacion_demo.json': { etapa: 'QA_GATE' },
  'caso_c33_activos_demo.json': { etapa: 'QA_GATE' },
  'caso_menor_5000_demo.json': { etapa: 'ELEGIBILIDAD' }
};

for (const [f, e] of Object.entries(ESPERADO)) {
  const r = prepararPlanRedaccion(JSON.parse(fs.readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')));
  assert.equal(r.listo, !e.etapa, f);
  if (e.etapa) assert.equal(r.etapa_detenida, e.etapa, f);
  else {
    assert.equal(r.ruta_metodologia, e.ruta, f);
    assert.equal(r.plan.length, e.capitulos, f);
  }
  console.log(`  ✓ ${f}: ${e.etapa ? 'detenido en ' + e.etapa : `${e.ruta} (${e.capitulos} capítulos)`}`);
}
console.log(`\n${Object.keys(ESPERADO).length} planes OK\n`);
