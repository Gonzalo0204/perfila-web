# [NOMBRE DE LA MODALIDAD O TIPOLOGÍA]

**Línea:** `[linea_financiamiento]` · **Reglas:** `core/modalidades/[archivo].js` · **Parámetros:** `[json → clave]` · **Esqueleto:** `[archivo].json` · **App:** `[archivos]`
**Fuente:** [resolución, guía o metodología, con año y sección]

## Cuándo se usa
[Tipologías, montos y región.]

## Flujo (compuertas)
1. **Encuadre:** vía de financiamiento, mandante, comuna, terreno y proceso.
2. **Diagnóstico y brecha:** área de influencia, población con una sola base censal, y oferta y demanda en la misma unidad.
3. **Alternativas y costos:** situación base optimizada, alternativas, inversión y operación anual. Si se evalúa, precios sociales desde `core/sni_master_params.json`.
4. **Evaluación:** método, horizonte, vida útil y valor residual. Los concursos y los estudios no llevan.
5. **Auditoría:** `core/qa_validator.js`. Con un error crítico no se entrega.

## Reglas propias
1. [Regla, con su código QA y su fuente.]

## Avisos de admisibilidad en la app
[Condiciones que se preguntan en el paso 1, en la función `admis(P)` del archivo de la vía, con su fuente y su región. Las arma `app/admis.js`. Los límites que salen de un número van en las observaciones de la vía.]

## Tablas de respaldo
[Tablas que pide la vía, en su función `respaldo(P)`. Las arma, suma y marca `app/respaldo.js`.]

## Análisis y cierre del Word
[Anexos, unidades responsables e impacto, en su función `cierre(P)`. Una tabla nueva lleva su análisis en `app/analistab.js`.]

## No mezclar
- [Qué regla de otra vía se confunde con esta.]

## Prueba
`node tests/test_modalidades.js` (sección [nombre])
