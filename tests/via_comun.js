// tests/via_comun.js — apoyo de las pruebas por vía (tests/test_via_*.js). No es una prueba.
// Carga los módulos de la app en un contexto aislado, arma proyectos ficticios y lee el Word que sale.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import zlib from 'zlib';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import * as T from '../core/textos.js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
export const ctx = { console, Math, Date, JSON, Object, Array, String, Number, RegExp, Set, Map, WeakMap, Uint8Array, Uint16Array, ArrayBuffer, DataView, TextEncoder, TextDecoder, setTimeout, clearTimeout, Promise, Error, TypeError, Symbol, Buffer, atob, btoa, Blob, URL, structuredClone, queueMicrotask, Intl, isFinite, isNaN, parseFloat, parseInt };
ctx.globalThis = ctx; ctx.window = ctx; ctx.self = ctx; ctx.PerfilaTxt = T;
vm.createContext(ctx);
for (const f of ['docx.js', 'crecim.js', 'limpieza.js', 'respaldo.js', 'coheren.js', 'fund.js', 'saludbd.js', 'salud.js', 'analistab.js', 'analisis.js', 'cierre.js', 'admis.js', 'aps.js', 'gen.js', 'puntos.js', 'prc.js', 'viascfg.js', 'prof.js', 'oferta.js', 'demdep.js', 'demfte.js', 'calidad.js', 'gen2.js', 'gen3.js', 's31.js', 'territorio.js', 'guias.js', 'agentes.js', 'ppto.js', 'xlsx.mini.min.js', 'planillas.js', 'obsvias.js', 'observaciones.js'])
  vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
ctx.PerfilaG2.setCat(JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8')));
ctx.PerfilaVia.setBases8(JSON.parse(fs.readFileSync(path.join(APP, '../core/modalidades/fndr_8_regiones.json'), 'utf8')));
ctx.PerfilaTerr.setERD(JSON.parse(fs.readFileSync(path.join(APP, 'territorio/erd_regiones.json'), 'utf8')));
export const G = ctx.PreinvGen, G2 = ctx.PerfilaG2, V = ctx.PerfilaV;

let n = 0;
export const ok = async (nombre, fn) => { await fn(); n++; console.log('  ✓', nombre); };
export const fin = (via) => console.log(`\n${via}: ${n} pruebas correctas.`);
export const plano = (x) => JSON.parse(JSON.stringify(x));

function base(region, comuna) {
  const P = G.nuevo(); P.claves = G.clavesVacias(); Object.assign(P.meta, { comuna, region, institucion: 'Municipalidad de Prueba' });
  Object.assign(P.claves, { comuna, region, institucion: 'Municipalidad de Prueba', direccion: 'Calle Ficticia 100' }); return P;
}
/** Iniciativa FRIL, Circular 33 o FNDR 8 %, con sus textos generados sin IA. */
export function via(tip, v = {}, region = 'La Araucanía', comuna = 'Comuna Ficticia') {
  const P = base(region, comuna); P.v = V.nuevoV(tip); P.tipologia = P.claves.tipo = 'v:' + tip; Object.assign(P.v, { lugar: 'Villa Ficticia', benefDir: 1200, benefInd: 9000 }, v);
  P.claves.fondo = P.meta.fuente = { fril: 'FRIL, Subtítulo 33', c33: 'FNDR, Circular 33', f8: 'FNDR 8%, Subtítulo 24' }[P.v.via]; V.generar(P); return P;
}
/** Iniciativa SNI sobre 5.000 UTM. */
export function sni(tip, g = {}) {
  const P = base('La Araucanía', 'Comuna Ficticia'); P.claves.fondo = P.meta.fuente = 'FNDR, Subtítulo 31.02'; P.claves.tipo = P.tipologia = tip;
  P.g = G2.nuevoG(tip); Object.assign(P.g, { lugar: 'Barrio Ficticio', pobObj: 5000, pobRef: 9000, base: 2026, invEstimada: 900000000, opEstimada: 60000000 }, g); G2.generar(P); return P;
}
export const motor = (P) => { const M = V.esVia(P) ? V : G2.esGen(P) ? G2 : null; return M ? Object.assign({}, G, { calc: M.calc, observaciones: M.observaciones, generar: M.generar, estimar: M.estimar, estCampos: M.estCampos }) : G; };
export const obs = (P) => { const M = motor(P); return M.observaciones(P, M.calc(P)); };
export const errores = (P) => obs(P).filter((o) => o.nivel === 'error').map((o) => o.t).join('\n');

export function parte(buf, nombre) {
  const e = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06])), k = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  for (let i = 0; i < k; i++) {
    const met = buf.readUInt16LE(p + 10), sz = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    if (buf.slice(p + 46, p + 46 + nl).toString() === nombre) { const a = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), d = buf.slice(a, a + sz); return (met === 8 ? zlib.inflateRawSync(d) : d).toString('utf8'); }
    p += 46 + nl + xl + cl;
  }
  throw new Error('sin ' + nombre);
}
/** Texto del Word, un párrafo o celda por línea. */
export async function word(P) {
  const r = motor(P).buildDoc(P, ctx.docx, {}), x = parte(Buffer.from(await ctx.docx.Packer.toBuffer(r.doc)), 'word/document.xml');
  return x.replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}
