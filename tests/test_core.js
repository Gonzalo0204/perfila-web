// tests/test_core.js — pruebas sin IA del motor Core (node tests/test_core.js)
// 1) El VAC/CAE del Core es el mismo de la app web (app/gen3.js evalAlts) para el mismo presupuesto.
// 2) La QA bloquea presupuestos que no cuadran, la regla del 50 % deportivo y la O&M vacía.
// 3) El editor detecta montos que no salen del motor.
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import assert from 'assert/strict';
import { fileURLToPath } from 'url';
import { calcularMatriz, calcularPresupuesto, factorSocial, calcularCronograma } from '../core/calc_engine.js';
import { proyectoDesdeWeb } from '../core/desde_web.js';
import { runQAAudit } from '../core/qa_validator.js';
import { evaluarElegibilidad, FRIL_2026 } from '../core/elegibilidad.js';
import { resumirNodo, palabras, textoBorrador, limpiarAlternativas, rolValido, revisarCifrasDemanda, contradiceCatastro } from '../core/textos.js';
import { calcularDemanda, sexoObjetivo } from '../core/calc_engine.js';
import { runQATextos } from '../core/qa_validator.js';
import { prepararInforme, ensamblarInforme, limpiarCapitulo } from '../core/llm_writer.js';
import { ejecutarEditorCoherencia } from '../core/agents/editor_agent.js';
import { resumenCostos } from '../core/chapter_runner.js';
import { cargarMasterParams } from '../core/chapter_runner.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const MP = cargarMasterParams();
let n = 0;
const ok = (nombre, fn) => { fn(); n++; console.log('  ✓', nombre); };

// Carga los generadores de la web (código de navegador) en este proceso.
const ctx = { console, Math, Date, JSON, Object, Array, String, Number, RegExp, Set, Map };
ctx.globalThis = ctx; ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['crecim.js', 'puntos.js', 'gen2.js', 'gen3.js']) vm.runInContext(fs.readFileSync(path.join(dir, '..', 'app', f), 'utf8'), ctx, { filename: f });
const V = ctx.PerfilaV, G2 = ctx.PerfilaG2;

console.log('\nMotor Core');

ok('factores sociales iguales a los de la web (PCPS 2026)', () => {
  assert.ok(Math.abs(factorSocial('obras_civiles', MP) - G2.FSOC.obra) < 1e-9);
  assert.ok(Math.abs(factorSocial('equipamiento', MP) - G2.FSOC.eqm) < 1e-9);
  assert.ok(Math.abs(factorSocial('equipos', MP) - G2.FSOC.eq) < 1e-9);
});

ok('VAC y CAE iguales a evalAlts de la web (obras + equipamiento, H 10, vida 30/15)', () => {
  const inv = 298604031, rem = 0.14, mant = 10800000;
  // Escenario de la web: una alternativa con ese presupuesto, mantención y 14 % de equipamiento.
  const C = { T: { kind: 'obra' }, total: inv, cd: 100, eqp: 100 * rem };
  const P = { v: { alt1: {}, alt2: { inv: 1, mant: 1, vida: 30 }, mantCosto: mant, via: 'fril', tip: '' } };
  const W = V.evalAlts(P, C).alts[0];
  const M = calcularMatriz({
    linea_financiamiento: 'fril', anio_base: '2026', tasa_descuento: 0.055, horizonte_evaluacion_anios: 10,
    presupuesto: [
      { partida: 'Obras', categoria: 'Obras civiles', monto_clp: inv * (1 - rem) },
      { partida: 'Equipamiento', categoria: 'Equipamiento', monto_clp: inv * rem }
    ],
    om: [{ componente: 'Mantención', monto_anual_clp: mant }]
  }, MP);
  assert.equal(W.vida, 30);
  assert.ok(Math.abs(M.evaluacion.vac - W.vac) <= 2, `VAC core ${M.evaluacion.vac} web ${Math.round(W.vac)}`);
  assert.ok(Math.abs(M.evaluacion.cae - W.cae) <= 1, `CAE core ${M.evaluacion.cae} web ${Math.round(W.cae)}`);
  assert.ok(Math.abs(M.evaluacion.valor_residual - W.VR) <= 2);
});

