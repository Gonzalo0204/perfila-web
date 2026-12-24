# Motor Core de Perfila

Reglas normativas, QA y redacción por capítulos. Ninguna cifra la calcula el modelo: todas salen de `calc_engine.js`.

| Archivo | Qué hace |
|---|---|
| `sni_master_params.json` | TSD, UTM de enero (valorización), PCPS 2026, vidas útiles, FRIL 2026 (Res. Ex. 694) y menor a 5.000 UTM (Res. Ex. 453). Única fuente de parámetros. |
| `calc_engine.js` | Presupuesto por partida (totales, UTM, % por categoría, % deportivo), O&M, factores PCPS, valor residual MDSF, VAC y CAE. Mismo método que `app/gen3.js` (lo comprueba `tests/test_core.js`). |
| `qa_validator.js` | Compuerta QA (bloquea antes de redactar). Topes y O&M se revisan con las cifras del motor. |
| `chapter_runner.js` | Cierra la matriz numérica, corre la QA y arma un pedido por capítulo con las tablas calculadas. |
| `llm_writer.js` | Contexto normativo por línea, `prepararInforme` (sin IA), `ensamblarInforme` y la versión de terminal `generarInformeCompleto`. |
| `agents/editor_agent.js` | Revisión sin IA: marcadores [completar], monto validado y montos que no vienen del motor. |

## Datos de entrada

```json
{
  "linea_financiamiento": "fndr_menor_5000",
  "anio_base": "2026", "tasa_descuento": 0.055, "horizonte_evaluacion_anios": 10,
  "tipologia": "deporte", "espacio_deportivo_en_plaza": true,
  "presupuesto": [
    { "codigo": "D1", "partida": "Multicancha", "categoria": "Obras civiles", "monto_clp": 120000000, "deportivo": true }
  ],
  "om": [ { "componente": "Aseo y riego", "monto_anual_clp": 6000000 } ]
}
```

`monto_clp` es el monto final de la partida (IVA incluido). Categorías: Obras civiles, Equipamiento, Equipos, Consultorías/Asesorías, Gastos administrativos, Terreno.

## En Vercel

`POST /api/informe` (con sesión): `accion: 'preparar'` devuelve QA, matriz y pedidos; el navegador pide cada capítulo a `/api/claude` en paralelo; `accion: 'ensamblar'` arma el Markdown, revisa coherencia y lo guarda en Supabase (`supabase/core.sql`).

## Pruebas

```
node tests/test_core.js                                   # motor y paridad con la web, sin IA
node tests/test_generar_informe.js                        # informe FRIL completo, IA simulada
node tests/test_menor_5000.js                             # informe menor a 5.000 UTM, IA simulada
node tools/informe.mjs datos.json                         # informe con IA real (gasta créditos)
node tools/core_sql.mjs                                   # regenera supabase/core.sql si cambia el JSON
```

La clave `ANTHROPIC_API_KEY` va solo en la terminal o en Vercel. Nunca en un archivo del repositorio (`.env*` y `output/` están en `.gitignore`).
