# FRIL (Fondo Regional de Iniciativa Local)

**Línea:** `fril` · **Reglas:** `core/modalidades/fril.js` · **Parámetros:** `core/sni_master_params.json` → `fril_2026` · **Esqueleto:** `fril_estandar.json` · **App:** `app/gen3.js` (FRIL), `app/viascfg.js`, `app/obsvias.js`
**Fuente:** Res. Ex. N° 694 (08-05-2026), Gobierno Regional Metropolitano.

## Cuándo se usa
Obras municipales de hasta 5.000 UTM, con la UTM del 1 de enero del año presupuestario. En la RM 2026, solo las comunas rurales y el lineamiento Vialidad y Movilidad Rural (`core/comunas_fril_2026.json`, `core/elegibilidad.js`).

## Reglas propias
1. El tope se compara en pesos y 5.000 UTM exactas se admiten (QA-FRIL-01).
2. Terreno o bien nacional de uso público acreditado (QA-FRIL-02).
3. Sin fraccionar por tramos o etapas (QA-FRIL-03) y sin mantenciones (QA-FRIL-04). En la RM, hasta 12 meses de ejecución (QA-FRIL-05).
4. Lleva VAC, CAE y costos de operación y mantención.
5. Alternativa 2 estimada por Perfila: si su costo anual gana por menos de 5 %, se mantiene la obra presupuestada y el Word explica el empate (`EMPATE` y `fraseEmpate` en `app/gen3.js`). Vale también para Circular 33.

## Avisos de admisibilidad en la app
La pregunta del paso 1 la declara `admisFril` en `app/viascfg.js` (la arma `app/admis.js`): fraccionamiento, mantención, sitios eriazos, servicios a la comunidad, compra sin obra, fines de lucro y terreno por comprar o sin regularizar.
- En la RM cada "sí" es un error que cita la Res. Ex. N° 694/2026. En otra región es un aviso, sin citarla.
- Plazo máximo de 12 meses y cierre de postulaciones del 25-08-2026 (`plazoFril`): solo RM (QA-FRIL-05).

## Tablas de respaldo
Las declara `respaldo(P)` en `app/viascfg.js`: estado actual por elemento o tramo (solo si la obra interviene algo que ya existe) y mantención por tarea. El presupuesto repartido en líneas globales sale marcado como referencial. No pide programa de recintos, dotación ni epidemiología.
- Los agentes estiman sin IA (`estimar(P)` en `app/gen3.js`) solo el cronograma que falta.

## Análisis y cierre del Word
Cada tabla lleva su análisis (`app/analistab.js`) y el Word cierra con los anexos y la hoja de ruta. Lo propio de esta vía está en `cierre(P)` de `app/viascfg.js`.

## No mezclar
- No pasa por el MDSF: no hay RS, RATE ni SEREMI.
- La regla del 50 % deportivo y las 7 exclusiones son de menor a 5.000 UTM, no del FRIL.

## Prueba
`node tests/test_respaldo.js`, `node tests/test_analisis.js`, `node tests/test_via_fril.js` (app), `node tests/test_modalidades.js` y `node tests/test_generar_informe.js`
