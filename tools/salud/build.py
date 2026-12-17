import json,sys
import os
src=os.path.join(os.path.dirname(os.path.abspath(__file__)),'src')+'/'; dst=sys.argv[1]
d=json.load(open(dst))
def num(x):
    x=x.strip()
    if x=='' : return None
    try: return float(x) if '.' in x else int(x)
    except: return None
n=0
for ln in open(src+'bcn.txt'):
    p=ln.rstrip('\n').split('|')
    if len(p)<11: continue
    c=d['com'].get(p[0])
    if not c: continue
    c['ins']=num(p[1])
    t=[num(p[i]) for i in (2,3,4,5)]
    if t[3] is not None and t[3]>60: t[3]=None   # dato anómalo (comuna muy pequeña)
    c['tas']=[2023]+t     # fecundidad, natalidad ‰, mortalidad general ‰, mortalidad infantil ‰ NV
    adm={'Corp':'C','Dept':'D'}.get(p[6].strip(),'N')
    c['sm']=[2025,adm,num(p[7]),num(p[8]),num(p[9]),num(p[10])]  # adm, % aporte MINSAL, aporte municipal M$, ingresos M$, gastos M$
    n+=1
for c in d['com'].values(): c.pop('urg',None)
m=0
for f in ('urg_a.txt','urg_b.txt'):
    for ln in open(src+f):
        p=ln.rstrip('\n').split('|')
        if len(p)<16 or not p[1].strip(): continue
        c=d['com'].get(p[3])
        if not c: continue
        row=[p[0],p[1].strip(),p[2]]+[num(x) or 0 for x in p[4:11]]+[[num(x) or 0 for x in p[11:16]]]
        c.setdefault('urg',[]).append(row); m+=1
for c in d['com'].values():
    if 'urg' in c: c['urg'].sort(key=lambda r:-r[4])
d['insTot']={'reg':{'13':5845718},'pais':15791862,'anio':2025}
d['fuentes'].update({
 'ins':'FONASA, Datos abiertos: población inscrita validada en APS, diciembre 2025 (vía BCN, Reportes comunales 2026)',
 'tas':'MINSAL-DEIS, Estadísticas vitales 2023: fecundidad, natalidad, mortalidad general e infantil (vía BCN, Reportes comunales 2026)',
 'sm':'SUBDERE-SINIM, Salud municipal 2025: administración, aporte per cápita MINSAL, aporte municipal, ingresos y gastos',
 'urg':'MINSAL-DEIS, Atenciones de Urgencia 2024 y 2025 por establecimiento (repositoriodeis.minsal.cl, sección 1 y causas)',
 'ssi':'Servicio de Salud Metropolitano Sur Oriente, Cuenta Pública Gestión 2025 (ssmso.cl)'})
d.setdefault('ssi',{})['14']=json.load(open(''+os.path.join(os.path.dirname(os.path.abspath(__file__)),'ssmso.json')+''))
json.dump(d,open(dst,'w'),ensure_ascii=False,separators=(',',':'))
print('bcn',n,'urg',m)
