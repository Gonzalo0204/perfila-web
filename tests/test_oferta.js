// tests/test_oferta.js — oferta efectiva desde el catastro (node tests/test_oferta.js).
// La oferta suma capacidades ingresadas, estimadas o verificadas según el modo, y en modo conservador sin fichas vuelve a 0.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import * as T from '../core/textos.js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
let n = 0;
const ok = (nombre, fn) => { fn(); n++; console.log('  ✓', nombre); };

const ctx = { console, Math, Date, JSON, Object, Array, String, Number, RegExp, Set, Map, Uint8Array, ArrayBuffer, DataView, TextEncoder, TextDecoder, setTimeout, clearTimeout, Promise, Error, TypeError, Symbol, Buffer, Blob, URL, structuredClone, queueMicrotask, Intl, isFinite, isNaN, parseFloat, parseInt };
ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx; ctx.PerfilaTxt = T;
vm.createContext(ctx);
for (const f of ['docx.js', 'crecim.js', 'limpieza.js', 'respaldo.js', 'coheren.js', 'fund.js', 'saludbd.js', 'salud.js', 'aps.js', 'gen.js', 'prof.js', 'oferta.js', 'demdep.js', 'demfte.js', 'calidad.js', 'gen2.js', 'gen3.js', 'territorio.js', 'mapa.js'])
  vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
