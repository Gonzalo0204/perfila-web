"""Arma una ficha por cada Servicio de Salud del país en app/salud_bd/<región>/<código>-<nombre>.json.

Uso: python3 -I tools/salud/nacional.py <carpeta de fuentes> app/datos_comunales.json app/salud_bd [tools/salud/cuentas.json]

La carpeta de fuentes trae (ver tools/salud/README.md):
  A24.parquet A25.parquet P25.parquet   REM series A y P, sumadas por establecimiento (rem.py)
  u2018.parquet … u2025.parquet         atenciones de urgencia por establecimiento y año (urgencias.py)
  i2025.csv i2026.csv                   iniciativas de inversión de la DIPRES en pesos
  establecimientos.csv rem20.csv anuario.xlsx EGRESOS_2024/ EGRESOS_2025/

Ninguna cifra se estima. Lo que no tiene fuente oficial queda en la lista `falta` de la ficha.
"""
import sys, json, re, glob, os, csv, unicodedata
import polars as pl, openpyxl

SRC, BASE, OUT = sys.argv[1:4]
CUENTAS = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else {}
D = json.load(open(BASE))
COM = D['com']

# código, nombre para la ficha, sigla, carpeta de la región
SS = {
 '01': ('Arica y Parinacota', 'SSAP', '15-arica-y-parinacota'), '02': ('Tarapacá', 'SST', '01-tarapaca'),
 '03': ('Antofagasta', 'SSA', '02-antofagasta'), '04': ('Atacama', 'SSATACAMA', '03-atacama'), '05': ('Coquimbo', 'SSC', '04-coquimbo'),
 '06': ('Valparaíso San Antonio', 'SSVSA', '05-valparaiso'), '07': ('Viña del Mar Quillota', 'SSVQ', '05-valparaiso'), '08': ('Aconcagua', 'SSA', '05-valparaiso'),
 '09': ('Metropolitano Norte', 'SSMN', '13-metropolitana'), '10': ('Metropolitano Occidente', 'SSMOCC', '13-metropolitana'),
 '11': ('Metropolitano Central', 'SSMC', '13-metropolitana'), '12': ('Metropolitano Oriente', 'SSMO', '13-metropolitana'),
 '13': ('Metropolitano Sur', 'SSMS', '13-metropolitana'), '14': ('Metropolitano Sur Oriente', 'SSMSO', '13-metropolitana'),
 '15': ("O'Higgins", 'SSO', '06-ohiggins'), '16': ('del Maule', 'SSM', '07-maule'), '17': ('Ñuble', 'SSÑ', '16-nuble'),
 '18': ('Concepción', 'SSC', '08-biobio'), '28': ('Arauco', 'SSA', '08-biobio'), '19': ('Talcahuano', 'SST', '08-biobio'), '20': ('Biobío', 'SSBB', '08-biobio'),
 '29': ('Araucanía Norte', 'SSAN', '09-araucania'), '21': ('Araucanía Sur', 'SSAS', '09-araucania'), '22': ('Los Ríos', 'SSLR', '14-los-rios'),
 '23': ('Osorno', 'SSO', '10-los-lagos'), '24': ('del Reloncaví', 'SSDR', '10-los-lagos'), '33': ('Chiloé', 'SSCH', '10-los-lagos'),
 '25': ('Aysén', 'SSA', '11-aysen'), '26': ('Magallanes', 'SSMAG', '12-magallanes')}
# nombres con que aparece cada Servicio en el Anuario del DEIS, además del propio
ALIAS = {'arica': '01', 'arica y parinacota': '01', 'iquique': '02', 'tarapaca': '02', 'maule': '16', 'del maule': '16', 'los rios': '22', 'valdivia': '22',
         'del reloncavi': '24', 'reloncavi': '24', 'aisen': '25', 'aysen': '25', 'nuble': '17'}
