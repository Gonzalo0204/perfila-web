// tests/test_via_sni.js — solo SNI sobre 5.000 UTM: textos por tipología, tramo de edad, indicadores y estados (node tests/test_via_sni.js).
import assert from 'assert/strict';
import { ctx, G2, sni, word, limpio, sin, ok, fin } from './via_comun.js';
console.log('\n=== SNI sobre 5.000 UTM ===');
const AJENOS = [/\bFRIL\b/, /Circular N° 33/, /FNDR 8/, /menor a 5\.000 UTM/i, /bases del concurso/i];
const TIPS = ['cultura', 'edu-parvularia', 'cesfam', 'deporte', 'espacio-publico'].filter((t) => G2.tipo(t));
const nom = (P, x) => { P.meta.nombre = x; return P; };

for (const tip of TIPS) await ok(`${tip}: Word sin frases rotas ni textos de otras vías`, async () => { const P = nom(sni(tip), 'Construcción infraestructura ficticia, Comuna Ficticia'), t = await word(P); limpio(t, tip); sin(t, AJENOS, tip); assert.match(t, /RATE/); });
await ok('jardín infantil: la población objetivo es de 0 a 5 años y no hereda textos de otra tipología', async () => {
  const t = await word(nom(sni('edu-parvularia'), 'Construcción jardín infantil ficticio')); assert.match(t, /0 a 5 años/); assert.match(t, /párvulos/); sin(t, [/cancha|multicancha|consulta médica|escaños/i], 'jardín');
});
await ok('el CAE por beneficiario usa la misma demanda que la tabla y la planilla oficial', () => {
  const P = sni('cultura', { ofertaActual: 100 }), C = G2.calc(P); if (C.sinDem) return; assert.equal(C.demAvg, Math.round(C.demAvg));
  C.alts.forEach((a) => a.ind != null && assert.ok(Math.abs(a.ind - a.cae / C.demAvg) < 1e-6)); ctx.PerfilaXL.evalOficial(P).alts.forEach((a) => assert.equal(a.benef, C.demAvg));
});
await ok('los antecedentes de la RIS salen con su estado real', async () => {
  const P = nom(sni('cultura'), 'Construcción centro cultural ficticio'), I = G2.risItems(P); assert.ok(I.length > 2); P.g.ris = { [I[0].k]: 'ok', [I[1].k]: 'na' };
  const L = (await word(P)).split('\n').map((x) => x.trim()), est = (x) => L.slice(L.indexOf(x.req.trim()) + 1)[0]; assert.deepEqual([est(I[0]), est(I[1]), est(I[2])], ['Adjunto', 'No aplica', 'Pendiente']);
});
fin('SNI');
