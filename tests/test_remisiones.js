// tests/test_remisiones.js — remisiones, enumeraciones y árbol en todas las vías (node tests/test_remisiones.js).
import assert from 'assert/strict';
import { ctx, V, via, word, plano, ok, fin } from './via_comun.js';
console.log('\n=== Remisiones y enumeraciones ===');
const L = ctx.PerfilaLimpio;

await ok('quita la remisión a una sección que no trata el tema y conserva el resto de la oración', () => {
  assert.equal(L.sinRemisionAjena('La relevancia es mayor en la región, porque la pobreza infantil se describe en "7.1. Oferta actual". Por eso importa.'), 'La relevancia es mayor en la región. Por eso importa.');
  assert.equal(L.sinRemisionAjena('Se aporta al territorio. La coherencia con la ERD y el PLADECO se desarrolla en la sección "Situación base optimizada".'), 'Se aporta al territorio.');
});
await ok('conserva las remisiones correctas', () => {
  for (const t of ['La brecha se detalla en "7.1. Oferta actual". Luego crece.', 'La coherencia con la ERD se aborda en "1.1. Política Sectorial".', 'La pobreza comunal se describe en "4.5. Índice de Pobreza Comunal".']) assert.equal(L.sinRemisionAjena(t), t);
});
await ok('el número anunciado coincide con lo desarrollado', () => {
  assert.match(L.enumeracion('Se expresa en tres aspectos. En primer lugar, A. Por último, B.'), /en dos aspectos/);
  assert.match(L.enumeracion('Hay tres razones. En primer lugar, A. En tercer lugar, B. Por último, C.'), /tres razones.*En segundo lugar, B/);
  const bien = 'Hay dos razones. En primer lugar, A. En segundo lugar, B. Por último, se concluye.'; assert.equal(L.enumeracion(bien), bien);
});
await ok('la remisión con artículo queda bien escrita', () => assert.match(L.refsIndice('Se resume en la "Oferta actual".', ['7.1. Oferta actual']), /en la sección "7\.1\. Oferta actual"/));
await ok('un punto final distinto no hace perder el párrafo de una causa', async () => {
  for (const v of ['fril', 'c33', 'f8']) {
    const P = via(V.TIPOS.find((t) => t.via === v).id); P.problema.causas = 'Primera causa ficticia.\nSegunda causa ficticia';
    P.problema.det = { c: [{ t: 'Primera causa ficticia', d: 'Explicación única de la causa.' }], e: [] };
    assert.ok((await word(P)).includes('Explicación única de la causa.'), v);
  }
});
await ok('los agentes solo escriben los campos que el Word de la vía imprime', () => {
  const VC = ctx.PerfilaVia, tip = (v) => V.TIPOS.find((t) => t.via === v).id;
  const f8 = plano(ctx.PerfilaAg.campos(via(tip('f8')))).map((x) => x[0]); for (const k of VC.sinWord('f8')) assert.ok(!f8.includes(k), k); assert.ok(f8.includes('v.descripcion'));
  const fr = plano(ctx.PerfilaAg.campos(via(tip('fril')))).map((x) => x[0]); assert.ok(fr.includes('v.terrenoTxt'), 'FRIL conserva el terreno');
});
fin('Remisiones');