ok('UTM de enero 2026 ($69.751) y tope FRIL $348.755.000', () => {
  const M = calcularMatriz({ linea_financiamiento: 'fril', anio_base: '2026', monto_utm: 5000 }, MP);
  assert.equal(M.utm.valor, 69751);
  assert.equal(M.tope.clp, 348755000);
  assert.equal(M.monto_clp, 348755000);
});

ok('presupuesto: totales, UTM y % deportivo salen del cálculo', () => {
  const P = calcularPresupuesto([
    { partida: 'Carpeta deportiva', categoria: 'Obras civiles', monto_clp: '62.000.000', deportivo: true },
    { partida: 'Bancas', categoria: 'Equipamiento', monto_clp: 38000000 }
  ], 69751);
  assert.equal(P.total_clp, 100000000);
  assert.equal(P.pct_deportivo, 62);
  assert.equal(P.total_utm, 1433.67);
});

const base = {
  project_id: 'T', nombre: 'Plaza de prueba', comuna: 'Puente Alto', tipologia: 'deporte', linea_financiamiento: 'fndr_menor_5000',
  etapa: 'ejecucion', tipo_iniciativa: 'publica', anio_base: '2026', tasa_descuento: 0.055, horizonte_evaluacion_anios: 10,
  vida_util_anios: 10, espacio_deportivo_en_plaza: true,
  presupuesto: [
    { codigo: 'D1', partida: 'Multicancha', categoria: 'Obras civiles', monto_clp: 120000000, deportivo: true },
    { codigo: 'N1', partida: 'Paisajismo', categoria: 'Obras civiles', monto_clp: 80000000 }
  ],
  om: [{ componente: 'Aseo y riego', monto_anual_clp: 6000000 }]
};

ok('QA aprueba un caso que cuadra', () => {
  const qa = runQAAudit(base, MP);
  assert.deepEqual(qa.errores_criticos, []);
});

ok('QA-PRES-01: el monto declarado debe cuadrar con las partidas', () => {
  const qa = runQAAudit({ ...base, monto_utm: 4281 }, MP);
  assert.ok(qa.errores_criticos.some((e) => e.includes('QA-PRES-01')));
});

ok('QA-M5K-05: bloquea si lo deportivo es menos del 50 %', () => {
  const qa = runQAAudit({ ...base, presupuesto: [{ ...base.presupuesto[0], monto_clp: 50000000 }, base.presupuesto[1]] }, MP);
  assert.ok(qa.errores_criticos.some((e) => e.includes('QA-M5K-05')));
});

ok('QA-06: sin O&M (ni justificación) bloquea; ya no sirve poner 1', () => {
  const qa = runQAAudit({ ...base, om: [] }, MP);
  assert.ok(qa.errores_criticos.some((e) => e.includes('QA-06 OPEX')));
});

ok('5.000 UTM o más: la elegibilidad detiene la validación con el monto calculado', () => {
  const qa = runQAAudit({ ...base, presupuesto: [{ ...base.presupuesto[0], monto_clp: 348755000 }] }, MP);
  assert.equal(qa.bloqueado, true);
  assert.deepEqual(qa.errores_criticos, ['El monto alcanza o supera las 5.000 UTM ($348.755.000).']);
});

ok('elegibilidad: Puente Alto bloquea FRIL y recomienda menor a 5.000 UTM (plaza con SbN)', () => {
  const r = evaluarElegibilidad({ comuna: 'Puente Alto', region: 'Región Metropolitana de Santiago', tipologia: 'Plaza', monto: 320967477 });
  assert.equal(r.recomendada, 'fndr_menor_5000');
  assert.ok(!r.elegibles.includes('fril'));
  assert.equal(r.bloqueadas[0].motivo, 'Puente Alto es comuna urbana. FRIL 2026 (Res. Ex. N° 694/2026) solo aplica a las 18 comunas rurales.');
  assert.equal(r.requisitosAdicionales.length, 1);
  assert.ok(r.requisitosAdicionales[0].includes('SbN'));
});

