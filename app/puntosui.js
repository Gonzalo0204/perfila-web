/* Perfila · puntos de intervención en pantalla (window.PerfilaPtsUI): tarjeta del paso 1, marcadores P1, P2… en el mapa de unidades vecinales,
   alerta de unidad de proyecto en el panel derecho y desglose por recinto del presupuesto. Las reglas y los textos están en puntos.js. */
(function(){
const PT=window.PerfilaPuntos,P_=()=>typeof cur!=='undefined'&&cur?projs[cur]:null;
let MARCA=null,ABIERTO=null,FILTRO='',DE=null;const DAT={};
const comKey=P=>String((P.claves||{}).comuna||'');
// Unidades vecinales de la comuna: se cargan una vez y quedan a mano para dibujar sin esperar.
async function cargar(P){const k=comKey(P);if(!k)return null;if(DAT[k]&&DAT[k].D)return DAT[k].D;await dcReady;const c=DCDATA&&PreinvGen.contexto(P,DCDATA);if(!c||!c.cut)return null;
 const D=await PerfilaTerr.uv(c.cut);DAT[k]={D,cut:c.cut};return D}
function datos(P){const d=DAT[comKey(P)];if(d)return d.D||null;const k=comKey(P);if(k){DAT[k]={D:null};cargar(P).then(D=>{if(!D)delete DAT[k];else if(P_()===P)refreshLive()}).catch(()=>{delete DAT[k]})}return null}
const abierto=(P,i)=>ABIERTO===null?i===0&&PT.multi(P):ABIERTO===i;
const co=u=>u?u.map(z=>z.toFixed(6)).join(', '):'';
function alertas(P){return PT.multi(P)?PT.guardia(datos(P),PT.lista(P),(P.claves||{}).distMax):[]}

function campo(i,c,l,v,x=''){const id=`pt-${i}-${c}`;return `<div class="f"><label for="${id}">${l}</label><input id="${id}" data-pt="${i}|${c}" type="text" value="${esc(v)}" autocomplete="off"${x}></div>`}
function fila(P,p,n){const i=p.i,op=abierto(P,i),marca=MARCA===i,u=p.uv?'UV '+p.uv:p.ubic?'Fuera de las UV':'Sin ubicar',al=alertas(P).some(a=>a.i===i),tn=PT.TEN.concat(p.ten==='compra'?[['compra','Por comprar']]:[]);
 return `<li class="ptr${al?' av':''}"><div class="pth"><span class="ptn">${p.cod}</span><button type="button" class="ptt" data-ptabre="${i}" aria-expanded="${op}"><b>${esc(p.nom||(i?'Recinto sin nombre':'Punto principal'))}</b><span class="st">${esc([u,p.zona?'Zona '+PT.zonaCod(p.zona):'',n>1?PT.TENN[p.ten]:'',p.sup?fmt(p.sup)+' m²':''].filter(Boolean).join(' · '))}</span></button>
 <button type="button" class="btn sec sm" data-ptmarca="${i}" aria-pressed="${marca}">${marca?'Toca el mapa…':p.ubic?'Mover en el mapa':'Ubicar en el mapa'}</button>${i?`<button type="button" class="del" data-ptquita="${i}" aria-label="Quitar ${p.cod}">×</button>`:''}</div>
 ${op?`<div class="grid ptf">${campo(i,'nom','Nombre del recinto',p.nom,' placeholder="Ej.: Multicancha Los Aromos"')}${campo(i,'dir','Dirección o ubicación',p.dir,' placeholder="Calle y número, o sector"')}${campo(i,'rol','Rol SII',p.rol,` placeholder="${p.ten==='bnup'?'No aplica en un BNUP':'Manzana-predio, ej.: 1234-56'}"`)}<div class="f"><label for="pt-${i}-sup">Superficie</label><div class="u"><input id="pt-${i}-sup" data-pt="${i}|sup" data-t="n" type="text" inputmode="decimal" autocomplete="off" value="${fmtIn(p.sup)}"><span>m²</span></div></div><div class="f"><label for="pt-${i}-ten">Tipo de tenencia</label><select id="pt-${i}-ten" data-pt="${i}|ten">${tn.map(([a,b])=>`<option value="${a}"${p.ten===a?' selected':''}>${b}</option>`).join('')}</select></div>${campo(i,'zona','Zona PRC',p.zona,' placeholder="Se completa al ubicarlo en el mapa"')}${campo(i,'ubic','Coordenadas (latitud, longitud)',co(p.ubic),' placeholder="Márcalo en el mapa o pega: -33,45, -70,65" inputmode="text"')}</div>`:''}</li>`}
/** Tarjeta "Puntos de intervención" bajo el mapa del paso 1. */
function tarjeta(P){if(DE!==cur){DE=cur;MARCA=ABIERTO=null;FILTRO=''}if(!PT.aplica(P))return '';const L=PT.lista(P),n=L.length,K=P.claves,U=[...new Set(L.map(p=>p.uv).filter(Boolean))],pob=(K.uvInfo||[]).reduce((a,x)=>a+num(x.p),0);
 return `<section class="card" id="pts" aria-label="Puntos de intervención"><div class="ch"><div><h2>Puntos de intervención</h2><p class="sub" style="margin:2px 0 0">${n>1?`${n} recintos en una sola unidad de proyecto, con un presupuesto y un código BIP.`:'El proyecto tiene un punto principal. Agrega otros si agrupas varios equipamientos del mismo sector en un solo estudio.'}</p></div></div>
 <ul class="ptl">${L.map(p=>fila(P,p,n)).join('')}</ul>
 <div class="row" style="gap:12px;align-items:center;flex-wrap:wrap;margin-top:12px"><button type="button" class="btn sec sm" data-ptadd="1">+ Agregar otro equipamiento / punto</button>${n>1?`<label class="st ptd" for="pt-dist">Distancia máxima al centro <input id="pt-dist" data-ptdist="1" type="text" inputmode="decimal" value="${String(num(K.distMax)||PT.DIST).replace('.',',')}"> km</label>`:''}</div>
 ${n>1?`<p class="st" style="margin:10px 0 0">${U.length?`Área de influencia directa: <b>${U.map(c=>'UV '+esc(c)).join(' + ')}</b>${(K.uv||[]).length>U.length?` y ${(K.uv||[]).length-U.length} marcada${(K.uv||[]).length-U.length>1?'s':''} a mano`:''}${pob?`, con <b>${fmt(pob)} habitantes</b> (Censo 2024). Cada unidad vecinal se cuenta una sola vez`:''}.`:'Ubica los puntos en el mapa para reunir sus unidades vecinales.'}</p>`:''}</section>`}

/** Marcadores numerados para el mapa de unidades vecinales; null si basta el punto rojo de siempre. */
function marcadores(P,X,Y){if(!PT.multi(P))return null;return PT.lista(P).filter(p=>p.ubic).map(p=>`<g class="mrec mptn" transform="translate(${X(p.ubic[1])} ${Y(p.ubic[0])})" pointer-events="none"><circle fill="var(--danger)" stroke="var(--bg-surface)" stroke-width="2" vector-effect="non-scaling-stroke"/><text text-anchor="middle" fill="var(--on-accent)" font-weight="700">${p.cod}</text><title>${esc(p.cod+(p.nom?' '+p.nom:'')+(p.uv?' · UV '+p.uv:''))}</title></g>`).join('')}
const leyenda=P=>PT.multi(P)?PT.lista(P).filter(p=>p.ubic).map(p=>`<span><b>${p.cod}</b> ${p.uv?'UV '+esc(p.uv):'fuera de las UV'}</span>`).join(''):'';
/** Con varios puntos, la UV donde cae uno de ellos es parte del área directa: no se quita tocándola. */
const fija=(P,c)=>PT.multi(P)?PT.lista(P).find(p=>p.uv===String(c))||null:null;
const redibuja=()=>{const m=document.getElementById('uv-map');if(m&&m._pinta)m._pinta()};

// Zona del PRC del punto, si la comuna tiene zonificación digital y nadie la escribió a mano.
async function zona(P,i){const u=PT.lista(P)[i]&&PT.lista(P)[i].ubic;if(!u||!window.PerfilaPRC)return;const d=DAT[comKey(P)];if(!d||!d.cut)return;
 let q=null;try{q=PerfilaPRC.consultar(await PerfilaPRC.load(d.cut),u[0],u[1])}catch(e){return}
 const p=PT.lista(P)[i];if(!p||String(p.ubic)!==String(u))return;const z=q&&q.zona?PerfilaPRC.propZona(q.zona).cod:'';
 if(i){const x=P.claves.puntos[i-1];if(x.zonaMano)return;x.zona=z}else P.claves.p1Zona=z;
 touch();pinta(P)}
function pinta(P){const n=document.getElementById('pts');if(P_()!==P||!n)return;const a=document.activeElement,id=a&&n.contains(a)?a.id:'';if(id&&/^INPUT$/.test(a.tagName)&&a.type==='text'&&a.dataset.sucio)return;
 n.outerHTML=tarjeta(P);if(id){const e=document.getElementById(id);if(e)e.focus({preventScroll:true})}}
// SNI: la población objetivo sigue a la suma de las UV mientras nadie haya escrito otra cifra (las vías lo hacen en autoBenef).
function poblar(P,antes){const K=P.claves,n=pobUVs(P).n,v=num(K.pobObj);if(!P.g||!PT.multi(P)||!n||(K.alcance||'inscrita')!=='inscrita'||(v&&v!==antes))return;K.pobObj=n;P.g.pobObj=n}
/** Tras mover, agregar o quitar un punto: UV de cada uno, unión en el área de influencia y población. */
async function alCambiar(P,i,un){const D=await cargar(P).catch(()=>null);if(D&&(un||PT.multi(P)||(P.claves.uvPts||[]).length)){const an=pobUVs(P).n;PT.sincronizar(P,D);uvSet(P,D);poblar(P,an);if(P_()===P&&document.getElementById('uv-res'))uvRes(P,D)}
 if(i!=null){if(i===0)P.claves.p1Zona='';zona(P,i)}else if(PT.multi(P))PT.lista(P).forEach(p=>{if(p.ubic&&!p.zona)zona(P,p.i)});
 touch();if(P_()!==P)return;kqChanged(true);redibuja();const m=document.getElementById('uv-map');if(un&&MARCA==null&&m&&m._cerca)m._cerca()}
/** Clic en el mapa con un punto en espera. Devuelve true si lo usó. */
function alTocar(P,lat,lon){if(MARCA==null)return false;const i=MARCA;MARCA=null;PT.poner(P,i,'ubic',[+lat.toFixed(6),+lon.toFixed(6)]);avisa();alCambiar(P,i,1);return true}
function avisa(){const m=document.getElementById('uv-map');if(m)m.classList.toggle('poner',MARCA!=null)}

document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-ptadd],[data-ptabre],[data-ptmarca],[data-ptquita],[data-ptfil]'),P=P_();if(!t||!P)return;const D=t.dataset;
 if(D.ptadd){PT.agregar(P);const n=PT.lista(P).length-1;ABIERTO=n;MARCA=n;avisa();alCambiar(P).then(()=>{const e=document.getElementById(`pt-${n}-nom`);if(e)e.focus({preventScroll:true})});return}
 if(D.ptabre!==undefined){const i=+D.ptabre;ABIERTO=abierto(P,i)?-1:i;pinta(P);return}
 if(D.ptmarca!==undefined){const i=+D.ptmarca;MARCA=MARCA===i?null:i;avisa();pinta(P);if(MARCA!=null){const m=document.getElementById('uv-map');if(m)m.scrollIntoView({block:'nearest',behavior:'smooth'})}return}
 if(D.ptquita!==undefined){const i=+D.ptquita,p=PT.lista(P)[i];if(p&&(p.nom||p.dir||p.ubic)&&!confirm(`¿Quitar ${p.cod}${p.nom?' ('+p.nom+')':''} del proyecto?`))return;PT.quitar(P,i);MARCA=null;ABIERTO=null;FILTRO='';avisa();alCambiar(P);return}
 if(D.ptfil!==undefined){DE=cur;FILTRO=D.ptfil;rerenderSec()}});