nz = lambda s: re.sub(r'[^a-z0-9]+', ' ', unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()).strip()
for k, v in SS.items(): ALIAS.setdefault(nz(v[0]), k)

F = dict(
 rem='MINSAL-DEIS, Resúmenes Estadísticos Mensuales (REM), serie A, 2024 y 2025',
 pob='MINSAL-DEIS, Resúmenes Estadísticos Mensuales (REM), serie P, diciembre de 2025',
 urg='MINSAL-DEIS, Atenciones de Urgencia 2018 a 2025', est='MINSAL-DEIS, Listado de establecimientos de salud, 22 de diciembre de 2026',
 cam='MINSAL-DEIS, REM 20, indicadores de camas hospitalarias 2024 y 2025', anu='MINSAL-DEIS, Anuario de Atenciones y Recursos 2020-2024',
 egr='MINSAL-DEIS, Egresos hospitalarios 2024 y 2025 por comuna de residencia', dfn='MINSAL-DEIS, Defunciones 2024 y 2025 por comuna de residencia',
 cen='INE, Censo 2024', ins='FONASA, población inscrita validada dic. 2025 (BCN, Reportes comunales 2026)')
SIN = 'Pertene'

# ---------- establecimientos ----------
E = pl.read_csv(f'{SRC}/establecimientos.csv', separator=';', infer_schema_length=0, encoding='utf8-lossy', truncate_ragged_lines=True)
TIPO = [('Centro de Salud Familiar', 'CESFAM'), ('Centro Comunitario de Salud Familiar', 'CECOSF'), ('Centro Comunitario de Salud Mental', 'COSAM'), ('Posta de Salud Rural', 'PSR'),
        ('Servicio de Atención Primaria de Urgencia de Alta Resolutividad', 'SAR'), ('Servicio de Atención Primaria de Urgencia', 'SAPU'), ('Servicio de Urgencia Rural', 'SUR'),
        ('Consultorio General Rural', 'CGR'), ('Consultorio General Urbano', 'CGU')]
def corto(n):
    n = re.sub(r'\s+', ' ', n).strip()
    for a, b in TIPO: n = re.sub('^' + a + r'\s*(\((SAR|SAPU|SUR|COSAM|CECOSF|CESFAM|PSR)\))?\s*', b + ' ', n, flags=re.I)
    return re.sub(r'\(\s+', '(', n).strip()
EST = {}
for r in E.iter_rows(named=True):
    EST[r['EstablecimientoCodigo']] = dict(n=corto(r['EstablecimientoGlosa']), ss=r['SeremiSaludCodigo_ServicioDeSaludCodigo'], cut=str(int(r['ComunaCodigo'])) if (r['ComunaCodigo'] or '').isdigit() else '',
        t=r['TipoEstablecimientoGlosa'] or '', sn=(r['TipoPertenenciaEstabGlosa'] or '').startswith(SIN), viv=(r['EstadoFuncionamiento'] or '').startswith('Vigente'), ant=r['EstablecimientoCodigoAntiguo'])
ANT = {e['ant']: k for k, e in EST.items() if e['ant']}
# un nombre repetido dentro del mismo Servicio lleva su comuna
rep = {}
for k, e in EST.items(): rep.setdefault((e['ss'], e['n']), []).append(k)
for v in rep.values():
    if len(v) > 1:
        for k in v: EST[k]['n'] += f" ({COM.get(EST[k]['cut'], {}).get('n', EST[k]['cut'])})"
rep = {}
for k, e in EST.items(): rep.setdefault((e['ss'], e['n']), []).append(k)
for v in rep.values():
    if len(v) > 1:
        for k in v: EST[k]['n'] += f' [{k}]'
RED = [('Hospitales', r'^Hospital$'), ('Centros de Salud Familiar (CESFAM)', r'CESFAM\)$'), ('Consultorios generales urbanos y rurales', r'^Consultorio General'), ('CECOSF', r'CECOSF\)'), ('Postas de Salud Rural', r'^Posta'),
       ('SAPU', r'\(SAPU\)$'), ('SAR', r'\(SAR\)$'), ('SUR', r'\(SUR\)$'), ('COSAM', r'COSAM\)'), ('Centros de especialidades', r'^Centro de Especialidades$')]

