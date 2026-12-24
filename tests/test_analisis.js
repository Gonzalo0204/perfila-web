// tests/test_analisis.js — análisis después de cada tabla, índice de anexos y hoja de ruta, en todas las vías (node tests/test_analisis.js).
// Los textos los escribe el código con las cifras de la propia tabla. Una tabla sin datos dice qué falta y no lleva relleno.
import fs from 'fs';
import path from 'path';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import { ctx, G, parte, motor, via, sni, sin, MALO, ok, fin } from './via_comun.js';
console.log('\n=== Análisis de tablas, anexos y hoja de ruta ===');
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), lee = (f) => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const DC = lee('app/datos_comunales.json'), RS = ctx.PerfilaResp, caso = (k) => () => lee(`tests/casos_ia/${k}.json`);
const CASOS = { SAR: caso('sar'), SNI: caso('sni'), FRIL: caso('fril'), 'Circular 33': caso('c33'), 'FNDR 8%': caso('f8'), CESFAM: () => sni('cesfam', { pobInscrita: 20000 }), Deporte: () => sni('deporte'), 'SNI vialidad': () => sni('vialidad-urbana'),
  'Menor a 5.000 UTM': () => { const P = sni('cultura'); P.claves.fondo = P.meta.fuente = ctx.PerfilaS31.FONDO; return P; }, 'C33 activos': () => via('c33-veh', { cant: 2, cotiz: [['Proveedor A', 95000000, 8, 9000000], ['Proveedor B', 99000000, 8, 8000000], ['Proveedor C', 92000000, 8, 11000000]] }), 'C33 activos sin cotizar': () => via('c33-veh', { cant: 2 }), 'C33 estudios': () => via('c33-est', { montoEst: 40000000 }) };
const txt = (s) => s.replace(/<\/w:p>/g, ' ').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
/** Cuerpo del Word en orden: títulos (H), tablas (T), títulos de tabla (C), figuras (F) y párrafos (P). */
async function cuerpo(P) {
  let X = {}; try { X = G.contexto(P, DC) || {}; } catch { /* sin datos de la comuna ficticia */ }
  const x = parte(Buffer.from(await ctx.docx.Packer.toBuffer(motor(P).buildDoc(P, ctx.docx, X).doc)), 'word/document.xml'), out = [];
  for (const [s] of x.slice(x.indexOf('<w:body>')).matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p[ >][\s\S]*?<\/w:p>/g)) {
    if (s.startsWith('<w:tbl>')) { out.push({ k: 'T', r: s.split('<w:tr>').slice(1).map((r) => (r.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).map(txt)) }); continue; }
    const t = txt(s); if (t) out.push({ k: /Heading\d/.test(s) ? 'H' : /^Tabla N°/.test(t) ? 'C' : /^Figura \d/.test(t) ? 'F' : 'P', t });
  }
  return out;
}
const DOC = {}; for (const [n, f] of Object.entries(CASOS)) DOC[n] = await cuerpo(f());
const siguen = (D, i) => { const L = []; for (let j = i + 1; j < D.length && /[FP]/.test(D[j].k); j++) if (D[j].k === 'P') L.push(D[j].t); return L; };
const tabla = (D, re) => { const i = D.findIndex((o) => o.k === 'C' && re.test(o.t)); return i < 0 ? null : D.slice(0, i).reverse().find((o) => o.k === 'T').r; };

await ok('cada tabla de cada vía va seguida de dos párrafos o más, con contenido', () => {
  for (const [n, D] of Object.entries(DOC)) { let k = 0;
    D.forEach((o, i) => { if (o.k !== 'C') return; k++; const L = siguen(D, i), w = L.join(' ').split(/\s+/).length; assert.ok(L.length >= 2 && w >= 50, `${n}: "${o.t.slice(0, 90)}" lleva ${L.length} párrafos y ${w} palabras`); });
    assert.ok(k > 3, `${n}: ${k} tablas`); }
});
await ok('los análisis no traen frases rotas, marcas ni párrafos repetidos', () => {
  for (const [n, D] of Object.entries(DOC)) { const ya = new Set();
    for (const o of D) { if (o.k !== 'P') continue; assert.ok(/\(1 \+ r\)/.test(o.t) || !MALO.test(o.t), `${n}: ${o.t}`); assert.ok(!/\[(PENDIENTE|REFERENCIAL)|Infinity|\.\.|,,| ,|\$\s*\$/.test(o.t), `${n}: ${o.t}`);
      if (o.t.length > 160) { assert.ok(!ya.has(o.t), `${n} repite: ${o.t.slice(0, 200)}`); ya.add(o.t); } } }
});
await ok('ninguna vía recibe análisis de otra', () => {
  for (const [n, D] of Object.entries(DOC)) { const t = D.filter((o) => o.k === 'P' || o.k === 'C').map((o) => o.t).join('\n');
    if (!/SAR|CESFAM/.test(n)) sin(t, [/Autorización Sanitaria/i, /\bbox\b/i, /\bSAMU\b/, /\bDEIS\b/, /sala de observación/i], n);
    if (n === 'FNDR 8%') sin(t, [/recepción de las obras/i, /valor residual/i], n); }
});
await ok('el índice de anexos está en todas las vías y cada una lleva los suyos', () => {
  for (const [n, D] of Object.entries(DOC)) { const T = tabla(D, /Índice de anexos/); assert.ok(T && T.length >= 3, n); assert.equal(/Autorización Sanitaria/i.test(JSON.stringify(T)), /SAR|CESFAM/.test(n), n); }
});
await ok('la hoja de ruta sale solo si hay celdas marcadas y trae las cuatro columnas completas', () => {
  for (const [n, D] of Object.entries(DOC)) { const T = tabla(D, /Hoja de ruta/), marcas = D.some((o) => o.k === 'T' && /\[(PENDIENTE|REFERENCIAL)/.test(JSON.stringify(o.r)));
    assert.equal(!!T, marcas, `${n}: hoja ${!!T}, marcas ${marcas}`); if (!T) continue;
    assert.deepEqual(T[0], ['Antecedente / Dato faltante', 'Sección o tabla del informe que actualiza', 'Unidad responsable', 'Impacto en la evaluación'], n);
    for (const f of T.slice(1)) assert.ok(f.length === 4 && f.every((c) => c.length > 3), `${n}: ${f.join(' | ')}`); }
});
await ok('una tabla de una sola fila o sin cifras no rompe el análisis', () => {
  const A = ctx.PerfilaAnalisis; for (const [t, cap] of [[{ h: ['A', 'B'], r: [['x', '']] }, 'Tabla cualquiera'], [{ h: ['Ítem', 'Monto ($)'], r: [['Obras', '$0'], ['Total', '$0']] }, 'Presupuesto detallado'], [{ h: ['Año', 'Personas'], r: [['2026', '0']] }, 'Proyección a 10 años'], [{ h: ['Recinto'], r: [[RS.marca('P', '')]] }, 'Programa de recintos']])
    for (const p of A.textos(A.contexto(sni('cultura'), null, {}), A.lee(t, cap)) || []) assert.ok(!/NaN|undefined|Infinity|null/.test(p), p);
});
fin('Análisis de tablas');
