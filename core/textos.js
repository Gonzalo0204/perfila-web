// core/textos.js
// Reglas de texto compartidas por el motor (Node) y la app (navegador, window.PerfilaTxt):
// - resumirNodo: frase corta (máx. 25 palabras) para la caja central del árbol de problemas u objetivos, formato MDSF,
//   cortada en una oración o cláusula completa, nunca con "…".
// - textoBorrador: detecta textos de borrador (muy cortos o tipo apunte) en campos que van al documento.
// - limpiarAlternativas: quita repeticiones "la alternativa 1 (alternativa 1)".
// - rolValido: un rol de avalúo SII con números distintos de cero (manzana-predio).

export const MAX_PALABRAS_NODO = 25;

const CORTAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'y', 'e', 'o', 'u', 'en', 'a', 'al', 'con', 'por', 'para', 'que', 'se', 'su', 'sus', 'un', 'una', 'lo', 'como', 'entre', 'sin', 'sobre', 'hacia', 'desde', 'mediante', 'cuyo', 'cuya']);

export const palabras = (t) => String(t || '').trim().split(/\s+/).filter(Boolean);

function cerrar(ws) {
  const w = ws.slice();
  while (w.length > 1 && CORTAS.has(w[w.length - 1].toLowerCase().replace(/[^a-záéíóúñü]/gi, ''))) w.pop();
  let s = w.join(' ').replace(/[\s,;:]+$/, '').replace(/\s*\.+$/, '');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) + '.' : '';
}

// Quita el preámbulo "El problema central que aborda el proyecto «…» es …" / "El objetivo general del proyecto es …":
// la caja del árbol lleva solo el enunciado.
export function sinPreambulo(texto) {
  const t = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!/^(el|un)\s+(problema( central)?|objetivo( general)?|proyecto|estudio)\b/i.test(t)) return t;
  const cab = t.slice(0, 260);
  const q = Math.max(cab.lastIndexOf('»'), cab.lastIndexOf('”'), cab.indexOf('"') >= 0 ? cab.indexOf('"', cab.indexOf('"') + 1) : -1);
  const re = /\s(es|son|consiste en|corresponde a|busca|pretende|tiene (?:por|como) (?:objeto|objetivo))\s+(?:(?:el|la) de\s+)?/gi;
  re.lastIndex = Math.max(0, q);
  const m = re.exec(t);
  if (!m || m.index > 260) return t;
  const r = t.slice(m.index + m[0].length).trim();
  return r ? r.charAt(0).toUpperCase() + r.slice(1) : t;
}

export function resumirNodo(texto, max = MAX_PALABRAS_NODO) {
  let t = sinPreambulo(String(texto || '').replace(/\s+/g, ' ').trim().replace(/…/g, '').replace(/\.{3,}/g, ''));
  if (!t) return '';
  // 1) primera oración
  const m = t.match(/^(.+?[.;])\s+(?=[A-ZÁÉÍÓÚÑ¿(])/);
  if (m) t = m[1];
  t = t.replace(/[.;]\s*$/, '');
  let ws = palabras(t);
  if (ws.length <= max) return cerrar(ws);
  // 2) cortar en una cláusula completa (coma, "lo que", "que", "y", "debido a", "lo cual") dentro del límite
  const cortes = [];
  ws.forEach((w, i) => {
    if (i < 8 || i > max) return;
    if (/[,;:]$/.test(ws[i - 1] || '')) cortes.push(i);
    if (/^(lo|debido|producto|generando|provocando|afectando|lo cual|lo que|situación|y|e)$/i.test(w) && i >= 10) cortes.push(i);
  });
  const c = cortes.filter((i) => i <= max).pop();
  if (c) return cerrar(ws.slice(0, c));
  // 3) a falta de cláusula, las primeras palabras sin terminar en artículo o preposición
  return cerrar(ws.slice(0, max));
}

// Texto de borrador: vacío, muy corto (< 40 caracteres) o apunte típico ("no está bien", "mantiene la municipalidad").
export function textoBorrador(t, min = 40) {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s) return 'vacío';
  if (s.length < min) return `muy corto (${s.length} caracteres)`;
  if (!/[.!?]$/.test(s) && palabras(s).length < 12) return 'parece un apunte sin redactar';
  return '';
}

