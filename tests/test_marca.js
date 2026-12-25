// tests/test_marca.js — la marca es Avra: ningún texto visible lleva el nombre antiguo y lo guardado con él sigue sirviendo.
import fs from 'fs';
import path from 'path';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';

const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const lee = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let n = 0; const ok = (nombre, fn) => { fn(); n++; console.log('  ✓', nombre); };

ok('ningún archivo de la página, la app, la API o el motor dice "Perfila"', () => {
  const lista = (d) => fs.readdirSync(path.join(R, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (['osm', 'geor', 'vendor', 'prc'].includes(e.name) ? [] : lista(d + '/' + e.name)) : /\.(js|json|html|css|md)$/.test(e.name) ? [d + '/' + e.name] : []));
  const malos = ['index.html', ...['app', 'api', 'core', 'methodologies'].flatMap(lista)].filter((f) => lee(f).split('\n').some((l) => /\bPerfila\b/.test(l.replace(/\^Estimación de Perfila /, ''))));
  assert.deepEqual(malos, []);
});
ok('las copias descargadas con el nombre antiguo se pueden importar', () => {
  const h = lee('app/index.html'); assert.match(h, /formato:'perfila-respaldo'/); assert.match(h, /formato==='perfila-respaldo'/);
});
ok('un proyecto guardado con el nombre antiguo sale con el nuevo en el Word', () => {
  const m = lee('app/index.html').match(/respaldoMinsal=P\.fin\.respaldoMinsal\.replace\((\/.*?\/),'(.*?)'\)/);
  assert.equal('Estimación de Perfila según el convenio'.replace(new RegExp(m[1].slice(1, -1)), m[2]), 'Estimación de Avra según el convenio');
});
ok('el logo está en la app, en la página de inicio y en el ícono de la pestaña', () => {
  const h = lee('app/index.html'); assert.ok(h.indexOf('marca.js?v=') < h.indexOf('perfila-auth.js?v=')); assert.match(h, /data-marca=/);
  for (const f of ['index.html', 'app/index.html']) assert.match(lee(f), /rel="icon" href="\/favicon\.svg"/);
  for (const f of ['index.html', 'favicon.svg', 'app/marca.js']) assert.equal((lee(f).match(/rx="13\.5"/g) || []).length % 3, 0, f);
});
console.log(`\nMarca: ${n} pruebas correctas.`);
