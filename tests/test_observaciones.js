// tests/test_observaciones.js — módulo Observaciones GORE (node tests/test_observaciones.js).
// Lectura de DOCX y texto, agentes con IA simulada, aprobación y reapertura, plazo según la vía, minuta en Word,
// y que toda corrección aprobada llegue al Word en las seis vías.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import * as T from '../core/textos.js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
let n = 0;
const ok = async (nombre, fn) => { await fn(); n++; console.log('  ✓', nombre); };

const ctx = { console, Math, Date, JSON, Object, Array, String, Number, RegExp, Set, Map, Uint8Array, Uint16Array, ArrayBuffer, DataView, TextEncoder, TextDecoder, setTimeout, clearTimeout, Promise, Error, TypeError, Symbol, Buffer, Blob, URL, atob, btoa, structuredClone, queueMicrotask, Intl, isFinite, isNaN, parseFloat, parseInt };
ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx; ctx.PerfilaTxt = T;
vm.createContext(ctx);
for (const f of ['docx.js', 'crecim.js', 'limpieza.js', 'respaldo.js', 'coheren.js', 'fund.js', 'saludbd.js', 'salud.js', 'aps.js', 'gen.js', 'viascfg.js', 'prof.js', 'oferta.js', 'demdep.js', 'gen2.js', 'gen3.js', 's31.js', 'territorio.js', 'agentes.js', 'figs.js', 'xlsx.mini.min.js', 'obsvias.js', 'observaciones.js'])
  vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
ctx.PerfilaG2.setCat(JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8')));
const O = ctx.PerfilaObs, D = ctx.docx, SAR = ctx.PreinvGen, G2 = ctx.PerfilaG2, V = ctx.PerfilaV;
const igual = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);
const motor = (P) => { const M = V.esVia(P) ? V : G2.esGen(P) ? G2 : null; return M ? Object.assign({}, SAR, { calc: M.calc, observaciones: M.observaciones, generar: M.generar }) : SAR; };
const CFB = ctx.XLSX.CFB;
const word = async (doc) => O.leerDocx(await D.Packer.toBuffer(doc), CFB).texto;

function base() {
  const P = SAR.nuevo(); P.claves = SAR.clavesVacias(); P.meta.nombre = 'Mejoramiento multicancha Villa Prueba'; P.meta.comuna = P.claves.comuna = 'Temuco';
  P.problema = { central: 'Los vecinos de Villa Prueba tienen acceso restringido al deporte.', causas: 'Superficie de juego deteriorada\nIluminación insuficiente', efectos: 'Menor práctica deportiva\nUso inseguro del recinto' };
  P.objetivos = { general: 'Mejorar el acceso al deporte en Villa Prueba.', especificos: 'Renovar la superficie\nMejorar la iluminación' };
  return P;
}
function via(tip) { const P = base(); P.v = V.nuevoV(tip); P.tipologia = P.claves.tipo = 'v:' + tip; Object.assign(P.v, { lugar: 'Villa Prueba', benefDir: 1200, benefInd: 9000, montoEst: 90000000, cant: 1, partidas: [['Obras civiles', 'gl', 1, 9e7]] }); if (V.conAlts(V.tipo(tip).kind)) { P.v.alt1 = { nombre: 'Mejorar', inv: 9e7, mant: 1e6, desc: '' }; P.v.alt2 = { nombre: 'Reponer', inv: 12e7, mant: 1e6, desc: '' }; } return P; }
function gen() { const P = base(); P.claves.tipo = P.tipologia = 'deporte'; P.g = G2.nuevoG('deporte'); Object.assign(P.g, { pobObj: 5000, pobRef: 9000, lugar: 'Villa Prueba' }); P.g.alts.forEach((a, i) => Object.assign(a, { obra: 1e8 * (i + 1), mant: 1e6 })); return P; }
const VIAS = { 'FRIL': () => via('fril-cancha'), 'Circular 33 conservación': () => via('c33-cons'), 'Circular 33 emergencia': () => via('c33-emerg'), 'Circular 33 vehículo': () => via('c33-veh'), 'Circular 33 estudio': () => via('c33-est'), 'FNDR 8%': () => via('f8-deporte'), 'SNI genérico': gen,
  'menor a 5.000 UTM': () => { const P = gen(); P.claves.fondo = P.meta.fuente = 'FNDR, proyecto menor a 5.000 UTM'; return P; }, 'SAR': () => { const P = base(); P.claves.tipo = P.tipologia = 'sar'; return P; } };
