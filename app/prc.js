// PerfilaPRC: Planes Reguladores Comunales (MINVU, Portal IPT y GeoIDE, descargados 13-dic-2026)
// Datos en prc/: prc_comunas.json (ficha por CUT), c/<CUT>.json {z: zonas, r: riesgo, l: límite urbano},
// v/<CUT>.json calles principales de referencia (OpenStreetMap; formato en tools/calles/README.md)
(function(root){
const cache={};let fichas=null;
const fetchJ=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);
function fichasReady(){return fichas||(fichas=fetchJ('prc/prc_comunas.json'))}
function load(cut){cut=String(+cut);if(cache[cut])return cache[cut];
 cache[cut]=fichasReady().then(async F=>{const f=F&&F[cut]||null,hay=!(f&&!f.zonif&&!f.riesgo&&!f.lu);const [d,v]=hay?await Promise.all([fetchJ('prc/c/'+cut+'.json'),fetchJ('prc/v/'+cut+'.json')]):[];
  return {cut,ficha:f,zonas:d&&d.z||[],riesgo:d&&d.r||[],lu:d&&d.l||[],vias:vias(v)}});
 return cache[cut]}
// ---------- calles principales de referencia ----------
// c: 1 autopista o ruta, 2 avenida principal, 3 secundaria, 4 colectora
const abrevia=n=>String(n||'').replace(/^Avenida /,'Av. ').replace(/^Autopista /,'Aut. ').replace(/\bPresidente /,'Pdte. ').replace(/\bGeneral /,'Gral. ').replace(/\bDoctor /,'Dr. ');
function vias(j){return ((j&&j.d)||[]).map(([n,c,L])=>({n:abrevia(n),c,l:L.map(o=>{let x=o[0],y=o[1];const r=[[x/1e5,y/1e5]];for(let i=2;i<o.length;i+=2){x+=o[i];y+=o[i+1];r.push([x/1e5,y/1e5])}return r})}))}
// Clases que se dibujan y que llevan nombre según la escala (píxeles por kilómetro).
const claseLin=k=>k<12?1:k<45?2:k<85?3:4,claseTxt=k=>k<8?0:k<14?1:k<70?2:k<190?3:4;
/* Nombres sobre las calles: elige tramos casi rectos dentro del cuadro [x0,y0,x1,y1], sin que un nombre pise a otro ni se repita cerca.
   pr(lon,lat) da píxeles; ancho(texto,clase) y alto(clase) miden la letra; fijos: [[x,y,radio]] que hay que respetar. */
function etiquetas(V,o){const [x0,y0,x1,y1]=o.cuadro,puestas=(o.fijos||[]).slice(),usos={},out=[],cand=[];
 V.forEach(v=>{if(!v.n||v.c>o.clase)return;const w=o.ancho(v.n,v.c);v.l.forEach(l=>{const p=l.map(q=>o.pr(q[0],q[1]));
  let bx0=1e9,by0=1e9,bx1=-1e9,by1=-1e9;p.forEach(q=>{bx0=Math.min(bx0,q[0]);by0=Math.min(by0,q[1]);bx1=Math.max(bx1,q[0]);by1=Math.max(by1,q[1])});
  if(bx1<x0||bx0>x1||by1<y0||by0>y1)return;const ac=[0];for(let i=1;i<p.length;i++)ac.push(ac[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  const T=ac[ac.length-1];if(T<w*1.05)return;
  const en=s=>{let a=0,b=ac.length-1;while(b-a>1){const m=(a+b)>>1;if(ac[m]<=s)a=m;else b=m}const d=ac[b]-ac[a]||1,t=(s-ac[a])/d;return [p[a][0]+(p[b][0]-p[a][0])*t,p[a][1]+(p[b][1]-p[a][1])*t]};
  const paso=Math.max(24,w/4),buenos=[];for(let s=w/2;s<=T-w/2+.01;s+=paso){const A=en(s-w/2),B=en(s+w/2);if([A,B].some(q=>q[0]<x0+6||q[0]>x1-6||q[1]<y0+8||q[1]>y1-8))continue;
   const L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<w*.97)continue;let des=0;for(let k=1;k<8;k++){const q=en(s-w/2+w*k/8);des=Math.max(des,Math.abs((B[0]-A[0])*(A[1]-q[1])-(A[0]-q[0])*(B[1]-A[1]))/L)}
   if(des>3.5)continue;buenos.push({v,w,x:(A[0]+B[0])/2,y:(A[1]+B[1])/2,ux:(B[0]-A[0])/L,uy:(B[1]-A[1])/L})}
  // el centro del tramo visible primero; el resto queda de respaldo
  const m=(buenos.length-1)/2;buenos.forEach((c,i)=>{c.o=v.c*1e4-Math.min(T,3000)+Math.abs(i-m)*o.sep/3;cand.push(c)})})});
 cand.sort((a,b)=>a.o-b.o);
 for(const c of cand){if(out.length>=o.max)break;const h=o.alto(c.v.c),r=h*.72,U=usos[c.v.n]=usos[c.v.n]||[];if(U.some(q=>Math.hypot(q[0]-c.x,q[1]-c.y)<o.sep))continue;
  const n=Math.max(2,Math.ceil(c.w/h)),C=[];for(let k=0;k<=n;k++){const t=(k/n-.5)*c.w;C.push([c.x+c.ux*t,c.y+c.uy*t,r])}
  if(C.some(a=>puestas.some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<a[2]+b[2])))continue;puestas.push(...C);U.push([c.x,c.y]);
  let g=Math.atan2(c.uy,c.ux)*180/Math.PI;if(g>90)g-=180;if(g<=-90)g+=180;out.push({t:c.v.n,c:c.v.c,x:c.x,y:c.y,g})}
 return out}
// geometría: lista de polígonos, cada uno [anillo exterior, huecos...]
function polys(geom){if(!geom)return [];if(geom.type==='Polygon')return [geom.coordinates];if(geom.type==='MultiPolygon')return geom.coordinates;return []}
function inRing(x,y,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const xi=r[i][0],yi=r[i][1],xj=r[j][0],yj=r[j][1];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c}
function inGeom(x,y,g){return polys(g).some(p=>p.length&&inRing(x,y,p[0])&&!p.slice(1).some(h=>inRing(x,y,h)))}
function bbox(feats){let b=[Infinity,Infinity,-Infinity,-Infinity];feats.forEach(f=>polys(f.geometry).forEach(p=>(p[0]||[]).forEach(([x,y])=>{if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y})));return b}
function distM(lat1,lon1,lat2,lon2){const k=Math.PI/180,dx=(lon2-lon1)*k*Math.cos(lat1*k)*6371000,dy=(lat2-lat1)*k*6371000;return Math.hypot(dx,dy)}
// zona más cercana si el punto cae en un hueco (vialidad)
function nearest(feats,lon,lat){let best=null,bd=Infinity;feats.forEach(f=>polys(f.geometry).forEach(p=>(p[0]||[]).forEach(([x,y])=>{const d=distM(lat,lon,y,x);if(d<bd){bd=d;best=f}})));return best?{f:best,d:bd}:null}
function consultar(D,lat,lon){if(!D||lat==null||lon==null)return null;
 const z=D.zonas.find(f=>inGeom(lon,lat,f.geometry));let zona=z?z.properties:null,dist=0;
 if(!zona&&D.zonas.length){const n=nearest(D.zonas,lon,lat);if(n&&n.d<120){zona=n.f.properties;dist=Math.round(n.d)}}
 const riesgo=D.riesgo.filter(f=>inGeom(lon,lat,f.geometry)).map(f=>f.properties);
 const lu=D.lu.length?D.lu.some(f=>inGeom(lon,lat,f.geometry)):null;
 return {zona,dist,riesgo,lu}}
const P_=p=>p||{};
function propZona(z){z=P_(z);return {cod:z.ZONA||z.zona||z.z||'',nom:String(z.NOMBRE||z.nombre||z.n||'').trim().replace(/\.$/,''),uperm:z.UPERM||z.uperm||z.up||'',uproh:z.UPROH||z.uproh||z.ur||''}}
function propRiesgo(r){r=P_(r);return {cod:r.ZONA||r.cod||r.codigo||r.c||'',nom:r.NOMBRE||r.nombre||r.n||'',tipo:r.tipo||r.TIPO||r.t||r.capa||''}}
// Color de cada zona dentro de su comuna: áreas verdes en verdes, riesgo y restricción en rojos, y el resto con tonos distintos entre sí
// (las zonas más grandes eligen primero, para que dos zonas importantes no compartan color).
const VERDES=['#B5DDA4','#9FD0A0','#C9E5AE','#A9D8BC'],ROJOS=['#F2B3B0','#EBA3A8','#F6C4BC'];
const TONOS=['#F9D9A6','#A9CCE3','#D7BDE2','#F5E79E','#AEDAD6','#F8C9A0','#C5D0F2','#E6C9A8','#F3CFE0','#CDE3EE','#DDD3C0','#CFC4E8','#FBE8C2','#9FC3CF','#E3B8CF','#D3D9A0'];
const llano=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
function clase(z){const k=llano(z.cod).replace(/\s+/g,''),n=llano(z.cod+' '+z.nom),viv=/VIVIENDA|HABITACION|RESIDENCI|MIXT/.test(n+' '+llano(z.uperm).slice(0,60));
 if(/AREAS? ?VERDES?|PARQUE|\bPLAZAS?\b/.test(n)||(!viv&&/^(AV|Z-?AV|ZV|PQ|EV|ZEV|ZPQ)([^A-Z]|E?$)/.test(k)))return 'v';
 if(/RIESGO|RESTRICCION|NO EDIFICABLE|INUNDA|REMOCION|QUEBRADA|PROTECCION/.test(n)||(!viv&&z.uperm&&/^Z?A?R-?\d/.test(k)))return 'r';return ''}
function areaG(g){let A=0;polys(g).forEach(p=>p.forEach((r,i)=>{let a=0;for(let j=0,k=r.length-1;j<r.length;k=j++)a+=r[k][0]*r[j][1]-r[j][0]*r[k][1];A+=(i?-1:1)*Math.abs(a)/2}));return Math.max(0,A)}
// Si hay más zonas que tonos, cada vuelta repite la paleta un poco más oscura.
const tono=(h,v)=>v?'#'+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*Math.pow(.86,v)).toString(16).padStart(2,'0')).join('').toUpperCase():h;
function colores(D){if(D._col)return D._col;const S={};D.zonas.forEach(f=>{const z=propZona(f.properties),c=String(z.cod);const q=S[c]=S[c]||{a:0,k:clase(z)};q.a+=areaG(f.geometry);if(!q.k)q.k=clase(z)});
 const n={v:0,r:0,'':0},P={v:VERDES,r:ROJOS,'':TONOS},M={};Object.keys(S).sort((a,b)=>S[b].a-S[a].a).forEach(c=>{const k=S[c].k;const i=n[k]++,L=P[k];M[c]=tono(L[i%L.length],Math.floor(i/L.length))});return D._col=M}