ok('elegibilidad: comunas rurales, tipologías de Vialidad y Movilidad Rural y tope FRIL', () => {
  assert.equal(FRIL_2026.comunas_rurales_elegibles.length, 18);
  const ok1 = evaluarElegibilidad({ comuna: 'Pirque', tipologia: 'v:fril-veredas', monto: 300000000, linea: 'fril' });
  assert.equal(ok1.recomendada, 'fril');
  assert.equal(ok1.linea.elegible, true);
  const plaza = evaluarElegibilidad({ comuna: 'San José de Maipo', tipologia: 'fril-plaza', linea: 'fril' });
  assert.equal(plaza.linea.elegible, false);
  assert.ok(plaza.linea.motivo.includes('Vialidad y Movilidad Rural'));
  assert.equal(plaza.recomendada, 'fndr_menor_5000');
  const caro = evaluarElegibilidad({ comuna: 'Tiltil', tipologia: 'iluminacion_publica', monto: 348755001, linea: 'fril' });
  assert.ok(caro.linea.motivo.includes('supera el tope FRIL'));
  assert.equal(caro.recomendada, 'fndr_sni');
  const otra = evaluarElegibilidad({ comuna: 'Temuco', region: 'La Araucanía', tipologia: 'fril-plaza', linea: 'fril' });
  assert.equal(otra.linea.elegible, true);
  assert.equal(otra.avisos.length, 1);
});

ok('QA: FRIL en comuna urbana se detiene con el motivo exacto', () => {
  const qa = runQAAudit({ ...base, linea_financiamiento: 'fril', tipologia: 'fril-veredas' }, MP);
  assert.equal(qa.bloqueado, true);
  assert.deepEqual(qa.errores_criticos, ['Puente Alto es comuna urbana. FRIL 2026 (Res. Ex. N° 694/2026) solo aplica a las 18 comunas rurales.']);
  const prep = prepararInforme({ ...base, linea_financiamiento: 'fril', tipologia: 'fril-veredas' }, MP);
  assert.equal(prep.listo, false);
  assert.equal(prep.etapa_detenida, 'ELEGIBILIDAD');
});

ok('los pedidos al modelo traen las tablas calculadas y prohíben inventar cifras', () => {
  const prep = prepararInforme(base, MP);
  assert.equal(prep.listo, true);
  assert.equal(prep.capitulos.length, 4);
  const p3 = prep.capitulos[2].prompt;
  assert.ok(p3.includes('| D1 | Multicancha | Obras civiles | 120.000.000 |'));
  assert.ok(p3.includes('NO inventes partidas'));
  assert.ok(p3.includes(`CAE: $${prep.matriz.evaluacion.cae.toLocaleString('es-CL')}`));
});

ok('el editor marca montos inventados y acepta los del motor', () => {
  const prep = prepararInforme(base, MP);
  const bien = ejecutarEditorCoherencia(base, [{ texto: 'El costo total es $200.000.000 y la multicancha $120.000.000.' }], prep.matriz);
  assert.equal(bien.aprobado, true, bien.hallazgos.join(' '));
  const mal = ejecutarEditorCoherencia(base, [{ texto: 'El costo total es $200.000.000; graderías $18.000.000.' }], prep.matriz);
  assert.ok(mal.hallazgos.some((h) => h.includes('$18.000.000')));
});

