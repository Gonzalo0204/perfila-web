// core/modalidades/circular_33.js — Circular 33. Son cuatro líneas con reglas distintas: conservación, activos, estudios y
// emergencia. Parámetros y fuentes en circular_33.json.
import { esRM } from '../elegibilidad.js';
import { leer, num, pesos, pct, lista, hay } from './util.js';

const CFG = leer('./circular_33.json');
export const PARAMS = CFG;
export const id = 'circular_33';
export const lineas = ['circular_33_conservacion', 'circular_33_activos', 'circular_33_estudios', 'circular_33_emergencia'];
const lineaDe = (p) => String(p.linea_financiamiento || '').toLowerCase();

const REGLAS = {
  circular_33_conservacion: { sin_rs: true, requiere_om: true },
  circular_33_emergencia: { sin_rs: true, requiere_om: true },
  circular_33_activos: { sin_rs: true, requiere_om: true, obra: false, plazo_nombre: 'PLAZO DE LA ADQUISICIÓN', plazo_de: 'de la adquisición', cierre: 'necesidad, bien que se adquiere, cotización elegida, inversión y costo anual de operación' },
  circular_33_estudios: { sin_rs: true, requiere_om: false, evaluacion: false, obra: false, pie_iva: false, plazo_nombre: 'PLAZO DE DESARROLLO DEL ESTUDIO', plazo_de: 'del estudio', cierre: 'vacío de información, objetivo del estudio, productos y presupuesto' }
};
export const reglas = (p) => REGLAS[lineaDe(p)];
const ARCHIVO = { circular_33_conservacion: 'conservacion_subt31', circular_33_activos: 'activos_subt29', circular_33_estudios: 'estudios_subt22', circular_33_emergencia: 'emergencia_subt31' };
export const metodologia = (p) => ['circular_33', ARCHIVO[lineaDe(p)] + '.json'];

function topeReposicion({ projectData, matriz, errors, warnings }, codigo, T, salida) {
  const repo = num(projectData.costo_reposicion_clp);
  if (!repo) { warnings.push(`[${codigo}] Falta el costo de reposición del activo: sin él no se puede verificar el límite del 30 %.`); return; }
  const r = matriz.monto_clp / repo;
  if (T.estricto ? r >= T.valor : r > T.valor) errors.push(`[${codigo}] El costo (${pesos(matriz.monto_clp)}) es el ${pct(r * 100)} del costo de reposición (${pesos(repo)}) y el límite es 30 %. ${salida}`);
}

/** Tres cotizaciones; en la RM, el mobiliario y equipamiento (juegos, mobiliario urbano) pide dos. */
export const cotizacionesMin = (p) => (p.tipo_activo === 'equipamiento' && hay(p.region) && esRM(p.region) ? CFG.circular_33_activos.cotizaciones_min_rm.equipamiento : CFG.circular_33_activos.cotizaciones_min.valor);