const colorZona=(D,cod)=>colores(D)[String(cod||'')]||TONOS[0];
const E_=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const nomZona=z=>{const c=String(z.cod||''),n=z.nom&&llano(z.nom).startsWith(llano(c))?z.nom.slice(c.length).replace(/^[\s:.\-–]+/,''):z.nom;return n&&llano(n)!==llano('Zona '+c)?n:''};
// Mapa SVG interactivo (navegación de mapa.js): clic fija el punto; pasar el mouse dice la zona; la leyenda muestra las zonas a la vista.
const UM=11.132;// metros por unidad del mapa (1e-4 grados de latitud)
function mapa(el,D,pt,onPick){if(!el)return;const feats=D.zonas.length?D.zonas:D.lu;if(!feats.length){el.innerHTML='<p class="st">Esta comuna no tiene zonificación digital en el Portal IPT de MINVU. Indica la zona del PRC en el campo de abajo.</p>';return}
 const B=bbox(D.lu.length?D.lu:feats),kx=Math.cos((B[1]+B[3])/2*Math.PI/180),X=x=>(x-B[0])*kx*1e4,Y=y=>(B[3]-y)*1e4,W=X(B[2]),H=Y(B[1]);
 const pth=g=>polys(g).map(p=>p.map(r=>'M'+r.map(([x,y])=>X(x).toFixed(1)+' '+Y(y).toFixed(1)).join('L')+'Z').join('')).join('');
 const Z=D.zonas.map(f=>{const z=propZona(f.properties),b=bbox([f]);return {cod:String(z.cod),nom:nomZona(z),f,a:areaG(f.geometry),b:[X(b[0]),Y(b[3]),X(b[2]),Y(b[1])]}});
 const lin=c=>D.vias.filter(v=>v.c===c).map(v=>v.l.map(l=>'M'+l.map(([x,y])=>X(x).toFixed(1)+' '+Y(y).toFixed(1)).join('L')).join('')).join('');
 const L=[4,3,2,1].map(c=>[c,lin(c)]).filter(q=>q[1]);
 // Velo sobre lo que queda fuera del límite urbano; se omite si el límite viene con polígonos traslapados o deja zonas fuera.
 const dentro=f=>{const p=(polys(f.geometry)[0]||[[]])[0][0];return !p||D.lu.reduce((n,l)=>n+polys(l.geometry).filter(q=>q.length&&inRing(p[0],p[1],q[0])).length,0)===1},muestra=D.zonas.filter((f,i)=>i%Math.ceil(D.zonas.length/150)===0);
 const velo=D.lu.length&&muestra.length&&muestra.filter(dentro).length>muestra.length*.9;
 const pin=p=>p?`<g transform="translate(${X(p[1]).toFixed(2)} ${Y(p[0]).toFixed(2)})"><g class="pin"><ellipse cx="0" cy="0" rx="5" ry="2.2"/><path d="M0 0C-3-6.5-10-11-10-18.5A10 10 0 0 1 10-18.5C10-11 3-6.5 0 0Z"/><circle cx="0" cy="-18.5" r="3.6"/></g></g>`:'';
 el.innerHTML=`<div class="mapw prcm"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Mapa de zonificación del Plan Regulador Comunal con las calles principales. Haz clic para marcar el terreno; arrastra para moverlo y usa la rueda, o las teclas + y −, para acercar.">
  <g class="lu">${D.lu.map(f=>`<path d="${pth(f.geometry)}"/>`).join('')}</g>
  <g class="zn">${Z.map((z,i)=>`<path data-z="${i}" d="${pth(z.f.geometry)}" fill="${colorZona(D,z.cod)}"/>`).join('')}</g>
  <g class="rg">${D.riesgo.map(f=>`<path d="${pth(f.geometry)}"/>`).join('')}</g>
  <g class="lu bd">${D.lu.map(f=>`<path d="${pth(f.geometry)}"/>`).join('')}</g>
  <g class="vb">${L.map(([c,d])=>`<path class="v${c}" d="${d}"/>`).join('')}</g><g class="vl">${L.map(([c,d])=>`<path class="v${c}" d="${d}"/>`).join('')}</g>
  ${velo?`<path class="fu" d="M${-9*W} ${-9*H}H${10*W}V${10*H}H${-9*W}Z${D.lu.map(f=>polys(f.geometry).map(p=>pth({type:'Polygon',coordinates:[p[0]||[]]})).join('')).join('')}"/>`:''}
  <g class="vt" aria-hidden="true"></g><g class="pt">${pin(pt)}</g></svg>
  <div class="prcz" hidden></div><div class="prce" aria-hidden="true"><i></i><span></span></div><button type="button" class="btn sec sm mzoom" hidden></button>${root.PerfilaMapa.BOT}</div>
  <div class="prcl"></div>
  <p class="st prcf">Haz clic en el mapa para marcar el terreno. Zonas: MINVU. ${D.vias.length?'Calles solo como referencia: © colaboradores de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>.':''}</p>`;
 const mw=el.firstElementChild,svg=mw.querySelector('svg'),Q=c=>mw.querySelector(c),caja=()=>{const r=svg.getBoundingClientRect();return [r.width||800,r.height||480]};
 const [cw,ch]=caja(),k=ch/cw,fw=Math.max(W,H/k)*1.04,full=[W/2-fw/2,H/2-fw*k/2,fw,fw*k];
 const cerca=p=>{const w=Math.min(fw,2200/UM);return [X(p[1])-w/2,Y(p[0])-w*k/2,w,w*k]};
 let sel=null,todas=false,M=null;const g=document.createElement('canvas').getContext('2d'),fam=getComputedStyle(svg).fontFamily||'sans-serif',alto=c=>c<3?12:11,peso=c=>c<3?600:500;
 const ancho=(t,c)=>{g.font=`${peso(c)} ${alto(c)}px ${fam}`;return g.measureText(t).width+6};
 const lejos=v=>v[2]>fw*.9;
 function escala(v){const m=v[2]*UM/caja()[0],t=[50,100,200,500,1000,2000,5000,10000,20000,50000,100000].filter(d=>d/m<=110).pop()||50,e=Q('.prce');e.firstChild.style.width=(t/m).toFixed(1)+'px';e.lastChild.textContent=t<1000?t+' m':t/1000+' km';
  const c=claseLin(1000/m);svg.dataset.vc=c;const b=Q('.mzoom');b.hidden=lejos(v)&&!pt;b.textContent=lejos(v)&&pt?'Acercar al terreno':'Ver toda la comuna'}
 function nombres(v){const [cw,ch]=caja(),s=cw/v[2],kpx=1000/(UM/s),fij=[[cw-29,73,24],[cw-29,107,24],[cw-29,140,24],[30,ch-28,26],[70,ch-28,26],[110,ch-28,26]];if(!Q('.mzoom').hidden)[30,70,110,145].forEach(d=>fij.push([cw-d,30,24]));if(pt)fij.push([(X(pt[1])-v[0])*s,(Y(pt[0])-v[1])*s-14,17]);
  const E=etiquetas(D.vias,{pr:(x,y)=>[(X(x)-v[0])*s,(Y(y)-v[1])*s],cuadro:[0,0,cw,ch],clase:claseTxt(kpx),ancho,alto,sep:Math.max(300,cw*.42),max:Math.round(cw*ch/11000),fijos:fij});
  Q('.vt').innerHTML=E.map(e=>`<text class="t${e.c}" transform="translate(${(v[0]+e.x/s).toFixed(2)} ${(v[1]+e.y/s).toFixed(2)}) rotate(${e.g.toFixed(1)})" dy=".35em">${E_(e.t)}</text>`).join('')}
 function leyenda(v){const S={};Z.forEach(z=>{if(z.b[0]>v[0]+v[2]||z.b[2]<v[0]||z.b[1]>v[1]+v[3]||z.b[3]<v[1])return;const q=S[z.cod]=S[z.cod]||{a:0,nom:''};q.a+=z.a;q.nom=q.nom||z.nom});
  if(sel!=null&&!S[sel])S[sel]={a:0,nom:(Z.find(z=>z.cod===sel)||{}).nom||''};
  const C=Object.keys(S).sort((a,b)=>S[b].a-S[a].a),N=10,ver=todas?C:C.filter((c,i)=>i<N||c===sel),q=el.querySelector('.prcl');
  q.innerHTML=C.length?`<b>Zonas a la vista</b>${ver.map(c=>`<button type="button" data-zc="${E_(c)}" aria-pressed="${c===sel}" title="${E_(S[c].nom?c+' · '+S[c].nom:c)}"><i style="background:${colorZona(D,c)}"></i><span>${E_(c||'Sin código')}${S[c].nom?` <small>${E_(S[c].nom)}</small>`:''}</span></button>`).join('')}${C.length>N?`<button type="button" class="mas" data-zmas="1">${todas?'Ver menos':`Ver ${C.length-ver.length} más`}</button>`:''}`:''}
 const quieto=v=>{if(!svg.isConnected)return;nombres(v);leyenda(v)};
 const resalta=()=>{svg.classList.toggle('foco',sel!=null);svg.querySelectorAll('[data-z]').forEach(p=>p.classList.toggle('on',sel!=null&&Z[p.dataset.z].cod===sel))};
 M=mw._mapa=root.PerfilaMapa.libre(svg,{vista:pt?cerca(pt):full,limites:full,min:Math.min(fw,300/UM),max:fw*1.15,cambio:escala,quieto});escala(M.vista());quieto(M.vista());
 // Si el mapa cambia de tamaño (ventana, panel lateral), los nombres se vuelven a ubicar.
 if(root.ResizeObserver){let t=0,a=cw;new ResizeObserver(()=>{const n=caja()[0];if(Math.abs(n-a)<2)return;a=n;clearTimeout(t);t=setTimeout(()=>{if(svg.isConnected){escala(M.vista());quieto(M.vista())}},150)}).observe(svg)}
 if(document.fonts&&document.fonts.status!=='loaded')document.fonts.ready.then(()=>svg.isConnected&&nombres(M.vista()));
 const chip=Q('.prcz');svg.addEventListener('pointermove',e=>{const p=e.pointerType==='mouse'&&e.target.closest('[data-z]'),z=p&&Z[p.dataset.z];chip.hidden=!z;if(z&&chip._z!==z){chip._z=z;chip.innerHTML=`<i style="background:${colorZona(D,z.cod)}"></i><span><b>${E_(z.cod)}</b>${z.nom?' '+E_(z.nom):''}</span>`}});
 svg.addEventListener('pointerleave',()=>{chip.hidden=true});
 svg.addEventListener('click',e=>{const m=svg.getScreenCTM(),wx=(e.clientX-m.e)/m.a,wy=(e.clientY-m.f)/m.d;pt=[+(B[3]-wy/1e4).toFixed(6),+(B[0]+wx/(kx*1e4)).toFixed(6)];Q('.pt').innerHTML=pin(pt);nombres(M.vista());escala(M.vista());onPick&&onPick(pt)});
 Q('.mzoom').onclick=()=>M.ir(lejos(M.vista())&&pt?cerca(pt):full);
 el.querySelector('.prcl').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.zmas)todas=!todas;else{sel=sel===b.dataset.zc?null:b.dataset.zc;resalta()}const f=b.dataset.zmas?'.mas':`[data-zc="${CSS.escape(b.dataset.zc)}"]`;leyenda(M.vista());const n=el.querySelector('.prcl '+f);if(n)n.focus({preventScroll:true})}}
