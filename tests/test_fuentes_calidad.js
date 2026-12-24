// tests/test_fuentes_calidad.js — demanda con fuente y justificación por calidad en todas las tipologías (node tests/test_fuentes_calidad.js).
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import * as T from '../core/textos.js';
import { calcularDemanda } from '../core/calc_engine.js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
let n = 0;
const ok = (nombre, fn) => { fn(); n++; console.log('  ✓', nombre); };
const ctx = { console, TextEncoder, TextDecoder, setTimeout, clearTimeout, Buffer, Blob, URL, structuredClone, queueMicrotask };
ctx.window = ctx; ctx.self = ctx; ctx.PerfilaTxt = T;
vm.createContext(ctx);
for (const f of ['docx.js', 'crecim.js', 'limpieza.js', 'respaldo.js', 'coheren.js', 'fund.js', 'salud.js', 'aps.js', 'gen.js', 'prof.js', 'oferta.js', 'demdep.js', 'demfte.js', 'calidad.js', 'gen2.js', 'gen3.js', 'territorio.js', 'mapa.js'])
  vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const CAT = JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8'));
const DC = JSON.parse(fs.readFileSync(path.join(APP, 'datos_comunales.json'), 'utf8'));
ctx.PerfilaG2.setCat(CAT); ctx.PERFILA_DC = DC;
const FT = ctx.PerfilaFte, QC = ctx.PerfilaCal, G2 = ctx.PerfilaG2, V = ctx.PerfilaV;
const PA = DC.com['13201'], pob = PA.pir.reduce((a, x) => a + x, 0);
function proy(tip, nombre = 'Construcción obra, Puente Alto') {
  const P = ctx.PreinvGen.nuevo();
  P.claves = ctx.PreinvGen.clavesVacias(); P.claves.tipo = tip; P.tipologia = tip; P.claves.comuna = P.meta.comuna = 'Puente Alto'; P.meta.nombre = nombre;
  P.g = G2.nuevoG(tip); Object.assign(P.g, { pobObj: 10000, base: 2026, crec: 0.7 });
  return P;
}
const nuevo = (tip, nombre) => { const P = proy(tip, nombre); FT.activar(P, FT.porDefecto(P)); return P; };
const avisos = (P) => G2.observaciones(P, G2.calc(P)).map((o) => o.t);
// Texto plano de lo que un capítulo agrega al Word, con las piezas del generador simuladas.
const plano = (fn) => { const E = { H2: (t) => '## ' + t, P_: (t) => String(t), T: (h, r) => JSON.stringify([h, ...r]), CAP: (t) => 'Tabla: ' + t, PEND: (t) => '[PEND ' + t + ']', X3: null }; return fn(E).join('\n'); };

