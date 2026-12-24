// tests/test_analisis.js — análisis después de cada tabla, índice de anexos y hoja de ruta, en todas las vías (node tests/test_analisis.js).
// Los textos los escribe el código con las cifras de la propia tabla. Una tabla sin datos dice qué falta y no lleva relleno.
import fs from 'fs';
import path from 'path';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import { ctx, G, parte, motor, via, sni, sin, MALO, ok, fin } from './via_comun.js';
console.log('\n=== Análisis de tablas, anexos y hoja de ruta ===');
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), lee = (f) => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const DC = lee('app/datos_comunales.json'), RS = ctx.PerfilaResp, lee_ = (f) => fs.readFileSync(path.join(R, f), 'utf8'), caso = (k) => () => lee(`tests/casos_ia/${k}.json`);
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
await ok('cada figura tiene su análisis, propio o el de la tabla que acompaña', () => {
  const Q = ctx.PerfilaAnalisisTablas, A = ctx.PerfilaAnalisis, ks = [...lee_('app/figs.js').matchAll(/await add\('(\w+)'/g)].map((m) => m[1]);
  assert.ok(ks.length > 12); for (const k of ks) assert.ok(Q.CON_TABLA.includes(k) || Q.FIGS[k], `la figura "${k}" no tiene análisis`);
  const zona = (z, x) => ({ properties: { ZONA: z }, geometry: { type: 'Polygon', coordinates: [[[x, -36], [x + 0.1, -36], [x + 0.1, -35], [x, -35], [x, -36]]] } });
  for (const [n, f] of Object.entries(CASOS)) { const P = f(); Object.assign(P.claves ||= {}, { comuna: 'Talca', ubic: [-35.43, -71.66] }); P.meta.comuna = 'Talca'; P.demanda = { ...(P.demanda || {}), zonaPob: [['Talca', 230000], ['Maule', 60000]] };
    const X = G.contexto(P, DC); X.prc = { D: { zonas: [zona('U1', -71.76), zona('U2', -71.66)], riesgo: [], lu: [] }, pt: [-35.43, -71.661] };
    for (const [k, fig] of Object.entries(Q.FIGS)) { const L = fig(A.contexto(P, {}, X)), t = (L || []).join(' ');
      assert.ok(L && L.length >= 2 && t.split(/\s+/).length >= 50, `${n}, figura ${k}: ${t}`); assert.ok(!MALO.test(t) && !/undefined|NaN|Infinity|null| ,|\.\./.test(t), `${n}, figura ${k}: ${t}`);
      if (n === 'FNDR 8%') sin(t, [/licitaci/i, /flete/i], `${n}, figura ${k}`); } }
});
await ok('el aviso de valores referenciales sale una sola vez en el Word', () => {
  for (const [n, D] of Object.entries(DOC)) assert.ok(D.filter((o) => o.t && o.t.includes(ctx.PerfilaAnalisis.REF)).length <= 1, n);
});
await ok('indicadores con unidades distintas no se ordenan entre sí, y las defunciones oficiales no se pierden', async () => {
  const P = caso('sar')(); P.claves.comuna = P.meta.comuna = 'Talca'; P.resp = { ...(P.resp || {}), epi: [['Mortalidad general por 1.000 habitantes, 2016', 'Todas las edades', 4.8, 4.5, 'Circulatorias', 'Sala de reanimación'], ['Índice de Swaroop, %, 2016', '60 años y más', 69.7, 82, 'Crónicas', 'Sala de observación']] };
  const D = await cuerpo(P), T = tabla(D, /Perfil epidemiol/), t = siguen(D, D.findIndex((o) => o.k === 'C' && /Perfil epidemiol/.test(o.t))).join(' ');
  assert.ok(T.some((r) => /Defunciones/.test(r[0])) && T.some((r) => /Swaroop/.test(r[0]))); assert.ok(!/el valor más alto es/.test(t) && /69,7 en hombres y 82 en mujeres/.test(t), t);
});
await ok('una tabla de una sola fila o sin cifras no rompe el análisis', () => {
  const A = ctx.PerfilaAnalisis; for (const [t, cap] of [[{ h: ['A', 'B'], r: [['x', '']] }, 'Tabla cualquiera'], [{ h: ['Ítem', 'Monto ($)'], r: [['Obras', '$0'], ['Total', '$0']] }, 'Presupuesto detallado'], [{ h: ['Año', 'Personas'], r: [['2026', '0']] }, 'Proyección a 10 años'], [{ h: ['Recinto'], r: [[RS.marca('P', '')]] }, 'Programa de recintos']])
    for (const p of A.textos(A.contexto(sni('cultura'), null, {}), A.lee(t, cap)) || []) assert.ok(!/NaN|undefined|Infinity|null/.test(p), p);
});
fin('Análisis de tablas');
