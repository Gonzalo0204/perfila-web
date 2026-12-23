import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc, os, sys, time, json
from concurrent.futures import ThreadPoolExecutor
px=os.environ.get('HTTPS_PROXY')
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=px)
typ=sys.argv[1]; cols=sys.argv[2].split(','); out=sys.argv[3]
base=f'overturemaps-us-west-2/release/2026-12-16.0/{typ}/'
L=[f.path for f in s3.get_file_info(fs.FileSelector(base)) if f.path.endswith('.parquet')]
X0,X1,Y0,Y1=-76,-66,-56,-17
def rgs(p):
    m=pq.ParquetFile(s3.open_input_file(p)).metadata
    names=[m.schema.column(i).path for i in range(m.num_columns)]
    ix={n:names.index('bbox.'+n) for n in ['xmin','xmax','ymin','ymax']}
    sel=[]
    for g in range(m.num_row_groups):
        rg=m.row_group(g);st={k:rg.column(i).statistics for k,i in ix.items()}
        if st['xmin'].min<X1 and st['xmax'].max>X0 and st['ymin'].min<Y1 and st['ymax'].max>Y0: sel.append(g)
    return p,sel,m.num_row_groups
t=time.time()
with ThreadPoolExecutor(16) as ex: R=list(ex.map(rgs,L))
tot=sum(len(s) for _,s,_ in R);print('rowgroups',tot,'of',sum(n for *_,n in R),time.time()-t,flush=True)
def leer(a):
    p,g=a;f=pq.ParquetFile(s3.open_input_file(p));tb=f.read_row_group(g,columns=cols+['bbox'])
    b=tb['bbox'];xm=pc.struct_field(b,'xmin');ym=pc.struct_field(b,'ymin')
    m=pc.and_(pc.and_(pc.greater(xm,X0),pc.less(xm,X1)),pc.and_(pc.greater(ym,Y0),pc.less(ym,Y1)))
    tb=tb.filter(m);return tb.filter(pc.is_in(tb['class'],pa.array(['motorway','trunk','primary','secondary','tertiary']))).drop(['bbox'])
jobs=[(p,g) for p,s,_ in R for g in s]
with ThreadPoolExecutor(16) as ex: T=list(ex.map(leer,jobs))
T=pa.concat_tables(T);pq.write_table(T,out);print(out,T.num_rows,time.time()-t)
