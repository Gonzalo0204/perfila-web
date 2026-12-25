// tests/test_modalidades.js — reglas propias de cada modalidad y prueba de que no se mezclan (node tests/test_modalidades.js)
// Sin IA y sin red. Funciona también en una copia sin app/ (carpeta local). Todos los casos son ficticios: el repositorio es público.
import assert from 'assert/strict';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { REGIONES as REG8, contexto as contexto8 } from '../core/modalidades/fndr_8.js';
import { normalizar } from '../core/elegibilidad.js';
import { runQAAudit } from '../core/qa_validator.js';
import { prepararInforme } from '../core/llm_writer.js';
import { cargarMasterParams } from '../core/chapter_runner.js';
import { ejecutarEditorCoherencia } from '../core/agents/editor_agent.js';
import { proyectoDesdeWeb } from '../core/desde_web.js';
import { MODALIDADES, modalidadDe } from '../core/modalidades/index.js';
import { PARAMS as C33 } from '../core/modalidades/circular_33.js';
import { atencionesSAR, escalaDeporte } from '../core/modalidades/sni.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MP = cargarMasterParams();
let n = 0;
const ok = (nombre, fn) => { fn(); n++; console.log('  ✓', nombre); };
const obra = (monto_clp, categoria = 'Obras civiles') => [{ partida: 'Partida', categoria, monto_clp }];
const om = [{ componente: 'Mantención', monto_anual_clp: 2000000 }];
const base = { nombre: 'Iniciativa Demo', comuna: 'Pirque', region: 'Metropolitana de Santiago', anio_base: '2026', tasa_descuento: 0.055, horizonte_evaluacion_anios: 10, etapa: 'ejecucion' };

// Un caso válido por línea. Cada uno debe aprobar la QA y llegar a los pedidos de redacción.
const CASOS = {
  fril: { ...base, linea_financiamiento: 'fril', tipologia: 'veredas', terreno_regularizado: true, presupuesto: obra(90000000), om },
  fndr_menor_5000: { ...base, linea_financiamiento: 'fndr_menor_5000', tipologia: 'veredas', presupuesto: obra(90000000), om },
  circular_33_conservacion: { ...base, linea_financiamiento: 'circular_33_conservacion', costo_reposicion_clp: 400000000, presupuesto: obra(90000000), om },
  circular_33_activos: { ...base, linea_financiamiento: 'circular_33_activos', cotizaciones_respaldo: 3, presupuesto: obra(90000000, 'Equipos'), om },
  circular_33_estudios: { ...base, linea_financiamiento: 'circular_33_estudios', tiene_tdr: true, presupuesto: obra(40000000, 'Consultorías') },
  circular_33_emergencia: { ...base, linea_financiamiento: 'circular_33_emergencia', acto_emergencia: 'Decreto demo', costo_reposicion_clp: 400000000, presupuesto: obra(90000000), om },
  fndr_8: { ...base, linea_financiamiento: 'fndr_8', linea_8: 'deporte', antiguedad_anios: 3, presupuesto: [
    { partida: 'Monitores', item_8: 'honorarios', monto_clp: 4000000 }, { partida: 'Implementos', categoria: 'Equipamiento', item_8: 'inversion', monto_clp: 3500000 }, { partida: 'Afiches', item_8: 'difusion', monto_clp: 500000 }] },
  fndr_sni: { ...base, linea_financiamiento: 'fndr_sni', sector: 'cultura', tipologia: 'cultura', horizonte_evaluacion_anios: 20, presupuesto: obra(2000000000), om }
};
const qa = (linea, cambios = {}) => runQAAudit({ ...CASOS[linea], ...cambios }, MP);
const bloquea = (linea, cambios, codigo) => { const r = qa(linea, cambios); assert.ok(r.errores_criticos.some((e) => e.includes(codigo)), `${codigo} no salió: ${r.errores_criticos}`); };
const avisa = (linea, cambios, codigo) => { const r = qa(linea, cambios); assert.ok(r.advertencias.some((e) => e.includes(codigo)), `${codigo} no salió: ${r.advertencias}`); assert.ok(!r.errores_criticos.some((e) => e.includes(codigo))); };

