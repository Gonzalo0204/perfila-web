"""Suma por establecimiento y prestación una serie del REM (SERIE_REM_<año>.zip de repositoriodeis.minsal.cl).

Uso: python3 -I tools/salud/rem.py <SerieA2025.csv> A <salida A25.parquet>
La serie A se suma en el año. La serie P (población en control) conserva el mes, porque es una foto de junio y de diciembre.
"""
import sys
import polars as pl

csv, serie, out = sys.argv[1:4]
d = pl.scan_csv(csv, separator=';', infer_schema_length=0, encoding='utf8-lossy', truncate_ragged_lines=True)
cols = [c for c in d.collect_schema().names() if c.startswith('Col')]
k = ['IdServicio', 'IdComuna', 'IdEstablecimiento', 'CodigoPrestacion'] + (['Mes'] if serie == 'P' else [])
r = d.group_by(k).agg([pl.col(c).cast(pl.Float64, strict=False).sum() for c in cols]).collect(engine='streaming')
r = r.with_columns([pl.col(c).cast(pl.Int32) for c in ('IdServicio', 'Mes') if c in k])
r.write_parquet(out)
print(serie, r.height)
