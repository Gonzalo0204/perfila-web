// tests/test_docx.js — regresión del exportador Word (node tests/test_docx.js).
// Arma un proyecto genérico con los defectos que ya llegaron a un Word real y exige que el DOCX salga limpio:
//  - sin tablas Markdown (|---|, | Indicador |) en celdas ni párrafos (la tabla del texto pasa a tabla nativa);
//  - sin notas editoriales o del auditor ("Se depuran del árbol…") en el texto ni en las cajas de los árboles;
//  - sin marcadores [DATO PENDIENTE] ni remisiones con nombres antiguos ("Marco de política", "Descripción de la oferta");
//  - un solo conteo de recintos del catastro (total del entorno y dentro de la unidad vecinal).
// También comprueba que el cálculo económico y la Carta Gantt no cambian.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import zlib from 'zlib';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(dir, '..', 'app');
let n = 0;
const ok = async (nombre, fn) => { await fn(); n++; console.log('  ✓', nombre); };

// Carga el código del navegador en un contexto aislado (el mismo orden que app/index.html).
const ctx = { console, Math, Date, JSON, Object, Array, String, Number, RegExp, Set, Map, Uint8Array, ArrayBuffer, DataView, TextEncoder, TextDecoder, setTimeout, clearTimeout, Promise, Error, TypeError, Symbol, Buffer, atob, btoa, Blob, URL, structuredClone, queueMicrotask, Intl, isFinite, isNaN, parseFloat, parseInt };
ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx;
vm.createContext(ctx);
for (const f of ['docx.js', 'limpieza.js', 'fund.js', 'salud.js', 'aps.js', 'gen.js', 'prof.js', 'oferta.js', 'gen2.js', 'gen3.js', 'territorio.js', 'agentes.js', 'figs.js'])
  vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
ctx.PerfilaG2.setCat(JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8')));
const G = ctx.PreinvGen, G2 = ctx.PerfilaG2, L = ctx.PerfilaLimpio;

// Lee word/document.xml del .docx (zip) sin dependencias.
function docXml(buf) {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const nEnt = buf.readUInt16LE(eocd + 10); let p = buf.readUInt32LE(eocd + 16);
  for (let i = 0; i < nEnt; i++) {
    const met = buf.readUInt16LE(p + 10), csz = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nl).toString();
    if (name === 'word/document.xml') {
      const ln = buf.readUInt16LE(off + 26), lx = buf.readUInt16LE(off + 28), d = buf.slice(off + 30 + ln + lx, off + 30 + ln + lx + csz);
      return (met === 8 ? zlib.inflateRawSync(d) : d).toString('utf8');
    }
    p += 46 + nl + xl + cl;
  }
  throw new Error('sin word/document.xml');
}
const textoDe = (xml) => xml.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

// Proyecto genérico (datos ficticios) con los defectos a reproducir.
function proyecto() {
  const P = G.nuevo();
  P.claves = G.clavesVacias(); P.claves.comuna = 'Comuna Prueba'; P.meta.comuna = 'Comuna Prueba'; P.meta.nombre = 'Mejoramiento de espacios deportivos de prueba';
  P.claves.uv = ['X1']; P.claves.uvInfo = [{ c: 'X1', n: '', p: 5000 }];
  P.claves.tipo = 'deporte'; P.tipologia = 'deporte'; P.g = G2.nuevoG('deporte');
  Object.assign(P.g, { pobObj: 5000, pobRef: 9000, lugar: 'Unidad vecinal X1' });
  P.g.alts[0] = Object.assign(P.g.alts[0], { desc: 'Mejoramiento de las canchas existentes con nuevas superficies.', obra: 150000000, eqm: 10000000, mant: 2000000 });
  P.g.alts[1] = Object.assign(P.g.alts[1], { desc: 'Reposición completa de los recintos. | Indicador | Alternativa 1 | Alternativa 2 | |---|---|---| | VAC | 100 | 200 | | CAE | 10 | 20 | Su vida útil es de 30 años.', obra: 260000000, eqm: 15000000, mant: 2500000 });
  // Catastro: 6 recintos, 2 dentro de la UV del área de influencia.
  P.ev = { cat: [0, 1, 2, 3, 4, 5].map((i) => ['Plaza de prueba ' + (i + 1), 'Plaza', '', 150 + i * 150, 'OpenStreetMap; UV ' + (i < 2 ? 'X1' : 'X' + (i + 1)), [-33.6 + i * 0.001, -70.6]]), enc: [], conteo: [] };
  P.g.ofertaDesc = 'En el entorno se identifican 4 recintos deportivos catastrados. Se excluyen 2 recintos ubicados a más de 800 m por su distancia. El catastro de oferta no registra recintos que presten actualmente el servicio. Su capacidad se describe en la sección "Descripción de la oferta".';
  P.g.terreno = 'El catastro registra 6 recintos en el entorno, de los cuales 2 se ubican dentro de la unidad vecinal X1. Los otros 6 recintos del entorno se ubican en unidades vecinales vecinas.';
  P.g.demandaDesc = 'La demanda se estima según el "Marco de política" del sector y lo indicado en "Alcance".\n\nComparación de indicadores:\n\n| Indicador | Alternativa 1 | Alternativa 2 |\n|---|---|---|\n| Inversión | 160 | 275 |';
  P.g.gestion = 'La Municipalidad operará el recinto. [DATO PENDIENTE: convenio de operación]. Ver "Terreno" y "Modelo de gestión".';
  P.problema = Object.assign(P.problema || {}, {
    central: 'Los 5.000 habitantes de la unidad vecinal X1 tienen restringida la práctica deportiva por el mal estado de sus plazas.',
    det: { c: [{ t: 'Deterioro de las superficies de juego.', d: 'Las superficies están gastadas en las plazas..' }], e: [{ t: 'Baja práctica deportiva', d: 'Disminuye el uso de los recintos.. ' }] },
    causas: 'Deterioro de las superficies de juego.\nFalta de iluminación\nSe depuran del árbol las causas que carecen de respaldo en el diagnóstico.',
    efectos: 'Baja práctica deportiva\nUso de espacios inseguros\nSe depuran del árbol los efectos que carecen de respaldo en el diagnóstico, y se conservan los que tienen evidencia.',
  });
  P.objetivos = Object.assign(P.objetivos || {}, { general: 'Mejorar los espacios deportivos', especificos: 'Renovar superficies\nIluminar los recintos' });
  return P;
}

