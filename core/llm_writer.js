// core/llm_writer.js
// Arma el contexto normativo y los pedidos por capítulo. Las cifras vienen de calc_engine (vía chapter_runner);
// el modelo solo redacta. En la web los capítulos se piden en paralelo a /api/claude (ver api/informe.js);
// generarInformeCompleto es la versión de línea de comandos (tools/informe.mjs).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { prepararPlanRedaccion, cargarMasterParams } from './chapter_runner.js';
import { ejecutarEditorCoherencia } from './agents/editor_agent.js';
import { runQATextos } from './qa_validator.js';
import { modalidadDe } from './modalidades/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function llamarClaude(promptUsuario, apiKey) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: process.env.PERFILA_MODEL_CORE || 'claude-sonnet-5-5',
      max_tokens: 16000,
      messages: [{ role: 'user', content: promptUsuario }]
    })
  });
  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Error API Claude (${response.status}): ${errText.replace(/sk-ant-[\w-]+/g, 'sk-ant-…')}`);
  }
  const data = await response.json();
  const bloqueTexto = data.content.find((b) => b.type === 'text');
  return bloqueTexto ? bloqueTexto.text : '';
}

export function construirContextoNormativo(projectData, masterParams, matriz) {
  return modalidadDe(projectData).contexto({ projectData, masterParams, matriz });
}

/**
 * Todo lo que no usa IA: QA, matriz numérica y los pedidos listos para enviar (uno por capítulo).
 * Lo usa api/informe.js y la versión de línea de comandos.
 */
export function prepararInforme(projectData, masterParams = cargarMasterParams()) {
  const planRes = prepararPlanRedaccion(projectData, masterParams);
  if (!planRes.listo) return planRes;
  const contexto = construirContextoNormativo(projectData, masterParams, planRes.matriz);
  return {
    ...planRes,
    capitulos: planRes.plan.map((cap) => ({
      capitulo_id: cap.capitulo_id,
      titulo: cap.titulo,
      prompt: contexto ? `${contexto}\n${cap.instruccion_llm}` : cap.instruccion_llm
    }))
  };
}

/** Quita el título que el modelo a veces repite al inicio del capítulo. */
export function limpiarCapitulo(texto) {
  return corregirConjuncion(String(texto || '').replace(/^\s*#{1,2}\s+[^\n]*\n+/, '').trim());
}

/** "e" solo va antes de palabras que empiezan con el sonido i (i-, hi-, no hie-/hia-): "e agrupa" → "y agrupa". */
export function corregirConjuncion(t) {
  return String(t || '').replace(/(^|[\s(,;])e(\s+)(?=[a-záéíóúñü])(?![iíIÍ]|h[iíIÍ](?![aeoáéó]))/g, '$1y$2');
}

/** Ensambla el informe en Markdown con los capítulos redactados (en el orden del plan). */
export function ensamblarInforme(projectData, prep, textos) {
  const M = prep.matriz;
  const partes = [
    `# ${projectData.nombre}\n`,
    `**ID Proyecto:** ${projectData.project_id || ''}  `,
    `**Línea / Metodología:** ${prep.ruta_metodologia}  `,
    `**Año Base:** ${projectData.anio_base} | **TSD:** ${M.tsd} | **Monto:** ${M.monto_clp ? `$${M.monto_clp.toLocaleString('es-CL')} = ${M.monto_utm.toLocaleString('es-CL')} UTM (UTM ${M.utm.fecha}: $${M.utm.valor.toLocaleString('es-CL')})` : '[completar]'}\n`,
    `---\n`
  ];
  prep.capitulos.forEach((c, i) => partes.push(`\n## ${c.titulo}\n\n${limpiarCapitulo(textos[i])}\n`));
  return partes.join('\n');
}

export async function generarInformeCompleto(projectData) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error('Falta la variable de entorno ANTHROPIC_API_KEY. Defínela en la terminal antes de ejecutar.');
  }

  console.log(`\n========================================`);
  console.log(`PERFILA MULTI-AGENTE: ${projectData.nombre}`);
  console.log(`========================================`);

  console.log(`\n[QA_Agent] Cerrando la matriz numérica y auditando reglas normativas...`);
  const prep = prepararInforme(projectData);
  if (!prep.listo) {
    console.log(`[QA_Agent] BLOQUEADO EN ${prep.etapa_detenida}:`);
    prep.errores.forEach((e) => console.log(' -', e));
    return null;
  }
  (prep.advertencias || []).forEach((w) => console.log('[QA_Agent] Advertencia:', w));
  const M = prep.matriz;
  console.log(`[Calc_Engine] Monto ${M.monto_clp.toLocaleString('es-CL')} = ${M.monto_utm} UTM` + (M.evaluacion ? ` | VAC ${M.evaluacion.vac.toLocaleString('es-CL')} | CAE ${M.evaluacion.cae.toLocaleString('es-CL')}` : ''));
  console.log(`[Router_Agent] Metodología: "${prep.ruta_metodologia}" (${prep.total_capitulos} capítulos).`);

  const outDir = path.join(__dirname, '..', 'output', String(projectData.project_id || 'sin-id').replace(/[^\w.-]/g, '_'));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'matriz.json'), JSON.stringify(M, null, 2), 'utf8');

  // Writer_Agent: los capítulos en paralelo (cada uno es independiente: las cifras ya están cerradas).
  console.log(`\n[Writer_Agent] Redactando ${prep.capitulos.length} capítulos en paralelo...`);
  const textos = await Promise.all(
    prep.capitulos.map(async (cap) => {
      const texto = apiKey === 'MOCK'
        ? `### Borrador simulado\n\nTexto de prueba del capítulo "${cap.titulo}" por ${M.monto_utm} UTM.`
        : await llamarClaude(cap.prompt, apiKey);
      fs.writeFileSync(path.join(outDir, `${cap.capitulo_id}.md`), texto, 'utf8');
      console.log(`  [Writer_Agent] ${cap.capitulo_id} listo.`);
      return texto;
    })
  );

  const revision = ejecutarEditorCoherencia(projectData, prep.capitulos.map((c, i) => ({ ...c, texto: textos[i] })), M);
  const qaT = runQATextos(Object.fromEntries(prep.capitulos.map((c, i) => [c.titulo, textos[i]])), projectData, M);
  if (!qaT.aprobado) { revision.aprobado = false; revision.hallazgos = (revision.hallazgos || []).concat(qaT.errores); }
  if (!revision.aprobado) {
    console.log('  [Editor_Agent] Observaciones encontradas:');
    revision.hallazgos.forEach((h) => console.log('   -', h));
  }

  const archivoFinal = path.join(outDir, 'INFORME_COMPLETO.md');
  fs.writeFileSync(archivoFinal, ensamblarInforme(projectData, prep, textos), 'utf8');
  console.log(`\nInforme final en: ${archivoFinal}\n`);
  return archivoFinal;
}
export { promptOfertaActual, promptOperacion, OPCIONES_OPERACION } from './prompts_campos.js';
