# Avra: instrucciones del proyecto

La marca es **Avra** (logo y uso diario) y **Avra Projects** (nombre completo: títulos, pie de página, autor de los documentos). Antes se llamaba Perfila: el nombre antiguo sigue solo en piezas internas (`PERFILA_*`, `Perfila<Módulo>`, archivos `perfila-*.js`, `perfila.tema`, formato `perfila-respaldo`, repositorio, dirección de Vercel y los SQL ya instalados). No se cambian, porque se perderían cuentas, copias y proyectos guardados. Ningún texto que vea el usuario dice "Perfila".

Avra es un SaaS que genera los insumos de formulación (estudio preinversional en Word, planillas y expediente) para postular iniciativas de inversión pública en Chile ante el Gobierno Regional o el Ministerio de Desarrollo Social y Familia (MDSF). Lo usan formuladores profesionales y municipalidades.

**Este archivo se mantiene al día.** Quien cambie una regla, un archivo o una prueba de una vía actualiza en el mismo cambio este archivo y el `SKILL.md` de esa vía.

## 1. Regla principal: no mezclar iniciativas

El código se divide en dos partes:

- **Core compartido:** interfaz, limpieza de textos, mapa, Word, planillas, cálculo y utilidades. No contiene reglas de una sola vía.
- **Configuración específica por modalidad:** topes, plazos, exclusiones, antecedentes y textos de una vía, siempre en el archivo de esa vía.

Reglas:

1. Si una regla solo aplica a una vía o tipología, va en su archivo. Nunca en el core compartido.
2. Una corrección común a todas se hace en el core compartido y se prueba en todas las vías.
3. Una línea que no existe se detiene. No toma prestadas las reglas de otra.
4. Todo valor normativo lleva su fuente (documento, año y sección). Sin fuente, se avisa al usuario y no se bloquea.
5. Una regla regional no se aplica ni se cita en otra región.

### Archivos por modalidad

| Modalidad | Línea | Reglas (`core/modalidades/`) | Parámetros | Metodología (`methodologies/`) | App (`app/`) |
|---|---|---|---|---|---|
| FRIL | `fril` | `fril.js` | `core/sni_master_params.json` → `fril_2026`, `core/comunas_fril_2026.json` | `fril/` | `gen3.js` |
| Menor a 5.000 UTM | `fndr_menor_5000` | `menor_5000.js` | `core/sni_master_params.json` → `fndr_menor_5000_2026` | `sni_menor_5000/` | `s31.js`, `gen2.js` |
| Circular 33 (conservación, activos, estudios, emergencia) | `circular_33_*` | `circular_33.js` | `circular_33.json` | `circular_33/` | `gen3.js` |
| FNDR 8 % | `fndr_8` | `fndr_8.js` | `fndr_8.json` (RM), `fndr_8_regiones.json` (otras 15 regiones) | `fndr_8/` | `gen3.js` |
| SAR | `fndr_sni`, salud | `sni.js` (`TIPOS.sar`) | `sni.json` → `sar` | `salud_sni/` | `gen.js` |
| CESFAM | `fndr_sni`, salud | `sni.js` (`TIPOS.cesfam`) | `sni.json` → `cesfam` | `salud_sni/` | `gen2.js`, `aps.js` |
| Deporte por el SNI | `fndr_sni`, deportes | `sni.js` (`TIPOS.deporte`) | `sni.json` → `deporte` | `deportes_sni/` | `gen2.js`, `demdep.js` |
| SNI sobre 5.000 UTM | `fndr_sni` | `sni.js` | `sni.json` → `general` | `sni_general/` | `gen2.js`, `appgen.js` |

Antes de trabajar en una vía, lee solo el `SKILL.md` de su carpeta en `methodologies/`.

`gen2.js` y `gen3.js` atienden a varias vías. Dentro de ellos, cada regla propia va bajo la condición de su vía (`PerfilaS31.es(P)`, `v.via`, `T.kind`).