const QA = {
  circular_33_conservacion(x) {
    const { projectData, matriz, errors, warnings } = x, C = CFG.circular_33_conservacion;
    const m2 = num(projectData.aumento_superficie_m2);
    if (m2 > 0 || projectData.aumenta_superficie) errors.push(`[QA-C33C-01 SUPERFICIE] Una Conservación por Circular 33 no puede aumentar la superficie ni cambiar el destino${m2 > 0 ? ` (se detectó: ${m2} m²)` : ''}: es una Ampliación u otro proceso (NIP 2026, 2.2.2.3).`);
    if (!projectData.es_pavimento) topeReposicion(x, 'QA-C33C-02 COSTO DE REPOSICIÓN', C.max_costo_reposicion, 'Postúlala como proyecto al SNI.');
    if (projectData.es_pavimento && projectData.cambia_materialidad) errors.push('[QA-C33C-05 PAVIMENTOS] La conservación de pavimentos y veredas no puede cambiar la materialidad ni la capacidad de la vía (Oficio Circular N° 33, 4 letra b).');
    const eq = matriz.presupuesto.por_categoria.filter((c) => c.categoria === 'equipamiento' || c.categoria === 'equipos').reduce((a, c) => a + c.monto_clp, 0);
    const obras = matriz.presupuesto.por_categoria.filter((c) => c.categoria === 'obras_civiles').reduce((a, c) => a + c.monto_clp, 0);
    if (eq > obras * C.max_equipamiento.valor) errors.push(`[QA-C33C-03 EQUIPAMIENTO] El equipamiento (${pesos(eq)}) supera el 20 % de las obras civiles (${pesos(obras)}). Esos activos van al Subtítulo 29 (Oficio Circular N° 33, 4).`);
    if (/^dise/i.test(projectData.etapa || '')) warnings.push('[QA-C33C-04 ETAPA] La conservación se postula solo a ejecución (GORE Biobío). Confírmalo con el instructivo de tu región.');
  },
  circular_33_activos({ projectData, errors }) {
    const min = cotizacionesMin(projectData), n = num(projectData.cotizaciones_respaldo);
    if (projectData.incluye_obra_civil) errors.push('[QA-C33A-01 TIPO GASTO] La adquisición de activos por Circular 33 (Subt. 29) no puede incluir obras civiles.');
    if (n < min && !projectData.proveedor_unico) errors.push(`[QA-C33A-02 COTIZACIONES] Se requieren al menos ${min} cotizaciones de respaldo, o acreditar proveedor único (se detectaron: ${n}).`);
  },
  circular_33_estudios({ projectData, matriz, errors, warnings }) {
    if (projectData.incluye_obra_civil || matriz.presupuesto.filas.some((f) => f.categoria === 'obras_civiles')) errors.push('[QA-C33E-01 TIPO GASTO] Un estudio propio del giro no puede incluir obras civiles.');
    if (!projectData.tiene_tdr) warnings.push('[QA-C33E-02 TÉRMINOS DE REFERENCIA] Faltan los términos de referencia del estudio.');
  },
  circular_33_emergencia(x) {
    if (!hay(x.projectData.acto_emergencia)) x.errors.push('[QA-C33M-01 ACTO ADMINISTRATIVO] Falta el decreto de zona afectada por catástrofe o la resolución que califica la emergencia (NIP 2026, 2.4.2.4).');
    topeReposicion(x, 'QA-C33M-02 COSTO DE REPOSICIÓN', CFG.circular_33_emergencia.max_costo_reposicion, 'Ya no es conservación de emergencia: corresponde Reparación o Reposición por el SNI (NIP 2026, 2.4.2.5).');
  }
};

export function qa(x) {
  QA[lineaDe(x.projectData)](x);
  const U = CFG.comun.umbral_core_utm;
  if (x.matriz.monto_utm > U.valor) x.warnings.push(`[QA-C33-01 CONSEJO REGIONAL] El monto supera ${U.valor.toLocaleString('es-CL')} UTM: lo decide el Gobernador junto con el Consejo Regional. Considéralo en el plazo.`);
}

export function contexto({ projectData }) {
  const l = lineaDe(projectData), C = CFG[l];
  const limites = Object.values({ a: C.max_costo_reposicion && !projectData.es_pavimento && `Costo total ${C.max_costo_reposicion.estricto ? 'menor al' : 'hasta el'} 30 % del costo de reposición (${C.max_costo_reposicion.fuente})`, p: projectData.es_pavimento && C.pavimentos && `${C.pavimentos.regla} (${C.pavimentos.fuente})`, b: C.max_equipamiento && `Equipamiento hasta 20 % de las obras civiles (${C.max_equipamiento.fuente})`, c: C.cotizaciones_min && `Al menos ${cotizacionesMin(projectData)} cotizaciones, o proveedor único acreditado (${C.cotizaciones_min.fuente})`, d: C.imputacion && `Imputación: ${C.imputacion.valor} (${C.imputacion.fuente})` }).filter(Boolean);
  return `
=== PARÁMETROS CIRCULAR 33: ${C.nombre.toUpperCase()} (USO OBLIGATORIO) ===
- Marco: ${CFG.comun.marco}
- Subtítulo: ${C.subtitulo}
- Límites:
${lista(limites)}
- Sobre ${CFG.comun.umbral_core_utm.valor.toLocaleString('es-CL')} UTM decide el Consejo Regional (${CFG.comun.umbral_core_utm.fuente}).
- Restricciones:
${lista(C.prohibiciones)}
- Antecedentes:
${lista(C.checklist, '- [ ]')}
- Los límites citados de otra región son referencia: no los presentes como norma de la región del proyecto.
=======================================================
`;
}
