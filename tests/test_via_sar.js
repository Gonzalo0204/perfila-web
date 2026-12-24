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
await ok('sin el tipo de dispositivo en el nombre, los textos dicen SAPU, y la producción sale de la red del DEIS', () => {
  const P = G.nuevo(); Object.assign(P.claves = G.clavesVacias(), { tipo: 'sar', comuna: 'Comuna Ficticia', establecimiento: 'Los Aromos', reemplazaSapu: true, direccion: 'calle Uno 100' }); P.diag.red = [['SAPU Los Aromos', 41200], ['SAPU Centro', 9000]];
  G.generar(P); assert.equal(P.claves.produccion, 41200); const J = JSON.stringify([P.textos, P.problema, P.alts, P.diag.influencia]);
  assert.ok(!/(?:el|al|del) Los Aromos/.test(J)); assert.match(J, /contiguo al SAPU Los Aromos/); assert.match(J, /41\.200/);
});
await ok('los montos de referencia se avisan en su paso y no impiden seguir', () => {
  const P = sar(48000), R0 = G.ejemplo(); P.costosReferencia = true; P.inv = R0.inv; P.op.bys = R0.op.bys; P.fin.minsalPers = R0.fin.minsalPers; P.op.pers = 5e8;
  const O = obs(P).filter((o) => /otro proyecto/.test(o.t)); assert.deepEqual(O.map((o) => o.cap).join(), '8,10,12'); assert.ok(O.every((o) => o.sigue)); assert.ok(!/gastos en personal/.test(O[1].t)); assert.match(O[1].t, /bienes y servicios/);
});
await ok('avisa si la zona del Plan Regulador no nombra el uso de salud', () => {
  const P = sar(48000); P.claves.prcZ = { cod: 'E2', permitidos: 'Equipamiento de educación y social; vivienda.', prohibidos: 'Todos los no incluidos.' }; assert.ok(obs(P).some((o) => /zona E2/.test(o.t) && /no nombra el equipamiento de salud/.test(o.t)));
  P.claves.prcZ.permitidos = 'Equipamiento de salud.'; assert.ok(!obs(P).some((o) => /Plan Regulador/.test(o.t)));
});
await ok('sin superficie ni producción no quedan huecos, el singular concuerda y el sector se nombra bien', async () => {
  const P = sar(48000); P.claves.supActual = 0; P.claves.sectores = 'toda la comuna'; P.problema.central = 'La población del sector recibe atención de urgencia con resolutividad insuficiente'; G.generar(P); P.problema.central = 'La población del sector recibe atención de urgencia con resolutividad insuficiente';
  P.demanda.sectores = 'toda la comuna'; P.demanda.alcance = 'inscrita'; P.diag.red = [['SAPU Ficticio', 20000]];
  const viejo = JSON.parse(JSON.stringify(P)); viejo.textos.oferta = 'La atención se entrega en el SAPU Ficticio, que funciona en [superficie] m² y registró 20.000 atenciones en el último año. No cuenta con laboratorio.';
  for (const Q of [P, viejo]) { const t = await word(Q); assert.ok(!/\[superficie\]|\[número\]/.test(t)); assert.match(t, /que registró 20\.000 atenciones/); assert.ok(!/\b1 dispositivos|los 1 |los sectores toda/.test(t)); assert.ok(!/aprovechar recintos/.test(t)); assert.match(t, /El problema central es que la población del sector recibe/); }
});
await ok('el auditor recibe la producción, la fuente de la población y los costos anuales que citan los textos', () => {
  const P = sar(48000); P.demanda.respaldo = 'Población inscrita ficticia'; P.op.pers = 5e8; const R = ctx.PerfilaAg.resumen(P, G.calc(P));
  assert.equal(R.fuente_beneficiarios, 'Población inscrita ficticia'); assert.equal(R.situacion_actual.atenciones_de_urgencia_ultimo_anio, 20000); assert.ok(R.alternativas.lista[0].operacion_anual_social > 0);
});
await ok('al reescribir causas con IA, el título queda en el árbol y la explicación en su desarrollo', async () => {
  const P = sar(48000); P.problema.det = { c: [{ t: 'Alta demanda', d: 'Texto anterior.', m: 'Demanda atendida' }], e: [] };
  const ia = async () => ({ text: 'Alta demanda: el dispositivo registró 20.000 atenciones.\nSin apoyo diagnóstico: no cuenta con laboratorio.\nInfraestructura insuficiente: según lo declarado por el formulador no cumple. La superficie limita los recintos.\nUn solo dispositivo' });
  const s = await ctx.PerfilaAg.redactor(ia, P, G, 'problema.causas', [{ t: 'x' }], { obligatoria: 1 });
  assert.deepEqual(s.split('\n').slice(0, 2), ['Alta demanda', 'Sin apoyo diagnóstico']); assert.ok(s.split('\n').includes('Un solo dispositivo'));
  const c = P.problema.det.c; assert.match(c[0].d, /^El dispositivo registró 20\.000/); assert.equal(c[0].m, 'Demanda atendida'); assert.ok(!/formulador/.test(JSON.stringify(c)));
});
fin('SAR');
