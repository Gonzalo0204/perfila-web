# Agrega a datos_comunales.json: producción APS SSMSO 2024-2025 por establecimiento, pirámides de inscritos 2025
# y la red comunal de APS de Puente Alto (per cápita por programa, padrón, subredes, adolescentes). Uso: apsred.py prod.json xl_dir datos.json
import json,sys,openpyxl,glob,re
prod=json.load(open(sys.argv[1]));xl=sys.argv[2];dst=sys.argv[3]
d=json.load(open(dst))
ss=d['ssi']['14']
PIRC={'Puente Alto':'13201','Pirque':'13202','San José de Maipo':'13203','La Florida':'13110','La Granja':'13111','La Pintana':'13112','San Ramón':'13131','ANCORAS':'ancora'}
AG=['<1 año','1-4 años','5-9 años','10-14 años','15-19 años','20-24 años','25-29 años','30-34 años','35-39 años','40-44 años','45-49 años','50-54 años','55-59 años','60-64 años','65-69 años','70-74 años','75-79 años','80 y más']
ss['pirIns']={'anio':2025,'g':AG,'fuente':'SSMSO, Informe de Producción Enero-Diciembre 2024-2025: población inscrita validada 2025 por comuna, sexo y edad',
  'c':{PIRC[k]:[v[a] for a in AG] for k,v in prod['pir'].items()}}   # [hombres, mujeres] por tramo
ss['prod']={'anios':[2024,2025],'fuente':'SSMSO, Informe de Producción APS Enero-Diciembre 2024-2025 (REM), por establecimiento de la red','i':prod['prod']}
def wb(pat):
    f=[g for g in glob.glob(xl+'/*.xlsx') if pat in openpyxl.load_workbook(g,read_only=True).sheetnames[0]]
    return openpyxl.load_workbook(f[0],data_only=True)
def rows(ws): return [[c for c in r] for r in ws.iter_rows(values_only=True) if any(c is not None for c in r)]
# per cápita por programa y CESFAM
r=rows(wb('Per Cápita').worksheets[0])
cols=[c for c in r[0][1:] if c]
pc=[[x[0]]+list(x[1:len(cols)+1]) for x in r[1:] if isinstance(x[1],(int,float))]
grp=[x[0] for x in r[1:] if x[0] and x[1] is None and not x[0].startswith('Nota')]
# padrón
r=rows(wb('Padrón').worksheets[0])
pad=[[x[0],x[1]]+list(x[2:7]) for x in r if x[1] and isinstance(x[2],(int,float))]
# subredes y coherencia
w=wb('Subredes');r=rows(w.worksheets[0])
sub=[[x[0],x[1],x[2],x[3],x[4],x[7]] for x in r if isinstance(x[3],(int,float))]
coh=[[x[0],x[1],x[2],x[3],x[4]] for x in rows(w.worksheets[1])[3:] if x[0]]
# adolescentes
r=rows(wb('Adolescente').worksheets[0])
ado=[list(x[:7]) for x in r if isinstance(x[1],(int,float))]
ss.setdefault('com',{})['13201']={
 'siglas':{'AR':'Alejandro del Río','BL':'Bernardo Leighton','CRSH':'Cardenal Raúl Silva Henríquez','SG':'San Gerónimo','VH':'Vista Hermosa','PMV':'Padre Manuel Villaseca','KW':'Karol Wojtyla','LV':'Laurita Vicuña'},
 'percap':{'anio':2025,'cols':cols,'r':pc,'fuente':'FONASA / SSMSO, población per cápita 2025 por programa y CESFAM (Plan Comunal de Salud Puente Alto)'},
 'padron':{'anios':[2018,2019,2024,2025,2026],'r':pad,'fuente':'SSMSO / FONASA, padrón validado por CESFAM; 2026 proyectado (Plan Comunal de Salud Puente Alto)'},
 'subredes':{'r':sub,'tot2024':568086,'h2024':273928,'m2024':294158,'fuente':'INE, Censo 2017 y Censo 2024 por distrito censal; subredes del Plan Comunal de Salud Puente Alto'},
 'coher':{'r':coh,'fuente':'Elaboración propia sobre distritos censales INE y red APS comunal'},
 'adol':{'r':ado,'fuente':'REM P6, junio 2025 (Centros de Salud de Puente Alto)'}}
d['fuentes']['prodAps']=ss['prod']['fuente']
json.dump(d,open(dst,'w'),ensure_ascii=False,separators=(',',':'))
print(len(pc),grp,len(pad),len(sub),len(coh),len(ado))