console.log('\n=== Demanda con fuente ===');
ok('las 74 tipologías tienen pregunta, cálculo propio o unidad de cobertura', () => {
  const L = Object.keys(CAT.tipologias).filter((t) => !['sar', 'deporte', 'cesfam', 'cecosf', 'posta'].includes(t));
  const sin = L.filter((t) => !FT.COBERTURA.includes(t) && !FT.DATO[t]); assert.deepEqual(sin, []);
  FT.COBERTURA.forEach((t) => assert.equal(CAT.tipologias[t].coef, 1, t));
});
ok('un proyecto antiguo conserva su cifra y recibe el aviso, también con coeficiente 1 o 0,33', () => {
  for (const t of ['cultura', 'vial-intermedia', 'casetas']) { const P = proy(t); assert.equal(Math.round(G2.calc(P).proy[0][2]), Math.round(10000 * CAT.tipologias[t].coef));
    assert.ok(avisos(P).some((x) => /sin fuente oficial/.test(x)), t); }
});
ok('proyecto nuevo sin dato: no hay demanda inventada ni superávit, y se pregunta en palabras simples', () => {
  const P = nuevo('vial-intermedia'), C = G2.calc(P); assert.equal(C.sinDem, true); assert.equal(C.dem1, 0); assert.equal(G2.cifrasDemanda(P, C), null);
  assert.ok(avisos(P).some((x) => /^Falta la demanda\. ¿Cuántos vehículos pasan al día\?/.test(x))); assert.ok(!avisos(P).some((x) => /^Con los datos de hoy/.test(x)));
  G2.generar(P, true); assert.equal(P.g.demandaDesc, '');
});
ok('con el dato, la demanda es exactamente la que escribió el usuario y cita su fuente', () => {
  const P = nuevo('cultura'); Object.assign(P.g.dfu, { v: 8450, fte: 'Registro municipal de talleres, 2026.' }); const C = G2.calc(P);
  assert.equal(Math.round(C.proy[0][2]), 8450); assert.equal(Math.round(C.proy[1][2]), Math.round(8450 * 1.007));
  G2.generar(P, true); assert.match(P.g.demandaDesc, /8\.450 usuarios anuales, según la siguiente fuente: Registro municipal de talleres, 2026\. /); assert.doesNotMatch(P.g.demandaDesc, /coeficiente/);
  assert.ok(!avisos(P).some((x) => /sin fuente|no dice de dónde/.test(x)));
});
ok('sin fuente escrita se avisa', () => { const P = nuevo('cultura'); P.g.dfu.v = 100; assert.ok(avisos(P).some((x) => /no dice de dónde sale/.test(x))); });
ok('metros de calzada y luminarias no crecen con la población', () => {
  const P = nuevo('vial-local'); P.g.dfu.v = 1200; const C = G2.calc(P); assert.ok(C.proy.every((r) => Math.round(r[2]) === 1200)); assert.match(FT.frase(P), /constante/);
  P.g.dfu.crec = 2; assert.equal(Math.round(G2.calc(P).proy[1][2]), 1224);
});
ok('viviendas: población objetivo dividida por las personas por hogar del Censo 2024', () => {
  const P = nuevo('casetas'); assert.equal(P.g.dfu.modo, 'com'); assert.equal(Math.round(G2.calc(P).proy[0][2]), Math.round(10000 * PA.hog / pob)); assert.match(FT.frase(P), /personas por hogar.*Censo 2024/);
});
ok('cementerio usa defunciones (menos que nacimientos) y escolares la pirámide de 6 a 17 años', () => {
  assert.equal(FT.tasa(PA, 'def').def, PA.vit['2023'][1]); assert.ok(PA.vit['2023'][1] < PA.vit['2023'][0]);
  const t = FT.tasa(PA, 'esc').t; assert.ok(t > .12 && t < .22, String(t)); const P = nuevo('edu-basica'); assert.equal(Math.round(G2.calc(P).proy[0][2]), Math.round(10000 * t));
});
ok('residuos: 1,1 kg al día por 365 días, y otro valor ya no se atribuye a la metodología', () => {
  const P = nuevo('residuos'); assert.equal(Math.round(G2.calc(P).proy[0][2]), 4015); assert.match(FT.frase(P), /2022/); P.g.dfu.kg = 0.9; assert.doesNotMatch(FT.frase(P), /2022/);
});
ok('si cambia la comuna no queda la tasa de la anterior', () => {
  const P = nuevo('casetas'), a = G2.calc(P).proy[0][2]; P.claves.comuna = P.meta.comuna = 'Temuco'; assert.notEqual(G2.calc(P).proy[0][2], a);
  P.claves.comuna = P.meta.comuna = 'No existe'; assert.equal(FT.falta(P), true);
});
ok('en tipologías de cobertura la demanda es la población y no se avisa', () => { const P = proy('espacio-publico'); FT.activar(P, 'dato'); assert.equal(P.g.dfu, undefined); assert.equal(Math.round(G2.calc(P).proy[0][2]), 10000); assert.ok(!avisos(P).some((x) => /sin fuente oficial/.test(x))); });
ok('plaza existente: su oferta en habitantes es la superficie dividida por 10 m²', () => {
  const O = ctx.PerfilaOferta, r = ['Plaza Uno', 'Plaza', 'Bueno', 100, '']; assert.equal(O.estimar(r, 'hab', [2500]).v, 250); assert.equal(O.estimar(['Cancha', 'Multicancha', 'Bueno'], 'hab'), null);
});
ok('el motor del informe usa la misma demanda', () => {
  assert.equal(calcularDemanda({ poblacion_objetivo: 100, coeficiente: null }), null);
  const D = calcularDemanda({ poblacion_objetivo: 10000, coeficiente: .12, crecimiento_pct: .7, crecimiento_demanda_pct: 0, horizonte: 10 }); assert.equal(D.demanda_ultimo_anio, 1200);
  assert.equal(calcularDemanda({ poblacion_objetivo: 1000, coeficiente: 2, crecimiento_pct: 1 }).demanda_anio_1, 2020);
});

