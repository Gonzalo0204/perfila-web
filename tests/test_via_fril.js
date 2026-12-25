// tests/test_via_fril.js — solo FRIL: tope, texto propio, planilla, estados y varios puntos (node tests/test_via_fril.js).
import assert from 'assert/strict';
import { ctx, V, via, word, limpio, sin, estados, errores, obs, admisible, motor, ok, fin, plano } from './via_comun.js';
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
await ok('empate: si el costo de la alternativa 2 es una estimación de Perfila y la ventaja es menor al 5 %, se mantiene la obra presupuestada', async () => {
  const P = via('fril-veredas', { cant: 1800, montoEst: 141543360, mantCosto: 2600000 }), E = V.evalAlts(P);
  assert.equal(E.best, 0); assert.ok(E.empate, 'debe declararse el empate');
  const t = await word(P); assert.ok(t.includes(V.fraseEmpate(E).slice(0, 60)), 'el Word explica el empate');
});
await ok('la población beneficiaria estimada no se atribuye al Censo, y la del Censo conserva su cita', () => {
  const A = ctx.PerfilaAg, P = via('fril-sede', { cant: 140, montoEst: 1e8, benefDir: 1850 }); P.claves.uvInfo = [{ c: '4', p: 10691 }];
  const l = (x) => A.citaBenef(x, P);
  assert.equal(l('Las 1.850 personas del sector (INE, Censo 2024) usan la sede.'), 'Las 1.850 personas del sector usan la sede.');
  assert.match(l('La comuna tiene 166.455 habitantes (INE, Censo 2024).'), /Censo 2024/);
  P.v.benefDir = 10691; assert.match(l('Las 10.691 personas del sector (INE, Censo 2024) usan la sede.'), /Censo 2024/);
});
await ok('un monto con coma en lugar de punto se corrige sin cambiar la cifra, y las listas pegadas se redactan de corrido', () => {
  const L = ctx.PerfilaLimpio;
  assert.equal(L.puntuacion('un valor residual de $94.954,027, frente a'), 'un valor residual de $94.954.027, frente a');
  assert.equal(L.puntuacion('equivale a 2.666,6 UTM'), 'equivale a 2.666,6 UTM');
  assert.ok(!/ - /.test(L.sinListas('se alinea con tres lineamientos: - uno; - dos.')));
});
await ok('si falta el cronograma lo proponen los agentes; los montos y documentos del proyecto no se estiman', () => {
  const P = via('fril-sede'), E = motor(P), antes = JSON.stringify(P.v), g = JSON.stringify(P.gantt); P.gantt = []; const r = ctx.PerfilaAg.corregirTodo(P, E);
  assert.equal(JSON.stringify(P.gantt), g); assert.ok(r.log.some((x) => x.campo === 'gantt')); assert.equal(E.estimar(P).length, 0); assert.equal(JSON.parse(antes).montoEst, P.v.montoEst);
});
await ok('admisibilidad: en la Región Metropolitana bloquea y cita su instructivo; en otra región solo avisa y no lo cita', () => {
  const K = ['fril_frac', 'fril_mant', 'fril_eriazo', 'fril_serv', 'fril_compra', 'fril_lucro', 'fril_terr'];
  const rm = via('fril-veredas', { cant: 900, montoEst: 1e8 }, 'Metropolitana de Santiago'), otra = via('fril-veredas', { cant: 900, montoEst: 1e8 });
  admisible(rm, K, 'error', /694\/2026/); admisible(otra, K, 'aviso', /^Por lo general, el FRIL .* instructivo de tu región/);
  sin(obs(otra).map((o) => o.t).join('\n'), [/694/, /Región Metropolitana/, /Circular N° 33/], 'FRIL de otra región');
});
await ok('plazo: 12 meses en la Región Metropolitana; en otra región no se supone un máximo', () => {
  const v = (plazo) => ({ cant: 900, montoEst: 1e8, plazo });
  assert.ok(!/plazo de ejecución/.test(errores(via('fril-veredas', v(12), 'Metropolitana de Santiago'))));
  assert.match(errores(via('fril-veredas', v(13), 'Metropolitana de Santiago')), /13 meses supera el máximo de 12/);
  assert.ok(!/plazo de ejecución/.test(errores(via('fril-veredas', v(13)))));
});
fin('FRIL');
