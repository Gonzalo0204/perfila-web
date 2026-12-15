import pyarrow.parquet as pq, json, glob, os, collections
from shapely import wkb, STRtree
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
import numpy as np
# Comunas
com={}; 
for f in glob.glob('/mnt/project-files/mvp/geor/*.json'):
    for c,rings in json.load(open(f)).items():
        ps=[Polygon(r).buffer(0) for r in rings if len(r)>=4]
        com[c]=unary_union(ps)
cuts=list(com);ctree=STRtree([com[c] for c in cuts])
LEIS={'pitch':'deporte','sports_centre':'deporte','fitness_station':'deporte','track':'deporte','stadium':'deporte',
      'park':'espacio','playground':'espacio','garden':'espacio','dog_park':'espacio'}
AMEN={'community_centre':['comunitario','cultura'],'social_centre':['comunitario'],'arts_centre':['cultura'],'library':['cultura'],'theatre':['cultura']}
PLC={'community_center':('comunitario','community_centre'),'social_or_community_service':('comunitario','social_centre'),'civic_center':('comunitario','community_centre'),
     'library':('cultura','library'),'cultural_center':('cultura','arts_centre'),'theatre_venue':('cultura','theatre'),'performing_arts_venue':('cultura','theatre'),
     'sport_field':('deporte','pitch'),'sport_court':('deporte','pitch'),'stadium_arena':('deporte','stadium'),'skate_park':('deporte','pitch'),'sport_or_fitness_facility':('deporte','sports_centre'),
     'playground':('espacio','playground'),'park':('espacio','park'),'dog_park':('espacio','dog_park')}
items=[]
def add(g,tg,name,src,oid,temas,tipo):
    p=g if g.geom_type=='Point' else g.representative_point()
    for t in temas:
        items.append(dict(p=p,t=t,n=name or '',ti=tipo,s=tg.get('sport',''),su=tg.get('surface',''),a=tg.get('access',''),l=tg.get('lit',''),i=oid,f=src))
seen=set()
for fn in ('lu.parquet','inf.parquet'):
    for r in pq.read_table('/tmp/ov/'+fn,columns=['geometry','names','source_tags','sources']).to_pylist():
        tg=dict(r['source_tags'] or []);le=tg.get('leisure');am=tg.get('amenity')
        if le in LEIS: temas=[LEIS[le]];tipo=le
        elif am in AMEN: temas=AMEN[am];tipo=am
        else: continue
        src=(r['sources'] or [{}])[0];rid=src.get('record_id','') or ''
        oid=rid.split('@')[0]
        if oid in seen: continue
        seen.add(oid)
        if tg.get('access') in ('private','no'): pass
        add(wkb.loads(r['geometry']),tg,(r['names'] or {}).get('primary'),'osm',oid,temas,tipo)
nosm=len(items)
for r in pq.read_table('/tmp/ov/pl.parquet',columns=['geometry','names','basic_category','confidence']).to_pylist():
    b=r['basic_category']
    if b not in PLC or (r['confidence'] or 0)<0.6: continue
    if r.get('operating_status') and r['operating_status']!='open': continue
    nm=(r['names'] or {}).get('primary')
    if not nm: continue
    t,tipo=PLC[b];add(wkb.loads(r['geometry']),{},nm,'ov','',[t],tipo)
print('osm',nosm,'overture',len(items)-nosm)
# Calles con nombre
KEEP={'primary','secondary','tertiary','residential','living_street','unclassified','pedestrian','trunk'}
segs=[];sn=[]
for r in pq.read_table('/tmp/ov/seg.parquet',columns=['geometry','names','class','subtype']).to_pylist():
    if r['subtype']!='road' or r['class'] not in KEEP: continue
    nm=(r['names'] or {}).get('primary')
    if not nm: continue
    segs.append(wkb.loads(r['geometry']));sn.append(nm)
stree=STRtree(segs);print('calles',len(segs))
pts=[it['p'] for it in items]
idx,dist=stree.query_nearest(pts,max_distance=0.003,return_distance=True,all_matches=False)
cal=['']*len(items)
for a,b,d in zip(idx[0],idx[1],dist):
    if not cal[a]:cal[a]=sn[b]
# Comuna
ci=ctree.query(pts,predicate='within')
cut=[None]*len(items)
for a,b in zip(ci[0],ci[1]): cut[a]=cuts[b]
por=collections.defaultdict(list)
for it,c,k in zip(items,cut,cal):
    if not c: continue
    p=it['p'];o=[round(p.y,5),round(p.x,5),it['t'],it['n'],it['ti'],it['s'],it['su'],it['a'],it['l'],k,it['i'],it['f']]
    por[c].append(o)
# Duplicados Overture que ya están en OSM (mismo tema a <60 m con nombre parecido o cualquier OSM del mismo tipo a <25 m)
def km(a,b):
    import math;R=6371000;dl=math.radians(b[1]-a[1]);dn=math.radians(b[0]-a[0]);h=math.sin(dn/2)**2+math.cos(math.radians(a[0]))*math.cos(math.radians(b[0]))*math.sin(dl/2)**2;return 2*R*math.asin(math.sqrt(h))
tot=0;ind={}
os.makedirs('/tmp/ov/out',exist_ok=True)
for c,L in por.items():
    osm=[x for x in L if x[11]=='osm'];ov=[x for x in L if x[11]=='ov']
    keep=[x for x in ov if not any(o[2]==x[2] and km(o,x)<(80 if o[3] and o[3].lower()==x[3].lower() else 25) for o in osm)]
    L=osm+keep;tot+=len(L)
    json.dump({'v':'2026-11-18','fuente':'OpenStreetMap (vía Overture Maps)','campos':['lat','lon','tema','nombre','tipo','deporte','superficie','acceso','iluminado','calle','osm','fuente'],'d':L},open(f'/tmp/ov/out/{c}.json','w'),ensure_ascii=False,separators=(',',':'))
    ind[c]=len(L)
print('comunas',len(por),'items',tot)
json.dump(ind,open('/tmp/ov/out/indice.json','w'),separators=(',',':'))
# Agrupa por región (prefijo del CUT) para no superar el límite de archivos del artifact
R=collections.defaultdict(dict)
for c,L in por.items(): R[c[:-3]][c]=L
for r,d in R.items():
    json.dump({'v':'2026-11-18','fuente':'OpenStreetMap (vía Overture Maps)','campos':['lat','lon','tema','nombre','tipo','deporte','superficie','acceso','iluminado','calle','osm','fuente'],'d':d},open(f'/tmp/ov/out/r{r}.json','w'),ensure_ascii=False,separators=(',',':'))
