// tests/test_via_f8.js — solo FNDR 8 %: monto máximo, plazo y texto propio de actividades (node tests/test_via_f8.js).
import assert from 'assert/strict';
import fs from 'fs';
import { ctx, V, via, word, limpio, sin, estados, errores, obs, admisible, motor, ok, fin } from './via_comun.js';
console.log('\n=== Vía FNDR 8 % ===');
const AJENOS = [/\bFRIL\b/, /Circular N° 33/, /recomendación satisfactoria/i, /\bRATE\b/, /ficha IDI/i, /costo anual equivalente/i, /\bVAC\b/, /permiso de edificación/i, /5\.000 UTM/];
const B = { montoEst: 8000000, montoMax: 8000000, plazo: 6, org: { nombre: 'Club Ficticio', rut: '65.000.000-0' } };
const TIPS = V.TIPOS.filter((t) => t.via === 'f8').map((t) => t.id);

await ok('monto: en el máximo de la línea pasa y sobre el máximo se detiene', () => {
  assert.ok(!/máximo/.test(errores(via('f8-social', B))), errores(via('f8-social', B)));
  const P = via('f8-social', B); P.v.items = [['Monitor', 'honor', 1, 9000000]]; assert.match(errores(P), /máximo/);
});
await ok('no pide presupuesto de obras, evaluación social ni costos de mantención', () => sin(obs(via('f8-social', B)).map((o) => o.t).join('\n'), [/CAE|VAC|mantención|reposición/], 'observaciones'));
for (const tip of TIPS) await ok(`${tip}: Word sin frases rotas ni textos de obras o de otras vías`, async () => { const t = await word(via(tip, B)); limpio(t, tip); sin(t, AJENOS, tip); });
await ok('el Word trae la descripción del proyecto y no los requisitos de obras ni las finanzas municipales', async () => {
  const P = via('f8-social', B); P.v.descripcion = 'Talleres ficticios de memoria para personas mayores.'; const t = await word(P);
  assert.ok(t.includes(P.v.descripcion)); sin(t, [/Requisitos transversales/, /Gestión Municipal/, /población de referencia/i], 'f8-social');
});
await ok('los antecedentes salen con su estado real', () => estados(via('f8-social', B), ['rut', 'cotiz']));
await ok('montos y topes de las bases de la Región Metropolitana, que no pasan a otras regiones', () => {
  const VC = ctx.PerfilaVia, b = VC.base8('Metropolitana de Santiago', 'f8-social', 8500000);
  assert.deepEqual([b.min, b.max, ...b.dif], [1000000, 10000000, 5, 8]);
  assert.equal(VC.base8('Los Lagos', 'f8-social', 8500000), null, 'una línea sin monto publicado no toma prestado el de otra región');
  assert.equal(VC.base8('Los Lagos', 'f8-cultura', 1).max, 4000000);
  assert.match(VC.orgTipo('Club de Adulto Mayor Ficticio'), /funcional/i);
});
const REG = JSON.parse(fs.readFileSync(new URL('../core/modalidades/fndr_8_regiones.json', import.meta.url), 'utf8')).regiones, VIA = ctx.PerfilaVia;
const LIN = { 'f8-cultura': 'cultura', 'f8-deporte': 'deporte', 'f8-social': 'social', 'f8-ambiente': 'medio_ambiente', 'f8-seguridad': 'seguridad' };
await ok('en cada región el reparto inicial cumple sus bases, sobre el máximo se detiene y nadie cita a la Región Metropolitana', () => {
  for (const [region, R] of Object.entries(REG)) for (const tip of TIPS) {
    const L = R.lineas[LIN[tip]], monto = L ? L.max : 3000000, P = via(tip, { ...B, montoMax: 0, montoEst: monto, plazo: R.plazo_max_meses || 3, org: { ...B.org, antig: 3 } }, region), e = errores(P), t = obs(P).map((o) => o.t).join('\n');
    assert.ok(!/monto|difusión|equipamiento|honorarios|plazo|antigüedad/i.test(e), `${region} ${tip}: ${e}`);
    assert.doesNotMatch(t, /Metropolitana|N° 138|undefined|NaN/, region); assert.ok(t.includes(R.resolucion), region);
    if (!L) { assert.match(t, /no informan el monto/); continue; }
    P.v.items = [['Monitor', 'honor', 1, L.max + 1]]; assert.match(errores(P), /supera el máximo de \$/, `${region} ${tip}`);
  }
});
await ok('plazo, antigüedad, difusión en pesos y municipio según la región', () => {
  const caso = (region, tip, v) => errores(via(tip, { ...B, montoMax: 0, montoEst: 4000000, ...v }, region));
  assert.match(caso('La Araucanía', 'f8-deporte', { plazo: 7 }), /máximo de 6 meses/);
  assert.match(caso('Coquimbo', 'f8-deporte', { org: { ...B.org, antig: 1 } }), /1 año de antigüedad y se exigen al menos 2/);
  assert.match(caso('Metropolitana de Santiago', 'f8-deporte', { org: { ...B.org, antig: 1 } }), /se exigen al menos 2/);
  const M = via('f8-deporte', { ...B, montoMax: 0, montoEst: 4000000 }, 'Magallanes y de la Antártica Chilena'); M.v.items = [['Monitor', 'honor', 1, 3500000], ['Afiches', 'difusion', 1, 200000]]; assert.match(errores(M), /entre \$50\.000 y \$150\.000/);
  assert.match(caso('Los Lagos', 'f8-deporte', { org: { ...B.org, nombre: 'Municipalidad Ficticia', tipo: 'Municipalidad' } }), /municipalidad no puede postular/);
  assert.equal(VIA.plazo8('Atacama').max, 0); assert.match(VIA.ayudaPlazo8('Atacama'), /28 de febrero de 2027/);
  assert.equal(VIA.bases8('Región inexistente'), null);
});
await ok('el Word cita la estrategia de cada región sin frases rotas', async () => {
  for (const r of Object.keys(REG)) { const P = via('f8-deporte', { ...B, montoMax: 0, montoEst: 4000000 }, r); P.claves.erd = (ctx.PerfilaTerr.erdDe(r).ejes[0] || []).join(' '); limpio(await word(P), r); }
});
await ok('estrategias regionales: ocho confirmadas con ejes y fuente; Antofagasta sigue por verificar', () => {
  const T = ctx.PerfilaTerr, POR = ['Antofagasta'];
  for (const r of [...Object.keys(REG), 'Metropolitana de Santiago']) {
    const E = T.erdDe(r); assert.equal(E.estado, POR.includes(r) ? 'por verificar' : 'vigente', r); assert.match(E.fuente, /^https?:/);
    if (r !== 'Tarapacá') for (const tema of ['deporte', 'salud', 'cultura', 'comunitario', 'general']) { const s = T.sugerirEje(E, tema); assert.ok(!s || E.ejes.includes(s)); }
    for (const c of Object.values(E.temas || {})) assert.ok(E.ejes.some((e) => e[0] === c), `${r}: tema sin eje ${c}`);
    assert.equal(new Set(E.ejes.map((e) => e[0])).size, E.ejes.length, r);
  }
  const erd = (x) => { const P = via('f8-deporte', B, 'Los Ríos'); P.claves.erd = x; return ctx.PerfilaAg.auditar(P, motor(P)).items.find((i) => i.id === 'erdReg').ok; };
  assert.equal(erd('5 Bienestar integral de las personas y desarrollo humano inclusivo'), true); assert.equal(erd('5 Economía regional: capital humano, asociatividad e innovación'), false, 'lineamiento de la ERD reemplazada');
  assert.doesNotMatch(T.sugerirEje(T.erdDe('Coquimbo'), 'seguridad')[1], /hídrica/);
});
await ok('si falta el cronograma lo proponen los agentes; los montos y documentos del proyecto no se estiman', () => {
  const P = via('f8-social'), E = motor(P), antes = JSON.stringify(P.v), g = JSON.stringify(P.gantt); P.gantt = []; const r = ctx.PerfilaAg.corregirTodo(P, E);
  assert.equal(JSON.stringify(P.gantt), g); assert.ok(r.log.some((x) => x.campo === 'gantt')); assert.equal(E.estimar(P).length, 0); assert.equal(JSON.parse(antes).montoEst, P.v.montoEst);
});
const RM = 'Metropolitana de Santiago', M8 = { montoEst: 8000000, org: { nombre: 'Club Ficticio', rut: '65.000.000-0', tipo: 'Club deportivo', antig: '3' } };
await ok('admisibilidad: las prohibiciones de la Región Metropolitana no se preguntan ni se citan en otra región', () => {
  admisible(via('f8-social', M8), ['f8_lucro'], 'error', /sin fines de lucro/);
  admisible(via('f8-social', M8, RM), ['f8_lucro', 'f8_otra', 'f8_entrada', 'f8_fondos', 'f8_estudio', 'f8_veh', 'f8_sede', 'f8_cel', 'f8_rel', 'f8_fuera'], 'error');
  sin(obs(via('f8-social', M8)).map((o) => o.t).join('\n'), [/138\/2026/, /Región Metropolitana/], 'otra región');
});
await ok('Región Metropolitana: antigüedad, municipio, difusión, administración, comunas y seguridad psicosocial', () => {
  const e = (tip, f, reg = RM) => { const P = via(tip, structuredClone(M8), reg); f(P.v); return errores(P); };
  assert.ok(!/antigüedad|municipalidad|difusión/i.test(e('f8-social', () => {})), e('f8-social', () => {}));
  assert.match(e('f8-social', (v) => { v.org.antig = '1'; }), /1 año de antigüedad/); assert.ok(!/Metropolitana/.test(e('f8-social', (v) => { v.org.antig = '1'; }, 'Los Lagos')));
  assert.match(e('f8-social', (v) => { v.org.tipo = 'Municipalidad'; }), /Una municipalidad solo/); assert.ok(!/Una municipalidad solo/.test(e('f8-cultura', (v) => { v.org.tipo = 'Municipalidad'; })));
  assert.match(e('f8-social', (v) => { v.items = v.items.filter((r) => r[1] !== 'difusion'); }), /Falta el ítem de difusión/);
  assert.match(e('f8-social', (v) => { v.items.push(['Gastos administrativos', 'gestion', 1, 150000]); }), /máximo de \$100\.000/);
  assert.match(e('f8-social', (v) => { v.comunas = 1; v.items = [['Monitor', 'honor', 1, 12000000], ['Afiches', 'difusion', 1, 900000]]; }), /máximo de \$10\.000\.000/);
  assert.match(e('f8-social', (v) => { v.comunas = 3; }), /menor que el mínimo de \$10\.000\.001/);
  const S = via('f8-seguridad', structuredClone(M8), RM); S.v.items = [['Cámaras', 'equip', 1, 6000000], ['Monitor', 'honor', 1, 1500000], ['Afiches', 'difusion', 1, 500000]];
  assert.ok(obs(S).some((o) => o.nivel === 'aviso' && /psicosocial/.test(o.t)));
});
fin('FNDR 8 %');