ctx.PerfilaG2.setCat(JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8')));
const O = ctx.PerfilaOferta, G2 = ctx.PerfilaG2, G3 = ctx.PerfilaV;

// Dos recintos en la UV directa (A04) y uno fuera (A05).
const fila = (nom, tipo, estado, uv, d, cap) => [nom, tipo, estado, d, 'OpenStreetMap; UV ' + uv, [-33.6 - d / 1e5, -70.6], cap];
function deporte() {
  const P = ctx.PreinvGen.nuevo();
  P.claves = ctx.PreinvGen.clavesVacias(); P.claves.uv = ['A04']; P.claves.tipo = 'deporte'; P.tipologia = 'deporte';
  P.g = G2.nuevoG('deporte'); Object.assign(P.g, { pobObj: 20000, coef: 2, base: 2026, crec: 1 });
  P.ev = { cat: [fila('Multicancha Los Aromos', 'Multicancha', 'Bueno', 'A04', 120), fila('Plaza activa Sur', 'Plaza activa', 'Regular', 'A04', 340), fila('Cancha El Roble', 'Cancha de fútbol', 'Bueno', 'A05', 900)], enc: [], conteo: [] };
  return P;
}
const estimar = (P) => P.ev.cat.forEach((r) => { const e = O.estimar(r, 'hora'); r[6] = { v: e.v, o: 'est', p: e.p }; });

console.log('\n=== Oferta desde el catastro ===');
ok('sin capacidades la oferta es 0 y el déficit es toda la demanda', () => {
  const C = G2.calc(deporte());
  assert.equal(C.of, 0); assert.equal(C.def1, C.dem1);
});
ok('la estimación aplica el factor del estado: 100%, 60%, 25% y 0%', () => {
  const v = (e) => O.estimar(['x', 'Multicancha', e, 0, ''], 'hora').v, b = v('Bueno');
  assert.ok(b > 0);
  assert.deepEqual([v('Regular'), v('Malo'), v('Muy malo'), v('No existe')], [b * 0.6, b * 0.25, 0, 0]);
  assert.equal(v(''), b * 0.6, 'sin estado verificado se usa 60%');
  assert.equal(O.estimar(['Bodega', 'Bodega', 'Bueno', 0, ''], 'hora'), null);
});
ok('modo referencial: suma solo los recintos de la UV directa y recalcula el déficit', () => {
  const P = deporte(); estimar(P); P.ev.ofModo = 'ref';
  const esp = O.estimar(P.ev.cat[0], 'hora').v + O.estimar(P.ev.cat[1], 'hora').v, C = G2.calc(P);
  assert.equal(C.of, esp); assert.equal(C.def1, C.dem1 - esp);
  assert.deepEqual([C.oferta.directos, C.oferta.aportan, C.oferta.nEst, C.oferta.nVer], [2, 2, 2, 0]);
});
ok('modo referencial: una capacidad ingresada a mano se suma tal cual y no cambia con el estado', () => {
  const P = deporte(); estimar(P); P.ev.ofModo = 'ref'; P.ev.cat[0][6] = { v: 1234, o: 'est', m: 1 }; P.ev.cat[0][2] = 'Malo';
  assert.equal(G2.calc(P).of, 1234 + O.estimar(P.ev.cat[1], 'hora').v);
  P.ev.cat[0][2] = 'No existe'; assert.equal(G2.calc(P).of, O.estimar(P.ev.cat[1], 'hora').v);
});
ok('una capacidad estimada sigue al estado del recinto', () => {
  const P = deporte(); estimar(P); P.ev.ofModo = 'ref'; const a = G2.calc(P).of, b = O.estimar(P.ev.cat[0], 'hora').v;
  P.ev.cat[0][2] = 'Malo'; assert.equal(G2.calc(P).of, a - b * 0.75);
});
ok('modo conservador: vuelve a 0 sin fichas verificadas', () => {
  const P = deporte(); estimar(P); P.ev.ofModo = 'ref'; assert.ok(G2.calc(P).of > 0);
  P.ev.ofModo = 'cons'; const C = G2.calc(P);
  assert.equal(C.of, 0); assert.equal(C.def1, C.dem1); assert.equal(O.frase(C.oferta), '');
});
ok('modo conservador: suma solo lo verificado', () => {
  const P = deporte(); estimar(P); P.ev.ofModo = 'cons'; P.ev.cat[1][6] = { v: 5000, o: 'ver', m: 1 };
  const C = G2.calc(P); assert.equal(C.of, 5000); assert.match(O.frase(C.oferta), /5\.000 .*verificada en terreno de 1 recinto/);
});
ok('un recinto repetido no se suma dos veces', () => {
  const P = deporte(); P.ev.cat.push(P.ev.cat[0].slice()); estimar(P); P.ev.ofModo = 'ref';
  assert.equal(G2.calc(P).of, O.estimar(P.ev.cat[0], 'hora').v + O.estimar(P.ev.cat[1], 'hora').v);
});
ok('un proyecto anterior con el total escrito a mano conserva su cifra', () => {
  const P = deporte(); P.g.ofertaActual = 7000; estimar(P); assert.equal(G2.calc(P).of, 7000);
  P.ev.ofModo = 'cons'; assert.equal(G2.calc(P).of, 0);
});
ok('vías: usa la unidad de la obra (m²) y respeta los modos; 8% y activos no aplican', () => {
  const P = { v: { via: 'fril', tip: 'fril-cancha', cant: 5000 }, claves: { uv: ['A04'] }, ev: { ofModo: 'ref', cat: [fila('Multicancha A', 'Multicancha', 'Regular', 'A04', 100)] } };
  const e = O.estimar(P.ev.cat[0], 'm2'); P.ev.cat[0][6] = { v: e.v, o: 'est', p: e.p };
  assert.equal(O.calc(P).u, G3.tipo('fril-cancha').unidad); assert.equal(O.calc(P).v, e.v);
  P.ev.ofModo = 'cons'; assert.equal(O.calc(P).v, 0);
  for (const [via, tip] of [['f8', 'f8-deporte'], ['c33', 'c33-veh']]) assert.equal(O.calc({ ...P, v: { via, tip } }).aplica, false);
});
ok('los textos pasan de "oferta 0" a la cifra vigente, y vuelven', () => {
  const P = deporte(); estimar(P); P.ev.ofModo = 'ref'; const C = G2.calc(P), f = O.frase(C.oferta);
  const t = 'En el entorno del proyecto se identifican 3 recintos catastrados: A, B y C. Estos recintos no cuentan con capacidad efectiva cuantificada en usuarios-hora anuales, por lo que, para efectos del balance, la oferta efectiva cuantificada se considera 0 hasta su verificación.';
  const r = O.alinear(t, C.oferta);
  assert.ok(r.startsWith('En el entorno del proyecto se identifican 3 recintos catastrados: A, B y C.') && r.includes(f) && !/considera 0|no cuentan/.test(r), r);
  assert.equal(O.alinear(r, C.oferta), r, 'aplicarlo dos veces no cambia nada');
  P.ev.ofModo = 'cons'; const z = O.alinear(r, G2.calc(P).oferta);
  assert.ok(/se considera 0/.test(z) && !z.includes(f), z);
  assert.match(T.reglaOfertaCatastro([{ nombre: 'A' }], 'usuarios-hora', null, O.info(C.oferta)), /ESTIMACIÓN referencial/);
  assert.match(T.reglaOfertaCatastro([{ nombre: 'A' }], 'usuarios-hora'), /se considera 0 hasta su verificación/);
});
ok('las cifras de déficit y oferta escritas se actualizan sin tocar la demanda', () => {
  const r = O.reCifras('La demanda es de 7.202 usuarios-hora. Frente a una oferta actual de 0 usuarios-hora, el déficit del año base (2026) es de 7.202 usuarios-hora.', { oferta: 0, deficit: [7202] }, { oferta: 1000, deficit: [6202] });
  assert.equal(r, 'La demanda es de 7.202 usuarios-hora. Frente a una oferta actual de 1.000 usuarios-hora, el déficit del año base (2026) es de 6.202 usuarios-hora.');
});
ok('mapa: el zoom deja quieto el punto del cursor y respeta los límites', () => {
  const M = ctx.PerfilaMapa, o = { limites: [0, 0, 1000, 500], min: 50, max: 1200 }, p = [300, 200], v = [0, 0, 1000, 500], w = M.acerca(v, p, 0.5, o);
  assert.equal(w[2], 500); assert.equal((p[0] - w[0]) / w[2], 0.3); assert.equal((p[1] - w[1]) / w[3], 0.4);
  assert.equal(M.acerca(v, p, 0.0001, o)[2], 50); assert.equal(M.acerca(v, p, 99, o)[2], 1200);
  const a = M.acota([9000, 9000, 100, 50], o); assert.deepEqual([a[0] + 50, a[1] + 25], [1000, 500]);
});
console.log(`\n${n} pruebas OK`);
