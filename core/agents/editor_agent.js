// Core/agents/editor_agent.js
export function ejecutarEditorCoherencia(projectData, capitulosRedactados) {
  console.log(`\n[Editor_Agent] Verificando coherencia final para "${projectData.nombre}"...`);

  const hallazgos = [];
  const textoTotal = capitulosRedactados.map((c) => c.texto).join('\n\n');

  // 1. Verificar que no queden marcadores vacíos o pendientes
  if (textoTotal.includes('[DATO PENDIENTE]') || textoTotal.includes('TBD')) {
    hallazgos.push('Se detectaron marcadores [DATO PENDIENTE] que requieren dato del usuario.');
  }

  // 2. Verificar que el monto UTM validado aparezca en el informe (acepta 4500, 4.500, 4,500)
  const montoStr = String(projectData.monto_utm);
  const textoSinSeparadores = textoTotal.replace(/[.\s,]/g, '');
  const apareceMonto =
    textoTotal.includes(montoStr) || textoSinSeparadores.includes(montoStr);

  if (projectData.monto_utm && !apareceMonto) {
    hallazgos.push(`El monto validado (${montoStr} UTM) no aparece mencionado en el borrador.`);
  }

  const aprobado = hallazgos.length === 0;
  console.log(
    aprobado
      ? '  [Editor_Agent] ✅ Coherencia verificada sin observaciones.'
      : `  [Editor_Agent] ⚠️ ${hallazgos.length} observación(es) detectada(s).`
  );

  return {
    aprobado,
    hallazgos
  };
}