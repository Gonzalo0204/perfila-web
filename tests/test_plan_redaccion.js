// tests/test_plan_redaccion.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { prepararPlanRedaccion } from '../core/chapter_runner.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const casos = [
  'caso_salud_cesfam_demo.json',
  'caso_fril_demo.json',
  'caso_c33_conservacion_demo.json',
  'caso_c33_activos_demo.json',
  'caso_menor_5000_demo.json'
];

for (const archivo of casos) {
  const proyecto = JSON.parse(
    fs.readFileSync(path.join(__dirname, archivo), 'utf8')
  );
  const res = prepararPlanRedaccion(proyecto);

  console.log(`\n==============================`);
  console.log(`CASO: ${archivo}`);
  if (!res.listo) {
    console.log(`⛔ BLOQUEADO EN: ${res.etapa_detenida}`);
    res.errores.forEach((e) => console.log(' -', e));
  } else {
    console.log(`✅ RUTA ELEGIDA: ${res.ruta_metodologia} (${res.total_capitulos} capítulos)`);
    res.plan.forEach((p) => console.log(`   • ${p.capitulo_id}: ${p.titulo}`));
  }
}