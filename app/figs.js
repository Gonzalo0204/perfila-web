/* Perfila · generador de figuras del preinversional (mapas, pirámide, gráficos y diagrama de red).
   Dibuja en canvas a partir de la base comunal (datos_comunales.json) y los límites BCN (geo_comunas.json).
   Uso: const figs = await PerfilaFigs.generar(ctx, GEO, P) -> {clave:{png:Uint8Array,url,titulo,fuente,w,h}} */
(function(){
const FONT='Arial',INK='#1f1f1f',MUTED='#6b6b6b',LINE='#9a9a9a';
const COL={h:'#4472C4',m:'#ED7D31',com:'#1F4E79',reg:'#8FAADC',pais:'#BFBFBF',hosp:'#C00000',sar:'#E36C09',sapu:'#F4B183',sur:'#7030A0',aps:'#548235',edu:'#2E75B6'};
const PAL=['#F8CBAD','#C5E0B4','#BDD7EE','#FFE699','#D9D2E9','#F4B6C2','#B4E1DD','#E2EFDA','#FCE4D6','#DDEBF7','#FFF2CC','#EDE0F5'];
const fmt=n=>Math.round(n).toLocaleString('de-DE'),fmt1=n=>(Math.round(n*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
function mk(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.textBaseline='middle';return [c,g]}
const font=(g,s,b)=>g.font=(b?'bold ':'')+s+'px '+FONT;
function txt(g,t,x,y,o={}){font(g,o.s||22,o.b);g.fillStyle=o.c||INK;g.textAlign=o.a||'left';g.fillText(t,x,y)}
function wrapTxt(g,t,x,y,maxW,lh,o={}){font(g,o.s||20,o.b);const w=String(t).split(' ');let l='',n=0;for(const p of w){const tt=l?l+' '+p:p;if(g.measureText(tt).width>maxW&&l){txt(g,l,x,y+n*lh,o);n++;l=p}else l=tt}if(l){txt(g,l,x,y+n*lh,o);n++}return n}
function out(c){return new Promise(r=>c.toBlob(b=>b?b.arrayBuffer().then(x=>r({png:new Uint8Array(x),url:c.toDataURL('image/png'),w:c.width,h:c.height})):r(null),'image/png'))}

// ---------- geografía ----------
const INSULAR={'5201':1,'5104':1,'12202':1};
function bboxOf(polys){let b=[1e9,1e9,-1e9,-1e9];polys.forEach(p=>p.forEach(([x,y])=>{if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x>b[2])b[2]=x;if(y>b[3])b[3]=y}));return b}
function proj(b,X,Y,W,H,pad=0.04){const lat=(b[1]+b[3])/2,k=Math.cos(lat*Math.PI/180),dx=(b[2]-b[0])*k||1e-3,dy=(b[3]-b[1])||1e-3;
 const s=Math.min(W*(1-2*pad)/dx,H*(1-2*pad)/dy),ox=X+(W-dx*s)/2,oy=Y+(H-dy*s)/2;
 const f=([x,y])=>[ox+(x-b[0])*k*s,oy+(b[3]-y)*s];f.kmPx=s/111.32;return f}
function drawPolys(g,polys,f,fill,stroke,lw){g.lineJoin='round';g.lineCap='round';g.beginPath();polys.forEach(p=>{p.forEach((pt,i)=>{const [x,y]=f(pt);i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath()});if(fill){g.fillStyle=fill;g.fill('evenodd')}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}}
function centroid(polys){let best=null,ba=-1;polys.forEach(p=>{const b=bboxOf([p]),a=(b[2]-b[0])*(b[3]-b[1]);if(a>ba){ba=a;best=p}});
 let A=0,cx=0,cy=0;for(let i=0;i<best.length;i++){const [x1,y1]=best[i],[x2,y2]=best[(i+1)%best.length],cr=x1*y2-x2*y1;A+=cr;cx+=(x1+x2)*cr;cy+=(y1+y2)*cr}
 if(Math.abs(A)<1e-12){const b=bboxOf([best]);return [(b[0]+b[2])/2,(b[1]+b[3])/2]}return [cx/(3*A),cy/(3*A)]}
function north(g,x,y,s=36){g.fillStyle=INK;g.beginPath();g.moveTo(x,y-s);g.lineTo(x+s*0.4,y+s*0.4);g.lineTo(x,y+s*0.15);g.lineTo(x-s*0.4,y+s*0.4);g.closePath();g.fill();txt(g,'N',x,y-s-16,{a:'center',b:1,s:22})}
function scale(g,f,x,y,maxPx){const km=maxPx/f.kmPx,steps=[1,2,5,10,20,25,50,100,200,250,500,1000];let u=steps[0];for(const s of steps)if(s<=km)u=s;const px=u*f.kmPx;
 g.fillStyle=INK;g.fillRect(x,y,px/2,8);g.strokeStyle=INK;g.lineWidth=1.5;g.strokeRect(x,y,px,8);txt(g,'0',x,y+24,{a:'center',s:16});txt(g,fmt(u/2),x+px/2,y+24,{a:'center',s:16});txt(g,fmt(u)+' km',x+px,y+24,{a:'center',s:16})}
function legendBox(g,x,y,items){items.forEach((it,i)=>{const yy=y+i*52;if(it.shape==='pt')sym(g,it.sym,x+16,yy+12,it.col,1.1);else{g.fillStyle=it.col;g.fillRect(x,yy,32,22);g.strokeStyle=INK;g.lineWidth=1;g.strokeRect(x,yy,32,22)}wrapTxt(g,it.t,x+46,yy+11,250,22,{s:19})})}
function sym(g,s,x,y,col,k=1){g.fillStyle=col;g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();const r=9*k;
 if(s==='sq')g.rect(x-r,y-r,2*r,2*r);else if(s==='tri'){g.moveTo(x,y-r*1.2);g.lineTo(x+r*1.1,y+r*0.9);g.lineTo(x-r*1.1,y+r*0.9);g.closePath()}else if(s==='dia'){g.moveTo(x,y-r*1.2);g.lineTo(x+r,y);g.lineTo(x,y+r*1.2);g.lineTo(x-r,y);g.closePath()}else g.arc(x,y,s==='dot'?r*0.55:r*0.85,0,7);g.fill();g.stroke()}
const tipoSym=e=>e[3]==='UEH'||e[1]==='Hospital'?['sq',COL.hosp,'Hospital']:e[3]==='SAR'?['tri',COL.sar,'SAR']:e[3]==='SAPU'?['tri',COL.sapu,'SAPU']:e[3]==='SUR'?['dia',COL.sur,'SUR']:['circ',COL.aps,'Atención primaria (CESFAM, CECOSF, PSR y otros)'];

// Figura: localización regional y provincial (formato del SAR original: región, provincia en gris, comuna destacada, esquicio nacional)
function figLoc(ctx,GEO,GEOC){GEOC=GEOC||GEO;const W=1700,H=1150,[c,g]=mk(W,H);const DC=ctx._DC,cut=ctx.cut,reg=ctx.regCut.filter(k=>GEO[k]&&(!INSULAR[k]||k===cut));
 const prov=new Set(Object.entries(DC.com).filter(([k,v])=>v.pv===ctx.provincia&&v.r===ctx.c0.r).map(([k])=>k));
 const all=reg.flatMap(k=>GEO[k]);const f=proj(bboxOf(all),20,20,1180,H-120);
 g.strokeStyle=INK;g.lineWidth=2;g.strokeRect(10,10,1200,H-90);
 reg.forEach(k=>drawPolys(g,GEO[k],f,k===cut?'#6E6E6E':prov.has(k)?'#D0D0D0':'#fff','#4a4a4a',1));
 north(g,70,90);scale(g,f,40,H-60,300);
 // panel derecho
 g.strokeRect(1230,10,W-1240,H-90);txt(g,'LEYENDA',1230+(W-1240)/2,50,{a:'center',b:1,s:24});
 legendBox(g,1260,90,[{col:'#6E6E6E',t:'Comuna de '+ctx.c0.n},{col:'#D0D0D0',t:'Otras comunas Provincia de '+(ctx.provincia||'')},{col:'#fff',t:'Otras comunas de la Región '+String(ctx.c0.r||'').replace(/^Región\s+(de\s+)?/i,'')}]);
 g.beginPath();g.moveTo(1230,330);g.lineTo(W-10,330);g.stroke();txt(g,'Esquicio de localización nacional',1250,360,{s:19});
 const ch=Object.keys(GEOC).filter(k=>!INSULAR[k]);const fc=proj(bboxOf(ch.flatMap(k=>GEOC[k])),1300,380,W-1340,H-520,0.01);
 const rs=new Set(ctx.regCut);ch.forEach(k=>drawPolys(g,GEOC[k],fc,rs.has(k)?COL.hosp:'#D9D9D9',null));
 txt(g,'Fuente: BCN, límites comunales; elaboración propia.',1250,H-110,{s:15,c:MUTED});
 return out(c)}

// Figura: red del Servicio de Salud (comunas de la red, hospitales y urgencia)
function figSS(ctx,GEO){if(!ctx.ssCut.length)return null;const W=1700,H=1250,[c,g]=mk(W,H);const DC=ctx._DC;
 const ss=ctx.ssCut.filter(k=>GEO[k]&&!INSULAR[k]);if(!ss.length)return null;const reg=ctx.regCut.filter(k=>GEO[k]&&!INSULAR[k]);
 const b=bboxOf(ss.flatMap(k=>GEO[k]));const padX=(b[2]-b[0])*0.08,padY=(b[3]-b[1])*0.08;const f=proj([b[0]-padX,b[1]-padY,b[2]+padX,b[3]+padY],20,80,1200,H-120,0);
 txt(g,'Red asistencial del Servicio de Salud '+ctx.ss,W/2,40,{a:'center',b:1,s:28});
 g.save();g.beginPath();g.rect(20,80,1200,H-120);g.clip();
 reg.forEach(k=>{if(!ss.includes(k))drawPolys(g,GEO[k],f,'#F2F2F2','#BFBFBF',1)});
 ss.forEach((k,i)=>drawPolys(g,GEO[k],f,k===ctx.cut?'#9DC3E6':PAL[i%PAL.length],'#404040',k===ctx.cut?3:1.5));
 const pts=[];ss.forEach(k=>(DC.com[k].est||[]).forEach(e=>{if(e[5]!=null&&(e[3]||e[1]==='Hospital'||e[1]==='CESFAM'))pts.push(e)}));
 pts.sort((a,b)=>(a[3]?1:0)-(b[3]?1:0));pts.forEach(e=>{const [x,y]=f([e[6],e[5]]);const t=tipoSym(e);sym(g,t[0],x,y,t[1],e[3]?1.2:0.8)});
 ss.forEach(k=>{const [x,y]=f(centroid(GEO[k]));font(g,20,1);const t=DC.com[k].n,w=g.measureText(t).width;g.fillStyle='rgba(255,255,255,.75)';g.fillRect(x-w/2-4,y-13,w+8,26);txt(g,t,x,y,{a:'center',b:1,s:20})});
 g.restore();g.strokeStyle=INK;g.lineWidth=2;g.strokeRect(20,80,1200,H-120);north(g,70,150);scale(g,f,40,H-80,260);
 txt(g,'Simbología',1250,110,{b:1,s:24});
 const cnt=t=>pts.filter(e=>tipoSym(e)[2]===t).length;
 legendBox(g,1250,150,[{shape:'pt',sym:'sq',col:COL.hosp,t:'Hospital ('+cnt('Hospital')+')'},{shape:'pt',sym:'tri',col:COL.sar,t:'SAR ('+cnt('SAR')+')'},{shape:'pt',sym:'tri',col:COL.sapu,t:'SAPU ('+cnt('SAPU')+')'},{shape:'pt',sym:'dia',col:COL.sur,t:'SUR ('+cnt('SUR')+')'},{shape:'pt',sym:'circ',col:COL.aps,t:'CESFAM ('+pts.filter(e=>e[1]==='CESFAM'&&!e[3]).length+')'},{col:'#9DC3E6',t:'Comuna de '+ctx.c0.n},{col:PAL[1],t:'Otras comunas de la red'}]);
 txt(g,'Fuente: DEIS, establecimientos vigentes;',1250,H-90,{s:15,c:MUTED});txt(g,'BCN, límites comunales.',1250,H-68,{s:15,c:MUTED});
 return out(c)}

// Figura: oferta de establecimientos en la comuna (salud y educación)
function figOferta(ctx,GEO0,DET){const k=ctx.cut;if(!GEO0[k])return null;const GEO=Object.assign({},GEO0,DET||{});const W=1700,H=1250,[c,g]=mk(W,H);const DC=ctx._DC,c0=ctx.c0;
 const b=bboxOf(GEO[k]);const px=(b[2]-b[0])*0.1,py=(b[3]-b[1])*0.1;const bb=[b[0]-px,b[1]-py,b[2]+px,b[3]+py];const f=proj(bb,20,80,1200,H-120,0);
 txt(g,'Oferta de establecimientos de salud y educación, comuna de '+c0.n,W/2,40,{a:'center',b:1,s:28});
 g.save();g.beginPath();g.rect(20,80,1200,H-120);g.clip();g.fillStyle='#F7F7F7';g.fillRect(20,80,1200,H-120);
 const nb=Object.keys(GEO).filter(j=>j!==k&&!INSULAR[j]&&(()=>{const q=bboxOf(GEO[j]);return !(q[2]<bb[0]||q[0]>bb[2]||q[3]<bb[1]||q[1]>bb[3])})());
 nb.forEach(j=>drawPolys(g,GEO[j],f,'#EDEDED','#BFBFBF',1));
 drawPolys(g,GEO[k],f,'#FFFFFF','#1F4E79',4);
 nb.forEach(j=>{const [x,y]=f(centroid(GEO[j]));if(x>40&&x<1200&&y>100&&y<H-60)txt(g,DC.com[j].n,x,y,{a:'center',s:17,c:'#8a8a8a'})});
 const edu=(c0.edu||[]).filter(e=>e[2]!=null);edu.forEach(e=>{const [x,y]=f([e[3],e[2]]);sym(g,'dot',x,y,COL.edu,0.9)});
 const est=(c0.est||[]).filter(e=>e[5]!=null).sort((a,b)=>(a[3]?1:0)-(b[3]?1:0));est.forEach(e=>{const [x,y]=f([e[6],e[5]]);const t=tipoSym(e);sym(g,t[0],x,y,t[1],e[3]||e[1]==='Hospital'?1.3:1)});
 est.filter(e=>e[3]).forEach(e=>{const [x,y]=f([e[6],e[5]]);const t=e[0].replace(/^(SAPU|SAR|SUR|Hospital)\s+/i,'');font(g,15,1);const w=g.measureText(t).width;g.fillStyle='rgba(255,255,255,.85)';g.fillRect(x+12,y-10,w+6,20);txt(g,t,x+15,y,{s:15,b:1})});
 g.restore();g.strokeStyle=INK;g.lineWidth=2;g.strokeRect(20,80,1200,H-120);north(g,70,150);scale(g,f,40,H-80,260);
 const n=t=>est.filter(e=>tipoSym(e)[2]===t).length;
 txt(g,'Simbología',1250,110,{b:1,s:24});
 legendBox(g,1250,150,[{shape:'pt',sym:'sq',col:COL.hosp,t:'Hospital ('+n('Hospital')+')'},{shape:'pt',sym:'tri',col:COL.sar,t:'SAR ('+n('SAR')+')'},{shape:'pt',sym:'tri',col:COL.sapu,t:'SAPU ('+n('SAPU')+')'},{shape:'pt',sym:'dia',col:COL.sur,t:'SUR ('+n('SUR')+')'},{shape:'pt',sym:'circ',col:COL.aps,t:'Atención primaria ('+n('Atención primaria (CESFAM, CECOSF, PSR y otros)')+')'},{shape:'pt',sym:'dot',col:COL.edu,t:'Establecimientos educacionales ('+edu.length+')'},{col:'#fff',t:'Comuna de '+c0.n}]);
 txt(g,'Fuente: DEIS y MINEDUC, establecimientos',1250,H-112,{s:15,c:MUTED});txt(g,'vigentes; BCN, límites comunales.',1250,H-90,{s:15,c:MUTED});
 return out(c)}

// Figura: pirámide poblacional (con valores, como el original)
function figPir(ctx){const a=ctx.com,W=1600,H=1150,[c,g]=mk(W,H);const L=['0-4','5-9','10-14','15-19','20-24','25-29','30-34','35-39','40-44','45-49','50-54','55-59','60-64','65-69','70-74','75-79','80-84','85 y más'];
 txt(g,'Pirámide poblacional comuna de '+ctx.c0.n+', Censo 2024',W/2,40,{a:'center',b:1,s:28});
 const mx=Math.max(...a.pir),cx=W/2+50,half=W/2-170,top=90,bh=(H-top-110)/18;
 const nice=v=>{const p=Math.pow(10,Math.floor(Math.log10(v)));return Math.ceil(v/p)*p};const M=nice(mx);
 g.strokeStyle='#e3e3e3';g.lineWidth=1;for(let i=1;i<=4;i++){[cx+half*i/4,cx-half*i/4].forEach(x=>{g.beginPath();g.moveTo(x,top);g.lineTo(x,H-110);g.stroke()});txt(g,fmt(M*i/4),cx+half*i/4,H-90,{a:'center',s:16,c:MUTED});txt(g,fmt(M*i/4),cx-half*i/4,H-90,{a:'center',s:16,c:MUTED})}
 for(let i=0;i<18;i++){const y=top+(17-i)*bh,h=a.pir[i]/M*half,m=a.pir[18+i]/M*half;
  g.fillStyle=COL.h;g.fillRect(cx-h,y+3,h,bh-6);g.fillStyle=COL.m;g.fillRect(cx,y+3,m,bh-6);
  txt(g,fmt(a.pir[i]),cx-h-6,y+bh/2,{a:'right',s:15});txt(g,fmt(a.pir[18+i]),cx+m+6,y+bh/2,{s:15});txt(g,L[i],90,y+bh/2,{a:'right',s:17})}
 g.strokeStyle=INK;g.beginPath();g.moveTo(cx,top);g.lineTo(cx,H-110);g.stroke();
 txt(g,'Edad',90,top-20,{a:'right',b:1,s:17});txt(g,'Personas',cx,H-62,{a:'center',b:1,s:17});
 g.fillStyle=COL.h;g.fillRect(W/2-200,H-38,24,20);txt(g,'Hombres ('+fmt(a.h)+')',W/2-168,H-28,{s:19});g.fillStyle=COL.m;g.fillRect(W/2+60,H-38,24,20);txt(g,'Mujeres ('+fmt(a.m)+')',W/2+92,H-28,{s:19});
 return out(c)}

// Gráfico de barras horizontales agrupadas (comuna, región, país)
function hbars(titulo,cats,series,unit,W=1600){const rowH=series.length*30+26,H=130+cats.length*rowH+70,[c,g]=mk(W,H);txt(g,titulo,W/2,40,{a:'center',b:1,s:26});
 const x0=470,x1=W-140,mx=Math.max(...series.flatMap(s=>s.v.filter(v=>v!=null)))*1.08||1;
 cats.forEach((t,i)=>{const y=90+i*rowH;{font(g,19);const ws=String(t).split(' ');const ls=[];let l='';ws.forEach(p=>{const tt=l?l+' '+p:p;if(g.measureText(tt).width>x0-40&&l){ls.push(l);l=p}else l=tt});if(l)ls.push(l);ls.forEach((q,n)=>txt(g,q,x0-14,y+rowH/2-((ls.length-1)*22)/2+n*22-12,{a:'right',s:19}))};series.forEach((s,j)=>{const v=s.v[i];if(v==null)return;const yy=y+j*30;g.fillStyle=s.c;g.fillRect(x0,yy,(x1-x0)*v/mx,24);txt(g,(unit?fmt1(v):fmt(v))+unit,x0+(x1-x0)*v/mx+8,yy+12,{s:17})})});
 g.strokeStyle=INK;g.beginPath();g.moveTo(x0,80);g.lineTo(x0,H-70);g.stroke();
 let lx=W/2-series.length*110;series.forEach(s=>{g.fillStyle=s.c;g.fillRect(lx,H-42,24,20);txt(g,s.n,lx+32,H-32,{s:19});lx+=230});
 return [c,g]}
function figSocio(ctx){const N=ctx.nivel,L=[ctx.com,ctx.reg,ctx.pais],p=k=>L.map(a=>a.pob?a[k]/a.pob*100:null);
 const cats=['Población rural','Población extranjera','Pueblos indígenas u originarios','Población con discapacidad','Pobreza por ingresos (SAE 2024)','Pobreza multidimensional (SAE 2022)'];
 const v=[p('rur'),p('ext'),p('pue'),p('dis'),[N.com.pobIng,N.reg.pobIng,N.pais.pobIng],[N.com.pobMul,N.reg.pobMul,N.pais.pobMul]];
 const [c]=hbars('Indicadores socioeconómicos: comuna, región y país (%)',cats,[{n:ctx.c0.n,c:COL.com},{n:'Región',c:COL.reg},{n:'País',c:COL.pais}].map((s,j)=>({...s,v:v.map(r=>r[j])})),'%');return out(c)}

// Columnas por año
function vbars(titulo,cats,series,unit,W=1600,H=820){const [c,g]=mk(W,H);txt(g,titulo,W/2,40,{a:'center',b:1,s:26});
 const x0=110,x1=W-40,y0=H-110,y1=100,mx=(v=>{v=v*1.1||1;const p=Math.pow(10,Math.floor(Math.log10(v)));const m=[1,1.2,1.5,2,2.5,3,4,5,6,8,10].find(k=>k*p>=v);return m*p})(Math.max(...series.flatMap(s=>s.v))),gw=(x1-x0)/cats.length,bw=Math.min(70,(gw-30)/series.length);
 g.strokeStyle='#e6e6e6';for(let i=0;i<=4;i++){const y=y0-(y0-y1)*i/4;g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();txt(g,unit==='‰'?fmt1(mx*i/4):fmt(mx*i/4),x0-10,y,{a:'right',s:16,c:MUTED})}
 cats.forEach((t,i)=>{const gx=x0+i*gw+(gw-bw*series.length)/2;series.forEach((s,j)=>{const v=s.v[i],h=(y0-y1)*v/mx;g.fillStyle=s.c;g.fillRect(gx+j*bw,y0-h,bw-6,h);txt(g,unit==='‰'?fmt1(v):fmt(v),gx+j*bw+(bw-6)/2,y0-h-14,{a:'center',s:16})});{font(g,18);const ws=String(t).split(' ');const ls=[];let l='';ws.forEach(p=>{const tt=l?l+' '+p:p;if(g.measureText(tt).width>gw-14&&l){ls.push(l);l=p}else l=tt});if(l)ls.push(l);ls.slice(0,3).forEach((q,n)=>txt(g,q,x0+i*gw+gw/2,y0+24+n*22,{a:'center',s:18}))}});
 g.strokeStyle=INK;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y0);g.stroke();
 if(series.length>1){let lx=W/2-series.length*150;series.forEach(s=>{g.fillStyle=s.c;g.fillRect(lx,H-44,24,20);txt(g,s.n,lx+32,H-34,{s:19});lx+=300})}
 return c}
function figVit(ctx){if(!ctx.vit.length)return null;const p=ctx.com.pob;return out(vbars('Tasas de natalidad y mortalidad general, '+ctx.c0.n+' (por 1.000 hab.)',ctx.vit.map(r=>String(r[0])),[{n:'Natalidad',c:COL.com,v:ctx.vit.map(r=>r[1]/p*1000)},{n:'Mortalidad general',c:COL.hosp,v:ctx.vit.map(r=>r[2]/p*1000)}],'‰'))}
function figPerm(ctx){if(!ctx.perm.length)return null;return out(vbars('Viviendas autorizadas por permisos de edificación, '+ctx.c0.n,ctx.perm.map(r=>String(r[0])),[{n:'Viviendas',c:COL.com,v:ctx.perm.map(r=>r[1])}],''))}
function figEdu(ctx){const e=ctx.nivel.com.edu,cats=[['M','Municipal'],['SLEP','Servicio Local de Educación'],['PS','Particular subvencionado'],['PP','Particular pagado'],['AD','Administración delegada']].filter(([k])=>e[k]);if(!cats.length)return null;
 const [c]=hbars('Establecimientos educacionales vigentes por dependencia, '+ctx.c0.n,cats.map(x=>x[1]),[{n:'Establecimientos',c:COL.edu,v:cats.map(([k])=>e[k])}],'');return out(c)}
function figAten(P){const r=(P.diag.red||[]).filter(x=>+x[1]>0);if(!r.length)return null;return out(vbars('Atenciones de urgencia por establecimiento (último año)',r.map(x=>String(x[0]).replace(/^(SAPU|SAR)\s+/i,'').replace(/\s*\((SAPU|SAR)\)$/i,'')),[{n:'Atenciones',c:COL.sar,v:r.map(x=>+x[1])}],''))}

// Diagrama de red de derivación (APS -> urgencia APS -> urgencia hospitalaria)
function figRed(ctx,P){const zona=ctx.zona.flatMap(z=>z.est);const aps=zona.filter(e=>e[2]===1&&!e[3]&&e[1]!=='Hospital'),urg=zona.filter(e=>['SAPU','SAR','SUR'].includes(e[3])),hos=(ctx.hospSS||[]).map(h=>[h[0]]);
 const hk=(P.claves&&P.claves.hospitales)||'';const hos2=hos.length?hos:hk?hk.split(/,| y /).map(x=>[x.trim()]):[];
 if(!aps.length&&!urg.length)return null;const W=1700,H=1100,[c,g]=mk(W,H);txt(g,'Red de derivación de urgencia, comuna de '+ctx.c0.n,W/2,40,{a:'center',b:1,s:28});
 const cols=[{t:'Atención primaria',s:'CESFAM, CECOSF, PSR y otros',it:aps.map(e=>e[0]),c:COL.aps},{t:'Urgencia de atención primaria',s:'SAPU, SAR y SUR',it:urg.map(e=>e[0]+' ('+e[3]+')'),c:COL.sar},{t:'Urgencia hospitalaria',s:'Unidades de emergencia (UEH) del Servicio',it:hos2.map(h=>h[0]),c:COL.hosp}];
 const bw=440,gap=(W-3*bw)/4;cols.forEach((col,i)=>{const x=gap+i*(bw+gap),y=110,max=16,items=col.it.slice(0,max);if(col.it.length>max)items.push('y '+(col.it.length-max)+' más');
  const h=Math.max(200,120+items.length*44);g.fillStyle=col.c;g.fillRect(x,y,bw,90);txt(g,col.t,x+bw/2,y+32,{a:'center',b:1,s:24,c:'#fff'});txt(g,col.s,x+bw/2,y+64,{a:'center',s:17,c:'#fff'});
  g.strokeStyle=col.c;g.lineWidth=3;g.strokeRect(x,y,bw,h);
  items.forEach((t,j)=>{font(g,17);let s=t;while(g.measureText(s).width>bw-40&&s.length>4)s=s.slice(0,-2);if(s!==t)s=s.slice(0,-1)+'…';g.fillStyle=col.c;g.beginPath();g.arc(x+20,y+120+j*44,5,0,7);g.fill();txt(g,s,x+34,y+120+j*44,{s:17})});
  txt(g,col.it.length+' establecimientos',x+bw/2,y+h+30,{a:'center',s:18,c:MUTED,b:1});
  if(i<2){const ax=x+bw+10,bx=x+bw+gap-10,ay=y+45;g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,ay);g.stroke();g.fillStyle=INK;g.beginPath();g.moveTo(bx+6,ay);g.lineTo(bx-14,ay-12);g.lineTo(bx-14,ay+12);g.closePath();g.fill()}});
 txt(g,'Derivación según complejidad: los casos de mayor complejidad se trasladan a la unidad de emergencia hospitalaria de referencia.',W/2,H-60,{a:'center',s:19,c:MUTED});
 return out(c)}

// Diagramas de árbol (problemas y objetivos)
function boxText(g,t,x,y,w,h,fill,stroke,o={}){g.fillStyle=fill;g.strokeStyle=stroke;g.lineWidth=2.5;g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,10);else g.rect(x,y,w,h);g.fill();g.stroke();
 const s=o.s||18;font(g,s,o.b);const ws=String(t).replace(/\.$/,'').split(' ');const ls=[];let l='';ws.forEach(p=>{const tt=l?l+' '+p:p;if(g.measureText(tt).width>w-24&&l){ls.push(l);l=p}else l=tt});if(l)ls.push(l);
 const lh=s*1.25,maxL=Math.floor((h-16)/lh),sh=ls.slice(0,maxL);if(ls.length>maxL&&sh.length)sh[sh.length-1]=sh.at(-1).replace(/\s*\S*$/,'')+'…';
 sh.forEach((q,i)=>txt(g,q,x+w/2,y+h/2-(sh.length-1)*lh/2+i*lh,{a:'center',s,b:o.b,c:o.c||INK}))}
function arrow(g,x1,y1,x2,y2){g.strokeStyle='#555';g.lineWidth=2.5;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();const a=Math.atan2(y2-y1,x2-x1);g.fillStyle='#555';g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-14*Math.cos(a-0.4),y2-14*Math.sin(a-0.4));g.lineTo(x2-14*Math.cos(a+0.4),y2-14*Math.sin(a+0.4));g.closePath();g.fill()}
// Las cajas de los árboles (Figuras de problemas y de objetivos) nunca muestran notas editoriales o del auditor.
const lin=t=>String(t||'').split('\n').map(x=>x.replace(/^[-•\s]+/,'').trim()).filter(Boolean).filter(x=>!(window.PerfilaLimpio&&window.PerfilaLimpio.esMeta(x)));
function tree(titulo,top,center,bottom,lbl,col){const W=1400,H=1080,[c,g]=mk(W,H);txt(g,titulo,W/2,36,{a:'center',b:1,s:28});const L=90;
 const row=(items,y,h,fill,stroke)=>{const k=items.length;if(!k)return [];const gap=12,w=Math.min(300,(W-L-20-gap*(k-1))/k),x0=L+(W-20-L-(w*k+gap*(k-1)))/2;return items.map((t,i)=>{const x=x0+i*(w+gap);boxText(g,t,x,y,w,h,fill,stroke,{s:h<150?15:k>5?17:19});return [x+w/2,y,y+h]})};
 const vlab=(t,y,cl)=>{g.save();g.translate(40,y);g.rotate(-Math.PI/2);txt(g,t,0,0,{a:'center',b:1,s:20,c:cl});g.restore()};
 vlab(lbl[0],195,col[0]);vlab(lbl[1],540,col[1]);vlab(lbl[2],870,col[2]);
 const rowM=(items,y,h,fill,stroke,near)=>{items=items.slice(0,12);if(items.length<=6)return row(items,y,h,fill,stroke);const m=Math.ceil(items.length/2),hh=(h-10)/2,A=row(items.slice(0,m),y,hh,fill,stroke),Bq=row(items.slice(m),y+hh+10,hh,fill,stroke);return near==='bottom'?Bq.concat(A.map(([x,y1,y2])=>[x,y1,y2,1])):A.concat(Bq.map(([x,y1,y2])=>[x,y1,y2,1]))};
 const T=rowM(top,80,230,'#FDE9D9',col[0],'bottom');const cw=Math.min(1000,W-L-60),cx=L+(W-L-cw)/2;boxText(g,center,cx,455,cw,170,'#DEEAF6',col[1],{s:22,b:1});const B=rowM(bottom,760,250,'#E2EFDA',col[2],'top');
 T.filter(r=>!r[3]).forEach(([x,,y2])=>arrow(g,x,455,x,y2+4));B.filter(r=>!r[3]).forEach(([x,y1])=>arrow(g,x,y1-4,x,625));
 return out(c)}
