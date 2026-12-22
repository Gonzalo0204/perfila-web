// core/llm_writer.js
// Arma el contexto normativo y los pedidos por capítulo. Las cifras vienen de calc_engine (vía chapter_runner);
// el modelo solo redacta. En la web los capítulos se piden en paralelo a /api/claude (ver api/informe.js);
// generarInformeCompleto es la versión de línea de comandos (tests/test_menor_5000.js).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { prepararPlanRedaccion, cargarMasterParams } from './chapter_runner.js';
import { ejecutarEditorCoherencia } from './agents/editor_agent.js';
import { runQATextos } from './qa_validator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function construirContextoFril(projectData, masterParams, matriz) {
  const fril = masterParams?.fril_2026;
  if (!fril) return '';

  const montoUtm = Number(matriz.monto_utm || 0);
  const utmClp = Number(fril.utm_base_valor_clp || 69751);
  const montoClp = Number(matriz.monto_clp || 0);

  const prohibiciones = (fril.prohibiciones || []).map((p) => `  - ${p}`).join('\n');
  const checklist = (fril.checklist_bip || []).map((c) => `  - [ ] ${c}`).join('\n');

  return `
=== PARÁMETROS OFICIALES FRIL 2026 (USO OBLIGATORIO) ===
- Resolución base: ${fril.resolucion}
- Normativa de rendición vigente: ${fril.normativa_rendicion}
- Lineamiento 2026: ${fril.lineamiento_2026}
- Valor UTM oficial (${fril.utm_base_fecha}): $${utmClp.toLocaleString('es-CL')} (NO uses valores referenciales ni de otros meses)
- Tope máximo FRIL: ${fril.tope_utm.toLocaleString('es-CL')} UTM ($${Number(fril.tope_clp).toLocaleString('es-CL')})
- Monto del proyecto: ${montoUtm.toLocaleString('es-CL')} UTM = $${montoClp.toLocaleString('es-CL')} (calculado por el motor con la UTM de enero 2026)
- Plazos clave: Postulación hasta ${fril.plazo_postulacion} | Admisibilidad máxima ${fril.plazo_admisibilidad} | Ejecución hasta ${fril.plazo_ejecucion_meses} meses
- Prohibiciones del instructivo:
${prohibiciones}
- Checklist obligatorio Portal BIP:
${checklist}
=======================================================
`;
}