// Las frases que ningún Word puede traer. "es los" y "es las" se buscan como palabras: "entes las" es correcto.
export const MALO = /\bse requiere(\s+y)?\.|(?<![\p{L}])(?:es los|es las)(?![\p{L}])|\([^()\n]*\([^()\n]*\)[^()\n]*\)|\bundefined\b|\bNaN\b|\[object|\bnull\b/iu;
export function limpio(t, quien) { const m = t.split('\n').find((l) => !/\(1 \+ r\)/.test(l) && MALO.test(l)); assert.ok(!m, `${quien}: ${m}`); }
export function sin(t, L, quien) { for (const re of L) { const m = t.split('\n').find((l) => re.test(l)); assert.ok(!m, `${quien} trae un texto de otra vía (${re}): ${String(m).slice(0, 300)}`); } }
/** Los antecedentes del Word dicen el estado real de cada uno. */
export async function estados(P, claves) {
  P.v.docs = {}; const [a, b] = claves; P.v.docs[a] = 'ok'; P.v.docs[b] = 'na'; const D = V.docsDe(P), t = await word(P), L = t.split('\n').map((x) => x.trim());
  for (const [k, e] of [[a, 'Adjunto'], [b, 'No aplica']]) { const i = L.indexOf(D.find((x) => x[0] === k)[1]); assert.ok(i >= 0, 'falta ' + k); assert.ok(L.slice(i, i + 3).includes(e), `${k}: ${L.slice(i, i + 3).join(' | ')}`); }
  assert.ok(L.includes('Pendiente'));
}
/** Pregunta de admisibilidad (admis.js): declara esas condiciones, sin responder solo avisa, "ninguna" la cierra y cada una da su observación. */
export function admisible(P, claves, nivel, fuente) {
  const A = ctx.PerfilaAdm, de = () => obs(P).filter((o) => o.adm); assert.deepEqual(plano(A.lista(P).map((x) => x.k)), claves);
  assert.deepEqual(plano(de().map((o) => [o.adm, o.nivel])), [['*', 'aviso']]); A.responder(P, 'no'); assert.equal(de().length, 0); assert.equal(A.modo(P), 'no');
  for (const k of claves) {
    A.responder(P, 'no'); A.marcar(P, k, true); const o = de(); assert.deepEqual(plano(o.map((x) => [x.adm, x.nivel, x.cap])), [[k, nivel, 0]]);
    if (fuente) assert.match(o[0].t, fuente); assert.ok(!MALO.test(o[0].t) && /[.]$/.test(o[0].t), o[0].t);
  }
  A.responder(P, 'no');
}
