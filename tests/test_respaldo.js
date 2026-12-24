// tests/test_respaldo.js — tablas de respaldo en todas las vías (node tests/test_respaldo.js).
// El código arma y suma las tablas, cada vía pide solo las suyas y lo que falta sale marcado, nunca inventado.
import assert from 'assert/strict';
import { ctx, G, G2, V, via, sni, word, obs, motor, limpio, ok, fin } from './via_comun.js';
console.log('\n=== Tablas de respaldo ===');
const R = ctx.PerfilaResp, L = (x) => Array.from(x), mil = (n) => Math.round(n).toLocaleString('es-CL');
const sar = () => { const P = G.nuevo(); P.claves = Object.assign(G.clavesVacias(), { comuna: 'Comuna Ficticia', region: 'La Araucanía', institucion: 'Municipalidad de Prueba', establecimiento: 'CESFAM Ficticio', tipo: 'sar', pobInscrita: 48000, pobObj: 48000 });
  P.tipologia = 'sar'; Object.assign(P.meta, { nombre: 'Construcción SAR Ficticio', comuna: 'Comuna Ficticia', region: 'La Araucanía', institucion: 'Municipalidad de Prueba' }); G.generar(P); return P; };
const s31 = () => { const P = sni('cultura'); P.claves.fondo = P.meta.fuente = ctx.PerfilaS31.FONDO; return P; };
const CASOS = { SAR: sar, CESFAM: () => sni('cesfam'), 'SNI edificio': () => sni('cultura'), 'SNI vialidad': () => sni('vialidad-urbana'), Deporte: () => sni('deporte'), 'Menor a 5.000 UTM': s31,
  FRIL: () => via('fril-veredas', { cant: 1800, montoEst: 141543360, accion: 'Reposición' }), 'Circular 33': () => via('c33-cons', { cant: 600, montoEst: 120000000 }), 'FNDR 8%': () => via('f8-cultura', { montoEst: 5000000 }) };
// Filas de ejemplo, todas ficticias. Los totales se calculan a mano aquí para comparar.
const FILAS = {
  epi: [['Mortalidad', 'Adultos (20 a 64 años)', 12, 9, 'Sistema circulatorio', 'Sala de reanimación']],
  tras: [['Hospital Ficticio', 'Deriva', 6.2, 8.1, 14, 25, '']], foco: [['Feria Ficticia', 0, 1, 1]],
  exist: [['Recinto uno', 2, 15, 'Regular', 'Sin lavamanos'], ['Recinto dos', 1, 40, 'Malo', 'Superficie menor a la exigida']],
  pma: [['Clínicos', 'Recinto A', 3, 20], ['Clínicos', 'Recinto B', 1, 35.5], ['Servicios', 'Recinto C', 2, 10]],
  dot: [['Profesional', 'Diurno', 1, 2, 44, 12000], ['Auxiliar', 'Nocturno', '0', 3, 22, 6000]],
  eq: [['Recinto A', 'Equipo uno', 'eq', 2, 'Portátil', 1500000], ['Recinto B', 'Silla', 'eqm', 10, 'Apilable', 45000], ['Traslado', 'Ambulancia', 'veh', 1, 'Básica', 50000000]],
  obra: [['Obra gruesa', 'Hormigón', 'm3', 100, 250000], ['Terminaciones', 'Pintura', 'm2', 400, 9000]],
  cons: [['Arquitectura', 4, 12000000], ['Inspección técnica de obras (ITO)', 10, 30000000]],
  mant: [['Aseo', 12, 1, 150000], ['Pintura', 1, 400, 5000]],
  hon: [['Tallerista', 'Talleres semanales', 50, 20000], ['Coordinación', 'Coordina el proyecto', 25, 20000]],
  sitio: [['Uso de suelo', 'Equipamiento', 'Equipamiento', 'Cumple']], norma: [['Accesibilidad universal', 'OGUC, artículo 4.1.7', 'Cumple', 'Plano A-03']] };
const TOT = { pma: 115.5, dot: 2 * 44 * 52 * 12000 + 3 * 22 * 52 * 6000, eq: 3000000 + 450000 + 50000000, obra: 25000000 + 3600000, cons: 42000000, mant: 1800000 + 2000000, hon: 1500000 };
const llena = (P, ks) => { P.resp = {}; for (const k of ks || Object.keys(R.cfg(P))) P.resp[k] = JSON.parse(JSON.stringify(FILAS[k])); return P; };

