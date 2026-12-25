# Salud por el SNI: SAR y CESFAM

**Línea:** `fndr_sni`, sector `salud` · **Reglas:** `core/modalidades/sni.js` (`TIPOS.sar` y `TIPOS.cesfam`) · **Parámetros:** `core/modalidades/sni.json` · **App:** `app/gen.js` (SAR), `app/gen2.js` y `app/aps.js` (CESFAM)

## SAR (`salud_sar.json`)
Fuente: Guía SAR (2015) y RIS Atención Primaria 2026.
1. Postula directo a ejecución, con diseño preestablecido (QA-SAR-01).
2. Atenciones = población del año 10 × 1,3. El CEA usa ese valor o la capacidad máxima (65.676), el que sea menor (QA-SAR-03). La app hace lo mismo (`SAR` en `app/gen.js`).
3. Bajo 30.000 habitantes, el Servicio de Salud funda acceso o vulnerabilidad (QA-SAR-02).
4. Visación del Ministerio de Salud (QA-SAR-04).
5. La guía trae factores al 6 %: se usan los de la tasa vigente.
6. El redactor compara con el costo equivalente por atención (CEA), nunca con CAE por beneficiario. Las remisiones usan los títulos del Word SAR (`ALIAS_WORD` en `app/limpieza.js`).

## CESFAM (`salud_cesfam.json`)
Fuente: Metodología APS 2025 y RIS Atención Primaria 2026.
1. La población es la inscrita validada por FONASA (QA-SAL-01).
2. La urgencia y la extensión horaria no entran en la demanda.
3. Diseño y ejecución se postulan por separado.

## Textos del SAR
- No se afirma que el Servicio de Salud ya incluyó el dispositivo en su planificación: eso lo acredita el oficio de visación, que parte como pendiente.
- En "Oferta actual" se nombran solo la superficie y la producción informadas. Si falta una, se omite esa parte y no queda un hueco en el texto.
- El Auditor recibe la producción, el respaldo de la población y los costos anuales por alternativa (`extraJust` en `app/agentes.js`). Si un texto cita un dato nuevo del formulario, se agrega ahí.
- El SAR contiguo no afirma que se aprovechan recintos existentes: eso se escribe solo si el formulador lo respalda.
- Si las alternativas tienen el mismo costo equivalente por atención, se elige por el terreno y la localización, nunca "por menor costo".

## Avisos de admisibilidad en la app
- **SAR** (`observaciones` en `app/gen.js`): avisa si falta la visación del Ministerio de Salud. No tiene preguntas en el paso 1.
- **CESFAM, CECOSF y posta** (`admis` en `app/aps.js`): población que no es la validada por FONASA, urgencia o extensión horaria en la demanda, y diseño y ejecución juntos. Son errores.

## Tablas de respaldo
SAR (`respaldo(P)` en `app/gen.js`) y CESFAM (`app/aps.js`, sobre las del SNI) piden: perfil epidemiológico, recintos actuales, programa recinto por recinto, dotación y turnos, equipos, obras, consultorías, normas del terreno y Normas Técnicas Básicas (Decreto N° 58/2008). CESFAM agrega la mantención por tarea.
- Epidemiología y Decreto N° 58/2008 son solo de salud.
- Los montos copiados del SAR de referencia salen como `[REFERENCIAL PARAMÉTRICO - VALIDAR]` y los textos no los citan. La revisión nombra cada monto que falta en el paso donde se corrige, y no impide seguir.
- Los agentes estiman solos (`estimar(P)` en `app/gen.js`, sin IA) el personal, los bienes y servicios, el aporte MINSAL y las obras cuando faltan o son de otro proyecto. Fuentes: un convenio SAR 2026 y el costo por m² de dos SAR en construcción, en `core/modalidades/sni.json` → `sar.referencias_costos`. `REFC` de `app/gen.js` lleva los mismos valores: se cambian juntos. Equipos, equipamiento y ambulancia necesitan cotizaciones y siguen avisándose.
- Una tabla llena con estimaciones se marca con la casilla "Son valores estimados": manda sobre el total, pero el Word la imprime como referencial.
- Las atenciones del SAPU que se reemplaza se toman de la red de urgencia del DEIS cuando el nombre coincide.
- Si la zona del Plan Regulador no nombra el equipamiento de salud, la revisión pide el Certificado de Informaciones Previas.
- El SAR imprime el flujo de 10 años: su VAC llevado a costo anual es el mismo costo del CEA.

## Análisis y cierre del Word
Cada tabla lleva su análisis (`app/analistab.js`) y el Word cierra con los anexos y la hoja de ruta. SAR: `cierre(P)` en `app/gen.js`. CESFAM: en `app/aps.js`.
- Solo en salud: distancia y tiempo de traslado en la red, focos de demanda, equidad frente al Servicio de Salud, epidemiología del DEIS por edad y sexo, y estacionalidad. Los minutos y las distancias por calles se miden en terreno: no se estiman.
- La dotación compara la situación actual con la propuesta y calcula el gasto adicional.

## Servicio de Salud
- SAR y CESFAM llevan los antecedentes del Servicio de Salud de la comuna: red, condiciones socioeconómicas, actividad 2020-2024, hospitales, especialidades, personas en control, egresos y cartera de inversiones. Salen de `app/salud_bd/` (29 fichas con datos del DEIS, INE, FONASA y DIPRES) por medio de `app/saludbd.js`.
- Ningún Servicio usa datos de otro. Lo que uno no publica está en `falta` de su ficha y no se escribe en el Word: estratificación por riesgo, prevalencias, padrón por centro, subredes y transferencias. Hoy esos datos existen solo para el Sur Oriente.
- La población en control no es la población enferma, y una persona puede estar en varios programas: no se suman.
- El hospital de referencia lo define el Servicio, no la cercanía.

## No mezclar
- La población FONASA es del CESFAM; el coeficiente 1,3 es del SAR.
- Una ambulancia por Circular 33 usa las reglas de Circular 33, no estas.

## Prueba
`node tests/test_salud_servicios.js`, `node tests/test_respaldo.js`, `node tests/test_analisis.js`, `node tests/test_via_sar.js` (app) y `node tests/test_modalidades.js` (sección SNI, SAR, CESFAM y deporte)
