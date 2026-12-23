# Calles principales por comuna (app/prc/v/)

`app/prc/v/<CUT>.json` trae las autopistas, avenidas y calles colectoras con nombre (OpenStreetMap, vía Overture Maps en S3, sin credenciales) dentro del rectángulo del Plan Regulador de cada comuna. Es solo una referencia para ubicarse: la usan el mapa del PRC (`app/prc.js`) y el plano del PRC del Word (`app/figs.js`).

Formato: `{v, d: [[nombre, clase, [línea…]]]}`. Clase: 1 autopista o ruta, 2 avenida principal, 3 avenida o calle secundaria, 4 colectora. Cada línea es `[lon, lat, dlon, dlat, …]` en cienmilésimas de grado: el primer punto es absoluto y los demás son diferencias.

Actualizar (con la versión nueva de Overture en `scan.py`), unos 2 minutos:

    pip install pyarrow shapely
    python3 scan.py theme=transportation/type=segment id,geometry,names,class,subtype,road_flags /tmp/seg.parquet
    python3 build.py /tmp/seg.parquet
