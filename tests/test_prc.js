// tests/test_prc.js — calles de referencia, nombres y colores del mapa del Plan Regulador (node tests/test_prc.js).
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app');
const J = f => { try { return JSON.parse(fs.readFileSync(path.join(APP, f), 'utf8')); } catch (e) { return null; } };
let n = 0;
const ok = (nombre, fn) => { fn(); n++; console.log('  ✓', nombre); };

const ctx = { console, Math, Object, String, Infinity, Promise, fetch: async u => { const j = J(u); return { ok: !!j, json: async () => j }; } };
ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(APP, 'prc.js'), 'utf8'), ctx, { filename: 'prc.js' });
const PR = ctx.PerfilaPRC, D = await PR.load('13120');

ok('Ñuñoa trae sus avenidas, abreviadas y en su lugar', () => {
  const v = D.vias.find(x => x.n === 'Av. Irarrázaval');
  assert.ok(v && v.c === 2);
  v.l.flat().forEach(([x, y]) => assert.ok(x > -70.66 && x < -70.55 && y > -33.48 && y < -33.43));
});
ok('todas las comunas con plano tienen archivo de calles', () => {
  for (const f of fs.readdirSync(path.join(APP, 'prc/c'))) assert.ok(fs.existsSync(path.join(APP, 'prc/v', f)), f);
});
ok('los nombres quedan dentro del cuadro, derechos, sin pisarse y sin repetirse cerca', () => {
  const s = 9000, E = PR.etiquetas(D.vias, { pr: (x, y) => [(x + 70.63) * s * .83, (-33.43 - y) * s], cuadro: [0, 0, 700, 500], clase: 3, ancho: t => t.length * 6, alto: () => 11, sep: 300, max: 40 });
  assert.ok(E.length > 8, String(E.length));
  E.forEach((a, i) => {
    assert.ok(a.x > 0 && a.x < 700 && a.y > 0 && a.y < 500 && a.g > -90 && a.g <= 90);
    E.slice(i + 1).forEach(b => { const d = Math.hypot(a.x - b.x, a.y - b.y); assert.ok(d > 11); if (a.t === b.t) assert.ok(d >= 300); });
  });
});
ok('áreas verdes en verde y las zonas principales con colores distintos', () => {
  assert.equal(PR.colorZona(D, 'Áreas verdes'), '#B5DDA4');
  const c = ['Z-5A', 'Z-4m', 'Z-4C', 'Z-3A', 'MH- 3', 'Z-2'].map(k => PR.colorZona(D, k));
  assert.equal(new Set(c).size, c.length);
  assert.notEqual(PR.colorZona(D, 'Z-5A'), PR.colorZona(D, 'ZI-1'));
});
const otra = await PR.load('99999');
ok('una comuna sin datos no falla', () => assert.equal(otra.vias.length, 0));
console.log(`${n} pruebas aprobadas`);