// La caja central lleva una frase corta (máx. 25 palabras, core/textos.js), no el párrafo completo: antes se cortaba con "…".
const nodoF=(c,t,ed)=>(ed&&String(c||'').trim())||(typeof window!=='undefined'&&window.PerfilaTxt?window.PerfilaTxt.resumirNodo(t):String(c||t||''));
function figArbol(P){const pr=P.problema||{};const ca=lin(pr.causas),ef=lin(pr.efectos);if(!pr.central||!ca.length)return null;return tree('Árbol de problemas',ef,nodoF(pr.centralCorto,pr.central,(P.edit||{})['problema.centralCorto']),ca,['EFECTOS','PROBLEMA CENTRAL','CAUSAS'],['#C55A11','#1F4E79','#548235'])}
function figObjetivos(P){const o=P.objetivos||{},es=lin(o.especificos),ef=lin((P.problema||{}).efectos);if(!o.general||!es.length)return null;
 const DE=((P.problema||{}).det||{}).e||[];const fines=ef.map(t=>{const d=DE.find(x=>x.t===t.trim());return d&&d.f?d.f:t}).map(t=>t.replace(/^(Atenciones que no cumplen)/i,'Atenciones que cumplen').replace(/^Congestión de/i,'Descongestión de').replace(/^Insatisfacción/i,'Satisfacción').replace(/^Derivación de/i,'Resolución local de').replace(/^Traslados por medios propios/i,'Traslados oportunos y seguros').replace(/^Largos tiempos de espera/i,'Menores tiempos de espera').replace(/^Mayor riesgo/i,'Menor riesgo').replace(/^Menor capacidad/i,'Mayor capacidad'));
 return tree('Árbol de objetivos',fines,nodoF(o.generalCorto,o.general,(P.edit||{})['objetivos.generalCorto']),es,['FINES','OBJETIVO GENERAL','MEDIOS'],['#C55A11','#1F4E79','#548235'])}
