// core/desde_web.js
// Traduce un proyecto tal como lo guarda la app web (objeto P de app/: P.meta, P.claves, P.v para FRIL y Circular 33,
// P.g + P.s31 para el menor a 5.000 UTM) a los datos de entrada del motor Core (projectData).
// No calcula nada nuevo: solo copia, suma cantidades × precios y reparte gastos generales e IVA en las partidas
// para que cada partida quede con su monto final y el total cuadre al peso con el de la app.

import { resumirNodo, rolValido } from './textos.js';

const num = (x) => {
  if (typeof x === 'number') return Number.isFinite(x) ? x : 0;
  let s = String(x ?? '').replace(/[$\s]/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};
const txt = (x) => String(x ?? '').trim();
const FONDO_S31 = /menor a 5\.000 UTM/i;
const ACTIVOS_C33 = ['c33-veh', 'c33-maq', 'c33-mob', 'c33-alarmas'];

/** Categoría BIP de una partida de la app por su nombre (lo demás es obra civil). */
function categoriaPartida(nombre) {
  const t = String(nombre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/equipamiento/.test(t)) return 'equipamiento';
  if (/\bequipos?\b|vehicul/.test(t)) return 'equipos';
  if (/\bito\b|inspeccion tecnica|asesori|consultori/.test(t)) return 'asesorias';
  if (/gastos? administrativ/.test(t)) return 'gastos_administrativos';
  return 'obras_civiles';
}

/** Reparte `total` entre las filas en proporción a `base` y deja la diferencia de redondeo en la fila mayor. */
function prorratear(filas, total) {
  const suma = filas.reduce((a, f) => a + f.base, 0);
  if (!suma) return filas.map((f) => ({ ...f, monto_clp: 0 }));
  const out = filas.map((f) => ({ ...f, monto_clp: Math.round((f.base * total) / suma) }));
  const dif = Math.round(total) - out.reduce((a, f) => a + f.monto_clp, 0);
  if (dif) out.reduce((m, f) => (f.monto_clp > m.monto_clp ? f : m), out[0]).monto_clp += dif;
  return out.map(({ base, ...f }) => f);
}

function lineaDe(P) {
  const fondo = (P.claves && P.claves.fondo) || (P.meta && P.meta.fuente) || '';
  if (P.g && FONDO_S31.test(fondo)) return 'fndr_menor_5000';
  const v = P.v;
  if (!v) return null;
  if (v.via === 'fril') return 'fril';
  if (v.via === 'c33') {
    if (v.tip === 'c33-est') return null;
    if (v.tip === 'c33-emerg') return 'circular_33_emergencia';
    return ACTIVOS_C33.includes(v.tip) ? 'circular_33_activos' : 'circular_33_conservacion';
  }
  return null;
}

const NO_SOPORTADO = 'El informe completo con el motor está disponible para FRIL, Circular 33 (conservación y activos) y proyectos menores a 5.000 UTM. Para esta vía usa la descarga habitual del Word.';

function cronogramaDe(P) {
  const c = P.crono || {};
  return {
    inicio: txt(c.inicio) || null,
    plazo_dias: num(c.dias) || (P.v && num(P.v.plazo) ? num(P.v.plazo) * 30 : 0) || null,
    actividades: (P.gantt || []).map((g) => ({ actividad: txt(g[0]), mes_inicio: num(g[1]), mes_termino: num(g[2]) })).filter((a) => a.actividad),
    avance_pct: String(c.ep || '').split(/[;\s]+/).map((x) => x.trim()).filter(Boolean).map(num)
  };
}

function comunes(P, linea) {
  const M = P.meta || {}, K = P.claves || {}, T = P.textos || {};
  const pr = P.problema || {};
  return {
    project_id: txt(M.idi) || txt(P.id) || 'sin-id',
    nombre: txt(M.nombre) || '[completar: nombre de la iniciativa]',
    comuna: txt(K.comuna || M.comuna),
    region: txt(K.region || M.region),
    institucion: txt(K.institucion || M.institucion),
    unidad_tecnica: txt(K.institucion || M.institucion),
    linea_financiamiento: linea,
    anio_base: String(new Date().getFullYear()),
    tasa_descuento: 0.055,
    tipo_iniciativa: 'publica',
    rol: rolValido(K.rol) ? txt(K.rol) : '',
    erd: txt(K.erd),
    pladeco: txt([K.pladeco, K.pladecoAnio && `(${K.pladecoAnio})`].filter(Boolean).join(' ')),
    problema: txt(pr.central),
    problema_central_resumen: ((P.edit || {})['problema.centralCorto'] && txt(pr.centralCorto)) || resumirNodo(pr.central),
    objetivo_general: txt((P.objetivos || {}).general),
    objetivo_general_resumen: ((P.edit || {})['objetivos.generalCorto'] && txt((P.objetivos || {}).generalCorto)) || resumirNodo((P.objetivos || {}).general),
    justificacion: txt(T.justificacion),
    cronograma: cronogramaDe(P)
  };
}

/** Proyecto con varios recintos (app/puntos.js, solo en el navegador): dirección y rol de cada uno. */
function conRecintos(P, d) {
  const PT = globalThis.PerfilaPuntos;
  if (!PT || !PT.multi(P)) return d;
  const L = PT.lista(P), une = (k) => L.filter((p) => p[k]).map((p) => `${p.cod}${k === 'dir' && p.nom ? ' ' + p.nom : ''}: ${p[k]}`).join('; ');
  return Object.assign(d, { direccion: une('dir') || d.direccion, rol: une('rol') || d.rol, terreno: PT.tenencias(L) });
}

function desdeVia(P, linea) {
  const v = P.v, K = P.claves || {};
  const adm = (k) => (P.adm || {})[k] === 'si'; // respuestas de la pregunta de admisibilidad (app/admis.js)
  const d = comunes(P, linea);
  let presupuesto = [];
  if (ACTIVOS_C33.includes(v.tip)) {
    const cot = (v.cotiz || []).filter((c) => num(c[1]) > 0);
    // Misma elección que la app: menor VAC si las vidas útiles son iguales, menor CAE si difieren (tasa social de 5,5 %, precios sociales).
    const fi = /veh|amb/.test(String(v.tip)) ? 1 / 1.19 / 1.0071 : 0.8318;
    const costo = (c) => { const n = num(c[2]) || num(v.vida) || 1, a = (1 - 1.055 ** -n) / 0.055, vac = num(c[1]) * fi + (num(c[3]) / 1.19) * a; return { vac, cae: vac / a, n }; };
    const iguales = cot.every((c) => costo(c).n === costo(cot[0]).n), val = (c) => (iguales ? costo(c).vac : costo(c).cae);
    const elegida = cot.reduce((m, c) => (!m || val(c) < val(m) ? c : m), null);
    const cant = Math.max(1, num(v.cant) || 1);
    if (elegida) presupuesto = [{ codigo: '1', partida: `Adquisición (${cant} u.)${txt(elegida[0]) ? ' según cotización de ' + txt(elegida[0]) : ''}`, categoria: v.tip === 'c33-mob' ? 'equipamiento' : 'equipos', monto_clp: Math.round(num(elegida[1]) * cant), vida_util_anios: num(elegida[2]) || num(v.vida) || undefined }];
    d.cotizaciones_respaldo = cot.length;
    d.tipo_activo = v.tip === 'c33-mob' ? 'equipamiento' : 'equipos';
    d.proveedor_unico = Boolean(v.provUnico);
    d.incluye_obra_civil = adm('c33_obra');
  } else {
    const pa = (v.partidas || []).map((r) => ({ partida: txt(r[0]), base: num(r[2]) * num(r[3]) })).filter((r) => r.partida && r.base > 0);
    const cd = pa.reduce((a, r) => a + r.base, 0);
    const gg = num(v.gg) / 100;
    let total = Math.round(cd * (1 + gg) * 1.19);
    const me = num(v.montoEst);
    if (me && Math.abs(total - me) <= Math.max(5, pa.length * 2)) total = me; // mismo ajuste que app/gen3.js calc()
    const vida = num(v.alt1 && v.alt1.vida);
    presupuesto = prorratear(pa.map((r, i) => ({ codigo: String(i + 1), partida: r.partida, categoria: categoriaPartida(r.partida), base: r.base })), total)
      .map((r) => (vida && r.categoria === 'obras_civiles' ? { ...r, vida_util_anios: vida } : r));
    if (v.via === 'c33') d.costo_reposicion_clp = num(v.costoRepo) || undefined;
    if (v.tip === 'c33-vial') d.es_pavimento = true;
    if (v.tip === 'c33-emerg' && (v.docs || {}).decreto === 'ok') d.acto_emergencia = 'Decreto o resolución adjunta';
    if (gg) d.gastos_generales_pct = num(v.gg);
    d.nota_presupuesto = gg ? `Cada partida incluye su parte de los gastos generales y utilidades (${num(v.gg)} %) y del IVA (19 %).` : 'Cada partida incluye su parte del IVA (19 %).';
  }
  const om = num(v.mantCosto) ? [{ componente: txt(v.mantResp) ? `Mantención anual (${txt(v.mantResp)})` : 'Mantención anual', monto_anual_clp: num(v.mantCosto) }] : [];
  const terreno = txt(v.terreno || K.terreno);
  return Object.assign(d, {
    sector: txt(v.lugar || v.sector),
    direccion: txt(v.direccion || K.direccion),
    tipologia: txt(v.tip),
    proceso: txt(v.accion),
    etapa: 'ejecucion',
    terreno: { propio: 'Terreno municipal propio', comodato: 'Terreno en comodato o concesión', concesion: 'Terreno en comodato o concesión', bnup: 'Bien nacional de uso público', compra: 'Terreno por adquirir' }[terreno] || terreno,
    terreno_regularizado: terreno !== 'compra' && !adm('fril_terr'),
    es_fraccionamiento: adm('fril_frac'),
    es_mantencion: adm('fril_mant'),
    aumenta_superficie: adm('c33_sup') || undefined,
    cambia_materialidad: adm('c33_mat') || undefined,
    beneficiarios_directos: num(v.benefDir) || undefined,
    beneficiarios_indirectos: num(v.benefInd) || undefined,
    situacion_actual: txt(v.situacion),
    descripcion_obras: txt(v.descripcion),
    texto_resumen: txt(v.descripcion || v.terrenoTxt),
    justificacion: txt(v.justificacion) || d.justificacion,
    responsable_om: txt(v.mantResp),
    compromiso_om: txt(v.mantTxt),
    presupuesto,
    om
  });
}

// Categoría del instructivo RM (P.s31.cat) → tipología del motor (reglas de redacción y del 50 % deportivo).
const TIPO_S31 = { calzadas: 'calzadas', aceras: 'veredas', deporte: 'deporte', 'areas verdes': 'areas_verdes' };

function desdeS31(P) {
  // Oferta efectiva desde el catastro (app/oferta.js, solo en el navegador): la misma cifra de las tablas de la app.
  const OF = globalThis.PerfilaOferta ? globalThis.PerfilaOferta.calc(P) : null;
  const g = P.g, s = P.s31 || {}, ex = s.excl || {}, K = P.claves || {};
  const d = comunes(P, 'fndr_menor_5000');
  const FT = globalThis.PerfilaFte, CA = globalThis.PerfilaCal;
  const cat = String(s.cat || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  // Alternativa elegida: la de menor CAE la decide la app; aquí se usa la 1 (la del presupuesto) salvo que la app guarde otra.
  const a = (g.alts || [])[num(g.altElegida) || 0] || {};
  const det = (g.partidas || []).map((r, i) => ({ codigo: String(i + 1), partida: txt(r[0]), categoria: r[1] || categoriaPartida(r[0]), monto_clp: Math.round(num(r[2])), deportivo: r[3] === 'si' || r[3] === true }))
    .filter((r) => r.partida && r.monto_clp > 0);
  const agregados = [['obra', 'Obras civiles (incluye diseño e ITO)', 'obras_civiles'], ['eqm', 'Equipamiento', 'equipamiento'], ['eq', 'Equipos y vehículos', 'equipos'], ['otros', 'Gastos administrativos y otros', 'gastos_administrativos'], ['ter', 'Terreno', 'terreno']]
    .filter(([k]) => num(a[k]) > 0).map(([k, n, c], i) => ({ codigo: String(i + 1), partida: n, categoria: c, monto_clp: Math.round(num(a[k])) }));
  const invAlt = agregados.reduce((t, r) => t + r.monto_clp, 0);
  const om = [['pers', 'Personal'], ['bys', 'Bienes y servicios'], ['mant', 'Mantención']].filter(([k]) => num(a[k]) > 0).map(([k, n]) => ({ componente: n, monto_anual_clp: Math.round(num(a[k])) }));
  return Object.assign(d, {
    sector: txt(g.lugar),
    direccion: txt(K.direccion),
    tipologia: TIPO_S31[cat] || txt(g.tip),
    espacio_deportivo_en_plaza: /plaza/i.test(s.sub || ''),
    proceso: txt(g.accion) || undefined,
    etapa: txt(g.etapa) || 'ejecucion',
    preinversion_aprobada: s.preinv === 'si',
    horizonte_evaluacion_anios: num(s.reg && s.reg.horizonte) || undefined,
    terreno: txt(g.terreno) || { propio: 'Terreno propio', concesion: 'Terreno en comodato o concesión', compra: 'Terreno por adquirir', bnup: 'Bien nacional de uso público' }[K.terreno] || '',
    terreno_regularizado: K.terreno !== 'compra',
    es_fraccionamiento: ex.tramos === 'si',
    requiere_eia_dia: ex.seia === 'si',
    requiere_cmn: ex.cmn === 'si',
    requiere_seim: ex.seim === 'si',
    requiere_gestion_terreno: ex.terreno === 'si',
    es_empresa_publica: ex.empresa === 'si',
    subsidio_redes_electricas_gas: ex.subsidio === 'si',
    poblacion_objetivo: num(g.pobObj) || undefined,
    coeficiente_demanda: FT && FT.falta(P) ? null : num(g.coef) || undefined,
    metodo_demanda: globalThis.PerfilaG2 && globalThis.PerfilaG2.fraseDem ? globalThis.PerfilaG2.fraseDem(P) || undefined : undefined,
    deficit_calidad: CA ? CA.frase(P) || undefined : undefined,
    deficit_calidad_detalle: CA && CA.activa(P) ? CA.filas(P).map((r) => ({ aspecto: txt(r[0]), hoy: txt(r[1]), exigencia: txt(r[2]), respaldo: txt(r[3]) })) : undefined,
    oferta_actual: OF && OF.aplica ? OF.v : num(g.ofertaActual) || 0,
    oferta_info: OF && OF.aplica ? globalThis.PerfilaOferta.info(OF) : undefined,
    crecimiento_pct: num(g.crec) || 0,
    crecimiento_demanda_pct: FT ? FT.crec(P) : undefined,
    unidad_demanda: txt(g.unidad) || undefined,
    hombres_area: (K.uvInfo || []).reduce((a, u) => a + (Array.isArray(u && u.h) ? num(u.h[0]) : 0), 0) || undefined,
    mujeres_area: (K.uvInfo || []).reduce((a, u) => a + (Array.isArray(u && u.h) ? num(u.h[1]) : 0), 0) || undefined,
    catastro: ((P.ev || {}).cat || []).filter((r) => r && txt(r[0])).map((r) => ({ nombre: txt(r[0]), tipo: txt(r[1]), estado: txt(r[2]), distancia_m: num(r[3]) || null })),
    situacion_actual: txt(g.situacionBase),
    descripcion_obras: txt(a.desc),
    texto_resumen: txt([a.nombre, a.desc].filter(Boolean).join(': ')),
    responsable_om: txt(g.finOp),
    compromiso_om: txt(g.gestion),
    oferta_actual_texto: txt(g.ofertaDesc),
    modelo_gestion: txt(g.gestion),
    financiamiento_operacion: txt(g.finOp),
    // Con detalle por partida, el total de la alternativa se declara para que la QA verifique que cuadren al peso.
    monto_total_declarado_clp: det.length && invAlt ? invAlt : undefined,
    gastos_generales_pct: det.length && num(g.gg) ? num(g.gg) : undefined,
    presupuesto: det.length ? det : agregados,
    om
  });
}

/**
 * @returns {{ ok: true, proyecto: object } | { ok: false, error: string }}
 */
export function proyectoDesdeWeb(P) {
  if (!P || typeof P !== 'object') return { ok: false, error: 'Falta el proyecto' };
  const linea = lineaDe(P);
  if (!linea) return { ok: false, error: NO_SOPORTADO };
  const proyecto = conRecintos(P, linea === 'fndr_menor_5000' ? desdeS31(P) : desdeVia(P, linea));
  Object.keys(proyecto).forEach((k) => (proyecto[k] === undefined || proyecto[k] === '') && delete proyecto[k]);
  return { ok: true, proyecto };
}
