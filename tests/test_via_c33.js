// tests/test_via_c33.js — solo Circular 33: límites por tipo, compra de activos, estudios y texto propio (node tests/test_via_c33.js).
import assert from 'assert/strict';
import { ctx, V, via, word, limpio, sin, estados, errores, obs, admisible, ok, fin } from './via_comun.js';
console.log('\n=== Vía Circular 33 ===');
const AJENOS = [/\bFRIL\b/, /FNDR 8/, /recomendación satisfactoria/i, /5\.000 UTM/, /bases del concurso/i];
const COT = { cant: 2, cotiz: [['Proveedor A', 95000000, 8, 9000000], ['Proveedor B', 99000000, 8, 8000000], ['Proveedor C', 92000000, 8, 11000000]] };
const TIPS = { 'c33-cons': { cant: 600, montoEst: 180000000, costoRepo: 900000000 }, 'c33-vial': { cant: 900, montoEst: 120000000 }, 'c33-veh': COT, 'c33-mob': COT, 'c33-est': { cant: 8, montoEst: 60000000 }, 'c33-emerg': { cant: 300, montoEst: 90000000, costoRepo: 900000000 } };

await ok('conservación: hasta el 30 % del costo de reposición pasa y sobre el 30 % se detiene', () => {
  const T = TIPS['c33-cons']; assert.ok(!/30\s?%/.test(errores(via('c33-cons', T))), errores(via('c33-cons', T)));
  assert.match(errores(via('c33-cons', { ...T, costoRepo: 500000000 })), /30\s?%/);
});
await ok('compra: exige tres cotizaciones; el mobiliario en la Región Metropolitana, dos', () => {
  const dos = { cant: 1, cotiz: COT.cotiz.slice(0, 2) };
  assert.match(errores(via('c33-veh', dos)), /tres cotizaciones/); assert.match(errores(via('c33-mob', dos)), /tres cotizaciones/);
  assert.ok(!/cotizaciones/.test(errores(via('c33-mob', dos, 'Metropolitana de Santiago'))), 'la regla de la RM');
  assert.ok(!/cotizaciones/.test(errores(via('c33-veh', { ...dos, provUnico: true }))));
});
await ok('compra: el VAC y el CAE son los mismos en la pantalla, el Word y la planilla oficial', async () => {
  const P = via('c33-veh', COT), C = V.calc(P), t = await word(P), E = ctx.PerfilaXL.evalOficial(P); assert.equal(C.cot[C.best].prov, 'Proveedor B');
  C.cot.forEach((c, i) => {
    const a = E.alts[i]; let vac = a.F[0]; for (let k = 1; k <= a.H; k++) vac += a.op / 1.055 ** k;
    assert.ok(Math.abs(vac - c.vac) < 1, `${c.prov}: ${vac} y ${c.vac}`);
    for (const x of [c.vac, c.cae]) assert.ok(t.includes(Math.round(x).toLocaleString('es-CL')), 'falta en el Word ' + x);
  });
});
for (const [tip, v] of Object.entries(TIPS)) await ok(`${tip}: Word sin frases rotas, sin textos de otras vías ni instrucciones del formulario`, async () => {
  const t = await word(via(tip, v)); limpio(t, tip); sin(t, AJENOS.concat([/se calcula al ingresar/i]), tip); assert.match(t, /Circular N° 33/);
});
await ok('un estudio no lleva obras, terreno ni costo de reposición', async () => sin(await word(via('c33-est', TIPS['c33-est'])), [/costo de reposición/i, /permiso de edificación/i, /Localización y terreno/], 'estudio'));
await ok('los antecedentes salen con su estado real', () => estados(via('c33-cons', TIPS['c33-cons']), ['oficio', 'planos']));
await ok('una conservación no promete rebajes ni obras nuevas de accesibilidad, y remite el presupuesto a su capítulo', async () => {
  const P = via('c33-cons', { cant: 620, montoEst: 186000000, costoRepo: 930000000 }), t = await word(P);
  assert.ok(!/rebajes, pavimentos táctiles/.test(t)); assert.match(t, /mantienen las condiciones de accesibilidad existentes/);
  const idx = [{ n: 'descripcion de las obras', full: '5.3. Descripción de las obras' }, { n: 'presupuesto', full: '9. Presupuesto' }];
  assert.match(ctx.PerfilaCoh.refsTema('El monto de inversión se detalla en la sección "5.3. Descripción de las obras".', idx), /"9\. Presupuesto"/);
  assert.match(ctx.PerfilaCoh.refsTema('Las obras se describen en "5.3. Descripción de las obras".', idx), /5\.3/);
});
await ok('admisibilidad: cada tipo de la Circular 33 pregunta solo lo suyo', () => {
  const L = { 'c33-cons': ['c33_sup'], 'c33-vial': ['c33_mat', 'c33_nueva'], 'c33-veh': ['c33_obra', 'c33_parte'], 'c33-est': ['c33_estobra', 'c33_estcompra'], 'c33-emerg': ['c33_total', 'c33_resp'] };
  for (const [tip, K] of Object.entries(L)) admisible(via(tip, TIPS[tip] || { cant: 100, montoEst: 5e7 }), K, 'error', /Circular N° 33|NIP 2026/);
  const reg = (tip, r) => ctx.PerfilaAdm.lista(via(tip, TIPS[tip], r)).map((x) => x.k);
  assert.ok(reg('c33-cons', 'Biobío').includes('c33_manten')); assert.ok(!reg('c33-cons', 'Los Lagos').includes('c33_manten'));
  assert.ok(reg('c33-veh', 'Antofagasta').includes('c33_cotvig')); assert.ok(!reg('c33-veh', 'Los Lagos').includes('c33_cotvig'));
});
await ok('conservación: 20 % de equipamiento y equipos sobre las obras civiles, con la misma cifra en la planilla', () => {
  const P = via('c33-cons', TIPS['c33-cons']), p = (e) => { P.v.montoEst = 0; P.v.partidas = [['Techumbre', 'gl', 1, 1e8], ['Equipos de clima', 'gl', 1, e]]; return errores(P); };
  assert.ok(!/equipamiento equivale/.test(p(2e7))); assert.match(p(2.1e7), /equipamiento equivale al 21/);
  P.v.partidas = [['Equipamiento de oficina', 'gl', 1, 2e7]]; assert.match(errores(P), /sin obras civiles/);
});
await ok('emergencia: sin el decreto o la resolución queda un error que no impide seguir', () => {
  const P = via('c33-emerg', { cant: 100, montoEst: 5e7, costoRepo: 5e8 }), d = () => obs(P).find((o) => /^Falta el decreto/.test(o.t));
  assert.equal(d().nivel, 'error'); assert.equal(d().sigue, true); P.v.docs = { decreto: 'ok' }; assert.equal(d(), undefined);
});
fin('Circular 33');
