// tests/test_via_sar.js — solo SAR: costo por atención con el tope de capacidad y texto propio (node tests/test_via_sar.js).
import assert from 'assert/strict';
import fs from 'fs';
import { ctx, G, word, limpio, sin, obs, ok, fin } from './via_comun.js';
const REF = JSON.parse(fs.readFileSync(new URL('../core/modalidades/sni.json', import.meta.url), 'utf8')).sar.referencias_costos;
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
  const P = sar(48000); P.demanda.respaldo = 'Población inscrita ficticia'; P.claves.hospitales = 'el Hospital Ficticio'; P.op.pers = 5e8; const R = ctx.PerfilaAg.resumen(P, G.calc(P));
  assert.equal(R.fuente_beneficiarios, 'Población inscrita ficticia'); assert.equal(R.situacion_actual.hospitales_de_derivacion, 'el Hospital Ficticio'); assert.equal(R.situacion_actual.atenciones_de_urgencia_ultimo_anio, 20000); assert.ok(R.alternativas.lista[0].operacion_anual_social > 0);
});
await ok('al reescribir causas con IA, el título queda en el árbol y la explicación en su desarrollo', async () => {
  const P = sar(48000); P.problema.det = { c: [{ t: 'Alta demanda', d: 'Texto anterior.', m: 'Demanda atendida' }], e: [] };
  const ia = async () => ({ text: 'Alta demanda: el dispositivo registró 20.000 atenciones.\nSin apoyo diagnóstico: no cuenta con laboratorio.\nInfraestructura insuficiente: según lo declarado por el formulador no cumple. La superficie limita los recintos.\nUn solo dispositivo' });
  const s = await ctx.PerfilaAg.redactor(ia, P, G, 'problema.causas', [{ t: 'x' }], { obligatoria: 1 });
  assert.deepEqual(s.split('\n').slice(0, 2), ['Alta demanda', 'Sin apoyo diagnóstico']); assert.ok(s.split('\n').includes('Un solo dispositivo'));
  const c = P.problema.det.c; assert.match(c[0].d, /^El dispositivo registró 20\.000/); assert.equal(c[0].m, 'Demanda atendida'); assert.ok(!/formulador/.test(JSON.stringify(c)));
});
await ok('un SAR nuevo parte con costos de referencias públicas y no con los de otro proyecto; cada estimación se avisa con su fuente', async () => {
  const P = sar(48000), E = G.ejemplo(), R = REF; assert.equal(P.op.pers, R.convenio_anual.recursos_humanos); assert.equal(P.op.bys, R.convenio_anual.insumos_y_medicamentos + R.convenio_anual.otros_gastos_de_operacion);
  const um = R.obras_por_m2.reduce((a, x) => a + x.monto / x.m2, 0) / R.obras_por_m2.length, m2 = E.proyecto.pma.reduce((a, r) => a + G.num(r[1]), 0); assert.equal(P.inv[0].mercado, Math.round(um * m2));
  const O = obs(P), otro = O.filter((o) => /otro proyecto/.test(o.t)); assert.deepEqual(otro.map((o) => o.cap).join(), '8'); assert.ok(!/obras civiles|consultorías/.test(otro[0].t)); assert.match(otro[0].t, /equipos/);
  assert.deepEqual(O.filter((o) => /^Perfila estimó/.test(o.t)).map((o) => o.cap).join(), '8,10,12'); const t = await word(P); assert.match(t, /REFERENCIAL PARAMÉTRICO - VALIDAR\] ?Bienes y servicios|Bienes y servicios de consumo ?\[REFERENCIAL/); assert.match(t, /Quilpué/); limpio(t, 'SAR');
});
await ok('los agentes reemplazan solos los montos de otro proyecto y los que faltan, sin tocar los del formulador', async () => {
  const R0 = G.ejemplo(), P = sar(48000); Object.assign(P, { costosReferencia: true, estAuto: undefined }); P.op = { ...R0.op, pers: 1.2e9 }; P.fin = { ...R0.fin }; P.inv = R0.inv.map((r) => ({ ...r, mercado: r.mercado + 5 }));
  assert.equal(ctx.PerfilaAg.criticas(P, G).filter((x) => /otro proyecto/.test(x.t)).length, 2);
  const Q = JSON.parse(JSON.stringify(P)), r = ctx.PerfilaAg.corregirTodo(Q, G); assert.ok(!r.quedan.some((x) => /otro proyecto/.test(x.t))); assert.ok(r.log.some((x) => x.campo === 'op.bys' && x.antes === R0.op.bys));
  const rep = await ctx.PerfilaAg.orquestar(null, P, G, {}), it = rep.pasos.find((x) => x.agente === 'Motor de cálculo').items.join('\n'); assert.match(it, /Estimó bienes y servicios de consumo: \$340\.987\.824 al año \(antes tenía el valor de otro proyecto\)/);
  assert.equal(P.op.pers, 1.2e9); assert.equal(P.fin.minsalPers, REF.convenio_anual.recursos_humanos); assert.equal(P.fin.minsalMant, 0); assert.ok(!obs(P).some((o) => /otro proyecto/.test(o.t)));
  P.op.bys = 2e8; P.op.pers = 5e8; G.estimar(P); assert.equal(P.op.bys, 2e8); assert.equal(P.fin.minsalBys, 2e8); assert.equal(P.fin.minsalPers, 5e8); P.fin.minsalPers = 1e8; assert.deepEqual([...G.estimar(P)], []); assert.equal(P.fin.minsalPers, 1e8);
  P.op.bys = 0; assert.equal(G.estimar(P).length, 2); assert.equal(P.op.bys, 340987824);
});
await ok('el fundamento calculado sigue a los costos; el que escribió el formulador no cambia', () => {
  const P = sar(48000), A = ctx.PerfilaAg; P.textos.altJust = A.altJustSar(P); P.edit = { 'textos.altJust': 1 }; const t0 = P.textos.altJust; P.op.bys = 2e8; A.corregirTodo(P, G);
  assert.notEqual(P.textos.altJust, t0); assert.equal(P.textos.altJust, A.altJustSar(P)); P.textos.altJust = 'Oración propia. ' + t0; A.corregirTodo(P, G); assert.equal(P.textos.altJust, 'Oración propia. ' + A.altJustSar(P)); P.textos.altJust = 'Texto propio con $1.000.'; P.op.bys = 3e8; A.corregirTodo(P, G); assert.equal(P.textos.altJust, 'Texto propio con $1.000.');
});
await ok('avisa si falta la visación del Ministerio de Salud y no hace preguntas de otras tipologías', () => {
  const P = sar(35000), v = () => obs(P).some((o) => /visación del Ministerio de Salud/.test(o.t)); assert.ok(v()); P.ris[0][1] = 'Adjunto'; assert.ok(!v());
  assert.equal(ctx.PerfilaAdm.lista(P).length, 0); assert.ok(!obs(P).some((o) => /exento de la evaluación/.test(o.t)));
});
fin('SAR');