// Mapa del área de influencia (intercomunal / regional)
function figZona(ctx,GEO,P){const D=P.demanda||{};const zn=(D.zonaPob||[]).map(r=>r[0]);if(!(D.alcance==='intercomunal'&&zn.length>1))return null;const DC=ctx._DC;
 const cut=Object.fromEntries(Object.entries(DC.com).map(([k,v])=>[v.n,k]));const ids=zn.map(n=>cut[n]).filter(k=>k&&GEO[k]);if(!ids.length)return null;
 const W=1700,H=1150,[c,g]=mk(W,H);const b=bboxOf(ids.flatMap(k=>GEO[k]));const px=(b[2]-b[0])*0.12,py=(b[3]-b[1])*0.12;const bb=[b[0]-px,b[1]-py,b[2]+px,b[3]+py];const f=proj(bb,20,80,1200,H-120,0);
 txt(g,'Área de influencia del proyecto',W/2,40,{a:'center',b:1,s:28});g.save();g.beginPath();g.rect(20,80,1200,H-120);g.clip();g.fillStyle='#F7F7F7';g.fillRect(20,80,1200,H-120);
 Object.keys(GEO).filter(j=>!INSULAR[j]).forEach(j=>{const q=bboxOf(GEO[j]);if(!(q[2]<bb[0]||q[0]>bb[2]||q[3]<bb[1]||q[1]>bb[3]))drawPolys(g,GEO[j],f,'#EDEDED','#C9C9C9',1)});
 ids.forEach((k,i)=>drawPolys(g,GEO[k],f,k===ctx.cut?'#9DC3E6':'#DDEBF7','#1F4E79',k===ctx.cut?3:1.5));
 ids.forEach(k=>{const [x,y]=f(centroid(GEO[k]));const p=(D.zonaPob.find(r=>cut[r[0]]===k)||[])[1];txt(g,DC.com[k].n,x,y-12,{a:'center',b:1,s:20});if(p)txt(g,fmt(p)+' hab.',x,y+14,{a:'center',s:17,c:MUTED})});
 g.restore();g.strokeStyle=INK;g.lineWidth=2;g.strokeRect(20,80,1200,H-120);north(g,70,150);scale(g,f,40,H-80,260);
 txt(g,'Simbología',1250,110,{b:1,s:24});legendBox(g,1250,150,[{col:'#9DC3E6',t:'Comuna sede del proyecto ('+ctx.c0.n+')'},{col:'#DDEBF7',t:'Otras comunas del área de influencia'},{col:'#EDEDED',t:'Comunas fuera del área'}]);
 txt(g,'Población total: '+fmt(D.zonaPob.reduce((a,r)=>a+(+r[1]||0),0))+' hab.',1250,330,{b:1,s:20});txt(g,'Fuente: INE, Censo 2024; BCN.',1250,H-90,{s:15,c:MUTED});
 return out(c)}