console.log('\nModalidades');

ok('cada línea tiene caso, reglas y metodología propias, y su caso válido aprueba', () => {
  assert.deepEqual(MODALIDADES.flatMap((m) => m.lineas).sort(), Object.keys(CASOS).sort());
  const rutas = new Set();
  for (const [linea, p] of Object.entries(CASOS)) {
    const prep = prepararInforme(p, MP);
    assert.ok(prep.listo, `${linea}: ${prep.errores}`);
    assert.equal(prep.ruta_metodologia, linea);
    rutas.add(modalidadDe(p).metodologia(p).join('/'));
  }
  assert.equal(rutas.size, Object.keys(CASOS).length, 'dos líneas comparten esqueleto');
});

ok('ningún pedido trae parámetros ni reglas de otra modalidad', () => {
  const HUELLA = {
    fril: /Res\w*\.? ?Ex\w*\.? N° 694|PARÁMETROS OFICIALES FRIL|tope máximo FRIL/i,
    menor_5000: /N° 453 \(|MENOR A 5\.000 UTM 2026|Guía SbN|enfoque deportivo/i,
    circular_33: /PARÁMETROS CIRCULAR 33|Oficio Circular N° 33/i,
    fndr_8: /FONDO 8 %|N° 138 \(/i,
    sni: /PARÁMETROS OFICIALES SNI|Requiere RATE RS/i
  };
  for (const [linea, p] of Object.entries(CASOS)) {
    const propia = modalidadDe(p).id;
    const texto = prepararInforme(p, MP).capitulos.map((c) => c.prompt).join('\n');
    assert.match(texto, HUELLA[propia], linea);
    Object.entries(HUELLA).filter(([k]) => k !== propia).forEach(([k, re]) => assert.doesNotMatch(texto, re, `${linea} trae reglas de ${k}`));
  }
});

ok('las cuatro líneas de Circular 33 no comparten restricciones', () => {
  const t = (l) => prepararInforme(CASOS[l], MP).capitulos.map((c) => c.prompt).join('\n');
  assert.doesNotMatch(t('circular_33_activos'), /30 % del costo de reposición|Accesibilidad universal|EJECUCIÓN DE LAS OBRAS/);
  assert.doesNotMatch(t('circular_33_conservacion'), /cotizaciones, o proveedor único|catástrofe/);
  assert.doesNotMatch(t('circular_33_estudios'), /VAC:|IVA 19|Accesibilidad universal|costos anuales de operación/);
});

ok('el core compartido no nombra resoluciones ni códigos de una modalidad', () => {
  for (const f of ['qa_validator.js', 'llm_writer.js', 'chapter_runner.js', 'agents/editor_agent.js']) {
    const s = fs.readFileSync(path.join(RAIZ, 'core', f), 'utf8');
    assert.doesNotMatch(s, /QA-(FRIL|M5K|C33|F8|SAR|SAL|DEP|SNI)|Res\. Ex\.|===? '(fril|fndr_|circular_33)/, f);
  }
});

ok('cada carpeta de metodología tiene su guía SKILL.md, con la línea y la prueba', () => {
  for (const d of fs.readdirSync(path.join(RAIZ, 'methodologies'))) {
    const s = fs.readFileSync(path.join(RAIZ, 'methodologies', d, 'SKILL.md'), 'utf8');
    assert.match(s, /No mezclar/, d);
    assert.match(s, /node tests\/test_\w+\.js/, d);
    if (d !== '_template') (s.match(/`[\w/]+\.(?:js|json)`/g) || []).map((x) => x.slice(1, -1)).forEach((f) => assert.ok(fs.existsSync(path.join(RAIZ, f)) || (/^(app|tests)\//.test(f) && !fs.existsSync(path.join(RAIZ, 'app'))) || fs.existsSync(path.join(RAIZ, 'methodologies', d, f)), `${d}/SKILL.md nombra ${f}, que no existe`));
  }
});

ok('una línea desconocida se detiene, sin reglas prestadas', () => {
  const r = runQAAudit({ ...CASOS.fril, linea_financiamiento: 'fondo_inventado' }, MP);
  assert.ok(r.errores_criticos.some((e) => e.includes('QA-LINEA')));
  assert.equal(prepararInforme({ ...CASOS.fril, linea_financiamiento: 'fondo_inventado' }, MP).listo, false);
});

ok('solo la vía SNI admite RS y RATE en el texto', () => {
  const cap = [{ titulo: 'x', texto: 'Se adjuntará la RS del proyecto.' }];
  for (const [linea, p] of Object.entries(CASOS)) {
    const h = ejecutarEditorCoherencia(p, cap).hallazgos.some((x) => x.includes('Menciona RS'));
    assert.equal(h, linea !== 'fndr_sni', linea);
  }
});

console.log('\nFRIL');
ok('tope de 5.000 UTM inclusive, terreno y prohibiciones', () => {
  assert.ok(qa('fril', { presupuesto: obra(348755000) }).aprobado);
  assert.equal(qa('fril', { presupuesto: obra(348755001) }).aprobado, false);
  bloquea('fril', { terreno_regularizado: false }, 'QA-FRIL-02');
  bloquea('fril', { es_mantencion: true }, 'QA-FRIL-04');
  bloquea('fril', { cronograma: { plazo_dias: 390 } }, 'QA-FRIL-05');
});

console.log('\nCircular 33');
ok('conservación: 30 % del costo de reposición, superficie y equipamiento', () => {
  assert.ok(qa('circular_33_conservacion', { costo_reposicion_clp: 300000000 }).aprobado, '30 % exacto se admite');
  bloquea('circular_33_conservacion', { costo_reposicion_clp: 299000000 }, 'QA-C33C-02');
  avisa('circular_33_conservacion', { costo_reposicion_clp: undefined }, 'QA-C33C-02');
  bloquea('circular_33_conservacion', { aumento_superficie_m2: 15 }, 'QA-C33C-01');
  bloquea('circular_33_conservacion', { aumenta_superficie: true }, 'QA-C33C-01');
  bloquea('circular_33_conservacion', { presupuesto: [...obra(70000000), ...obra(14000001, 'Equipamiento')] }, 'QA-C33C-03');
  assert.ok(qa('circular_33_conservacion', { presupuesto: [...obra(70000000), ...obra(14000000, 'Equipamiento')] }).aprobado, '20 % exacto de las obras civiles');
});
ok('conservación de pavimentos y veredas: sin el 30 %, pero sin cambiar la materialidad', () => {
  const v = { es_pavimento: true, costo_reposicion_clp: 100000000 };
  assert.ok(qa('circular_33_conservacion', v).aprobado);
  assert.ok(!qa('circular_33_conservacion', { ...v, costo_reposicion_clp: undefined }).advertencias.some((a) => a.includes('QA-C33C-02')));
  bloquea('circular_33_conservacion', { ...v, cambia_materialidad: true }, 'QA-C33C-05');
  const w = proyectoDesdeWeb({ claves: {}, meta: {}, v: { via: 'c33', tip: 'c33-vial', partidas: [['Veredas', 'm²', 1, 1000000]] } });
  assert.equal(w.proyecto.es_pavimento, true);
});
ok('activos: tres cotizaciones o proveedor único, sin obras', () => {
  bloquea('circular_33_activos', { cotizaciones_respaldo: 2 }, 'QA-C33A-02');
  assert.ok(qa('circular_33_activos', { cotizaciones_respaldo: 1, proveedor_unico: true }).aprobado);
  const dos = { cotizaciones_respaldo: 2, tipo_activo: 'equipamiento' };
  assert.ok(qa('circular_33_activos', dos).aprobado, 'en la RM el equipamiento pide dos');
  bloquea('circular_33_activos', { ...dos, region: 'La Araucanía', comuna: 'Temuco' }, 'QA-C33A-02');
  bloquea('circular_33_activos', { incluye_obra_civil: true }, 'QA-C33A-01');
});
ok('estudios: sin obras y sin exigir operación y mantención', () => {
  bloquea('circular_33_estudios', { presupuesto: obra(40000000) }, 'QA-C33E-01');
  avisa('circular_33_estudios', { tiene_tdr: false }, 'QA-C33E-02');
});
ok('emergencia: acto administrativo y menos del 30 % (desde ahí va al SNI)', () => {
  bloquea('circular_33_emergencia', { acto_emergencia: '' }, 'QA-C33M-01');
  bloquea('circular_33_emergencia', { costo_reposicion_clp: 300000000 }, 'QA-C33M-02');
});
ok('sobre 7.000 UTM avisa del Consejo Regional, igual que la app', () => {
  avisa('circular_33_activos', { presupuesto: obra(490000000, 'Equipos') }, 'QA-C33-01');
  if (fs.existsSync(path.join(RAIZ, 'app'))) assert.match(fs.readFileSync(path.join(RAIZ, 'app/gen3.js'), 'utf8'), new RegExp(`totUTM>${C33.comun.umbral_core_utm.valor}\\b`));
});
ok('la app envía la emergencia a su propia línea, no a conservación', () => {
  const r = proyectoDesdeWeb({ claves: {}, meta: {}, v: { via: 'c33', tip: 'c33-emerg', partidas: [['Reparación', 'gl', 1, 1000000]], costoRepo: 9000000, docs: { decreto: 'ok' } } });
  assert.equal(r.proyecto.linea_financiamiento, 'circular_33_emergencia');
  assert.equal(r.proyecto.costo_reposicion_clp, 9000000);
  assert.ok(r.proyecto.acto_emergencia);
});

ok('las respuestas de admisibilidad de la app llegan al motor, cada una a su regla', () => {
  const de = (v, adm) => proyectoDesdeWeb({ claves: {}, meta: {}, adm, v: { partidas: [['Obra', 'gl', 1, 1000000]], ...v } }).proyecto;
  const f = de({ via: 'fril', tip: 'fril-veredas' }, { fril_frac: 'si', fril_mant: 'si', fril_terr: 'si' });
  assert.deepEqual([f.es_fraccionamiento, f.es_mantencion, f.terreno_regularizado], [true, true, false]);
  const g = de({ via: 'fril', tip: 'fril-veredas' }, { fril_frac: 'no' }); assert.deepEqual([g.es_fraccionamiento, g.es_mantencion, g.terreno_regularizado], [false, false, true]);
  assert.equal(de({ via: 'c33', tip: 'c33-vial' }, { c33_mat: 'si' }).cambia_materialidad, true); assert.equal(de({ via: 'c33', tip: 'c33-cons' }, { c33_sup: 'si' }).aumenta_superficie, true);
  assert.equal(de({ via: 'c33', tip: 'c33-veh', cotiz: [['A', 1000000, 5, 0]] }, { c33_obra: 'si' }).incluye_obra_civil, true);
});

console.log('\nFNDR 8 %');
const items = (difusion, inversion, resto) => [{ partida: 'a', item_8: 'difusion', monto_clp: difusion }, { partida: 'b', item_8: 'inversion', monto_clp: inversion }, { partida: 'c', item_8: 'honorarios', monto_clp: resto }];
ok('montos por tramo: comunal, seguridad y regional', () => {
  bloquea('fndr_8', { presupuesto: items(700000, 4000000, 7300000) }, 'QA-F8-02');
  assert.ok(qa('fndr_8', { linea_8: 'seguridad_situacional', presupuesto: items(700000, 9000000, 2300000) }).aprobado);
  assert.ok(qa('fndr_8', { comunas_beneficiadas: 3, presupuesto: items(4500000, 10000000, 15500000) }).aprobado);
});
ok('12 meses, 2 años de antigüedad, difusión e inversión', () => {
  assert.ok(qa('fndr_8', { cronograma: { plazo_dias: 360 } }).aprobado);
  bloquea('fndr_8', { cronograma: { plazo_dias: 390 } }, 'QA-F8-03');
  bloquea('fndr_8', { antiguedad_anios: 1 }, 'QA-F8-04');
  bloquea('fndr_8', { presupuesto: items(900000, 3000000, 4100000) }, 'QA-F8-08');
  bloquea('fndr_8', { presupuesto: items(500000, 4500000, 3000000) }, 'QA-F8-09');
  bloquea('fndr_8', { fines_de_lucro: true }, 'QA-F8-01');
});
ok('es un concurso: sin VAC, CAE ni O&M; fuera de la RM no se aplican las bases de la RM', () => {
  const prep = prepararInforme(CASOS.fndr_8, MP);
  assert.equal(prep.matriz.evaluacion, null);
  assert.ok(!prep.matriz.pendientes.some((x) => /operación/.test(x)));
  for (const region of Object.keys(REG8)) {
    const otra = { comuna: 'Comuna Ficticia', region, linea_8: 'deporte' };
    avisa('fndr_8', otra, 'QA-F8-00');
    const t = contexto8({ projectData: otra });
    assert.doesNotMatch(t, /12 meses|N° 138|\$75\.000\.000/, region);
    assert.ok(t.includes(region) && t.includes(REG8[region].resolucion), region);
    assert.equal(qa('fndr_8', otra).errores_criticos.some((e) => /Metropolitana/.test(e)), false);
    for (const x of Object.keys(REG8)) if (x !== region) assert.ok(!t.includes(`, ${x} (`), `${region} cita a ${x}`);
  }
});
ok('bases del 8 % por región: fuente, valores coherentes y lo que falta declarado', () => {
  assert.equal(Object.keys(REG8).length, 15);
  for (const [k, R] of Object.entries(REG8)) {
    assert.equal(Object.keys(REG8).filter((x) => new RegExp(REG8[x].patron).test(normalizar(k))).length, 1, k);
    assert.ok(/^https?:\/\//.test(R.fuente) && R.resolucion && R.anio >= 2025 && Object.keys(R.lineas).length, k);
    assert.doesNotMatch(R.resolucion, /[()]/, `${k}: va entre paréntesis en los avisos`);
    if (!R.plazo_max_meses && !R.plazo_txt) assert.ok((R.falta || []).some((x) => /plazo|bases completas/.test(x)), `${k}: falta declarar el plazo`);
    if (!R.difusion) assert.ok((R.falta || []).some((x) => /difusión|topes/.test(x)), `${k}: falta declarar la difusión`);
    for (const [l, L] of Object.entries(R.lineas)) { assert.ok(L.max >= 1e6 && (L.min || 0) <= L.max, `${k} ${l}`); if (L.areas) assert.equal(Math.max(...L.areas.map((x) => x[1])), L.max, `${k} ${l}`); }
  }
});
ok('límites del 8 % en regiones: monto, plazo, antigüedad, difusión, inversión, honorarios y municipio', () => {
  const ar = { region: 'La Araucanía', linea_8: 'deporte', cronograma: { plazo_dias: 180 }, presupuesto: items(400000, 5000000, 4600000) };
  assert.ok(qa('fndr_8', ar).aprobado);
  bloquea('fndr_8', { ...ar, presupuesto: items(400000, 5000000, 4600001) }, 'QA-F8-02');
  bloquea('fndr_8', { ...ar, cronograma: { plazo_dias: 210 } }, 'QA-F8-03');
  bloquea('fndr_8', { ...ar, antiguedad_anios: 1 }, 'QA-F8-04');
  bloquea('fndr_8', { ...ar, presupuesto: items(600000, 5000000, 4400000) }, 'QA-F8-08');
  bloquea('fndr_8', { ...ar, presupuesto: items(400000, 8100000, 1500000) }, 'QA-F8-09');
  const arica = { region: 'Arica y Parinacota', linea_8: 'cultura', presupuesto: items(400000, 4600000, 5000000) };
  assert.ok(qa('fndr_8', arica).aprobado);
  bloquea('fndr_8', { ...arica, presupuesto: items(400000, 4500000, 5100000) }, 'QA-F8-11');
  bloquea('fndr_8', { region: 'Los Lagos', linea_8: 'deporte', postula_municipio: true, presupuesto: items(100000, 1000000, 1000000) }, 'QA-F8-05');
  avisa('fndr_8', { region: 'Los Lagos', linea_8: 'social', presupuesto: items(100000, 1000000, 1000000) }, 'QA-F8-02');
  bloquea('fndr_8', { region: 'Magallanes', linea_8: 'social', presupuesto: items(200000, 1800000, 2000000) }, 'QA-F8-08');
});

console.log('\nSNI, SAR, CESFAM y deporte');
const SAR = { ...CASOS.fndr_sni, sector: 'salud', tipologia: 'sar', poblacion_anio_10: 45000, visacion_minsal: true };
ok('SAR: atenciones con tope de capacidad, etapa y esqueleto propio', () => {
  assert.deepEqual(atencionesSAR(45000), { demanda: 58500, usadas: 58500, topada: false });
  assert.deepEqual(atencionesSAR(80000), { demanda: 104000, usadas: 65676, topada: true });
  assert.ok(runQAAudit(SAR, MP).aprobado, 'no se le exige la población FONASA del CESFAM');
  assert.ok(runQAAudit({ ...SAR, etapa: 'diseno' }, MP).errores_criticos.some((e) => e.includes('QA-SAR-01')));
  assert.ok(runQAAudit({ ...SAR, poblacion_anio_10: 80000, ue_anuales_evaluacion: 104000 }, MP).errores_criticos.some((e) => e.includes('QA-SAR-03')));
  assert.equal(prepararInforme(SAR, MP).ruta_metodologia, 'salud/sar');
});
ok('CESFAM: población validada por FONASA; otra vía de salud no la hereda', () => {
  assert.ok(runQAAudit({ ...SAR, tipologia: 'cesfam' }, MP).errores_criticos.some((e) => e.includes('QA-SAL-01')));
  assert.ok(qa('circular_33_activos', { sector: 'salud', tipologia: 'ambulancia' }).aprobado);
});
ok('deporte: escala del RIS 2026, horizonte y CAE máximo solo en la vía SNI', () => {
  assert.equal(escalaDeporte({ aumenta_oferta: false }, 7000), 'simplificado');
  assert.equal(escalaDeporte({ aumenta_oferta: true }, 7000), 'mediana');
  assert.equal(escalaDeporte({}, 56000), 'mayor');
  assert.equal(escalaDeporte({ recinto_cerrado: true, aforo_espectadores: 1501 }, 20000), 'alta_competencia');
  const d = { ...CASOS.fndr_sni, sector: 'deportes', tipologia: 'deporte', ue_anuales_evaluacion: 1000 };
  const r = runQAAudit({ ...d, horizonte_evaluacion_anios: 10 }, MP);
  ['QA-DEP-01', 'QA-DEP-02'].forEach((c) => assert.ok(r.advertencias.some((a) => a.includes(c)), c));
  assert.equal(prepararInforme(d, MP).ruta_metodologia, 'deportes/deporte');
  assert.ok(!qa('fndr_menor_5000', { tipologia: 'deporte' }).advertencias.some((a) => a.includes('QA-DEP')));
});
ok('bajo 5.000 UTM avisa la exención; una tipología sin esqueleto usa el general', () => {
  avisa('fndr_sni', { presupuesto: obra(100000000) }, 'QA-SNI-01');
  avisa('fndr_sni', { antiguedad_diseno_anios: 4 }, 'QA-SNI-02');
  assert.equal(prepararInforme(CASOS.fndr_sni, MP).ruta_metodologia, 'fndr_sni');
});

console.log(`\n${n} pruebas OK\n`);
