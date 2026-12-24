// core/modalidades/menor_5000.js — FNDR, Subtítulo 31 menor a 5.000 UTM. Solo reglas de esta modalidad;
// sus parámetros están en sni_master_params.json (fndr_menor_5000_2026).
export const id = 'menor_5000';
export const lineas = ['fndr_menor_5000'];
export const reglas = { sin_rs: true, requiere_om: true };
export const metodologia = () => ['sni_menor_5000', 'menor_5000.json'];

/** Admisibilidad: tope, etapa, exclusiones y regla del 50 % deportivo. */
export function qa({ projectData, masterParams, matriz, errors, warnings }) {
  const m5kCfg = masterParams?.fndr_menor_5000_2026 || {};
  const topeUtm = Number(m5kCfg.tope_utm_exclusivo || 5000);
  const utmValor = Number(m5kCfg.utm_base_valor_clp || 69751);
  const topeClp = Number(m5kCfg.tope_clp_exclusivo || topeUtm * utmValor);

  const montoUtm = matriz.monto_utm;
  const montoClp = matriz.monto_clp;

  if (montoClp >= topeClp) { // en pesos: $348.754.999 se redondea a 5.000,00 UTM, pero está bajo el tope
    errors.push(
      `[QA-M5K-01 TOPE UTM] Un proyecto menor a 5.000 UTM (${montoUtm} UTM ≈ $${montoClp.toLocaleString("es-CL")}) debe ser estrictamente inferior a ${topeUtm} UTM ($${topeClp.toLocaleString("es-CL")} a enero 2026).`
    );
  }
  if (projectData.es_fraccionamiento) {
    errors.push(
      `[QA-M5K-02 FRACCIONAMIENTO] No se admite fraccionar un proyecto mayor en tramos menores a 5.000 UTM.`
    );
  }
  if (String(projectData.etapa || "").toLowerCase() === "diseno") {
    if (m5kCfg.financia_diseno === false) {
      errors.push(
        `[QA-M5K-03 ETAPA] ${m5kCfg.region_nombre || "Este Gobierno Regional"} no financia la etapa de Diseño en esta modalidad (Punto 5.4 e).`
      );
    } else if (!projectData.preinversion_aprobada) {
      errors.push(
        `[QA-M5K-03 ETAPA] Un diseño menor a 5.000 UTM solo es exento si tiene preinversión aprobada en el SNI o un estudio básico de los últimos 5 años (Ord. N° 40/2024).`
      );
    }
  }
  if (projectData.requiere_eia_dia || projectData.requiere_cmn || projectData.requiere_seim) {
    errors.push(
      `[QA-M5K-04 EXCLUSIÓN] Los proyectos que requieren EIA/DIA, aprobación CMN o SEIM están excluidos de esta modalidad (Punto 5.4 d).`
    );
  }
  if (projectData.es_empresa_publica || projectData.subsidio_redes_electricas_gas || projectData.requiere_gestion_terreno) {
    errors.push(
      `[QA-M5K-06 EXCLUSIÓN] Quedan fuera de esta modalidad los proyectos de empresas públicas, los subsidios a redes eléctricas o de gas y los que requieren gestiones previas de terreno (fusiones, alzamiento de gravámenes, art. 55 LGUC).`
    );
  }
  // Regla del 50 % deportivo (espacios deportivos en plazas), con el presupuesto por partida.
  const esDeporte = String(projectData.tipologia || "").toLowerCase() === "deporte";
  if (esDeporte && projectData.espacio_deportivo_en_plaza) {
    const P = matriz.presupuesto;
    if (!P.filas.length) {
      warnings.push(`[QA-M5K-05 50% DEPORTIVO] Falta el presupuesto por partida para verificar que al menos el 50% tenga enfoque deportivo.`);
    } else if (!P.deportivo_clp) {
      warnings.push(`[QA-M5K-05 50% DEPORTIVO] Marca qué partidas son deportivas para verificar la regla del 50%.`);
    } else if (P.pct_deportivo < 50) {
      errors.push(
        `[QA-M5K-05 50% DEPORTIVO] Solo el ${P.pct_deportivo.toLocaleString("es-CL")}% del presupuesto ($${P.deportivo_clp.toLocaleString("es-CL")}) tiene enfoque deportivo; el instructivo exige al menos el 50% en espacios deportivos en plazas.`
      );
    }
  }
}

export function contexto({ projectData, masterParams, matriz }) {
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
