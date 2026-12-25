"""Suma las atenciones de urgencia de un año por establecimiento (AtencionesUrgencia<año>.zip de repositoriodeis.minsal.cl).

Uso: python3 -I tools/salud/urgencias.py <año> <archivo.csv> <salida u2025.parquet> [separador] [sin-encabezado]
2018 y 2019 vienen en Access: se exportan antes con mdb-export. El de 2020 no trae encabezado.
"""
import sys
import polars as pl

anio, csv, out = sys.argv[1:4]
sep = sys.argv[4] if len(sys.argv) > 4 else ';'
enc = len(sys.argv) < 6
d = pl.scan_csv(csv, separator=sep, infer_schema_length=0, encoding='utf8-lossy', truncate_ragged_lines=True, has_header=enc, quote_char='"' if enc else None)
n = d.collect_schema().names()
c = {k.lower().replace('\ufeff', ''): k for k in n} if enc else dict(idestablecimiento=n[0], nestablecimiento=n[1], idcausa=n[2], total=n[4], glosatipoestablecimiento=n[12])
c.setdefault('total', 'Col01')
r = (d.filter(pl.col(c['idcausa']) == '1')  # causa 1: total de atenciones
     .group_by(pl.col(c['idestablecimiento']).alias('id'), pl.col(c['nestablecimiento']).alias('n'), pl.col(c['glosatipoestablecimiento']).alias('t'))
     .agg(pl.col(c['total']).cast(pl.Int64, strict=False).sum().alias('v')).collect(engine='streaming').with_columns(pl.lit(int(anio)).alias('y')))
r.write_parquet(out)
print(anio, r.height, r['v'].sum())
