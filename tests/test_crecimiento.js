// tests/test_crecimiento.js — la tasa de crecimiento sale de los censos y el Word dice de dónde viene.
// Uso: node tests/test_crecimiento.js
import fs from 'fs';
import assert from 'assert/strict';
import { ctx, G, sni, obs, word, ok, fin } from './via_comun.js';

const C = ctx.PerfilaCrec, com = JSON.parse(fs.readFileSync(new URL('../app/comunas.json', import.meta.url), 'utf8'));
const suma = (i) => Object.values(C.CENSO).reduce((a, x) => a + x[i], 0);

await ok('las regiones suman el total nacional de cada censo', () => { assert.equal(suma(0), 17574003); assert.equal(suma(1), 18480432); });
await ok('la población 2024 es la misma de la base comunal', () => {
  const R = Object.entries(com.regiones); assert.equal(R.length, 16);
  for (const [r, p] of R) { const t = C.tasa(r); assert.ok(t, r); assert.equal(C.CENSO[t[0]][1], p, r); }
});
await ok('tasas por región, también la que disminuye', () => {
  assert.equal(C.tasa('Metropolitana de Santiago')[1], 0.57); assert.equal(C.tasa('Los Lagos')[1], 1.03);
  assert.equal(C.tasa('Aysén del General Carlos Ibáñez del Campo')[1], -0.34); assert.equal(C.tasa('Magallanes y de la Antártica Chilena')[1], 0); assert.equal(C.tasa('Otra'), null);
});
await ok('SNI: con la tasa censal el Word cita los censos y no hay aviso', async () => {
  const P = sni('plaza', { crec: 0.78 }); assert.ok(!obs(P).some((o) => /tasa de crecimiento usada/.test(o.t)));
  assert.match(await word(P), /0,78%, obtenida de la variación de la población de la región entre los censos 2017 y 2024/);
});
await ok('SNI: con otra tasa no se atribuye al Censo y se avisa', async () => {
  const P = sni('plaza', { crec: 1.9 }); assert.ok(obs(P).some((o) => /\(1,90% anual\) no es la de la Región La Araucanía.*0,78%/.test(o.t)));
  const t = await word(P); assert.match(t, /1,9%, definida por la institución formuladora/); assert.doesNotMatch(t, /1,9%[^.]*entre los censos/);
});
await ok('SAR: avisa si la tasa no es la de la región', () => {
  const P = G.nuevo(); P.claves = G.clavesVacias(); P.meta.region = P.claves.region = 'Maule'; P.demanda.pobObj = 40000; P.demanda.crec = 1.21;
  assert.ok(obs(P).some((o) => /no es la de la Región Maule.*1,03%/.test(o.t))); P.demanda.crec = 1.03; assert.ok(!obs(P).some((o) => /no es la de la Región/.test(o.t)));
});
fin('Crecimiento de la población');
