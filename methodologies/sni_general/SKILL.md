# SNI general (FNDR tradicional, sobre 5.000 UTM)

**Línea:** `fndr_sni` · **Reglas:** `core/modalidades/sni.js` · **Parámetros:** `core/modalidades/sni.json` → `general` · **Esqueleto:** `sni_general.json` · **App:** `app/gen2.js` y `app/appgen.js`
**Fuente:** NIP 2026, Metodología General y RIS del sector.

## Cuándo se usa
Tipologías del SNI sin esqueleto propio. Si existe `methodologies/<sector>_sni/<sector>_<tipologia>.json`, se usa ese y no este.

## Reglas propias
1. Es la única vía con RATE y RS del MDSF.
2. Bajo 5.000 UTM avisa que el proyecto está exento y que conviene la vía menor (QA-SNI-01).
3. Un diseño de más de 3 años necesita validar su vigencia (QA-SNI-02).
4. Los antecedentes cambian entre diseño y ejecución (NIP 2026, Tabla N° 12).
5. Demanda desde una lista de espera: quienes esperan no tienen cupo, así que se suma a la matrícula; si solo se resta la oferta, la app lo marca (`app/demfte.js`).

## Avisos de admisibilidad en la app
Los declaran `admis` y `avisoExento` en `app/gen2.js`: diseño de más de 3 años (pregunta del paso 1, solo en ejecución) y costo bajo 5.000 UTM. El segundo vale también para el SAR. No pasan al menor a 5.000 UTM.

## Tablas de respaldo
Las declara `respaldo(P)` en `app/gen2.js`. Edificios: recintos actuales, programa, normas del terreno, normativa, equipos, obras, consultorías, dotación y mantención. Obras lineales y espacio público: estado por tramo, equipos, obras, consultorías y mantención. Si hay presupuesto por partida, ese manda y la tabla de obras no aparece.
- Los agentes estiman sin IA (`estimar(P)` en `app/gen2.js`) la inversión o la operación que falta en una alternativa, desde el total estimado o la alternativa 1, y lo avisa.

## Análisis y cierre del Word
Cada tabla lleva su análisis (`app/analistab.js`) y el Word cierra con los anexos y la hoja de ruta. Lo propio de esta vía está en `cierre(P)` de `app/gen2.js`.

## No mezclar
- Las observaciones se responden en 60 días hábiles (NIP 2026, pág. 42).
- Sin las 7 exclusiones ni el plazo de 120 días de la vía menor a 5.000 UTM.
- El límite de CAE, la población y el horizonte de cada tipología viven en su propia carpeta.

## Prueba
`node tests/test_respaldo.js`, `node tests/test_analisis.js`, `node tests/test_via_sni.js` (app) y `node tests/test_modalidades.js` (sección SNI)
