import re,json,subprocess,sys
PDF=sys.argv[1]
def page(p): return subprocess.run(['pdftotext','-layout','-f',str(p),'-l',str(p),PDF,'-'],capture_output=True,text=True).stdout
def nums(s): return [int(x.replace('.','')) for x in re.findall(r'(?<![\d,%.])(\d{1,3}(?:\.\d{3})+|\d+)(?![\d,%])',s)]
# --- pirámides de inscritos 2025 por comuna
AGES=['80 y más','75-79 años','70-74 años','65-69 años','60-64 años','55-59 años','50-54 años','45-49 años','40-44 años','35-39 años','30-34 años','25-29 años','20-24 años','15-19 años','10-14 años','5-9 años','1-4 años','<1 año']
pir={}
for p in (5,6):
  t=page(p).split('\n')
  for half in (0,1):
    name=None;last=None
    for l in t:
      seg=l[:100] if half==0 else l[100:]
      m=re.search(r'Distribución de la Población Inscrita (?:Comuna )?(.+?)\s*$',seg)
      if m: name=m.group(1).strip();pir[name]={};last=None;continue
      if not name: continue
      a=next((a for a in AGES if re.search(r'(?<![\d-])'+re.escape(a),seg)),None)
      rest=seg.split(a,1)[1] if a else seg
      n=nums(rest)
      if a:
        pir[name][a]=n[:2];last=a
      elif n and last and len(pir[name][last])<2:
        pir[name][last]=n[:2]
# --- producción por establecimiento
CUT={'PUENTE ALTO':'13201','PIRQUE':'13202','SAN JOSE DE MAIPO':'13203','LA FLORIDA':'13110','LA GRANJA':'13111','LA PINTANA':'13112','SAN RAMON':'13131'}
import unicodedata
def norm(x): return ''.join(c for c in unicodedata.normalize('NFD',x.upper()) if unicodedata.category(c)!='Mn')
def tabla(p,pares):
  out={'_com':{},'_red':{},'e':{}};com=None
  for l in page(p).split('\n'):
    m=re.match(r'^\s*(\*?\s*[A-Za-zÁÉÍÓÚÑáéíóúñ\'\.\-\(\) ]+?)\s{2,}(.*)$',l)
    if not m: continue
    name=m.group(1).strip().lstrip('*').strip();rest=m.group(2)
    if re.search(r'Territorio|Periodo|Fuente|Preparado|Información|Comuna /|Año',name):continue
    n=nums(re.sub(r'-?\d+,\d+%|#¡DIV/0!','',rest))
    if len(n)<2:continue
    N=norm(name)
    mc=re.match(r'COMUNA (DE )?(.+)',N)
    if mc:
      com=CUT.get(mc.group(2).strip());out['_com'][com]=n[:2*pares];continue
    if name.isupper():
      out['_red'][name]=n[:2*pares]
      if 'FLORIDA' in N: com='13110'
      continue
    if not name or not com: continue
    out['e'][name.replace('SAPU-','SAPU ')]=[com]+n[:2*pares]
  return out
IND={'morb':(7,1,'Consultas de morbilidad médica'),'ctrl':(8,1,'Controles médicos'),'ic':(9,1,'Interconsultas generadas'),'sapu':(10,1,'Consultas médicas SAPU'),'enf':(11,2,'Enfermera (consultas | controles)'),'mat':(12,2,'Matrón/a (consultas | controles)'),'kin':(13,2,'Kinesiólogo (consultas | controles)'),'nut':(14,2,'Nutricionista (consultas | controles)'),'psi':(15,1,'Consultas de psicólogo'),'smm':(16,1,'Consultas médicas de salud mental')}
prod={k:{'n':v[2],'pares':v[1],'d':tabla(v[0],v[1])} for k,v in IND.items()}
json.dump({'pir':pir,'prod':prod},open(sys.argv[2],'w'),ensure_ascii=False)
for n,v in pir.items(): print(n,sum(sum(x) for x in v.values()),len(v))
for k,v in prod.items(): print(k,len(v['d']['e']),v['d']['_com'],[e for e,x in v['d']['e'].items() if not x[0]])
