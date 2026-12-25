// tests/test_demanda.js — demanda deportiva con respaldo (node tests/test_demanda.js).
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import * as T from '../core/textos.js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
let n = 0;
const ok = (nombre, fn) => { fn(); n++; console.log('  ✓', nombre); };
const ctx = { console, TextEncoder, TextDecoder, setTimeout, clearTimeout, Buffer, Blob, URL, structuredClone, queueMicrotask };
ctx.window = ctx; ctx.self = ctx; ctx.PerfilaTxt = T;
vm.createContext(ctx);
for (const f of ['docx.js', 'crecim.js', 'limpieza.js', 'respaldo.js', 'coheren.js', 'fund.js', 'saludbd.js', 'salud.js', 'aps.js', 'gen.js', 'prof.js', 'oferta.js', 'demdep.js', 'demfte.js', 'calidad.js', 'gen2.js', 'gen3.js', 'territorio.js', 'mapa.js'])
  vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
ctx.PerfilaG2.setCat(JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8')));
const D = ctx.PerfilaDep, G2 = ctx.PerfilaG2;
function proy(tip = 'deporte') {
  const P = ctx.PreinvGen.nuevo();
  P.claves = ctx.PreinvGen.clavesVacias(); P.claves.tipo = tip; P.tipologia = tip;
  P.g = G2.nuevoG(tip); Object.assign(P.g, { pobObj: 7202, base: 2026, crec: 0.7 });
  return P;
}
const avisos = (P) => G2.observaciones(P, G2.calc(P)).map((o) => o.t);

console.log('\n=== Demanda deportiva ===');
ok('sin cálculo elegido no cambia el coeficiente de un proyecto antiguo, y lo avisa', () => {
  const P = proy(); assert.equal(Math.round(G2.calc(P).proy[0][2]), 14404); assert.equal(D.frase(P), '');
  assert.ok(avisos(P).some((t) => /no tiene una fuente oficial/.test(t)));
});
ok('con datos nacionales: 7.202 × 23% × 17% × 1 vez × 1 h × 48 semanas', () => {
  const P = proy(); D.activar(P, 'pot'); const C = G2.calc(P);
  assert.equal(P.g.coef, 1.88); assert.equal(Math.round(C.proy[0][2]), 13540);
  assert.match(D.frase(P), /MDSF \(2016\).*Encuesta Nacional de Actividad Física y Deporte 2024/);
  assert.ok(!avisos(P).some((t) => /fuente oficial/.test(t)));
});
ok('un porcentaje cambiado por el usuario ya no se atribuye a la fuente oficial', () => {
  const P = proy(); D.activar(P, 'pot'); P.g.dep.usa = 40;
  assert.doesNotMatch(D.frase(P), /Encuesta Nacional/); assert.match(D.frase(P), /supuesto de la unidad formuladora/);
});
ok('con clubes la demanda es exactamente la suma de la tabla', () => {
  const P = proy(); D.activar(P, 'org'); P.g.dep.org = [['Club A', 60, 2, 1.5, ''], ['Escuela B', 45, 3, 1, ''], ['', 0, 0, 0, '']];
  assert.equal(Math.round(G2.calc(P).proy[0][2]), (60 * 2 * 1.5 + 45 * 3) * 48); assert.equal(D.filas(P).length, 2);
});
ok('clubes sin filas completas: no hay demanda inventada, rige el valor anterior', () => {
  const P = proy(); D.activar(P, 'org'); assert.equal(D.coef(P), null); assert.equal(D.frase(P), ''); assert.equal(P.g.coef, 2);
});
ok('las cifras anteriores se cambian solo cuando hablan de demanda, sin tocar montos ni población', () => {
  const P = proy(), a = G2.cifrasDemanda(P); D.activar(P, 'pot'); const b = G2.cifrasDemanda(P);
  const r = D.reCifras('La demanda alcanza 14.404 usuarios-hora para 7.202 personas. La inversión es de $14.404.', a, b);
  assert.equal(r, 'La demanda alcanza 13.540 usuarios-hora para 7.202 personas. La inversión es de $14.404.');
});
ok('sin brecha, el aviso explica qué hacer', () => {
  const P = proy(); D.activar(P, 'pot'); P.g.ofertaActual = 44064;
  const t = avisos(P).find((x) => /^Con los datos de hoy/.test(x)); assert.match(t, /44\.064/); assert.match(t, /calidad/);
});
ok('el superávit que escribe el propio motor no se marca como cifra equivocada', () => {
  const P = proy(); D.activar(P, 'pot'); P.g.ofertaActual = 44064; G2.generar(P, true);
  assert.match(P.g.demandaDesc, /superávit/);
  assert.equal(T.revisarCifrasDemanda(P.g.demandaDesc, G2.cifrasDemanda(P), 'usuarios-hora anuales').length, 0);
});
ok('otras tipologías con tasa de uso sin fuente también avisan; las de cobertura no', () => {
  assert.ok(avisos(proy('cultura')).some((t) => /sin fuente oficial/.test(t)));
  assert.ok(!avisos(proy('espacio-publico')).some((t) => /sin fuente oficial/.test(t)));
  assert.ok(!avisos(proy('cesfam')).some((t) => /sin fuente oficial/.test(t)));
});
console.log(`\n${n} pruebas correctas`);