Las reglas y textos de la app que valen solo para FRIL, Circular 33 o FNDR 8 % (tope, plazo, cotizaciones, antecedentes que no aplican, temas) van en `app/viascfg.js`, en el bloque de su vía. Quién revisa, el plazo para responder observaciones y los términos ajenos de cada vía van en `app/obsvias.js`.

Las tablas de respaldo que pide cada vía las declara la función `respaldo(P)` de su archivo: `gen.js` (SAR), `aps.js` (CESFAM), `gen2.js` (SNI y deporte), `s31.js` (menor a 5.000 UTM) y `viascfg.js` (FRIL, Circular 33 y FNDR 8 %).

Los anexos, la unidad responsable de cada dato y su impacto los declara la función `cierre(P)`, en los mismos archivos que `respaldo(P)`.

Las condiciones que impiden postular se preguntan en el paso 1 y las declara la función `admis(P)`: `viascfg.js` (FRIL, Circular 33 y FNDR 8 %), `gen2.js` (SNI y deporte) y `aps.js` (CESFAM). El menor a 5.000 UTM usa su lista `EXCL` de `s31.js` y el SAR no tiene preguntas. Una regla regional bloquea y se cita solo en su región: en las demás avisa sin citarla, o no se pregunta. **Toda regla nueva de `core/modalidades/` lleva su aviso en la app**, porque el usuario solo ve la app.

### Datos por región

| Dato | Archivo | Al actualizar |
|---|---|---|
| Bases del FNDR 8 % de cada región | `core/modalidades/fndr_8_regiones.json` (lo leen el motor y la app) | Año, resolución y enlace oficial. Lo que no se encontró va en `falta` |
| Servicios de Salud: red, actividad, hospitales, especialidades, personas en control, egresos y cartera de cada uno de los 29 | `app/salud_bd/<región>/<código>-<nombre>.json`, índice en `app/salud_bd/indice.json` | Se genera con `tools/salud/nacional.py` (fuentes y pasos en `tools/salud/README.md`). No se edita a mano. Lo que el Servicio no publica va en `falta` |
| Estrategia Regional de Desarrollo | `app/territorio/erd_regiones.json` | `estado` es `vigente` solo con fuente. `temas` fija el eje que se sugiere por tema y `antes` lista los lineamientos de la estrategia reemplazada |

**Servicios de Salud:** la app carga solo la ficha del Servicio de la comuna del proyecto (`app/saludbd.js`) y nunca usa la de otro. El Sur Oriente conserva además su ficha propia, de su Cuenta Pública (`ssi["14"]` en `app/datos_comunales.json`), que manda sobre la nacional. Las tablas de hospitales, actividad y especialidades van en SAR, CESFAM y SNI, no en FRIL, Circular 33 ni FNDR 8 %.

Antofagasta queda `por verificar`: su estrategia 2009-2020 venció y la nueva está en elaboración.

### Core compartido

| Parte | Archivos |
|---|---|
| Logo | `app/marca.js` (colores `--mk1` a `--mk3` en `theme.css`). La página de inicio, `favicon.svg` y `apple-touch-icon.png` llevan su propia copia |
| Flujo e interfaz | `app/index.html`, `appflow.js`, `shell.js`, `theme.css` |
| Limpieza y coherencia de textos | `app/limpieza.js`, `coheren.js`, `core/textos.js`, `core/prompts_campos.js` |
| Presupuesto (lectura, ortografía de partidas y control de sumas) y planillas | `app/ppto.js`, `planillas.js` |
| Tablas de respaldo: armar, sumar, marcar e imprimir | `app/respaldo.js`, `respui.js` (tarjetas en los pasos) |
| Análisis después de cada tabla y figura, sin IA | `app/analisis.js` (motor y vocabulario por sector), `analistab.js` (textos por tabla) |
| Índice de anexos y hoja de ruta de cierre de brechas | `app/cierre.js` (lo propio de cada vía, en su `cierre(P)`) |
| Pregunta de admisibilidad del paso 1 y sus observaciones | `app/admis.js` (las condiciones, en `admis(P)` de cada vía) |
| Crecimiento de la población entre censos | `app/crecim.js` |
| Antecedentes sanitarios: comuna y Servicio de Salud | `app/salud.js`, `saludbd.js` (carga la ficha del Servicio e imprime sus tablas) |
| Mapa, territorio, oferta y varios puntos | `app/mapa.js`, `territorio.js`, `oferta.js`, `puntos.js`, `puntosui.js`, `prc.js` (zona del Plan Regulador y si admite el uso del proyecto) |
| Agentes de revisión y guías | `app/agentes.js`, `guias.js`, `calidad.js`, `demfte.js` |
| Observaciones del Gobierno Regional | `app/observaciones.js`, `obsui.js` (lo propio de cada vía, en `obsvias.js`) |
| Cálculo, QA común y redacción | `core/calc_engine.js`, `qa_validator.js`, `chapter_runner.js`, `llm_writer.js`, `agents/editor_agent.js`, `elegibilidad.js` |
| Límites por plan (cupo de preinversionales con IA) | `supabase/planes.sql` (la regla y los valores), `api/claude.js` (la aplica), `app/plan.js` (avisos y cupo a la vista), `perfila-admin.js` (panel) |
| Solicitudes de demo y cotización de la página de inicio | `index.html` (formulario), `supabase/solicitudes.sql`, `perfila-admin.js` (Administrar > Solicitudes) |
| De la app al motor | `core/desde_web.js`, `api/informe.js` |

