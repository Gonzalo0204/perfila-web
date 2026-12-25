// tests/test_guias.js — guías expertas por tipología (node tests/test_guias.js).
// Que cada punto tenga fuente, que cada agente reciba solo lo suyo, que las vías no hablen de RS/RATE y que el costo extra sea acotado.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import * as T from '../core/textos.js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
let n = 0;
const ok = async (nombre, fn) => { await fn(); n++; console.log('  ✓', nombre); };
function contexto(conGuia) {
  const ctx = { console, TextEncoder, TextDecoder, setTimeout, clearTimeout, Buffer, Blob, URL, structuredClone, queueMicrotask, PERFILA_WEB: true };
  ctx.window = ctx; ctx.self = ctx; ctx.PerfilaTxt = T; vm.createContext(ctx);
  for (const f of ['docx.js', 'crecim.js', 'limpieza.js', 'respaldo.js', 'coheren.js', 'fund.js', 'saludbd.js', 'salud.js', 'aps.js', 'gen.js', 'prof.js', 'oferta.js', 'demdep.js', 'demfte.js', 'calidad.js', 'gen2.js', 'gen3.js', 's31.js', 'territorio.js', conGuia && 'guias.js', 'agentes.js', 'figs.js', 'obsvias.js', 'observaciones.js'].filter(Boolean))
    vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
  ctx.PerfilaG2.setCat(JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8')));
  return ctx;
}
const ctx = contexto(true), sin = contexto(false), GU = ctx.PerfilaGuia, V = ctx.PerfilaV;
const CAT = JSON.parse(fs.readFileSync(path.join(APP, 'catalogo_sni.json'), 'utf8'));
const VIAS = ['fril', 'c33', 'f8'].flatMap((v) => V.tiposDe(v).map((t) => t.id)), IDS = Object.keys(CAT.tipologias).concat(VIAS);

function proy(c, id) {
  const P = c.PreinvGen.nuevo(); P.claves = c.PreinvGen.clavesVacias(); P.meta.nombre = 'Mejoramiento obra de prueba, Temuco'; P.meta.comuna = P.claves.comuna = 'Temuco';
  P.problema = { central: 'Los vecinos tienen un servicio deficiente.', causas: 'Deterioro', efectos: 'Menor uso' };
  if (VIAS.includes(id)) { P.v = c.PerfilaV.nuevoV(id); P.tipologia = P.claves.tipo = 'v:' + id; P.v.benefDir = 1200; } else { P.claves.tipo = P.tipologia = id; if (id !== 'sar') { P.g = c.PerfilaG2.nuevoG(id); Object.assign(P.g, { pobObj: 5000, pobRef: 9000 }); } }
  return P;
}
const s31 = (c, id) => { const P = proy(c, id); P.claves.fondo = P.meta.fuente = 'FNDR, proyecto menor a 5.000 UTM'; return P; };
const motor = (c, P) => { const M = c.PerfilaV.esVia(P) ? c.PerfilaV : c.PerfilaG2.esGen(P) ? c.PerfilaG2 : null; return M ? Object.assign({}, c.PreinvGen, { calc: M.calc, observaciones: M.observaciones }) : c.PreinvGen; };
const PROHIBIDO = /\bRS\b|RATE|SEREMI|MDSF|ficha IDI/;
const redactables = (c, P) => c.PerfilaAg.campos(P).map((x) => x[0]).filter((k) => c.PerfilaAg.PROSA[k]);
const pedido = async (c, P, fn) => { let s = ''; await fn(async (p) => { s = p; return { text: '[]' }; }, P, motor(c, P)).catch(() => {}); return s; };

console.log('\n=== Guías expertas ===');
await ok('cada punto tiene tema, texto corto, fuente conocida y origen válido', () => {
  const L = GU.BASE.concat(GU.FAM.flatMap((f) => f.p), Object.values(GU.VIA).flat());
  L.forEach((p) => {
    assert.ok(['arbol', 'oferta', 'dem', 'base', 'sol', 'terr', 'alt', 'oper', 'pol', 'dif', 'doc', 'err'].includes(p[0]), p[1]);
    assert.ok(p[1].length > 20 && p[1].length <= 230, `${p[1].length}: ${p[1]}`);
    p[2].split(/;\s*/).forEach((f) => assert.ok(GU.FTE[f.split(' ')[0]], p[2]));
    assert.ok(p[3] === undefined || GU.ORIGEN[p[3]], p[3]);
    // Lo que se atribuye a un analista solo puede venir de una revisión real; y al revés.
    assert.equal(p[3] === 'real', /^OBS/.test(p[2]), p[1]); if (/^EJ/.test(p[2])) assert.equal(p[3], 'inf');
  });
  // Norma citada como tal: con página, salvo los instructivos regionales y las RIS cuyo texto disponible no la conserva (SIN_PAG).
  const libre = new Set(['C33', 'FRIL', 'F8', ...GU.SIN_PAG]);
  L.filter((p) => !p[3]).forEach((p) => p[2].split(/;\s*/).forEach((f) => assert.ok(libre.has(f.split(' ')[0]) || / \d/.test(f), `${p[2]}: ${p[1]}`)));
  assert.ok(GU.SIN_PAG.every((k) => /^RIS /.test(GU.FTE[k])));
});
await ok('las tipologías con guía existen en el catálogo y no se repiten', () => {
  const C = [...GU.conGuia()]; assert.equal(new Set(C).size, C.length); C.forEach((id) => assert.ok(IDS.includes(id), id));
});
await ok('las 74 tipologías y todas las vías reciben guía en cada sección que redacta la IA', () => {
  for (const id of IDS) { const P = proy(ctx, id); for (const k of redactables(ctx, P)) assert.ok(GU.paraCampo(P, k), `${id} ${k}`); assert.ok(GU.requisitos(P).length, id); assert.ok(GU.paraAuditor(P), id); }
});
await ok('nada de RS, RATE, SEREMI ni MDSF en FRIL, Circular 33, 8% y menor a 5.000 UTM', () => {
  for (const P of VIAS.map((id) => proy(ctx, id)).concat(Object.keys(CAT.tipologias).filter((t) => t !== 'sar').map((id) => s31(ctx, id)))) {
    for (const k of redactables(ctx, P)) assert.doesNotMatch(GU.paraCampo(P, k), PROHIBIDO); assert.doesNotMatch(GU.paraAuditor(P), PROHIBIDO); }
  assert.equal(GU.viaDe(s31(ctx, 'deporte')), 's31');
});
await ok('cada proyecto recibe solo la guía de su tipología', () => {
  const plaza = proy(ctx, 'espacio-publico'), esc = proy(ctx, 'edu-basica');
  assert.match(GU.paraCampo(plaza, 'g.ofertaDesc'), /espacios públicos del barrio/); assert.doesNotMatch(GU.paraCampo(plaza, 'g.ofertaDesc'), /servicios higiénicos y patios|recinto escolar/);
  assert.match(GU.paraCampo(esc, 'g.ofertaDesc'), /servicios higiénicos y patios/); assert.equal(GU.deProyecto(proy(ctx, 'riego')).id, 'riego'); assert.equal(GU.deProyecto(proy(ctx, 'energia-distrital')), null);
  assert.match(GU.paraCampo(proy(ctx, 'fril-cancha'), 'v.situacion'), /recinto escolar/); assert.equal(GU.deProyecto(proy(ctx, 'sar')).id, 'sar');
});
await ok('el Redactor recibe la guía de esa sección, después de la parte en caché', async () => {
  const P = proy(ctx, 'espacio-publico'), a = await pedido(ctx, P, (s, p, m) => ctx.PerfilaAg.redactarCampo(s, p, m, 'g.gestion', {}));
  const [comun, propia] = a.split('\u0001'); assert.doesNotMatch(comun, /GUÍA EXPERTA/); assert.match(propia, /GUÍA EXPERTA[\s\S]*Separa la mantención por partida/); assert.doesNotMatch(propia, /red de espacios públicos del barrio/);
  const b = await pedido(ctx, P, (s, p, m) => ctx.PerfilaAg.redactarCampo(s, p, m, 'g.ofertaDesc', {})); assert.equal(b.split('\u0001')[0], comun, 'la parte común debe ser idéntica para aprovechar la caché');
});
await ok('el árbol, la corrección y el Auditor reciben lo suyo', async () => {
  const P = proy(ctx, 'vial-local'), A = ctx.PerfilaAg;
  assert.match(await pedido(ctx, P, (s, p, m) => A.arbolDet(s, p, m, {})), /costo de circulación/);
  assert.match(await pedido(ctx, P, (s, p, m) => A.redactor(s, p, m, 'g.terreno', [{ t: 'Falta el terreno' }], { obligatoria: true })), /bien nacional de uso público/);
  const au = await pedido(ctx, P, (s, p, m) => A.auditorIA(s, p, m, A.auditar(p, m), [], null, [])); assert.match(au, /ERRORES TÍPICOS[^\n]*falta de pavimento/); assert.doesNotMatch(au, /GUÍA EXPERTA/);
});
await ok('el Corrector de observaciones del GORE recibe criterios de la sección observada', async () => {
  const P = proy(ctx, 'fril-luminarias'); P.v.situacion = 'El alumbrado actual es antiguo.';
  const s = await pedido(ctx, P, (f, p, m) => ctx.PerfilaObs.corrector(f, p, m, { id: 1, tipo: 'OT', texto: 'Falta el catastro.', campos: ['v.situacion'] })); assert.match(s, /CRITERIOS DE LA METODOLOGÍA[\s\S]*Catastra por tramo/);
});
await ok('el Normativo muestra los antecedentes con su fuente, sin usar IA', async () => {
  const P = proy(ctx, 'cementerio'), R = await ctx.PerfilaAg.orquestar(null, P, motor(ctx, P), {}), N = R.pasos.find((x) => x.agente === 'Normativo').items.join('\n');
  assert.match(N, /autoridad sanitaria[^\n]*RIS Cementerios Municipales 2026, pág\. 2, 4/); assert.match(N, /Suelen observarlo los analistas/);
});
await ok('las compras y los estudios no reciben exigencias de terreno', () => {
  for (const id of ['c33-veh', 'c33-maq', 'c33-mob', 'c33-alarmas', 'c33-est']) assert.doesNotMatch(GU.requisitos(proy(ctx, id)).map((x) => x.t).join('\n'), /terreno/i, id);
  assert.match(GU.requisitos(proy(ctx, 'c33-cons')).map((x) => x.t).join('\n'), /terreno/i);
});
await ok('el costo extra por llamada está acotado', async () => {
  const tok = (s) => Math.round(s.length / 3.6), F = []; let peor = 0;
  for (const id of IDS) { const P = proy(ctx, id); for (const k of redactables(ctx, P)) peor = Math.max(peor, tok(GU.paraCampo(P, k))); peor = Math.max(peor, tok(GU.paraAuditor(P))); }
  assert.ok(peor <= 420, String(peor));
  for (const id of ['fril-cancha', 'c33-cons', 'f8-deporte', 'deporte', 'espacio-publico', 'sar']) {
    const mide = async (c) => { const P = proy(c, id), A = c.PerfilaAg; let com = 0, red = 0, son = 0; for (const k of redactables(c, P)) { const [x, y] = (await pedido(c, P, (s, p, m) => A.redactarCampo(s, p, m, k, {}))).split('\u0001'); com = tok(x); red += tok(y); } red += tok(await pedido(c, P, (s, p, m) => A.arbolDet(s, p, m, {}))); son = tok(await pedido(c, P, (s, p, m) => A.auditorIA(s, p, m, A.auditar(p, m), [], null, []))); return { com, red, son, n: redactables(c, P).length }; };
    const a = await mide(sin), b = await mide(ctx), us = ((b.red - a.red) * 4 + (b.com - a.com) * 5 + (b.son - a.son) * 2) / 1e6;
    F.push(`${id}: ${b.n} secciones, +${b.red - a.red + b.son - a.son} tokens de entrada, US$ ${us.toFixed(4)}`); assert.ok(us < 0.03, id + ' ' + us);
  }
  console.log('    ' + F.join('\n    ') + `\n    mayor bloque: ${peor} tokens`);
});
const con = Object.keys(CAT.tipologias).filter((t) => GU.famDe(t));
console.log(`\n${n} pruebas correctas. Tipologías SNI con guía propia: ${con.length} de ${Object.keys(CAT.tipologias).length}.`);
if (process.argv.includes('--faltan')) console.log(Object.entries(CAT.tipologias).filter(([t]) => !GU.famDe(t)).map(([, x]) => x.nombre).join(' · '));
