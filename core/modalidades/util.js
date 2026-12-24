// core/modalidades/util.js — ayudas sin reglas de ninguna vía.
import fs from 'fs';

export const leer = (archivo) => JSON.parse(fs.readFileSync(new URL(archivo, import.meta.url), 'utf8'));
export const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
export const pesos = (n) => '$' + Math.round(n).toLocaleString('es-CL');
export const pct = (n) => (Math.round(n * 100) / 100).toLocaleString('es-CL') + ' %';
export const lista = (xs, marca = '-') => (xs || []).map((x) => `  ${marca} ${x}`).join('\n');
/** Dato declarado (distinto de vacío). Un dato que falta se avisa; no se supone. */
export const hay = (x) => x !== undefined && x !== null && x !== '';
