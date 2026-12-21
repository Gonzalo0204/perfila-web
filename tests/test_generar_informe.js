// tests/test_generar_informe.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generarInformeCompleto } from '../core/llm_writer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const proyecto = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'caso_fril_demo.json'), 'utf8')
);

await generarInformeCompleto(proyecto);