// tests/test_via_sar.js — solo SAR: costo por atención con el tope de capacidad y texto propio (node tests/test_via_sar.js).
import assert from 'assert/strict';
import { ctx, G, word, limpio, sin, obs, ok, fin } from './via_comun.js';
console.log('\n=== SAR ===');
const sar = (pob) => { const P = G.nuevo(); P.claves = Object.assign(G.clavesVacias(), { comuna: 'Comuna Ficticia', region: 'La Araucanía', institucion: 'Municipalidad de Prueba', establecimiento: 'CESFAM Ficticio', tipo: 'sar', fondo: 'FNDR, Subtítulo 31.02', pobObj: pob, produccion: 20000, supActual: 180, sectores: 'Sector Ficticio' });
  P.tipologia = 'sar'; Object.assign(P.meta, { nombre: 'Construcción SAR Ficticio', comuna: 'Comuna Ficticia', region: 'La Araucanía', institucion: 'Municipalidad de Prueba' }); G.generar(P); return P; };

await ok('el costo por atención usa el menor valor entre la demanda del año 10 y la capacidad máxima (Guía SAR 2015)', () => {
  const chico = G.calc(sar(35000)), grande = G.calc(sar(90000));
  assert.equal(grande.den, G.SAR.capMax); assert.equal(grande.topada, true); assert.ok(chico.den < G.SAR.capMax && !chico.topada);
  for (const C of [chico, grande]) C.alts.forEach((a) => assert.ok(Math.abs(a.cea - a.anual / C.den) < 1e-6));
});
await ok('avisa si la población es menor a 30.000 personas y si la demanda supera la capacidad', () => {
  assert.ok(obs(sar(20000)).some((o) => /30\.000/.test(o.t))); assert.ok(!obs(sar(35000)).some((o) => /30\.000/.test(o.t)));
  assert.ok(obs(sar(90000)).some((o) => /65\.676/.test(o.t)));
});
await ok('el Word y la planilla dividen por las mismas atenciones', async () => {
  const P = sar(90000), C = G.calc(P), t = await word(P), wb = ctx.PerfilaXL.libroSAR(ctx.XLSX, P, G), f = JSON.stringify(wb.Sheets);
  assert.ok(t.includes('65.676')); assert.match(f, /65676/); assert.ok(t.includes(Math.round(C.alts[C.best || 0].cea).toLocaleString('es-CL')));
});
await ok('Word sin frases rotas, sin textos de otras vías y con el estado de los antecedentes', async () => {
  const P = sar(48000); P.ris[0][1] = 'Adjunto'; P.ris[2][1] = 'Por adjuntar'; P.ris[4][1] = 'No aplica'; const t = await word(P), L = t.split('\n');
  limpio(t, 'SAR'); sin(t, [/\bFRIL\b/, /Circular N° 33/, /FNDR 8/, /5\.000 UTM/], 'SAR');
  for (const e of ['Adjunto', 'Pendiente', 'No aplica']) assert.ok(L.includes(e), e);
});
await ok('las remisiones usan los títulos del Word SAR', () => {
  const L = ctx.PerfilaLimpio, toc = ['1.2. Alcance Dispositivos SAR', '4.1. Localización', '11. Proyecto Definitivo', '11.1. Estado y condiciones del terreno', '11.2. Ubicación del proyecto', '15.4. Fundamento de la elección entre alternativas'];
  const r = (x) => L.refsIndice('Se detalla en la sección "' + x + '".', toc);
  assert.match(r('Localización'), /11\.1/); assert.match(r('Situación base optimizada'), /11\. Proyecto/); assert.match(r('Justificación de la alternativa seleccionada'), /15\.4/); assert.match(r('Alcance'), /1\.2/);
});
fin('SAR');