document.addEventListener('input',e=>{const t=e.target,D=t.dataset||{},P=P_();if(!P)return;
 if(D.ptdist){P.claves.distMax=num(parseN(t));touch();return}
 if(!D.pt)return;const [i,c]=D.pt.split('|');t.dataset.sucio='1';if(c==='ubic')return;
 PT.poner(P,+i,c,D.t==='n'?(reformat(t),parseN(t)):t.value);if(c==='zona'&&+i)P.claves.puntos[+i-1].zonaMano=t.value.trim()?1:0;if(c==='dir'&&+i===0&&P.v)markEdit(P,'v.direccion');touch()});
document.addEventListener('change',e=>{const t=e.target,D=t.dataset||{},P=P_();if(!P)return;
 if(D.tk&&/^[vg]\.partidas\|\d+\|4$/.test(D.tk)){setTimeout(rerenderSec,0);return}
 if(!D.pt)return;delete t.dataset.sucio;const [i,c]=D.pt.split('|');
 if(c==='ubic'){const s=t.value.trim(),m=s.match(/^(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)$/),u=m&&[1,2].map(k=>parseFloat(m[k].replace(',','.')));
  if(s&&(!u||u[0]<-57||u[0]>-17||u[1]<-110||u[1]>-66)){t.setCustomValidity('Escribe latitud y longitud, por ejemplo: -33.612, -70.605');t.reportValidity();t.setCustomValidity('');t.value=co(PT.lista(P)[+i].ubic);return}
  if(MARCA===+i){MARCA=null;avisa()}PT.poner(P,+i,'ubic',s?u:null);alCambiar(P,+i,1);return}
 touch();setTimeout(()=>kqChanged(true),0)});