# ---------- REM serie A ----------
morb = '03020101 03020201 03020301 03020402 03020403 03020401 03040210 03040220 04040100 04025010 04025020 04025025 04040427 03020501'.split()
ctrl = '01010101 01010201 01501050 01501070 01110106 01080030 01501090 01502010 01010601 01010901 01010401 02010101 03010501 01030100A 01030300C 01200010 03030140 01200031'.split()
PROD = {  # clave: (consultas o total, controles o None)
 'morb': (morb, None), 'ctrl': (ctrl, None), 'sapu': (['08200001', '08210001', '08220001'], None),
 'enf': (['03020702'], '02010201 03010502 01030200B 01030400D 01200020 03030150 01200032'.split()),
 'mat': ('04025030 04110010 04025040 04040200 04025050 04050100 09600278'.split(), '01010103 01010203 01501060 01501080 01110107 01080040 01502000 01502020 01010603 01010903 01010403 02010103 01200030 03030170 01200033'.split()),
 'nut': ('03020604 04050110 04050120'.split(), '03010504 03030160 01200034'.split()), 'psi': (['03020908'], None), 'smm': (['06020201'], None)}
A = {y: pl.read_parquet(f'{SRC}/A{y-2000}.parquet') for y in (2024, 2025)}
def suma(d, cods):
    r = d.filter(pl.col('CodigoPrestacion').is_in(cods)).group_by('IdEstablecimiento').agg(pl.col('Col01').sum().alias('v'))
    return {str(a): int(b) for a, b in r.rows() if b}
def bloque(c1, c2):
    S = [suma(A[y], c) for c in ([c1] if c2 is None else [c1, c2]) for y in (2024, 2025)]
    out = {}
    for k in set().union(*S):
        e = EST.get(k)
        if e: out[k] = [s.get(k, 0) for s in S]
    return out
BL = {k: bloque(*v) for k, v in PROD.items()}

# especialidades médicas (REM A07, sección A)
ESPN = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src/especialidades.json')))
def por_ss(d, cods):
    r = d.filter(pl.col('CodigoPrestacion').is_in(cods)).group_by('IdServicio', 'CodigoPrestacion').agg(pl.col('Col01').sum().alias('v'))
    return {(f'{int(a):02d}', b): int(c or 0) for a, b, c in r.rows()}
ESP = {y: por_ss(A[y], list(ESPN)) for y in A}
NUEVAS = {c for c in ESPN if not sum(v for (s, k), v in ESP[2024].items() if k == c)}  # códigos que el REM creó en 2025: sin valor comparable en 2024
# categorización de la urgencia (REM A08)
CAT = ['08180201', '08180202', '08180203', '08180204', '08222610']
cat = A[2025].filter(pl.col('CodigoPrestacion').is_in(CAT)).group_by('IdEstablecimiento', 'CodigoPrestacion').agg(pl.col('Col01').sum().alias('v')).rows()

# ---------- REM serie P: población en control a diciembre de 2025 ----------
P = pl.read_parquet(f'{SRC}/P25.parquet').filter(pl.col('Mes').cast(pl.Int64) == 12)
PC = {'pscv': ['P4150100'], 'hta': ['P4150601'], 'dm': ['P4150602'], 'dis': ['P4150603'], 'htac': ['P4180200', 'P4200100'], 'dmc': ['P4180300', 'P4200200'],
      'sm': ['P6221000'], 'nin': ['P2060000'], 'asma': ['P3160980', 'P3160990', 'P3161000'], 'epoc': ['P3161010', 'P3161020'], 'dep': ['P3130200', 'P3140400'],
      'may': ['P5180100', 'P5180200', 'P5300510', 'P5300100', 'P5300200', 'P5300520', 'P5300530'], 'gest': ['P1020100', 'P1020200', 'P1040501', 'P1060100', 'P1060101', 'P1060102', 'P1060103', 'P1060104', 'P1060105']}