await ok('cada vía pide solo las tablas que le corresponden', () => {
  const pide = Object.fromEntries(Object.entries(CASOS).map(([n, f]) => [n, L(Object.keys(R.cfg(f())))]));
  for (const n of Object.keys(CASOS)) assert.ok(pide[n].length, `${n}: sin tablas`);
  for (const [n, ks] of Object.entries(pide)) assert.equal(ks.includes('epi'), /SAR|CESFAM/.test(n), `${n}: epidemiología`);
  assert.deepEqual(pide['FNDR 8%'], ['hon']); assert.deepEqual(pide.FRIL, ['exist', 'mant']); assert.deepEqual(pide['Circular 33'], ['exist', 'mant']);
  assert.ok(!pide['SNI vialidad'].includes('pma') && pide['SNI edificio'].includes('pma'));
  for (const [n, f] of Object.entries(CASOS)) assert.equal(/Decreto N° 58/.test(JSON.stringify(R.cfg(f()))), /SAR|CESFAM/.test(n), `${n}: Decreto 58`);
  assert.deepEqual(L(Object.keys(R.cfg(via('c33-est')))), []);
});
await ok('sin datos: la tabla sale completa, con cada celda marcada, y no cambia ningún cálculo', async () => {
  for (const [n, f] of Object.entries(CASOS)) { const P = f(), a = JSON.stringify(motor(P).calc(P)); P.resp = {}; assert.equal(JSON.stringify(motor(P).calc(P)), a, n);
    const t = await word(P); assert.ok(t.includes(R.MK_P), `${n}: sin marcas`); limpio(t, n); assert.ok(obs(P).some((o) => /Falta llenar la tabla/.test(o.t)), n); }
});
await ok('tabla completa: su suma es la cifra del Word y de la evaluación, sin marcas', async () => {
  for (const [n, f] of Object.entries(CASOS)) { const P = f(); if (P.g) P.g.partidas = []; llena(P); const C = motor(P).calc(P), ks = Object.keys(R.cfg(P)), E = R.estado(P);
    for (const e of E) { assert.ok(e.completo, `${n}/${e.k} incompleta`); if (TOT[e.k] && !(e.k === 'exist')) { assert.equal(e.suma, TOT[e.k], `${n}/${e.k}`); if (e.c.total) assert.ok(Math.abs(e.usado - e.suma) < 1, `${n}/${e.k}: el estudio usa ${e.usado} y la tabla suma ${e.suma}`); } }
    const t = await word(P); limpio(t, n); assert.ok(!t.includes(R.MK_P), `${n}: ${t.split('\n').slice(0).findIndex((l) => l.includes(R.MK_P))}`);
    for (const k of ks) if (TOT[k]) assert.ok(t.includes(k === 'pma' ? '115,5' : mil(TOT[k])), `${n}/${k}: el total no está en el Word`);
    if (P.g) { const a = C.alts[0]; assert.ok(ks.includes('mant') && P.g.alts[0].mant === TOT.mant, n); assert.ok(a.coM >= TOT.mant); } }
});
await ok('tabla a medio llenar: no cambia el total, marca la celda y avisa', async () => {
  for (const [n, f] of Object.entries(CASOS)) { const P = f(); if (P.g) P.g.partidas = []; const k = ['mant', 'hon', 'dot'].find((x) => R.cfg(P)[x]), antes = R.estado(P).find((e) => e.k === k).usado; llena(P, [k]); const col = { mant: 3, hon: 3, dot: 5 }[k]; P.resp[k][0][col] = ''; motor(P).calc(P);
    const e = R.estado(P).find((x) => x.k === k); assert.equal(e.usado, antes, n); assert.equal(e.faltan, 1, n); assert.ok(obs(P).some((o) => /le falta 1 dato/.test(o.t)), n); assert.ok((await word(P)).includes(R.MK_P), n); }
});
await ok('un cero escrito es un dato y una celda vacía no', () => {
  const P = llena(sar(), ['dot']); assert.equal(R.estado(P).find((e) => e.k === 'dot').completo, true); P.resp.dot[1][2] = ''; assert.equal(R.estado(P).find((e) => e.k === 'dot').faltan, 1);
});
await ok('SAR: los montos del caso de referencia salen marcados y dejan de estarlo al cambiarlos', async () => {
  const P = sar(); let t = await word(P); assert.ok(t.includes(R.MK_R)); assert.ok(!t.split('\n').some((l) => l.length > 60 && /2\.962\.799\.377|3\.548\.594\.734/.test(l) && !/preliminares/.test(l)), 'un texto cita un monto de otro proyecto'); assert.ok(obs(P).some((o) => o.nivel === 'error' && /otro proyecto/.test(o.t)));
  llena(P); P.op.bys = 300000000; P.fin.minsalPers = 1e8; P.fin.minsalBys = 1e8; t = await word(P); assert.ok(!t.includes(R.MK_R)); assert.ok(!obs(P).some((o) => /otro proyecto/.test(o.t)));
});
await ok('SAR: el flujo de 10 años entrega el mismo costo por atención que la fórmula', () => {
  for (const f of [sar, () => llena(sar())]) { const P = f(), C = G.calc(P), D = G.flujoDatos(P, C), A = C.alts[C.best]; assert.equal(D.F.length, 11); assert.ok(C.den > 0); assert.ok(Math.abs(D.cae - A.anual) < 1, `${D.cae} / ${A.anual}`); assert.ok(Math.abs(D.cea - A.cea) < 0.01); }
});
await ok('si la tabla y el presupuesto no cuadran, lo dice con las dos cifras', () => {
  const P = llena(CASOS['FNDR 8%']()); P.resp.hon[0][2] = 60; assert.ok(obs(P).some((o) => o.nivel === 'error' && /suma \$1\.700\.000, pero el estudio usa \$1\.500\.000/.test(o.t)));
  const S = llena(sni('cultura'), ['pma']); S.g.alts[0].desc = 'Edificio con una superficie construida de 300 m²'; assert.ok(obs(S).some((o) => /300 m².*115,5 m²/.test(o.t)));
});
await ok('pegar desde Excel: con y sin títulos, sin la fila de total', () => {
  const P = sar(); let f = R.pegar(P, 'obra', 'Partida\tCapítulo\tCantidad\tUnidad\tPrecio unitario\nHormigón\tObra gruesa\t1.250,5\tm3\t$ 98.000\nTotal\t\t\t\t122.549.000');
  assert.equal(f.length, 1); assert.deepEqual(L(f[0]), ['Obra gruesa', 'Hormigón', 'm3', 1250.5, 98000]);
  f = R.pegar(P, 'dot', 'Médico\tNocturno\t0\t2\t44\t25.000'); assert.deepEqual(L(f[0]), ['Médico', 'Nocturno', '0', 2, 44, 25000]);
});
await ok('una tabla llena con valores estimados manda sobre el total, pero sale como referencial', async () => {
  for (const [n, f] of Object.entries(CASOS)) { const P = llena(f()), k = R.ESTIMABLES.find((x) => R.cfg(P)[x] && TOT[x]); motor(P).calc(P); assert.ok(!/estimación del formulador/.test(await word(P)), n);
    P.resp.est = { [k]: 1 }; const t = await word(P); assert.ok(t.includes(R.MK_R), n); assert.ok(/estimación del formulador, por validar/.test(t), n); assert.ok(obs(P).some((o) => /valores estimados por ti/.test(o.t)), n); assert.ok(!obs(P).some((o) => /otro proyecto/.test(o.t) && !P.costosReferencia), n);
    assert.equal(R.estado(P).find((e) => e.k === k).suma, TOT[k], n); assert.ok(R.datos(P).tablas.some((x) => /estimados por validar/.test(x.estado) && x.total), n); }
  const S = llena(sar()); S.op.bys = 3e8; S.fin.minsalPers = 1e8; S.resp.est = { obra: 1 }; assert.ok(!obs(S).some((o) => /otro proyecto/.test(o.t))); assert.ok(/REFERENCIAL/.test((await word(S)).split('Resumen del presupuesto')[0]));
});
await ok('la planilla trae la hoja Respaldo con los mismos totales', () => {
  for (const [n, f] of Object.entries(CASOS)) { const P = llena(f()); motor(P).calc(P); const wb = ctx.PerfilaXL.cachear(ctx.PerfilaXL.libroDe(ctx.XLSX, P)), h = wb.Sheets.Respaldo; assert.ok(h, n);
    const vals = Object.entries(h).filter(([k]) => k[0] !== '!').map(([, c]) => c.v); for (const k of Object.keys(R.cfg(P))) if (TOT[k]) assert.ok(vals.some((v) => Math.abs(v - TOT[k]) < 0.01), `${n}/${k}`); }
});
await ok('la IA solo recibe totales de tablas completas', () => {
  const P = llena(sar(), ['obra']); G.calc(P); const D = R.datos(P); assert.equal(L(D.tablas).filter((x) => x.total).length, 1); assert.ok(D.tablas.some((x) => /pendiente/.test(x.estado)));
});
fin('Tablas de respaldo');
