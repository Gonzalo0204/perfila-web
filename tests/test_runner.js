// tests/test_runner.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { runQAAudit } from '../core/qa_validator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Leer los parámetros oficiales REALES desde Core/sni_master_params.json
const paramsPath = path.join(__dirname, '..', 'core', 'sni_master_params.json');
const masterParams = JSON.parse(fs.readFileSync(paramsPath, 'utf8'));

// Cargar el caso de prueba
const dataPath = path.join(__dirname, 'caso_fril_demo.json');
const proyecto = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

// Ejecutar tu validador REAL con los parámetros oficiales
const resultado = runQAAudit(proyecto, masterParams);

console.log('\n=== REPORTE DE AUDITORÍA QA (MOTOR REAL + PARÁMETROS OFICIALES) ===');
console.log('Estado:', resultado.aprobado ? 'APROBADO ✅' : 'BLOQUEADO ⛔');

if (resultado.errores_criticos.length > 0) {
  console.log('\nErrores críticos (BLOCKER):');
  resultado.errores_criticos.forEach(e => console.log(' -', e));
}

if (resultado.advertencias.length > 0) {
  console.log('\nAdvertencias (WARNING):');
  resultado.advertencias.forEach(w => console.log(' -', w));
}