function resumenHTML(D,q,esc){esc=esc||(s=>String(s));const f=D&&D.ficha;let h='';
 if(f&&f.prc)h+=`<p><b>${esc(f.prc.nombre)}</b>, vigente desde ${fechaTxt(f.prc.fecha_vigencia)}${f.mods?`, con ${f.mods} modificaciones vigentes`:''}.${f.intercomunal?` Aplica además el ${esc(f.intercomunal)}.`:''}</p>`;
 else if(f)h+=`<p>La comuna no tiene un Plan Regulador Comunal vigente en el Portal IPT de MINVU.${f.intercomunal?` Aplica el ${esc(f.intercomunal)}.`:''}</p>`;
 if(q&&q.zona){const z=propZona(q.zona);h+=`<p><b>Zona ${esc(z.cod)}</b>${z.nom&&z.nom!==z.cod?` (${esc(z.nom)})`:''}${q.dist?` · zona más cercana, a ${q.dist} m`:''}</p>${z.uperm?`<p class="st"><b>Usos permitidos:</b> ${esc(z.uperm)}</p>`:''}`}
 else if(q)h+=`<p class="st">El punto no cae en una zona del PRC digital${q.lu===false?' y está fuera del límite urbano':''}.</p>`;
 if(q&&q.riesgo&&q.riesgo.length)h+=`<p style="color:var(--bad)"><b>Área de riesgo:</b> ${q.riesgo.map(r=>{const x=propRiesgo(r);return esc(x.nom||x.cod)}).join('; ')}</p>`;
 return h}
