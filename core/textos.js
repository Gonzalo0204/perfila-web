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

// Lo que rodea a una cifra dentro de su oración decide de qué habla: demanda, déficit, oferta o población.
const PISTAS = [['def', /d[ée]ficit|brecha|super[áa]vit|excedente/gi], ['of', /oferta/gi], ['dem', /demanda|requerimiento|necesidad(?:es)? de/gi], ['pob', /poblaci[óo]n|habitantes|beneficiari[oa]s|personas|vecin[oa]s/gi]];
const DE_OTRO = /\b(club(es)?|escuelas?|talleres|taller|organizaci[óo]n(es)?|capacidad|recintos?|canchas?|por (?:habitante|persona|beneficiario))\b/i;
// Unidades que también nombran otras cosas ("200.000 habitantes", "1.500 viviendas"): solo son demanda si la oración lo dice.
const UNIDAD_PROPIA = /-/;

function pistaDe(oracion, ini, fin) {
  let antes = null, despues = null;
  PISTAS.forEach(([k, rx]) => { for (const m of oracion.matchAll(rx)) {
    if (m.index + m[0].length <= ini) { if (!antes || m.index > antes.i) antes = { k, i: m.index, t: m[0], f: m.index + m[0].length }; } else if (m.index >= fin && (!despues || m.index < despues.i)) despues = { k, i: m.index, t: m[0], f: m.index };
  } });
  // "un superávit" justo después de la cifra ("30.460 usuarios-hora de superávit") manda sobre lo anterior.
  if (despues && despues.k !== 'pob' && /^\s+(de\s+)?$/.test(oracion.slice(fin, despues.i))) return despues;
  return antes || despues;
}

// Año del que habla la cifra: el que viene pegado después ("en 2036", "(año 2027)") o, si no, el anterior más cercano.
function filaDe(oracion, ini, fin, cifras) {
  const filas = cifras.proyeccion ? cifras.proyeccion.map((r) => (Array.isArray(r) ? r : [r.anio, r.demanda, r.deficit])) : [[cifras.anio_base, cifras.demanda_anio_base, cifras.deficit_anio_base], [cifras.anio_1, cifras.demanda_anio_1, cifras.deficit_anio_1], [cifras.anio_final, cifras.demanda_ultimo_anio, cifras.deficit_ultimo_anio]].filter((f) => f[1] != null);
  const hay = [];
  for (const m of oracion.matchAll(/(?<![\d.])20\d\d(?![\d.]\d)|a[ñn]o base|primer a[ñn]o|a[ñn]o 1\b|[úu]ltimo a[ñn]o|final del horizonte/gi)) {
    const t = m[0].toLowerCase(), f = /^20/.test(t) ? filas.find((x) => String(x[0]) === t) : /base/.test(t) ? filas[0] : /[úu]ltimo|final/.test(t) ? filas[filas.length - 1] : filas[1] || filas[0];
    if (f) hay.push({ f, i: m.index, e: m.index + m[0].length });
  }
  const tras = hay.find((h) => h.i >= fin && h.i - fin <= 16 && !/\d|,/.test(oracion.slice(fin, h.i)));
  const ant = hay.filter((h) => h.e <= ini).pop();
  return (tras || ant || { f: filas[0] }).f;
}

