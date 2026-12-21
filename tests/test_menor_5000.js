// tests/test_menor_5000.js
// Caso Plaza Sargento Menadier (Puente Alto). Uso:
//   ANTHROPIC_API_KEY=MOCK node tests/test_menor_5000.js   (sin gastar IA)
//   node tests/test_menor_5000.js                           (con la clave en la terminal)
// Los datos reales de presupuesto por partida y O&M van en tests/datos_menadier.json (paso 2).
// Sin ellos la QA se detiene y dice qué falta: el modelo ya no recibe montos para inventar.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generarInformeCompleto } from '../core/llm_writer.js';

const dir = path.dirname(fileURLToPath(import.meta.url));

const proyecto = {
  project_id: 'M5K-PA-2026-001',
  nombre: 'Mejoramiento Plaza Sargento Menadier, Sector Bajos de Mena, Villa San Miguel IV',
  comuna: 'Puente Alto',
  region: 'Metropolitana de Santiago',
  sector: 'Bajos de Mena - Villa San Miguel IV',
  tipologia: 'deporte',
  proceso: 'Mejoramiento',
  espacio_deportivo_en_plaza: true,
  linea_financiamiento: 'fndr_menor_5000',
  etapa: 'ejecucion',
  tipo_iniciativa: 'publica',
  anio_base: '2026',
  tasa_descuento: 0.055,
  monto_utm: 4281,
  horizonte_evaluacion_anios: 10,
  terreno_regularizado: true,
  es_fraccionamiento: false,
  requiere_eia_dia: false,
  requiere_cmn: false,
  requiere_seim: false,
  texto_resumen:
    'Mejoramiento integral de Plaza Sargento Menadier en Bajos de Mena, Villa San Miguel IV, comuna de Puente Alto, con enfoque deportivo (>=50% del presupuesto), bajo modalidad Subtítulo 31 menor a 5.000 UTM.'
};

const reales = path.join(dir, 'datos_menadier.json');
if (fs.existsSync(reales)) Object.assign(proyecto, JSON.parse(fs.readFileSync(reales, 'utf8')));

await generarInformeCompleto(proyecto);