export function limpiarAlternativas(t) {
  return String(t || '').replace(/\b([Ll]a )?alternativa (\d+) \((?:la )?alternativa \2\)/g, (m, la, n) => `${la || ''}alternativa ${n}`);
}

export function rolValido(r) {
  const s = String(r || '').trim();
  return /\d/.test(s) && /[1-9]/.test(s) && /^\d{1,6}(\s*-\s*\d{1,5})?$/.test(s);
}

// ---------- Cifras de demanda en el texto ----------
const fmtCL = (n) => Math.round(Number(n) || 0).toLocaleString('es-CL');
const aNum = (x) => Number(String(x).replace(/\./g, '').replace(',', '.'));

/**
 * Revisa que las cifras escritas junto a la unidad de demanda ("4.200 usuarios-hora") sean las calculadas.
 * Detecta, por ejemplo, la población objetivo (2.100) escrita como demanda (debe ser 2.100 × 2 = 4.200).
 * @returns {Array<{valor:number, motivo:string}>}
 */
export function revisarCifrasDemanda(texto, cifras, unidad) {
  const t = String(texto || '');
  if (!t || !cifras) return [];
  const pal = String(unidad || '').trim().split(/\s+/)[0];
  if (!pal) return [];
  const ok = new Set((cifras.validas || []).map((x) => Math.round(x)));
  ['demanda_anio_base', 'demanda_anio_1', 'deficit_anio_base', 'deficit_anio_1', 'oferta_actual', 'demanda_ultimo_anio', 'deficit_ultimo_anio'].forEach((k) => { if (cifras[k] != null) ok.add(Math.round(cifras[k])); });
  // Un superávit es un déficit negativo y se escribe sin signo: "el superávit es de 40.608" es correcto.
  [...ok].forEach((x) => { if (x < 0) ok.add(-x); });
  const esc = pal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('(\\d{1,3}(?:\\.\\d{3})+|\\d+)\\s+' + esc, 'gi');
  const out = [];
  let m;
  while ((m = re.exec(t))) {
    const v = aNum(m[1]);
    if (ok.has(v) || out.some((x) => x.valor === v)) continue;
    // "un coeficiente de 2 usuarios-hora anuales por habitante" no es una cifra de demanda
    if (/^[\w-]*\s*(anuales?\s+)?(por|\/)\s*(habitante|persona|beneficiario|usuario)/i.test(t.slice(m.index + m[0].length, m.index + m[0].length + 40))) continue;
    const motivo = v === Math.round(cifras.poblacion_objetivo_base || -1)
      ? `escribe ${fmtCL(v)} ${unidad}, que es la población objetivo; la demanda del año base es ${fmtCL(cifras.demanda_anio_base)} (${fmtCL(cifras.poblacion_objetivo_base)} × ${String(cifras.coeficiente_demanda).replace('.', ',')})`
      : `escribe ${fmtCL(v)} ${unidad}, que no coincide con las tablas (demanda año base ${fmtCL(cifras.demanda_anio_base)}, año 1 ${fmtCL(cifras.demanda_anio_1)}; déficit año 1 ${fmtCL(cifras.deficit_anio_1)})`;
    out.push({ valor: v, motivo });
  }
  return out;
}

