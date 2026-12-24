// tests/test_partidas.js — ortografía y control de sumas del presupuesto que se sube, en todas las vías (node tests/test_partidas.js).
import assert from 'assert/strict';
import { ctx, V, via, sni, obs, ok, fin, plano } from './via_comun.js';
console.log('\n=== Partidas del Excel ===');
const PP = ctx.PerfilaPpto, S = PP.sanitizarDescripcionPartida;
const filas = (m = {}) => [['N', 'PARTIDA', 'UNIDAD', 'CANTIDAD', 'PRECIO UNITARIO', 'TOTAL'], [1, 'OBRAS PREVIAS'], ['1.1', 'Instalacion de faenas', 'gl', 1, 1000000, m.fila || 1000000], [2, 'OBRA GRUESA'], ['2.1', 'Hormigon H-25', 'm3', 12.5, 100000, 1250000], ['2.2', 'Fierro', 'kg', 1000, 1500, 1500000],
  [null, 'TOTAL OBRA GRUESA', null, null, null, m.sub || 2750000], [null, 'COSTO DIRECTO', null, null, null, m.neto || 3750000], [null, 'GASTOS GENERALES 20%', null, null, null, 750000], [null, 'IVA', null, null, null, 855000], [null, 'VALOR TOTAL', null, null, null, m.total || 5355000]];

await ok('corrige tildes y faltas frecuentes sin tocar números, códigos ni mayúsculas', () => {
  const C = { 'INSTALACION ELECTRICA Y SEÑALETICA': 'INSTALACIÓN ELÉCTRICA Y SEÑALÉTICA', 'Exavacion  a mano 0,60 m': 'Excavación a mano 0,60 m', 'Hormigon H-25 e=10cm': 'Hormigón H-25 e=10cm', 'Tuberia PVC D=110mm': 'Tubería PVC D=110mm', 'Instalaciónes sanitarias': 'Instalaciones sanitarias', 'InstalaciÃ³n de faenas': 'Instalación de faenas', 'luminarea led 100W ( postacion )': 'luminaria led 100W (postación)' };
  for (const [a, b] of Object.entries(C)) assert.equal(S(a), b);
  for (const t of ['Baldosa microvibrada 40x40', 'Año 2026', 'Máquina de ejercicios', 'Pavimento de adoquines', 'Extracción de árboles', 'Ing. eléctrico p.p.']) assert.equal(S(t), t);
  for (const t of Object.keys(C)) assert.deepEqual(S(t).match(/\d+/g), t.match(/\d+/g)); assert.equal(S(null), '');
});
await ok('un archivo que cuadra no trae avisos y conserva cantidades, precios y totales', () => {
  const R = PP.leerFilas(filas()); assert.deepEqual(plano(R.auditoria), []); assert.equal(R.cuadra, true); assert.equal(R.total, 5355000);
  assert.deepEqual(plano(R.items.map((x) => [x.partida, x.cantidad, x.pu, x.total])), [['Instalación de faenas', 1, 1000000, 1000000], ['Hormigón H-25', 12.5, 100000, 1250000], ['Fierro', 1000, 1500, 1500000]]);
});
await ok('detecta el descuadre de una fila, de un subtotal, del costo directo y del total', () => {
  const t = (m) => plano(PP.leerFilas(filas(m)).auditoria.map((x) => [x.tipo, x.dif]));
  assert.deepEqual(t({ fila: 1100000 }), [['fila', 100000]]); assert.deepEqual(t({ sub: 2900000 }), [['subtotal', 150000]]);
  assert.deepEqual(t({ neto: 4000000 }), [['neto', 250000]]); assert.deepEqual(t({ total: 5500000 }), [['total', 145000]]);
});
await ok('el redondeo de precios no se toma como descuadre', () => {
  const F = [['PARTIDA', 'UNIDAD', 'CANTIDAD', 'PRECIO UNITARIO', 'TOTAL'], ['Pintura', 'm2', 350, 4201, 1470175], ['Radier', 'm2', 33.33, 25000, 833333]]; assert.equal(PP.leerFilas(F).auditoria.length, 0);
});
await ok('el aviso llega a las observaciones de cada vía que recibe un presupuesto', () => {
  const R = PP.leerFilas(filas({ fila: 1100000 }));
  for (const P of [via('fril-sede', { cant: 100 }), via('c33-cons', { cant: 100 }), via('f8-social'), sni('cultura')]) { PP.aplicar(P, R); assert.equal(obs(P).filter((o) => /no cuadra/.test(o.t)).length, 1); assert.equal(P.pptoDet.orto, 2); }
});
fin('Partidas');
