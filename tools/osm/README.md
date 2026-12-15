# Base de recintos por comuna (app/osm/)

Catastro instantáneo: `app/osm/r<región>.json` trae, por CUT, los recintos de OpenStreetMap (vía la copia de Overture Maps en S3, sin credenciales) y, para sedes, bibliotecas y centros culturales, lugares de Overture Maps con confianza ≥ 0,6. `app/osm/indice.json` tiene el rectángulo de cada comuna para cargar también las vecinas. Va por región porque el artifact admite máximo 512 archivos.

Actualizar (una o dos veces al año, con la versión nueva de Overture en `scan.py`):

    pip install pyarrow shapely
    python3 scan.py theme=base/type=land_use id,geometry,names,source_tags,subtype,class,surface,sources lu.parquet
    python3 scan.py theme=base/type=infrastructure id,geometry,names,source_tags,subtype,class,sources inf.parquet
    python3 scan.py theme=places/type=place id,geometry,names,basic_category,taxonomy,sources,confidence,addresses pl.parquet
    python3 scan.py theme=transportation/type=segment id,geometry,names,class,subtype seg.parquet
    python3 build.py   # usa los límites comunales de mvp/geor/*.json

Las rutas de entrada y salida están fijas en build.py (/tmp/ov y /mnt/project-files/mvp/geor); ajústalas si corres en otro lado.
