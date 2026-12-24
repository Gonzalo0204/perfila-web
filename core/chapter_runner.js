// core/chapter_runner.js
// Compuerta QA + matriz numérica + plan de redacción por capítulo (sin IA).
import { reglaOfertaCatastro } from './textos.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { runQAAudit } from './qa_validator.js';
import { calcularMatriz, CATEGORIAS } from './calc_engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.join(__dirname, '..');

// Mapa central de ruteo por línea de financiamiento
const RUTAS_POR_LINEA = {
  fril: ['fril', 'fril_estandar.json'],
  circular_33_conservacion: ['circular_33', 'conservacion_subt31.json'],
  circular_33_activos: ['circular_33', 'activos_subt29.json'],
  fndr_menor_5000: ['sni_menor_5000', 'menor_5000.json']
};

export function cargarMasterParams() {
  return JSON.parse(fs.readFileSync(path.join(__dirname, 'sni_master_params.json'), 'utf8'));
}

function resolverRutaMetodologia(projectData) {
  const linea = String(projectData.linea_financiamiento || '').toLowerCase();
  if (RUTAS_POR_LINEA[linea]) {
    const [carpeta, archivo] = RUTAS_POR_LINEA[linea];
    return path.join(RAIZ, 'methodologies', carpeta, archivo);
  }
  // Fallback: FNDR tradicional sectorial (ej: salud_sni/salud_cesfam.json)
  const sector = String(projectData.sector || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  const tipologia = String(projectData.tipologia || '').toLowerCase().replace(/[^a-z0-9_]/g, '');
  return path.join(RAIZ, 'methodologies', `${sector}_sni`, `${sector}_${tipologia}.json`);
}

// ---------- Tablas Markdown con las cifras del motor ----------
const $ = (n) => '$' + Math.round(n).toLocaleString('es-CL');
const u = (n) => n.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pc = (n) => n.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' %';

/** Costo neto, gastos generales y utilidades, subtotal, IVA y valor total, a partir del total con IVA (como el pie del presupuesto del arquitecto). */
export function resumenCostos(total, ggPct) {
  const sub = Math.round(total / 1.19), gg = Number(ggPct) > 0 ? Number(ggPct) : 0, neto = gg ? Math.round(sub / (1 + gg / 100)) : sub;
  const L = [{ concepto: 'Costo neto', monto: neto, negrita: true }];
  if (gg) L.push({ concepto: `Gastos generales y utilidades ${String(gg).replace('.', ',')} %`, monto: sub - neto }, { concepto: 'Subtotal', monto: sub, negrita: true });
  L.push({ concepto: 'IVA 19 %', monto: total - sub }, { concepto: 'Valor total', monto: total, negrita: true });
  return L;
}

export function tablasMatriz(M, projectData) {
  const out = [];
  const P = M.presupuesto;
  out.push(`UTM de valorización: ${$(M.utm.valor)} (${M.utm.fecha}; ${M.utm.fuente}).`);
  out.push(`Monto total de la iniciativa: ${M.monto_clp ? `${$(M.monto_clp)} = ${u(M.monto_utm)} UTM` : '[completar: presupuesto]'}.`);
  if (P.filas.length) {
    out.push('\nTABLA PRESUPUESTO POR PARTIDA (cópiala tal cual):');
    out.push('| Cód. | Partida | Categoría BIP | Monto ($) | UTM | % del total |' + (P.deportivo_clp ? ' Deportiva |' : ''));
    out.push('|---|---|---|---:|---:|---:|' + (P.deportivo_clp ? '---|' : ''));
    P.filas.forEach((f) => out.push(`| ${f.codigo} | ${f.partida} | ${CATEGORIAS[f.categoria]} | ${$(f.monto_clp).slice(1)} | ${u(f.utm)} | ${pc(f.pct)} |` + (P.deportivo_clp ? ` ${f.deportivo ? 'Sí' : 'No'} |` : '')));
    out.push(`| | **Total** | | **${$(P.total_clp).slice(1)}** | **${u(P.total_utm)}** | **100 %** |` + (P.deportivo_clp ? ' |' : ''));
    const R = resumenCostos(P.total_clp, projectData && projectData.gastos_generales_pct);
    out.push('\nTABLA RESUMEN DE COSTOS (cópiala tal cual, debajo del presupuesto):');
    out.push('| Concepto | Monto ($) |\n|---|---:|');
    R.forEach((r) => out.push(r.negrita ? `| **${r.concepto}** | **${$(r.monto).slice(1)}** |` : `| ${r.concepto} | ${$(r.monto).slice(1)} |`));
    out.push('\nTABLA RESUMEN POR CATEGORÍA BIP:');
    out.push('| Categoría | Monto ($) | UTM | % |\n|---|---:|---:|---:|');
    P.por_categoria.forEach((c) => out.push(`| ${c.nombre} | ${$(c.monto_clp).slice(1)} | ${u(c.utm)} | ${pc(c.pct)} |`));
    if (P.deportivo_clp) out.push(`\nComponente deportivo: ${$(P.deportivo_clp)} = ${pc(P.pct_deportivo)} del presupuesto (mínimo exigido en espacios deportivos en plazas: 50 % = ${$(M.umbral_deportivo_clp)}).`);
  }
  if (M.tope && M.monto_clp) {
    out.push(`\nVerificación de tope: ${u(M.monto_utm)} UTM frente a ${M.tope.utm.toLocaleString('es-CL')} UTM (${$(M.tope.clp)}). Holgura: ${$(M.tope.holgura_clp)} = ${u(M.tope.holgura_utm)} UTM.`);
  }
  if (M.om.filas.length) {
    out.push('\nTABLA COSTOS ANUALES DE OPERACIÓN Y MANTENCIÓN (cópiala tal cual):');
    out.push('| Componente | Costo anual ($) | % |\n|---|---:|---:|');
    M.om.filas.forEach((c) => out.push(`| ${c.componente} | ${$(c.monto_anual_clp).slice(1)} | ${pc(c.pct)} |`));
    out.push(`| **Total anual** | **${$(M.om.total_anual_clp).slice(1)}** | **100 %** |`);
  } else if (M.om_anual_clp) {
    out.push(`\nCosto anual de operación y mantención: ${$(M.om_anual_clp)} (sin desglose por componente).`);
  }
  const E = M.evaluacion;
  if (E) {
    out.push(`\nEVALUACIÓN COSTO-EFICIENCIA A PRECIOS SOCIALES (TSD ${pc(E.tsd * 100)}, horizonte ${E.horizonte} años):`);
    out.push('| Categoría | Monto mercado ($) | Factor social | Monto social ($) | Vida útil (años) | Valor residual ($) |\n|---|---:|---:|---:|---:|---:|');
    E.por_categoria.forEach((c) => out.push(`| ${c.nombre} | ${$(c.monto_clp).slice(1)} | ${c.factor_social.toLocaleString('es-CL')} | ${$(c.monto_social).slice(1)} | ${c.vida_util || '-'} | ${$(c.valor_residual).slice(1)} |`));
    out.push(`\nInversión a precios sociales: ${$(E.inversion_social)}. O&M anual a precios sociales (sin IVA): ${$(E.om_anual_social)}. Valor residual total (método MDSF): ${$(E.valor_residual)}.`);
    out.push(`VAC: ${$(E.vac)}. CAE: ${$(E.cae)} por año.` + (E.cae_por_ue ? ` CAE por unidad equivalente (${E.ue_anuales.toLocaleString('es-CL')} UE/año): ${$(E.cae_por_ue)}.` : ''));
    if (M.evaluacion_sin_desglose) out.push('(Sin presupuesto por partida: toda la inversión se trató como obras civiles. Indícalo como supuesto.)');
  }
  const C = M.cronograma;
  if (C && (C.actividades.length || C.estados_pago.length)) {
    const plazo = C.plazo_dias ? `${C.plazo_dias} días corridos (${C.meses_obra} meses)` : `${C.meses_obra} meses`;
    out.push(`\nPLAZO DE EJECUCIÓN DE LAS OBRAS: ${plazo}` + (C.inicio_txt ? `, desde ${C.inicio_txt}` : '') + (C.termino_obras_txt ? `; término estimado el ${C.termino_obras_txt}` : '') + `. Duración total de la programación: ${C.meses_total} meses.`);
    if (C.actividades.length) {
      out.push('\nTABLA CARTA GANTT (cópiala tal cual):');
      out.push('| Actividad | Mes inicio | Mes término | Meses |' + (C.inicio ? ' Desde | Hasta |' : '') + '\n|---|---:|---:|---:|' + (C.inicio ? '---|---|' : ''));
      C.actividades.forEach((a) => out.push(`| ${a.actividad} | ${a.mes_inicio} | ${a.mes_termino} | ${a.meses} |` + (C.inicio ? ` ${a.desde} | ${a.hasta} |` : '')));
    }
    if (C.estados_pago.length) {
      out.push('\nTABLA PROGRAMACIÓN FINANCIERA POR ESTADO DE PAGO (cópiala tal cual):');
      out.push('| Estado de pago | Mes | ' + (C.inicio ? 'Período | ' : '') + 'Avance físico | Avance acumulado | Monto ($) | Acumulado ($) |\n|---:|---:|' + (C.inicio ? '---|' : '') + '---:|---:|---:|---:|');
      C.estados_pago.forEach((e) => out.push(`| EP ${e.n} | ${e.mes} | ` + (C.inicio ? `${e.periodo} | ` : '') + `${pc(e.avance_pct)} | ${pc(e.acumulado_pct)} | ${$(e.monto_clp).slice(1)} | ${$(e.acumulado_clp).slice(1)} |`));
      out.push(`| **Total** | | ` + (C.inicio ? '| ' : '') + `**100 %** | | **${$(M.monto_clp).slice(1)}** | |`);
      if (C.avance_supuesto) out.push('(El avance físico mensual es parejo porque el formulador no lo detalló: indícalo como supuesto a ajustar con el contratista.)');
    }
  }
  if (M.pendientes.length) out.push(`\nDATOS QUE FALTAN (déjalos como [completar: ...], NO los inventes): ${M.pendientes.join('; ')}.`);
  return out.join('\n');
}

const CAMPOS_DESCRIPTIVOS = [
  ['comuna', 'Comuna'], ['sector', 'Sector / villa'], ['region', 'Región'], ['tipologia', 'Tipología'],
  ['proceso', 'Proceso'], ['etapa', 'Etapa'], ['direccion', 'Dirección'], ['rol', 'Rol de avalúo / BNUP'],
  ['coordenadas', 'Coordenadas'], ['superficie_m2', 'Superficie (m²)'], ['poblacion_objetivo', 'Población objetivo'],
  ['beneficiarios_directos', 'Beneficiarios directos'], ['beneficiarios_indirectos', 'Beneficiarios indirectos'],
  ['unidad_tecnica', 'Unidad técnica'], ['institucion', 'Institución que postula'], ['terreno', 'Situación del terreno'],
  ['erd', 'Lineamiento ERD'], ['pladeco', 'Lineamiento PLADECO'], ['responsable_om', 'Responsable de la operación y mantención'],
  ['texto_resumen', 'Descripción'], ['problema', 'Problema que resuelve'], ['problema_central_resumen', 'Problema central (frase del árbol, máx. 25 palabras)'], ['objetivo_general_resumen', 'Objetivo general (frase del árbol, máx. 25 palabras)'], ['situacion_actual', 'Situación actual'],
  ['descripcion_obras', 'Descripción de las obras'], ['justificacion', 'Justificación del formulador'],
  ['compromiso_om', 'Compromiso de operación y mantención'], ['nota_presupuesto', 'Nota del presupuesto']
];

/** Cifras de demanda ya calculadas y la regla del catastro: el modelo las copia, no multiplica ni resta. */
export function bloqueDemanda(matriz, projectData) {
  const D = matriz.demanda, u = projectData.unidad_demanda || 'usuarios anuales', f = (x) => Math.round(x).toLocaleString('es-CL');
  const out = [];
  if (D) out.push(
    `=== CIFRAS DE DEMANDA (USA LITERALMENTE ESTOS NÚMEROS; NO RECALCULES, NO MULTIPLIQUES NI RESTES) ===`,
    `- Población objetivo año base: ${f(D.poblacion_objetivo_base)} personas (NO es la demanda)`,
    projectData.metodo_demanda ? `- Método y fuente de la demanda: ${projectData.metodo_demanda}` : `- Coeficiente: ${String(D.coeficiente_demanda).replace('.', ',')} ${u} por persona al año`,
    `- Demanda año base: ${f(D.demanda_anio_base)} ${u} | Demanda año 1: ${f(D.demanda_anio_1)} ${u}`,
    `- Oferta actual cuantificada: ${f(D.oferta_actual)} ${u}`,
    `- Déficit año base: ${f(D.deficit_anio_base)} ${u} | Déficit año 1: ${f(D.deficit_anio_1)} ${u} | Déficit último año: ${f(D.deficit_ultimo_anio)} ${u}`);
  if (projectData.deficit_calidad) out.push(`- Justificación por calidad: ${projectData.deficit_calidad} Detalle: ${(projectData.deficit_calidad_detalle || []).map((x) => `${x.aspecto}: ${x.hoy} (se exige: ${x.exigencia})`).join('; ')}. No afirmes que faltan cupos o recintos si el déficit de cantidad es 0.`);
  if (matriz.sexo) out.push(`- Población objetivo por sexo (tabla y texto, mismas cifras): ${f(matriz.sexo.hombres_objetivo)} hombres y ${f(matriz.sexo.mujeres_objetivo)} mujeres`);
  if (Array.isArray(projectData.catastro)) out.push(`- Oferta actual y catastro: ${reglaOfertaCatastro(projectData.catastro, u, null, projectData.oferta_info)}`);
  if (out.length) out.push(`=====================================================================`);
  return out;
}

export function prepararPlanRedaccion(projectData, masterParams = cargarMasterParams()) {
  // 1. Matriz numérica (compuerta: se cierra antes de redactar)
  const matriz = calcularMatriz(projectData, masterParams);

  // 2. FRENO QA obligatorio antes de redactar
  const qa = runQAAudit(projectData, masterParams, matriz);
  if (!qa.aprobado) {
    return { listo: false, etapa_detenida: qa.bloqueado ? 'ELEGIBILIDAD' : 'QA_GATE', errores: qa.errores_criticos, bloqueo: qa.bloqueo, advertencias: qa.advertencias, matriz };
  }

  // 3. Esqueleto metodológico aislado
  const methPath = resolverRutaMetodologia(projectData);
  if (!fs.existsSync(methPath)) {
    return { listo: false, etapa_detenida: 'METODOLOGIA_NO_ENCONTRADA', errores: [`No existe metodología para la línea "${projectData.linea_financiamiento || ''}" (${path.relative(RAIZ, methPath)})`], matriz };
  }
  const metodologia = JSON.parse(fs.readFileSync(methPath, 'utf8'));
  const etiquetaRuta = metodologia.linea_financiamiento || `${metodologia.sector}/${metodologia.tipologia}`;

  const datos = CAMPOS_DESCRIPTIVOS.filter(([k]) => projectData[k] != null && String(projectData[k]).trim() !== '')
    .map(([k, n]) => `- ${n}: ${projectData[k]}`);
  const tablas = tablasMatriz(matriz, projectData);

  // 4. Plan de prompts: 1 capítulo por llamada (se pueden pedir en paralelo)
  const plan = metodologia.capitulos.map((cap) => ({
    capitulo_id: cap.id,
    titulo: cap.titulo,
    subtemas_obligatorios: cap.subtemas_obligatorios,
    instruccion_llm: [
      `Actúa como formulador senior del Sistema Nacional de Inversiones (SNI) de Chile.`,
      `Redacta EXCLUSIVAMENTE el capítulo "${cap.titulo}" para el proyecto "${projectData.nombre}".`,
      `Regla estricta: NO mezcles metodologías ni agregues capítulos que no correspondan a "${etiquetaRuta}".`,
      `No escribas el título del capítulo: empieza directo con la primera sección (### ${cap.titulo.split('.')[0]}.1 ...).`,
      `Subtemas obligatorios a desarrollar con alta profundidad técnica y prosa argumentativa:`,
      ...cap.subtemas_obligatorios.map((s) => `- ${s}`),
      ``,
      `Datos del proyecto:`,
      `- Año base: ${projectData.anio_base} | TSD oficial: ${matriz.tsd} | Horizonte: ${matriz.horizonte} años`,
      ...datos,
      ``,
      `=== MATRIZ NUMÉRICA CALCULADA POR EL MOTOR (única fuente de cifras) ===`,
      tablas,
      `=====================================================================`,
      ...bloqueDemanda(matriz, projectData),
      `REGLAS DE CIFRAS (obligatorias):`,
      `1. Todo monto, UTM, porcentaje, VAC, CAE, valor residual o factor que escribas debe salir textualmente de la matriz o de los datos del proyecto. Cuando el capítulo trate el presupuesto, la O&M o la evaluación, copia las tablas tal cual.`,
      `2. NO inventes partidas, montos, cantidades, costos de O&M, poblaciones ni superficies. NO hagas cálculos propios (ni factores de anualidad, ni sumas, ni porcentajes nuevos).`,
      `3. Si falta un dato, escribe [completar: qué dato y de qué fuente] y sigue.`,
      `4. Los textos del formulador (problema, situación actual, descripción, justificación) son la base: mejóralos y ordénalos, sin contradecirlos.`,
      `REGLAS DE NORMATIVA (iguales en todos los capítulos):`,
      `- Accesibilidad universal (Ley N° 20.422 y OGUC): en espacio público (plazas, áreas verdes, veredas, calzadas) cita solo el artículo 2.2.8 de la OGUC; el artículo 4.1.7 solo si la obra incluye una edificación (sede, baños, camarines). No alternes artículos entre secciones.`,
      `- Conclusiones y resúmenes: nombra el problema con la frase corta del árbol (problema central, máx. 25 palabras); nunca pegues el párrafo completo del problema ni escribas "el problema del problema central". Cierra en 2 a 3 líneas: problema, población objetivo, demanda del año 1, alternativa seleccionada, inversión y CAE.`,
      `- Cronograma: usa solo la carta Gantt, el plazo y los estados de pago de la matriz; no inventes fechas ni porcentajes.`,
      ...(metodologia.requiere_mdsf === false ? [`- Esta línea NO pasa por el Ministerio de Desarrollo Social: no hay RS, RATE ni pronunciamiento de la SEREMI. No los pidas, no pidas sus fechas ni los pongas como hito del cronograma. La admisibilidad y la revisión técnica las hace el Gobierno Regional; si hace falta, di solo que la iniciativa está exenta del RATE.`] : [])
    ].join('\n')
  }));

  return {
    listo: true,
    ruta_metodologia: etiquetaRuta,
    total_capitulos: plan.length,
    plan,
    matriz,
    advertencias: qa.advertencias
  };
}
