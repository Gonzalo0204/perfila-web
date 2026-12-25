// core/modalidades/fndr_8.js — Fondo 8 % del FNDR: concurso para organizaciones, sin evaluación social ni VAC/CAE.
// Las bases cambian por región y ninguna hereda las de otra: Región Metropolitana en fndr_8.json; las demás en
// fndr_8_regiones.json, el mismo archivo que lee la app (app/viascfg.js). Lo que una región no publica solo se avisa.
import { esRM, normalizar } from '../elegibilidad.js';
import { leer, num, pesos, pct, lista, hay } from './util.js';

const CFG = leer('./fndr_8.json');
const REG = leer('./fndr_8_regiones.json').regiones;
export const PARAMS = CFG;
export const REGIONES = REG;
export const id = 'fndr_8';
export const lineas = ['fndr_8'];
const bases = (p) => (hay(p.region) && esRM(p.region) ? CFG.metropolitana : null);
/** Bases de una región distinta de la Metropolitana, o null si no están cargadas. */
export function regional(p) {
  if (!hay(p.region) || esRM(p.region)) return null;
  const k = Object.keys(REG).find((x) => new RegExp(REG[x].patron).test(normalizar(p.region)));
  return k ? { region: k, ...REG[k] } : null;
}
const lineaDe = (p) => String(p.linea_8 || '').replace(/^seguridad.*/, 'seguridad');
const maximo = (L, p) => (p.postula_municipio && L.max_municipio) || L.max;
const areas = (L) => (L.areas || []).map(([n, m]) => `${n}, ${pesos(m)}`).join('; ');
export const reglas = (p) => ({
  sin_rs: true, requiere_om: false, evaluacion: false, obra: false, pie_iva: false,
  plazo_max_meses: (bases(p) || regional(p))?.plazo_max_meses ?? undefined, plazo_nombre: 'PLAZO DE EJECUCIÓN DEL PROYECTO', plazo_de: 'del proyecto',
  rol: 'Actúa como formulador senior de fondos concursables para organizaciones sociales en Chile.',
  cierre: 'problema, participantes, actividades principales y monto solicitado'
});
export const metodologia = () => ['fndr_8', 'fondo_8.json'];

/** Tramo de montos: regional desde dos comunas; en una comuna, seguridad tiene un máximo propio. */
export function tramo(p) {
  if (num(p.comunas_beneficiadas) >= 2) return 'regional';
  return /^seguridad/.test(p.linea_8 || '') ? 'comunal_seguridad' : 'comunal';
}
const suma = (p, k) => (p.presupuesto || []).filter((r) => r.item_8 === k).reduce((a, r) => a + num(r.monto_clp), 0);

export function qa({ projectData: p, matriz, errors, warnings }) {
  if (p.fines_de_lucro) errors.push('[QA-F8-01 ORGANIZACIÓN] El 8 % es solo para instituciones sin fines de lucro.');
  const B = bases(p);
  if (!B) { qaRegional({ p, matriz, errors, warnings }); return; }
  const total = matriz.monto_clp, t = tramo(p), ambito = t === 'regional' ? 'regional' : 'comunal', M = B.montos_clp[t];
  if (total && (total < M.min || total > M.max)) errors.push(`[QA-F8-02 MONTO] ${pesos(total)} está fuera del rango ${ambito} (${pesos(M.min)} a ${pesos(M.max)}).`);
  if (matriz.cronograma.meses_obra > B.plazo_max_meses) errors.push(`[QA-F8-03 PLAZO] El proyecto dura ${matriz.cronograma.meses_obra} meses y el máximo es ${B.plazo_max_meses}.`);
  if (!hay(p.antiguedad_anios)) warnings.push('[QA-F8-04 ANTIGÜEDAD] Falta la antigüedad de la organización.');
  else if (num(p.antiguedad_anios) < B.antiguedad_min_anios) errors.push(`[QA-F8-04 ANTIGÜEDAD] La organización debe tener al menos ${B.antiguedad_min_anios} años (tiene ${p.antiguedad_anios}).`);
  if (p.postula_municipio && p.linea_8 && !B.lineas_municipio.includes(p.linea_8)) errors.push(`[QA-F8-05 MUNICIPIO] Un municipio no puede postular a la línea "${p.linea_8}".`);
  if (!hay(p.linea_8)) warnings.push(`[QA-F8-06 LÍNEA] Falta la línea del concurso (${Object.keys(B.inversion_max_pct).join(', ')}).`);
  if (!total || !(p.presupuesto || []).some((r) => r.item_8)) { warnings.push('[QA-F8-07 ÍTEMS] Clasifica el presupuesto por ítem (difusion, inversion, honorarios, operacion, administracion) para verificar los topes.'); return; }
  const D = B.difusion_pct[ambito], dif = (suma(p, 'difusion') / total) * 100, inv = (suma(p, 'inversion') / total) * 100, maxInv = B.inversion_max_pct[p.linea_8], adm = suma(p, 'administracion');
  if (dif > D.max && total > B.difusion_pct.sin_maximo_hasta_clp) errors.push(`[QA-F8-08 DIFUSIÓN] La difusión es ${pct(dif)} y el máximo ${ambito} es ${D.max} %.`);
  if (dif < D.min) errors.push(`[QA-F8-08 DIFUSIÓN] La difusión es ${pct(dif)} y el mínimo ${ambito} es ${D.min} %.`);
  if (maxInv && inv > maxInv) errors.push(`[QA-F8-09 INVERSIÓN] La inversión es ${pct(inv)} y el máximo de la línea es ${maxInv} %.`);
  if (adm > B.administracion_max_clp[ambito]) errors.push(`[QA-F8-10 ADMINISTRACIÓN] Los gastos administrativos (${pesos(adm)}) superan ${pesos(B.administracion_max_clp[ambito])}.`);
}