// Llena todas las secciones con un texto reconocible.
function llena(P) { O.secciones(P).forEach(([k], i) => { if (k === 'meta.nombre' || /^problema|^objetivos/.test(k)) return; O.escribe(P, k, `La sección número ${i + 1} describe el recinto de Villa Prueba. Su contenido original se mantiene sin cambios.`); }); return P; }

console.log('\n=== Observaciones GORE ===');
await ok('separa sin IA un oficio numerado, sin el saludo ni la firma', () => {
  const L = O.separar(gen(), 'Junto con saludar, se informan las siguientes observaciones:\n\n1. En el capítulo 7.1 el número de beneficiarios no coincide\ncon el capítulo 9.4.\n2) Falta adjuntar el certificado de dominio vigente, el presentado está vencido.\n3. Corregir la redacción del objetivo general.\n\nSaluda atentamente a usted,\nMaría Pérez');
  assert.equal(L.length, 3);
  assert.ok(/9\.4\.$/.test(L[0].texto), L[0].texto);
  igual(L.map((x) => [x.tipo, x.cap, x.res]), [['OT', '7.1', 'ia'], ['FI', 'Carpeta BIP', 'insumo'], ['OT', '', 'ia']]);
  igual(L[2].campos, ['objetivos.general']);
});
await ok('lee un DOCX: párrafos, celdas y los comentarios del analista con el texto comentado', async () => {
  const doc = new D.Document({ comments: { children: [{ id: 0, author: 'Analista GORE', date: new Date(), children: [new D.Paragraph('Actualizar esta cifra al Censo 2024 & citar la fuente.')] }] },
    sections: [{ children: [new D.Paragraph({ children: [new D.CommentRangeStart(0), new D.TextRun('La población es de 1.100 personas.'), new D.CommentRangeEnd(0), new D.TextRun({ children: [new D.CommentReference(0)] })] }), new D.Table({ rows: [new D.TableRow({ children: ['Uno', 'Dos'].map((t) => new D.TableCell({ children: [new D.Paragraph(t)] })) })] })] }] });
  const F = O.leerDocx(await D.Packer.toBuffer(doc), CFB);
  assert.ok(F.texto.includes('La población es de 1.100 personas.') && /Uno \| Dos/.test(F.texto), F.texto);
  igual(F.comentarios, [{ autor: 'Analista GORE', texto: 'Actualizar esta cifra al Censo 2024 & citar la fuente.', sobre: 'La población es de 1.100 personas.' }]);
  assert.equal(O.sinIA(gen(), F).length, 1);
  assert.throws(() => O.leerDocx(Buffer.from('no es un word'), CFB), /no es un Word/);
});
await ok('rechaza archivos de otro tipo, .doc antiguo y PDF sobre el límite', async () => {
  const f = (name, size, t = '') => ({ name, size, arrayBuffer: async () => new TextEncoder().encode(t).buffer });
  await assert.rejects(O.leerArchivo(f('a.xlsx', 10)), /PDF o DOCX/);
  await assert.rejects(O.leerArchivo(f('a.doc', 10)), /\.docx/);
  await assert.rejects(O.leerArchivo(f('a.pdf', 5e6)), /3 MB/);
  await assert.rejects(O.leerArchivo(f('a.pdf', 5, 'hola')), /no es un PDF/);
  assert.equal((await O.leerArchivo(f('a.pdf', 9, '%PDF-1.7x'))).pdf, btoa('%PDF-1.7x'));
});
await ok('Parser: valida lo que devuelve la IA y avisa si el texto no está en el oficio', async () => {
  const P = llena(gen()), fu = 'En la sección 7.1 aclarar la oferta disponible del recinto.';
  const L = await O.parser(async (p, op) => { assert.equal(op.tarea, 'auditor'); assert.ok(p.includes(fu)); return { text: 'Aquí va:\n[{"tipo":"OT","seccion":"7.1","texto":"' + fu + '","resolucion":"ia","campos":["g.ofertaDesc","no.existe"]},{"tipo":"XX","seccion":"","texto":"Presentar estudio de tránsito aprobado por la autoridad","resolucion":"insumo","campos":[]}]' }; }, P, { tipo: 'texto', texto: fu });
  igual(L[0].campos, ['g.ofertaDesc']); assert.equal(L[0].revisar, ''); assert.ok(L[1].revisar); assert.ok(['FI', 'OT'].includes(L[1].tipo));
  await assert.rejects(O.parser(async () => ({ text: 'no pude' }), P, { tipo: 'texto', texto: fu }), /legible/);
});
await ok('cada vía avisa los términos de otra, reconoce sus propios antecedentes y describe a su revisor', () => {
  const OV = ctx.PerfilaObsVia, f = VIAS['FRIL'](), c = VIAS['Circular 33 conservación'](), s = gen(), e = VIAS['FNDR 8%']();
  igual(OV.ajenos(f, 'La iniciativa cuenta con ficha IDI y RATE.', ''), ['el RATE', 'la ficha IDI']);
  igual(OV.ajenos(c, 'Se actualizó la ficha IDI.', ''), []); igual(OV.ajenos(s, 'Obtuvo el RATE. Se rige por la Circular 33.', ''), ['la Circular 33']);
  igual(OV.ajenos(f, 'La iniciativa está exenta del RATE.', ''), []); igual(OV.ajenos(e, 'El CAE es menor.', 'Explicar el CAE.'), []);
  const D = V.docsDe(f).map(([k, t]) => ({ k, t, st: 'pend' }));
  assert.equal(OV.docDe(D, 'Falta el oficio conductor firmado por el alcalde.').k, 'oficio'); assert.equal(OV.docDe([{ k: 'v', t: 'Oficio de visación MINSAL' }], 'Falta el oficio conductor.'), null); assert.equal(O.clasifica(e, 'Falta adjuntar el certificado de personalidad jurídica.').cap, 'Carpeta del concurso');
  assert.equal(OV.docDe(D, 'Corregir la redacción del capítulo 3.'), null);
  igual([f, c, s, e].map((p) => OV.idDe(p)), ['fril', 'c33', 'sni', 'f8']);
});
await ok('plazo por vía: 60 días hábiles en el SNI (NIP 2026), 120 corridos solo donde lo fija el instructivo, y sin inventarlo en las demás', () => {
  const s = O.nuevaRonda(gen()); igual([s.plazo, s.habil], [60, true]);
  s.oficio = '2026-12-01'; const z = O.plazo(s, '2026-12-01'); assert.equal(z.quedan, 60); assert.equal(z.vence, '2027-02-26');
  for (const v of ['FRIL', 'Circular 33 conservación', 'FNDR 8%']) { const r = O.nuevaRonda(VIAS[v]()); r.oficio = '2026-12-01'; assert.equal(r.plazo, 0, v); assert.equal(O.plazo(r, '2026-12-10'), null, v); }
  const rm = VIAS['menor a 5.000 UTM'](); rm.claves.region = rm.meta.region = 'Metropolitana de Santiago'; const R = O.nuevaRonda(rm); assert.equal(R.plazo, 120); assert.equal(R.habil, false); assert.equal(O.plazo(R, '2026-12-22'), null); R.oficio = '2026-12-01';
  igual(O.plazo(R, '2026-12-22'), { total: 120, habil: false, quedan: 99, usados: 21, vence: '2027-03-31' });
  assert.equal(O.plazo(R, '2027-04-02').quedan, -2);
});

