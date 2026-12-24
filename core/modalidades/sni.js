// core/modalidades/sni.js — FNDR tradicional por el SNI (con RATE del MDSF). Reglas generales de las NIP y, aparte,
// las de cada tipología con metodología propia: SAR, CESFAM y deporte. Parámetros en sni.json.
import fs from 'fs';
import { leer, num, pesos, lista, hay } from './util.js';

const CFG = leer('./sni.json');
export const PARAMS = CFG;
export const id = 'sni';
export const lineas = ['fndr_sni'];
export const reglas = { sin_rs: false, requiere_om: true };
const limpio = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9_]/g, '');

export function metodologia(p) {
  const s = limpio(p.sector), t = limpio(p.tipologia), propia = [`${s}_sni`, `${s}_${t}.json`];
  // Con la línea declarada, una tipología sin esqueleto propio usa el general. Sin línea, se detiene.
  if (limpio(p.linea_financiamiento) === 'fndr_sni' && !fs.existsSync(new URL(`../../methodologies/${propia.join('/')}`, import.meta.url))) return ['sni_general', 'sni_general.json'];
  return propia;
}

/** Atenciones esperadas de un SAR: población del año 10 × 1,3, sin pasar la capacidad máxima del dispositivo. */
export function atencionesSAR(poblacionAnio10) {
  const demanda = Math.round(num(poblacionAnio10) * CFG.sar.coeficiente_atenciones);
  return { demanda, usadas: Math.min(demanda, CFG.sar.capacidad_max_atenciones), topada: demanda > CFG.sar.capacidad_max_atenciones };
}

/** Escala de un recinto deportivo según aforo, costo y aumento de oferta (RIS Deportes 2026, 3.1 a 3.3). */
export function escalaDeporte(p, utm) {
  const D = CFG.deporte, k = p.recinto_cerrado ? 'cerrado' : 'abierto', aforo = num(p.aforo_espectadores);
  if (p.alto_rendimiento) return 'alto_rendimiento';
  if (aforo > D.aforo.mayor[k]) return 'alta_competencia';
  if (aforo > D.aforo.mediana[k] || utm > D.mediana_max_utm) return 'mayor';
  return utm <= D.simplificado_max_utm && p.aumenta_oferta === false ? 'simplificado' : 'mediana';
}

