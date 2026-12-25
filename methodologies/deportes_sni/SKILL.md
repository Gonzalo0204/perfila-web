# Deporte por el SNI

**Línea:** `fndr_sni`, sector `deportes` · **Reglas:** `core/modalidades/sni.js` (`TIPOS.deporte`) · **Parámetros:** `core/modalidades/sni.json` → `deporte` · **Esqueleto:** `deportes_deporte.json` · **App:** `app/gen2.js`, `app/demdep.js`
**Fuente:** RIS Deportes 2026 (sección 3) y Metodología de Infraestructura Deportiva.

## Reglas propias
1. Horizonte de 20 años con valor residual (QA-DEP-02).
2. La escala sale del aforo, del costo y de si aumenta la oferta: simplificado (hasta 8.000 UTM sin aumentar oferta), mediana, mayor, alta competencia o alto rendimiento.
3. CAE máximo referencial por deportista: 0,075 UTM; alta competencia, 0,12 (QA-DEP-01).
4. Desde escala mayor, deportistas y espectadores se evalúan por separado (QA-DEP-03).

## Avisos de admisibilidad en la app
Los declaran `admis` y `avisosDep` en `app/gen2.js`: diseño de más de 3 años, capacidad de público (escala mayor o alta competencia), CAE por usuario-hora sobre el máximo y horizonte distinto de 20 años. Todos son avisos, porque el RIS los fija como referencia. Las cifras de `DEPO` son las de `core/modalidades/sni.json` → `deporte`: se cambian juntas.

## Tablas de respaldo
Las del SNI general (`respaldo(P)` en `app/gen2.js`). Los recintos cerrados (gimnasio, piscina, estadio) llevan además programa de recintos, normas del terreno y normativa. Las canchas al aire libre llevan el estado por elemento.

## Análisis y cierre del Word
Cada tabla lleva su análisis (`app/analistab.js`) y el Word cierra con los anexos y la hoja de ruta. Usa `cierre(P)` de `app/gen2.js` y el vocabulario deportivo de `app/analisis.js`.

## No mezclar
- Una cancha de menos de 5.000 UTM usa `sni_menor_5000`: horizonte de 10 años y regla del 50 % deportivo.

## Prueba
`node tests/test_modalidades.js`, `node tests/test_via_sni.js` (app) y `node tests/test_demanda.js`