// Uso de suelo que necesita el proyecto según su tipología o sector: [cómo se busca en los usos de la zona, cómo se nombra].
function usoDe(P){if(!P)return null;const tp=P.v&&P.v.tip?String(P.v.tip):'';if(/plaza|luminar|veredas|paradero/.test(tp))return [/áreas? verdes|espacio público|esparcimiento/i,'área verde y espacio público'];if(/cancha|deport/.test(tp))return [/deport/i,'equipamiento deportivo'];if(/sede|social/.test(tp))return [/social/i,'equipamiento social'];
    const sec=(P.g&&typeof PerfilaG2!=='undefined'&&PerfilaG2.tipo(P.g.tip)||{}).sector||(P.g?'':'Salud');const m={'Salud':[/salud/i,'equipamiento de salud'],'Educación':[/educaci/i,'equipamiento de educación'],'Deporte':[/deport/i,'equipamiento deportivo'],'Cultura y patrimonio':[/cultura/i,'equipamiento de cultura'],'Seguridad pública':[/seguridad/i,'equipamiento de seguridad'],'Justicia':[/seguridad|servicios/i,'equipamiento de servicios'],'Vivienda y Desarrollo urbano':[/áreas? verdes|esparcimiento|espacio público/i,'área verde y espacio público']};return m[sec]||null}