const TIPOS = {
  sar: {
    es: (s, t) => s === 'salud' && t === 'sar',
    qa({ projectData: p, errors, warnings }) {
      if (/^dise/i.test(p.etapa || '')) errors.push('[QA-SAR-01 ETAPA] El SAR postula directo a ejecución: su diseño está preestablecido (RIS Atención Primaria 2026).');
      if (!hay(p.poblacion_anio_10)) warnings.push('[QA-SAR-02 POBLACIÓN] Falta la población proyectada al año 10, base de las atenciones esperadas.');
      else {
        if (num(p.poblacion_anio_10) < CFG.sar.poblacion_min) warnings.push(`[QA-SAR-02 POBLACIÓN] La Guía SAR pide en general 30.000 habitantes. Con menos, el Servicio de Salud debe fundar acceso o vulnerabilidad.`);
        const a = atencionesSAR(p.poblacion_anio_10);
        if (hay(p.ue_anuales_evaluacion) && num(p.ue_anuales_evaluacion) !== a.usadas) errors.push(`[QA-SAR-03 ATENCIONES] El indicador usa ${num(p.ue_anuales_evaluacion).toLocaleString('es-CL')} atenciones y la Guía SAR da ${a.usadas.toLocaleString('es-CL')} (el menor valor entre la demanda y la capacidad máxima).`);
      }
      if (!p.visacion_minsal) warnings.push('[QA-SAR-04 VISACIÓN] Falta el oficio de visación del Ministerio de Salud.');
    },
    contexto({ projectData: p }) {
      const a = hay(p.poblacion_anio_10) ? atencionesSAR(p.poblacion_anio_10) : null;
      return `- Fuente: ${CFG.sar.fuente}\n- ${CFG.sar.nota}\n${a ? `- Atenciones esperadas: ${a.demanda.toLocaleString('es-CL')}; para el CEA usa ${a.usadas.toLocaleString('es-CL')}${a.topada ? ' (capacidad máxima de un SAR)' : ''}.\n` : ''}- Antecedentes:\n${lista(CFG.sar.antecedentes, '- [ ]')}`;
    }
  },
  cesfam: {
    es: (s, t) => s === 'salud' && t === 'cesfam',
    qa({ projectData: p, errors }) {
      const f = String(p.tipo_poblacion_objetivo || '').toLowerCase();
      if (f !== 'validada_fonasa') errors.push(`[QA-SAL-01 FONASA] En un CESFAM la población objetivo es la ${CFG.cesfam.poblacion} (se detectó: "${p.tipo_poblacion_objetivo || 'no definida'}").`);
    },
    contexto: () => `- Fuente: ${CFG.cesfam.fuente}\n- Población: ${CFG.cesfam.poblacion}\n- ${CFG.cesfam.excluye}\n- ${CFG.cesfam.regla_etapas}`
  },
  deporte: {
    es: (s, t) => /^deportes?$/.test(s) || t === 'deporte',
    qa({ projectData: p, matriz, warnings }) {
      const D = CFG.deporte, e = escalaDeporte(p, matriz.monto_utm), max = D.cae_max_utm[e], cae = matriz.evaluacion?.cae_por_ue;
      if (max && cae && cae / matriz.utm.valor > max) warnings.push(`[QA-DEP-01 CAE] El CAE por usuario (${pesos(cae)}) supera el máximo referencial de ${max.toLocaleString('es-CL')} UTM del RIS Deportes 2026.`);
      if (matriz.horizonte !== D.horizonte_anios) warnings.push(`[QA-DEP-02 HORIZONTE] La metodología de deportes evalúa a ${D.horizonte_anios} años (el proyecto usa ${matriz.horizonte}). Una reposición con vida útil menor puede usar esa vida útil.`);
      if (e === 'mayor' || e === 'alta_competencia') warnings.push('[QA-DEP-03 ESPECTADORES] Por su escala, el recinto se evalúa por separado para deportistas y espectadores (RIS Deportes 2026, 3.1.3 y 3.2).');
    },
    contexto({ projectData: p, matriz }) {
      const D = CFG.deporte, e = escalaDeporte(p, matriz.monto_utm), max = D.cae_max_utm[e];
      return `- Fuente: ${D.fuente}\n- Escala del recinto: ${e.replace(/_/g, ' ')}${max ? ` | CAE máximo referencial por deportista: ${max.toLocaleString('es-CL')} UTM` : ''}\n- Horizonte: ${D.horizonte_anios} años, con valor residual\n- Antecedentes:\n${lista(D.antecedentes, '- [ ]')}`;
    }
  }
};
const tipoDe = (p) => Object.values(TIPOS).find((x) => x.es(limpio(p.sector), limpio(p.tipologia)));

export function qa(x) {
  const { projectData: p, matriz, warnings } = x, G = CFG.general;
  if (matriz.monto_clp && matriz.monto_utm < G.exento_bajo_utm.valor) warnings.push('[QA-SNI-01 PROPORCIONALIDAD] Bajo 5.000 UTM el proyecto está exento de la evaluación del MDSF (NIP 2026, 2.1.2). Revisa si conviene la vía menor a 5.000 UTM.');
  if (num(p.antiguedad_diseno_anios) > G.vigencia_diseno_anios.valor) warnings.push('[QA-SNI-02 DISEÑO] El diseño tiene más de 3 años: la institución técnica debe validar su vigencia (NIP 2026, 2.2.4).');
  tipoDe(p)?.qa(x);
}

export function contexto(x) {
  const G = CFG.general, t = tipoDe(x.projectData), et = /^dise/i.test(x.projectData.etapa || '') ? 'diseno' : 'ejecucion';
  return `
=== PARÁMETROS OFICIALES SNI 2026 (USO OBLIGATORIO) ===
- Marco: ${G.marco}
- Requiere RATE RS del MDSF. Plazos en días hábiles: admisibilidad ${G.plazos_habiles.admisibilidad}, análisis ${G.plazos_habiles.analisis}, respuesta a observaciones ${G.plazos_habiles.respuesta}.
- Antecedentes mínimos de la etapa (${G.antecedentes.fuente}):
${lista(G.antecedentes[et], '- [ ]')}
${t ? `=== REGLAS DE LA TIPOLOGÍA ===\n${t.contexto(x)}\n` : ''}=======================================================
`;
}
