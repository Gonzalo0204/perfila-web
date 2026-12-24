// tests/test_via_fril.js — solo FRIL: tope, texto propio, planilla, estados y varios puntos (node tests/test_via_fril.js).
import assert from 'assert/strict';
import { ctx, V, via, word, limpio, sin, estados, errores, ok, fin, plano } from './via_comun.js';
console.log('\n=== Vía FRIL ===');
// Términos de otras vías que un Word FRIL no puede traer.
const AJENOS = [/Circular N° 33/, /30% del costo de reposición/, /FNDR 8/, /recomendación satisfactoria/i, /Subtítulo 31/, /bases del concurso/i, /metodología de salud/i];
const TIPS = { 'fril-sede': { cant: 140 }, 'fril-veredas': { cant: 900 }, 'fril-luminarias': { cant: 60 }, 'fril-plaza': { cant: 1500 }, 'fril-cancha': { cant: 600 } };

await ok('tope de 5.000 UTM: pasa justo en el límite y se detiene al superarlo', () => {
  const tope = 5000;
  const P = via('fril-sede', { cant: 140, montoEst: 1e8 }); V.calc(P); const utm = P.v.utm;
  P.v.partidas = [['Obras', 'gl', 1, (tope - 0.01) * utm / 1.19]]; P.v.gg = 0; P.v.montoEst = 0;
  assert.ok(!/supera el máximo FRIL/.test(errores(P)));
  P.v.partidas = [['Obras', 'gl', 1, (tope + 5) * utm / 1.19]]; assert.match(errores(P), /supera el máximo FRIL/);
});
for (const [tip, v] of Object.entries(TIPS)) await ok(`${tip}: Word sin frases rotas ni textos de otras vías`, async () => {
  const P = via(tip, { montoEst: 130000000, ...v }), t = await word(P); limpio(t, tip); sin(t, AJENOS, tip); assert.match(t, /FRIL/);
});
await ok('los antecedentes salen como Adjunto, Pendiente o No aplica según el proyecto', () => estados(via('fril-sede', { cant: 140, montoEst: 1e8 }), ['oficio', 'planos']));
await ok('la alternativa se compara a precios sociales y el Word trae el mismo CAE que el motor', async () => {
  const P = via('fril-sede', { cant: 140, montoEst: 130000000 }), E = V.evalAlts(P), t = await word(P);
  E.alts.forEach((a) => assert.ok(t.includes(Math.round(a.cae).toLocaleString('es-CL')), 'falta el CAE ' + a.cae));
});
await ok('varios puntos: una unidad vecinal compartida cuenta una vez y se avisa el punto aislado', () => {
  const PT = ctx.PerfilaPuntos, sq = (x, c, h) => ({ c, n: c, k: '', p: [[[x, -33], [x + 0.01, -33], [x + 0.01, -32.99], [x, -32.99], [x, -33]]], h: [h] });
  const D = { u: [sq(-70, 'A', 1000), sq(-69.99, 'B', 500), sq(-69.5, 'C', 300)] }, p = (i, lat, lon) => ({ id: 'p' + i, i, cod: 'P' + i, nom: 'Punto ' + i, ubic: [lat, lon] });
  const L = [p(1, -32.995, -69.995), p(2, -32.996, -69.996), p(3, -32.995, -69.985)];
  assert.deepEqual(plano(PT.uvUnion(D, L)), ['A', 'B']); assert.equal(PT.poblacion(D, ['A', 'A', 'B', 'B']), 1500);
  assert.equal(PT.guardia(D, L, 1.5).length, 0);
  assert.deepEqual(plano(PT.guardia(D, L.concat(p(4, -32.995, -69.495)), 1.5).map((x) => x.cod)), ['P4']);
});
fin('FRIL');