// ---------- Oferta actual frente al catastro ----------
/** Nombre del recinto sin la distancia que a veces trae pegada: "Parque Juan Pablo II (792 m)" → "Parque Juan Pablo II". */
export function nombreRecinto(n) {
  return String(n || '').replace(/\s*\(\s*(?:a\s+)?[\d.,]+\s*(?:m|km|metros)\s*\)\s*$/i, '').trim();
}
const conDistancia = (x) => nombreRecinto(x.nombre) + (x.distancia_m ? ` (a ${fmtCL(x.distancia_m)} m)` : '');
/** "Parque X (792 m) (a 792 m)" → "Parque X (a 792 m)". */
export function limpiarDistanciaDoble(t) {
  return String(t || '').replace(/\(\s*(?:a\s+)?([\d.,]+)\s*(m|km)\s*\)\s*\(\s*a\s+\1\s*\2\s*\)/gi, '(a $1 $2)');
}
// Oración que niega recintos que el catastro sí registra (misma regla en app/limpieza.js y core/textos.js; la prueba compara ambas).
// Cubre tiempos y formas ("no identifica", "no identificó", "no se han registrado", "no existen", "no hay", "ningún recinto", "carece de recintos")
// y exige que hable del catastro, la oferta o la prestación del servicio, para no tocar el problema ni las causas.
const NIEGA_RX = /(\bno\s+(se\s+)?(ha(n|bría|brían)?\s+)?(sido\s+)?(identific|registr|observ|encontr|detect|reconoc|catastr|levant|exist|hay\b|cuenta|dispone|presta)\p{L}*\s+(con\s+|de\s+)?((ning[uú]n|otros?|actualmente|hoy|a\s+la\s+fecha)\s+)*|\bcarece(n)?\s+de\s+|\bning[uú]n(a)?\s+)(\p{L}+\s+){0,2}?(recintos?|espacios?\s+(deportivos?|p[uú]blicos?|comunitarios?|recreativos?)|instalaciones|equipamientos?|canchas?|infraestructura\s+(deportiva|comunitaria))\b(?![^.]*\b(en\s+buen\s+estado|habilitad|certificad|adecuad|en\s+condiciones))/iu;
const NIEGA_CTX = /catastr|oferta|identific|registr|exist|\bhay\b|prest|levant|entorno|[aá]rea de influencia/i;
export { NIEGA_RX, NIEGA_CTX };
const NIEGA_RECINTOS = { test: (x) => (NIEGA_RX.test(String(x || '')) && NIEGA_CTX.test(String(x || ''))) || /no corresponde informar distancias/i.test(String(x || '')) };
export function contradiceCatastro(texto, nRecintos) {
  return Number(nRecintos) > 0 && NIEGA_RECINTOS.test(String(texto || ''));
}

/** Instrucción para redactar la oferta actual según el catastro (lista de {nombre, tipo, distancia_m}). */
/** Cierre de la regla de oferta. oferta = { valor, estimada, frase } (app/oferta.js, info()); sin oferta o con 0 rige la regla conservadora. */
const hayOferta = (o) => !!(o && Number(o.valor) > 0 && o.frase);
export function reglaOfertaCatastro(recintos, unidad, conteo, oferta) {
  const r = (recintos || []).filter((x) => x && x.nombre);
  const u = unidad || 'la unidad de demanda';
  if (!r.length) return 'El catastro no registra recintos en el entorno del proyecto: puedes escribir "no se identifican recintos catastrados en el entorno del proyecto".';
  const lista = r.map(conDistancia).join(', ');
  // Un solo conteo: el total del entorno (sin excluir ninguno por distancia) y, si se conoce, cuántos están dentro de la unidad vecinal.
  const c = conteo || {};
  const ent = `en el entorno${c.radio ? ' de hasta ' + c.radio : ''} del proyecto`;
  const fuera = c.dentro != null ? (c.fuera != null ? c.fuera : r.length - c.dentro) : null;
  const dentro = c.dentro != null && c.dentro > 1 && !fuera ? ', todos dentro de la unidad vecinal del área de influencia directa' : c.dentro != null ? `, de los cuales ${c.dentro} se ubica${c.dentro === 1 ? '' : 'n'} dentro de la unidad vecinal del área de influencia directa${fuera > 0 ? ` y ${fuera} fuera de ella (los otros o restantes recintos son siempre ${fuera}, nunca el total)` : ''}` : '';
  return `El catastro registra ${r.length} recinto${r.length > 1 ? 's' : ''} ${ent}${dentro}: ${lista}. Usa exactamente ${r.length === 1 ? 'esa cifra' : 'esas cifras'} en todas las secciones; no excluyas recintos por su distancia ni escribas otro número. PROHIBIDO escribir "no se identifican recintos" o que no existe oferta. Escribe que ${ent} se identifican ${r.length} recintos catastrados${dentro} (nómbralos con su distancia), ${hayOferta(oferta) ? `y agrega esta oración literal: "${oferta.frase}" ${oferta.estimada ? 'La cifra es una ESTIMACIÓN referencial: nunca digas que está verificada, medida ni certificada. ' : ''}PROHIBIDO escribir que la oferta efectiva es 0 o nula.` : `que no cuentan con capacidad efectiva cuantificada en ${u} ni estado de conservación verificado en terreno, y que por eso, para efectos del balance, la oferta efectiva cuantificada se considera 0 hasta su verificación.`}`;
}