console.log('\n=== Justificación por calidad ===');
const F1 = ['Iluminación', '4 de 8 focos sin funcionar', 'Uso seguro en horario vespertino', 'Informe eléctrico'];
ok('el nombre sugiere el tipo de problema', () => { assert.equal(QC.sugiere(proy('deporte', 'Mejoramiento multicancha, Puente Alto')), 'cal'); assert.equal(QC.sugiere(proy('deporte', 'Reposición sede')), 'cal'); assert.equal(QC.sugiere(proy('deporte', 'Ampliación sede')), 'cap');
  assert.ok(avisos(proy('deporte', 'Mejoramiento multicancha')).some((x) => /^El nombre dice "Mejoramiento"/.test(x))); });
ok('sin elegir, el proyecto antiguo sigue igual', () => { const P = proy('deporte'); P.g.ofertaActual = 50000; assert.ok(avisos(P).some((x) => /^Con los datos de hoy/.test(x))); assert.equal(QC.frase(P), ''); });
ok('por calidad: sin aviso de falta de brecha, pide el detalle y no acepta oferta 0', () => {
  const P = proy('deporte', 'Mejoramiento multicancha'); P.g.ofertaActual = 50000; P.cal = { modo: 'cal', filas: [] };
  assert.ok(!avisos(P).some((x) => /^Con los datos de hoy/.test(x))); assert.ok(avisos(P).some((x) => /^Falta decir qué está malo/.test(x)));
  P.cal.filas = [F1]; assert.ok(!avisos(P).some((x) => /^Falta decir|respaldo/.test(x))); P.g.ofertaActual = 0; assert.ok(avisos(P).some((x) => /oferta no puede ser 0/.test(x)));
});
ok('objetivos y problema no prometen reducir un déficit de cantidad', () => {
  const P = proy('deporte', 'Mejoramiento multicancha'); P.cal = { modo: 'cal', filas: [F1] }; G2.generar(P, true); assert.doesNotMatch(P.objetivos.especificos, /Reducir el déficit/); assert.match(P.problema.central, /^Mal estado o estándar insuficiente/);
  const Q = proy('deporte'); G2.generar(Q, true); assert.match(Q.objetivos.especificos, /Reducir el déficit/);
});
ok('el Word lleva el cuadro de calidad y cita la metodología', () => {
  const P = proy('deporte', 'Mejoramiento multicancha'); P.cal = { modo: 'cal', filas: [F1, ['', '', '', '']] }; const t = plano((E) => QC.word(E, P)); assert.match(t, /## Déficit de calidad/); assert.match(t, /4 de 8 focos/); assert.match(t, /\(2025\)/); assert.equal(QC.filas(P).length, 1);
});
ok('vale para FRIL y Circular 33 de obras, no para adquisiciones ni el 8%', () => {
  const v = (via, tip) => { const P = ctx.PreinvGen.nuevo(); P.v = V.nuevoV(tip); return P; }; assert.equal(QC.es(v('fril', 'fril-cancha')), true); assert.equal(QC.es(v('c33', 'c33-vial')), true);
  const anf = Object.keys(V.TIPOS || {}).find((k) => (V.tipo(k) || {}).kind === 'anf'); if (anf) assert.equal(QC.es(v('c33', anf)), false);
});

console.log('\n=== Costos ===');
ok('las cifras repartidas por Perfila se avisan hasta que el usuario las cambia', () => {
  const P = proy('cultura'); P.g.invEstimada = 100000000; P.g.opEstimada = 5000000; G2.generar(P); assert.equal(avisos(P).filter((x) => /repartió Perfila|estimó Perfila/.test(x)).length, 2);
  P.g.alts[0].obra = 81000000; P.g.alts[1].obra = 90000000; assert.equal(avisos(P).filter((x) => /repartió Perfila|estimó Perfila/.test(x)).length, 0);
});
ok('la vida útil de las obras se puede cambiar por alternativa', () => {
  const P = proy('vial-local'); Object.assign(P.g.alts[0], { nombre: 'Carpeta asfáltica', obra: 1e8 }); Object.assign(P.g.alts[1], { nombre: 'Hormigón', obra: 1e8 }); assert.ok(avisos(P).some((x) => /^Falta la vida útil del asfalto/.test(x)));
  let C = G2.calc(P); assert.equal(C.alts[0].cae, C.alts[1].cae); P.g.alts[0].vida = 15; C = G2.calc(P); assert.ok(C.alts[0].cae > C.alts[1].cae); assert.equal(C.best, 1);
});
console.log(`\n${n} verificaciones correctas.`);