const ORIG = 'Su contenido original se mantiene sin cambios.';
for (const [nom, crea] of Object.entries(VIAS)) await ok(`${nom}: cada sección corregida y aprobada llega al Word`, async () => {
  const P = llena(crea()), eng = motor(P), S = O.secciones(P), falta = [], marca = (i) => `Zafiro${String.fromCharCode(65 + (i % 26))}${i} aprobado`;
  S.forEach(([k], i) => {
    const o = { estado: 'propuesta', campos: [k], prop: { cambios: [{ k, buscar: '', reemplazo: marca(i) }], respuesta: 'Se corrigió.' } };
    if (['meta.nombre', 'problema.central', 'objetivos.general'].includes(k)) o.prop.cambios[0].buscar = String(k.split('.').reduce((a, x) => a[x], P));
    assert.ok(O.aprobar(P, o).ok, k);
  });
  const t = (await word(eng.buildDoc(P, D, {}).doc)).toLowerCase();
  S.forEach(([k, nomb], i) => { if (!t.includes(marca(i).toLowerCase())) falta.push(k + ' (' + nomb + ')'); });
  assert.deepEqual(falta, []);
});

const obs = (P, x) => O.agrega(O.nuevaRonda(P), [Object.assign({ tipo: 'OT', cap: '7.1', texto: 'Precisar el estado del recinto.', res: 'ia', campos: ['g.ofertaDesc'] }, x)])[0];
const ia = (c, r = { cumple: true, detalle: 'Responde lo pedido.' }) => async (p, op) => ({ text: JSON.stringify(op.tarea === 'corregir' ? c : r) });
await ok('Corrector y Revisor: proponen sin tocar el estudio; aprobar cambia solo el fragmento', async () => {
  const P = llena(gen()), eng = motor(P), o = obs(P), otras = () => JSON.stringify(O.secciones(P).filter(([k]) => k !== 'g.ofertaDesc').map(([k]) => k.split('.').reduce((a, x) => a[x], P))), a = P.g.ofertaDesc, ot = otras();
  await O.subsanar(ia({ cambios: [{ campo: 'g.ofertaDesc', buscar: ORIG, reemplazo: 'El recinto se encuentra en estado regular.' }], respuesta: 'Se precisó el estado del recinto en la oferta.', falta: '' }), P, eng, o);
  assert.equal(o.estado, 'propuesta'); assert.equal(P.g.ofertaDesc, a); assert.equal(o.prop.qa.cumple, true, JSON.stringify(o.prop.qa));
  assert.ok(O.aprobar(P, o).ok); assert.equal(P.g.ofertaDesc, a.replace(ORIG, 'El recinto se encuentra en estado regular.')); assert.equal(otras(), ot);
  assert.equal(P.edit['g.ofertaDesc'], 1); assert.equal(O.pendientes(P), 0);
  assert.equal(O.reabrir(P, o).revertido, true); assert.equal(P.g.ofertaDesc, a); assert.equal(o.estado, 'propuesta');
  O.aprobar(P, o); P.g.ofertaDesc = 'Otro texto.'; assert.equal(O.reabrir(P, o).revertido, false); assert.equal(P.g.ofertaDesc, 'Otro texto.');
});
await ok('el Corrector no puede cambiar otra sección ni citar un texto que no existe', async () => {
  const P = llena(gen()), eng = motor(P), o = obs(P);
  await O.subsanar(ia({ cambios: [{ campo: 'g.terreno', buscar: '', reemplazo: 'Otro.' }, { campo: 'g.ofertaDesc', buscar: '', reemplazo: 'Párrafo nuevo.' }], respuesta: 'Se agregó un párrafo.', falta: '' }), P, eng, o);
  igual(o.prop.cambios.map((c) => c.k), ['g.ofertaDesc']); assert.equal(o.prop.qa.cumple, false); assert.ok(/Localización|Terreno/i.test(o.prop.qa.det.join()));
  await assert.rejects(O.subsanar(ia({ cambios: [{ campo: 'g.ofertaDesc', buscar: 'Texto que nadie escribió.', reemplazo: 'x' }], respuesta: 'r' }), P, eng, obs(P)), /no está en/);
});
await ok('Revisor: marca cifras sin respaldo, datos pendientes y documentos prometidos', async () => {
  const P = llena(gen()), eng = motor(P), o = obs(P);
  await O.subsanar(ia({ cambios: [{ campo: 'g.ofertaDesc', buscar: '', reemplazo: 'Atiende a 5.000 personas y recibe 7.777 visitas. [DATO PENDIENTE: aforo]' }], respuesta: 'Se adjunta el registro.', falta: '' }), P, eng, o);
  const d = o.prop.qa.det.join(' '); assert.equal(o.prop.qa.cumple, false); assert.ok(/7\.777/.test(d) && !/5\.000/.test(d) && /pendiente/.test(d) && /adjunta/.test(d), d);
});
await ok('si falta un dato del formulador, la observación pasa a "Requiere insumo" y se cierra a mano', async () => {
  const P = llena(gen()), o = obs(P);
  await O.subsanar(ia({ cambios: [], respuesta: '', falta: 'certificado de dominio' }), P, motor(P), o);
  igual([o.estado, o.res, o.falta], ['insumo', 'insumo', 'certificado de dominio']);
  assert.equal(O.resolverManual(o, ' ').ok, false); assert.ok(O.resolverManual(o, 'Se adjunta el certificado.').ok); assert.equal(o.estado, 'aprobada');
});
await ok('dos propuestas sobre el mismo fragmento: la segunda avisa y no pisa a la primera', () => {
  const P = llena(gen()), mk = (r) => ({ estado: 'propuesta', campos: ['g.ofertaDesc'], prop: { cambios: [{ k: 'g.ofertaDesc', buscar: ORIG, reemplazo: r }], respuesta: 'ok' } });
  assert.ok(O.aprobar(P, mk('Primera.')).ok); const t = P.g.ofertaDesc, r = O.aprobar(P, mk('Segunda.')); assert.ok(!r.ok && /Reintentar/.test(r.error)); assert.equal(P.g.ofertaDesc, t);
});
await ok('al cambiar una causa se conserva su desarrollo', () => {
  const P = gen(); P.problema.det = { c: [{ t: 'Iluminación insuficiente', d: 'Hay luminarias apagadas.' }], e: [] };
  assert.ok(O.secciones(P).some(([k]) => k === 'problema.det.c.0.d')); O.escribe(P, 'problema.causas', 'Superficie de juego deteriorada\nIluminación nocturna insuficiente'); assert.equal(P.problema.det.c[0].t, 'Iluminación nocturna insuficiente');
});
await ok('diferencia por palabras: reconstruye el antes y el después', () => {
  const a = 'Son 1.100 personas en total.', b = 'Son 1.200 personas en el sector.', x = O.diff(a, b), j = (t) => x.filter((y) => y[0] === '=' || y[0] === t).map((y) => y[1]).join('');
  assert.equal(j('-'), a); assert.equal(j('+'), b); assert.ok(x.some((y) => y[0] === '-' && y[1].includes('1.100')));
});
await ok('minuta: encabezado, seis columnas y solo respuestas aprobadas', async () => {
  const P = llena(gen()); P.meta.idi = '40012345-0'; const o = obs(P), R = O.ultima(P); R.oficio = '2026-12-01';
  o.prop = { cambios: [{ k: 'g.ofertaDesc', buscar: ORIG, reemplazo: 'Nuevo.' }], respuesta: 'Se precisó el estado.' }; O.aprobar(P, o);
  const [p2] = O.agrega(R, [{ tipo: 'FI', cap: 'Carpeta BIP', texto: 'Falta el plano.', res: 'insumo' }]); p2.borr = 'Borrador privado'; assert.equal(p2.id, 'OBS-02');
  const t = await word(O.minuta(P, R, D, { hoy: '2026-12-22', via: 'SNI' }));
  for (const x of ['Mejoramiento multicancha', '40012345-0', '01-12-2026', '22-12-2026', 'N° | Tipo | Observación del analista | Respuesta / Corrección realizada | Sección modificada | Estado', 'Se precisó el estado.', 'Subsanada', 'Falta el plano.', 'Pendiente']) assert.ok(t.includes(x), 'falta: ' + x + '\n' + t);
  assert.ok(!t.includes('Borrador privado'));
});
console.log(`\n${n} pruebas OK\n`);
