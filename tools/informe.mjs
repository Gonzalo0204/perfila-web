// tools/informe.mjs — genera un informe desde la terminal con IA real (GASTA créditos).
//   ANTHROPIC_API_KEY=... node tools/informe.mjs datos_del_proyecto.json
//   ANTHROPIC_API_KEY=MOCK node tools/informe.mjs tests/caso_fril_demo.json   (borrador simulado, sin gasto)
// El resultado queda en output/<project_id>/ (fuera del repositorio).
import fs from 'fs';
import { generarInformeCompleto } from '../core/llm_writer.js';

const archivo = process.argv[2];
if (!archivo) {
  console.error('Uso: node tools/informe.mjs datos_del_proyecto.json');
  process.exit(1);
}
if (!(await generarInformeCompleto(JSON.parse(fs.readFileSync(archivo, 'utf8'))))) process.exitCode = 1;
