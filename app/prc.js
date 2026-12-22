// PerfilaPRC: Planes Reguladores Comunales (MINVU, Portal IPT y GeoIDE, descargados 13-dic-2026)
// Datos en prc/: prc_comunas.json (ficha por CUT), c/<CUT>.json {z: zonas, r: riesgo, l: límite urbano}
(function(){
const cache={};let fichas=null;
const fetchJ=u=>fetch(u).then(r=>r.ok?r.json():null).catch(()=>null);
function fichasReady(){return fichas||(fichas=fetchJ('prc/prc_comunas.json'))}
function load(cut){cut=String(+cut);if(cache[cut])return cache[cut];
 cache[cut]=fichasReady().then(async F=>{const f=F&&F[cut]||null;const d=f&&!f.zonif&&!f.riesgo&&!f.lu?null:await fetchJ('prc/c/'+cut+'.json');
  return {cut,ficha:f,zonas:d&&d.z||[],riesgo:d&&d.r||[],lu:d&&d.l||[]}});
 return cache[cut]}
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
// color estable por código de zona
function colorZona(cod){cod=String(cod||'');const k=cod.toUpperCase().replace(/\s+/g,'');
 if(/^(AV|ZAV|ZV|PQ|EV|ZEV|ZPQ|AP)/.test(k))return '#B7DFA5';if(/^(R|ZR|AR|ZNE|ZPR)/.test(k))return '#F4B6B6';
 const PAL=['#F9D9A6','#A9CCE3','#F5E79E','#D7BDE2','#F8C9A0','#AED6D1','#E6C9A8','#C5D5F0','#F3D1DC','#FFE0B2','#B8D8E8','#E8D5B7','#CFC4E8'];
 let h=0;for(const ch of k)h=(h*131+ch.charCodeAt(0))%9973;return PAL[h%PAL.length]}
// mapa SVG interactivo: clic fija el punto; rueda acerca; arrastre desplaza
function mapa(el,D,pt,onPick){if(!el)return;const feats=D.zonas.length?D.zonas:D.lu;if(!feats.length){el.innerHTML='<p class="st">Esta comuna no tiene zonificación digital en el Portal IPT de MINVU. Indica la zona del PRC en el campo de abajo.</p>';return}
 const B=bbox(D.lu.length?D.lu:feats);const lat0=(B[1]+B[3])/2,kx=Math.cos(lat0*Math.PI/180);
 const X=x=>(x-B[0])*kx*1e4,Y=y=>(B[3]-y)*1e4,W=X(B[2]),H=Y(B[1]);
 const pth=g=>polys(g).map(p=>p.map(r=>'M'+r.map(([x,y])=>X(x).toFixed(1)+' '+Y(y).toFixed(1)).join('L')+'Z').join('')).join('');
 let vb=[0,0,W,H];if(pt){const cx=X(pt[1]),cy=Y(pt[0]),s=Math.min(W,H)*0.25;vb=[cx-s,cy-s*0.62,2*s,1.24*s]}
 const sw=Math.max(W,H)/900;
 el.innerHTML=`<svg viewBox="${vb.join(' ')}" style="width:100%;height:420px;background:var(--map-bg);border-radius:12px;cursor:crosshair;touch-action:none" role="img" aria-label="Mapa de zonificación del Plan Regulador Comunal">
  <g>${D.lu.map(f=>`<path d="${pth(f.geometry)}" fill="var(--bg-surface)" stroke="var(--border-strong)" stroke-width="${sw*2}" stroke-dasharray="${sw*6} ${sw*4}"/>`).join('')}</g>
  <g style="opacity:var(--prc-op)">${D.zonas.map((f,i)=>{const z=propZona(f.properties);return `<path d="${pth(f.geometry)}" fill="${colorZona(z.cod)}" stroke="var(--bg-surface)" stroke-width="${sw*0.6}"><title>${(z.nom||z.cod).replace(/</g,'')}</title></path>`}).join('')}</g>
  <g>${D.riesgo.map(f=>`<path d="${pth(f.geometry)}" fill="var(--badbg)" stroke="var(--danger)" stroke-width="${sw*0.8}"/>`).join('')}</g>
  <g id="prc-pt">${pt?`<circle cx="${X(pt[1])}" cy="${Y(pt[0])}" r="${sw*7}" fill="var(--danger)" stroke="var(--bg-surface)" stroke-width="${sw*2.5}"/>`:''}</g></svg>
  <div class="row" style="justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:8px"><span class="st" style="flex:1 1 260px">Haz clic en el mapa para marcar el terreno. Rueda del mouse para acercar y arrastra para moverte.</span><button type="button" class="btn sec sm" id="prc-full" style="flex:none;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;min-height:36px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>Ver comuna completa</button></div>`;
 const svg=el.querySelector('svg');let drag=null,moved=false;
 const setVB=()=>svg.setAttribute('viewBox',vb.join(' '));
 const toW=e=>{const r=svg.getBoundingClientRect(),sx=vb[2]/r.width,sy=vb[3]/r.height,s=Math.max(sx,sy),ox=(r.width*s-vb[2])/2,oy=(r.height*s-vb[3])/2;return [vb[0]+(e.clientX-r.left)*s-ox,vb[1]+(e.clientY-r.top)*s-oy,s]};
 svg.addEventListener('wheel',e=>{e.preventDefault();const [wx,wy]=toW(e),f=e.deltaY>0?1.25:0.8;vb=[wx-(wx-vb[0])*f,wy-(wy-vb[1])*f,vb[2]*f,vb[3]*f];setVB()},{passive:false});
 svg.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,vb[0],vb[1]];moved=false});
 svg.addEventListener('pointermove',e=>{if(!drag)return;const r=svg.getBoundingClientRect(),s=Math.max(vb[2]/r.width,vb[3]/r.height),dx=e.clientX-drag[0],dy=e.clientY-drag[1];if(Math.abs(dx)+Math.abs(dy)>4)moved=true;if(moved){vb[0]=drag[2]-dx*s;vb[1]=drag[3]-dy*s;setVB()}});
 svg.addEventListener('pointerup',e=>{const was=moved;drag=null;if(was)return;const [wx,wy]=toW(e);const lon=B[0]+wx/(kx*1e4),lat=B[3]-wy/1e4;
  svg.querySelector('#prc-pt').innerHTML=`<circle cx="${wx}" cy="${wy}" r="${sw*7}" fill="var(--danger)" stroke="var(--bg-surface)" stroke-width="${sw*2.5}"/>`;onPick&&onPick([+lat.toFixed(6),+lon.toFixed(6)])});
 el.querySelector('#prc-full').onclick=()=>{vb=[0,0,W,H];setVB()};}
