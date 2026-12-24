// core/prompts_campos.js
// Pedidos a la IA para redactar campos sueltos del formulario (botón "Redactar con IA"), con reglas anti-invención.
// Sin dependencias de Node: lo usa la app en el navegador (window.PerfilaPrompts) y lo reexporta core/llm_writer.js.
// El modelo solo ordena y redacta los datos que se le entregan; lo que falta se escribe como pendiente explícito.

export const OPCIONES_OPERACION = {
  quien: [
    ['municipalidad', 'Municipalidad'],
    ['corporacion', 'Corporación Municipal'],
    ['club', 'Club deportivo u organización en comodato'],
    ['mixto', 'Mixto: municipalidad y organización comunitaria']
  ],
  horario: [
    ['abierto', 'Uso público abierto, sin restricción de horario'],
    ['regulado', 'Horario regulado, con iluminación para uso nocturno'],
    ['turnos', 'Administración por turnos y reservas']
  ],
  respaldo: [
    ['concejo', 'Acuerdo del Concejo Municipal'],
    ['certificado', 'Certificado de la SECPLA o del Alcalde'],
    ['item', 'Ítem presupuestario anual vigente']
  ],
  tarifa: [
    ['gratuito', 'Gratuito (uso público)'],
    ['diferenciado', 'Con cobro diferenciado']
  ]
};

const etiqueta = (grupo, v) => (OPCIONES_OPERACION[grupo].find(([k]) => k === v) || [])[1] || '';

const REGLAS = [
  'Español formal de documento técnico chileno (Sistema Nacional de Inversiones, MDSF). Sin títulos, viñetas ni comentarios: solo el texto final, párrafos separados por una línea en blanco.',
  'Usa EXCLUSIVAMENTE los datos del bloque DATOS. No inventes cifras, nombres de recintos, estados de conservación, daños, fechas de inspección, horarios, dotaciones ni acuerdos que no estén ahí.',
  'Copia los montos y cantidades tal como vienen (formato chileno: $1.500.000). No hagas cálculos nuevos.',
  'No uses marcadores entre corchetes ni puntos suspensivos.'
];

/**
 * Oferta actual (cap. 7.1): con la comuna, el área de influencia, el catastro de recintos cercanos y la capacidad actual.
 * datos = { comuna, lugar, tipologia, unidad, capacidad_actual, uv: [{nombre, poblacion}], recintos: [{nombre, tipo, estado, distancia_m, obs}], notas }
 */
export function promptOfertaActual(datos) {
  const d = datos || {};
  return [
    'Eres formulador de proyectos de inversión pública en Chile. Redacta la sección "Oferta actual" (1 a 2 párrafos) de un estudio preinversional.',
    'Debe describir la infraestructura existente que hoy presta el mismo servicio en el área de influencia: qué recintos hay, de qué tipo y a qué distancia, y la capacidad actual que entregó el formulador.',
    ...REGLAS,
    'Estado físico: usa solo el estado que trae cada recinto. Si un recinto no trae estado, escribe que su estado físico está por confirmar en visita a terreno (con esas palabras), sin suponer deterioro ni buen estado.',
    'Si viene oferta_condicion, incluye esa oración tal cual una sola vez y no la llames verificada cuando diga que es estimada o referencial.',
    'Si la capacidad actual es 0 o no viene, dilo como "sin oferta cuantificada del mismo servicio" sin inventar una cifra.',
    'Las notas del formulador pueden ser un borrador informal: rescata su sentido en lenguaje técnico, sin agregar hechos nuevos.',
    `DATOS: ${JSON.stringify(d)}`
  ].join('\n');
}

/**
 * Modelo de gestión (12.2) y financiamiento de la operación (12.3), con las preferencias marcadas en el formulario.
 * campo = 'gestion' | 'financiamiento'
 * datos = { comuna, institucion, nombre, tipologia, om_anual_clp, quien, horario, respaldo, tarifa, notas_gestion, notas_financiamiento }
 */
export function promptOperacion(campo, datos) {
  const d = { ...(datos || {}) };
  d.quien_opera = etiqueta('quien', d.quien);
  d.horario_acceso = etiqueta('horario', d.horario);
  d.respaldo_financiamiento = etiqueta('respaldo', d.respaldo);
  d.tarifa_uso = etiqueta('tarifa', d.tarifa);
  d.unidad_a_cargo = String(d.unidad || '').trim();
  ['quien', 'horario', 'respaldo', 'tarifa', 'unidad'].forEach((k) => delete d[k]);
  const gestion = campo === 'gestion';
  return [
    `Eres formulador de proyectos de inversión pública en Chile. Redacta la sección "${gestion ? 'Modelo de gestión' : 'Financiamiento de la operación'}" (1 a 2 párrafos) de un estudio preinversional.`,
    gestion
      ? 'Debe decir quién opera y mantiene la obra, cómo se usa (horario y acceso), si el uso es gratuito o con cobro, y cómo se coordina la mantención. Usa las preferencias marcadas; si una no viene, no la menciones. No hables de montos ni de quién financia: eso va en la sección siguiente.'
      : 'Debe decir qué institución financia la operación y mantención, el costo anual (om_anual_clp) y con qué documento se respalda el compromiso. Si no viene el documento de respaldo, di que el compromiso se acreditará con el certificado correspondiente de la institución, sin inventar su número ni fecha. No repitas quién opera el recinto, los horarios ni el tipo de acceso: ya están en la sección anterior.',
    ...REGLAS,
    'Si viene unidad_a_cargo, nómbrala como la unidad responsable. Si no viene, nombra solo a la institución: no propongas ni enumeres direcciones, departamentos u oficinas.',
    'No inventes dotación de personal, número de funcionarios, contratos, convenios ni montos distintos de om_anual_clp.',
    `DATOS: ${JSON.stringify(d)}`
  ].join('\n');
}