function cifrasEn(oracion, cifras, unidad) {
  const u = String(unidad || '').trim(), pal = u.split(/\s+/)[0];
  if (!pal) return [];
  const ok = new Set((cifras.validas || []).map((x) => Math.round(x)));
  ['demanda_anio_base', 'demanda_anio_1', 'deficit_anio_base', 'deficit_anio_1', 'oferta_actual', 'demanda_ultimo_anio', 'deficit_ultimo_anio'].forEach((k) => { if (cifras[k] != null) ok.add(Math.round(cifras[k])); });
  // Un superávit es un déficit negativo y se escribe sin signo: "el superávit es de 40.608" es correcto.
  [...ok].forEach((x) => { if (x < 0) ok.add(-x); });
  const re = new RegExp('(?<![\\d.,$])(\\d{1,3}(?:\\.\\d{3})+|\\d+)\\s+' + pal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s+anuales)?', 'gi');
  const pob = Math.round(cifras.poblacion_objetivo_base || -1), out = [];
  for (const m of oracion.matchAll(re)) {
    const v = aNum(m[1]), i = m.index, fin = i + m[0].length;
    // "un coeficiente de 2 usuarios-hora anuales por habitante" no es una cifra de demanda
    if (/^[\w-]*\s*(anuales?\s+)?(por|\/)\s*(habitante|persona|beneficiario|usuario)/i.test(oracion.slice(fin, fin + 40))) continue;
    const pista = pistaDe(oracion, i, fin), f = filaDe(oracion, i, fin, cifras);
    if (!UNIDAD_PROPIA.test(pal) && !(pista && pista.k !== 'pob')) continue;
    // La cifra es la vigente, pero se llama déficit a un superávit (o al revés).
    const D = Math.round(f[2]), signo = !!(pista && pista.k === 'def' && D && Math.abs(D) === v && !/[-−–]\s*$/.test(oracion.slice(0, i)) && (D < 0 ? /d[ée]ficit|brecha/i : /super[áa]vit|excedente/i).test(pista.t));
    if (ok.has(v) && !signo) continue;
    out.push({ valor: v, i, fin, n: m[1].length, pista, f, signo, pob: v === pob });
  }
  return out;
}

/**
 * Revisa que las cifras escritas junto a la unidad de demanda ("4.200 usuarios-hora") sean las calculadas.
 * Detecta, por ejemplo, la población objetivo (2.100) escrita como demanda (debe ser 2.100 × 2 = 4.200).
 * @returns {Array<{valor:number, motivo:string}>}
 */
