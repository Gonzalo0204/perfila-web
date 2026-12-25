// tests/test_salud_servicios.js — base de datos de salud: una ficha por cada Servicio de Salud, sin mezclar datos entre Servicios.
// Uso: node tests/test_salud_servicios.js
import fs from 'fs';
import path from 'path';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import { ctx, G, sni, via, motor, parte, limpio, ok, fin } from './via_comun.js';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app'), BD = path.join(APP, 'salud_bd');
const lee = (f) => JSON.parse(fs.readFileSync(f, 'utf8')), base = () => lee(path.join(APP, 'datos_comunales.json'));
const DC = base(), I = lee(path.join(BD, 'indice.json')), F = {};
for (const s of I.servicios) F[s.cod] = lee(path.join(BD, s.arch));
const L = Object.values(F), suma = (a) => a.reduce((x, y) => x + y, 0), comunas = Object.entries(DC.com);

await ok('están los 29 Servicios de Salud, en las 16 regiones', () => {
  assert.equal(L.length, 29); assert.equal(new Set(I.servicios.map((s) => s.region)).size, 16);
  for (const s of I.servicios) assert.equal(F[s.cod].cod, s.cod);
});
await ok('cada comuna está en un solo Servicio, el mismo de la base comunal', () => {
  const v = {}; for (const f of L) for (const c of f.comunas) { const k = String(Array.isArray(c) ? c[0] : c); assert.ok(!v[k], k); v[k] = f.cod; }
  for (const [k, c] of comunas) assert.equal(v[k], c.ssc, c.n); assert.equal(Object.keys(v).length, comunas.length);
});
await ok('habitantes e inscritos suman lo mismo que las comunas de cada Servicio', () => {
  for (const f of L) { const m = comunas.filter(([, c]) => c.ssc === f.cod); assert.equal(f.hab, suma(m.map(([, c]) => suma(c.pir.flat()))), f.n); assert.equal(f.social.length, m.length, f.n); }
});
await ok('cada dato tiene su fuente y lo que no se publica queda declarado', () => {
  for (const f of L) {
    for (const k of ['red', 'social', 'urgSerie', 'categ', 'prod', 'hosp', 'esp', 'serie', 'egr', 'cartera', 'pc']) { assert.ok(f[k], f.n + ' ' + k); assert.ok((f.f[k] || f.f[k.replace('Serie', '')] || f.fuente), f.n + ' ' + k); }
    for (const [k] of f.falta) assert.ok(!(k in f), `${f.n}: ${k} figura como faltante y tiene dato`);
  }
});
await ok('ocupación, camas y porcentajes dentro de rango', () => {
  for (const f of L) { for (const h of f.hosp) assert.ok(h[6] > 0 && h[8] >= 0 && h[8] <= 130, f.n + ' ' + h[0]); assert.ok(Math.abs(suma(f.edad.map((e) => e[1])) - 100) < 0.3, f.n); }
});
await ok('una ficha se guarda solo bajo su Servicio y el Sur Oriente conserva la suya', () => {
  const D = base(), S = ctx.PerfilaSaludBD, antes = JSON.stringify(D.ssi['14'].urgSerie);
  S.aplicar(D, F['13']); assert.deepEqual(Object.keys(D.ssi).sort(), ['13', '14']); assert.equal(D.ssi['13'].n, F['13'].n);
  S.aplicar(D, F['14']); assert.equal(JSON.stringify(D.ssi['14'].urgSerie), antes); assert.ok(!D.ssi['14'].nac); assert.ok(D.ssi['14'].hosp.length);
});

const leeWord = (b) => parte(b, 'word/document.xml').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const word = async (P, com) => {
  const D = base(), c = Object.values(D.com).find((x) => x.n === com); ctx.PerfilaSaludBD.aplicar(D, F[c.ssc]);
  Object.assign(P.claves, { comuna: com, region: c.r }); Object.assign(P.meta, { comuna: com, region: c.r });
  const r = motor(P).buildDoc(P, ctx.docx, G.contexto(P, D)); return { t: leeWord(Buffer.from(await ctx.docx.Packer.toBuffer(r.doc))), f: F[c.ssc], D };
};
const sar = (com) => { const c = Object.values(DC.com).find((x) => x.n === com); return JSON.parse(fs.readFileSync(path.join(APP, '../tests/casos_ia/sar.json'), 'utf8').replace(/Servicio de Salud del Maule/g, F[c.ssc].n).replace(/"del Maule"/g, JSON.stringify(F[c.ssc].n.replace('Servicio de Salud ', ''))).replace(/Maule/g, c.r).replace(/Talca/g, com)); };
const casos = [['CESFAM', () => sni('cesfam', { pobInscrita: 20000 }), 'San Bernardo'], ['CESFAM', () => sni('cesfam', { pobInscrita: 20000 }), 'Puente Alto'], ['SAR', sar, 'Arica'], ['SAR', sar, 'Osorno'],
  ['CESFAM', () => sni('cesfam', { pobInscrita: 5000 }), 'Castro'], ['CESFAM', () => sni('cesfam', { pobInscrita: 5000 }), 'Punta Arenas']];
for (const [n, mk, com] of casos) await ok(`${n} en ${com}: datos de su Servicio, sin textos rotos ni otros Servicios`, async () => {
  const { t, f } = await word(mk(com), com);
  assert.ok(t.includes(f.n), f.n); for (const o of L) if (o !== f && !f.n.includes(o.n) && !o.n.includes(f.n)) assert.ok(!t.includes(o.n), `${com} nombra ${o.n}`);
  for (const c of ['Actividad asistencial del Servicio de Salud', 'Camas, egresos y ocupación por hospital', 'Consultas médicas de especialidad', 'Personas en control en la atención primaria', 'Egresos hospitalarios de los residentes', 'Cartera de inversiones del Servicio']) assert.ok(t.includes(c), c);
  assert.match(t, /enfermedades crónicas, vacunación y consulta temprana/); assert.match(t, /parte del aumento corresponde a recuperación|variaron/);
  limpio(t, com); assert.doesNotMatch(t, /\bnull\b|\( |c[A-Z]{3}/);
  if (com !== 'Puente Alto') assert.doesNotMatch(t, /SSMSO|Sur Oriente|Sótero/);
});
await ok('una vía simple lleva los datos de la comuna y su Servicio, sin las tablas de hospitales', async () => {
  const P = via('c33-cons', { lugar: 'CESFAM Ficticio' }); P.meta.nombre = 'Conservación CESFAM Ficticio'; const { t } = await word(P, 'San Bernardo');
  assert.match(t, /Antecedentes sanitarios/i); assert.match(t, /Condiciones socioeconómicas de las comunas del Servicio/); assert.match(t, /Metropolitano Sur/); assert.doesNotMatch(t, /Camas, egresos y ocupación|SSMSO|Sur Oriente/); limpio(t, 'C33');
});
await ok('ningún texto visible dice que falta un Servicio por incorporar', () => { assert.ok(!/solo.*Sur Oriente/i.test(fs.readFileSync(path.join(APP, 'salud.js'), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''))); });
fin('Servicios de Salud');
