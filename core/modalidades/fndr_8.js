// core/modalidades/fndr_8.js — Fondo 8 % del FNDR: concurso para organizaciones, sin evaluación social ni VAC/CAE.
// Parámetros en fndr_8.json. Las bases cambian por región: solo están cargadas las de la Región Metropolitana.
import { esRM } from '../elegibilidad.js';
import { leer, num, pesos, pct, lista, hay } from './util.js';

const CFG = leer('./fndr_8.json');
export const PARAMS = CFG;
export const id = 'fndr_8';
export const lineas = ['fndr_8'];
const bases = (p) => (hay(p.region) && esRM(p.region) ? CFG.metropolitana : null);
export const reglas = (p) => ({
  sin_rs: true, requiere_om: false, evaluacion: false, obra: false, pie_iva: false,
  plazo_max_meses: bases(p)?.plazo_max_meses, plazo_nombre: 'PLAZO DE EJECUCIÓN DEL PROYECTO', plazo_de: 'del proyecto',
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
  if (!B) { warnings.push('[QA-F8-00 BASES] Perfila solo tiene cargadas las bases 2026 de la Región Metropolitana. Revisa montos, plazo y topes en las bases de tu región.'); return; }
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

export function contexto({ projectData: p }) {
  const B = bases(p);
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
