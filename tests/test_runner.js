// tests/test_runner.js — la QA de cada caso demo da justo los errores esperados (node tests/test_runner.js)
import assert from 'assert/strict';
import fs from 'fs';
import { runQAAudit } from '../core/qa_validator.js';
import { cargarMasterParams } from '../core/chapter_runner.js';

const params = cargarMasterParams();
const ESPERADO = {
  'caso_fril_demo.json': [],
  'caso_salud_cesfam_demo.json': [],
  'caso_deportes_demo.json': ['QA-01 TSD'],
  'caso_menor_5000_demo.json': ['5.000 UTM'],
  'caso_c33_conservacion_demo.json': ['QA-06 OPEX', 'QA-C33C-01'],
  'caso_c33_activos_demo.json': ['QA-06 OPEX', 'QA-C33A-01', 'QA-C33A-02']
};

for (const [f, codigos] of Object.entries(ESPERADO)) {
  const r = runQAAudit(JSON.parse(fs.readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')), params);
  const E = r.errores_criticos;
  assert.equal(r.aprobado, codigos.length === 0, f);
  assert.equal(E.length, codigos.length, `${f}: ${E.join(' | ')}`);
  codigos.forEach((c) => assert.ok(E.some((e) => e.includes(c)), `${f}: falta ${c} en ${E.join(' | ')}`));
  console.log(`  ✓ ${f}: ${codigos.length ? 'bloqueado por ' + codigos.join(', ') : 'aprobado'}`);
}
console.log(`\n${Object.keys(ESPERADO).length} casos OK\n`);
