# FNDR 8 % (fondo concursable para organizaciones)

**Línea:** `fndr_8` · **Reglas:** `core/modalidades/fndr_8.js` · **Parámetros:** `core/modalidades/fndr_8.json` (Región Metropolitana) y `core/modalidades/fndr_8_regiones.json` (las otras 15) · **Esqueleto:** `fondo_8.json` · **App:** `app/gen3.js` (8 %), `app/viascfg.js`, `app/obsvias.js`
**Fuente:** Res. Ex. N° 138 (23-01-2026) en la Región Metropolitana. En las otras regiones, la resolución y el enlace de cada una en `core/modalidades/fndr_8_regiones.json`.

## Reglas propias (RM 2026)
1. Postula una institución sin fines de lucro, con 2 años o más (QA-F8-01 y 04).
2. Monto: comunal $1.000.000 a $10.000.000 (seguridad, hasta $15.000.000); regional $10.000.001 a $75.000.000 (QA-F8-02).
3. Máximo 12 meses (QA-F8-03).
4. Difusión, inversión y administración con tope propio (QA-F8-08 a 10). Cada partida lleva `item_8`: difusion, inversion, honorarios, operacion o administracion.
5. La app usa los mismos montos y topes (`base8` e `items8` en `app/viascfg.js`): difusión de 5 % a 8 % en comunales y de 10 % a 20 % en regionales.
6. El Word trae Descripción del proyecto. No trae terreno, operación y mantención, requisitos transversales de obras (Circular 5) ni finanzas municipales; los agentes tampoco redactan esos campos (`sinWord` y `guiaIA` en `app/viascfg.js`).

## Reglas propias de las otras regiones
El motor y la app leen el mismo archivo, `core/modalidades/fndr_8_regiones.json`: `regional(p)` en el motor, y `base8`, `plazo8` y `region8` en `app/viascfg.js`.
1. **Ninguna región hereda datos de otra.** Se comprueba solo lo que publican sus bases: monto por línea, plazo, antigüedad, difusión (en porcentaje o en pesos), inversión, honorarios y líneas para municipios.
2. **Lo que no tiene fuente oficial va en `falta`.** La app lo avisa y no lo estima.
3. **Montos por área:** si la línea tiene varias áreas (`areas`), se detiene sobre la mayor y se avisa desde la menor.
4. **Vigencia:** siempre se avisa de qué año son las bases (QA-F8-00). Cada concurso nuevo se actualiza en ese archivo, con su `anio`, `resolucion` y `fuente`. `resolucion` va sin paréntesis.
5. **Incompletas al 25-12-2026:** Maule (sin bases, solo los llamados), Los Lagos (faltan social y medio ambiente), Los Ríos (solo cultura y deporte de verano 2027), Magallanes (solo deporte y social), Antofagasta (falta plazo y topes del concurso general) y O'Higgins (instructivos 2025).

## Avisos de admisibilidad en la app
La pregunta del paso 1 la declara `admisF8` y los avisos por organización e ítems, `avisos8`, ambos en `app/viascfg.js`.
- En todas las regiones: fines de lucro.
- Otras regiones: `avisos8` llama a `region8`, que revisa solo lo que publican sus bases.
- Solo RM: las prohibiciones de las bases, 2 años de antigüedad, las líneas que admite un municipio, la difusión obligatoria, el tope de gastos administrativos y el 50 % de equipamiento en seguridad psicosocial (aviso).
- El ámbito comunal o regional sale del número de comunas (`v.comunas`). Si no se escribe, se deduce del monto.

## Tablas de respaldo
La declara `respaldo(P)` en `app/viascfg.js`: solo honorarios por persona (actividad, horas y valor hora). Su suma debe ser igual a la categoría Honorarios del presupuesto.
- Los agentes estiman sin IA (`estimar(P)` en `app/gen3.js`) solo el cronograma que falta.

## Análisis y cierre del Word
Cada tabla lleva su análisis (`app/analistab.js`) y el Word cierra con los anexos y la hoja de ruta. Lo propio está en `cierre(P)` de `app/viascfg.js`. El análisis no habla de obras, precios sociales ni valor residual.

## No mezclar
- Es un concurso: sin VAC, CAE, tasa social, alternativas, operación municipal, RS ni RATE.

## Prueba
`node tests/test_respaldo.js`, `node tests/test_analisis.js`, `node tests/test_via_f8.js` (app) y `node tests/test_modalidades.js` (sección FNDR 8 %)
