// core/modalidades/index.js — qué modalidad usa cada proyecto.
// Cada modalidad vive en su propio archivo y trae: lineas, reglas (banderas que leen el motor y el plan), qa (admisibilidad),
// contexto (parámetros para el redactor) y metodologia (carpeta de methodologies/). El core compartido no nombra ninguna vía.
import * as fril from './fril.js';
import * as menor5000 from './menor_5000.js';
import * as circular33 from './circular_33.js';
import * as fndr8 from './fndr_8.js';
import * as sni from './sni.js';

export const MODALIDADES = [fril, menor5000, circular33, fndr8, sni];

/** Modalidad del proyecto. Sin línea declarada (o con fndr_sni) es la vía SNI tradicional. */
export function modalidadDe(projectData = {}) {
  const linea = String(projectData.linea_financiamiento || '').toLowerCase();
  const m = MODALIDADES.find((x) => x.lineas.includes(linea));
  if (!m && linea) return { ...desconocida, linea };
  return normal(m || sni);
}

const normal = (m) => ({
  id: m.id,
  lineas: m.lineas,
  reglas: (p) => (typeof m.reglas === 'function' ? m.reglas(p) : m.reglas),
  metodologia: m.metodologia,
  qa: m.qa,
  contexto: m.contexto
});

// Una línea que no existe se detiene: nunca se le aplican las reglas de otra.
const desconocida = {
  id: 'desconocida',
  lineas: [],
  reglas: () => ({ requiere_om: false }),
  metodologia: (p) => ['no_existe', `${String(p.linea_financiamiento).replace(/[^\w]/g, '')}.json`],
  qa: ({ projectData, errors }) => errors.push(`[QA-LINEA] La línea "${projectData.linea_financiamiento}" no existe en Perfila. Líneas válidas: ${MODALIDADES.flatMap((m) => m.lineas).join(', ')}.`),
  contexto: () => ''
};