cs = lambda a, b, st=1: sum(pl.col(f'Col{i:02d}').fill_null(0) for i in range(a, b + 1, st))
pcE = {}
for k, cods in PC.items():
    d = P.filter(pl.col('CodigoPrestacion').is_in(cods))
    # PSCV: columnas 4 a 23 = 15 a 64 años y 24 a 31 = 65 y más, hombre y mujer alternados
    ex = [pl.col('Col01').sum().alias('t')] + ([cs(2, 2).sum().alias('h'), cs(3, 3).sum().alias('m'), cs(4, 22, 2).sum().alias('h1'), cs(5, 23, 2).sum().alias('m1'), cs(24, 30, 2).sum().alias('h2'), cs(25, 31, 2).sum().alias('m2')] if k == 'pscv' else [])
    for r in d.group_by('IdEstablecimiento').agg(ex).rows(): pcE.setdefault(str(r[0]), {})[k] = [int(x or 0) for x in r[1:]]
PCE_K = ['pscv', 'hta', 'dm', 'sm', 'nin', 'may', 'dep', 'gest']

# ---------- camas ----------
B = pl.read_csv(f'{SRC}/rem20.csv', separator=';', infer_schema_length=0, encoding='utf8-lossy', truncate_ragged_lines=True).filter(pl.col('PERIODO').is_in(['2024', '2025']) & (pl.col('TIPO_PERTENENCIA') == '1'))
num = lambda c: pl.col(c).str.replace(',', '.').cast(pl.Float64, strict=False).fill_null(0)
CAM = B.group_by('COD_SSS', 'CODIGO_ESTABLECIMIENTO', 'ESTABLECIMIENTO', 'PERIODO').agg(num('DIAS_CAMAS_DISPONIBLES').sum().alias('dd'), num('DIAS_CAMAS_OCUPADAS').sum().alias('do'), num('NUMERO_EGRESOS').sum().alias('e'), num('DIAS_ESTADA').sum().alias('es')).rows()

# ---------- anuario 2020-2024 ----------
W = openpyxl.load_workbook(f'{SRC}/anuario.xlsx', read_only=True, data_only=True)
def tabla(n):
    """{servicio: {fila: [2020..2024]}}; el total del Servicio va en la fila ''."""
    o, cur = {}, None
    for r in W[f'Tabla {n}'].iter_rows(values_only=True, min_row=4):
        a = str(r[0] or '').replace('\xa0', '').strip()
        if a: cur = 'pais' if a in ('SNSS', 'País') else ALIAS.get(nz(a), None)
        if cur is None: continue
        v = [x if isinstance(x, (int, float)) else None for x in r[2:7]]; b = str(r[1] or '').replace('\xa0', '').strip()
        if any(x is not None for x in v): o.setdefault(cur, {}).setdefault(re.sub(r'\s+', ' ', b), v)
    return o
T = {n: tabla(n) for n in (1, 11, 32, 34, 36, 37, 40)}
def mas(*L):
    L = [x for x in L if x]
    return [None if all(x[i] is None for x in L) else round(sum(x[i] or 0 for x in L)) for i in range(5)] if L else None
