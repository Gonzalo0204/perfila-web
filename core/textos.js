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

export function resumirNodo(texto, max = MAX_PALABRAS_NODO) {
  let t = String(texto || '').replace(/\s+/g, ' ').trim().replace(/…/g, '').replace(/\.{3,}/g, '');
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
