# Proyecto menor a 5.000 UTM (FNDR, Subtítulo 31)

**Línea:** `fndr_menor_5000` · **Reglas:** `core/modalidades/menor_5000.js` · **Parámetros:** `core/sni_master_params.json` → `fndr_menor_5000_2026` · **Esqueleto:** `menor_5000.json` · **App:** `app/s31.js` y `app/gen2.js`
**Fuente:** Ord. N° 2/2024 y N° 40/2024 (Hacienda y MDSF); en la RM, Res. Ex. N° 453 (31-03-2026).

## Cuándo se usa
Obras de menos de 5.000 UTM (5.000 exactas ya no entran), exentas del informe del MDSF. Las revisa el Gobierno Regional.

## Reglas propias
1. Tope estricto, comparado en pesos (QA-M5K-01), y sin fraccionar (QA-M5K-02).
2. Diseño: la RM no lo financia; en otras regiones exige preinversión aprobada (QA-M5K-03).
3. Exclusiones: evaluación ambiental, Monumentos Nacionales, SEIM, empresas públicas, redes eléctricas o de gas y gestiones de terreno (QA-M5K-04 y 06).
4. Deporte en plazas: al menos 50 % del presupuesto con enfoque deportivo (QA-M5K-05).
5. CAE a 10 años con la tasa social vigente.
6. Las reglas por tipología (calzadas, veredas, deporte, áreas verdes) son del instructivo de la RM.

## Avisos de admisibilidad en la app
Tiene su propia pregunta de exclusiones (`EXCL` en `app/s31.js`) y no usa `app/admis.js`. Además, `observaciones` revisa, solo con el instructivo de la RM:
- Espacios deportivos en plazas: error si las partidas deportivas suman menos de 50 % y aviso si falta el detalle por partida.
- Procesos admitidos: Ampliación, Construcción, Mejoramiento, Normalización y Reposición (aviso).

## Tablas de respaldo
Parte de las del SNI (`respaldo(P)` en `app/gen2.js`) y las ajusta `app/s31.js`: la grilla de dotación se pide solo si el proyecto tiene personal.

## Análisis y cierre del Word
Cada tabla lleva su análisis (`app/analistab.js`) y el Word cierra con los anexos y la hoja de ruta. Lo propio de esta vía está en `cierre(P)` de `app/s31.js`: el impacto se mide contra el CAE y el límite de 5.000 UTM.

## No mezclar
- No hay RS, RATE ni SEREMI. El límite de comunas rurales es del FRIL, no de esta vía.

## Prueba
`node tests/test_via_s31.js` (app), `node tests/test_menor_5000.js` y `node tests/test_modalidades.js`