function figPRC(ctx,P){const X=ctx.prc;if(!X||!X.D||!X.pt||!X.D.zonas.length||!window.PerfilaPRC)return null;const PR=window.PerfilaPRC,D=X.D,[lat,lon]=X.pt;
 const W=1700,H=1150,[c,g]=mk(W,H);const r=0.006,kx=Math.cos(lat*Math.PI/180);const bb=[lon-r/kx*1.45,lat-r,lon+r/kx*1.45,lat+r];const f=proj(bb,20,80,1260,H-120,0);
 txt(g,'Zonificación del Plan Regulador Comunal en el entorno del proyecto',W/2,40,{a:'center',b:1,s:28});
 g.save();g.beginPath();g.rect(20,80,1260,H-120);g.clip();g.fillStyle='#F2F2F2';g.fillRect(20,80,1260,H-120);
 const inter=ft=>{const b=PR.bbox([ft]);return !(b[2]<bb[0]||b[0]>bb[2]||b[3]<bb[1]||b[1]>bb[3])};
 const draw=(ft,fill,stroke,lw,dash)=>{PR.polys(ft.geometry).forEach(p=>{g.beginPath();p.forEach(ring=>ring.forEach(([x,y],i)=>{const [a,b]=f([x,y]);i?g.lineTo(a,b):g.moveTo(a,b)}));if(fill){g.fillStyle=fill;g.fill('evenodd')}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.setLineDash(dash||[]);g.stroke();g.setLineDash([])}})};
 const vis=D.zonas.filter(inter),cods={};vis.forEach(ft=>{const z=PR.propZona(ft.properties);draw(ft,PR.colorZona(D,z.cod),'#FFFFFF',1.2);cods[z.cod]=cods[z.cod]||z.nom});
 D.riesgo.filter(inter).forEach(ft=>draw(ft,'rgba(220,38,38,0.22)','#C00000',2));
 D.lu.filter(inter).forEach(ft=>draw(ft,null,'#404040',3,[14,8]));
 const calles=(D.vias||[]).slice().sort((a,b)=>b.c-a.c),trazo=(c,w)=>calles.forEach(v=>{g.strokeStyle=c||(v.c===1?'#C98A2B':'#7C8AA0');g.lineWidth=w[v.c];g.beginPath();v.l.forEach(l=>l.forEach((q,i)=>{const [a,b]=f(q);i?g.lineTo(a,b):g.moveTo(a,b)}));g.stroke()});
 g.lineJoin=g.lineCap='round';trazo('#FFFFFF',[0,14,12,9,7]);trazo('',[0,7,5.5,3.5,2]);
 const fijos=[[...f([lon,lat]),34]];
 vis.forEach(ft=>{const z=PR.propZona(ft.properties),b=PR.bbox([ft]);const [x1,y1]=f([b[0],b[3]]),[x2,y2]=f([b[2],b[1]]);if(x2-x1>70&&y2-y1>34){const [cx,cy]=f([(b[0]+b[2])/2,(b[1]+b[3])/2]);txt(g,z.cod,cx,cy+6,{a:'center',b:1,s:20,c:'#333333'});fijos.push([cx,cy+6,26])}});
 const pp=ptsDe(P);pp.forEach(p=>fijos.push([...f([p.ubic[1],p.ubic[0]]),30]));const alto=c=>c<3?23:20;
 PR.etiquetas(calles,{pr:(x,y)=>f([x,y]),cuadro:[20,80,1280,H-40],clase:4,alto,ancho:(t,c)=>{font(g,alto(c),c<3);return g.measureText(t).width+10},sep:520,max:34,fijos}).forEach(e=>{g.save();g.translate(e.x,e.y);g.rotate(e.g*Math.PI/180);font(g,alto(e.c),e.c<3);g.textAlign='center';g.lineWidth=6;g.strokeStyle='#FFFFFF';g.strokeText(e.t,0,1);g.fillStyle='#1F2937';g.fillText(e.t,0,1);g.restore()});
 const [px,py]=f([lon,lat]);if(pp.length)marcaPts(g,f,pp);else{g.beginPath();g.arc(px,py,16,0,7);g.fillStyle='#C00000';g.fill();g.lineWidth=4;g.strokeStyle='#FFFFFF';g.stroke()}
 g.restore();g.strokeStyle='#BFBFBF';g.lineWidth=2;g.strokeRect(20,80,1260,H-120);
 // escala 200 m
 const m200=200/(111320*kx);const [s1]=f([bb[0],bb[1]]),[s2]=f([bb[0]+m200,bb[1]]);g.fillStyle='#000';g.fillRect(40,H-70,s2-s1,8);txt(g,'200 m',40+(s2-s1)/2,H-80,{a:'center',s:16});
 // leyenda
 let y=110;txt(g,'Simbología',1300,y,{b:1,s:22});y+=36;
 g.fillStyle='#C00000';g.beginPath();g.arc(1316,y-6,10,0,7);g.fill();txt(g,'Emplazamiento del proyecto',1340,y,{s:17});y+=34;
 g.strokeStyle='#404040';g.lineWidth=3;g.setLineDash([10,6]);g.beginPath();g.moveTo(1302,y-6);g.lineTo(1330,y-6);g.stroke();g.setLineDash([]);txt(g,'Límite urbano',1340,y,{s:17});y+=34;
 if(calles.length){g.strokeStyle='#7C8AA0';g.lineWidth=5;g.beginPath();g.moveTo(1302,y-6);g.lineTo(1330,y-6);g.stroke();txt(g,'Calles principales (referencia)',1340,y,{s:17});y+=34}
 if(D.riesgo.some(inter)){g.fillStyle='rgba(220,38,38,0.35)';g.fillRect(1302,y-18,28,20);txt(g,'Área de riesgo',1340,y,{s:17});y+=34}
 Object.entries(cods).sort((a,b)=>String(a[0]).localeCompare(String(b[0]),'es',{numeric:true})).slice(0,24).forEach(([k,n])=>{g.fillStyle=PR.colorZona(D,k);g.fillRect(1302,y-18,28,22);g.strokeStyle='#999';g.lineWidth=1;g.strokeRect(1302,y-18,28,22);let t=(k+(n&&n!==k?' '+n.replace(k,'').trim():'')).slice(0,30);txt(g,t,1340,y-6,{s:17});y+=31});
 return out(c)}