def serie(s):
    g = lambda n, k: T[n].get(s, {}).get(k)
    red = lambda v, d=0: v and [None if x is None else round(x, d) if d else round(x) for x in v]
    q = T[37].get(s, {}); p = T[40].get(s, {}); L = [
     ['Atenciones médicas de nivel primario', red(g(1, 'Nivel Primario'))], ['Atenciones médicas de nivel secundario', red(g(1, 'Nivel Secundario'))], ['Atenciones médicas de urgencia', red(g(1, 'Urgencia'))],
     ['Consultas nuevas de especialidad', red(g(11, 'Consulta Nueva'))], ['Egresos hospitalarios', red(g(34, 'Numero de Egresos'))], ['Dotación de camas', red(g(34, 'Dotación de cama'))],
     ['Ocupación de camas (%)', red(g(34, 'Indice ocupacional'), 1)], ['Días promedio de estada', red(g(34, 'Promedio dias de estada'), 1)],
     ['Intervenciones quirúrgicas mayores', mas(*[v for k, v in q.items() if 'ayor' in k])], ['Intervenciones quirúrgicas menores', red(q.get('Menores'))],
     ['Partos en establecimientos de la red', mas(*[p.get(k) for k in ('Normal/ Vaginal', 'Distócico Vaginal/Instrumental', 'Cesárea Electiva', 'Cesárea Urgencia')])],
     ['Pabellones quirúrgicos', mas(*[v for k, v in T[36].get(s, {}).items() if k.startswith('PABELLONES')])],
     ['Pacientes que esperaron más de 24 horas una cama', red(g(32, 'MAYOR A 24 HORAS'))]]
    return [x for x in L if x[1] and any(v is not None for v in x[1])]

# ---------- egresos por comuna de residencia ----------
CAPS = D['dfnCap'][:19] + ['Códigos especiales', 'Causas externas', 'Contacto con los servicios de salud']
def capi(d):
    l, n = d[:1], d[1:3]
    n = int(n) if n.isdigit() else 0
    if l in 'AB': return 0
    if l == 'C' or (l == 'D' and n < 50): return 1
    if l == 'H': return 6 if n < 60 else 7
    return {'D': 2, 'E': 3, 'F': 4, 'G': 5, 'I': 8, 'J': 9, 'K': 10, 'L': 11, 'M': 12, 'N': 13, 'O': 14, 'P': 15, 'Q': 16, 'R': 17, 'S': 18, 'T': 18, 'U': 19, 'Z': 21}.get(l, 20)
EG = {}
for y in (2024, 2025):
    g = pl.read_csv(glob.glob(f'{SRC}/EGRESOS_{y}/*.csv')[0], separator=';', infer_schema_length=0, encoding='utf8-lossy', truncate_ragged_lines=True)
    g = (g.filter(pl.col('ERROR') != '1') if 'ERROR' in g.columns else g).group_by(pl.col('COMUNA_RESIDENCIA').alias('c'), pl.col('DIAG1').str.slice(0, 3).alias('d'), (pl.col('GLOSA_PREVISION') == 'FONASA').alias('f'), pl.col('PERTENENCIA_ESTABLECIMIENTO_SALU').str.contains('^Pertene').fill_null(False).alias('p')).agg(pl.len().alias('n'), pl.col('DIAS_ESTADA').cast(pl.Float64, strict=False).sum().alias('e'), (pl.col('CONDICION_EGRESO') == '2').sum().alias('m'))
    for c, d, f, p, n, e, m in g.rows():
        if not c or not c.isdigit() or str(int(c)) not in COM: continue
        x = EG.setdefault(str(int(c)), {}).setdefault(y, dict(n=0, e=0, m=0, f=0, p=0, c={}))
        x['n'] += n; x['e'] += e or 0; x['m'] += m; x['f'] += n if f else 0; x['p'] += n if p else 0
        k = capi(d or 'Z'); x['c'][k] = x['c'].get(k, 0) + n

# ---------- urgencias 2018-2025 ----------
U = pl.concat([pl.read_parquet(f'{SRC}/u{y}.parquet') for y in range(2018, 2026)])
US = {}
for i, n, t, v, y in U.select('id', 'n', 't', 'v', 'y').rows():
    k = ANT.get(i, i); ss = EST[k]['ss'] if k in EST else i[:2] if i[2:3] == '-' else None
    if not ss: print('Urgencia sin Servicio:', i, n, y, v); continue
    x = US.setdefault(ss, {}).setdefault(y, [0, 0, set()]); x[0] += v or 0; x[1] += (v or 0) if t in ('SAPU', 'SAR', 'SUR') else 0; x[2].add(i)

