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
for (const f of ['docx.js', 'limpieza.js', 'coheren.js', 'fund.js', 'salud.js', 'aps.js', 'gen.js', 'prof.js', 'oferta.js', 'demdep.js', 'demfte.js', 'calidad.js', 'gen2.js', 'gen3.js', 'territorio.js', 'guias.js', 'agentes.js'])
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
  for (const rx of [/¿Qué problema resuelve/, /no tiene una fuente oficial/, /repartió Perfila/, /alternativa 2 los estimó Perfila/, /misma calle que tu proyecto/]) assert.ok(D.some((o) => rx.test(o.t)), 'falta ' + rx);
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
console.log(`test_previos: ${n} OK`);
