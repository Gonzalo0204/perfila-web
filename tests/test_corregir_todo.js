// tests/test_corregir_todo.js — el botón "Corregir todo" resuelve todas las cifras observadas y deja los textos coherentes (node tests/test_corregir_todo.js).
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import * as T from '../core/textos.js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
let n = 0;
const ok = (nombre, fn) => { fn(); n++; console.log('  ✓', nombre); };
const U = 'usuarios-hora anuales';
const nada = () => {};
const ctx = { console, TextEncoder, TextDecoder, setTimeout, clearTimeout, Buffer, Blob, URL, structuredClone, queueMicrotask };
ctx.window = ctx; ctx.self = ctx; ctx.PerfilaTxt = T;
vm.createContext(ctx);
const carga = (f) => vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
['docx.js', 'crecim.js', 'limpieza.js', 'respaldo.js', 'coheren.js', 'fund.js', 'saludbd.js', 'salud.js', 'aps.js', 'gen.js', 'prof.js', 'oferta.js', 'demdep.js', 'demfte.js', 'calidad.js', 'gen2.js', 'gen3.js', 'territorio.js', 'guias.js', 'agentes.js'].forEach(carga);
const G2 = ctx.PerfilaG2, V = ctx.PerfilaV, AG = ctx.PerfilaAg;
G2.setCat(JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8')));
// Lo que appgen.js toma de index.html.
ctx.document = { addEventListener: nada };
ctx.num = ctx.PreinvGen.num; ctx.fmt = ctx.PreinvGen.fmt;
ctx.get = (P, k) => k.split('.').reduce((o, x) => (o == null ? o : o[x]), P);
ctx.set = (P, k, v) => { const ks = k.split('.'); let o = P; ks.slice(0, -1).forEach((x) => { o = o[x]; }); o[ks.at(-1)] = v; };
carga('appgen.js');

function deporte({ oferta = 0, dep = true } = {}) {
  const P = ctx.PreinvGen.nuevo();
  P.meta = Object.assign(P.meta || {}, { nombre: 'Mejoramiento multicancha Los Alerces, Comuna Prueba', comuna: 'Comuna Prueba', institucion: 'Municipalidad de Prueba' });
  P.claves = { tipo: 'deporte', comuna: 'Comuna Prueba' }; P.tipologia = 'deporte'; P.g = G2.nuevoG('deporte');
  Object.assign(P.g, { pobObj: 7202, pobRef: 7202, base: 2026, ofertaActual: oferta, invEstimada: 100000000, opEstimada: 1000000 });
  if (dep) ctx.PerfilaDep.activar(P, 'pot');
  G2.generar(P); return P;
}
const cif = (P) => G2.cifrasDemanda(P, G2.calc(P));
const demnum = (P) => AG.auditar(P, G2).items.filter((x) => /^demnum/.test(x.id));
const f = (x) => Math.round(x).toLocaleString('es-CL');

ok('la demanda antigua no se convierte en el número de beneficiarios', () => {
  const P = deporte(); P.g.situacionBase = 'La demanda es de 14.404 usuarios-hora anuales.'; P.redactado = { 'g.situacionBase': 1 };
  AG.arreglosRapidos(P, G2); assert.ok(P.g.situacionBase.includes('14.404')); assert.ok(!P.g.situacionBase.includes('7.202'));
});
ok('caso de la captura: un clic y no queda ninguna, sin contar dos veces lo mismo', () => {
  const P = deporte(), C = cif(P);
  P.g.demandaDesc = 'La población objetivo es de 7.202 personas. El proyecto permitirá atender 7.202 usuarios-hora anuales. La demanda del año base alcanza 7.202 usuarios-hora anuales.';
  P.g.situacionBase = 'Sin proyecto, la cancha no logra atender los 7.202 usuarios-hora anuales que se requieren. Las medidas de gestión no bastan.';
  P.problema.det = { c: [{ t: 'Causa', d: 'El déficit llega a 14.404 usuarios-hora anuales.' }], e: [] };
  P.edit = { 'g.demandaDesc': 1.8e12, 'g.situacionBase': 1.8e12 };
  const antes = AG.criticas(P, G2); assert.equal(antes.filter((x) => /7\.202/.test(x.accion || x.t)).length, 2, 'una por sección');
  const r = AG.corregirTodo(P, G2);
  assert.equal(demnum(P).length, 0); assert.ok(!r.quedan.some((x) => /cifra/i.test(x.t)));
  assert.match(P.g.demandaDesc, /población objetivo es de 7\.202 personas/, 'la población no cambia');
  assert.ok(P.g.demandaDesc.includes(f(C.demanda_anio_base)) && !/7\.202 usuarios/.test(P.g.demandaDesc));
  assert.match(P.g.situacionBase, /Las medidas de gestión no bastan/);
  assert.ok(P.problema.det.c[0].d.includes(f(C.deficit_anio_base)), 'el árbol dice lo mismo');
  assert.equal(AG.corregirTodo(P, G2).log.length, 0, 'un segundo clic no cambia nada');
  r.log.forEach((c) => ctx.set(P, c.campo, c.antes)); assert.match(P.g.demandaDesc, /atender 7\.202 usuarios-hora/, 'se puede deshacer');
});
ok('cada cifra según su oración: demanda, déficit, oferta y año', () => {
  const P = deporte({ oferta: 3000 }), C = cif(P), x = (t) => T.corregirCifrasDemanda(t, C, U).texto;
  assert.equal(x(`La demanda pasa de 14.404 ${U} en 2026 a 15.500 ${U} en 2036.`), `La demanda pasa de ${f(C.demanda_anio_base)} ${U} en 2026 a ${f(C.proyeccion.find((r) => r[0] === 2036)[1])} ${U} en 2036.`);
  assert.equal(x(`Con una demanda de 14.404 ${U} y una oferta de 2.000 ${U}, el déficit es de 12.404 ${U}.`), `Con una demanda de ${f(C.demanda_anio_base)} ${U} y una oferta de 3.000 ${U}, el déficit es de ${f(C.deficit_anio_base)} ${U}.`);
  assert.equal(x(`La población objetivo es de 7.202 ${U}.`), 'La población objetivo es de 7.202 personas.');
});
ok('si la oferta supera la demanda, el texto deja de hablar de déficit', () => {
  const P = deporte({ oferta: 44000 }), C = cif(P); assert.ok(C.deficit_anio_base < 0);
  const r = T.corregirCifrasDemanda(`Primera línea.\nEl déficit alcanza 14.404 ${U}.\nTercera línea.`, C, U);
  assert.match(r.texto, new RegExp(`superávit de ${f(-C.deficit_anio_base).replace('.', '\\.')}`)); assert.ok(!/déficit|-\d/.test(r.texto)); assert.equal(r.texto.split('\n').length, 3);
  assert.equal(T.revisarCifrasDemanda(r.texto, C, U).length, 0);
  assert.equal(T.revisarCifrasDemanda(`El déficit es de ${f(-C.deficit_anio_base)} ${U}.`, C, U).length, 1);
});
ok('una brecha antigua sin unidad también sigue a las tablas', () => {
  for (const [of, rx] of [[3000, /La brecha de 10\.540 no se cierra con gestión/], [44000, /superávit de 30\.460/]]) {
    const P = deporte({ oferta: of }), C = cif(P), v = { deficit_anio_base: 14404, demanda_anio_base: 14404 };
    const t = 'El recinto es comunal. La brecha de 14.404 no se cierra con gestión.', r = T.corregirCifrasDemanda(t, C, U, { previas: [v] }).texto;
    assert.match(r, rx); assert.ok(r.startsWith('El recinto es comunal. ')); assert.ok(!r.includes('14.404'));
  }
});
ok('una cifra que no se reconoce: se retira del texto de IA y se respeta en el del usuario', () => {
  const t = `El club Los Aromos usa 480 ${U}. La cancha tiene graderías.`;
  const A = deporte(); A.g.situacionBase = t; A.redactado = { 'g.situacionBase': 1 }; AG.corregirTodo(A, G2); assert.equal(A.g.situacionBase, 'La cancha tiene graderías.');
  const B = deporte(); B.g.situacionBase = t; B.edit = { 'g.situacionBase': 1 }; const r = AG.corregirTodo(B, G2); assert.equal(B.g.situacionBase, t); assert.ok(r.quedan.some((x) => x.campo === 'g.situacionBase'), 'queda para el usuario');
});
ok('unidades que también nombran otras cosas no se toman por demanda', () => {
  const C = { ...cif(deporte()), unidad: 'viviendas' };
  assert.equal(T.revisarCifrasDemanda('La comuna tiene 200.000 viviendas según el Censo 2024.', C, 'viviendas').length, 0);
  assert.equal(T.revisarCifrasDemanda('La demanda es de 900 viviendas.', C, 'viviendas').length, 1);
});
ok('otras tipologías SNI: textos con la cifra de otra versión quedan sin observaciones', () => {
  let k = 0;
  for (const [id, t0] of Object.entries(JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8')).tipologias)) { const t = { id, ...t0 };
    if (['sar', 'cesfam', 'cecosf', 'posta'].includes(t.id)) continue;
    const P = ctx.PreinvGen.nuevo(); P.meta.nombre = 'Construcción obra, Comuna Prueba'; P.claves = {}; P.tipologia = t.id; P.g = G2.nuevoG(t.id); Object.assign(P.g, { pobObj: 5000, pobRef: 6000, base: 2026 }); G2.generar(P);
    const C = cif(P); if (!C || !C.unidad) continue; k++;
    P.g.situacionBase = `La demanda es de 8.765 ${C.unidad} y el déficit, de 4.321 ${C.unidad}.`; P.redactado = { 'g.situacionBase': 1 };
    AG.corregirTodo(P, G2); assert.equal(demnum(P).length, 0, t.id + ': ' + P.g.situacionBase);
  }
  assert.ok(k > 40, 'tipologías revisadas: ' + k);
});
ok('FRIL, Circular 33, 8% y SAR: beneficiarios y montos citados se igualan al estudio', () => {
  for (const id of ['fril-cancha', ...['c33', 'f8'].map((v) => (V.TIPOS || []).filter((x) => x.via === v).map((x) => x.id)[0])].filter(Boolean)) {
    const P = ctx.PreinvGen.nuevo(); P.meta = { nombre: 'Mejoramiento cancha, Comuna Prueba', comuna: 'Comuna Prueba', institucion: 'M' }; P.claves = {}; P.v = Object.assign(V.nuevoV(id), { benefDir: 3000, benefInd: 20000 });
    P.v.justificacion = 'La iniciativa favorece a 2.100 beneficiarios directos.'; P.edit = { 'v.justificacion': 1 };
    assert.ok(AG.criticas(P, V).some((x) => x.id === 'benefTxt'), id); AG.corregirTodo(P, V);
    assert.ok(!AG.criticas(P, V).some((x) => x.id === 'benefTxt'), id); assert.match(P.v.justificacion, /3\.000 beneficiarios/);
  }
  const S = ctx.PreinvGen.ejemplo(), C = ctx.PreinvGen.calc(S), m = '$' + f(C.invTotal * 0.8);
  S.textos.alcance = `La inversión total del proyecto es de ${m}.`; const r = AG.corregirTodo(S, ctx.PreinvGen);
  assert.ok(S.textos.alcance.includes('$' + f(C.invTotal)), S.textos.alcance); assert.ok(!r.quedan.some((x) => x.id === 'montoTxt'));
});
console.log(`test_corregir_todo: ${n} OK`);