### Límites por plan

- La regla y los valores (cupo, vías, días de prueba, usuarios) están solo en `supabase/planes.sql`, en la tabla `planes`. Un valor ya instalado se cambia en esa tabla de Supabase: volver a correr el archivo no lo pisa.
- Se cuenta un proyecto una sola vez, la primera vez que usa IA, e incluye 100 usos. Una llamada que falla no descuenta. El modo manual, sin IA, nunca se limita.
- Se encienden y apagan en Administrar > Planes. El administrador no tiene límite.
- Toda llamada nueva a la IA se pide con `iaDe(P)`, no con `SAMPLE` directo, para que el uso se descuente del proyecto correcto.
- Una vía nueva se agrega también a `vias` de los planes que no las incluyen todas.
- Si cambias `planes.sql`, aplícalo en Supabase. Si vuelves a correr `admin.sql`, corre después `planes.sql`.

### Agregar o cambiar una modalidad

1. Regla y códigos QA en `core/modalidades/<vía>.js`. Valores con su fuente en su `.json`. Su aviso en la app, en `admis(P)` o en las observaciones de la vía.
2. Si es nueva, súmala en `core/modalidades/index.js` y crea su carpeta en `methodologies/` desde `_template/`.
3. Agrega su caso válido, sus límites y su huella en `tests/test_modalidades.js`.
4. Actualiza su `SKILL.md` y la tabla de arriba.
5. Si cambias `core/sni_master_params.json`, corre `node tools/core_sql.mjs` y aplica `supabase/core.sql`: en producción esos parámetros se leen de Supabase.
6. Si cambias un archivo que carga el navegador, sube el `?v=` en `app/index.html` y la versión de `app/version.js`.

## 2. Reglas técnicas inquebrantables

1. **La IA no calcula.** VAN, TIR, VAC, CAE, valor residual, precios sociales y totales salen del código.
2. **Sin cifras fijas en la narrativa.** Todo valor del proyecto se lee de una única variable.
3. **Carga modular.** Cada proyecto carga solo la metodología de su vía.
4. **Compuertas.** Primero se cierra la matriz numérica (brecha, costos, evaluación) y después se redacta.
5. **Dato que falta:** nunca se inventa. En una tabla de respaldo se marca su celda; en un texto se omite la oración completa y el dato va a la hoja de revisión interna.
   Un costo que falta, o que quedó de otro proyecto, lo estiman los agentes con la función `estimar(P)` de su vía (`gen.js`, `gen2.js` o `gen3.js`), con método, fuente, marca de referencial y aviso. No tocan lo que escribió el formulador. No se estiman cotizaciones, documentos ni topes legales. Las cifras del fundamento de alternativas que vienen del cálculo se actualizan solas.