/** Revisión con las bases de la región. Solo comprueba lo que esas bases publican. */
function qaRegional({ p, matriz, errors, warnings }) {
  const R = regional(p);
  if (!R) { warnings.push('[QA-F8-00 BASES] Perfila no tiene cargadas las bases de esta región. Revisa montos, plazo y topes en las bases del concurso.'); return; }
  const total = matriz.monto_clp, k = lineaDe(p), L = R.lineas[k], cita = `bases ${R.anio} de ${R.region}`;
  warnings.push(`[QA-F8-00 BASES] Se usan las ${cita} (${R.resolucion}). Revisa si ya hay bases nuevas.${R.falta ? ` Sin fuente oficial: ${R.falta.join(', ')}.` : ''}`);
  if (R.plazo_max_meses && matriz.cronograma.meses_obra > R.plazo_max_meses) errors.push(`[QA-F8-03 PLAZO] El proyecto dura ${matriz.cronograma.meses_obra} meses y el máximo es ${R.plazo_max_meses} (${cita}).`);
  if (R.antiguedad_min_anios && !p.postula_municipio) {
    if (!hay(p.antiguedad_anios)) warnings.push('[QA-F8-04 ANTIGÜEDAD] Falta la antigüedad de la organización.');
    else if (num(p.antiguedad_anios) < R.antiguedad_min_anios) errors.push(`[QA-F8-04 ANTIGÜEDAD] La organización debe tener al menos ${R.antiguedad_min_anios} años (tiene ${p.antiguedad_anios}).`);
  }
  if (p.postula_municipio && k && R.lineas_municipio && !R.lineas_municipio.includes(k)) errors.push(`[QA-F8-05 MUNICIPIO] Un municipio no puede postular a la línea "${k}" (${cita}).`);
  if (!k) { warnings.push(`[QA-F8-06 LÍNEA] Falta la línea del concurso (${Object.keys(R.lineas).join(', ')}).`); return; }
  if (!L) warnings.push(`[QA-F8-02 MONTO] Las ${cita} no informan el monto de la línea "${k}".`);
  else if (total && (total > maximo(L, p) || total < (L.min || 0))) errors.push(`[QA-F8-02 MONTO] ${pesos(total)} está fuera del rango de la línea (${L.min ? `${pesos(L.min)} a ` : 'hasta '}${pesos(maximo(L, p))}, ${cita}).`);
  else if (total && L.areas && total > Math.min(...L.areas.map((x) => x[1]))) warnings.push(`[QA-F8-02 MONTO] El máximo depende del área: ${areas(L)}.`);
  if (!total || !(p.presupuesto || []).some((r) => r.item_8)) return;
  const D = R.difusion || {}, clp = suma(p, 'difusion'), dif = (clp / total) * 100, inv = (suma(p, 'inversion') / total) * 100, hon = (suma(p, 'honorarios') / total) * 100;
  const lo = D.min_clp || D.fijo_clp || 0, hi = D.max_clp || D.fijo_clp || Infinity, maxInv = (R.inversion_max_pct || {})[k];
  if (D.max && dif > D.max) (D.superable ? warnings : errors).push(`[QA-F8-08 DIFUSIÓN] La difusión es ${pct(dif)} y el máximo es ${D.max} % (${cita}).`);
  if (D.min && dif < D.min) errors.push(`[QA-F8-08 DIFUSIÓN] La difusión es ${pct(dif)} y el mínimo es ${D.min} % (${cita}).`);
  if (clp < lo || clp > hi) errors.push(`[QA-F8-08 DIFUSIÓN] La difusión es ${pesos(clp)} y las ${cita} piden ${lo === hi ? pesos(lo) : `entre ${pesos(lo)} y ${pesos(hi)}`}.`);
  if (maxInv && inv > maxInv) errors.push(`[QA-F8-09 INVERSIÓN] La inversión es ${pct(inv)} y el máximo de la línea es ${maxInv} % (${cita}).`);
  if (R.honorarios_max_pct && hon > R.honorarios_max_pct) errors.push(`[QA-F8-11 HONORARIOS] Los honorarios son ${pct(hon)} y el máximo es ${R.honorarios_max_pct} % (${cita}).`);
}

