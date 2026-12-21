// Core/calc_engine.js
// Motor de cálculo determinístico para evaluación socioeconómica (SNI Chile)
// Prohibido delegar estos cálculos al LLM en texto libre.

/**
 * Convierte un monto bruto (con IVA) a precio neto (sin IVA).
 */
export function quitarIVA(montoBruto, iva = 0.19) {
  return montoBruto / (1 + iva);
}

/**
 * Convierte una estructura de costos privados (netos o brutos) a Precios Sociales usando RPC.
 * @param {Object} desglose - { mo_calificada, mo_semicalificada, mo_no_calificada, mat_transables, mat_no_transables, divisa }
 * @param {Object} masterParams - Contenido de Core/sni_master_params.json
 * @param {boolean} incluyeIVA - true si los montos de entrada vienen con IVA
 */
export function calcularPrecioSocial(desglose, masterParams, incluyeIVA = true) {
  const iva = masterParams?.impuestos?.iva ?? 0.19;
  const rpc = masterParams?.razones_precio_cuenta ?? {};

  const factorNeto = (val) => (incluyeIVA ? quitarIVA(Number(val || 0), iva) : Number(val || 0));

  const items = {
    mo_calificada: factorNeto(desglose.mo_calificada) * (rpc.mano_obra_calificada ?? 0.98),
    mo_semicalificada: factorNeto(desglose.mo_semicalificada) * (rpc.mano_obra_semicalificada ?? 0.68),
    mo_no_calificada: factorNeto(desglose.mo_no_calificada) * (rpc.mano_obra_no_calificada ?? 0.62),
    mat_transables: factorNeto(desglose.mat_transables) * (rpc.materiales_transables ?? 1.01),
    mat_no_transables: factorNeto(desglose.mat_no_transables) * (rpc.materiales_no_transables ?? 1.0),
    divisa: factorNeto(desglose.divisa) * (rpc.divisa ?? 1.01),
  };

  const totalSocial = Object.values(items).reduce((acc, v) => acc + v, 0);
  const totalNetoPrivado =
    factorNeto(desglose.mo_calificada) +
    factorNeto(desglose.mo_semicalificada) +
    factorNeto(desglose.mo_no_calificada) +
    factorNeto(desglose.mat_transables) +
    factorNeto(desglose.mat_no_transables) +
    factorNeto(desglose.divisa);

  return {
    total_privado_neto: Math.round(totalNetoPrivado),
    total_social: Math.round(totalSocial),
    desglose_social: items,
  };
}

/**
 * Calcula el Valor Residual contable/lineal cuando vida_util > horizonte.
 */
export function calcularValorResidual(inversionInicial, horizonteAnios, vidaUtilAnios) {
  if (vidaUtilAnios <= horizonteAnios || vidaUtilAnios <= 0) return 0;
  const depreciacionAnual = inversionInicial / vidaUtilAnios;
  return Math.round(inversionInicial - depreciacionAnual * horizonteAnios);
}

/**
 * Calcula el Valor Actual de los Costos (VAC) y Costo Anual Equivalente (CAE).
 * @param {Object} params
 * @param {number} params.inversion - Inversión inicial en t=0 (CLP)
 * @param {number} params.opexAnual - Costo de operación y mantención anual (CLP)
 * @param {number} params.horizonte - Horizonte de evaluación (años)
 * @param {number} params.vidaUtil - Vida útil del activo (años)
 * @param {number} params.tsd - Tasa Social de Descuento (ej: 0.055)
 * @param {number} [params.ueAnuales] - Unidades Equivalentes o Beneficiarios anuales (opcional)
 */
export function calcularCostoEficiencia({
  inversion,
  opexAnual,
  horizonte,
  vidaUtil,
  tsd,
  ueAnuales = 0,
}) {
  const vr = calcularValorResidual(inversion, horizonte, vidaUtil);

  // Valor presente de la anualidad de OpEx
  let vpOpex = 0;
  for (let t = 1; t <= horizonte; t++) {
    vpOpex += opexAnual / Math.pow(1 + tsd, t);
  }

  // Valor presente del Valor Residual (se resta porque es un ingreso/ahorro al final)
  const vpVR = vr / Math.pow(1 + tsd, horizonte);

  const vac = inversion + vpOpex - vpVR;

  // Factor de recuperación de capital (FRC) para obtener el CAE
  const frc = (tsd * Math.pow(1 + tsd, horizonte)) / (Math.pow(1 + tsd, horizonte) - 1);
  const cae = vac * frc;

  const caePorUE = ueAnuales > 0 ? cae / ueAnuales : null;

  return {
    inversion: Math.round(inversion),
    valor_residual: vr,
    vp_opex: Math.round(vpOpex),
    vp_valor_residual: Math.round(vpVR),
    vac: Math.round(vac),
    cae: Math.round(cae),
    ue_anuales: ueAnuales,
    cae_por_ue: caePorUE !== null ? Math.round(caePorUE) : null,
    tsd_aplicada: tsd,
    horizonte,
    vida_util: vidaUtil,
  };
}