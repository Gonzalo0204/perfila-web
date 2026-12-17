# Datos de salud para preinversionales

`python3 -I build.py ../../app/datos_comunales.json` agrega a cada comuna:

- `ins`: población inscrita validada FONASA, dic. 2025 (BCN, Reportes comunales 2026).
- `tas`: [año, fecundidad, natalidad ‰, mortalidad general ‰, mortalidad infantil ‰ NV] (DEIS 2023 vía BCN).
- `sm`: [año, C/D/N administración, % per cápita MINSAL, aporte municipal M$, ingresos M$, gastos M$] (SINIM 2025).
- `urg`: [id DEIS, nombre, tipo, total 2024, total 2025, respiratorias, circulatorias, trauma, salud mental, diarrea, [<1, 1-4, 5-14, 15-64, 65+]] (DEIS Atenciones de Urgencia 2024 y 2025).

Y en la raíz `insTot` (país) y `ssi["14"]` con la ficha del SSMSO (`ssmso.json`, Cuenta Pública Gestión 2025).
Las fuentes en `src/` se bajaron desde el navegador de Gonzalo (el contenedor no llega a deis.minsal.cl, bcn.cl ni ssmso.cl).
Para sumar otro Servicio de Salud, crear su ficha con la misma forma y agregarla en `ssi` con su código (`ssn` en datos_comunales.json).

## Producción APS y red comunal (17-dic)
- `prod.py <Informe-Produccion-2024-2025.pdf> src/aps/prod.json`: lee el informe de producción del SSMSO (pirámides de inscritos 2025 por comuna y producción por establecimiento: morbilidad, controles, interconsultas, SAPU, enfermera, matrona, kinesiólogo, nutricionista, psicólogo, salud mental).
- `apsred.py src/aps/prod.json src/aps ../../app/datos_comunales.json`: agrega `ssi["14"].pirIns`, `ssi["14"].prod` y `ssi["14"].com["13201"]` (per cápita por programa y CESFAM, padrón 2018-2026, subredes por distrito censal, coherencia territorial y adolescentes REM P6) desde las planillas de Puente Alto.