# ---------- iniciativas de inversión (DIPRES) ----------
CN = {nz(c['n']): k for k, c in COM.items()}
def dipres(y):
    o = {}
    for r in csv.reader(open(f'{SRC}/i{y}.csv', encoding='utf8', errors='replace'), delimiter=';', quoting=csv.QUOTE_NONE):
        m = re.match(r'SERVICIO DE SALUD (.+)', r[5]) if len(r) == 19 else None; s = m and ALIAS.get(nz(m[1]))
        if s:
            x = o.setdefault(s, {}).setdefault(r[15], [r[16].strip(), CN.get(nz(r[13]), ''), 0, 0]); x[2] += int(r[17].replace('.', '') or 0); x[3] += int(r[18].replace('.', '') or 0)
    return o
INV = {y: dipres(y) for y in (2025, 2026)}

# ---------- fichas ----------
SM8 = lambda c: sum(c.get('pir') or [])
def edad(cs_, a, b): return sum((c['pir'][i] + c['pir'][18 + i]) for c in cs_ for i in range(a, b) if c.get('pir'))
indice, resumen = [], []
for cod, (nom, sig, reg) in sorted(SS.items()):
    cuts = sorted([k for k, c in COM.items() if c.get('ssc') == cod], key=lambda k: int(k)); C = [COM[k] for k in cuts]
    if not cuts: raise SystemExit('Servicio sin comunas: ' + cod)
    pob = sum(SM8(c) for c in C); mE = [k for k, e in EST.items() if e['ss'] == cod and e['sn'] and e['viv']]
    f = dict(cod=cod, n='Servicio de Salud ' + nom, sigla=sig, region=C[0]['r'], anio=2025, nac=1, fuente=F['rem'], comunas=cuts, f={}, fuentes=[], falta=[])
    f['hab'] = pob; f['insVal'] = sum(c.get('ins') or 0 for c in C); f['km2'] = round(sum(c.get('km2') or 0 for c in C))
    m15, m60 = edad(C, 0, 3), edad(C, 12, 18); f['env'] = [round(m60 / m15 * 100)]
    f['edad'] = [[n, round(edad(C, a, b) / pob * 100, 1)] for n, a, b in (('0 a 14 años', 0, 3), ('15 a 59 años', 3, 12), ('60 años y más', 12, 18))]
    f['sexo'] = [round(sum(sum(c['pir'][:18]) for c in C) / pob * 100, 1), round(sum(sum(c['pir'][18:]) for c in C) / pob * 100, 1)]
    red = [[t, sum(1 for k in mE if re.search(p, EST[k]['t']))] for t, p in RED]; f['red'] = [x for x in red if x[1]]
    muertes = {}; nd = 0
    for c in C:
        for t in c.get('dfn') or []: nd += t[0] + t[1]
    f['mort'] = round(nd / 2 / pob * 1000, 1)
    f['social'] = [[k, (COM[k].get('pobz') or {}).get('ing', [0, None])[1], (COM[k].get('pobz') or {}).get('mul', [0, None])[1], COM[k].get('esc'), round((COM[k].get('pue') or 0) / SM8(COM[k]) * 100, 1), round((COM[k].get('rur') or 0) / SM8(COM[k]) * 100, 1)] for k in cuts]
    u = US.get(cod, {}); an = [y for y in sorted(u) if len(u[y][2]) >= 0.8 * len(u[2025][2])]; f['urgSerie'] = [[y, u[y][0]] for y in an]; f['urgAps'] = round(u[2025][1] / u[2025][0] * 100, 1); f['urgEst'] = [len(u[an[0]][2]), len(u[2025][2])]  # solo años con al menos 80 % de los establecimientos que informan en 2025
    ca = {'aps': [0] * 5, 'hosp': [0] * 5}
    for e, c, v in cat:
        x = EST.get(str(e))
        if x and x['ss'] == cod: ca['hosp' if x['t'] == 'Hospital' else 'aps'][CAT.index(c)] += int(v or 0)
    f['categN'] = ca; f['categ'] = {k: [round(x / sum(v) * 100, 1) for x in v] if sum(v) else None for k, v in ca.items()}
    # producción por establecimiento y comuna, con la misma forma que la del SSMSO
    pr = {}
    for k, b in BL.items():
        e, c = {}, {}
        for i, v in b.items():
            x = EST[i]
            if x['ss'] != cod: continue
            e[x['n']] = [x['cut']] + v; q = c.setdefault(x['cut'], [0] * len(v))
            for j, y in enumerate(v): q[j] += y
        pr[k] = {'pares': len(next(iter(e.values()))) // 2 if e else 1, 'd': {'_com': c, 'e': dict(sorted(e.items()))}}
    f['prod'] = {'anios': [2024, 2025], 'fuente': F['rem'], 'deis': 1, 'i': pr}
    # población en control
    pc = {'fecha': 'diciembre de 2025', 'fuente': F['pob'], 't': {}, 'c': {}, 'e': {}}
    for i, d in pcE.items():
        x = EST.get(i)
        if not x or x['ss'] != cod: continue
        for k, v in d.items():
            for dst in (pc['t'], pc['c'].setdefault(x['cut'], {})):
                q = dst.setdefault(k, [0] * len(v))
                for j, y in enumerate(v): q[j] += y
        r = [d.get(k, [0])[0] for k in PCE_K]
        if any(r): pc['e'][x['n']] = [x['cut']] + r
    pc['ek'] = PCE_K; pc['e'] = dict(sorted(pc['e'].items())); f['pc'] = pc
    # hospitales
    h = {}
    for s, i, n, y, dd, do, e, es in CAM:
        if s != cod: continue
        dias = 366 if y == '2024' else 365; x = EST.get(i); r = h.setdefault(i, [re.sub(r'\s*\([^)]*\)$', '', re.sub(r'\s+', ' ', re.sub(r'\(D\)', '', n or '')).strip()), x['cut'] if x else ''] + [None] * 8); j = 2 if y == '2024' else 6
        r[j:j + 4] = [round(dd / dias), round(e), round(do / dd * 100, 1) if dd else None, round(es / e, 1) if e else None]
    f['hosp'] = sorted(h.values(), key=lambda r: -(r[6] or 0))
    # especialidades
    es = [[n, None if c in NUEVAS else ESP[2024].get((cod, c), 0), ESP[2025].get((cod, c), 0)] for c, n in ESPN.items()]; f['esp'] = sorted([x for x in es if x[1] or x[2]], key=lambda x: -x[2])
    f['serie'] = {'anios': [2020, 2021, 2022, 2023, 2024], 'r': serie(cod)}
    cam = T[34][cod]['Dotación de cama'][4]; pais = sum(SM8(c) for c in COM.values()); f['camas'] = [round(cam), round(cam / pob * 1000, 1), round(T[34]['pais']['Dotación de cama'][4] / pais * 1000, 1)]
    # egresos por comuna de residencia: [egresos 2024, 2025, días promedio, fallecidos, % FONASA, % atendidos en la red pública, [[capítulo, n]…]]
    eg = {}
    for k in cuts:
        x = EG.get(k, {}); a, b = x.get(2024), x.get(2025)
        if not b: continue
        eg[k] = [a['n'] if a else None, b['n'], round(b['e'] / b['n'], 1), b['m'], round(b['f'] / b['n'] * 100, 1), round(b['p'] / b['n'] * 100, 1), sorted(([c, n] for c, n in b['c'].items()), key=lambda z: -z[1])]
    f['egr'] = {'cap': CAPS, 'c': eg}
    f['f'] = {'hab': F['cen'], 'insVal': F['ins'], 'red': F['est'], 'mort': F['dfn'] + '; ' + F['cen'], 'social': 'MDSF, estimaciones comunales de pobreza SAE; INE, Censo 2024', 'urg': F['urg'], 'categ': F['rem'].replace('2024 y 2025', '2025'),
              'hosp': F['cam'], 'esp': F['rem'], 'serie': F['anu'], 'camas': F['anu'] + '; INE, Censo 2024', 'egr': F['egr']}
    a, b = INV[2025].get(cod, {}), INV[2026].get(cod, {}); iv = []
    for k in set(a) | set(b):
        p, q = a.get(k), b.get(k); z = q or p
        if (q and q[2] + q[3]) or (p and p[2] + p[3]): iv.append([k, z[0], z[1], q[2] if q else 0, q[3] if q else 0, p[3] if p else 0])
    f['cartera'] = {'corte': 'octubre de 2026', 'r': sorted(iv, key=lambda r: -(r[3] + r[5])), 't': [sum(r[i] for r in iv) for i in (3, 4, 5)]}
    f['basal'] = {'v': 12257, 'txt': 'junio a diciembre de 2026', 'fuente': 'Decreto N° 29 de 2026 del Ministerio de Salud, Diario Oficial del 29 de septiembre de 2026'}
    f['f']['cartera'] = 'DIPRES, Ejecución presupuestaria de iniciativas de inversión, acumulado a diciembre de 2025 y a octubre de 2026'
    falta = [['usuarios', 'Personas distintas que usaron la red en el año'], ['prev', 'Prevalencia de enfermedades crónicas propia del Servicio (Encuesta Nacional de Salud)'], ['riesgo', 'Estratificación de la población inscrita por riesgo (G0 a G3)'],
             ['pirIns', 'Inscritos validados por sexo y tramo de edad en cada comuna'], ['padron', 'Inscritos validados por centro de salud'], ['subredes', 'Organización del Servicio en subredes'],
             ['transf', 'Transferencias a la atención primaria por comuna (per cápita, leyes y programas de reforzamiento)']]
    # lo que cada Servicio publica en su propia cuenta pública o anuario
    cu = CUENTAS.get(cod)
    if cu:
        for k, v in cu.get('datos', {}).items(): f[k] = v
        f['f'].update(cu.get('f', {})); f['fuentes'] += cu.get('fuentes', []); falta = [x for x in falta if x[0] not in cu.get('datos', {})]
    if cod == '14':
        # La ficha propia (Cuenta Pública 2025 y planillas del Servicio) manda; de aquí solo se suma lo que ella no trae.
        falta = [x for x in falta if x[0] not in D['ssi']['14'] and x[0] != 'padron'] + [['padron', 'Inscritos validados por centro de salud: solo está Puente Alto']]
    f['falta'] = falta
    slug = re.sub(r'^del? ', '', nom); arch = f"{reg}/{cod}-{nz(slug).replace(' ', '-')}.json"
    os.makedirs(f'{OUT}/{reg}', exist_ok=True); json.dump(f, open(f'{OUT}/{arch}', 'w'), ensure_ascii=False, separators=(',', ':'))
    indice.append(dict(cod=cod, n=f['n'], region=f['region'], arch=arch, comunas=len(cuts)))
    resumen.append((cod, nom, len(cuts), pob, f['insVal'], len(pr['morb']['d']['e']), len(f['hosp']), f['urgSerie'][-1][1], f['urgSerie'][0][1], pc['t']['pscv'][0], len(f['serie']['r']), os.path.getsize(f'{OUT}/{arch}') // 1024))
json.dump({'actualizado': '2026-12-25', 'servicios': indice}, open(f'{OUT}/indice.json', 'w'), ensure_ascii=False, indent=1)
for r in resumen: print(*r, sep=' | ')