/** Alerta ámbar del panel derecho (paso 1). */
function panel(P){const A=alertas(P);return A.length?`<div class="alert" role="status" style="margin:0">${A.map(a=>`<p style="margin:0 0 6px"><b>${a.cod}${a.nom?' · '+esc(a.nom):''}</b>: ${esc(a.motivos.join('; '))}.</p>`).join('')}<p style="margin:0">${esc(PT.AVISO)}</p></div>`:''}

// ---------- presupuesto ----------
const opciones=P=>[['','Todos']].concat(PT.lista(P).map(p=>[p.id,p.cod+(p.nom?' · '+p.nom:'')]));
/** Columna "Recinto / Punto" de las tablas de partidas (solo con varios puntos). */
const columna=P=>PT.multi(P)?[{t:'Recinto / Punto',w:150,sel:opciones(P).map(([a,b])=>[a,a?b:'Común a todos'])}]:[];
const filtro=P=>DE===cur&&PT.multi(P)&&opciones(P).some(x=>x[0]===FILTRO)?FILTRO:'';
const oculta=P=>{const f=filtro(P);return f?r=>(r[4]||'')!==f:null};
const nueva=(P,r)=>{const f=P&&filtro(P);if(f)r[4]=f;return r};
const chips=P=>PT.multi(P)?`<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 10px"><span class="st">Ver partidas de</span><div class="segc" role="radiogroup" aria-label="Filtrar por recinto">${opciones(P).map(([a,b])=>`<button type="button" role="radio" aria-checked="${filtro(P)===a}" class="${filtro(P)===a?'on ok':''}" data-ptfil="${esc(a)}">${esc(b)}</button>`).join('')}</div></div>`:'';
/** Mini desglose de la inversión por equipamiento; el total es el consolidado. */
function desglose(P,C){if(!PT.asignado(P))return '';const R=PT.inversion(P,C),t=R.reduce((a,r)=>a+r.monto,0);if(!R.length)return '';
 return card('Inversión por equipamiento',`<div class="scroll"><table class="dgl"><tbody>${R.map(r=>`<tr><td>${r.cod?`<span class="ptn">${r.cod}</span> `:''}${esc(r.nom||(r.cod?'Recinto sin nombre':''))} <span class="st">${r.n.length} partida${r.n.length>1?'s':''}</span></td><td>$${fmt(r.monto)} <span class="st">${(r.pct*100).toFixed(1).replace('.',',')}%</span></td></tr>`).join('')}<tr class="tot"><td>Total consolidado</td><td>$${fmt(t)}</td></tr></tbody></table></div>`,'Reparte el mismo presupuesto por recinto. El tope, el VAC y el CAE se calculan sobre el total.')}

window.PerfilaPtsUI={tarjeta,marcadores,leyenda,fija,alTocar,alCambiar,poblar,panel,alertas,columna,oculta,nueva,chips,desglose,marcando:()=>MARCA!=null};
})();
