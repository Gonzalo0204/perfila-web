// tests/test_menor_5000.js
import { generarInformeCompleto } from '../core/llm_writer.js';

const proyectoReal = {
  project_id: "M5K-PA-2026-001",
  nombre: "Mejoramiento Plaza Sargento Menadier, Sector Bajos de Mena, Villa San Miguel IV",
  comuna: "Puente Alto",
  sector: "Bajos de Mena - Villa San Miguel IV",
  tipologia: "deporte",
  linea_financiamiento: "fndr_menor_5000",
  etapa: "ejecucion",
  tipo_iniciativa: "publica",
  anio_base: "2026",
  tasa_descuento: 0.055,
  monto_utm: 4281,
  horizonte_evaluacion_anios: 10,
  vida_util_anios: 10,
  incluye_valor_residual: false,
  terreno_regularizado: true,
  es_fraccionamiento: false,
  requiere_eia_dia: false,
  requiere_cmn: false,
  requiere_seim: false,
  costo_operacion_anual: 1,
  justificacion_opex_cero: false,
  texto_resumen:
    "Mejoramiento integral de Plaza Sargento Menadier en Bajos de Mena, Villa San Miguel IV, comuna de Puente Alto, con enfoque deportivo (>=50% del presupuesto), bajo modalidad Subtítulo 31 menor a 5.000 UTM."
};

await generarInformeCompleto(proyectoReal);