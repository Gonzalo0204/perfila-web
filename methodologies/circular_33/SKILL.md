# Circular 33

Son **cuatro líneas con reglas distintas**. Solo comparten el marco (Oficio Circular N° 33 de 2009) y el aviso de Consejo Regional sobre 7.000 UTM.
**Reglas:** `core/modalidades/circular_33.js` · **Parámetros con su fuente:** `core/modalidades/circular_33.json` · **App:** `app/gen3.js` (Circular 33), `app/viascfg.js`, `app/obsvias.js`

| Línea | Esqueleto | Subtítulo | Reglas propias |
|---|---|---|---|
| `circular_33_conservacion` | `conservacion_subt31.json` | 31 | Sin aumentar superficie; hasta 30 % del costo de reposición; equipamiento hasta 20 % de las obras civiles; solo ejecución (aviso). **Pavimentos y veredas:** sin el 30 %, pero sin cambiar materialidad ni capacidad |
| `circular_33_activos` | `activos_subt29.json` | 29 | Tres cotizaciones (dos para equipamiento en la RM) o proveedor único; comparar comprar y arrendar; sin obras civiles; VAC y CAE por vida útil del bien |
| `circular_33_estudios` | `estudios_subt22.json` | 22 | Términos de referencia; sin obras; no lleva VAC, CAE ni operación y mantención |
| `circular_33_emergencia` | `emergencia_subt31.json` | 31 | Acto administrativo de la emergencia; menos del 30 % del costo de reposición (desde ahí va al SNI) |

## Fuentes
Oficio Circular N° 33 (13-07-2009), leído completo; NIP 2026 para emergencia; requisitos de admisibilidad del Gobierno de Santiago. Esa planilla es de 2018 y pide tasa de 6 %: se usa la vigente. Lo marcado como Antofagasta o Biobío es referencia, no norma de otra región.

## Compra de activos
El VAC y el CAE se calculan a precios sociales y por todas las unidades (`calc` en `app/gen3.js`), con las mismas cifras en pantalla, Word y las dos planillas.

## Conservación
Recupera lo existente: el Word no promete rebajes, pavimentos táctiles ni obras nuevas de accesibilidad (`app/prof.js`).

## Avisos de admisibilidad en la app
Los declara `admisC33` en `app/viascfg.js` (los arma `app/admis.js`). Cada línea pregunta solo lo suyo:
- **Conservación:** aumenta la superficie o cambia el destino. En Biobío, además, si solo hay partidas de mantención. El equipamiento y los equipos sobre 20 % de las obras civiles son un error (`equip20`).
- **Pavimentos y veredas:** cambia material, capacidad o geometría, o construye donde hoy no existe.
- **Activos:** incluye obras civiles o los bienes son parte de un proyecto. En Antofagasta, además, cotizaciones de más de 6 meses.
- **Estudios:** incluye obras civiles o compra vehículos o maquinaria.
- **Emergencia:** restituye toda la infraestructura o paga la respuesta inmediata. Sin decreto o resolución adjunta queda un error que no impide seguir.

## Tablas de respaldo
Las declara `respaldo(P)` en `app/viascfg.js`. Conservación y emergencia: estado o daño por elemento y mantención por tarea. Activos: estado de los activos actuales (su operación se compara en las cotizaciones). Estudios: ninguna, porque se detallan en su presupuesto.
- Los agentes estiman sin IA (`estimar(P)` en `app/gen3.js`) solo el cronograma que falta. El costo de reposición y las cotizaciones los entrega el formulador.

## Análisis y cierre del Word
Cada tabla lleva su análisis (`app/analistab.js`) y el Word cierra con los anexos y la hoja de ruta. Lo propio está en `cierre(P)` de `app/viascfg.js`, con anexos distintos para conservación, activos y estudios. En activos y estudios el análisis no habla de obras ni de planos.

## No mezclar
- El 30 % no se aplica a compras ni a estudios. Las cotizaciones no se exigen a una conservación.
- Ninguna de las cuatro lleva RS ni RATE.

## Prueba
`node tests/test_respaldo.js`, `node tests/test_analisis.js`, `node tests/test_via_c33.js` (app) y `node tests/test_modalidades.js` (sección Circular 33)
