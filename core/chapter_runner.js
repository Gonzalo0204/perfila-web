// Core/chapter_runner.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { runQAAudit } from './qa_validator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mapa central de ruteo por línea de financiamiento
const RUTAS_POR_LINEA = {
  fril: ['fril', 'fril_estandar.json'],
  circular_33_conservacion: ['circular_33', 'conservacion_subt31.json'],
  circular_33_activos: ['circular_33', 'activos_subt29.json'],
  fndr_menor_5000: ['sni_menor_5000', 'menor_5000.json']
};

function resolverRutaMetodologia(projectData) {
  const linea = String(projectData.linea_financiamiento || '').toLowerCase();

  if (RUTAS_POR_LINEA[linea]) {
    const [carpeta, archivo] = RUTAS_POR_LINEA[linea];
    return path.join(__dirname, '..', 'methodologies', carpeta, archivo);
  }

  // Fallback: FNDR Tradicional sectorial (ej: salud_sni/salud_cesfam.json)
  const sector = String(projectData.sector || '').toLowerCase();
  const tipologia = String(projectData.tipologia || '').toLowerCase();
  return path.join(
    __dirname,
    '..',
    'methodologies',
    `${sector}_sni`,
    `${sector}_${tipologia}.json`
  );
}

export function prepararPlanRedaccion(projectData) {
  // 1. Cargar parámetros oficiales SNI
  const paramsPath = path.join(__dirname, 'sni_master_params.json');
  const masterParams = JSON.parse(fs.readFileSync(paramsPath, 'utf8'));

  // 2. FRENO QA obligatorio antes de redactar
  const qa = runQAAudit(projectData, masterParams);
  if (!qa.aprobado) {
    return {
      listo: false,
      etapa_detenida: 'QA_GATE',
      errores: qa.errores_criticos
    };
  }

  // 3. Resolver y cargar esqueleto metodológico aislado
  const methPath = resolverRutaMetodologia(projectData);

  if (!fs.existsSync(methPath)) {
    return {
      listo: false,
      etapa_detenida: 'METODOLOGIA_NO_ENCONTRADA',
      errores: [`No existe metodología en: ${methPath}`]
    };
  }

  const metodologia = JSON.parse(fs.readFileSync(methPath, 'utf8'));
  const etiquetaRuta =
    metodologia.linea_financiamiento ||
    `${metodologia.sector}/${metodologia.tipologia}`;

  // 4. Armar plan de prompts: 1 capítulo a la vez
  const promptsPorCapitulo = metodologia.capitulos.map((cap) => ({
    capitulo_id: cap.id,
    titulo: cap.titulo,
    subtemas_obligatorios: cap.subtemas_obligatorios,
    instruccion_llm: [
      `Actúa como formulador senior del Sistema Nacional de Inversiones (SNI) de Chile.`,
      `Redacta EXCLUSIVAMENTE el capítulo "${cap.titulo}" para el proyecto "${projectData.nombre}".`,
      `Regla estricta: NO mezcles metodologías ni agregues capítulos que no correspondan a "${etiquetaRuta}".`,
      `Subtemas obligatorios a desarrollar con alta profundidad técnica y prosa argumentativa:`,
      ...cap.subtemas_obligatorios.map((s) => `- ${s}`),
      `Datos validados por QA para usar en este capítulo:`,
      `- Año base: ${projectData.anio_base}`,
      `- TSD oficial aplicada: ${projectData.tasa_descuento}`,
      `- Monto estimado (UTM): ${projectData.monto_utm}`,
      `- Horizonte / Vida útil: ${projectData.horizonte_evaluacion_anios} / ${projectData.vida_util_anios} años`
    ].join('\n')
  }));

  return {
    listo: true,
    ruta_metodologia: etiquetaRuta,
    total_capitulos: promptsPorCapitulo.length,
    plan: promptsPorCapitulo
  };
}