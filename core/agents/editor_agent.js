// core/agents/editor_agent.js
// Revisión de coherencia sin IA: marcadores pendientes, monto validado y montos que no salen del motor.

// Todos los números de la matriz (y de los datos del proyecto) que el texto puede citar.
function cifrasPermitidas(projectData, matriz) {
  const set = new Set();
  const visitar = (x) => {
    if (x == null) return;
    if (typeof x === 'number' && Number.isFinite(x)) {
      set.add(Math.round(x));
      set.add(Math.round(x / 1e6 * 10) / 10); // "$298,6 millones"
      return;
    }
    if (typeof x === 'object') Object.values(x).forEach(visitar);
  };
  visitar(matriz);
  Object.values(projectData || {}).forEach((v) => { if (typeof v === 'number') visitar(v); });
  return set;
}

// Montos en pesos escritos en el texto ($ 62.000.000, $298.604.031). Ignora cifras chicas (< $100.000).
function montosDelTexto(texto) {
  const out = [];
  const re = /\$\s?(\d{1,3}(?:\.\d{3})+)(?![\d.,]*\s*(?:millones|MM))/g;
  let m;
  while ((m = re.exec(texto))) {
    const n = Number(m[1].replace(/\./g, ''));
    if (n >= 100000) out.push(n);
  }
  return out;
}

export function ejecutarEditorCoherencia(projectData, capitulosRedactados, matriz = null) {
  const hallazgos = [];
  const textoTotal = capitulosRedactados.map((c) => c.texto).join('\n\n');

  // 1. Marcadores pendientes
  const pend = (textoTotal.match(/\[(?:DATO PENDIENTE|completar)[^\]]*\]/gi) || []).length;
  if (pend || textoTotal.includes('TBD')) {
    hallazgos.push(`Quedan ${pend} marcador(es) [completar] que requieren dato del usuario.`);
  }

  // 2. El monto validado aparece en el informe
  const monto = matriz?.monto_clp || 0;
  const montoUtm = matriz?.monto_utm || Number(projectData.monto_utm || 0);
  const sinSep = textoTotal.replace(/[.\s,]/g, '');
  if (monto && !sinSep.includes(String(monto)) && !sinSep.includes(String(Math.round(montoUtm)))) {
    hallazgos.push(`El monto validado ($${monto.toLocaleString('es-CL')} = ${montoUtm} UTM) no aparece en el borrador.`);
  }

  // 3. Montos que no salen del motor de cálculo (posibles cifras inventadas)
  if (matriz) {
    const ok = cifrasPermitidas(projectData, matriz);
    const ajenos = [...new Set(montosDelTexto(textoTotal).filter((n) => !ok.has(n)))];
    if (ajenos.length) {
      hallazgos.push(`Montos que no vienen del motor de cálculo (revisar si el modelo los inventó): ${ajenos.slice(0, 12).map((n) => '$' + n.toLocaleString('es-CL')).join(', ')}${ajenos.length > 12 ? '…' : ''}.`);
    }
  }

  return { aprobado: hallazgos.length === 0, hallazgos };
}