function construirContextoMenor5000(projectData, masterParams, matriz) {
  const m5k = masterParams?.fndr_menor_5000_2026;
  if (!m5k) return '';

  const montoUtm = Number(matriz.monto_utm || 0);
  const utmClp = Number(m5k.utm_base_valor_clp || 69751);
  const montoClp = Number(matriz.monto_clp || 0);
  const tipologia = String(projectData.tipologia || '').toLowerCase();

  // Reglas y porcentajes obligatorios por tipología (Págs. 12-13 y 16 del Instructivo Res. Ex. N° 453/2026)
  const reglasPorTipologia = {
    deporte: `
  - TIPOLOGÍA "DEPORTE" (Canchas, Multicanchas, Luminarias, Polideportivos, Espacios deportivos en plazas):
    * REGLA DE PORCENTAJE: Si es un espacio deportivo en plaza, AL MENOS EL 50% del presupuesto total (>= ${(montoUtm * 0.5).toLocaleString('es-CL', { maximumFractionDigits: 2 })} UTM / $${Math.ceil(montoClp * 0.5).toLocaleString('es-CL')}) DEBE tener enfoque estrictamente deportivo (carpeta/superficie deportiva, arcos, cierres perimetrales deportivos, iluminación de cancha, graderías, máquinas de ejercicio, etc.).
    * NO requiere aprobación del IND (Nota pág. 16).
    * Si incorpora áreas verdes o paisajismo, exigir Certificado de Aprobación Guía SbN.`,
    areas_verdes: `
  - TIPOLOGÍA "ÁREAS VERDES" (Plazas, Platabandas, Bandejones, Espacios públicos):
    * REGLA OBLIGATORIA: Debe considerar forestación o reforestación urbana cumpliendo la Guía de Diseño con Soluciones Basadas en la Naturaleza (SbN).
    * DOCUMENTO OBLIGATORIO: Certificado de Aprobación Guía SbN en el expediente BIP.
    * El foco presupuestario principal debe estar en paisajismo sustentable, riego tecnificado, sombreaderos, pavimentos/accesibilidad universal y mobiliario.`,
    calzadas: `
  - TIPOLOGÍA "CALZADAS" (Ciclovías, Demarcación vial, Luminarias viales, Señaléticas, Elementos de seguridad vial, Semaforización, Bandejones):
    * REGLA DOCUMENTAL: Si es vía de tuición SERVIU, exige Informe Favorable o Pre-Informe Técnico SERVIU. Si es vía tuición MOP, exige Oficio de ingreso a Oficina Provincial de Vialidad + compromiso de alcalde de no ejecución hasta aprobación + certificado de vía no concesionada.
    * Si interviene semaforización o señalización de tránsito, considerar aprobación UOCT.
    * Prohibido si requiere SEIM (Ley N° 20.958).`,
    veredas: `
  - TIPOLOGÍA "VEREDAS" (Aceras, Platabandas, Luminarias peatonales, Paraderos):
    * REGLA DOCUMENTAL: Planos de accesibilidad universal obligatorios (continuidad, rebajes, podotáctil según OGUC).
    * Si interviene vías de tuición SERVIU o MOP, exige Pre-Informe Técnico SERVIU o Ingreso Vialidad MOP + compromiso de no ejecución.`
  };

  const reglaTipologiaActiva =
    reglasPorTipologia[tipologia] ||
    `  - TIPOLOGÍA NO ESPECIFICADA ("${projectData.tipologia || 'vacía'}"): Verificar si corresponde a Calzadas, Veredas, Deporte (>=50% si es en plaza) o Áreas Verdes (Guía SbN obligatoria).`;

  const prohibiciones = (m5k.prohibiciones || []).map((p) => `  - ${p}`).join('\n');
  const checklist = (m5k.checklist_bip || []).map((c) => `  - [ ] ${c}`).join('\n');

  return `
=== PARÁMETROS OFICIALES GORE SUBT. 31 MENOR A 5.000 UTM 2026 (USO OBLIGATORIO) ===
- Proyecto: ${projectData.nombre}
- Comuna / Sector: ${projectData.comuna || '[sin definir]'} / ${projectData.sector || '[sin definir]'}
- Tipología declarada: ${projectData.tipologia || '[sin definir]'}
- Resolución base: ${m5k.resolucion}
- Marco normativo: ${m5k.marco_normativo}
- Descriptor obligatorio Ficha IDI: "${m5k.descriptor_ficha_idi}"
- Indicador de evaluación exigido: ${m5k.indicador_evaluacion}
- Valor UTM oficial (${m5k.utm_base_fecha}): $${utmClp.toLocaleString('es-CL')} (NO uses valores referenciales ni de otros meses)
- Tope estricto: < ${m5k.tope_utm_exclusivo.toLocaleString('es-CL')} UTM (< $${Number(m5k.tope_clp_exclusivo).toLocaleString('es-CL')})
- Monto del proyecto: ${montoUtm.toLocaleString('es-CL')} UTM = $${montoClp.toLocaleString('es-CL')} (calculado por el motor con la UTM de enero 2026)
- Plazo máximo respuesta observaciones UEI: ${m5k.plazo_respuesta_observaciones_dias_corridos} días corridos
- Procesos válidos: ${(m5k.procesos_validos || []).join(', ')}

- REGLAS ESPECÍFICAS DE LA TIPOLOGÍA (CUMPLIMIENTO ESTRICTO EN PRESUPUESTO Y REDACCIÓN):
${reglaTipologiaActiva}

- Prohibiciones del instructivo:
${prohibiciones}
- Checklist obligatorio Portal BIP:
${checklist}
===================================================================================
`;
}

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
  const linea = String(projectData.linea_financiamiento || '').toLowerCase();
  if (linea === 'fril') return construirContextoFril(projectData, masterParams, matriz);
  if (linea === 'fndr_menor_5000') return construirContextoMenor5000(projectData, masterParams, matriz);
  return '';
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