export function revisarCifrasDemanda(texto, cifras, unidad) {
  const out = [];
  if (!texto || !cifras) return out;
  oracionesDe(texto).forEach((o) => cifrasEn(o, cifras, unidad).forEach((c) => {
    const v = c.valor;
    if (out.some((x) => x.valor === v)) return;
    const motivo = c.signo ? `llama ${c.pista.t.toLowerCase()} a ${fmtCL(v)} ${unidad}, y según las tablas es un ${c.f[2] < 0 ? 'superávit' : 'déficit'}`
      : c.pob ? `escribe ${fmtCL(v)} ${unidad}, que es la población objetivo; la demanda del año base es ${fmtCL(cifras.demanda_anio_base)} (${fmtCL(cifras.poblacion_objetivo_base)} × ${String(cifras.coeficiente_demanda).replace('.', ',')})`
      : `escribe ${fmtCL(v)} ${unidad}, que no coincide con las tablas (demanda año base ${fmtCL(cifras.demanda_anio_base)}, año 1 ${fmtCL(cifras.demanda_anio_1)}; déficit año 1 ${fmtCL(cifras.deficit_anio_1)})`;
    out.push({ valor: v, motivo });
  }));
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
const SI_HAY = /recintos?\s+fuera\s+de\s+(ella|la\s+unidad|esa\s+unidad|dicha\s+unidad)/i;
const NIEGA_RECINTOS = { test: (x) => (NIEGA_RX.test(String(x || '')) && NIEGA_CTX.test(String(x || '')) && !SI_HAY.test(String(x || ''))) || /no corresponde informar distancias/i.test(String(x || '')) };
export function contradiceCatastro(texto, nRecintos) {
  return Number(nRecintos) > 0 && NIEGA_RECINTOS.test(String(texto || ''));
}

/** Instrucción para redactar la oferta actual según el catastro (lista de {nombre, tipo, distancia_m}). */
/** Cierre de la regla de oferta. oferta = { valor, estimada, frase } (app/oferta.js, info()); sin oferta o con 0 rige la regla conservadora. */
const hayOferta = (o) => !!(o && Number(o.valor) > 0 && o.frase);
export function reglaOfertaCatastro(recintos, unidad, conteo, oferta) {
  const r = (recintos || []).filter((x) => x && x.nombre);
  const u = unidad || 'la unidad de demanda';
  if (!r.length) return 'No se ha levantado un catastro de recintos. Eso no significa que no existan: PROHIBIDO escribir "no se identifican recintos catastrados", que no hay infraestructura cercana o que no hay recintos reutilizables, y no lo uses como causa del problema. Describe la oferta solo con la cifra de oferta actual y su fuente.';
  const lista = r.map(conDistancia).join(', ');
  // Un solo conteo: el total del entorno (sin excluir ninguno por distancia) y, si se conoce, cuántos están dentro de la unidad vecinal.
  const c = conteo || {};
  const ent = `en el entorno${c.radio ? ' de hasta ' + c.radio : ''} del proyecto`;
  const fuera = c.dentro != null ? (c.fuera != null ? c.fuera : r.length - c.dentro) : null;
  const dentro = c.dentro != null && c.dentro > 1 && !fuera ? ', todos dentro de la unidad vecinal del área de influencia directa' : c.dentro != null ? `, de los cuales ${c.dentro} se ubica${c.dentro === 1 ? '' : 'n'} dentro de la unidad vecinal del área de influencia directa${fuera > 0 ? ` y ${fuera} fuera de ella (los otros o restantes recintos son siempre ${fuera}, nunca el total)` : ''}` : '';
  return `El catastro registra ${r.length} recinto${r.length > 1 ? 's' : ''} ${ent}${dentro}: ${lista}. Usa exactamente ${r.length === 1 ? 'esa cifra' : 'esas cifras'} en todas las secciones; no excluyas recintos por su distancia ni escribas otro número. PROHIBIDO escribir "no se identifican recintos" o que no existe oferta. Escribe que ${ent} se identifican ${r.length} recintos catastrados${dentro} (nómbralos con su distancia), ${hayOferta(oferta) ? `y agrega esta oración literal: "${oferta.frase}" ${oferta.estimada ? 'La cifra es una ESTIMACIÓN referencial: nunca digas que está verificada, medida ni certificada. ' : ''}PROHIBIDO escribir que la oferta efectiva es 0 o nula.` : `que no cuentan con capacidad efectiva cuantificada en ${u} ni estado de conservación verificado en terreno, y que por eso, para efectos del balance, la oferta efectiva cuantificada se considera 0 hasta su verificación.`}`;
}

const oraciones = (p) => p.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/);
// Oraciones y saltos de línea, con sus separadores: unidas otra vez dan el texto original.
const trozos = (t) => String(t || '').split(/((?<=[.!?])[ \t]+(?=[A-ZÁÉÍÓÚÑ¿¡(])|\n+)/);
function oracionesDe(t) { return trozos(t).filter((x, i) => i % 2 === 0); }

const DEF_SOLA = /(d[ée]ficit|brecha|super[áa]vit|excedente)(\s+(?:anual\s+)?(?:de|es de|ser[áa] de|alcanza(?: a)?|llega a|asciende a)\s+(?:los\s+)?)(\d{1,3}(?:\.\d{3})+)(?![\d]|[.,]\d)/gi;

/** Oración completa con las cifras vigentes: reemplaza a la que afirma lo contrario de las tablas. */
export function fraseBalance(cifras, unidad, fila) {
  const f = fila || [cifras.anio_base, cifras.demanda_anio_base, cifras.deficit_anio_base], d = Math.round(f[2]);
  return `En ${f[0]} la demanda es de ${fmtCL(f[1])} ${unidad} y la oferta actual, de ${fmtCL(cifras.oferta_actual)}, ${d ? `lo que deja un ${d < 0 ? 'superávit' : 'déficit'} de ${fmtCL(Math.abs(d))} ${unidad}` : 'por lo que están en equilibrio'}.`;
}

/**
 * Corrección determinística (también es el último seguro antes del Word): cada cifra con la unidad de demanda que no es
 * la de las tablas se cambia por la que corresponde según su oración (demanda, déficit u oferta, y su año).
 * previas: cifras de versiones anteriores del estudio, para reconocer un número antiguo aunque la oración no diga de qué habla.
 * quitar: retira la oración cuya cifra no tiene respaldo y no se puede identificar; sin esa opción queda en "pendientes".
 * @returns {{ texto: string, cambios: string[], pendientes: string[] }}
 */
export function corregirCifrasDemanda(texto, cifras, unidad, { previas = [], quitar = false } = {}) {
  const cambios = [], pendientes = [];
  const base = String(texto || '');
  if (!base || !cifras || !String(unidad || '').trim()) return { texto: base, cambios, pendientes };
  const antigua = (v) => { for (const a of previas) for (const [k, t] of [['demanda', 'dem'], ['deficit', 'def']]) for (const s of ['anio_base', 'anio_1', 'ultimo_anio']) if (a && a[`${k}_${s}`] != null && Math.abs(Math.round(a[`${k}_${s}`])) === v && v >= 100) return { k: t, y: cifras[`${k}_${s}`] }; return null; };
  const T = trozos(base), ya = new Set(), uRx = String(unidad).trim().split(/\s+/)[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (let j = 0; j < T.length; j += 2) {
    let o = T[j];
    const o0 = o; let entera = null, sin = false;
    // "La brecha de 14.404 no se cierra…": un déficit anterior escrito sin su unidad (con oferta 0 era igual a la demanda).
    o = o.replace(DEF_SOLA, (m, k, mid, n, i) => {
      const tras = o0.slice(i + m.length), v = aNum(n), kd = /^\s*%/.test(tras) || new RegExp('^\\s+' + uRx, 'i').test(tras) ? null : ['anio_base', 'anio_1', 'ultimo_anio'].find((s) => previas.some((a) => a && (Math.abs(Math.round(a['deficit_' + s])) === v || Math.round(a['demanda_' + s]) === v)));
      if (!kd) return m;
      const D = Math.round(cifras['deficit_' + kd]);
      if (Math.abs(D) === v && !(D < 0)) return m;
      if (D && (D < 0) !== /super|excede/i.test(k)) { entera = [kd === 'anio_base' ? cifras.anio_base : kd === 'anio_1' ? cifras.anio_1 : cifras.anio_final, cifras['demanda_' + kd], D]; return m; }
      cambios.push(`"${m}" → "${k}${mid}${fmtCL(Math.abs(D))}"`);
      return k + mid + fmtCL(Math.abs(D));
    });
    const L = cifrasEn(o, cifras, unidad);
    if (!L.length && !entera) { T[j] = o; continue; }
    const o1 = o;
    L.slice().reverse().forEach((c) => {
      const k = c.pista && c.pista.k, entre = c.pista && c.pista.i < c.i ? o1.slice(c.pista.f, c.i) : '', ajena = DE_OTRO.test(entre), vieja = antigua(c.valor);
      let y = null;
      if (c.pob && k === 'pob') { o = o.slice(0, c.i) + fmtCL(c.valor) + ' personas' + o.slice(c.fin); cambios.push(`"${fmtCL(c.valor)} ${unidad}" → "${fmtCL(c.valor)} personas" en: ${o0.slice(0, 90)}`); return; }
      if (k === 'def' && !ajena) {
        const D = Math.round(c.f[2]), mal = D && (D < 0 ? /d[ée]ficit|brecha/i : /super[áa]vit|excedente/i).test(c.pista.t);
        if (mal) { entera = entera || c.f; return; }
        y = Math.abs(D);
      } else if (k === 'of' && !ajena) y = cifras.oferta_actual;
      else if (k === 'dem' && !ajena) y = c.f[1];
      else if (vieja && !(vieja.k === 'def' && vieja.y < 0)) y = vieja.y;
      else if (c.pob) y = c.f[1];
      if (y == null) { sin = true; return; }
      o = o.slice(0, c.i) + fmtCL(y) + o.slice(c.i + c.n);
      cambios.push(`"${fmtCL(c.valor)} ${unidad}" → "${fmtCL(y)} ${unidad}" en: ${o0.slice(0, 90)}`);
    });
    if (entera) { o = fraseBalance(cifras, unidad, entera); cambios.push(`Se reemplazó por las cifras vigentes: ${o0.slice(0, 120)}`); if (ya.has(o) || base.includes(o)) o = ''; else ya.add(o); }
    else if (sin && quitar) { o = ''; cambios.push(`Se retiró una cifra sin respaldo en las tablas: ${o0.slice(0, 160)}`); }
    else if (sin) pendientes.push(o0.trim());
    T[j] = o;
    if (!o && j + 1 < T.length && !/\n/.test(T[j + 1])) T[j + 1] = '';
  }
  return { texto: cambios.length ? T.join('').replace(/[ \t]+(?=\n|$)/g, '').replace(/\n{3,}/g, '\n\n').trim() : base, cambios, pendientes };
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
