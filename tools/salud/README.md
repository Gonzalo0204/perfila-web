# Datos de salud para preinversionales

`python3 -I build.py ../../app/datos_comunales.json` agrega a cada comuna:

- `ins`: población inscrita validada FONASA, dic. 2025 (BCN, Reportes comunales 2026).
- `tas`: [año, fecundidad, natalidad ‰, mortalidad general ‰, mortalidad infantil ‰ NV] (DEIS 2023 vía BCN).
- `sm`: [año, C/D/N administración, % per cápita MINSAL, aporte municipal M$, ingresos M$, gastos M$] (SINIM 2025).
- `urg`: [id DEIS, nombre, tipo, total 2024, total 2025, respiratorias, circulatorias, trauma, salud mental, diarrea, [<1, 1-4, 5-14, 15-64, 65+]] (DEIS Atenciones de Urgencia 2024 y 2025).

Y en la raíz `insTot` (país) y `ssi["14"]` con la ficha del SSMSO (`ssmso.json`, Cuenta Pública Gestión 2025).
Las fuentes en `src/` se bajaron desde el navegador de Gonzalo (el contenedor no llega a deis.minsal.cl, bcn.cl ni ssmso.cl).
Los 29 Servicios de Salud tienen su ficha nacional en `app/salud_bd/` (sección siguiente). `ssi` queda solo para la ficha propia del Sur Oriente.

## Base nacional por Servicio de Salud (25-dic)
Ordenada por región: `app/salud_bd/<región>/<código>-<nombre>.json`. Para actualizarla, bajar las fuentes a una carpeta fuera del repositorio y correr:

1. `python3 -I rem.py <SerieA2024.csv> A A24.parquet`, lo mismo para `A25.parquet`, y `python3 -I rem.py <SerieP2025.csv> P P25.parquet`.
2. `python3 -I urgencias.py <año> <csv> u<año>.parquet`, de 2018 a 2025.
3. Desde la raíz: `python3 -I tools/salud/nacional.py <carpeta> app/datos_comunales.json app/salud_bd tools/salud/cuentas.json`.
4. `node tests/test_salud_servicios.js`, y subir el `?v=` en `app/index.html`.

| Fuente | Dónde |
|---|---|
| REM series A y P, 2024 y 2025 | `https://repositoriodeis.minsal.cl/DatosAbiertos/REM/SERIE_REM_<año>.zip` |
| Egresos hospitalarios 2024 y 2025 | `https://repositoriodeis.minsal.cl/DatosAbiertos/EGRESOS/EGRESOS_<año>.zip` |
| Atenciones de urgencia 2018 a 2025 | `https://repositoriodeis.minsal.cl/SistemaAtencionesUrgencia/AtencionesUrgencia<año>.zip` |
| Establecimientos de salud y REM 20 (camas) | datos.gob.cl, conjuntos `3bf4cf7c-f638-4735-9a01-f65faae4beca` y `a756323f-85ba-4759-87dc-f5d5e63868cc` |
| Anuario de Atenciones y Recursos 2020-2024 | DEIS |
| Cartera de inversiones 2025 y 2026 | DIPRES en datos.gob.cl, conjuntos `169e58c7-cc24-4f50-b649-eb4ce2c17dc0` y `4d2ef1b2-474e-4cf6-b9dc-fa306929d718`, archivos en pesos |
| Valor per cápita base (junio a diciembre de 2026) | Decreto 29 de 2026 del Ministerio de Salud, Diario Oficial del 29-sep-2026 |

- `cuentas.json`: datos que publica un Servicio en su propio anuario o cuenta pública. Hoy, inscritos por edad y sexo de Osorno (`https://estadisticas.ssosorno.cl`).
- `servicio_comuna.mjs` corrigió el Servicio de cinco comunas según el DEIS: Rinconada (Aconcagua), Navidad (Valparaíso San Antonio), Renaico (Araucanía Norte), Antártica y Primavera (Magallanes).
- `src/especialidades.json`: nombre de cada código de especialidad del REM A07.
- Falta, en `falta` de cada ficha: usuarios por tramo, prevalencias, riesgo, inscritos por edad (salvo Osorno y Sur Oriente), padrón por centro, subredes y transferencias. La descarga de inscritos por centro de FONASA no respondió el 25-dic-2026.

## Producción APS y red comunal (17-dic)
- `prod.py <Informe-Produccion-2024-2025.pdf> src/aps/prod.json`: lee el informe de producción del SSMSO (pirámides de inscritos 2025 por comuna y producción por establecimiento: morbilidad, controles, interconsultas, SAPU, enfermera, matrona, kinesiólogo, nutricionista, psicólogo, salud mental).
- `apsred.py src/aps/prod.json src/aps ../../app/datos_comunales.json`: agrega `ssi["14"].pirIns`, `ssi["14"].prod` y `ssi["14"].com["13201"]` (per cápita por programa y CESFAM, padrón 2018-2026, subredes por distrito censal, coherencia territorial y adolescentes REM P6) desde las planillas de Puente Alto.

## Estacionalidad y defunciones por edad, sexo y causa (24-dic)
`python3 -I estacion.py src/estacion.json ../../app/datos_comunales.json` agrega a cada comuna:
- `uem`: [1 si son dispositivos APS (SAPU, SAR, SUR) y 0 si son todos, 12 meses de atenciones, 12 meses de causas respiratorias, 5 causas × 5 tramos de edad] (DEIS 2025). Las causas van en el orden respiratorias, circulatorias, trauma, salud mental y diarrea. Comprueba que los meses sumen el total anual de `urg`.
- `dfn`: por tramo (0-4, 5-14, 15-64, 65+): [hombres, mujeres, [[capítulo, defunciones] × 3]] (DEIS, defunciones 2024 y 2025). `dfnCap` en la raíz trae los nombres de los capítulos.
`src/estacion.json` son sumas por comuna de los archivos AtencionesUrgencia2025.zip y DEFUNCIONES_FUENTE_DEIS_2024_2026_22122026.zip de repositoriodeis.minsal.cl.
