// core/qa_validator.js
// Validador determinístico Anti-RS / Anti-OT / Anti-FI para Perfila (SNI Chile)
import { calcularMatriz } from './calc_engine.js';
import { evaluarElegibilidad } from './elegibilidad.js';
import { revisarCifrasDemanda, contradiceCatastro, textoBorrador, palabras, MAX_PALABRAS_NODO } from './textos.js';

// matriz: resultado de calcularMatriz (se calcula aquí si no viene). Los topes y la O&M se revisan con las
// cifras del motor de cálculo (presupuesto por partida), no con lo que diga el texto.
export function runQAAudit(projectData, masterParams, matriz = calcularMatriz(projectData, masterParams)) {
  const errors = [];
  const warnings = [];
  const montoUtmCalc = matriz.monto_utm;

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
  if (esPublico) {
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
  if (esPublico) {
    const montoUtm = montoUtmCalc;
    if (!projectData.tiene_tabla_rpc && !matriz.presupuesto.filas.length && montoUtm >= 5000) {
      errors.push(
        `[QA-06 RPC] Falta matriz de conversión a precios sociales (Sin IVA + RPC) para proyecto >= 5.000 UTM.`
      );
    }
    const opex = Number(matriz.om_anual_clp || 0);
    if (opex <= 0 && !projectData.justificacion_opex_cero) {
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

  // QA-SAL-01: Validación de población en proyectos de Salud (CESFAM)
  if ((projectData.sector || "").toLowerCase() === "salud") {
    const fuentePoblacion = String(projectData.tipo_poblacion_objetivo || "").toLowerCase();
    if (fuentePoblacion !== "validada_fonasa") {
      errors.push(
        `[QA-SAL-01 FONASA] En proyectos de Salud la población objetivo debe ser "validada_fonasa" (se detectó: "${projectData.tipo_poblacion_objetivo || "no definida"}"). No usar Población Inscrita.`
      );
    }
  }

  // QA-FRIL-01: Tope máximo (5.000 UTM / CLP enero 2026), terreno y prohibiciones FRIL
  if ((projectData.linea_financiamiento || "").toLowerCase() === "fril") {
    const frilCfg = masterParams?.fril_2026 || {};
    const topeUtm = Number(frilCfg.tope_utm || 5000);
    const utmValor = Number(frilCfg.utm_base_valor_clp || 69751);
    const topeClp = Number(frilCfg.tope_clp || topeUtm * utmValor);

    const montoUtm = montoUtmCalc;
    const montoClp = matriz.monto_clp;

    if (montoClp > topeClp) { // en pesos: las UTM vienen redondeadas a 2 decimales
      errors.push(
        `[QA-FRIL-01 TOPE UTM] El proyecto FRIL (${montoUtm} UTM ≈ $${montoClp.toLocaleString("es-CL")}) supera el tope máximo de ${topeUtm} UTM ($${topeClp.toLocaleString("es-CL")} a enero 2026).`
      );
    }
    if (!projectData.terreno_regularizado) {
      errors.push(
        `[QA-FRIL-02 TERRENO] Todo proyecto FRIL debe acreditar terreno o BNUP regularizado.`
      );
    }
    if (projectData.es_fraccionamiento) {
      errors.push(
        `[QA-FRIL-03 FRACCIONAMIENTO] Prohibido fraccionar una iniciativa por tramos o etapas en el mismo rol o contiguas en BNUP.`
      );
    }
    if (projectData.es_mantencion) {
      errors.push(
        `[QA-FRIL-04 PROHIBICIÓN] El FRIL no financia mantenciones en general (ver Punto 4.1 del Instructivo).`
      );
    }
  }

  // QA-C33C-01: Conservación Circular 33 no puede aumentar superficie original
  if ((projectData.linea_financiamiento || "").toLowerCase() === "circular_33_conservacion") {
    const aumentoM2 = Number(projectData.aumento_superficie_m2 || 0);
    if (aumentoM2 > 0) {
      errors.push(
        `[QA-C33C-01 SUPERFICIE] Una Conservación por Circular 33 no puede aumentar superficie (se detectó: ${aumentoM2} m²).`
      );
    }
  }

  // QA-C33A-01: Activos No Financieros Circular 33 (Subt. 29)
  if ((projectData.linea_financiamiento || "").toLowerCase() === "circular_33_activos") {
    if (projectData.incluye_obra_civil) {
      errors.push(
        `[QA-C33A-01 TIPO GASTO] La adquisición de activos por Circular 33 (Subt. 29) no puede incluir obras civiles.`
      );
    }
    const cotizaciones = Number(projectData.cotizaciones_respaldo || 0);
    if (cotizaciones < 3) {
      errors.push(
        `[QA-C33A-02 COTIZACIONES] Se requieren al menos 3 cotizaciones de respaldo (se detectaron: ${cotizaciones}).`
      );
    }
  }

  // QA-M5K-01: Proyectos GORE Subtítulo 31 Menores a 5.000 UTM (Res. Exenta N° 453/2026)
  if ((projectData.linea_financiamiento || "").toLowerCase() === "fndr_menor_5000") {
    const m5kCfg = masterParams?.fndr_menor_5000_2026 || {};
    const topeUtm = Number(m5kCfg.tope_utm_exclusivo || 5000);
    const utmValor = Number(m5kCfg.utm_base_valor_clp || 69751);
    const topeClp = Number(m5kCfg.tope_clp_exclusivo || topeUtm * utmValor);

    const montoUtm = montoUtmCalc;
    const montoClp = matriz.monto_clp;

    if (montoClp >= topeClp) { // en pesos: $348.754.999 se redondea a 5.000,00 UTM, pero está bajo el tope
      errors.push(
        `[QA-M5K-01 TOPE UTM] Un proyecto menor a 5.000 UTM (${montoUtm} UTM ≈ $${montoClp.toLocaleString("es-CL")}) debe ser estrictamente inferior a ${topeUtm} UTM ($${topeClp.toLocaleString("es-CL")} a enero 2026).`
      );
    }
    if (projectData.es_fraccionamiento) {
      errors.push(
        `[QA-M5K-02 FRACCIONAMIENTO] No se admite fraccionar un proyecto mayor en tramos menores a 5.000 UTM.`
      );
    }
    if (String(projectData.etapa || "").toLowerCase() === "diseno") {
      if (m5kCfg.financia_diseno === false) {
        errors.push(
          `[QA-M5K-03 ETAPA] ${m5kCfg.region_nombre || "Este Gobierno Regional"} no financia la etapa de Diseño en esta modalidad (Punto 5.4 e).`
        );
      } else if (!projectData.preinversion_aprobada) {
        errors.push(
          `[QA-M5K-03 ETAPA] Un diseño menor a 5.000 UTM solo es exento si tiene preinversión aprobada en el SNI o un estudio básico de los últimos 5 años (Ord. N° 40/2024).`
        );
      }
    }
    if (projectData.requiere_eia_dia || projectData.requiere_cmn || projectData.requiere_seim) {
      errors.push(
        `[QA-M5K-04 EXCLUSIÓN] Los proyectos que requieren EIA/DIA, aprobación CMN o SEIM están excluidos de esta modalidad (Punto 5.4 d).`
      );
    }
    if (projectData.es_empresa_publica || projectData.subsidio_redes_electricas_gas || projectData.requiere_gestion_terreno) {
      errors.push(
        `[QA-M5K-06 EXCLUSIÓN] Quedan fuera de esta modalidad los proyectos de empresas públicas, los subsidios a redes eléctricas o de gas y los que requieren gestiones previas de terreno (fusiones, alzamiento de gravámenes, art. 55 LGUC).`
      );
    }
    // Regla del 50 % deportivo (espacios deportivos en plazas), con el presupuesto por partida.
    const esDeporte = String(projectData.tipologia || "").toLowerCase() === "deporte";
    if (esDeporte && projectData.espacio_deportivo_en_plaza) {
      const P = matriz.presupuesto;
      if (!P.filas.length) {
        warnings.push(`[QA-M5K-05 50% DEPORTIVO] Falta el presupuesto por partida para verificar que al menos el 50% tenga enfoque deportivo.`);
      } else if (!P.deportivo_clp) {
        warnings.push(`[QA-M5K-05 50% DEPORTIVO] Marca qué partidas son deportivas para verificar la regla del 50%.`);
      } else if (P.pct_deportivo < 50) {
        errors.push(
          `[QA-M5K-05 50% DEPORTIVO] Solo el ${P.pct_deportivo.toLocaleString("es-CL")}% del presupuesto ($${P.deportivo_clp.toLocaleString("es-CL")}) tiene enfoque deportivo; el instructivo exige al menos el 50% en espacios deportivos en plazas.`
        );
      }
    }
  }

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
