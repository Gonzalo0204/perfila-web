// Core/llm_writer.js
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { prepararPlanRedaccion } from './chapter_runner.js';
import { ejecutarEditorCoherencia } from './agents/editor_agent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function cargarMasterParams() {
  const ruta = path.join(__dirname, 'sni_master_params.json');
  return JSON.parse(fs.readFileSync(ruta, 'utf8'));
}

function construirContextoFril(projectData, masterParams) {
  const fril = masterParams?.fril_2026;
  if (!fril) return '';

  const montoUtm = Number(projectData.monto_utm || 0);
  const utmClp = Number(fril.utm_base_valor_clp || 69751);
  const montoClp = montoUtm * utmClp;

  const prohibiciones = (fril.prohibiciones || []).map((p) => `  - ${p}`).join('\n');
  const checklist = (fril.checklist_bip || []).map((c) => `  - [ ] ${c}`).join('\n');

  return `
=== PARÁMETROS OFICIALES FRIL 2026 (USO OBLIGATORIO) ===
- Resolución base: ${fril.resolucion}
- Normativa de rendición vigente: ${fril.normativa_rendicion}
- Lineamiento 2026: ${fril.lineamiento_2026}
- Valor UTM oficial (${fril.utm_base_fecha}): $${utmClp.toLocaleString('es-CL')} (NO uses valores referenciales ni de otros meses)
- Tope máximo FRIL: ${fril.tope_utm.toLocaleString('es-CL')} UTM ($${Number(fril.tope_clp).toLocaleString('es-CL')})
- Monto del proyecto: ${montoUtm.toLocaleString('es-CL')} UTM = $${montoClp.toLocaleString('es-CL')} (calculado a UTM enero 2026)
- Plazos clave: Postulación hasta ${fril.plazo_postulacion} | Admisibilidad máxima ${fril.plazo_admisibilidad} | Ejecución hasta ${fril.plazo_ejecucion_meses} meses
- Prohibiciones del instructivo:
${prohibiciones}
- Checklist obligatorio Portal BIP:
${checklist}
=======================================================
`;
}