const oraciones = (p) => p.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/);

/**
 * Corrección determinística (último seguro antes del Word): en una oración que habla de la demanda o del déficit
 * del año base, la población objetivo escrita con la unidad de demanda se cambia por la cifra calculada.
 * @returns {{ texto: string, cambios: string[] }}
 */
export function corregirCifrasDemanda(texto, cifras, unidad) {
  const cambios = [];
  const pal = String(unidad || '').trim().split(/\s+/)[0];
  if (!texto || !cifras || !pal || !cifras.poblacion_objetivo_base || cifras.poblacion_objetivo_base === cifras.demanda_anio_base) return { texto: String(texto || ''), cambios };
  const pob = fmtCL(cifras.poblacion_objetivo_base);
  const re = new RegExp(pob.replace(/\./g, '\\.') + '(\\s+' + pal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'g');
  const out = String(texto).split(/\n\s*\n/).map((p) => oraciones(p).map((o) => {
    if (!re.test(o)) return o; re.lastIndex = 0;
    if (/por\s+(habitante|persona)/i.test(o) && !/alcanza|equivale|asciende|es de|resulta/i.test(o)) return o;
    const v = /d[ée]ficit/i.test(o) ? cifras.deficit_anio_base : /demanda/i.test(o) ? cifras.demanda_anio_base : null;
    if (v == null) return o;
    const n = o.replace(re, fmtCL(v) + '$1');
    if (n !== o) cambios.push(`"${pob} ${unidad}" → "${fmtCL(v)} ${unidad}" en: ${o.slice(0, 90)}`);
    return n;
  }).join(' ')).join('\n\n');
  return { texto: out, cambios };
}

/**
 * Oferta actual que niega recintos que el catastro sí tiene: se quitan esas oraciones y se abre con los recintos catastrados.
 * @returns {{ texto: string, cambio: boolean }}
 */
export function corregirOfertaCatastro(texto, recintos, unidad, oferta) {
  const r = (recintos || []).filter((x) => x && x.nombre);
  if (!contradiceCatastro(texto, r.length)) return { texto: String(texto || ''), cambio: false };
  const lista = r.map(conDistancia).join(', ');
  // Si el texto ya abre con el conteo correcto del catastro, solo se quitan las oraciones que lo niegan.
  const yaAbre = new RegExp('\\b' + r.length + '\\s+recintos?\\b', 'i').test(String(texto).split(/\n\s*\n/)[0] || '');
  const abre = yaAbre ? '' : `En el entorno del proyecto se identifican ${r.length} recinto${r.length > 1 ? 's' : ''} catastrado${r.length > 1 ? 's' : ''}: ${lista}. ${hayOferta(oferta) ? (String(texto).includes(oferta.frase) ? '' : oferta.frase) : `${r.length > 1 ? 'Estos recintos no cuentan' : 'Este recinto no cuenta'} con capacidad efectiva cuantificada en ${unidad || 'la unidad de demanda'} ni con estado de conservación verificado en terreno, por lo que, para efectos del balance, la oferta efectiva cuantificada se considera 0 hasta su verificación.`}`.trim();
  const resto = String(texto).split(/\n\s*\n/).map((p) => oraciones(p).filter((o) => !NIEGA_RECINTOS.test(o) && !/^En consecuencia, no corresponde/i.test(o)).join(' ')).filter((p) => p.trim()).join('\n\n');
  return { texto: limpiarDistanciaDoble(abre ? abre + (resto ? '\n\n' + resto : '') : resto), cambio: true };
}
