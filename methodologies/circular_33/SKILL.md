# Circular 33

Son **cuatro líneas con reglas distintas**. Solo comparten el marco (Oficio Circular N° 33 de 2009) y el aviso de Consejo Regional sobre 7.000 UTM.
**Reglas:** `core/modalidades/circular_33.js` · **Parámetros con su fuente:** `core/modalidades/circular_33.json` · **App:** `app/gen3.js` (Circular 33)

| Línea | Esqueleto | Subtítulo | Reglas propias |
|---|---|---|---|
| `circular_33_conservacion` | `conservacion_subt31.json` | 31 | Sin aumentar superficie; hasta 30 % del costo de reposición; equipamiento hasta 20 % (aviso); solo ejecución (aviso) |
| `circular_33_activos` | `activos_subt29.json` | 29 | Tres cotizaciones o proveedor único; sin obras civiles; VAC y CAE por vida útil del bien |
| `circular_33_estudios` | `estudios_subt22.json` | 22 | Términos de referencia; sin obras; no lleva VAC, CAE ni operación y mantención |
| `circular_33_emergencia` | `emergencia_subt31.json` | 31 | Acto administrativo de la emergencia; menos del 30 % del costo de reposición (desde ahí va al SNI) |

## Límite de las fuentes
La circular original está escaneada y no se pudo leer. El 30 % y el 20 % vienen de las guías de Antofagasta y Biobío: confírmalos con el instructivo de la región que financia y no los presentes como norma de otra.

## No mezclar
- El 30 % no se aplica a compras ni a estudios. Las cotizaciones no se exigen a una conservación.
- Ninguna de las cuatro lleva RS ni RATE.

## Prueba
`node tests/test_modalidades.js` (sección Circular 33)
