// tests/test_via_s31.js — solo menor a 5.000 UTM: exclusiones, 50 % deportivo y procesos del instructivo (node tests/test_via_s31.js).
import assert from 'assert/strict';
import { ctx, G2, sni, obs, errores, ok, fin } from './via_comun.js';
console.log('\n=== Vía menor a 5.000 UTM ===');
const S = ctx.PerfilaS31;
const s31 = (region, sub, g = {}) => {
  const P = sni('deporte', { invEstimada: 200000000, ...g }); P.claves.fondo = P.meta.fuente = S.FONDO; P.claves.region = P.meta.region = region; P.meta.nombre = 'Mejoramiento plaza ficticia';
  Object.assign(S.asegurar(P), { cat: 'Deporte', sub, tipoOK: 'si' }); G2.generar(P); return P;
};
const RM = 'Metropolitana de Santiago', PLAZA = 'Espacios deportivos en plazas', t = (P) => obs(P).map((o) => o.t).join('\n');

await ok('usa su propia lista de exclusiones y no recibe la pregunta ni los avisos del SNI', () => {
  const P = s31(RM, PLAZA); assert.equal(ctx.PerfilaAdm.lista(P).length, 0); assert.ok(!/exento de la evaluación|RIS Deportes/.test(t(P)));
  P.s31.excl.tramos = 'si'; assert.match(errores(P), /Exclusión/);
});
await ok('espacio deportivo en plaza: 50 % exacto pasa, menos se detiene y sin partidas solo avisa', () => {
  const P = s31(RM, PLAZA); assert.match(t(P), /Escribe el presupuesto por partida/); assert.ok(!/enfoque deportivo/.test(errores(P)));
  P.g.partidas = [['Cancha', 'obras_civiles', 100, 'si'], ['Senderos', 'obras_civiles', 100, 'no']]; assert.ok(!/enfoque deportivo/.test(t(P)));
  P.g.partidas[1][2] = 101; assert.match(errores(P), /49,8% del presupuesto/);
});
await ok('el 50 % y los procesos son del instructivo de la Región Metropolitana: no pasan a otra región ni a otra subcategoría', () => {
  const o = s31('Los Lagos', PLAZA); o.g.accion = 'Conservación'; assert.ok(!/enfoque deportivo|no está entre los que admite/.test(t(o)));
  assert.ok(!/enfoque deportivo/.test(t(s31(RM, 'Canchas'))));
  const P = s31(RM, 'Canchas'); P.g.accion = 'Conservación'; assert.match(t(P), /"Conservación" no está entre los que admite/); P.g.accion = 'Reposición'; assert.ok(!/no está entre los que admite/.test(t(P)));
});
fin('Menor a 5.000 UTM');
