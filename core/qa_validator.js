// core/qa_validator.js
// Validador determinístico Anti-RS / Anti-OT / Anti-FI para Perfila (SNI Chile)
import { calcularMatriz } from './calc_engine.js';
import { evaluarElegibilidad } from './elegibilidad.js';
import { modalidadDe } from './modalidades/index.js';
import { revisarCifrasDemanda, contradiceCatastro, textoBorrador, palabras, MAX_PALABRAS_NODO } from './textos.js';

// matriz: resultado de calcularMatriz (se calcula aquí si no viene). Los topes y la O&M se revisan con las
// cifras del motor de cálculo (presupuesto por partida), no con lo que diga el texto.
export function runQAAudit(projectData, masterParams, matriz = calcularMatriz(projectData, masterParams, modalidadDe(projectData).reglas(projectData))) {
  const modalidad = modalidadDe(projectData), reglas = modalidad.reglas(projectData);
  const errors = [];
  const warnings = [];
  const montoUtmCalc = matriz.monto_utm;

  // Una línea que no existe se detiene antes que nada, con las líneas válidas en el motivo.
  if (modalidad.id === 'desconocida') {
    modalidad.qa({ projectData, errors });
    return { aprobado: false, bloqueado: true, bloqueo: { linea: projectData.linea_financiamiento, motivo: errors[0] }, errores_criticos: errors, advertencias: [] };
  }

  // QA-ELEG: la línea elegida debe estar entre las elegibles para la comuna, la tipología y el monto
  // (core/elegibilidad.js). Si está bloqueada, la validación se detiene aquí con el motivo exacto.
  const elegibilidad = evaluarElegibilidad({
    comuna: projectData.comuna,
    region: projectData.region,
    tipologia: projectData.tipologia,
    monto: matriz.monto_clp || Number(projectData.monto_total_declarado_clp || 0),
    linea: projectData.linea_financiamiento
  });
  if (elegibilidad.linea && !elegibilidad.linea.elegible) {
    return {
      aprobado: false,
      bloqueado: true,
      bloqueo: { linea: elegibilidad.linea.linea, motivo: elegibilidad.linea.motivo },
      errores_criticos: [elegibilidad.linea.motivo],
      advertencias: [],
      elegibilidad
    };
  }

  const anioBase = String(projectData.anio_base || "2026");
  const esPublico = (projectData.tipo_iniciativa || "publica").toLowerCase() === "publica";

  // QA-01: Tasa Social de Descuento (TSD) oficial
  if (esPublico && reglas.evaluacion !== false) {
    const tsdOficial = masterParams?.tasa_social_descuento?.[anioBase];
    const tsdProyecto = projectData.tasa_descuento;
    if (tsdOficial !== undefined && tsdProyecto !== tsdOficial) {
      errors.push(
        `[QA-01 TSD] Tasa usada (${tsdProyecto}) no coincide con la TSD oficial ${anioBase} (${tsdOficial}).`
      );
    }
  }

  // QA-02: Coherencia Horizonte vs. Vida Útil y Valor Residual
  const horizonte = Number(projectData.horizonte_evaluacion_anios || 0);
  const vidaUtil = Number(projectData.vida_util_anios || 0);
  const tieneVR = Boolean(projectData.incluye_valor_residual);
  if (vidaUtil > horizonte && !tieneVR) {
    errors.push(
      `[QA-02 VIDA ÚTIL] Vida útil (${vidaUtil} años) > horizonte (${horizonte} años) sin cálculo de Valor Residual.`
    );
  }

  // QA-03: Base Censal Única
  const censos = [...new Set(projectData.bases_censales_usadas || [])];
  if (censos.length > 1) {
    errors.push(
      `[QA-03 CENSO] Se detectó mezcla de bases censales en el mismo estudio: ${censos.join(", ")}.`
    );
  }

  // QA-04: Detector de Copy-Paste (entidades ajenas al proyecto)
  const textoInforme = String(projectData.texto_resumen || "").toLowerCase();
  const blacklist = projectData.entidades_ajenas_blacklist || [];
  for (const palabra of blacklist) {
    if (palabra && textoInforme.includes(String(palabra).toLowerCase())) {
      errors.push(
        `[QA-04 COPY-PASTE] El texto menciona una entidad ajena al proyecto: "${palabra}".`
      );
    }
  }

  // QA-05: Trazabilidad de UE / Beneficiarios
  const ueTabla = projectData.ue_anuales_matriz;
  const ueEval = projectData.ue_anuales_evaluacion;
  if (ueTabla !== undefined && ueEval !== undefined && ueTabla !== ueEval) {
    errors.push(
      `[QA-05 TRAZABILIDAD UE] Descalce entre UE de matriz (${ueTabla}) y UE evaluadas (${ueEval}).`
    );
  }

  // QA-06: Matriz RPC y Costos de Operación > 0
  if (esPublico && reglas.evaluacion !== false) {
    const montoUtm = montoUtmCalc;
    if (!projectData.tiene_tabla_rpc && !matriz.presupuesto.filas.length && montoUtm >= 5000) {
      errors.push(
        `[QA-06 RPC] Falta matriz de conversión a precios sociales (Sin IVA + RPC) para proyecto >= 5.000 UTM.`
      );
    }
    const opex = Number(matriz.om_anual_clp || 0);
    if (reglas.requiere_om && opex <= 0 && !projectData.justificacion_opex_cero) {
      errors.push(
        `[QA-06 OPEX] Costo de operación anual es 0 o vacío sin justificación técnica.`
      );
    }
  }

  // QA-07: Contraste estadístico encuestas locales vs. referencia nacional
  const tasaLocal = projectData.tasa_encuesta_local;
  const tasaNacional = projectData.tasa_referencia_nacional;
  if (tasaLocal !== undefined && tasaNacional !== undefined) {
    if (Math.abs(tasaLocal - tasaNacional) > 0.20) {
      warnings.push(
        `[QA-07 SESGO ENCUESTA] Dato local (${(tasaLocal * 100).toFixed(1)}%) se desvía >20% de referencia nacional (${(tasaNacional * 100).toFixed(1)}%). Requiere justificación.`
      );
    }
  }

  // Reglas propias de la modalidad (core/modalidades/): ninguna regla de una vía vive en este archivo.
  modalidad.qa({ projectData, masterParams, matriz, errors, warnings });

  // QA-CRONO: coherencia de la carta Gantt, el plazo en días y el avance mensual (no bloquea).
  (matriz.cronograma?.avisos || []).forEach((a) => warnings.push(`[QA-CRONO] ${a}`));
  // QA-CRONO-02: el último estado de pago debe caer en el mes de término de la obra del calendario.
  {
    const cr = matriz.cronograma || {}, ult = (cr.estados_pago || []).slice(-1)[0];
    const obra = (cr.actividades || []).find((x) => /obra|ejecuci|construcci|instalaci|conservaci/i.test(x.actividad));
    if (ult && obra && ult.mes !== obra.mes_termino) {
      errors.push(`[QA-CRONO-02 FECHAS] La obra termina en el mes ${obra.mes_termino} del calendario${obra.hasta ? ` (${obra.hasta})` : ''}, pero el último estado de pago es del mes ${ult.mes}${ult.periodo ? ` (${ult.periodo})` : ''}. Iguala la carta Gantt con el plazo en días.`);
    }
  }
  // QA-TXT-01: textos de borrador en campos que van al documento (oferta actual, modelo de gestión, financiamiento).
  [['oferta_actual_texto', 'Oferta actual (7.1)'], ['modelo_gestion', 'Modelo de gestión (12.2)'], ['financiamiento_operacion', 'Financiamiento de la operación (12.3)']].forEach(([k, l]) => {
    const v = projectData[k];
    if (v === undefined) return;
    const b = textoBorrador(v);
    if (b) warnings.push(`[QA-TXT-01 BORRADOR] ${l}: ${b}${String(v).trim() ? ` ("${String(v).trim().slice(0, 60)}")` : ''}. Redáctalo o usa "Redactar con IA".`);
  });
  // QA-TXT-02: repeticiones del tipo "alternativa 1 (alternativa 1)" en los textos del formulador.
  Object.entries(projectData).forEach(([k, v]) => {
    if (typeof v === 'string' && /\balternativa (\d+) \((?:la )?alternativa \1\)/i.test(v)) warnings.push(`[QA-TXT-02 REPETICIÓN] El campo "${k}" repite "alternativa N (alternativa N)"; el documento lo corrige, pero conviene limpiarlo.`);
  });
  // QA-ARBOL: la frase central del árbol de problemas u objetivos tiene máximo 25 palabras.
  [['problema_central_resumen', 'del árbol de problemas'], ['objetivo_general_resumen', 'del árbol de objetivos']].forEach(([k, l]) => {
    const n = palabras(projectData[k]).length;
    if (n > MAX_PALABRAS_NODO) errors.push(`[QA-ARBOL] La frase central ${l} tiene ${n} palabras; el máximo es ${MAX_PALABRAS_NODO}.`);
  });

  // QA-PRES-01: el monto declarado debe cuadrar al peso con el presupuesto por partida.
  const declarado = Number(projectData.monto_utm || 0);
  if (declarado && matriz.presupuesto.filas.length && Math.abs(declarado - matriz.monto_utm) > 0.005) {
    errors.push(
      `[QA-PRES-01 CUADRATURA] El monto declarado (${declarado.toLocaleString("es-CL")} UTM) no cuadra con la suma del presupuesto por partida ($${matriz.monto_clp.toLocaleString("es-CL")} = ${matriz.monto_utm.toLocaleString("es-CL")} UTM a $${matriz.utm.valor.toLocaleString("es-CL")}).`
    );
  }
  const declaradoClp = Number(projectData.monto_total_declarado_clp || 0);
  if (declaradoClp && matriz.presupuesto.filas.length && Math.abs(declaradoClp - matriz.monto_clp) > 1) {
    errors.push(
      `[QA-PRES-02 CUADRATURA] El detalle por partida suma $${matriz.monto_clp.toLocaleString("es-CL")}, pero la inversión de la alternativa es $${Math.round(declaradoClp).toLocaleString("es-CL")} (diferencia $${Math.round(matriz.monto_clp - declaradoClp).toLocaleString("es-CL")}). Iguala ambos montos.`
    );
  }
  if (matriz.pendientes.length) {
    warnings.push(`[QA-DATOS] Faltan datos para cerrar la matriz numérica: ${matriz.pendientes.join("; ")}. El informe los dejará como [completar], sin inventar cifras.`);
  }

  return {
    aprobado: errors.length === 0,
    errores_criticos: errors,
    advertencias: warnings.concat((elegibilidad.avisos || []).map((x) => `[QA-ELEG] ${x}`)),
    elegibilidad
  };
}
/**
 * Auditoría de los textos ya redactados (capítulos o secciones): cifras de demanda y catastro.
 * - QA-DEM-01: una cifra escrita junto a la unidad de demanda que no es la de las tablas (p. ej. la población objetivo como demanda).
 * - QA-OFE-01: el texto dice que no hay recintos y el catastro tiene recintos.
 * @param {string[]|Object<string,string>} textos
 * @returns {{ aprobado: boolean, errores: string[] }}
 */
export function runQATextos(textos, projectData, matriz) {
  const lista = Array.isArray(textos) ? textos.map((t, i) => [String(i + 1), t]) : Object.entries(textos || {});
  const D = matriz && matriz.demanda, u = projectData.unidad_demanda || 'usuarios anuales', n = (projectData.catastro || []).length;
  const errores = [];
  if (D) {
    const cifras = { ...D, validas: (D.proyeccion || []).flatMap((r) => [r.demanda, r.deficit]) };
    lista.forEach(([k, t]) => revisarCifrasDemanda(t, cifras, u).forEach((e) => errores.push(`[QA-DEM-01] Sección ${k}: el texto ${e.motivo}.`)));
  }
  lista.forEach(([k, t]) => { if (contradiceCatastro(t, n)) errores.push(`[QA-OFE-01] Sección ${k}: dice que no se identifican recintos, pero el catastro tiene ${n}. Debe nombrarlos y ${Number((projectData.oferta_info || {}).valor) > 0 ? 'usar la oferta calculada desde el catastro' : 'explicar que su capacidad no está cuantificada (oferta efectiva 0 hasta verificarla)'}.`); });
  return { aprobado: !errores.length, errores };
}