/** Compatibilidad del proyecto con la zona marcada en el mapa: 'si', 'no' (figura como prohibido) o 'sin' (la zona no lo nombra). null si no hay zona o usos. */
function compat(P){const z=((P||{}).claves||{}).prcZ,u=usoDe(P);if(!z||!z.cod||!z.permitidos||!u)return null;return {cod:z.cod,uso:u[1],estado:u[0].test(z.permitidos)?'si':u[0].test(z.prohibidos||'')?'no':'sin'}}
function aviso(P){const c=compat(P);if(!c||c.estado==='si')return '';return `La zona ${c.cod} del Plan Regulador ${c.estado==='no'?`prohíbe el ${c.uso}`:`no nombra el ${c.uso} entre sus usos permitidos`}. Pide el Certificado de Informaciones Previas a la Dirección de Obras antes de seguir: si el uso no se admite, hay que cambiar de terreno o modificar el plan.`}
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function fechaTxt(s){if(!s)return 'fecha no informada';const m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`el ${+m[3]} de ${MES[+m[2]-1]} de ${m[1]}`:s}
root.PerfilaPRC={load,fichasReady,consultar,mapa,resumenHTML,propZona,propRiesgo,colorZona,nomZona,usoDe,compat,aviso,polys,bbox,fechaTxt,vias,etiquetas,inGeom};
})(typeof window!=='undefined'?window:globalThis);
