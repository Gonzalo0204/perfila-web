// tests/test_via_f8.js — solo FNDR 8 %: monto máximo, plazo y texto propio de actividades (node tests/test_via_f8.js).
import assert from 'assert/strict';
import { ctx, V, via, word, limpio, sin, estados, errores, obs, motor, ok, fin } from './via_comun.js';
console.log('\n=== Vía FNDR 8 % ===');
const AJENOS = [/\bFRIL\b/, /Circular N° 33/, /recomendación satisfactoria/i, /\bRATE\b/, /ficha IDI/i, /costo anual equivalente/i, /\bVAC\b/, /permiso de edificación/i, /5\.000 UTM/];
const B = { montoEst: 8000000, montoMax: 8000000, org: { nombre: 'Club Ficticio', rut: '65.000.000-0' } };
const TIPS = V.TIPOS.filter((t) => t.via === 'f8').map((t) => t.id);

await ok('monto: en el máximo de la línea pasa y sobre el máximo se detiene', () => {
  assert.ok(!/máximo/.test(errores(via('f8-social', B))), errores(via('f8-social', B)));
  const P = via('f8-social', B); P.v.items = [['Monitor', 'honor', 1, 9000000]]; assert.match(errores(P), /máximo/);
});
await ok('no pide presupuesto de obras, evaluación social ni costos de mantención', () => sin(obs(via('f8-social', B)).map((o) => o.t).join('\n'), [/CAE|VAC|mantención|reposición/], 'observaciones'));
for (const tip of TIPS) await ok(`${tip}: Word sin frases rotas ni textos de obras o de otras vías`, async () => { const t = await word(via(tip, B)); limpio(t, tip); sin(t, AJENOS, tip); });
await ok('el Word trae la descripción del proyecto y no los requisitos de obras ni las finanzas municipales', async () => {
  const P = via('f8-social', B); P.v.descripcion = 'Talleres ficticios de memoria para personas mayores.'; const t = await word(P);
  assert.ok(t.includes(P.v.descripcion)); sin(t, [/Requisitos transversales/, /Gestión Municipal/, /población de referencia/i], 'f8-social');
});
await ok('los antecedentes salen con su estado real', () => estados(via('f8-social', B), ['rut', 'cotiz']));
await ok('montos y topes de las bases de la Región Metropolitana, que no pasan a otras regiones', () => {
  const VC = ctx.PerfilaVia, b = VC.base8('Metropolitana de Santiago', 'f8-social', 8500000);
  assert.deepEqual([b.min, b.max, ...b.dif], [1000000, 10000000, 5, 8]);
  const o = VC.base8('Los Lagos', 'f8-social', 8500000); assert.ok(!o || !o.max, 'otra región no hereda el tope');
  assert.match(VC.orgTipo('Club de Adulto Mayor Ficticio'), /funcional/i);
});
await ok('si falta el cronograma lo proponen los agentes; los montos y documentos del proyecto no se estiman', () => {
  const P = via('f8-social'), E = motor(P), antes = JSON.stringify(P.v), g = JSON.stringify(P.gantt); P.gantt = []; const r = ctx.PerfilaAg.corregirTodo(P, E);
  assert.equal(JSON.stringify(P.gantt), g); assert.ok(r.log.some((x) => x.campo === 'gantt')); assert.equal(E.estimar(P).length, 0); assert.equal(JSON.parse(antes).montoEst, P.v.montoEst);
});
fin('FNDR 8 %');