function construirContextoMenor5000(projectData, masterParams) {
  const m5k = masterParams?.fndr_menor_5000_2026;
  if (!m5k) return '';

  const montoUtm = Number(projectData.monto_utm || 0);
  const utmClp = Number(m5k.utm_base_valor_clp || 69751);
  const montoClp = montoUtm * utmClp;
  const tipologia = String(projectData.tipologia || '').toLowerCase();

  // Reglas y porcentajes obligatorios por tipología (Págs. 12-13 y 16 del Instructivo Res. Ex. N° 453/2026)
  const reglasPorTipologia = {
    deporte: `
  - TIPOLOGÍA "DEPORTE" (Canchas, Multicanchas, Luminarias, Polideportivos, Espacios deportivos en plazas):
    * REGLA DE PORCENTAJE: Si es un espacio deportivo en plaza, AL MENOS EL 50% del presupuesto total (>= ${Math.ceil(montoUtm * 0.5).toLocaleString('es-CL')} UTM / $${Math.ceil(montoClp * 0.5).toLocaleString('es-CL')}) DEBE tener enfoque estrictamente deportivo (carpeta/superficie deportiva, arcos, cierres perimetrales deportivos, iluminación de cancha, graderías, máquinas de ejercicio, etc.).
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
- Monto del proyecto: ${montoUtm.toLocaleString('es-CL')} UTM = $${montoClp.toLocaleString('es-CL')} (calculado a UTM enero 2026)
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
      model: 'claude-sonnet-5-5',
      max_tokens: 16000,
      messages: [{ role: 'user', content: promptUsuario }]
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Error API Claude (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const bloqueTexto = data.content.find((b) => b.type === 'text');
  return bloqueTexto ? bloqueTexto.text : '';
}

export async function generarInformeCompleto(projectData) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      'Falta la variable de entorno ANTHROPIC_API_KEY. Defínela en la terminal antes de ejecutar.'
    );
  }

  const masterParams = cargarMasterParams();
  const linea = (projectData.linea_financiamiento || '').toLowerCase();
  let contextoNormativo = '';
  let utmClp = null;

  if (linea === 'fril') {
    contextoNormativo = construirContextoFril(projectData, masterParams);
    utmClp = masterParams?.fril_2026?.utm_base_valor_clp;
  } else if (linea === 'fndr_menor_5000') {
    contextoNormativo = construirContextoMenor5000(projectData, masterParams);
    utmClp = masterParams?.fndr_menor_5000_2026?.utm_base_valor_clp;
  }

  console.log(`\n========================================`);
  console.log(`🚀 PERFILA MULTI-AGENTE: ${projectData.nombre}`);
  console.log(`========================================`);

  // AGENTE 1 (QA_Agent) + AGENTE 2 (Router_Agent)
  console.log(`\n[QA_Agent] Auditando parámetros y reglas normativas 2026...`);
  const planRes = prepararPlanRedaccion(projectData);

  if (!planRes.listo) {
    console.log(`[QA_Agent] ⛔ BLOQUEADO EN ${planRes.etapa_detenida}:`);
    planRes.errores.forEach((e) => console.log(' -', e));
    return null;
  }

  console.log(`[QA_Agent] ✅ Parámetros validados sin bloqueos.`);
  console.log(
    `[Router_Agent] ✅ Metodología asignada: "${planRes.ruta_metodologia}" (${planRes.total_capitulos} capítulos).`
  );

  // Crear carpeta de salida output/<project_id>/
  const outDir = path.join(__dirname, '..', 'output', projectData.project_id);
  fs.mkdirSync(outDir, { recursive: true });

  const utmInfo = utmClp
    ? ` ($${(Number(projectData.monto_utm || 0) * utmClp).toLocaleString('es-CL')} a UTM ene-2026: $${utmClp.toLocaleString('es-CL')})`
    : '';

  const seccionesEnsambladas = [
    `# ${projectData.nombre}\n`,
    `**ID Proyecto:** ${projectData.project_id}  `,
    `**Línea / Metodología:** ${planRes.ruta_metodologia}  `,
    `**Año Base:** ${projectData.anio_base} | **TSD:** ${projectData.tasa_descuento} | **Monto:** ${projectData.monto_utm} UTM${utmInfo}\n`,
    `---\n`
  ];

  // AGENTE 3 (Writer_Agent): redacta capítulo por capítulo
  console.log(`\n[Writer_Agent] Iniciando redacción por capítulos...`);
  const capitulosRedactados = [];

  for (const cap of planRes.plan) {
    console.log(`  [Writer_Agent] ✍️  Redactando ${cap.capitulo_id}: ${cap.titulo}...`);
    const promptFinal = contextoNormativo
      ? `${contextoNormativo}\n${cap.instruccion_llm}`
      : cap.instruccion_llm;

    const texto =
      apiKey === 'MOCK'
        ? `[Borrador simulado para ${cap.capitulo_id}]\n\nEste texto prueba la generación y ensamblado automático del capítulo "${cap.titulo}" por un monto validado de ${projectData.monto_utm} UTM.`
        : await llamarClaude(promptFinal, apiKey);

    const archivoCap = path.join(outDir, `${cap.capitulo_id}.md`);
    fs.writeFileSync(archivoCap, texto, 'utf8');

    capitulosRedactados.push({ capitulo_id: cap.capitulo_id, titulo: cap.titulo, texto });
    seccionesEnsambladas.push(`\n## ${cap.titulo}\n\n${texto}\n`);
  }

  // AGENTE 4 (Editor_Agent): revisa coherencia antes de cerrar
  const revision = ejecutarEditorCoherencia(projectData, capitulosRedactados);

  if (!revision.aprobado) {
    console.log('  [Editor_Agent] Observaciones encontradas:');
    revision.hallazgos.forEach((h) => console.log('   -', h));
  }

  // Guardar el informe completo ensamblado
  const archivoFinal = path.join(outDir, 'INFORME_COMPLETO.md');
  fs.writeFileSync(archivoFinal, seccionesEnsambladas.join('\n'), 'utf8');

  console.log(`\n✅ Flujo de 4 agentes completado.`);
  console.log(`📄 Informe final en: ${archivoFinal}\n`);
  return archivoFinal;
}