6. **Tabla antes que texto.** Un total, una superficie o una dotación sale de una tabla que el código suma, y el texto va después de ella.

## 3. Auditoría QA antes de entregar

1. La tasa social de descuento es la oficial del año.
2. Si la vida útil supera el horizonte, hay valor residual.
3. Una sola base censal en todo el informe.
4. Ningún texto nombra recintos, comunas, proyectos o tipologías ajenas.
5. El CAE por beneficiario usa la misma cifra que la tabla de demanda.
6. En las vías que se evalúan, hay precios sociales y costos de operación mayores que 0 (o su justificación). El 8 % y los estudios no los llevan.
7. Se alerta si una encuesta local se aleja más de 20 % del parámetro nacional.

## 4. Convenciones de calidad: obligatorias antes de cerrar cualquier tarea

1. **Cero frases truncadas**, como `se requiere.` o `se requiere y.`. "La obra se requiere y se justifica" es válida: no se busca el texto suelto.
2. **Cero paréntesis dobles y cero errores de concordancia**, sobre todo en Conclusiones.
3. **Estados reales en carpetas digitales y listas de antecedentes:** `Adjunto`, `Pendiente` o `No aplica`, según el proyecto.
4. **Ortografía de las partidas del Excel** corregida sin alterar **nunca** cantidades, precios ni totales.
5. **Las mismas cifras** en tablas, gráficos, panel derecho y Word exportado.

Además:

- Cada parte del preinversional trae su fundamento: normativa, metodología, datos comunales comparados e interpretación. Los analistas exigen que se explique todo.
- En el árbol de problemas, la caja lleva solo el título de cada causa o efecto (máximo 12 palabras) y la explicación va en su desarrollo. Ningún texto atribuye un dato "al formulador".
- El Word es firme: las dudas van a la hoja de revisión interna.
- Prueba el cambio en la aplicación antes de darlo por terminado e informa el resultado real, también lo que falló.

### Estándar nacional de formulación preinversional (Gonzalo, 24-dic-2026)

1. **Desglose, no líneas globales:** recintos actuales y propuestos uno por uno, dotación por turno, equipos por recinto, obras por capítulo, consultorías por especialidad y meses de ITO. Cada vía pide solo lo que le corresponde.
2. **Marcas, solo en celdas de tablas:** `[PENDIENTE DATO LOCAL / COTIZACIÓN]` si falta el dato, `[PENDIENTE DATO LOCAL / MEDIR EN TERRENO]` si es una distancia, un tiempo o un foco que se mide en el lugar, y `[REFERENCIAL PARAMÉTRICO - VALIDAR]` si el valor viene de otro proyecto, de un porcentaje o de una estimación que el formulador marcó en la casilla de la tabla. La tabla se imprime completa aunque esté vacía.
3. **La tabla completa manda** sobre el total del estudio. A medio llenar no cambia nada y la revisión avisa.
4. **Cadena:** diagnóstico, oferta, demanda, déficit, alternativa técnica y evaluación. La misma cifra o argumento no se repite en varios capítulos, y no va historia ni texto decorativo.
5. **Evaluación recalculable:** precio privado, factor y precio social por ítem, y flujo anual con VAC, CAE y costo por atención o por beneficiario.
6. **Cuadraturas:** programa con superficie citada, dotación con costo de operación, y equipos, obras y consultorías con la inversión total.
7. **Cada tabla, matriz y gráfico lleva un análisis desarrollado** de 2 a 3 párrafos: interpreta tendencias, brechas y extremos; compara con la norma, la región, el Servicio de Salud o las comunas vecinas; y dice qué decide en el diseño, la dotación, el presupuesto o la evaluación. Sin resumen ejecutivo ni viñetas de una línea. Lo escribe el código con las cifras de la tabla. Si la tabla está casi vacía, el análisis dice qué falta y quién lo entrega, sin relleno. Una tabla o figura nueva necesita su entrada en `analistab.js` (las figuras, en `FIGS` o en `CON_TABLA` si comparten el análisis de una tabla), los indicadores con unidades distintas no se ordenan ni se suman entre sí, y si un párrafo anterior repite sus cifras, `analisis.js` quita esa oración.
8. **Cierre del Word:** Índice de Anexos Técnicos y, solo si hay celdas marcadas, Hoja de Ruta de Cierre de Brechas (dato, tabla que actualiza, unidad responsable e impacto).

