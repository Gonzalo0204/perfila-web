# FNDR 8 % (fondo concursable para organizaciones)

**Línea:** `fndr_8` · **Reglas:** `core/modalidades/fndr_8.js` · **Parámetros:** `core/modalidades/fndr_8.json` · **Esqueleto:** `fondo_8.json` · **App:** `app/gen3.js` (8 %), `app/viascfg.js`, `app/obsvias.js`
**Fuente:** Res. Ex. N° 138 (23-01-2026), Región Metropolitana. **Otras regiones no están cargadas:** ahí solo se avisa (QA-F8-00) y no se citan montos ni topes.

## Reglas propias (RM 2026)
1. Postula una institución sin fines de lucro, con 2 años o más (QA-F8-01 y 04).
2. Monto: comunal $1.000.000 a $10.000.000 (seguridad, hasta $15.000.000); regional $10.000.001 a $75.000.000 (QA-F8-02).
3. Máximo 12 meses (QA-F8-03).
4. Difusión, inversión y administración con tope propio (QA-F8-08 a 10). Cada partida lleva `item_8`: difusion, inversion, honorarios, operacion o administracion.
5. La app usa los mismos montos y topes (`base8` e `items8` en `app/viascfg.js`): difusión de 5 % a 8 % en comunales y de 10 % a 20 % en regionales. En otra región no propone tope.

6. El Word trae Descripción del proyecto. No trae terreno, operación y mantención, requisitos transversales de obras (Circular 5) ni finanzas municipales; los agentes tampoco redactan esos campos (`sinWord` y `guiaIA` en `app/viascfg.js`).

## Avisos de admisibilidad en la app
La pregunta del paso 1 la declara `admisF8` y los avisos por organización e ítems, `avisos8`, ambos en `app/viascfg.js`.
- En todas las regiones: fines de lucro.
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
