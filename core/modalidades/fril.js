// core/modalidades/fril.js — FRIL. Solo reglas del FRIL; sus parámetros están en sni_master_params.json (fril_2026).
import { esRM } from '../elegibilidad.js';
import { hay } from './util.js';

export const id = 'fril';
export const lineas = ['fril'];
export const reglas = { sin_rs: true, requiere_om: true };
export const metodologia = () => ['fril', 'fril_estandar.json'];

/** Admisibilidad: tope, terreno, fraccionamiento y prohibiciones del instructivo. */
export function qa({ projectData, masterParams, matriz, errors }) {
  const frilCfg = masterParams?.fril_2026 || {};
  const topeUtm = Number(frilCfg.tope_utm || 5000);
  const utmValor = Number(frilCfg.utm_base_valor_clp || 69751);
  const topeClp = Number(frilCfg.tope_clp || topeUtm * utmValor);

  const montoUtm = matriz.monto_utm;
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
  // El plazo lo fija el instructivo 2026 de la Región Metropolitana: no se aplica en otra región.
  const max = Number(frilCfg.plazo_ejecucion_meses || 0), meses = Number(matriz.cronograma?.meses_obra || 0);
  if (max && meses > max && hay(projectData.region) && esRM(projectData.region)) {
    errors.push(`[QA-FRIL-05 PLAZO] La ejecución dura ${meses} meses y el máximo del instructivo 2026 de la Región Metropolitana es ${max}.`);
  }
}

export function contexto({ projectData, masterParams, matriz }) {
  const fril = masterParams?.fril_2026;
  if (!fril) return '';

  const montoUtm = Number(matriz.monto_utm || 0);
  const utmClp = Number(fril.utm_base_valor_clp || 69751);
  const montoClp = Number(matriz.monto_clp || 0);

  const prohibiciones = (fril.prohibiciones || []).map((p) => `  - ${p}`).join('\n');
  const checklist = (fril.checklist_bip || []).map((c) => `  - [ ] ${c}`).join('\n');

  return `
=== PARÁMETROS OFICIALES FRIL 2026 (USO OBLIGATORIO) ===
- Resolución base: ${fril.resolucion}
- Normativa de rendición vigente: ${fril.normativa_rendicion}
- Lineamiento 2026: ${fril.lineamiento_2026}
- Valor UTM oficial (${fril.utm_base_fecha}): $${utmClp.toLocaleString('es-CL')} (NO uses valores referenciales ni de otros meses)
- Tope máximo FRIL: ${fril.tope_utm.toLocaleString('es-CL')} UTM ($${Number(fril.tope_clp).toLocaleString('es-CL')})
- Monto del proyecto: ${montoUtm.toLocaleString('es-CL')} UTM = $${montoClp.toLocaleString('es-CL')} (calculado por el motor con la UTM de enero 2026)
- Plazos clave: Postulación hasta ${fril.plazo_postulacion} | Admisibilidad máxima ${fril.plazo_admisibilidad} | Ejecución hasta ${fril.plazo_ejecucion_meses} meses
- Prohibiciones del instructivo:
${prohibiciones}
- Checklist obligatorio Portal BIP:
${checklist}
=======================================================
`;
}
