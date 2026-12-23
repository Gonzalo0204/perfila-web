"""Arma app/prc/v/<CUT>.json a partir de los segmentos viales de Overture. Uso: build.py seg.parquet"""
import collections, glob, json, math, os, sys
from multiprocessing import Pool
import pyarrow.parquet as pq
from shapely import LineString, STRtree, box, simplify, wkb
from shapely.ops import linemerge

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app', 'prc')
CLASE = {'motorway': 1, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4}
VERSION = '2026-12-16'
G, M = [], []


def cargar(ruta):
    cols = ['geometry', 'names', 'class', 'subtype', 'road_flags']
    for r in pq.read_table(ruta, columns=cols).to_pylist():
        if r['subtype'] != 'road' or r['class'] not in CLASE:
            continue
        # Los enlaces y rampas solo ensucian el plano a esta escala.
        if any('is_link' in (f.get('values') or []) for f in r['road_flags'] or []):
            continue
        nombre = ((r['names'] or {}).get('primary') or '').strip()
        clase = CLASE[r['class']]
        if not nombre and clase > 2:
            continue
        G.append(wkb.loads(r['geometry']))
        M.append((nombre, clase))


def rect(d):
    xs, ys = [], []
    for f in (d.get('l') or []) or (d.get('z') or []) + (d.get('r') or []):
        g = f.get('geometry') or {}
        ps = [g['coordinates']] if g.get('type') == 'Polygon' else g.get('coordinates') or []
        for p in ps:
            for x, y in p[0] if p else []:
                xs.append(x)
                ys.append(y)
    if not xs:
        return None
    # Margen para que las calles lleguen al borde del mapa con la comuna completa (cuadro de hasta 2 de ancho por 1 de alto).
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    k = math.cos(math.radians((y0 + y1) / 2))
    w, h = (x1 - x0) * k, y1 - y0
    dx, dy = max(w * .06, (h * 2 - w) / 2 + h * .06) / k, max(h * .06, (w / 1.5 - h) / 2 + w * .04)
    return x0 - dx, y0 - dy, x1 + dx, y1 + dy


def seguir(L):
    """Une las líneas de una misma calle que comparten extremo y siguen derecho (calzadas dobles que linemerge deja cortadas)."""
    L = [list(g.coords) for g in L]

    def rumbo(a, b):
        return math.atan2(b[1] - a[1], (b[0] - a[0]) * .85)

    i = 0
    while i < len(L):
        a, mejor = L[i], None
        for j, b in enumerate(L):
            if j == i:
                continue
            for x in (a, a[::-1]):
                for y in (b, b[::-1]):
                    if x[-1] == y[0]:
                        g = abs(rumbo(x[-2], x[-1]) - rumbo(y[0], y[1])) % (2 * math.pi)
                        g = min(g, 2 * math.pi - g)
                        if g < .7 and (mejor is None or g < mejor[0]):
                            mejor = (g, j, x + y[1:])
        if mejor:
            L[i] = mejor[2]
            del L[mejor[1]]
            i = 0
        else:
            i += 1
    return [LineString(c) for c in L]


def comuna(ruta):
    cut = os.path.basename(ruta)[:-5]
    b = rect(json.load(open(ruta)))
    if not b:
        return cut, 0, 0
    caja, por = box(*b), collections.defaultdict(list)
    for i in ARBOL.query(caja, predicate='intersects'):
        c = G[i].intersection(caja)
        por[M[i]] += [g for g in getattr(c, 'geoms', [c]) if g.geom_type == 'LineString']
    d = []
    for (nombre, clase), L in sorted(por.items(), key=lambda t: (t[0][1], t[0][0])):
        m = linemerge(L) if len(L) > 1 else L[0] if L else None
        lineas = []
        for g in seguir(getattr(m, 'geoms', [m])) if m else []:
            pts = [(round(x * 1e5), round(y * 1e5)) for x, y in simplify(g, 3e-5).coords]
            pts = [p for i, p in enumerate(pts) if not i or p != pts[i - 1]]
            if len(pts) > 1:
                o = list(pts[0])
                for p, q in zip(pts, pts[1:]):
                    o += [q[0] - p[0], q[1] - p[1]]
                lineas.append(o)
        if lineas:
            d.append([nombre, clase, lineas])
    sal = os.path.join(RAIZ, 'v', cut + '.json')
    with open(sal, 'w') as f:
        json.dump({'v': VERSION, 'd': d}, f, ensure_ascii=False, separators=(',', ':'))
    return cut, len(d), os.path.getsize(sal)


if __name__ == '__main__':
    cargar(sys.argv[1])
    ARBOL = STRtree(G)
    os.makedirs(os.path.join(RAIZ, 'v'), exist_ok=True)
    with Pool(4) as p:  # fork: los procesos comparten G, M y ARBOL
        R = p.map(comuna, sorted(glob.glob(os.path.join(RAIZ, 'c', '*.json'))), chunksize=4)
    print(len(R), 'comunas;', sum(r[2] for r in R) // 1024, 'KB; sin calles:', [r[0] for r in R if not r[1]])
    print('más pesadas:', sorted(R, key=lambda r: -r[2])[:5])