## 5. Pruebas

Node 22. Sin clave de IA y sin gastar créditos.

```
node --test "tests/test_*.js"        # todas

node tests/test_modalidades.js       # límites, admisibilidad y requisitos por vía, y que no se mezclen
node tests/test_core.js              # motor de cálculo, igual a la app
node tests/test_menor_5000.js        # informe menor a 5.000 UTM
node tests/test_generar_informe.js   # informe FRIL
node tests/test_runner.js            # QA de los casos demo
node tests/test_plan_redaccion.js    # metodología y compuerta de cada caso demo
node tests/test_docx.js              # Word: frases, tablas, estados y cifras
node tests/test_previos.js           # datos decisivos y coherencia en todas las vías
node tests/test_corregir_todo.js     # botón "Corregir todo"
node tests/test_observaciones.js     # observaciones del Gobierno Regional
node tests/test_demanda.js           # demanda deportiva
node tests/test_fuentes_calidad.js   # demanda con fuente
node tests/test_guias.js             # guías por tipología
node tests/test_oferta.js            # oferta desde el catastro
node tests/test_prc.js               # Plan Regulador
node tests/test_crecimiento.js       # tasa de crecimiento entre censos y su fuente
node tests/test_salud_servicios.js   # los 29 Servicios de Salud: comunas, sumas, fuentes y que no se mezclen
node tests/test_remisiones.js        # remisiones, enumeraciones y campos que imprime cada vía
node tests/test_respaldo.js           # tablas de respaldo: qué pide cada vía, sumas, marcas y planilla
node tests/test_analisis.js          # análisis de cada tabla, anexos y hoja de ruta, en todas las vías
node tests/test_partidas.js          # partidas del Excel: ortografía y descuadres, en todas las vías
node tests/test_marca.js             # nombre y logo: nada visible dice el nombre antiguo y las copias antiguas se importan
node tests/test_planes.js            # límites por plan, en un Postgres temporal (se salta si no está instalado)
node tests/test_via_fril.js          # app: solo FRIL
node tests/test_via_c33.js           # app: solo Circular 33
node tests/test_via_f8.js            # app: solo FNDR 8 %
node tests/test_via_sar.js           # app: solo SAR
node tests/test_via_sni.js           # app: solo SNI sobre 5.000 UTM
node tests/test_via_s31.js           # app: solo menor a 5.000 UTM
```

Las pruebas de la app de una sola vía se llaman `tests/test_via_<vía>.js` y comparten el apoyo `tests/via_comun.js`. Cada una revisa límites, textos sin frases rotas ni términos de otra vía, estado de los antecedentes y cifras iguales en Word y planilla. Tras una falla, repite solo las que fallaron.

`tests/casos_ia/` trae un caso ficticio casi real por vía, para probar la redacción con IA real desde la aplicación (`pagina.js` corre el caso sin guardarlo en la cuenta). Gasta saldo: se usa solo con autorización de Gonzalo.

## 6. Alcance en el ciclo del proyecto

1. Idea y alineamiento con PLADECO, Plan Regulador y Estrategia Regional.
2. Formulación: problema, población, oferta y demanda, alternativas y evaluación.
3. Ingreso al Banco Integrado de Proyectos con ficha IDI y oficio conductor.
4. Revisión. Solo la vía SNI pasa por el MDSF (RATE); las demás las revisa el Gobierno Regional.
5. Priorización y asignación de recursos.
6. Diseño y ejecución.
7. Operación y evaluación posterior: fuera de Avra.

## 7. Cuidados

- El repositorio es público: sin datos de proyectos reales, claves ni datos personales en código, pruebas o cambios publicados. Los casos demo son ficticios.
- La clave de IA va solo en Vercel o en la terminal.
- La versión vigente del código es la de este repositorio. La carpeta local de trabajo es una copia: se compara antes de reemplazar.
