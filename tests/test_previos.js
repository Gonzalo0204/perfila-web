// tests/test_previos.js — datos decisivos antes de redactar y coherencia de los textos en todas las vías (node tests/test_previos.js).
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import * as T from '../core/textos.js';
import { promptOperacion, OPCIONES_OPERACION } from '../core/prompts_campos.js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
let n = 0;
const ok = (nombre, fn) => { fn(); n++; console.log('  ✓', nombre); };
const ctx = { console, TextEncoder, TextDecoder, setTimeout, clearTimeout, Buffer, Blob, URL, structuredClone, queueMicrotask };
ctx.window = ctx; ctx.self = ctx; ctx.PerfilaTxt = T;
vm.createContext(ctx);
for (const f of ['docx.js', 'crecim.js', 'limpieza.js', 'respaldo.js', 'coheren.js', 'fund.js', 'saludbd.js', 'salud.js', 'aps.js', 'gen.js', 'prof.js', 'oferta.js', 'demdep.js', 'demfte.js', 'calidad.js', 'gen2.js', 'gen3.js', 'territorio.js', 'guias.js', 'agentes.js'])
  vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
ctx.PerfilaG2.setCat(JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8')));
const CH = ctx.PerfilaCoh, G2 = ctx.PerfilaG2, V = ctx.PerfilaV, TR = ctx.PerfilaTerr, L = ctx.PerfilaLimpio;
const fila = (nombre, d, p) => [nombre, 'Cancha', 'Regular', d, 'OpenStreetMap; UV X1', p || [-33.6 + d / 1e5, -70.6]];
function sni(nombre) {
  const P = ctx.PreinvGen.nuevo();
  P.meta = Object.assign(P.meta || {}, { nombre, comuna: 'Comuna Prueba', institucion: 'Municipalidad de Prueba', idi: '0000' });
  P.claves = { tipo: 'deporte', comuna: 'Comuna Prueba', direccion: 'Calle Los Alerces 120', ubic: [-33.6, -70.6] };
  P.tipologia = 'deporte'; P.g = G2.nuevoG('deporte'); Object.assign(P.g, { pobObj: 5000, pobRef: 5000, invEstimada: 100000000, opEstimada: 1000000 });
  P.ev = { cat: [fila('Cancha en Los Tilos', 90), fila('Cancha en Los Alerces', 170)], enc: [], conteo: [] };
  G2.generar(P); return P;
}
const obs = (P) => G2.observaciones(P, G2.calc(P));

ok('mejoramiento sin responder: lo decisivo queda marcado y el auditor no lo da por listo', () => {
  const P = sni('Mejoramiento multicancha Los Alerces, Comuna Prueba'), D = obs(P).filter((o) => o.decide);
  for (const rx of [/¿Qué problema resuelve/, /no tiene una fuente oficial/, /repartió Avra/, /alternativa 2 los estimó Avra/, /misma calle que tu proyecto/]) assert.ok(D.some((o) => rx.test(o.t)), 'falta ' + rx);
  assert.ok(D.every((o) => o.nivel !== 'error'), 'no deben bloquear el avance entre pasos');
  const A = ctx.PerfilaAg.auditar(P, G2); assert.ok(A.errores >= D.length);
});
ok('obra nueva: no se pregunta por calidad ni por un recinto propio', () => {
  const D = obs(sni('Construcción multicancha Los Alerces, Comuna Prueba')).filter((o) => o.decide);
  assert.ok(!D.some((o) => /El nombre dice|misma calle/.test(o.t)));
});
ok('FRIL y Circular 33: la misma pregunta de calidad es decisiva', () => {
  for (const [via, tip] of [['fril', 'fril-cancha'], ['c33', null]]) {
    const t = tip || (V.TIPOS || []).filter((x) => x.via === 'c33' && x.kind === 'cons').map((x) => x.id)[0]; if (!t) continue;
    const P = ctx.PreinvGen.nuevo(); P.meta = { nombre: 'Mejoramiento cancha, Comuna Prueba', comuna: 'Comuna Prueba', institucion: 'M' }; P.claves = {}; P.v = Object.assign(V.nuevoV(t), { accion: 'Mejoramiento' });
    assert.ok(V.observaciones(P, V.calc(P)).some((o) => o.decide && /¿Qué problema resuelve/.test(o.t)), via);
  }
});
ok('recinto del propio proyecto: se pregunta una vez y se respeta la respuesta', () => {
  const P = sni('Mejoramiento multicancha Los Alerces, Comuna Prueba'); assert.equal(CH.propio(P).fila, 1);
  P.claves.catOtra = ['Cancha en Los Alerces']; assert.equal(CH.propio(P), null);
  delete P.claves.catOtra; P.claves.catProy = { id: 'x', n: 'Cancha en Los Alerces', p: [-33.6, -70.6] }; assert.equal(CH.propio(P), null);
});
ok('código BIP de ceros: se avisa y no se imprime', () => {
  assert.equal(CH.bip('0000'), ''); assert.equal(CH.bip('40017785'), '40017785');
  assert.ok(obs(sni('Mejoramiento x, Comuna Prueba')).some((o) => /"0000" no es un código real/.test(o.t)));
});
ok('conteo de recintos: "todos dentro" cuando no hay ninguno fuera', () => {
  const R = [fila('A', 100), fila('B', 200)], K = { uvInfo: [{ c: 'X1' }] };
  assert.match(TR.catFrase(TR.catConteo(R, K)), /2 recintos en el entorno.*, todos dentro de la unidad vecinal X1/);
  assert.match(TR.catFrase(TR.catConteo(R.concat([['C', 'Cancha', '', 300, 'UV Z9']]), K)), /de los cuales 2 se ubican dentro .* y 1 fuera de ella/);
  assert.equal(CH.pulirDoc('Hay 6 recintos en el entorno, de los cuales 6 se ubican dentro de la UV.', {}), 'Hay 6 recintos en el entorno, todos dentro de la UV.');
});
ok('unidad operadora: no se copian tres unidades posibles', () => {
  const t = 'Estará a cargo de la Municipalidad, a través de la Dirección de Aseo y Ornato, DIDECO u oficina de Deportes, en su calidad de responsable.';
  assert.equal(CH.pulirDoc(t, {}), 'Estará a cargo de la Municipalidad, a través de su unidad competente, en su calidad de responsable.');
  assert.match(CH.pulirDoc(t, { g: { op: { unidad: 'Departamento de Deportes' } } }), /a través del Departamento de Deportes, en su calidad/);
  assert.equal(OPCIONES_OPERACION.quien[0][1], 'Municipalidad');
  assert.match(promptOperacion('gestion', { quien: 'municipalidad', unidad: 'Dirección de Deportes' }), /"unidad_a_cargo":"Dirección de Deportes"/);
});
ok('comparaciones: margen de la estimación y permisos de edificación en baja', () => {
  assert.equal(CH.enMargen([2024, 5, 3.1, 7], 4.4), true); assert.equal(CH.enMargen([2024, 9, 8, 10], 4.4), false);
  const baja = [[2019, 900], [2020, 800], [2021, 850], [2022, 60], [2023, 90], [2024, 50]], sube = [[2019, 100], [2020, 500], [2021, 900], [2022, 950]];
  assert.match(CH.permisos(baja, 10000, { t: 'aumentará la demanda' }), /la autorización de viviendas bajó/);
  assert.match(CH.permisos(sube, 10000, { t: 'aumentará la demanda' }), /crecimiento habitacional relevante que aumentará la demanda/);
});
ok('iluminación: sin partidas solo se afirma si el formulador la nombra', () => {
  const P = { meta: { nombre: 'Mejoramiento multicancha' }, g: { tip: 'deporte', alts: [{ nombre: 'A', desc: 'Nueva carpeta' }] } };
  assert.equal(CH.conLuz(P), false); P.g.alts[0].desc = 'Nueva carpeta y luminarias LED'; assert.equal(CH.conLuz(P), true);
});
ok('remisión "Descripción de la demanda" se resuelve al índice', () => {
  assert.equal(L.refsIndice('Se detalla en la sección "Descripción de la demanda".', ['7.1. Oferta actual', '7.2. Demanda']), 'Se detalla en la sección "7.2. Demanda".');
});
// ---- Coherencia entre capítulos ----
const calidad = (P, filas) => { P.cal = { modo: 'cal', filas }; return P; };
const DET = [['Estado de conservación', 'malo', 'Buen estado', 'Informe'], ['Iluminación', 'no tiene', 'Uso vespertino seguro', 'Medición']];
ok('proyecto de calidad: ningún texto lo apoya en una falta de oferta', () => {
  const P = calidad(sni('Mejoramiento multicancha Los Alerces, Comuna Prueba'), DET);
  assert.equal(CH.pulirDoc('La pertinencia se apoya en la brecha de oferta y el déficit de servicio deportivo de proximidad, cuyo detalle se presenta en las secciones "Descripción de la oferta" y "Descripción de la demanda".', P),
    'La pertinencia se apoya en el déficit de calidad de la infraestructura existente, cuyo detalle se presenta en la sección "Déficit de calidad".');
  const no = 'La iniciativa no responde a un déficit de capacidad, porque los recintos existentes cubren la demanda.';
  assert.equal(CH.pulirDoc(no, P), no);
  P.cal.modo = 'cap'; const t = 'La pertinencia se apoya en la brecha de oferta del sector, que crece con la población.'; assert.equal(CH.pulirDoc(t, P), t);
});
ok('un aspecto declarado malo sin partida en el presupuesto se avisa en todas las vías', () => {
  const C = ctx.PerfilaCal, items = ['Demolición', 'Carpeta de hormigón', 'Pintura', 'Arcos', 'Malla galvanizada'].map((x, i) => [i, x, 'm2', 10, 1000]);
  const P = calidad(sni('Mejoramiento multicancha Los Alerces, Comuna Prueba'), DET); P.pptoDet = { items };
  const o = obs(P).find((x) => x.fix === 'cal'); assert.ok(o && o.decide && o.asp === 'Iluminación');
  P.pptoDet.items = items.concat([[9, 'Proyector LED 200 W', 'un', 4, 1000]]); assert.ok(!obs(P).some((x) => x.fix === 'cal'));
  P.pptoDet = { items: items.slice(0, 2) }; assert.ok(!obs(P).some((x) => x.fix === 'cal'), 'sin presupuesto detallado no se afirma nada');
  const F = ctx.PreinvGen.nuevo(); F.meta = { nombre: 'Mejoramiento cancha, Comuna Prueba', comuna: 'Comuna Prueba', institucion: 'M' }; F.claves = {}; F.v = Object.assign(V.nuevoV('fril-cancha'), { accion: 'Mejoramiento' }); calidad(F, DET); F.pptoDet = { items };
  assert.ok(V.observaciones(F, V.calc(F)).some((x) => x.fix === 'cal'), 'fril'); assert.deepEqual([...C.sinObra(F)], ['Iluminación']);
});
ok('al quitar un aspecto, los demás textos dejan de declararlo', () => {
  const f = ctx.PerfilaCal.sinAspecto;
  assert.equal(f('En primer lugar, el estado de conservación es malo. En segundo lugar, la iluminación no existe. El uso es gratuito.', 'Iluminación', ['Estado de conservación']), 'El estado de conservación es malo. El uso es gratuito.');
  assert.equal(f('El recinto tiene iluminación natural.', 'Iluminación', []), 'El recinto tiene iluminación natural.');
});
ok('cifras correctas con el año base anterior: se corrige el año y no la cifra', () => {
  const pr = [[2027, 13540, -8540], [2028, 13640, -8440], [2029, 13741, -8339], [2037, 14576, -7504]];
  assert.equal(CH.aniosCifras('La demanda del año base (2026) es de 13.540 usuarios-hora anuales y la de 2027, de 13.640.', pr), 'La demanda del año base (2027) es de 13.540 usuarios-hora anuales y la de 2028, de 13.640.');
  assert.equal(CH.aniosCifras('El balance es de -8.540 usuarios-hora anuales en 2026, -8.440 en 2027 y -7.504 en 2036.', pr), 'El balance es de -8.540 usuarios-hora anuales en 2027, -8.440 en 2028 y -7.504 en 2037.');
  for (const t of ['La demanda es de 13.540 usuarios-hora anuales en 2027 y de 13.640 en 2028.', 'La demanda alcanza 13.540 usuarios-hora anuales, según la Encuesta Nacional de 2024.', 'La población llegó a 13.540 usuarios-hora de demanda (INE, 2026) en el sector.'])
    assert.equal(CH.aniosCifras(t, pr), t);
});
ok('punto lejos del recinto propio: se mueve y se actualizan las distancias de la tabla y de los textos', () => {
  const P = sni('Mejoramiento multicancha Los Alerces, Comuna Prueba'), m = (p) => Math.round(CH.metros([-33.6, -70.6], p));
  P.ev.cat.forEach((r) => { r[3] = m(r[5]); }); const d0 = P.ev.cat.map((r) => r[3]); P.claves.catProy = { id: 'x', n: 'Cancha en Los Alerces', p: [-33.598, -70.6] };
  const o = obs(P).find((x) => x.fix === 'mover'); assert.ok(o && o.decide);
  let t = `Hay canchas a ${d0[0]} m y a ${d0[1]} m. La superficie es de ${d0[0]} m².`; CH.moverPunto(P, [[t, (v) => { t = v; }]]);
  assert.equal(t, `Hay canchas a ${P.ev.cat[0][3]} m y a ${P.ev.cat[1][3]} m. La superficie es de ${d0[0]} m².`);
  assert.notEqual(P.ev.cat[0][3], d0[0]); assert.equal(CH.proyLejos(P), null);
});
ok('"no hay recintos fuera de ella" no niega el catastro', () => {
  const t = 'El catastro registra 5 recintos, todos dentro de la unidad vecinal, por lo que no hay recintos fuera de ella.';
  assert.equal(L.sinNegacionCatastro(t, 5).texto, t); assert.equal(T.contradiceCatastro(t, 5), false); assert.equal(T.contradiceCatastro('No hay recintos en el entorno.', 5), true);
});
ok('el analista recibe el terreno, el recinto propio y el desglose de costos que citan los textos', () => {
  const P = sni('Mejoramiento multicancha Los Alerces, Comuna Prueba'); Object.assign(P.claves, { terreno: 'propio', rol: '100-20', catProy: { id: 'x', n: 'Cancha en Los Alerces', p: [-33.6, -70.6] } });
  const R = ctx.PerfilaAg.resumen(P, G2.calc(P)); assert.equal(R.terreno.rol, '100-20'); assert.equal(R.recinto_que_interviene.nombre, 'Cancha en Los Alerces');
  assert.ok(R.alternativas.lista[0].desglose_operacion && R.alternativas.lista[0].vida_util_obras);
  P.diag.influencia = 'El área es la unidad vecinal X1.'; assert.ok(ctx.PerfilaAg.campos(P).some(([k]) => k === 'diag.influencia'));
});
console.log(`test_previos: ${n} OK`);