ok('el informe ensamblado no repite el título del capítulo', () => {
  const prep = prepararInforme(base, MP);
  const md = ensamblarInforme(base, prep, prep.capitulos.map((c) => `# ${c.titulo}\n\n### Sección\nTexto.`));
  assert.equal((md.match(/^# 1\./gm) || []).length, 0);
});

// ---------- Paso 3: proyecto de la app → motor, cronograma y estados de pago ----------
ok('la app web traduce un FRIL: partidas con GG e IVA prorrateados que cuadran con la app', () => {
  const P = { meta: { nombre: 'Mejoramiento multicancha' }, claves: { comuna: 'Pirque' },
    v: { via: 'fril', tip: 'fril-cancha', gg: 20, utm: 69751, partidas: [['Carpeta de hormigón', 'm2', 600, 45000], ['Cierre perimetral', 'ml', 100, 60000], ['Equipamiento deportivo', 'gl', 1, 4000000]], mantCosto: 900000, terreno: 'bnup' } };
  const t = proyectoDesdeWeb(P);
  assert.equal(t.ok, true);
  const M = calcularMatriz(t.proyecto, MP);
  assert.equal(M.monto_clp, V.calc(JSON.parse(JSON.stringify(P))).total);
  assert.equal(t.proyecto.presupuesto[2].categoria, 'equipamiento');
  assert.equal(M.om_anual_clp, 900000);
});

ok('la app web traduce un menor a 5.000 UTM con exclusiones y detalle por partida', () => {
  const P = { meta: { nombre: 'Plaza' }, claves: { fondo: 'FNDR, Subtítulo 31.02 menor a 5.000 UTM', terreno: 'bnup' },
    s31: { cat: 'Áreas verdes', sub: 'Plazas', excl: { seia: 'si' } },
    g: { etapa: 'ejecucion', alts: [{ obra: 100000000, mant: 1500000 }], partidas: [['Pavimentos', 'obras_civiles', 60000000, 'no'], ['Juegos', 'obras_civiles', 40000000, 'no']] } };
  const t = proyectoDesdeWeb(P);
  assert.equal(t.proyecto.tipologia, 'areas_verdes');
  assert.equal(t.proyecto.requiere_eia_dia, true);
  const qa = runQAAudit(t.proyecto, MP);
  assert.ok(qa.errores_criticos.some((e) => e.includes('QA-M5K-04')));
  P.s31.excl = {}; P.g.partidas[1][2] = 39000000;
  const qa2 = runQAAudit(proyectoDesdeWeb(P).proyecto, MP);
  assert.ok(qa2.errores_criticos.some((e) => e.includes('QA-PRES-02')), 'el detalle que no cuadra con la alternativa bloquea');
  assert.equal(proyectoDesdeWeb({ claves: {}, v: { via: 'f8' } }).ok, false);
});

ok('estados de pago cuadran al peso y las fechas salen del mes 1 de la carta Gantt', () => {
  const C = calcularCronograma({ inicio: '2027-11', plazo_dias: 95, actividades: [['Licitación', 1, 3], ['Ejecución de obras', 4, 7]], avance_pct: [10, 30, 30, 30] }, 100000001);
  assert.equal(C.meses_obra, 4);
  assert.equal(C.estados_pago.reduce((a, e) => a + e.monto_clp, 0), 100000001);
  assert.equal(C.estados_pago[0].periodo, 'feb-2028');
  assert.equal(C.actividades[1].hasta, 'may-2028');
  assert.equal(C.avisos.length, 0);
  const D = calcularCronograma({ plazo_dias: 120, actividades: [['Ejecución de obras', 2, 13]], avance_pct: [50, 50] }, 1000);
  assert.equal(D.avance_supuesto, true);
  assert.equal(D.avisos.length, 2, D.avisos.join(' | '));
  const F = calcularCronograma({ plazo_dias: 420 }, 1, 12);
  assert.ok(F.avisos.some((a) => a.includes('máximo de 12 meses')));
});

ok('la redacción corrige "e" por "y" y cita un solo criterio OGUC', () => {
  assert.equal(limpiarCapitulo('Se ordena e agrupa; agua e hielo; norma e índice.'), 'Se ordena y agrupa; agua y hielo; norma e índice.');
  const prep = prepararInforme(base, MP);
  assert.ok(prep.capitulos[0].prompt.includes('artículo 2.2.8'));
});

ok('las líneas sin MDSF no piden RS, RATE ni SEREMI', () => {
  const prep = prepararInforme(base, MP);
  assert.ok(prep.capitulos[2].prompt.includes('NO pasa por el Ministerio de Desarrollo Social'));
  const r = ejecutarEditorCoherencia(base, [{ texto: 'La iniciativa está exenta del RATE. [completar: fecha estimada de obtención de RS].' }], prep.matriz);
  assert.ok(r.hallazgos.some((h) => h.includes('obtención de RS')));
  const ok2 = ejecutarEditorCoherencia(base, [{ texto: 'La iniciativa está exenta del RATE y no requiere RS.' }], prep.matriz);
  assert.ok(!ok2.hallazgos.some((h) => h.includes('RS, RATE')));
});

ok('el lector de presupuestos saca los totales por capítulo, GG e IVA de un Excel y cuadra con su total', () => {
  vm.runInContext(fs.readFileSync(path.join(dir, '..', 'app', 'ppto.js'), 'utf8'), ctx, { filename: 'ppto.js' });
  const PP = ctx.PerfilaPpto;
  const filas = [['Proyecto: Plaza'], [], [null, 1, 'OBRAS PROVISIONALES', 'UNIDAD', 'CANTIDAD', 'VALOR UNITARIO', 'TOTAL'],
    [null, '1.1', 'Instalación de faenas', 'gl', 1, 1000000, 1000000], [null, '1.2', 'Cierre provisorio', 'ml', 100, 5000, 500000],
    [null, null, 'TOTAL OBRAS PROVISIONALES', null, null, null, 1500000], [null, 2, 'JUEGOS Y DEPORTE'],
    [null, '2.1', 'Máquinas de ejercicio', 'u', 4, 625000, 2500000], [null, 'COSTO NETO', null, null, null, null, 4000000],
    [null, 'Gastos generales y utilidades 0,25', null, null, null, null, 1000000], [null, 'IVA', null, null, null, null, 950000], [null, 'VALOR TOTAL', null, null, null, null, 5950000]];
  const R = PP.leerFilas(filas);
  assert.equal(R.items.length, 3); assert.equal(R.gg, 0.25); assert.equal(R.total, 5950000); assert.equal(R.cuadra, true);
  const G = { g: { alts: [{}] } }; PP.aplicar(G, R);
  assert.deepEqual(JSON.parse(JSON.stringify(G.g.partidas)), [['1 Obras provisionales', 'obras_civiles', 2231250, 'no'], ['2 Juegos y deporte', 'obras_civiles', 3718750, 'si']]);
  assert.equal(G.g.alts[0].obra, 5950000);
  const F = { v: { via: 'fril', tip: 'fril-plaza', utm: 69751 } }; PP.aplicar(F, R);
  assert.deepEqual(JSON.parse(JSON.stringify(F.v.partidas)), [['1 Obras provisionales', 'gl', 1, 1500000], ['2 Juegos y deporte', 'gl', 1, 2500000]]);
  assert.equal(V.calc(F).total, 5950000);
});

ok('el resumen de costos reproduce el pie del presupuesto (neto, GG, subtotal, IVA, total)', () => {
  const L = resumenCostos(5950000, 25);
  assert.deepEqual(L.map((r) => r.monto), [4000000, 1000000, 5000000, 950000, 5950000]);
  assert.deepEqual(resumenCostos(1190000).map((r) => r.concepto), ['Costo neto', 'IVA 19 %', 'Valor total']);
});

ok('árbol: la frase central queda en 25 palabras o menos, en una oración completa y sin "…"', () => {
  const largo = 'Déficit de espacios deportivos y recreativos en buen estado en las plazas de la Villa San Miguel IV, Puente Alto, lo que limita la práctica de actividad física de 3.200 vecinos y se distingue de la falta de canchas porque el problema es el deterioro de la infraestructura existente.';
  const r = resumirNodo(largo);
  assert.ok(palabras(r).length <= 25);
  assert.ok(!/…|\.\.\./.test(r));
  assert.ok(r.endsWith('.'));
  assert.ok(!/\b(de|la|y|en|con)\.$/.test(r));
});

ok('carta Gantt: el plazo en días manda y el calendario termina con el último estado de pago', () => {
  const R = calcularCronograma({ inicio: '2027-03', plazo_dias: 150, actividades: [['Licitación y adjudicación', 1, 4], ['Ejecución de obras', 5, 16], ['Adquisición de equipos y equipamiento', 12, 17], ['Recepción y puesta en marcha', 17, 18]] }, 320967477);
  const obra = R.actividades.find((a) => /Ejecuci/.test(a.actividad));
  assert.equal(R.ajustado, true);
  assert.equal(obra.mes_termino, 9);
  assert.equal(obra.hasta, 'nov-2027');
  assert.equal(R.estados_pago.length, 5);
  assert.equal(R.estados_pago.at(-1).mes, obra.mes_termino);
  assert.ok(R.actividades.every((a) => a.mes_termino <= 11));
});

ok('textos: borradores cortos, "alternativa 1 (alternativa 1)" y rol "00"', () => {
  assert.ok(textoBorrador('La oferta actual no esta bien'));
  assert.ok(textoBorrador('Mantiene la municipalidad'));
  assert.equal(textoBorrador('La operación y mantención estará a cargo de la Dirección de Aseo y Ornato de la Municipalidad de Puente Alto.'), '');
  assert.equal(limpiarAlternativas('la alternativa 1 (alternativa 1) y la alternativa 2 (alternativa 2)'), 'la alternativa 1 y la alternativa 2');
  assert.equal(rolValido('00'), false);
  assert.equal(rolValido('1234-56'), true);
  const qa = runQAAudit({ ...base, modelo_gestion: 'Mantiene la municipalidad', financiamiento_operacion: 'Municipalidad de Puente Alto' }, MP);
  assert.equal(qa.advertencias.filter((w) => w.includes('QA-TXT-01')).length, 2);
});

ok('demanda: 2.100 personas × 2 = 4.200 en el año base; el texto que escribe 2.100 usuarios-hora se marca', () => {
  const D = calcularDemanda({ poblacion_objetivo: 2100, coeficiente: 2, oferta: 0, crecimiento_pct: 0.74, horizonte: 10, anio_base: 2026 });
  assert.equal(D.demanda_anio_base, 4200);
  assert.equal(D.deficit_anio_base, 4200);
  assert.equal(D.demanda_anio_1, D.deficit_anio_1);
  const malo = 'Con esa base, la demanda del año base alcanza 2.100 usuarios-hora anuales.';
  const e = revisarCifrasDemanda(malo, D, 'usuarios-hora anuales');
  assert.equal(e.length, 1);
  assert.ok(e[0].motivo.includes('4.200'));
  assert.equal(revisarCifrasDemanda('La demanda del año base alcanza 4.200 usuarios-hora anuales.', D, 'usuarios-hora anuales').length, 0);
  const qa = runQATextos({ '7. Oferta, demanda y déficit': malo + ' En el sector no se identifican recintos que presten el servicio.' }, { unidad_demanda: 'usuarios-hora anuales', catastro: [{ nombre: 'Cancha 1' }, { nombre: 'Cancha 2' }] }, { demanda: D });
  assert.equal(qa.aprobado, false);
  assert.ok(qa.errores.some((x) => x.includes('QA-DEM-01')));
  assert.ok(qa.errores.some((x) => x.includes('QA-OFE-01')));
  assert.equal(contradiceCatastro('no se identifican recintos catastrados en el área de influencia', 0), false);
});

ok('sexo: tabla y párrafo salen del mismo cálculo y suman el total', () => {
  const S = sexoObjetivo(2100, 3458, 3744);
  assert.equal(S.hombres_objetivo + S.mujeres_objetivo, 2100);
  assert.equal(S.hombres_objetivo, 1008);
});

ok('árbol: sin el preámbulo "El problema central que aborda el proyecto «…» es"', () => {
  const r = resumirNodo('El problema central que aborda el proyecto "Mejoramiento espacios deportivos en plazas Villa San Miguel IV, Puente Alto" es la limitada práctica deportiva y recreativa de la población residente en las plazas del sector, debido a espacios deportivos insuficientes e inadecuados.');
  assert.ok(/^La limitada práctica deportiva/.test(r));
  assert.ok(palabras(r).length <= 25);
});

// ---------- Proyectos con varios puntos de intervención (app/puntos.js) ----------
const PT = ctx.PerfilaPuntos;
// Unidades vecinales reales de Puente Alto (MDSF) con su población del Censo 2024.
const UV = JSON.parse(fs.readFileSync(path.join(dir, '..', 'app', 'territorio', 'uvr', 'r13.json'), 'utf8'))['13201'];
const uvC = (c) => UV.u.find((u) => String(u.c) === c);
const pobDe = (c) => uvC(c).h[0];
const en = (c, dlat = 0) => [uvC(c).x[1] + dlat, uvC(c).x[0]];
const multiP = (ubics) => ({ claves: { comuna: 'Puente Alto', ubic: ubics[0], uv: [], puntos: ubics.slice(1).map((u, i) => ({ id: 'p' + (i + 2), ubic: u, ten: 'municipal' })) }, g: { tip: 'deporte', partidas: [] } });

ok('multi-punto: dos puntos en la misma UV no duplican la población objetivo', () => {
  const P = multiP([en('A21'), en('A21', 0.0004)]);
  assert.deepEqual(Array.from(PT.sincronizar(P, UV)), ['A21']);
  assert.ok(PT.lista(P).every((p) => p.uv === 'A21'), 'ambos puntos caen en A21');
  assert.equal(PT.poblacion(UV, P.claves.uv), pobDe('A21'));
  assert.equal(PT.poblacion(UV, ['A21', 'A21']), pobDe('A21'), 'una UV repetida se cuenta una vez');
});

ok('multi-punto: dos puntos en UV distintas suman la población de ambas', () => {
  const P = multiP([en('A21'), en('A22')]);
  assert.deepEqual(Array.from(PT.sincronizar(P, UV)).sort(), ['A21', 'A22']);
  assert.equal(PT.poblacion(UV, P.claves.uv), pobDe('A21') + pobDe('A22'));
  assert.deepEqual(Array.from(PT.guardia(UV, PT.lista(P))), [], 'A21 y A22 colindan y están cerca');
});

ok('multi-punto: mover un punto quita su UV anterior y respeta las marcadas a mano', () => {
  const P = multiP([en('A21'), en('A22')]);
  P.claves.uv = ['A20'];
  PT.sincronizar(P, UV);
  PT.poner(P, 1, 'ubic', en('A21', 0.0004));
  assert.deepEqual(Array.from(PT.sincronizar(P, UV)).sort(), ['A20', 'A21']);
});

ok('multi-punto: la guardia avisa por distancia (1,5 km configurable) y por UV no colindante', () => {
  const lejos = PT.guardia(UV, PT.lista(multiP([en('A21'), en('A22'), en('A01')])));
  assert.ok(lejos.some((a) => a.cod === 'P3' && a.motivos.length === 2), 'P3 en A01 está lejos y no colinda');
  assert.equal(lejos.length, 1, 'solo se avisa por el punto apartado');
  assert.ok(lejos[0].aviso.startsWith('Este equipamiento podría no compartir área de influencia común.'));
  const cerca = PT.lista(multiP([en('A21'), en('A22')]));
  assert.equal(PT.guardia(UV, cerca, 0.1).length, 2, 'con 0,1 km ambos superan el máximo');
  assert.equal(PT.guardia(UV, cerca, 3).length, 0);
});

ok('multi-punto: el desglose por recinto cuadra al peso con el total y no lo cambia', () => {
  const P = multiP([en('A21'), en('A22')]);
  P.g.partidas = [['Cancha', 'obras_civiles', 100000001, 'si', 'p1'], ['Plaza', 'obras_civiles', 50000000, 'no', 'p2'], ['ITO', 'asesorias', 7000000, 'no', '']];
  const R = PT.inversion(P, {});
  assert.deepEqual(Array.from(R, (r) => r.cod), ['P1', 'P2', '']);
  assert.equal(R.reduce((a, r) => a + r.monto, 0), 157000001);
  PT.quitar(P, 1);
  assert.equal(P.g.partidas[1][4], '', 'al quitar P2 su partida queda común');
  assert.equal(PT.multi(P), false);
});

ok('un solo punto: no hay tabla de recintos, nota por predio, alerta ni observaciones nuevas', () => {
  const P = multiP([en('A21')]);
  assert.equal(PT.multi(P), false);
  assert.equal(PT.tablaWord({}, P).length + PT.faltan(P).length + PT.inversion(P, {}).length + PT.guardia(UV, PT.lista(P)).length, 0);
  assert.equal(PT.notaDoc(P, 'Certificado de dominio vigente'), '');
});

console.log(`\n${n} pruebas OK\n`);