console.log('\nExportador Word');
const P = proyecto();
const calcAntes = JSON.stringify(G2.calc(P));
const R = G.buildDoc(P, ctx.docx, {});
const buf = Buffer.from(await ctx.docx.Packer.toBuffer(R.doc));
const xml = docXml(buf), txt = textoDe(xml);
const tit = (t) => (R.toc.find((e) => e.title.replace(/^[\d.]+\s+/, '') === t) || {}).title || '';

await ok('el Word no trae tablas Markdown (celdas ni párrafos)', () => {
  assert.ok(!/\|\s*:?-{3,}/.test(txt), 'quedó un separador |---|');
  assert.ok(!/\|\s*Indicador\s*\|/i.test(txt), 'quedó "| Indicador |"');
  assert.ok(txt.includes('Su vida útil es de 30 años'), 'la descripción perdió el texto que seguía a la tabla');
});
await ok('una tabla Markdown dentro de un texto se vuelve tabla nativa de Word', () => {
  assert.ok(/Indicador por alternativa 1, alternativa 2/.test(txt), 'falta el título de la tabla convertida');
});
await ok('sin notas editoriales ni del auditor en el texto', () => {
  assert.ok(!/Se depuran del árbol|carecen de respaldo en el diagnóstico/i.test(txt));
});
await ok('las cajas de los árboles (problemas y objetivos) no reciben notas editoriales', () => {
  assert.deepEqual(Array.from(ctx.PerfilaFigs.lin(P.problema.efectos)), ['Baja práctica deportiva', 'Uso de espacios inseguros']);
  assert.equal(ctx.PerfilaFigs.lin(P.problema.causas).length, 2);
});
await ok('sin marcadores [DATO PENDIENTE] ni remisiones con nombres antiguos', () => {
  assert.ok(!/\[(DATO PENDIENTE|Completar|PENDIENTE)/i.test(txt));
  assert.ok(!/["“«]\s*(Marco de política|Descripción de la oferta|Alcance|Terreno)\s*["”»]/i.test(txt), 'quedó una remisión antigua');
  assert.deepEqual(Array.from(L.problemasTexto(txt)), []);
});
await ok('las remisiones usan el título exacto del índice', () => {
  for (const t of ['Oferta actual', 'Política sectorial', 'Alcance de la iniciativa', 'Localización y terreno', 'Modelo de gestión']) {
    const full = tit(t).replace(/\s+/g, ' ');
    assert.ok(full, 'no está en el índice: ' + t);
    assert.ok(txt.includes('"' + full + '"'), 'no se remite con "' + full + '"');
  }
});
await ok('un solo conteo de recintos (total del entorno y dentro de la UV)', () => {
  assert.ok(!/\b4 recintos deportivos catastrados/.test(txt), 'quedó el conteo antiguo');
  assert.ok(!/Se excluyen 2 recintos/.test(txt), 'quedó la exclusión por distancia');
  assert.ok(/6 recintos[^.]*de los cuales 2 se ubican dentro de la unidad vecinal X1/.test(txt), 'falta la frase oficial del catastro');
  const ns = [...txt.matchAll(/\b(\d+) recintos/g)].map((m) => +m[1]);
  assert.ok(ns.every((x) => x === 6 || x === 2 || x === 4), 'otro número de recintos (total 6, dentro 2, fuera 4): ' + ns.join(', '));
});
await ok('sin puntos dobles ni espacios antes de la puntuación (los puntos suspensivos se respetan)', () => {
  assert.ok(!/(?<!\.)\.[ \t]*\.(?!\.)/.test(txt), 'quedó ".." en: ' + (txt.match(/[^\n]{0,40}(?<!\.)\.\s*\.(?!\.)[^\n]{0,10}/) || [''])[0]);
  assert.ok(!/\S[ \t]+[,;]/.test(txt), 'quedó un espacio antes de una coma o punto y coma');
  assert.equal(L.puntuacion('en las plazas.. Fin... Total , 2 .'), 'en las plazas. Fin... Total, 2.');
});
await ok('Conclusiones: "es que …" con una oración y "es …" con un sintagma nominal', () => {
  assert.ok(/El problema que aborda el estudio en la comuna de Comuna Prueba es que los 5\.000 habitantes/.test(txt), 'falta "es que los 5.000 habitantes"');
  assert.ok(!/ es los /.test(txt));
  assert.equal(L.fraseProblema('Déficit de espacios deportivos en buen estado'), 'déficit de espacios deportivos en buen estado');
  assert.equal(L.fraseProblema('La población carece de espacios seguros.'), 'que la población carece de espacios seguros');
  assert.equal(L.fraseProblema('Insuficiente oferta de recintos que están habilitados'), 'insuficiente oferta de recintos que están habilitados');
});
await ok('recintos: los otros = total − dentro de la UV; la oferta no niega lo que el catastro registra', () => {
  assert.ok(/Los otros 4 recintos del entorno/.test(txt), 'los "otros" deben ser 4 (6 − 2)');
  assert.ok(!/no registra recintos que presten/.test(txt));
  assert.ok(/Según el catastro, existen 6 recintos[^.]*\. Su existencia física no equivale a oferta disponible[^.]*oferta efectiva cuantificada para el balance es de 0/.test(txt), '7.1 no distingue existencia y capacidad');
  const D = ctx.PerfilaAg && ctx.PerfilaAg.resumen ? ctx.PerfilaAg.resumen(P, G2.calc(P)) : null;
  assert.ok(D, 'PerfilaAg.resumen no disponible');
  assert.deepEqual([D.catastro_conteo_oficial.total_recintos_entorno, D.catastro_conteo_oficial.recintos_en_uv_directa, D.catastro_conteo_oficial.recintos_fuera_uv], [6, 2, 4]);
});
await ok('se quitan todas las formas de negar los recintos del catastro (y la misma regla en core y en el Word)', async () => {
  const T = await import('../core/textos.js');
  assert.equal(T.NIEGA_RX.source, L.NIEGA_RX.source, 'la regla de core/textos.js y la de app/limpieza.js deben ser la misma');
  const niegan = ['Sin embargo, el catastro aportado por el formulador no identifica recintos que presten actualmente el servicio con una capacidad efectiva cuantificada.',
    'El catastro no identificó recintos que presten el servicio.', 'No se han identificado recintos deportivos operativos en el área de influencia.',
    'El catastro de oferta no registra recintos que presten actualmente el servicio.', 'A la fecha no existen espacios deportivos en el entorno.', 'Ningún recinto presta hoy el servicio en el área de influencia.'];
  for (const t of niegan) { assert.ok(L.niegaRecintos(t), 'no detectó: ' + t); assert.ok(T.contradiceCatastro(t, 7), 'core no detectó: ' + t); }
  const quedan = ['Los vecinos carecen de espacios deportivos.', 'No existen recintos en buen estado en el entorno.', 'Los recintos no cuentan con iluminación.'];
  for (const t of quedan) assert.ok(!L.niegaRecintos(t), 'quitó una oración válida: ' + t);
  const f = L.sinNegacionCatastro('En el área de influencia, en particular la unidad vecinal X1, con una población de 5.000 habitantes, el catastro aportado por el formulador no identifica recintos que presten actualmente el servicio. Por lo anterior, la situación actual se caracteriza como sin oferta cuantificada.', 6).texto;
  assert.equal(f, 'La situación actual se caracteriza como sin oferta cuantificada.', 'debe quitar la oración completa (sin dejar una parte trunca) y el conector que remitía a ella');
  const r = T.corregirOfertaCatastro('En el entorno del proyecto se identifican 2 recintos catastrados: A y B.\n\nSin embargo, el catastro no identifica recintos que presten actualmente el servicio. Se requiere visita.', [{ nombre: 'A' }, { nombre: 'B' }], 'usuarios-hora');
  assert.ok(!/no identifica recintos/.test(r.texto) && (r.texto.match(/se identifican 2 recintos/g) || []).length === 1, r.texto);
});
await ok('el cálculo económico y la Carta Gantt no cambian', () => {
  assert.equal(JSON.stringify(G2.calc(P)), calcAntes);
  assert.ok(tit('Carta Gantt'), 'falta la sección Carta Gantt');
  assert.ok(/<w:tbl>/.test(xml));
});
await ok('limpieza.js: detector y conversiones básicas', () => {
  assert.deepEqual(Array.from(L.problemasTexto('Texto limpio.')), []);
  assert.equal(L.sinTablaMd('A. | a | b | |---|---| | 1 | 2 | B.'), 'A.\nB.');
  assert.equal(L.sinMeta('Uno. Se depuran del árbol los efectos sin respaldo. Dos.').texto, 'Uno. Dos.');
});
console.log(`\n${n} pruebas OK`);