// Puntos de intervención numerados (P1, P2…) sobre una figura; solo cuando el proyecto tiene varios.
const ptsDe=P=>{const T=window.PerfilaPuntos;return T&&T.multi(P)?T.lista(P).filter(p=>p.ubic):[]};
function marcaPts(g,f,L){L.forEach(p=>{const [x,y]=f([p.ubic[1],p.ubic[0]]);g.beginPath();g.arc(x,y,22,0,7);g.fillStyle='#C00000';g.fill();g.lineWidth=4;g.strokeStyle='#FFFFFF';g.stroke();txt(g,p.cod,x,y+7,{a:'center',b:1,s:19,c:'#FFFFFF'})})}
function figUV(ctx,P){const X=ctx.uv;if(!X||!X.D||!X.D.u||!X.D.u.length)return null;const U=X.D.u,sel=new Set((X.sel||[]).map(String));
 const W=1700,H=1150,[c,g]=mk(W,H);const all=[];U.forEach(u=>u.p.forEach(r=>all.push(r)));
 let bb=bboxOf(all);if(sel.size){const sp=[];U.filter(u=>sel.has(String(u.c))).forEach(u=>u.p.forEach(r=>sp.push(r)));const b2=bboxOf(sp),dx=(b2[2]-b2[0])*0.6,dy=(b2[3]-b2[1])*0.6;const z=[Math.max(bb[0],b2[0]-dx),Math.max(bb[1],b2[1]-dy),Math.min(bb[2],b2[2]+dx),Math.min(bb[3],b2[3]+dy)];if((z[2]-z[0])<(bb[2]-bb[0])*0.9)bb=z}
 const f=proj(bb,20,80,1200,H-120);
 txt(g,'Unidades vecinales de '+((ctx.c0&&ctx.c0.n)||'la comuna'),W/2,40,{a:'center',b:1,s:28});
 g.save();g.beginPath();g.rect(20,80,1200,H-120);g.clip();g.fillStyle='#F7F7F7';g.fillRect(20,80,1200,H-120);
 U.forEach(u=>{const on=sel.has(String(u.c));drawPolys(g,u.p,f,on?'#9DC3E6':'#EDEDED',on?'#1F4E79':'#A6A6A6',on?2.5:1.2)});
 U.forEach(u=>{const [x,y]=f(u.x);if(x>30&&x<1210&&y>90&&y<H-50){const on=sel.has(String(u.c));txt(g,String(u.c),x,y+6,{a:'center',b:on?1:0,s:on?20:15,c:on?'#1F4E79':'#595959'})}});
 marcaPts(g,f,ptsDe(P));
 g.restore();g.strokeStyle='#BFBFBF';g.lineWidth=2;g.strokeRect(20,80,1200,H-120);north(g,70,150);scale(g,f,40,H-80,260);
 txt(g,'Simbología',1250,110,{b:1,s:24});legendBox(g,1250,150,[{col:'#9DC3E6',t:'Área de influencia directa'},{col:'#EDEDED',t:'Otras unidades vecinales'}]);
 txt(g,U.length+' unidades vecinales en la comuna',1250,300,{b:1,s:19});if(sel.size){const k=U.filter(u=>sel.has(String(u.c))).reduce((a,u)=>a+u.k,0);txt(g,'Área de influencia: '+k.toFixed(2).replace('.',',')+' km²',1250,332,{s:19})}
 txt(g,'Fuente: MDSF, RSH, unidades vecinales',1250,H-110,{s:15,c:MUTED});txt(g,'(junio 2026).',1250,H-90,{s:15,c:MUTED});
 return out(c)}