function contextoRegional(p, R) {
  const L = R.lineas[lineaDe(p)], D = R.difusion || {}, inv = (R.inversion_max_pct || {})[lineaDe(p)];
  const dif = D.fijo_clp ? `${pesos(D.fijo_clp)} fijos` : D.max_clp ? `${pesos(D.min_clp)} a ${pesos(D.max_clp)}` : D.min && D.max ? `${D.min} % a ${D.max} % del total` : D.max ? `hasta ${D.max} % del total` : D.min ? `desde ${D.min} % del total` : '';
  const datos = [`Bases: ${R.concurso}, ${R.region} (${R.resolucion})`, L ? `Monto de la línea: ${L.min ? `${pesos(L.min)} a ` : 'hasta '}${pesos(maximo(L, p))}${L.areas ? ` (por área: ${areas(L)})` : ''}` : '',
    R.plazo_max_meses ? `Plazo máximo: ${R.plazo_max_meses} meses${R.plazo_txt ? ` (${R.plazo_txt})` : ''}` : R.plazo_txt ? `Plazo: ${R.plazo_txt}` : '', R.antiguedad_min_anios ? `Antigüedad mínima: ${R.antiguedad_min_anios} años` : '',
    dif ? `Difusión: ${dif}` : '', inv ? `Inversión: hasta ${inv} %` : '', ...(R.notas || [])].filter(Boolean);
  return `
=== FONDO 8 % FNDR, BASES ${R.anio} DE LA REGIÓN (USO OBLIGATORIO) ===
${lista(datos)}
- Es un concurso: NO escribas VAC, CAE, tasa social de descuento, alternativas ni costos de operación municipal.
- No cites reglas de otra región.${!L || R.falta ? ` Sin dato oficial: ${[...(L ? [] : ['monto de la línea']), ...(R.falta || [])].join(', ')}. No lo cites ni lo supongas.` : ''}
===================================================================
`;
}

export function contexto({ projectData: p }) {
  const B = bases(p), R = regional(p);
  if (R) return contextoRegional(p, R);
  if (!B) return '\n=== FONDO 8 % FNDR ===\n- No hay bases cargadas para esta región: no cites montos máximos, plazos ni topes; escribe [completar: bases del concurso regional].\n======================\n';
  const t = tramo(p), a = t === 'regional' ? 'regional' : 'comunal', M = B.montos_clp[t], D = B.difusion_pct[a];
  return `
=== PARÁMETROS OFICIALES FONDO 8 % FNDR 2026 (USO OBLIGATORIO) ===
- Bases: ${B.resolucion}
- Monto ${a}: ${pesos(M.min)} a ${pesos(M.max)} | Plazo máximo: ${B.plazo_max_meses} meses | Antigüedad mínima: ${B.antiguedad_min_anios} años
- Difusión: ${D.min} % a ${D.max} % del total${B.inversion_max_pct[p.linea_8] ? ` | Inversión: hasta ${B.inversion_max_pct[p.linea_8]} %` : ''} | Administración: hasta ${pesos(B.administracion_max_clp[a])}
- Es un concurso: NO escribas VAC, CAE, tasa social de descuento, alternativas ni costos de operación municipal.
- Criterios de evaluación:
${lista(B.criterios)}
- Prohibiciones:
${lista(B.prohibiciones)}
- Documentos:
${lista(B.checklist, '- [ ]')}
===================================================================
`;
}
