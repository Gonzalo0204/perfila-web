// core/elegibilidad.js
// Qué líneas de financiamiento puede usar un proyecto según su comuna, tipología y monto.
// Fuente: core/comunas_fril_2026.json (FRIL 2026, Res. Ex. N° 694/2026 del Gobierno de Santiago: 18 comunas
// rurales, lineamiento Vialidad y Movilidad Rural de la Ley N° 21.692, tope 5.000 UTM) y Res. Ex. N° 453/2026
// (proyectos menores a 5.000 UTM). Las reglas de comuna son de la Región Metropolitana: en otras regiones FRIL
// queda habilitado con el aviso de revisar el instructivo regional.
// Funciona en Node (api/informe, tests) y en el navegador (app/index.html lo carga como módulo): el JSON se lee
// con fs en Node y con fetch en el navegador.

const URL_CFG = new URL('./comunas_fril_2026.json' + new URL(import.meta.url).search, import.meta.url);
export const FRIL_2026 = typeof window === 'undefined'
  ? JSON.parse((await import('node:fs')).readFileSync(URL_CFG, 'utf8'))
  : await (await fetch(URL_CFG)).json();

// Líneas que evalúa Perfila, en orden de preferencia cuando más de una aplica.
export const LINEAS = {
  fril: 'FRIL',
  fndr_menor_5000: 'FNDR, Subtítulo 31 menor a 5.000 UTM',
  fndr_sni: 'FNDR · SNI (con RS del MDSF)',
  circular_33: 'FNDR, Circular 33',
  fndr_8: 'FNDR 8%'
};

export const normalizar = (texto = '') =>
  String(texto ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Tipologías FRIL de la app (gen3.js) que calzan con el lineamiento Vialidad y Movilidad Rural.
const ALIAS_FRIL = {
  'fril-veredas': 'veredas',
  'fril-luminarias': 'iluminacion_publica',
  'fril-paradero': 'paraderos'
};
const clave = (t) => normalizar(t).replace(/^v:/, '').replace(/[\s-]+/g, '_');

export function tipologiaFril(tipologia, cfg = FRIL_2026) {
  const t = normalizar(tipologia).replace(/^v:/, '');
  const k = ALIAS_FRIL[t] || clave(t);
  return cfg.tipologias_permitidas.find((x) => clave(x) === k) || null;
}

export const esRM = (region) => !region || /metropolitana|santiago/.test(normalizar(region));

export function esComunaRuralFril(comuna, cfg = FRIL_2026) {
  const c = normalizar(comuna);
  return cfg.comunas_rurales_elegibles.some((x) => normalizar(x.nombre) === c);
}

// Línea de financiamiento de Perfila (core/desde_web.js o la vía de la app) → clave de esta tabla.
export function lineaDe(linea) {
  const l = normalizar(linea);
  if (!l) return '';
  if (l === 'fril' || l.startsWith('fril')) return 'fril';
  if (l === 's31' || l.includes('menor_5000') || l.includes('menor a 5.000')) return 'fndr_menor_5000';
  if (l === 'c33' || l.startsWith('circular_33') || l.includes('circular 33')) return 'circular_33';
  if (l === 'f8' || l.includes('8%') || l === 'fndr_8') return 'fndr_8';
  if (l === 'sni' || l.includes('sni') || l.includes('31.02')) return 'fndr_sni';
  return l;
}

const pesos = (n) => '$' + Math.round(n).toLocaleString('es-CL');

// { comuna, tipologia, monto (CLP, opcional), region (opcional), linea (opcional), tipologiaNombre (opcional) }
// → { elegibles, bloqueadas: [{linea, motivo}], recomendada, requisitosAdicionales, avisos, linea? }
// tipologiaNombre (opcional): nombre para mostrar en el motivo cuando tipologia es un código de la app.
export function evaluarElegibilidad({ comuna, tipologia = '', monto = 0, region = '', linea = '', tipologiaNombre = '' } = {}, cfg = FRIL_2026) {
  const tipologiaNorm = normalizar(tipologia);
  const m = Number(monto) || 0;
  const rm = esRM(region);
  const elegibles = [];
  const bloqueadas = [];
  const avisos = [];

  // 1. FRIL 2026 (Res. Ex. N° 694/2026, Gobierno de Santiago)
  if (!rm) {
    elegibles.push('fril');
    avisos.push(`Las reglas de comuna y tipología de FRIL cargadas son de la Región Metropolitana (${cfg.resolucion}). Revisa el instructivo FRIL de tu región.`);
  } else if (!String(comuna || '').trim()) {
    bloqueadas.push({
      linea: 'fril',
      motivo: `Falta la comuna. FRIL 2026 (${cfg.resolucion}) solo aplica a las 18 comunas rurales.`
    });
  } else if (!esComunaRuralFril(comuna, cfg)) {
    bloqueadas.push({
      linea: 'fril',
      motivo: `${comuna} es comuna urbana. FRIL 2026 (${cfg.resolucion}) solo aplica a las 18 comunas rurales.`
    });
  } else if (tipologia && !tipologiaFril(tipologia, cfg)) {
    bloqueadas.push({
      linea: 'fril',
      motivo: `La tipología "${tipologiaNombre || tipologia}" no corresponde a ${cfg.lineamiento}.`
    });
  } else if (m > cfg.tope_clp) {
    bloqueadas.push({
      linea: 'fril',
      motivo: `El monto supera el tope FRIL 2026 de ${cfg.tope_utm.toLocaleString('es-CL')} UTM (${pesos(cfg.tope_clp)}).`
    });
  } else {
    elegibles.push('fril');
  }

  // 2. Subtítulo 31 menor a 5.000 UTM (Res. Ex. N° 453/2026): bajo 5.000 UTM, sin RS.
  if (m > 0 && m >= cfg.tope_clp) {
    bloqueadas.push({
      linea: 'fndr_menor_5000',
      motivo: `El monto alcanza o supera las ${cfg.tope_utm.toLocaleString('es-CL')} UTM (${pesos(cfg.tope_clp)}).`
    });
  } else {
    elegibles.push('fndr_menor_5000');
  }

  // 3. Las demás vías no dependen de la comuna: FNDR · SNI (con RS), Circular 33 y 8%.
  elegibles.push('fndr_sni', 'circular_33', 'fndr_8');

  // Requisitos automáticos según tipología (Res. Ex. N° 453/2026: áreas verdes con la guía SbN).
  const requisitosAdicionales = [];
  if (rm && (tipologiaNorm.includes('plaza') || tipologiaNorm.includes('area') || tipologiaNorm.includes('verde') || tipologiaNorm.includes('espacio-publico'))) {
    requisitosAdicionales.push(
      'Incorporar criterios de la Guía de Diseño con Soluciones Basadas en la Naturaleza (SbN) y adjuntar Certificado de Aprobación Guía SbN.'
    );
  }

  const r = { elegibles, bloqueadas, recomendada: elegibles[0] || null, requisitosAdicionales, avisos };
  const l = lineaDe(linea);
  if (l) {
    const b = bloqueadas.find((x) => x.linea === l);
    r.linea = { linea: l, elegible: !b && elegibles.includes(l), motivo: b ? b.motivo : '' };
  }
  return r;
}