function resumenHTML(D,q,esc){esc=esc||(s=>String(s));const f=D&&D.ficha;let h='';
 if(f&&f.prc)h+=`<p><b>${esc(f.prc.nombre)}</b>, vigente desde ${fechaTxt(f.prc.fecha_vigencia)}${f.mods?`, con ${f.mods} modificaciones vigentes`:''}.${f.intercomunal?` Aplica además el ${esc(f.intercomunal)}.`:''}</p>`;
 else if(f)h+=`<p>La comuna no tiene un Plan Regulador Comunal vigente en el Portal IPT de MINVU.${f.intercomunal?` Aplica el ${esc(f.intercomunal)}.`:''}</p>`;
 if(q&&q.zona){const z=propZona(q.zona);h+=`<p><b>Zona ${esc(z.cod)}</b>${z.nom&&z.nom!==z.cod?` (${esc(z.nom)})`:''}${q.dist?` · zona más cercana, a ${q.dist} m`:''}</p>${z.uperm?`<p class="st"><b>Usos permitidos:</b> ${esc(z.uperm)}</p>`:''}`}
 else if(q)h+=`<p class="st">El punto no cae en una zona del PRC digital${q.lu===false?' y está fuera del límite urbano':''}.</p>`;
 if(q&&q.riesgo&&q.riesgo.length)h+=`<p style="color:var(--bad)"><b>Área de riesgo:</b> ${q.riesgo.map(r=>{const x=propRiesgo(r);return esc(x.nom||x.cod)}).join('; ')}</p>`;
 return h}
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function fechaTxt(s){if(!s)return 'fecha no informada';const m=String(s).match(/^(\d{4})-(\d{2})-(\d{2})/);return m?`el ${+m[3]} de ${MES[+m[2]-1]} de ${m[1]}`:s}
window.PerfilaPRC={load,fichasReady,consultar,mapa,resumenHTML,propZona,propRiesgo,colorZona,polys,bbox,fechaTxt};
})();
