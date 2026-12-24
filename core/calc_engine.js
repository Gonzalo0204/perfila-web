// core/calc_engine.js
// Motor de cálculo determinístico para la evaluación socioeconómica (SNI Chile).
// Regla 1 del proyecto: ningún monto, UTM, porcentaje, VAC, CAE ni valor residual lo calcula el LLM.
// Los métodos son los mismos de la app web (app/gen2.js y app/gen3.js): factores PCPS 2026,
// valor residual MDSF, reinversiones dentro del horizonte y O&M social sin IVA.

const num = (x) => {
  if (typeof x === 'number') return Number.isFinite(x) ? x : 0;
  let s = String(x ?? '').replace(/[$\s]/g, '');
  // "298.604.031" o "62.000.000,5" usan punto de miles; "0.055" o "4281,5" son decimales.
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const r2 = (x) => Math.round(x * 100) / 100;

/** Convierte un monto bruto (con IVA) a precio neto (sin IVA). */
export function quitarIVA(montoBruto, iva = 0.19) {
  return montoBruto / (1 + iva);
}

/** Factor de recuperación de capital. */
export function frc(tsd, n) {
  if (!n) return 0;
  const f = Math.pow(1 + tsd, n);
  return (tsd * f) / (f - 1);
}

// ---------- Categorías del presupuesto (Portal BIP) ----------
export const CATEGORIAS = {
  obras_civiles: 'Obras civiles',
  equipamiento: 'Equipamiento',
  equipos: 'Equipos',
  asesorias: 'Consultorías y asesorías',
  gastos_administrativos: 'Gastos administrativos',
  terreno: 'Terreno',
  otros: 'Otros'
};

/** Normaliza el texto de la categoría ('Obras Civiles', 'Equipos y equipamiento', 'AITO'...) a una clave. */
export function categoriaDe(txt) {
  const t = String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (CATEGORIAS[t]) return t;
  if (/obra/.test(t)) return 'obras_civiles';
  if (/equipamiento/.test(t)) return 'equipamiento';
  if (/equipo/.test(t)) return 'equipos';
  if (/asesor|consultor|ito|inspecci/.test(t)) return 'asesorias';
  if (/administr/.test(t)) return 'gastos_administrativos';
  if (/terreno/.test(t)) return 'terreno';
  return 'otros';
}

// ---------- Precios sociales (planilla PCPS del MDSF 2026, igual que app/gen2.js pcpsDet) ----------
/**
 * Factor social de una categoría: precio social / precio de mercado con IVA.
 * Obras civiles ≈ 0,8225; equipamiento ≈ 0,8309; consultorías y otros = 1/1,19; terreno = 1.
 */
export function factorSocial(categoria, masterParams) {
  const iva = masterParams?.impuestos?.iva ?? 0.19;
  const R = masterParams?.razones_precio_cuenta || {};
  const E = R.estructura_costos?.[categoria];
  if (categoria === 'terreno') return 1;
  if (!E) return 1 / (1 + iva);
  const cr = (R.factor_tipo_cambio ?? 1) / (1 + (R.tasa_arancelaria ?? 0));
  const sin = 1 / (1 + iva);
  const mat = sin * E.materiales, mo = sin - mat, nac = mat * E.nacional, imp = mat - nac;
  const tr = nac * E.transable, nt = nac - tr;
  const [pnc, psc, pc] = E.mezcla_mo;
  return tr * cr + nt + imp * cr +
    mo * pnc * (R.mano_obra_no_calificada ?? 0.91) +
    mo * psc * (R.mano_obra_semicalificada ?? 0.95) +
    mo * pc * (R.mano_obra_calificada ?? 0.97);
}

/**
 * Compatibilidad con la versión anterior: desglose libre por tipo de insumo.
 * @param {Object} desglose - { mo_calificada, mo_semicalificada, mo_no_calificada, mat_transables, mat_no_transables, divisa }
 */
export function calcularPrecioSocial(desglose, masterParams, incluyeIVA = true) {
  const iva = masterParams?.impuestos?.iva ?? 0.19;
  const R = masterParams?.razones_precio_cuenta ?? {};
  const cr = (R.factor_tipo_cambio ?? 1) / (1 + (R.tasa_arancelaria ?? 0));
  const neto = (v) => (incluyeIVA ? quitarIVA(num(v), iva) : num(v));
  const items = {
    mo_calificada: neto(desglose.mo_calificada) * (R.mano_obra_calificada ?? 0.97),
    mo_semicalificada: neto(desglose.mo_semicalificada) * (R.mano_obra_semicalificada ?? 0.95),
    mo_no_calificada: neto(desglose.mo_no_calificada) * (R.mano_obra_no_calificada ?? 0.91),
    mat_transables: neto(desglose.mat_transables) * cr,
    mat_no_transables: neto(desglose.mat_no_transables),
    divisa: neto(desglose.divisa) * cr
  };
  const totalNeto = Object.keys(items).reduce((a, k) => a + neto(desglose[k]), 0);
  return {
    total_privado_neto: Math.round(totalNeto),
    total_social: Math.round(Object.values(items).reduce((a, v) => a + v, 0)),
    desglose_social: items
  };
}

// ---------- Valor residual ----------
/** Años de vida que le quedan al activo al final del horizonte (método MDSF, igual que app/gen2.js vrAnios). */
export function vidaRestante(vidaUtil, horizonte) {
  if (!vidaUtil) return 0;
  if (vidaUtil > horizonte) return vidaUtil - horizonte;
  return horizonte % vidaUtil === 0 ? 0 : vidaUtil - (horizonte % vidaUtil);
}

/** Valor residual MDSF: CAE del activo en su vida útil, actualizado por los años de vida que le quedan. */
export function valorResidualMDSF(montoSocial, vidaUtil, horizonte, tsd) {
  const n = vidaRestante(vidaUtil, horizonte);
  if (!n || !montoSocial) return 0;
  return (montoSocial * frc(tsd, vidaUtil) * (1 - Math.pow(1 + tsd, -n))) / tsd;
}

/** Compatibilidad: valor residual lineal (contable). */
export function calcularValorResidual(inversionInicial, horizonteAnios, vidaUtilAnios) {
  if (vidaUtilAnios <= horizonteAnios || vidaUtilAnios <= 0) return 0;
  return Math.round(inversionInicial - (inversionInicial / vidaUtilAnios) * horizonteAnios);
}

// ---------- UTM ----------
/**
 * UTM con que se valoriza la iniciativa: la del 1 de enero del año presupuestario
 * (FRIL Res. Ex. N° 694/2026 y menor a 5.000 UTM Res. Ex. N° 453/2026). La línea puede traer su propio valor.
 */
export function utmDe(projectData, masterParams) {
  const linea = String(projectData.linea_financiamiento || '').toLowerCase();
  const anio = String(projectData.anio_base || new Date().getFullYear());
  const cfg = masterParams?.[PARAMS_DE_LINEA[linea]] || null;
  const ref = masterParams?.utm_referencia?.[anio];
  const valor = num(cfg?.utm_base_valor_clp) || num(ref?.valor_clp) || 69751;
  return { valor, fecha: cfg?.utm_base_fecha || ref?.fecha || `${anio}-01-01`, fuente: 'UTM al 1 de enero del año presupuestario' + (cfg?.resolucion ? `, ${cfg.resolucion}` : '') };
}

// ---------- Presupuesto ----------
/**
 * Presupuesto por partida. Cada partida: { codigo?, partida, categoria, monto_clp, deportivo?, vida_util_anios? }.
 * monto_clp es el monto final de la partida (con IVA, tal como va a la ficha IDI).
 */
export function calcularPresupuesto(partidas, utm) {
  const filas = (partidas || [])
    .map((p, i) => ({
      codigo: p.codigo || String(i + 1),
      partida: String(p.partida || p.item || '').trim(),
      categoria: categoriaDe(p.categoria),
      monto_clp: Math.round(num(p.monto_clp ?? p.monto)),
      deportivo: Boolean(p.deportivo),
      vida_util_anios: num(p.vida_util_anios) || null
    }))
    .filter((p) => p.monto_clp > 0);
  const total = filas.reduce((a, p) => a + p.monto_clp, 0);
  filas.forEach((p) => {
    p.utm = r2(p.monto_clp / utm);
    p.pct = total ? r2((p.monto_clp / total) * 100) : 0;
  });
  const porCategoria = Object.keys(CATEGORIAS)
    .map((k) => {
      const clp = filas.filter((p) => p.categoria === k).reduce((a, p) => a + p.monto_clp, 0);
      return { categoria: k, nombre: CATEGORIAS[k], monto_clp: clp, utm: r2(clp / utm), pct: total ? r2((clp / total) * 100) : 0 };
    })
    .filter((c) => c.monto_clp > 0);
  const dep = filas.filter((p) => p.deportivo).reduce((a, p) => a + p.monto_clp, 0);
  return {
    filas,
    por_categoria: porCategoria,
    total_clp: total,
    total_utm: r2(total / utm),
    deportivo_clp: dep,
    pct_deportivo: total ? r2((dep / total) * 100) : 0
  };
}

/** Costos anuales de operación y mantención. Cada componente: { componente, monto_anual_clp }. */
export function calcularOM(componentes) {
  const filas = (componentes || [])
    .map((c) => ({ componente: String(c.componente || c.item || '').trim(), monto_anual_clp: Math.round(num(c.monto_anual_clp ?? c.monto)) }))
    .filter((c) => c.monto_anual_clp > 0);
  const total = filas.reduce((a, c) => a + c.monto_anual_clp, 0);
  filas.forEach((c) => (c.pct = total ? r2((c.monto_anual_clp / total) * 100) : 0));
  return { filas, total_anual_clp: total };
}

/**
 * VAC y CAE a precios sociales con el presupuesto por partida: factores PCPS por categoría, reinversiones
 * cuando la vida útil es menor que el horizonte y valor residual MDSF al final. O&M social = O&M / (1 + IVA).
 * Es el mismo flujo de app/gen3.js evalAlts y de la planilla oficial VAC-CAE.
 */
export function evaluarCostoEficiencia({ presupuesto, omAnual, horizonte, tsd, masterParams, ueAnuales = 0 }) {
  const iva = masterParams?.impuestos?.iva ?? 0.19;
  const VU = masterParams?.vida_util_anios || { obras_civiles: 30, equipamiento: 15, equipos: 10 };
  const H = Math.max(1, Math.round(num(horizonte)) || 10);
  const reinv = {};
  let invSocial = 0, vr = 0;
  const porCategoria = presupuesto.por_categoria.map((c) => {
    const f = factorSocial(c.categoria, masterParams);
    const social = c.monto_clp * f;
    invSocial += social;
    const vu = num(VU[c.categoria]) || 0;
    if (vu) for (let t = vu; t < H; t += vu) reinv[t] = (reinv[t] || 0) + social;
    const vrc = vu ? valorResidualMDSF(social, vu, H, tsd) : 0;
    vr += vrc;
    return { ...c, factor_social: Math.round(f * 10000) / 10000, monto_social: Math.round(social), vida_util: vu || null, valor_residual: Math.round(vrc) };
  });
  const omSocial = num(omAnual) / (1 + iva);
  const flujo = [];
  let vac = 0;
  for (let t = 0; t <= H; t++) {
    const I = t === 0 ? invSocial : reinv[t] || 0;
    const M = t > 0 ? omSocial : 0;
    const R = t === H ? -vr : 0;
    const f = I + M + R, fd = 1 / Math.pow(1 + tsd, t);
    flujo.push({ anio: t, inversion: Math.round(I), om: Math.round(M), valor_residual: Math.round(R), flujo: Math.round(f), valor_actual: Math.round(f * fd), exacto: [I, M, R] });
    vac += f * fd;
  }
  const cae = vac * frc(tsd, H);
  return {
    horizonte: H,
    tsd,
    inversion_social: Math.round(invSocial),
    om_anual_social: Math.round(omSocial),
    valor_residual: Math.round(vr),
    por_categoria: porCategoria,
    flujo,
    vac: Math.round(vac),
    cae: Math.round(cae),
    ue_anuales: num(ueAnuales) || 0,
    cae_por_ue: num(ueAnuales) > 0 ? Math.round(cae / num(ueAnuales)) : null
  };
}

/** Compatibilidad con la versión anterior (una sola vida útil, precios de mercado). */
export function calcularCostoEficiencia({ inversion, opexAnual, horizonte, vidaUtil, tsd, ueAnuales = 0 }) {
  const vr = calcularValorResidual(inversion, horizonte, vidaUtil);
  let vpOpex = 0;
  for (let t = 1; t <= horizonte; t++) vpOpex += opexAnual / Math.pow(1 + tsd, t);
  const vpVR = vr / Math.pow(1 + tsd, horizonte);
  const vac = inversion + vpOpex - vpVR;
  const cae = vac * frc(tsd, horizonte);
  return {
    inversion: Math.round(inversion), valor_residual: vr, vp_opex: Math.round(vpOpex), vp_valor_residual: Math.round(vpVR),
    vac: Math.round(vac), cae: Math.round(cae), ue_anuales: ueAnuales,
    cae_por_ue: ueAnuales > 0 ? Math.round(cae / ueAnuales) : null, tsd_aplicada: tsd, horizonte, vida_util: vidaUtil
  };
}

// ---------- Cronograma: carta Gantt con fechas y estados de pago ----------
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** "2027-03" + 2 meses → { anio: 2027, mes: 5 } */
function sumarMeses(inicio, n) {
  const m = /^(\d{4})-(\d{1,2})/.exec(String(inicio || ''));
  if (!m) return null;
  const k = Number(m[1]) * 12 + Number(m[2]) - 1 + n;
  return { anio: Math.floor(k / 12), mes: (k % 12) + 1 };
}
const etiquetaMes = (f) => (f ? `${MESES_CORTOS[f.mes - 1]}-${f.anio}` : null);
const ES_OBRA = /obra|ejecuci|construcci|instalaci|conservaci/i;

/**
 * Cronograma de la iniciativa. Entrada (todas opcionales):
 *   inicio: "AAAA-MM", mes 1 de la carta Gantt (normalmente el inicio de la licitación)
 *   plazo_dias: plazo de ejecución de las obras en días corridos
 *   actividades: [{ actividad, mes_inicio, mes_termino }] (meses relativos, como la carta Gantt de la app)
 *   avance_pct: [% de avance físico de cada mes de obra] (en blanco: parejo)
 * Los estados de pago se calculan sobre el monto total y cuadran al peso (el último absorbe el redondeo).
 */
export function calcularCronograma(cr, totalClp, plazoMaxMeses = 0) {
  cr = cr || {};
  const avisos = [];
  const acts = (cr.actividades || []).map((a) => ({
    actividad: String(a.actividad ?? a[0] ?? '').trim(),
    mes_inicio: Math.max(1, Math.round(num(a.mes_inicio ?? a[1])) || 1),
    mes_termino: Math.round(num(a.mes_termino ?? a[2]))
  })).filter((a) => a.actividad).map((a) => ({ ...a, mes_termino: Math.max(a.mes_inicio, a.mes_termino || a.mes_inicio) }));
  const dias = Math.round(num(cr.plazo_dias));
  const obra = acts.find((a) => ES_OBRA.test(a.actividad));
  const mesesObra = dias ? Math.ceil(dias / 30) : obra ? obra.mes_termino - obra.mes_inicio + 1 : 0;
  const mesIniObra = obra ? obra.mes_inicio : 1;
  let ajustado = false;
  if (dias && obra && obra.mes_termino - obra.mes_inicio + 1 !== mesesObra) {
    // El plazo en días manda: la obra dura lo que dicen los días y las actividades posteriores se corren lo mismo,
    // así la carta Gantt, el calendario y los estados de pago terminan en el mismo mes.
    const antes = obra.mes_termino - obra.mes_inicio + 1, delta = obra.mes_inicio + mesesObra - 1 - obra.mes_termino;
    acts.forEach((a) => {
      if (a === obra) { a.mes_termino = obra.mes_inicio + mesesObra - 1; return; }
      if (a.mes_inicio > obra.mes_inicio) {
        a.mes_inicio = Math.max(obra.mes_inicio, a.mes_inicio + delta);
        a.mes_termino = Math.max(a.mes_inicio, a.mes_termino + delta);
      }
    });
    ajustado = true;
    avisos.push(`La actividad "${obra.actividad}" duraba ${antes} meses en la carta Gantt, pero ${dias} días corridos son ${mesesObra} meses de obra: se ajustó la carta Gantt al plazo.`);
  }
  if (plazoMaxMeses && mesesObra > plazoMaxMeses) avisos.push(`El plazo de obras (${mesesObra} meses) supera el máximo de ${plazoMaxMeses} meses de la línea de financiamiento.`);
  const inicio = /^\d{4}-\d{1,2}/.test(String(cr.inicio || '')) ? String(cr.inicio).slice(0, 7) : null;
  const actividades = acts.map((a) => ({
    ...a,
    meses: a.mes_termino - a.mes_inicio + 1,
    desde: etiquetaMes(inicio && sumarMeses(inicio, a.mes_inicio - 1)),
    hasta: etiquetaMes(inicio && sumarMeses(inicio, a.mes_termino - 1))
  }));
  // Avance físico mensual: el del formulador si suma 100 %, si no parejo.
  let pct = (cr.avance_pct || []).map(num).filter((x) => x >= 0);
  let supuesto = false;
  if (mesesObra && (pct.length !== mesesObra || Math.abs(pct.reduce((a, b) => a + b, 0) - 100) > 0.01)) {
    if (pct.length) avisos.push(`El avance mensual ingresado (${pct.length} meses, ${r2(pct.reduce((a, b) => a + b, 0))} %) no calza con ${mesesObra} meses y 100 %: se usó un avance parejo.`);
    pct = Array.from({ length: mesesObra }, () => 100 / mesesObra);
    supuesto = true;
  }
  const total = Math.round(num(totalClp));
  let acum = 0, acumClp = 0;
  const estados = pct.map((p, i) => {
    acum += p;
    const a = i === pct.length - 1 ? 100 : acum;
    const ac = Math.round((total * a) / 100);
    const monto = ac - acumClp;
    acumClp = ac;
    const mes = mesIniObra + i;
    return { n: i + 1, mes, periodo: etiquetaMes(inicio && sumarMeses(inicio, mes - 1)), avance_pct: r2(p), acumulado_pct: r2(a), monto_clp: monto, acumulado_clp: ac };
  });
  const fIni = inicio && sumarMeses(inicio, mesIniObra - 1);
  let termino = null;
  if (fIni && dias) {
    const d = new Date(Date.UTC(fIni.anio, fIni.mes - 1, 1 + dias - 1));
    termino = `${d.getUTCDate()} de ${MESES_LARGOS[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
  }
  const mesesTotal = actividades.reduce((m, a) => Math.max(m, a.mes_termino), 0) || mesesObra;
  return {
    inicio, inicio_txt: fIni ? `${MESES_LARGOS[fIni.mes - 1]} de ${fIni.anio}` : null, plazo_dias: dias || null, meses_obra: mesesObra,
    mes_inicio_obra: mesIniObra, termino_obras_txt: termino, meses_total: mesesTotal,
    mes_termino_obra: mesesObra ? mesIniObra + mesesObra - 1 : null, ajustado,
    actividades, estados_pago: estados, avance_supuesto: supuesto, avisos
  };
}

/**
 * Matriz numérica completa del proyecto (compuerta antes de redactar).
 * Devuelve las cifras que el redactor debe copiar tal cual y la lista de datos que faltan.
 */
/**
 * Demanda, oferta y déficit cerrados en un solo punto: el texto y las tablas usan estas mismas cifras.
 * proyección geométrica: demanda_t = round(pob × (1 + crec)^t × coef).
 */
export function calcularDemanda({ poblacion_objetivo, coeficiente = 1, oferta = 0, crecimiento_pct = 0, crecimiento_demanda_pct, horizonte = 10, anio_base } = {}) {
  const pob = num(poblacion_objetivo), coef = num(coeficiente) || 1, of = num(oferta), r = num(crecimiento_pct) / 100, rd = crecimiento_demanda_pct === undefined ? r : num(crecimiento_demanda_pct) / 100;
  if (!pob || coeficiente === null) return null; // coeficiente null: falta el dato de demanda, no se inventa
  const proy = [];
  for (let t = 0; t <= horizonte; t++) { const p = Math.round(pob * Math.pow(1 + r, t)); const d = Math.round(rd === r ? p * coef : pob * coef * Math.pow(1 + rd, t)); proy.push({ anio: anio_base ? anio_base + t : t, poblacion: p, demanda: d, deficit: Math.max(0, d - of) }); }
  const b = proy[0], a1 = proy[1] || b, f = proy[proy.length - 1];
  return {
    poblacion_objetivo_base: pob, coeficiente_demanda: coef, oferta_actual: of,
    demanda_anio_base: b.demanda, deficit_anio_base: b.deficit,
    demanda_anio_1: a1.demanda, deficit_anio_1: a1.deficit,
    demanda_ultimo_anio: f.demanda, deficit_ultimo_anio: f.deficit,
    proyeccion: proy
  };
}

/** Desagregación por sexo en un solo punto (tabla y párrafo): mujeres = total − hombres. */
export function sexoObjetivo(total, hombresRef, mujeresRef) {
  const T = num(total), h = num(hombresRef), m = num(mujeresRef);
  if (!T || !(h + m)) return null;
  const H = Math.round(T * h / (h + m));
  return { hombres_objetivo: H, mujeres_objetivo: T - H, pct_hombres: H / T, pct_mujeres: (T - H) / T };
}

// Líneas con tope propio: clave de sni_master_params.json donde está. Las demás líneas no tienen tope.
const PARAMS_DE_LINEA = { fril: 'fril_2026', fndr_menor_5000: 'fndr_menor_5000_2026' };

/** reglas (opcional): las de la modalidad (core/modalidades/): requiere_om, evaluacion, plazo_max_meses, plazo_en. */
export function calcularMatriz(projectData, masterParams, reglas = {}) {
  const U = utmDe(projectData, masterParams);
  const tsd = num(projectData.tasa_descuento) || masterParams?.tasa_social_descuento?.[String(projectData.anio_base)] || 0.055;
  const H = num(projectData.horizonte_evaluacion_anios) || 10;
  const pendientes = [];
  const pres = calcularPresupuesto(projectData.presupuesto, U.valor);
  const om = calcularOM(projectData.om);
  const montoDeclaradoUtm = num(projectData.monto_utm);
  if (!pres.filas.length) pendientes.push('presupuesto por partida (partida, categoría y monto en pesos)');
  if (reglas.requiere_om !== false && !om.filas.length && !num(projectData.costo_operacion_anual)) pendientes.push('costos anuales de operación y mantención por componente');
  const total = pres.total_clp || Math.round(montoDeclaradoUtm * U.valor);
  const omAnual = om.total_anual_clp || num(projectData.costo_operacion_anual);
  const presEval = pres.filas.length ? pres : calcularPresupuesto(total ? [{ partida: 'Inversión total (sin desglose)', categoria: 'obras_civiles', monto_clp: total }] : [], U.valor);
  const linea = String(projectData.linea_financiamiento || '').toLowerCase();
  const cfgLinea = masterParams?.[PARAMS_DE_LINEA[linea]];
  const topeUtm = num(cfgLinea?.tope_utm ?? cfgLinea?.tope_utm_exclusivo);
  const tope = topeUtm ? { utm: topeUtm, clp: Math.round(topeUtm * U.valor), holgura_clp: Math.round(topeUtm * U.valor) - total, holgura_utm: r2(topeUtm - total / U.valor) } : null;
  const plazoMax = num(cfgLinea?.plazo_ejecucion_meses) || num(reglas.plazo_max_meses);
  const crono = calcularCronograma(projectData.cronograma, total, plazoMax);
  if (!crono.inicio) pendientes.push('mes de inicio del cronograma (licitación)');
  if (!crono.plazo_dias) pendientes.push(`plazo de ejecución ${reglas.plazo_de || 'de las obras'} en días corridos`);
  if (!crono.actividades.length) pendientes.push('carta Gantt (actividades con mes de inicio y término)');
  const ev = total && reglas.evaluacion !== false ? evaluarCostoEficiencia({ presupuesto: presEval, omAnual, horizonte: H, tsd, masterParams, ueAnuales: projectData.ue_anuales_evaluacion }) : null;
  return {
    utm: U,
    tsd,
    horizonte: H,
    monto_clp: total,
    monto_utm: r2(total / U.valor),
    monto_utm_declarado: montoDeclaradoUtm || null,
    tope,
    margen_deportivo_clp: pres.deportivo_clp ? pres.deportivo_clp - Math.ceil(pres.total_clp * 0.5) : null,
    umbral_deportivo_clp: pres.filas.length ? Math.ceil(pres.total_clp * 0.5) : null,
    presupuesto: pres,
    om,
    om_anual_clp: omAnual,
    evaluacion: ev,
    cronograma: crono,
    demanda: calcularDemanda({ poblacion_objetivo: projectData.poblacion_objetivo, coeficiente: projectData.coeficiente_demanda, oferta: projectData.oferta_actual, crecimiento_pct: projectData.crecimiento_pct, crecimiento_demanda_pct: projectData.crecimiento_demanda_pct, horizonte: H, anio_base: num(projectData.anio_base) || undefined }),
    sexo: sexoObjetivo(projectData.poblacion_objetivo, projectData.hombres_area, projectData.mujeres_area),
    evaluacion_sin_desglose: !pres.filas.length,
    pendientes
  };
}