// Catastro de la oferta del mismo servicio: recintos con coordenadas (OpenStreetMap), numerados como en la tabla del Word.
// Fondo de teselas OpenStreetMap en el canvas (si el servidor de teselas no responde o bloquea CORS, la figura sale sin fondo).
async function tilesCanvas(g,bb,f,area){try{const [X0,Y0,W0,H0]=area,lat0=(bb[1]+bb[3])/2,kx=Math.cos(lat0*Math.PI/180),mpp=(bb[2]-bb[0])*111320*kx/W0,z=Math.max(12,Math.min(18,Math.round(Math.log2(156543*kx/mpp))));const n=2**z;
 const tx=lon=>(lon+180)/360*n,ty=lat=>(1-Math.log(Math.tan(lat*Math.PI/180)+1/Math.cos(lat*Math.PI/180))/Math.PI)/2*n,lon=x=>x/n*360-180,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI;
 const xs=[Math.floor(tx(bb[0])),Math.floor(tx(bb[2]))],ys=[Math.floor(ty(bb[3])),Math.floor(ty(bb[1]))];if((xs[1]-xs[0]+1)*(ys[1]-ys[0]+1)>40)return false;
 const load=u=>new Promise(r=>{const im=new Image();im.crossOrigin='anonymous';const t=setTimeout(()=>r(null),8000);im.onload=()=>{clearTimeout(t);r(im)};im.onerror=()=>{clearTimeout(t);r(null)};im.src=u});
 const jobs=[];for(let x=xs[0];x<=xs[1];x++)for(let y=ys[0];y<=ys[1];y++)jobs.push(load(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`).then(im=>({x,y,im})));
 const T=await Promise.all(jobs);if(!T.some(t=>t.im))return false;
 // se dibuja primero en un canvas aparte: si las teselas lo "contaminan" (sin CORS), se descarta y el mapa sale igual sin fondo
 const off=document.createElement('canvas');off.width=g.canvas.width;off.height=g.canvas.height;const o=off.getContext('2d');o.globalAlpha=0.7;T.forEach(({x,y,im})=>{if(!im)return;const [ax,ay]=f([lon(x),lat(y)]),[bx,by]=f([lon(x+1),lat(y+1)]);o.drawImage(im,ax,ay,bx-ax+0.6,by-ay+0.6)});
 o.getImageData(X0,Y0,1,1);g.drawImage(off,0,0);return true}catch(e){return false}}
async function figCatastro(ctx,P){const ev=P.ev||{},rows=((window.PerfilaTerr&&PerfilaTerr.catLimpio)?PerfilaTerr.catLimpio(ev.cat):(ev.cat||[])).filter(r=>Array.isArray(r)&&Array.isArray(r[5])&&isFinite(r[5][0])&&isFinite(r[5][1]));if(!rows.length)return null;
 const K=P.claves||{},pts=rows.map(r=>[+r[5][1],+r[5][0]]);const pt=Array.isArray(K.ubic)?[+K.ubic[1],+K.ubic[0]]:[pts.reduce((a,p)=>a+p[0],0)/pts.length,pts.reduce((a,p)=>a+p[1],0)/pts.length];
 const pp=ptsDe(P),all=pts.concat([pt],pp.map(p=>[p.ubic[1],p.ubic[0]])),lat=pt[1],kx=Math.cos(lat*Math.PI/180);let b=bboxOf([all]);const half=Math.max((b[2]-b[0])*kx,(b[3]-b[1]))/2*1.25,minH=0.0045,h=Math.max(half,minH);
 const cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;const bb=[cx-h/kx*1.45,cy-h,cx+h/kx*1.45,cy+h];
 const W=1700,H=1150,[c,g]=mk(W,H);const f=proj(bb,20,80,1200,H-120,0);
 txt(g,'Catastro de la oferta existente en el entorno del proyecto',W/2,40,{a:'center',b:1,s:28});
 g.save();g.beginPath();g.rect(20,80,1200,H-120);g.clip();g.fillStyle='#F7F7F7';g.fillRect(20,80,1200,H-120);
 const U=(ctx.uv&&ctx.uv.D&&ctx.uv.D.u)||[],sel=new Set(((ctx.uv&&ctx.uv.sel)||[]).map(String));
 const fondo=await tilesCanvas(g,bb,f,[20,80,1200,H-120]);
 if(!fondo){g.fillStyle='#F7F7F7';g.fillRect(20,80,1200,H-120)}
 U.forEach(u=>{const q=bboxOf(u.p);if(q[2]<bb[0]||q[0]>bb[2]||q[3]<bb[1]||q[1]>bb[3])return;const on=sel.has(String(u.c));drawPolys(g,u.p,f,on?'rgba(157,195,230,0.35)':(fondo?null:'#EDEDED'),on?'#1F4E79':'#7F7F7F',on?3:1.2)});
 U.forEach(u=>{const [x,y]=f(u.x);if(x>40&&x<1200&&y>100&&y<H-60)txt(g,'UV '+u.c,x,y,{a:'center',s:15,c:sel.has(String(u.c))?'#1F4E79':'#8C8C8C',b:sel.has(String(u.c))?1:0})});
 const [px,py]=f(pt);if(pp.length)marcaPts(g,f,pp);else{g.beginPath();g.arc(px,py,15,0,7);g.fillStyle='#C00000';g.fill();g.lineWidth=4;g.strokeStyle='#FFFFFF';g.stroke()}
 pts.forEach((p,i)=>{const [x,y]=f(p);g.beginPath();g.arc(x,y,17,0,7);g.fillStyle='#1F4E79';g.fill();g.lineWidth=3;g.strokeStyle='#FFFFFF';g.stroke();txt(g,String(i+1),x,y+1,{a:'center',b:1,s:17,c:'#FFFFFF'})});
 g.restore();g.strokeStyle='#BFBFBF';g.lineWidth=2;g.strokeRect(20,80,1200,H-120);north(g,70,150);
 const m=(()=>{const span=(bb[2]-bb[0])*111.32*kx*1000,st=[100,200,250,500,1000];let u=st[0];for(const v of st)if(v<=span/4)u=v;return u})();const [s1]=f([bb[0],bb[1]]),[s2]=f([bb[0]+m/(111320*kx),bb[1]]);g.fillStyle='#000';g.fillRect(40,H-70,s2-s1,8);txt(g,m<1000?m+' m':m/1000+' km',40+(s2-s1)/2,H-84,{a:'center',s:16});
 let y=110;txt(g,'Simbología',1250,y,{b:1,s:22});y+=36;g.fillStyle='#C00000';g.beginPath();g.arc(1262,y-4,10,0,7);g.fill();txt(g,'Emplazamiento del proyecto',1282,y,{s:17});y+=32;
 if(sel.size){g.fillStyle='#DDEBF7';g.fillRect(1252,y-16,22,20);g.strokeStyle='#1F4E79';g.lineWidth=2;g.strokeRect(1252,y-16,22,20);txt(g,'Área de influencia',1282,y,{s:17});y+=36}
 rows.slice(0,24).forEach((r,i)=>{g.fillStyle='#1F4E79';g.beginPath();g.arc(1262,y-4,11,0,7);g.fill();txt(g,String(i+1),1262,y-3,{a:'center',b:1,s:13,c:'#FFFFFF'});let t=String(r[0]||'');if(t.length>36)t=t.slice(0,35)+'…';txt(g,t,1282,y,{s:15});y+=30});
 if(rows.length>24)txt(g,'y '+(rows.length-24)+' más (ver tabla)',1282,y,{s:15,c:MUTED});
 txt(g,'Fuente: © colaboradores de OpenStreetMap;',1250,H-108,{s:14,c:MUTED});txt(g,'MDSF, unidades vecinales.',1250,H-88,{s:14,c:MUTED});
 return out(c)}
// Plano de ubicación del terreno sobre cartografía OSM (como el "Plano de Ubicación" de los preinversionales municipales).
async function figUbic(ctx,P){const K=P.claves||{},pp=ptsDe(P);if(!pp.length&&(!Array.isArray(K.ubic)||!isFinite(+K.ubic[0])||!isFinite(+K.ubic[1])))return null;
 const pb=pp.length?bboxOf([pp.map(p=>[p.ubic[1],p.ubic[0]])]):null,pt=pb?[(pb[0]+pb[2])/2,(pb[1]+pb[3])/2]:[+K.ubic[1],+K.ubic[0]],lat=pt[1],kx=Math.cos(lat*Math.PI/180),h=pb?Math.max(0.0042,(pb[3]-pb[1])*.65,(pb[2]-pb[0])*kx/1.45*.65):0.0042,bb=[pt[0]-h/kx*1.45,pt[1]-h,pt[0]+h/kx*1.45,pt[1]+h];
 const W=1700,H=1150,[c,g]=mk(W,H),R=[20,80,W-40,H-120],f=proj(bb,R[0],R[1],R[2],R[3],0);
 txt(g,'Plano de ubicación del proyecto',W/2,40,{a:'center',b:1,s:28});
 g.save();g.beginPath();g.rect(...R);g.clip();g.fillStyle='#F7F7F7';g.fillRect(...R);
 const fondo=await tilesCanvas(g,bb,f,R);
 const U=(ctx.uv&&ctx.uv.D&&ctx.uv.D.u)||[],sel=new Set(((ctx.uv&&ctx.uv.sel)||[]).map(String));
 U.forEach(u=>{if(!sel.has(String(u.c)))return;drawPolys(g,u.p,f,'rgba(157,195,230,0.25)','#1F4E79',3)});
 if(pp.length)marcaPts(g,f,pp);else{
 const [px,py]=f(pt);g.beginPath();g.arc(px,py,60,0,7);g.lineWidth=5;g.strokeStyle='#C00000';g.stroke();g.beginPath();g.arc(px,py,14,0,7);g.fillStyle='#C00000';g.fill();g.lineWidth=4;g.strokeStyle='#FFFFFF';g.stroke();
 const lugar=String((P.v&&(P.v.direccion||P.v.lugar))||(P.g&&P.g.lugar)||K.lugar||'').trim();
 if(lugar){const t=lugar.length>60?lugar.slice(0,59)+'…':lugar;g.font='bold 20px Arial';const w=g.measureText(t).width+24;const bx=Math.min(Math.max(px-w/2,R[0]+10),R[0]+R[2]-w-10),by=Math.max(py-110,R[1]+10);g.fillStyle='rgba(255,255,255,0.92)';g.fillRect(bx,by,w,34);g.strokeStyle='#C00000';g.lineWidth=2;g.strokeRect(bx,by,w,34);txt(g,t,bx+w/2,by+24,{a:'center',b:1,s:20,c:'#000'})}}
 if(!fondo)txt(g,'(sin cartografía de fondo disponible)',W/2,R[1]+30,{a:'center',s:18,c:MUTED});
 g.restore();g.strokeStyle='#BFBFBF';g.lineWidth=2;g.strokeRect(...R);north(g,70,150);
 const m=(()=>{const span=(bb[2]-bb[0])*111.32*kx*1000,st=[50,100,200,250,500];let u=st[0];for(const v of st)if(v<=span/4)u=v;return u})();const [s1]=f([bb[0],bb[1]]),[s2]=f([bb[0]+m/(111320*kx),bb[1]]);g.fillStyle='#000';g.fillRect(40,H-70,s2-s1,8);txt(g,m+' m',40+(s2-s1)/2,H-84,{a:'center',s:16});
 txt(g,(pp.length?'Recintos que interviene el proyecto (P1 a P'+pp[pp.length-1].cod.slice(1)+')':'Emplazamiento del proyecto (círculo rojo)')+(sel.size?' · área de influencia en azul':''),W-40,H-80,{a:'right',s:17});
 txt(g,(pp.length?'':'Coordenadas: '+(+K.ubic[0]).toFixed(5)+', '+(+K.ubic[1]).toFixed(5)+' · ')+'Fuente: © colaboradores de OpenStreetMap',W-40,H-56,{a:'right',s:15,c:MUTED});
 return out(c)}
async function generar(ctx,GEO,P,loadDet){const r={};const add=async(k,fn,titulo,fuente)=>{try{const o=await fn();if(o)r[k]=Object.assign(o,{titulo,fuente})}catch(e){console.warn('fig',k,e)}};
 const n=ctx.c0.n;let GD=GEO;
 if(GEO&&loadDet){try{const ids=[...new Set(ctx.regCut.concat(ctx.ssCut))];const arr=await Promise.all(ids.map(j=>loadDet(j).catch(()=>null)));GD=Object.assign({},GEO);ids.forEach((j,i)=>{if(arr[i]&&arr[i].length)GD[j]=arr[i]})}catch(e){GD=GEO}}
 if(GEO){await add('loc',()=>figLoc(ctx,GD,GEO),'Localización de la comuna en contexto regional y provincial','Elaboración propia a partir de límites comunales BCN');
  await add('ss',()=>figSS(ctx,GD),'Red asistencial del Servicio de Salud '+ctx.ss,'Elaboración propia a partir de DEIS y BCN');
  await add('oferta',async()=>{let det={};if(loadDet){const b=bboxOf(GEO[ctx.cut]);const px=(b[2]-b[0])*0.1,py=(b[3]-b[1])*0.1;const ids=Object.keys(GEO).filter(j=>!INSULAR[j]&&(()=>{const q=bboxOf(GEO[j]);return !(q[2]<b[0]-px||q[0]>b[2]+px||q[3]<b[1]-py||q[1]>b[3]+py)})());const arr=await Promise.all(ids.map(j=>loadDet(j).catch(()=>null)));ids.forEach((j,i)=>{if(arr[i]&&arr[i].length)det[j]=arr[i]})}return figOferta(ctx,GEO,det)},'Oferta de establecimientos de salud y educación en la comuna de '+n,'Elaboración propia a partir de DEIS, MINEDUC y BCN')}
 await add('uv',()=>figUV(ctx,P),'Unidades vecinales de la comuna y área de influencia del proyecto','Elaboración propia a partir de MDSF, Registro Social de Hogares, unidades vecinales (junio 2026)');
 await add('prc',()=>figPRC(ctx,P),'Zonificación del Plan Regulador Comunal en el entorno del proyecto','Elaboración propia a partir de la zonificación PRC del Portal IPT y GeoIDE MINVU (2026)'+(ctx.prc&&ctx.prc.D&&(ctx.prc.D.vias||[]).length?'; calles © colaboradores de OpenStreetMap':''));
 await add('catastro',()=>figCatastro(ctx,P),'Catastro de la oferta existente en el entorno del proyecto','Elaboración propia a partir de OpenStreetMap (colaboradores de OSM), Overture Maps y MDSF, unidades vecinales (junio 2026)');
 await add('ubic',()=>figUbic(ctx,P),'Plano de ubicación del proyecto','Elaboración propia sobre cartografía © colaboradores de OpenStreetMap');
 await add('arbol',()=>figArbol(P),'Árbol de problemas','Elaboración propia según metodología MDSF');
 await add('objetivos',()=>figObjetivos(P),'Árbol de objetivos','Elaboración propia según metodología MDSF');
 if(GEO)await add('zona',()=>figZona(ctx,GD,P),'Área de influencia del proyecto','Elaboración propia a partir de INE, Censo 2024 y BCN');
 await add('red',()=>figRed(ctx,P),'Red de derivación de urgencia de la comuna de '+n,'Elaboración propia a partir de DEIS');
 await add('pir',()=>figPir(ctx),'Pirámide poblacional comuna de '+n+', Censo 2024','INE, Censo de Población y Vivienda 2024');
 await add('socio',()=>figSocio(ctx),'Indicadores socioeconómicos de '+n+' comparados con la región y el país','INE, Censo 2024; MDSF, estimaciones comunales SAE (ingresos 2024, multidimensional 2022)');
 await add('vit',()=>figVit(ctx),'Tasas de natalidad y mortalidad general de '+n,'INE, Estadísticas Vitales; tasas sobre población Censo 2024');
 await add('perm',()=>figPerm(ctx),'Viviendas autorizadas por permisos de edificación en '+n,'MINVU-INE, Permisos de edificación');
 await add('edu',()=>figEdu(ctx),'Establecimientos educacionales por dependencia en '+n,'MINEDUC, Directorio oficial de establecimientos');
 await add('aten',()=>figAten(P),'Atenciones de urgencia por establecimiento',P.diag&&P.diag.redDeis?'MINSAL-DEIS, Atenciones de Urgencia '+P.diag.redDeis:'Informe de producción del Servicio de Salud');
 return r}
window.PerfilaFigs={generar,lin};
})();
