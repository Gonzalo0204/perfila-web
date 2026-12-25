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
for (const f of ['docx.js', 'crecim.js', 'limpieza.js', 'respaldo.js', 'coheren.js', 'fund.js', 'saludbd.js', 'salud.js', 'analistab.js', 'analisis.js', 'cierre.js', 'aps.js', 'gen.js', 'puntos.js', 'prof.js', 'oferta.js', 'demdep.js', 'demfte.js', 'calidad.js', 'gen2.js', 'gen3.js', 'territorio.js', 'agentes.js', 'figs.js', 's31.js'])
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
  P.textos.politica = 'La política nacional promueve la práctica deportiva en espacios públicos.'; P.textos.alcance = 'La iniciativa interviene las canchas existentes de la unidad vecinal X1.';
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
  // Las tablas de respaldo sí marcan sus celdas sin dato (respaldo.js). Los textos siguen sin marcadores.
  const R = ctx.PerfilaResp, sinCeldas = txt.split(R.MK_P).join('').split(R.MK_R).join('');
  assert.ok(!/\[(DATO PENDIENTE|Completar|PENDIENTE)/i.test(sinCeldas));
  assert.ok(!/["“«]\s*(Marco de política|Descripción de la oferta|Alcance|Terreno)\s*["”»]/i.test(txt), 'quedó una remisión antigua');
  assert.deepEqual(Array.from(L.problemasTexto(sinCeldas)), []);
});
await ok('las remisiones usan el título exacto del índice', () => {
  for (const t of ['Oferta actual', 'Política sectorial', 'Alcance de la iniciativa', 'Localización y terreno', 'Modelo de gestión']) {
    const full = tit(t).replace(/\s+/g, ' ');
    assert.ok(full, 'no está en el índice: ' + t);
    assert.ok(txt.includes('"' + full + '"'), 'no se remite con "' + full + '"');
  }
});
await ok('una sección sin contenido no imprime su título, y quien la cita remite a su capítulo', () => {
  const Q = proyecto(); Q.textos.politica = ''; Q.textos.alcance = '';
  const RQ = G.buildDoc(Q, ctx.docx, {}), ts = RQ.toc.map((e) => e.title.replace(/^[\d.]+\s+/, ''));
  assert.ok(!ts.includes('Política sectorial') && !ts.includes('Alcance de la iniciativa'), 'quedó un título vacío');
  assert.ok(RQ.toc.every((e, i, a) => e.level === 1 || !i || a[i - 1].level === 1 || +e.title.split('.')[1] === +a[i - 1].title.split('.')[1] + 1), 'numeración con saltos');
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
// ---------- Caso menor a 5.000 UTM: oraciones cortadas, oferta según el modo, Conclusiones, CAE y carpeta BIP ----------
ctx.PerfilaTxt = await import('../core/textos.js');
const S31 = ctx.PerfilaS31, OF = ctx.PerfilaOferta, AG = ctx.PerfilaAg;
const CORTAS = ['Para la multicancha se requiere.', 'Para respaldar esta causa se requiere y.', 'Para cuantificar la brecha se necesita y.', 'Para precisar este efecto se necesita.'];
function menor() {
  const P = proyecto();
  P.claves.fondo = S31.FONDO; P.meta.fuente = S31.FONDO; P.claves.terreno = 'propio';
  P.meta.nombre = 'Mejoramiento multicancha de prueba';
  P.problema.central = 'Los 5.000 habitantes de la unidad vecinal X1 (INE, Censo 2024), ven limitada su práctica deportiva y recreativa.';
  P.problema.det = { c: [{ t: 'Deterioro de las superficies de juego.', d: 'El deterioro reduce las horas utilizables. ' + CORTAS[0] + ' En el entorno hay recintos en mal estado. ' + CORTAS[1] }], e: [{ t: 'Baja práctica deportiva', d: 'Disminuye el uso de los recintos. ' + CORTAS[2] + ' ' + CORTAS[3] }] };
  const est = ['Regular', 'Bueno', 'Malo', 'Regular', 'Regular', 'Bueno'];
  P.ev.cat.forEach((r, i) => { r[0] = 'Cancha de prueba ' + (i + 1); r[1] = 'Cancha'; r[2] = est[i]; const e = OF.estimar(r, 'hora'); r[6] = { v: e.v, o: 'est', p: e.p }; });
  P.ev.catFecha = 'Noviembre 2026'; P.ev.ofModo = 'cons';
  P.textos.politica = 'El catastro registra 6 recintos: la Cancha de prueba 1 (a 150 m, estado regular) y la Cancha de prueba 2 (a 300 m, estado bueno). Estos recintos no cuentan con capacidad efectiva cuantificada en usuarios-hora anuales, ya que su capacidad corresponde a una estimación referencial. Por esa razón, la oferta efectiva cuantificada se considera 0 hasta su verificación.';
  P.g.ofertaDesc = 'Se identifican 6 recintos: la Cancha de prueba 1, en estado regular, a 150 m, y la Cancha de prueba 2, en buen estado, a 300 m.';
  P.g.altJust = 'Por unidad de demanda, el indicador (costo anual equivalente (cae)) es de $510 frente a $599.';
  return P;
}
const word = async (P) => { const r = G.buildDoc(P, ctx.docx, {}); return textoDe(docXml(Buffer.from(await ctx.docx.Packer.toBuffer(r.doc)))); };
const seccion = (t, a) => { const T = t + '\n', m = [...T.matchAll(new RegExp('\\n' + (a === 'Conclusiones' ? '\\d+\\.\\s+' : '\\d+\\.\\d+\\.\\s+') + a + '\\n', 'g'))].pop(); assert.ok(m, 'falta la sección ' + a); const r = T.slice(m.index + m[0].length), j = r.search(/\n\d+\.(\d+\.)?\s+\S/); return j < 0 ? r : r.slice(0, j); };
const estadoBip = (t, doc) => { const L = t.split('\n'), i = L.findIndex((x) => x.startsWith(doc)); assert.ok(i >= 0, 'falta en la tabla: ' + doc); return L[i + 1]; };
const PM = menor(), calcM = JSON.stringify(G2.calc(PM)), tm = await word(PM);
const BNUP = 'Certificado de bien nacional de uso público, si aplica', VIALIDAD = 'Ingreso a Vialidad (MOP)';

await ok('capítulo 5: sin oraciones cortadas ("se requiere.", "se requiere y.") y sin perder las vecinas', () => {
  assert.ok(!/se (requiere|necesita)n?(\s+y)?\s*\./i.test(tm), (tm.match(/[^\n]{0,60}se (requiere|necesita)n?(\s+y)?\s*\./i) || [''])[0]);
  assert.ok(tm.includes('El deterioro reduce las horas utilizables. En el entorno hay recintos en mal estado.'));
});
await ok('limpieza.js: sin el dato se quita la oración completa; con el dato se completa', () => {
  const t = 'El recinto tiene uso diario. [DATO PENDIENTE: aforo]. Para cuantificar esta causa se requiere [DATO PENDIENTE: catastro] y [DATO PENDIENTE: informe DOM]. La superficie es de [DATO PENDIENTE: m²] m².';
  assert.equal(L.resolverMarcas(t, () => null), 'El recinto tiene uso diario.');
  assert.equal(L.resolverMarcas(t, (d) => (d === 'm²' ? '890' : null)), 'El recinto tiene uso diario. La superficie es de 890 m².');
  assert.equal(L.resolverMarcas(t, () => undefined), t);
  assert.equal(L.sinCortadas('La obra se requiere y se justifica. Tiene 7.202 vecinos.').quitadas.length, 0);
});
await ok('el agente no deja oraciones cortadas al retirar marcadores del árbol', () => {
  const Q = menor(); Q.problema.det.c[0].d = 'El uso es intenso. Para cuantificar esta causa se requiere [DATO PENDIENTE: catastro] y [DATO PENDIENTE: informe DOM].';
  AG.arreglosRapidos(Q, G2);
  assert.equal(Q.problema.det.c[0].d, 'El uso es intenso.');
  assert.ok(Q.revNotas['problema.det'].some((x) => /informe DOM/.test(x)), 'el dato faltante debe quedar en la hoja de revisión');
});
await ok('modo conservador: 2.2, 6.6 y 7.1 explican que el estado del catastro es preliminar de escritorio', () => {
  const f = OF.fraseCero(OF.calc(PM));
  assert.match(f, /\(Bueno \/ Regular \/ Malo\).*preliminar de escritorio, sin verificación en terreno ni medición de capacidad efectiva en usuarios-hora/);
  for (const a of ['Política sectorial', 'Catastro del entorno del proyecto', 'Oferta actual']) {
    const s = seccion(tm, a); assert.equal(s.split(f).length - 1, 1, a + ': la aclaración debe ir una vez');
    assert.ok(!/estimación referencial|catastro realizado en terreno|Levantamiento en terreno/i.test(s), a + ': contradice el origen del dato');
  }
});
await ok('modo sensible: 2.2, 6.6, 7.1 y 7.3 usan la cifra estimada y nunca "oferta 0"', async () => {
  const Q = menor(); Q.ev.ofModo = 'ref'; const C = G2.calc(Q), t = await word(Q), f = OF.frase(C.oferta), cifra = OF.fmt(C.of);
  assert.ok(C.of > 0);
  for (const a of ['Política sectorial', 'Catastro del entorno del proyecto', 'Oferta actual']) assert.ok(seccion(t, a).includes(f), a + ' sin la cifra vigente');
  assert.ok(t.includes(`frente a una oferta de ${cifra}`));
  assert.ok(!/oferta[^.\n]{0,60}(se considera|es de|de) 0\b/.test(t), (t.match(/oferta[^.\n]{0,60}(se considera|es de|de) 0\b.{0,30}/) || [''])[0]);
  assert.ok(!t.includes('no se descuenta del déficit'));
});
await ok('total escrito por el formulador: 2.2 lo refleja', async () => {
  const Q = menor(); Q.ev.ofModo = 'man'; Q.g.ofertaActual = 3000; const t = await word(Q);
  assert.match(seccion(t, 'Política sectorial'), /3\.000 usuarios-hora anuales, según la capacidad informada por el formulador/);
  assert.ok(!/considera 0/.test(t));
});
await ok('Conclusiones: "es que los …" también con "ven", y nunca "es los" ni "es las"', () => {
  const c = seccion(tm, 'Conclusiones');
  assert.match(c, /en la comuna de Comuna Prueba es que los 5\.000 habitantes/);
  assert.ok(!/ es (los|las) /.test(c));
  assert.equal(L.esProblema('Las malas condiciones de los recintos'), 'son las malas condiciones de los recintos');
  assert.equal(L.esProblema('Los vecinos que usan la cancha ven limitada su práctica.'), 'es que los vecinos que usan la cancha ven limitada su práctica');
  assert.equal(L.esProblema('Déficit de espacios deportivos'), 'es déficit de espacios deportivos');
});
await ok('9.5: sin paréntesis anidados y con la sigla CAE en mayúsculas', () => {
  assert.ok(!/\(costo anual equivalente \(cae\)\)/i.test(tm)); assert.ok(tm.includes('(Costo Anual Equivalente, CAE)'));
  const Q = menor(); Q.g.altJust = ''; assert.ok(!/\([^()]*\([^()]*\)\)/.test(AG.altJustGen(Q).split('\n')[0]) && !/\(cae\)/.test(AG.altJustGen(Q)));
});
await ok('carpeta BIP: los condicionales que no corresponden quedan "No aplica" aunque se marquen todos', async () => {
  const Q = menor(); S31.docs(Q).forEach(([k]) => S31.marcarDoc(Q, k, 'ok', 1)); let t = await word(Q);
  for (const d of [BNUP, VIALIDAD]) assert.equal(estadoBip(t, d), 'No aplica', d);
  assert.equal(estadoBip(t, 'Presupuesto detallado'), 'Adjunto');
  assert.equal(S31.estadoDoc(Q, 'sbn').st, 'na');
  S31.marcarDoc(Q, 'bnup', 'ok'); assert.equal(S31.estadoDoc(Q, 'bnup').st, 'ok', 'lo marcado fila por fila manda');
  assert.equal(estadoBip(tm, 'Presupuesto detallado'), 'Pendiente');
});
await ok('carpeta BIP: si corresponden al proyecto, los condicionales no se descartan', () => {
  const Q = menor(); Q.claves.terreno = 'bnup'; Q.g.partidas = [['Reposición de calzada', 'obras_civiles', 1000], ['Áreas verdes y riego', 'obras_civiles', 1000]];
  for (const k of ['bnup', 'vialidad', 'sbn']) assert.equal(S31.estadoDoc(Q, k).st, 'pend', k);
  const Z = menor(); Z.claves.terreno = ''; assert.equal(S31.estadoDoc(Z, 'bnup').st, 'pend', 'sin dato del terreno queda pendiente');
});
await ok('las mismas correcciones valen en las vías (FRIL)', async () => {
  const Q = menor(), V = ctx.PerfilaV; Q.claves.fondo = Q.meta.fuente = 'FRIL'; Q.g = null; Q.v = Object.assign(V.nuevoV('fril', 'fril-cancha'), { via: 'fril', tip: 'fril-cancha', cant: 800, benefDir: 5000, terreno: 'propio' });
  Q.ev.cat.forEach((r) => { r[6] = { v: 500, o: 'est' }; }); Q.v.justificacion = Q.textos.politica;
  const t = await word(Q), f = OF.fraseCero(OF.calc(Q));
  assert.ok(f && seccion(t, 'Justificación').includes(f)); assert.ok(seccion(t, 'Catastro del entorno del proyecto').includes(f)); assert.ok(seccion(t, 'Oferta actual y proyectada').includes(f));
  assert.ok(!/se (requiere|necesita)n?(\s+y)?\s*\.|estimación referencial| es (los|las) /i.test(t));
});
await ok('estas correcciones no cambian el cálculo económico', () => assert.equal(JSON.stringify(G2.calc(PM)), calcM));
// Varios puntos de intervención en un proyecto menor a 5.000 UTM: tablas de recintos y nota por predio; con un punto no aparece nada.
const s31 = () => { const Q = proyecto(); Q.meta.fuente = Q.claves.fondo = ctx.PerfilaS31.FONDO; ctx.PerfilaS31.asegurar(Q); Object.assign(Q.claves, { direccion: 'Calle Uno 100', rol: '1234-5', supTerreno: 1500 }); return Q; };
await ok('multi-punto: Tabla 1, terreno y localización listan los recintos y la carpeta BIP pide antecedentes por predio', async () => {
  const Q = s31();
  Object.assign(Q.claves, { p1Nom: 'Multicancha Uno', p1Uv: 'X1', puntos: [{ id: 'p2', nom: 'Plaza Dos', dir: 'Calle Dos 200', rol: '1234-6', sup: 900, ten: 'bnup', uv: 'X2', zona: 'ZH-2 (Zona mixta)' }, { id: 'p3', nom: 'Sede Tres', dir: 'Calle Tres 300', rol: '1234-7', sup: 400, ten: 'fiscal', uv: 'X2' }] });
  Q.g.terreno = ctx.PerfilaPuntos.textoTerreno(Q);
  Q.g.partidas = [['Cancha', 'obras_civiles', 100000000, 'si', 'p1'], ['Plaza', 'obras_civiles', 50000000, 'no', 'p2']];
  const w = await word(Q);
  assert.equal((w.match(/Tenencia\n/g) || []).length, 3, 'la tabla de recintos va en 3 lugares');
  assert.equal((w.match(/Plaza Dos\n/g) || []).length, 4, 'tres tablas de recintos y la de inversión');
  assert.ok(/El proyecto interviene 3 recintos/.test(w), 'el conteo del catastro no debe tocar el número de recintos del proyecto');
  assert.ok(/La iniciativa interviene 3 recintos/.test(w));
  for (const t of ['dominio vigente', 'Certificado de hipotecas', 'Informaciones Previas \\(CIP\\)']) assert.ok(new RegExp(t + '[^\\n]*Adjuntar por cada uno de los 3 predios intervenidos \\(P1, P2 y P3\\)').test(w), 'falta la nota en ' + t);
  assert.ok(/Inversión por recinto/.test(w));
  assert.equal(ctx.PerfilaS31.estadoDoc(Q, 'bnup').st, 'pend', 'basta un BNUP para que el certificado aplique');
  assert.ok(!/undefined|\[object/.test(w));
});
await ok('multi-punto: con un solo punto el Word no cambia', async () => {
  const Q = s31(), w = await word(Q);
  assert.ok(!/Tenencia\n|predios intervenidos|Inversión por recinto|Certificado de hipotecas, gravámenes y prohibiciones\. /.test(w));
  assert.equal(await word(Object.assign(s31(), { claves: Object.assign(s31().claves, { puntos: [] }) })), w);
});

// Coherencia que revisa el analista del GORE (coheren.js): árbol de objetivos, proceso, tabla de alternativas, clima y remisiones.
const CO = ctx.PerfilaCoh;
await ok('cada fin y cada medio responde a su propio efecto y causa', async () => {
  const c = [{ t: 'Infraestructura deteriorada, con vida útil cumplida o con daños' }, { t: 'Bajo nivel de práctica de actividad física y deportiva' }];
  // Fines corridos en una posición, como llegaron a un Word real.
  const e = [{ t: 'Mayores costos de mantención y riesgos para usuarios y funcionarios', f: 'Disminución del sedentarismo y la obesidad' }, { t: 'Aumento del sedentarismo, el sobrepeso y la obesidad', f: 'Mayores costos de mantención y riesgos' }];
  const P = menor(); P.problema = Object.assign({}, P.problema, { causas: c.map((x) => x.t).join('\n'), efectos: e.map((x) => x.t).join('\n'), det: { c, e } });
  const f = Array.from(CO.fines(P)), m = Array.from(CO.medios(P));
  assert.equal(f.length, 2); assert.equal(m.length, 2);
  assert.match(f[0], /costo|mantenci/i); assert.match(f[1], /sedentarismo|obesidad/i);
  assert.doesNotMatch(f.join('|'), /^(Mayores costos|Aumento del sed)|\|(Mayores costos|Aumento del sed)/);
  assert.doesNotMatch(m.join('|'), /deteriorad|^Bajo|\|Bajo/i);
});
await ok('un mejoramiento no se describe como obra nueva', () => {
  const P = menor(); P.g.nuevo = false; P.meta.nombre = 'Mejoramiento multicancha de prueba';
  assert.doesNotMatch(CO.textoProceso('La alternativa 1 consiste en la construcción de nueva infraestructura.', P), /construcción de nueva infraestructura/);
});
await ok('la tabla de alternativas resume la descripción sin indicadores ni clima', () => {
  const P = menor(), largo = 'La alternativa 1 considera el retiro del pavimento, una carpeta de hormigón y equipamiento deportivo nuevo, con una inversión total de $110.450.770. ' + 'Las obras incluyen demarcación, graderías y cierre perimetral. '.repeat(12) + 'El VAC es de $57.641.135 y se selecciona por su menor costo.\n\nEl proyecto es neutro respecto de la mitigación de emisiones y la adaptación al cambio climático.';
  const d = CO.descCorta(largo, P, 0);
  assert.ok(d.length > 40 && d.length <= 430, 'largo ' + d.length); assert.match(d, /nuevo\. Las obras/); assert.doesNotMatch(d, /VAC|inversión total|se selecciona|cambio climático|emisiones/);
});
await ok('las remisiones a otra sección apuntan al tema correcto y las demás no se tocan', () => {
  const s = 'La demanda, la oferta y el déficit se detallan en "2.2. Política sectorial".';
  const idx = [{ n: 'politica sectorial', full: '2.2. Política sectorial' }, { n: 'oferta demanda y deficit', full: '7. Oferta, demanda y déficit' }];
  assert.match(CO.refsTema(s, idx), /"7\. Oferta, demanda y déficit"/);
  const o = 'La iniciativa responde a la "2.2. Política sectorial" del deporte.'; assert.equal(CO.refsTema(o, idx), o);
});
await ok('el Word no trae instrucciones, afirmaciones sin respaldo ni la cobertura 0,0% de la oferta', async () => {
  const V = ctx.PerfilaV, Q = menor(); Q.claves.fondo = Q.meta.fuente = 'FRIL'; Q.g = null; Q.v = Object.assign(V.nuevoV('fril', 'fril-cancha'), { via: 'fril', tip: 'fril-cancha', cant: 800, benefDir: 5000, terreno: 'propio' });
  for (const P of [proyecto(), menor(), Q]) { const w = await word(P);
    assert.doesNotMatch(w, /cubre solo el 0,0%|ya operan cerca de su capacidad|debe indicar si|Este tamaño cubre el déficit|Indicador \(SAE 2024\)/); }
});

await ok('avisa superficie del presupuesto mayor que el terreno, en todas las vías', () => {
  const V = ctx.PerfilaV, it = [['2.2', 'Escarpe y limpieza de terreno', 'm2', 963, 6850, 6596550, ''], ['3', 'Pintura de muros', 'm2', 2000, 1, 2000, ''], ['4', 'Cierre', 'Ml', 5000, 1, 5000, '']];
  const via = menor(); via.claves.fondo = via.meta.fuente = 'FRIL'; via.g = null; via.v = Object.assign(V.nuevoV('fril-cancha'), { cant: 800, benefDir: 5000, terreno: 'propio' });
  for (const [P, obs] of [[menor(), (x) => G2.observaciones(x, G2.calc(x))], [via, (x) => V.observaciones(x, V.calc(x))]]) {
    const hay = () => obs(P).filter((o) => /superficie del terreno/.test(o.t));
    P.pptoDet = { items: it, gg: 0.25, total: 1e8 }; P.claves.supTerreno = 890;
    assert.equal(hay().length, 1); assert.match(hay()[0].t, /890 m².*Escarpe.*963 m²/);
    P.claves.supTerreno = 970; assert.equal(hay().length, 0, 'muros y cierres no cuentan'); P.claves.supTerreno = ''; assert.equal(hay().length, 0);
  }
});
await ok('avisa los recintos de la base que faltan en el catastro', () => {
  const P = menor(); P.claves.ubic = [-33.6, -70.6]; P.ev.cat = [['Cancha A', 'Multicancha', '', 380, '', [-33.6, -70.597]]];
  const b = (id, lat, lon, nombre) => ({ id, lat, lon, nombre });
  const L = Array.from(CO.faltantes(P, [b('1', -33.6, -70.597, 'Cancha A'), b('2', -33.601, -70.6, 'Cancha B'), b('3', -33.62, -70.6, 'Lejana'), b('4', -33.60101, -70.6, 'Duplicada'), b('5', -33.6, -70.6018, 'Cancha A')]));
  assert.deepEqual(L.map((x) => x.n), ['Cancha B', 'Cancha A'], 'otro recinto con el mismo nombre, en otro lugar, también falta'); L.length = 1;
  CO.setFaltan(P, L); assert.ok(G2.observaciones(P, G2.calc(P)).some((o) => o.fix === 'cat' && /Hay 1 recinto cercano que no está en tu tabla/.test(o.t)));
  // una fila quitada por el formulador y el recinto del propio proyecto tampoco se vuelven a avisar
  P.claves.catRev = ['@-33.601,-70.6']; assert.equal(CO.faltantes(P, [b('2', -33.601, -70.6, 'Cancha B')]).length, 0); delete P.claves.catRev;
  P.claves.catProy = { id: '2', n: 'Cancha B', p: [-33.601, -70.6] }; assert.equal(CO.faltantes(P, [b('2', -33.601, -70.6, 'Cancha B')]).length, 0);
  CO.setFaltan(P, []); assert.ok(G2.observaciones(P, G2.calc(P)).some((o) => /^El punto del proyecto.*111 m de "Cancha B"/.test(o.t)));
  assert.equal(CO.redistancia(P, [-33.6, -70.6], [-33.601, -70.6]), 0, 'una distancia escrita a mano no se toca');
  P.ev.cat[0][3] = 278; assert.equal(CO.redistancia(P, [-33.6, -70.6], [-33.601, -70.6]), 1); assert.equal(P.ev.cat[0][3], 299);
  P.claves.catRev = ['2']; delete P.claves.catProy; assert.equal(CO.faltantes(P, [b('2', -33.601, -70.6, 'Cancha B')]).length, 0);
});
await ok('dos recintos distintos a la misma distancia del proyecto no se confunden; el mismo repetido se une', () => {
  const x = (id, lat, lon, fuente = 'osm') => ({ id, lat, lon, tipo: 'pitch', nombre: '', fuente });
  assert.deepEqual(Array.from(CO.sinRepetir([x('a', -33.62079, -70.60571), x('b', -33.62079, -70.60527), x('c', -33.6208, -70.60571), x('d', -33.6209, -70.60571, 'ov'), x('b', 0, 0)]), (y) => y.id), ['a', 'b']);
});
await ok('cambiar el año base actualiza los textos que lo citan y deja lo demás', () => {
  assert.equal(CO.textoBase('En el año base (2026) la demanda es 10. El horizonte es 2027-2036. El Censo 2024 y el PLADECO 2026 siguen vigentes.', 2026, 2027, 10),
    'En el año base (2027) la demanda es 10. El horizonte es 2028-2037. El Censo 2024 y el PLADECO 2026 siguen vigentes.');
});
await ok('avisa si el horizonte parte antes de terminar la obra, y cambiar el año base no altera VAC ni CAE', () => {
  const P = menor(); P.gantt = [['Licitación', 1, 3], ['Ejecución de obras', 4, 9], ['Recepción', 10, 11]]; P.crono = { inicio: '2027-03' }; P.g.base = 2026;
  assert.equal(CO.anioOperacion(P), 2028); const c0 = G2.calc(P);
  assert.ok(G2.observaciones(P, c0).some((o) => /^El año base debería ser 2027, no 2026/.test(o.t) && o.fix === 'base' && o.anio === 2027));
  P.g.base = 2027; const c1 = G2.calc(P); assert.ok(!G2.observaciones(P, c1).some((o) => /^El año base/.test(o.t)));
  assert.deepEqual(Array.from(c1.alts, (a) => [a.vac, a.cae]), Array.from(c0.alts, (a) => [a.vac, a.cae]));
});
await ok('el uso de suelo del texto coincide con la zona del plan regulador', () => {
  const t = 'El terreno es municipal. El uso de suelo deportivo y de área verde que el Plan Regulador Comunal (PRC) asigna al predio permite el mejoramiento sin modificación normativa.';
  const r = CO.usoSuelo(t, { cod: 'H4', uso: 'equipamiento deportivo', ok: true });
  assert.match(r, /^El terreno es municipal\. El predio se emplaza en la zona H4 .*equipamiento deportivo/); assert.doesNotMatch(r, /área verde/);
  assert.equal(CO.usoSuelo(t, null), t);
});
await ok('el anexo del presupuesto está en el índice y no repite el resumen', async () => {
  const P = menor(); P.g.partidas = [['Obras', 'obras_civiles', 110450770]]; P.g.gg = 25;
  P.pptoDet = { items: [['1.1', 'Faenas', 'Gl', 1, 74252618, 74252618, '1 OBRAS']], gg: 0.25, total: 110450770 };
  const w = await word(P); assert.equal((w.match(/Anexo: presupuesto detallado por partida/g) || []).length, 2); assert.equal((w.match(/Resumen del presupuesto \//g) || []).length, 1);
});

await ok('regenerar una sección entrega texto aunque la IA marque datos faltantes, en todas las vías', async () => {
  const A = ctx.PerfilaAg, V = ctx.PerfilaV, obs = [{ t: 'Volver a redactar la sección completa.', sug: '' }];
  const S = menor(), via = (tip) => { const P = JSON.parse(JSON.stringify(menor())); delete P.g; delete P.s31; P.v = V.nuevoV(tip); return P; };
  const casos = [[S, 'g.alts.1.desc'], ...['fril', 'c33', 'f8'].map((v) => Object.values(V.TIPOS || {}).find((t) => t.via === v)).filter(Boolean).map((t) => [via(t.id), 'v.alt2.desc'])];
  assert.ok(casos.length > 1, 'faltan vías que probar');
  for (const [P, k] of casos) {
    let pr = '';
    const t = await A.redactor(async (p) => { pr = p; return { text: 'La alternativa 2 repone por completo el recinto existente, con [DATO PENDIENTE: partidas]. Su materialidad es [DATO PENDIENTE: material].' }; }, P, G, k, obs, { obligatoria: 1 });
    assert.equal(t, 'La alternativa 2 repone por completo el recinto existente.', k);
    assert.match(pr, /ALTERNATIVA QUE DEBES DESCRIBIR: \{"alternativa":2/); assert.match(pr, /un solo párrafo de 60 a 110 palabras/);
    assert.equal(P.revNotas[k].length, 2, 'lo que falta queda en la hoja de revisión interna');
  }
});
console.log(`\n${n} pruebas OK`);
