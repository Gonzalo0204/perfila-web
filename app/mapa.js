/* Perfila · mapas SVG con navegación libre (window.PerfilaMapa).
   Mueve y acerca el viewBox: arrastre, rueda hacia el cursor, dos dedos y teclado. Lo que esté fuera del <svg> (botones, cápsula) queda fijo.
   Expone --mu (unidades del mapa por píxel) para que textos y puntos mantengan su tamaño en pantalla. */
(function(root){
const quieto=()=>root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Encuadre permitido: ancho entre min y max, y el centro siempre dentro de los límites [x,y,ancho,alto].
function acota(v,o){const k=v[3]/v[2],w=Math.min(o.max,Math.max(o.min,v[2])),h=w*k,[x,y,W,H]=o.limites;
 const cx=Math.min(x+W,Math.max(x,v[0]+v[2]/2)),cy=Math.min(y+H,Math.max(y,v[1]+v[3]/2));return [cx-w/2,cy-h/2,w,h]}
// Zoom que deja quieto el punto p (en unidades del mapa).
function acerca(v,p,f,o){const w=Math.min(o.max,Math.max(o.min,v[2]*f)),k=w/v[2];return acota([p[0]-(p[0]-v[0])*k,p[1]-(p[1]-v[1])*k,w,v[3]*k],o)}
function libre(svg,o){let v=o.vista.slice(),anim=0,tFin=0;const P=new Map();let ini=null,movio=false;
 const ctm=()=>svg.getScreenCTM(),aMapa=(x,y)=>{const m=ctm();return [(x-m.e)/m.a,(y-m.f)/m.d]};
 const pinta=()=>{svg.setAttribute('viewBox',v.map(z=>+z.toFixed(3)).join(' '));const m=ctm();if(m&&m.a)svg.style.setProperty('--mu',String(+(1/m.a).toFixed(5)))};
 const pon=(n,fin)=>{v=n;pinta();if(o.cambio)o.cambio(v);clearTimeout(tFin);if(o.quieto)tFin=setTimeout(()=>o.quieto(v),fin?0:220)};
 const corta=()=>{cancelAnimationFrame(anim);anim=0};
 function ir(d,sin){corta();d=acota(d,o);if(sin||quieto())return pon(d,1);const a=v.slice(),t0=performance.now(),T=220;
  const f=t=>{const q=Math.min(1,(t-t0)/T),e=1-Math.pow(1-q,3);pon(a.map((z,i)=>z+(d[i]-z)*e),q===1);if(q<1)anim=requestAnimationFrame(f)};anim=requestAnimationFrame(f)}
 const zoom=(f,p,suave)=>{p=p||[v[0]+v[2]/2,v[1]+v[3]/2];const n=acerca(v,p,f,o);suave?ir(n):(corta(),pon(n))};
 svg.addEventListener('wheel',e=>{e.preventDefault();const d=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1);if(d)zoom(Math.exp(Math.max(-240,Math.min(240,d))*(e.ctrlKey?.01:.0016)),aMapa(e.clientX,e.clientY))},{passive:false});
 svg.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;corta();P.set(e.pointerId,[e.clientX,e.clientY]);if(P.size===1)movio=false;ini={v:v.slice(),pts:[...P.values()].map(q=>q.slice())}});
 svg.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!ini)return;P.set(e.pointerId,[e.clientX,e.clientY]);const L=[...P.values()],m=ctm();
  if(L.length===1){const dx=L[0][0]-ini.pts[0][0],dy=L[0][1]-ini.pts[0][1];if(!movio){if(Math.hypot(dx,dy)<4)return;movio=true;svg.classList.add('arr');try{svg.setPointerCapture(e.pointerId)}catch(x){}}
   e.preventDefault();pon(acota([ini.v[0]-dx/m.a,ini.v[1]-dy/m.d,ini.v[2],ini.v[3]],o))}
  else if(L.length===2){movio=true;const di=Math.hypot(ini.pts[0][0]-ini.pts[1][0],ini.pts[0][1]-ini.pts[1][1])||1,d=Math.hypot(L[0][0]-L[1][0],L[0][1]-L[1][1])||1,c=[(L[0][0]+L[1][0])/2,(L[0][1]+L[1][1])/2];pon(acerca(v,aMapa(c[0],c[1]),ini.v[2]*di/d/v[2],o))}});
 const suelta=e=>{if(!P.delete(e.pointerId))return;if(P.size)ini={v:v.slice(),pts:[...P.values()].map(q=>q.slice())};else{ini=null;svg.classList.remove('arr')}};
 svg.addEventListener('pointerup',suelta);svg.addEventListener('pointercancel',suelta);
 // Arrastrar no es elegir: el clic que cierra un arrastre no llega a las unidades vecinales.
 svg.addEventListener('click',e=>{if(movio){movio=false;e.stopPropagation();e.preventDefault()}},true);
 svg.addEventListener('dragstart',e=>e.preventDefault());
 svg.setAttribute('tabindex','0');svg.addEventListener('keydown',e=>{const s=v[2]*.12,k={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,-s],ArrowDown:[0,s]}[e.key];
  if(k){e.preventDefault();ir([v[0]+k[0],v[1]+k[1],v[2],v[3]])}else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(.7,null,1)}else if(e.key==='-'){e.preventDefault();zoom(1/.7,null,1)}});
 if(root.ResizeObserver)new ResizeObserver(()=>{if(svg.isConnected)pinta()}).observe(svg);
 svg.classList.add('libre');v=acota(v,o);pinta();return {ir,zoom,vista:()=>v.slice()}}
// Botones fijos de acercar y alejar; el contenedor .mapw debe tener _mapa.
const BOT='<div class="mzs"><button type="button" data-mz="in" aria-label="Acercar el mapa" title="Acercar">+</button><button type="button" data-mz="out" aria-label="Alejar el mapa" title="Alejar">−</button></div>';
root.PerfilaMapa={libre,acota,acerca,BOT};
if(root.document)root.document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mz]');if(!b)return;const w=b.closest('.mapw');if(w&&w._mapa)w._mapa.zoom(b.dataset.mz==='in'?.6:1/.6,null,1)});
if(typeof module!=='undefined'&&module.exports)module.exports=root.PerfilaMapa;
})(typeof window!=='undefined'?window:globalThis);
