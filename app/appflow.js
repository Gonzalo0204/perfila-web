
// Repinta la sección sin quitarle el foco ni el cursor a quien está escribiendo.
// Los mapas (unidades vecinales y PRC) se montan una vez: al redibujar el paso se reutiliza el mismo nodo si la comuna no cambió.
// Antes se reemplazaban por "Cargando el mapa…" y la página se movía al responder cualquier pregunta del paso.
// El lienzo central (#main) tiene su propio scroll: la ventana no se mueve.
const scY=()=>{const m=document.getElementById('main');return m?m.scrollTop:0},scTo=y=>{const m=document.getElementById('main');if(m)m.scrollTop=y};
const MAPAS=[['uv-map','uv-res'],['prc-map','prc-res']];
function mapasVivos(el){const K=(projs[cur]&&projs[cur].claves)||{},out=[];
 MAPAS.forEach(([m,r])=>{const a=el.querySelector('#'+m);if(a&&a.dataset.mounted&&a.dataset.com===String(K.comuna||'')&&a.children.length)out.push([m,a,r,el.querySelector('#'+r)])});return out}
function reponerMapas(el,keep){keep.forEach(([m,a,r,b])=>{const n=el.querySelector('#'+m);if(!n)return;n.replaceWith(a);const nr=el.querySelector('#'+r);if(nr&&b)nr.replaceWith(b)})}
function pintaSec(el){el=el||document.getElementById('sec');if(!el)return;const a=document.activeElement;let key=null,s=null,e2=null,idx=-1;
 const txt=a&&el.contains(a)&&(a.tagName==='TEXTAREA'||(a.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|file)$/.test(a.type)));
 if(txt){key=a.dataset.k?['data-k',a.dataset.k]:a.dataset.tk?['data-tk',a.dataset.tk]:a.id?['id',a.id]:null;try{s=a.selectionStart;e2=a.selectionEnd}catch(x){}if(!key)idx=[...el.querySelectorAll('input,textarea')].indexOf(a)}
 const y=scY(),keep=mapasVivos(el);el.innerHTML=PerfilaShell.vista(projs[cur]);reponerMapas(el,keep);
 if(txt){let n=null;if(key)n=key[0]==='id'?document.getElementById(key[1]):el.querySelector(`[${key[0]}="${CSS.escape(key[1])}"]`);else if(idx>=0)n=el.querySelectorAll('input,textarea')[idx];
  if(n){if(n.value!==a.value&&a.value!=null&&n.tagName===a.tagName)n.value=a.value;n.focus({preventScroll:true});try{if(s!=null)n.setSelectionRange(s,e2)}catch(x){}}scTo(y)}}
/* Perfila · flujo de formulación con preguntas clave dentro de cada paso, vías GORE (FRIL, Circular 33, 8%),
   redacción progresiva automática, inicio tipo dashboard y navegación del estudio por capítulos.
   Se carga antes del script principal: usa en tiempo de ejecución sus globales (projs, cur, tab, SECS, F, TB, card, esc, fmt, num…). */

// ---------- íconos (trazos estilo Lucide) ----------
const ICP={
 home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5V21h16"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 file:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
 bell:'<path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
 check:'<path d="M20 6 9 17l-5-5"/>',
 lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 chart:'<path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/>',
 coins:'<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
 spark:'<path d="M12 3l1.8 4.7 4.7 1.8-4.7 1.8L12 16l-1.8-4.7-4.7-1.8 4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
 dl:'<path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
 pin:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 right:'<path d="m9 18 6-6-6-6"/>',left:'<path d="m15 18-6-6 6-6"/>',
 pen:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
 copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
 alert:'<path d="M12 3 2 21h20z"/><path d="M12 10v5M12 18h.01"/>',
 refresh:'<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'};
const ic=(n,c='')=>`<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICP[n]||''}</svg>`;

// ---------- gráficos SVG ----------
function donut(seg,size=132,th=18){const tot=seg.reduce((a,s)=>a+s.v,0)||1,r=(size-th)/2,c=2*Math.PI*r;let off=0;
 return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${esc(seg.map(s=>s.l+': '+s.v).join(', '))}"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--bg-elevated)" stroke-width="${th}"/>${seg.filter(s=>s.v).map(s=>{const L=c*s.v/tot,el=`<circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${s.c}" stroke-width="${th}" stroke-dasharray="${L} ${c-L}" stroke-dashoffset="${-off}" transform="rotate(-90 ${size/2} ${size/2})"/>`;off+=L;return el}).join('')}<text x="50%" y="50%" text-anchor="middle" dy=".35em" font-size="22" font-weight="700" fill="var(--text-primary)">${seg.reduce((a,s)=>a+s.v,0)}</text></svg>`}
function ring(p,size=64,th=7,col='var(--accent)'){const r=(size-th)/2,c=2*Math.PI*r,L=c*Math.max(0,Math.min(100,p))/100;
 return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Avance ${p}%"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--bg-elevated)" stroke-width="${th}"/><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="${th}" stroke-linecap="round" stroke-dasharray="${L} ${c}" transform="rotate(-90 ${size/2} ${size/2})"/><text x="50%" y="50%" text-anchor="middle" dy=".35em" font-size="${size/4.2}" font-weight="700" fill="var(--text-primary)">${p}%</text></svg>`}
function gauge(p,w=120){const h=w/2+8,r=w/2-8,cx=w/2,cy=w/2,a=Math.PI*(1-Math.max(0,Math.min(100,p))/100),x=cx+r*Math.cos(a),y=cy-r*Math.sin(a);
 return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="M8 ${cy} A${r} ${r} 0 0 1 ${w-8} ${cy}" fill="none" stroke="var(--bg-elevated)" stroke-width="10" stroke-linecap="round"/><path d="M8 ${cy} A${r} ${r} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="var(--accent)" stroke-width="10" stroke-linecap="round"/></svg>`}
function sparkBars(vals,w=110,h=40,col='var(--accent)'){const n=vals.length||1,mx=Math.max(1,...vals),bw=Math.min(12,Math.max(4,(w-(n-1)*4)/n));
 return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${vals.map((v,i)=>{const bh=Math.max(3,v/mx*h);return `<rect x="${i*(bw+4)}" y="${h-bh}" width="${bw}" height="${bh}" rx="3" fill="${i===vals.length-1?col:'var(--border-strong)'}"/>`}).join('')}</svg>`}

// ---------- vías ----------
const VCOL={sni:'var(--sni)',s31:'var(--s31)',fril:'var(--fril)',c33:'var(--c33)',f8:'var(--f8)'};
const VNOM={sni:'SNI',s31:'Menor a 5.000 UTM',fril:'FRIL',c33:'Circular 33',f8:'FNDR 8%'};
// Vía para mostrar (etiqueta y color): el menor a 5.000 UTM usa el motor del SNI genérico, pero es otra vía para el usuario.
// IA amarrada a su proyecto: aunque el usuario abra otro mientras tanto, el uso se descuenta del que corresponde.
function iaDe(P){const sm=(typeof SAMPLE!=='undefined'&&SAMPLE)||null;return sm&&window.PerfilaPlan?PerfilaPlan.ia(sm,P):sm}
const viaV=P=>PerfilaS31.es(P)?'s31':viaDe(P);
const viaDe=P=>P&&PerfilaV.esVia(P)?P.v.via:PerfilaV.viaDeFondo((P&&P.claves&&P.claves.fondo)||(P&&P.meta&&P.meta.fuente)||'');
const vtag=via=>`<span class="vtag"><i style="background:${VCOL[via]||'var(--border-strong)'}"></i>${esc(VNOM[via]||'Por definir')}</span>`;
const SECS_VIA={
 fril:[{t:'Identificación',d:'Cap. 1',caps:[0]},{t:'Diagnóstico y justificación',d:'Cap. 2 y 3',caps:[1]},{t:'Descripción del proyecto',d:'Cap. 4',caps:[2]},{t:'Presupuesto',d:'Cap. 5',caps:[3]},{t:'Cronograma y operación',d:'Cap. 6 y 7',caps:[4]},{t:'Antecedentes de postulación',d:'Cap. 8',caps:[5]},{t:'Revisión y descarga',d:'Documento final',caps:[]}],
 c33:[{t:'Identificación',d:'Cap. 1',caps:[0]},{t:'Diagnóstico y justificación',d:'Cap. 2 y 3',caps:[1]},{t:'Solución y evaluación',d:'Cap. 4 y 5',caps:[2]},{t:'Presupuesto',d:'Cap. 6',caps:[3]},{t:'Cronograma y operación',d:'Cap. 7 y 8',caps:[4]},{t:'Antecedentes de postulación',d:'Cap. 9',caps:[5]},{t:'Revisión y descarga',d:'Documento final',caps:[]}],
 f8:[{t:'Organización y proyecto',d:'Cap. 1',caps:[0]},{t:'Diagnóstico y fundamentación',d:'Cap. 2 y 3',caps:[1]},{t:'Objetivos y actividades',d:'Cap. 4',caps:[2]},{t:'Presupuesto',d:'Cap. 5',caps:[3]},{t:'Cronograma',d:'Cap. 6',caps:[4]},{t:'Antecedentes de postulación',d:'Cap. 7',caps:[5]},{t:'Revisión y descarga',d:'Documento final',caps:[]}]};
const FONDOS=[
 {f:'FNDR, Subtítulo 31.02',via:'sni',t:'FNDR · SNI',d:'Proyectos de 5.000 UTM o más: estudio preinversional con recomendación (RS) del MDSF. 74 tipologías.'},
 {f:PerfilaS31.FONDO,via:'s31',t:'Menor a 5.000 UTM',d:'Proyectos del Subtítulo 31 exentos de RS: los revisa directamente el Gobierno Regional. Registro en el BIP.'},
 {f:'FRIL, Subtítulo 33',via:'fril',t:'FRIL',d:'Obras menores municipales sin RS: plazas, sedes, veredas, multicanchas, luminarias.'},
 {f:'FNDR, Circular 33',via:'c33',t:'Circular 33',d:'Conservación, vehículos y equipos, estudios propios del giro y emergencia.'},
 {f:'FNDR 8%, Subtítulo 24',via:'f8',t:'FNDR 8%',d:'Concursos para organizaciones y municipios: cultura, deporte, social, ambiente, seguridad.'}];
const FONDOS_SNI2=[['Sectorial MINSAL, Subtítulo 31.02','Sectorial MINSAL (SNI)'],['Mixto FNDR y MINSAL, Subtítulo 31.02','Mixto FNDR + MINSAL (SNI)']];
// Frase corta del nodo central de los árboles (core/textos.js → window.PerfilaTxt).
const nodoCorto=(c,t)=>String(c||'').trim()||(window.PerfilaTxt?PerfilaTxt.resumirNodo(t):String(t||''));
function nodoPh(P,k){const t=k==='p'?(P.problema||{}).central:(P.objetivos||{}).general;return t?nodoCorto('',t):'Se completa con el texto de arriba'}
// La frase corta viene propuesta desde el texto largo; si el usuario la edita, se respeta. Vacía = vuelve a la propuesta.
const NODO_K={p:['problema','central','centralCorto'],o:['objetivos','general','generalCorto']};
function syncCorto(P,k){const [o,l,c]=NODO_K[k],key=o+'.'+c;P[o]=P[o]||{};const ed=(P.edit||{})[key]&&String(P[o][c]||'').trim();if(!ed){if(P.edit)delete P.edit[key];P[o][c]=P[o][l]?nodoCorto('',P[o][l]):''}return P[o][c]}
// Al escribir el texto largo, la propuesta corta se actualiza en pantalla (si el usuario no la editó).
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.k;if(!cur||!projs[cur]||(k!=='problema.central'&&k!=='objetivos.general'))return;const P=projs[cur],n=k==='problema.central'?'p':'o',ck=NODO_K[n][0]+'.'+NODO_K[n][2];setTimeout(()=>{if((P.edit||{})[ck]&&String(get(P,ck)||'').trim())return;const v=syncCorto(P,n),el=document.querySelector('[data-k="'+ck+'"]');if(el&&document.activeElement!==el)el.value=v},0)});
function FCorto(P,k){syncCorto(P,k);const p=k==='p';return F(NODO_K[k][0]+'.'+NODO_K[k][2],(p?'Problema central':'Objetivo general')+' para el árbol (máx. 25 palabras)',{area:1,rows:2,ph:p?'Se propone sola al escribir el problema central':'Se propone sola al escribir el objetivo general',h:'Propuesta a partir del texto de arriba, para la caja central '+(p?'del árbol de problemas':'del árbol de objetivos')+'. Edítala si no te gusta; si la borras, vuelve la propuesta.'})}
// Rol de avalúo SII válido: números distintos de cero (manzana-predio). "00" o vacío no se imprime en el documento.
const rolOK=r=>/[1-9]/.test(String(r||''))&&/^\d{1,6}(\s*-\s*\d{1,5})?$/.test(String(r||'').trim());
let kqAbrir={fondo:false,tipo:false};
// Bases del 8% de cada región (core/modalidades/fndr_8_regiones.json): al llegar se redibuja el paso para mostrar su monto y plazo.
if(window.PerfilaVia)PerfilaVia.cargarBases8((((document.querySelector('script[src*="viascfg.js"]')||{}).src||'').match(/v=([\w.-]+)/)||[])[1]).then(()=>{if(cur&&projs[cur]&&projs[cur].v&&projs[cur].v.via==='f8'&&document.getElementById('sec'))try{rerenderSec()}catch(e){}});
window.addEventListener('perfila-elig',()=>{if(cur&&projs[cur]&&document.getElementById('sec'))try{rerenderSec()}catch(e){}});
// ---------- Elegibilidad por comuna (core/elegibilidad.js + core/comunas_fril_2026.json) ----------
// Orden del paso 1: comuna → líneas y tipologías disponibles para esa comuna → requisitos de la tipología.
const LINEA_VIA={fril:'fril',s31:'fndr_menor_5000',sni:'fndr_sni',c33:'circular_33',f8:'fndr_8'};
const comunaOK=K=>!!(K&&K.comuna&&findCom(K.comuna));
function montoElig(P){try{if(PerfilaS31.es(P)&&P.g)return PerfilaS31.calc(P).monto||0;if(PerfilaV.esVia(P))return PerfilaV.calc(P).total||0}catch(e){}return 0}
function tipoElig(P){const S=P.s31||{};if(PerfilaS31.es(P)&&S.cat)return S.cat+' '+S.sub;if(PerfilaV.esVia(P))return P.v.tip;if(PerfilaG2.esGen(P)){const T=PerfilaG2.tipo(P.g.tip)||{};return (T.nombre||P.g.tip||'')+' '+(P.g.tip||'')}return ''}
// conTipo=false: solo comuna y monto (para elegir la línea); true: también la tipología elegida.
function elig(P,conTipo){const E=window.PerfilaElig,K=P.claves||{};if(!E||!comunaOK(K))return null;const c=findCom(K.comuna);
 return E.evaluarElegibilidad({comuna:c[0],region:K.region||c[1],tipologia:conTipo?tipoElig(P):'',tipologiaNombre:conTipo?tipoNom(P):'',monto:montoElig(P),linea:conTipo?LINEA_VIA[viaV(P)]:''})}
const bloqDe=(E,via)=>E&&E.bloqueadas.find(b=>b.linea===LINEA_VIA[via]);
// Si la comuna es urbana de la RM, FRIL queda bloqueado y se preselecciona la línea recomendada (menor a 5.000 UTM).
function eligPresel(P){const K=P.claves;if(K.fondo||kqAbrir.fondo)return;const E=elig(P,false);if(!E||!bloqDe(E,'fril')||E.recomendada!=='fndr_menor_5000')return;
 elegirFondo(P,PerfilaS31.FONDO);P.eligPresel=1;if(typeof touch==='function')touch()}
function kqComuna(P){const K=P.claves,ok=comunaOK(K);
 return `<h3>¿En qué comuna se ubica el proyecto?</h3><p class="st" style="margin:0 0 8px">Primero la comuna: con ella Perfila muestra solo las líneas de financiamiento y las tipologías que puede usar.</p><div class="grid">${qk('comuna','Comuna *',{list:'dl-com',ph:'Escribe y elige de la lista'})}${qk('region','Región',{sel:[['','Se completa con la comuna']].concat(REGIONES.map(r=>[r,r]))})}</div>${dl('dl-com',COMUNAS.map(c=>c[0]))}${ok?'':`<p class="st" style="margin-top:8px">Elige la comuna de la lista para ver las líneas y tipologías disponibles.</p>`}`}
// Requisitos adicionales de la tipología elegida (p. ej., guía SbN en áreas verdes).
function kqRequisitos(P){if(!P.claves.tipo)return '';const E=elig(P,true);if(!E||!E.requisitosAdicionales.length)return '';
 return `<div class="alert info" style="margin-top:12px"><b>Requisitos adicionales de esta tipología:</b><ul style="margin:6px 0 0;padding-left:18px">${E.requisitosAdicionales.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></div>`}
// Aviso de bloqueo de la línea elegida (comuna, tipología o monto). También lo usa la revisión para no descargar.
function eligBloqueo(P){const E=elig(P,true);return E&&E.linea&&!E.linea.elegible?E.linea.motivo:''}
function eligAlerta(P){const m=eligBloqueo(P);if(!m)return '';const E=elig(P,false),alt=E&&E.recomendada&&E.recomendada!==LINEA_VIA[viaV(P)]?FONDOS.find(x=>LINEA_VIA[x.via]===E.recomendada):null;
 return `<div class="alert bad" role="alert"><b>Esta línea no está disponible:</b> ${esc(m)}${alt?` <button type="button" class="btn sm sec" data-fondo="${esc(alt.f)}" style="margin-left:6px">Cambiar a ${esc(alt.t)}</button>`:''}</div>`}
function elegirFondo(P,f){const K=P.claves;const prev=viaDe(P),via=PerfilaV.viaDeFondo(f);K.fondo=f;P.meta.fuente=f;
 if(via!==prev||(via==='sni'&&PerfilaV.esVia(P))||(PerfilaS31.es(P)&&K.tipo==='sar')){K.tipo='';P.tipologia='';delete P.g;delete P.v}
 s31Fix(P);
 kqAbrir.fondo=false;kqAbrir.tipo=!K.tipo}
function elegirTipoX(P,id){const K=P.claves;if(P.s31){delete P.s31.cat;delete P.s31.sub}
 if(id.startsWith('v:')){const tid=id.slice(2);if(!P.v||P.v.tip!==tid)P.v=PerfilaV.nuevoV(tid);P.tipologia=id;K.tipo=id;delete P.g}
 else{delete P.v;elegirTipo(P,id)}
 kqAbrir.tipo=false}
function tipoNom(P){if(!P)return '';if(P.s31&&P.s31.cat&&PerfilaS31.es(P))return P.s31.cat+' · '+P.s31.sub;if(PerfilaV.esVia(P)){const T=PerfilaV.tipo(P.v.tip);return T?T.nombre:''}if(!P.tipologia||P.tipologia==='sar')return P.claves&&!P.claves.tipo&&!P.claves.generado?'Tipología por definir':'SAR';const T=PerfilaG2.tipo(P.tipologia);return T?T.nombre.split(':')[0].split(' (')[0]:P.tipologia}

// ---------- preguntas clave por paso ----------
const PROBX=()=>PerfilaV.PROB;
// Tipo de intervención (proceso SNI): define si el diagnóstico habla de algo que existe (mejoramiento, reposición…) o de una obra nueva.
function kqAccion(P){const T=PerfilaV.tipo(P.v.tip)||{};if(!['obra','cons','vial','emerg'].includes(T.kind))return '';const a0=PerfilaV.accDe(Object.assign({},P,{v:Object.assign({},P.v,{accion:''})}));
 const ops=PerfilaV.ACCS.filter(a=>a!=='Adquisición'&&(T.kind==='obra'||!['Construcción','Ampliación'].includes(a)));
 return `<div class="grid" style="margin-bottom:14px">${F('v.accion','Tipo de intervención',{sel:[['','Según el nombre: '+a0]].concat(ops.map(a=>[a,a])),h:'Mejoramiento, reposición o ampliación significan que la obra ya existe: el diagnóstico no dirá que "no existe".'})}</div>`}
// Tipo de intervención en el SNI genérico (igual que en las vías): mejoramiento, reposición, etc. significan que ya existe.
function accGen(P){const g=P.g||{};if(g.accion&&PerfilaV.ACCS.includes(g.accion))return g.accion;const n=String((P.meta||{}).nombre||'').trim().toLowerCase();return PerfilaV.ACCS.find(a=>n.startsWith(a.toLowerCase()))||'Construcción'}
function kqAccionGen(P){const a0=accGen(Object.assign({},P,{g:Object.assign({},P.g,{accion:''})}));
 return `<div class="grid" style="margin-bottom:14px">${F('g.accion','Tipo de intervención',{sel:[['','Según el nombre: '+a0]].concat(PerfilaV.ACCS.map(a=>[a,a])),h:'Mejoramiento, reposición, ampliación o normalización significan que la infraestructura ya existe: el diagnóstico no dirá que "no existe".'})}</div>`}
function chipsV(P){const T=PerfilaV.tipo(P.v.tip)||{},ex=PerfilaV.existeDe&&PerfilaV.existeDe(P),ks=[...new Set((T.prob||[]).concat(P.v.problemas||[]))].filter(k=>!(ex&&k==='inexistente'));return `<div class="chips">${ks.map(k=>`<label><input type="checkbox" data-probv="${k}"${(P.v.problemas||[]).includes(k)?' checked':''}> ${esc(PROBX()[k].t)}</label>`).join('')}</div>`}
function fondoSel(K,P){const f=FONDOS.find(x=>x.f===K.fondo)||{t:K.fondo,via:'sni',d:''};const E=P?elig(P,false):null;
 const bl=E?E.bloqueadas.filter(b=>FONDOS.some(x=>LINEA_VIA[x.via]===b.linea)&&!(K.fondo&&LINEA_VIA[viaV(P)]===b.linea)):[];
 const blTxt=bl.map(b=>{const x=FONDOS.find(y=>LINEA_VIA[y.via]===b.linea);return `<p class="st" style="margin:8px 0 0"><b>${esc(x.t)} no disponible:</b> ${esc(b.motivo)}</p>`}).join('');
 if(K.fondo&&!kqAbrir.fondo)return `<div class="selrow"><div><span>Fondo</span><b>${vtag(viaV({claves:K,meta:{}}))} ${esc(K.fondo)}</b>${P&&P.eligPresel&&E&&E.recomendada===LINEA_VIA[viaV(P)]?' <span class="st">· recomendada para '+esc(findCom(K.comuna)[0])+'</span>':''}</div><button class="btn sm sec" type="button" data-kqopen="fondo">Cambiar</button></div>${blTxt}`;
 return `<h3>¿A qué fondo postulas?</h3>${E?`<p class="st" style="margin:0 0 8px">Líneas disponibles para ${esc(findCom(K.comuna)[0])}.</p>`:''}<div class="vias">${FONDOS.filter(x=>!bloqDe(E,x.via)).map(x=>{const rec=E&&E.recomendada===LINEA_VIA[x.via];return `<button type="button" class="via${K.fondo===x.f?' on':''}" data-fondo="${esc(x.f)}" aria-pressed="${K.fondo===x.f}"><span class="vh"><i style="background:${VCOL[x.via]}"></i>${esc(x.t)}${rec?' <span class="st" style="font-weight:600;color:var(--ok)">· Recomendada</span>':''}</span><span>${esc(x.d)}</span></button>`}).join('')}</div>
 ${blTxt}
 <p class="st" style="margin-top:8px">Salud también puede postular por ${FONDOS_SNI2.map(([a,b])=>`<button type="button" class="lnk" data-fondo="${esc(a)}">${esc(b)}</button>`).join(' o ')}.</p>`}
function tipoSel(P){const K=P.claves,via=viaDe(P);if(!K.fondo)return '';if(!K.tipo&&bloqDe(elig(P,false),viaV(P)))return '';
 if(K.tipo&&!kqAbrir.tipo)return `<div class="selrow"><div><span>Tipología</span><b>${esc(tipoNom(P))}</b></div><button class="btn sm sec" type="button" data-kqopen="tipo">Cambiar</button></div>`;
 if(PerfilaS31.es(P))return s31Picker(P);
 if(via==='sni')return `<h3>¿Qué tipo de proyecto es?</h3>`+tipoPicker(K);
 let L=PerfilaV.tiposDe(via),nota='';const E=via==='fril'?elig(P,false):null;
 if(E&&window.PerfilaElig&&E.elegibles.includes('fril')&&!E.avisos.length){const cfg=PerfilaElig.FRIL_2026;L=L.filter(t=>PerfilaElig.tipologiaFril(t.id));nota=`<p class="st" style="margin:0 0 8px">FRIL ${esc(String(cfg.anio))} (${esc(cfg.resolucion)}) en ${esc(findCom(K.comuna)[0])}: solo ${esc(cfg.lineamiento)}. Plazas, sedes, canchas y otras obras van por la línea menor a 5.000 UTM.</p>`}
 return `<h3>¿Qué tipo de iniciativa es?</h3>${nota}<div class="opt">${L.map(t=>`<button type="button" class="oc${K.tipo==='v:'+t.id?' on':''}" data-tipo="v:${t.id}"><b>${esc(t.nombre)}</b><span>${esc({obra:'Obra',cons:'Conservación',vial:'Conservación vial',anf:'Activo no financiero',estudio:'Estudio',emerg:'Emergencia',f8:'Línea concursable'}[t.kind])}</span></button>`).join('')}</div>`}
// Tipología en la vía menor a 5.000 UTM: primero las categorías del instructivo regional; el catálogo completo solo como interés regional.
const CATS_GEN=()=>PerfilaS31.CATS_RM;
function s31Picker(P){const K=P.claves,R=PerfilaS31.reglas(P),S=P.s31||{},cats=R.cats||CATS_GEN(),reg=!!R.cats;
 if(kqAbrir.s31all)return `<h3>Otra tipología</h3><p class="st" style="margin:0 0 8px">${reg?'Fuera de las categorías del instructivo solo se puede postular si la iniciativa es de interés regional, validada por el Gobernador.':'Cualquier tipología del SNI, si tu Gobierno Regional la financia en esta modalidad.'} <button type="button" class="lnk" data-s31all="0">Volver a las categorías</button></p>`+tipoPicker(K);
 return `<h3>¿Qué tipo de proyecto es?</h3><p class="st" style="margin:0 0 10px">${reg?'Categorías que financia '+esc(R.nombre.split(',')[0])+' en esta modalidad (instructivo, punto 5.2.1).':'Las categorías más usadas por los municipios en esta modalidad. Revisa cuáles financia tu Gobierno Regional.'}</p>
 <div class="cat31">${cats.map(c=>`<section><b>${esc(c.t)}</b><span class="st">${esc(c.d)}</span><div class="chips31">${c.items.map(([n,id])=>{const on=S.cat===c.t&&S.sub===n;return `<button type="button" class="${on?'on':''}" aria-pressed="${on}" data-s31tip="${esc(c.t+'|'+n+'|'+id)}">${esc(n)}</button>`}).join('')}</div></section>`).join('')}</div>
 <p class="st" style="margin-top:10px">¿No está en la lista? <button type="button" class="lnk" data-s31all="1">${reg?'Elegir otra tipología (interés regional)':'Ver todas las tipologías del SNI'}</button></p>`}
function elegirS31(P,v){const [c,n,id]=v.split('|');elegirTipoX(P,id);const S=PerfilaS31.asegurar(P);S.cat=c;S.sub=n;S.tipoOK='si';S.interes=false;kqAbrir.s31all=false;s31Fix(P)}
// Vía menor a 5.000 UTM: filtro de admisibilidad en el paso 1 (exclusiones del Ord. N° 40, etapa, tipologías regionales) y reglas regionales editables.
function s31Fix(P){if(!PerfilaS31.es(P))return;PerfilaS31.asegurar(P);if(P.g&&!['ejecucion','diseno'].includes(P.g.etapa))P.g.etapa='ejecucion'}
function kqS31(P){if(!PerfilaS31.es(P)||!P.claves.tipo||!P.g)return '';const S=PerfilaS31.asegurar(P),C=PerfilaS31.calc(P),R=C.R,f$=x=>'$'+Math.round(x).toLocaleString('es-CL'),u1=x=>(Math.round(x*10)/10).toLocaleString('es-CL');
 const malos=[];if(C.supera)malos.push(`el costo (${u1(C.utmMonto)} UTM) llega o supera las 5.000 UTM`);C.si.forEach(([k,q])=>malos.push(q.replace(/^¿|\?$/g,'').replace(/^(Es|Requiere|Lo postula|El terreno requiere)/,m=>m.toLowerCase())));
 if(C.etapa==='diseno'&&!R.diseno)malos.push('tu Gobierno Regional no financia diseños en esta modalidad');
 const est=malos.length?`<div class="alert bad"><b>No calza como proyecto menor a 5.000 UTM:</b> ${esc(malos.join('; '))}. Debe postular por el SNI con informe del MDSF. <button type="button" class="btn sm sec" data-fondo="FNDR, Subtítulo 31.02" style="margin-left:6px">Cambiar a FNDR · SNI</button></div>`
  :`<div class="alert info">${C.monto?`Costo actual <b>${f$(C.monto)}</b> = <b>${u1(C.utmMonto)} UTM</b> de 5.000 (tope ${f$(C.tope)}, ${esc(R.utmRef||'UTM de referencia')}).`:'El costo se compara con el tope de 5.000 UTM cuando ingreses la inversión estimada.'} ${C.sinResp.length?'Confirma abajo que no se cumple ninguna de las condiciones que la excluyen: así no debe pasar por el MDSF.':'Sin exclusiones: la revisa directamente el Gobierno Regional.'}</div>`;
 const yn=[['','Elige'],['no','No'],['si','Sí']];
 const ex=exclS31(P,S);
 const dis=C.etapa==='diseno'?F('s31.preinv','¿Tiene preinversión aprobada (prefactibilidad o factibilidad RS) o un estudio básico de los últimos 5 años?',{sel:yn,h:'Sin eso, un diseño no queda exento del MDSF'}):'';
 const tip=R.tipos&&!S.cat?`<div class="f wide"><label>Tipologías que financia tu Gobierno Regional en esta modalidad</label><p class="st" style="margin:2px 0 6px">${esc(R.tipos)}</p></div>${F('s31.tipoOK','¿Tu proyecto está entre esas tipologías?',{sel:yn})}${S.tipoOK==='no'?F('s31.interes','',{chk:'Es de interés regional y está validado por el Gobernador'}):''}`:'';const dep=R.depPlaza&&S.sub==='Espacios deportivos en plazas'?`<p class="st" style="grid-column:1/-1">En plazas, al menos el 50% del presupuesto debe tener enfoque deportivo (regla regional).</p>`:'';const sbn=R.sbn&&S.cat==='Áreas verdes'&&!(elig(P,true)||{requisitosAdicionales:[]}).requisitosAdicionales.length?`<p class="st" style="grid-column:1/-1">Áreas verdes y paisajismo: deben cumplir la Guía de Diseño con Soluciones basadas en la Naturaleza (SbN).</p>`:'';
 const reg=`<details style="margin-top:12px"><summary class="st"><b>Reglas de tu Gobierno Regional</b> (editables): ${esc(R.nombre)}</summary><p class="st" style="margin:6px 0 10px">${esc(R.instructivo||'')} Cambian por región y año: ajústalas a tu instructivo.</p><div class="grid">
  ${F('s31.preset','Instructivo base',{sel:[['','Según la región'+(P.claves.region?' ('+P.claves.region+')':'')],['def','Regla nacional'],['rm','Gobierno de Santiago (RM) 2026']]})}
  ${F('s31.reg.utm','Valor UTM de referencia',{n:'$',h:'Por defecto '+f$(R.utm)+' ('+(R.utmRef||'')+')'})}
  ${F('s31.reg.utmRef','¿De qué mes es esa UTM?',{ph:R.utmRef||'Ej.: UTM de enero de 2026'})}
  ${F('s31.reg.diseno','¿Financia la etapa de diseño?',{sel:[['','Según el instructivo ('+(R.diseno?'sí':'no')+')'],['si','Sí'],['no','No']]})}
  ${F('s31.reg.horizonte','Horizonte de evaluación',{n:'años',h:R.horizonte?'Por defecto '+R.horizonte+' años':'En blanco: el de la metodología de la tipología'})}
  ${F('s31.reg.plazoObs','Plazo para responder observaciones',{n:'días',h:'Días corridos; en blanco si el instructivo no lo fija'})}
  ${F('s31.reg.sbn','¿Exige la guía de Soluciones basadas en la Naturaleza?',{sel:[['','Según el instructivo ('+(R.sbn?'sí':'no')+')'],['si','Sí'],['no','No']]})}
  ${F('s31.reg.tipos','Tipologías que financia',{area:1,rows:3,h:'En blanco: no hay lista regional y se acepta cualquier tipología'})}</div></details>`;
 return `<h3 style="margin-top:16px">¿Calza como proyecto menor a 5.000 UTM?</h3>${est}${ex}<div class="grid">${dis}${tip}${dep}${sbn}</div>${reg}`}
// Las 7 exclusiones (Ord. N° 40/2024 y punto 5.4 de la Res. Ex. 453/2026) en una sola pregunta: "ninguna" o marcar las que aplican.
// Cada una queda como 'si'/'no' en P.s31.excl: la usan la tabla de admisibilidad del Word y la validación del motor.
function exclS31(P,S){const ex=S.excl||{},L=PerfilaS31.EXCL,algSi=L.some(([k])=>ex[k]==='si'),todasNo=L.every(([k])=>ex[k]==='no'),modo=S.exclModo||(algSi?'si':todasNo?'no':'');
 const corto=q=>q.replace(/^¿|\?$/g,'').replace(/^(Es|Requiere|Lo postula|El terreno requiere)/,m=>m.toLowerCase());
 return `<div class="f wide" style="margin-top:4px"><label>¿Se cumple alguna de estas condiciones? *</label><div class="seg" role="radiogroup" aria-label="Condiciones que excluyen de la modalidad"><label class="segop${modo==='no'?' on':''}"><input type="radio" name="s31exm" data-s31exm="no"${modo==='no'?' checked':''}> No, ninguna <span>Lo habitual en plazas, veredas, canchas y luminarias</span></label><label class="segop${modo==='si'?' on':''}"><input type="radio" name="s31exm" data-s31exm="si"${modo==='si'?' checked':''}> Sí, alguna <span>Marca cuáles: el proyecto debe ir al MDSF</span></label></div>
 ${(()=>{const ul=`<ul class="excl31">${L.map(([k,q,h])=>`<li><label class="${modo==='si'?'':'off'}"><input type="checkbox" data-s31ex="${k}"${ex[k]==='si'?' checked':''}${modo==='si'?'':' disabled'}><span>${esc(corto(q).replace(/^\w/,c=>c.toUpperCase()))}${h?`<small>${esc(h)}</small>`:''}</span></label></li>`).join('')}</ul>`;
  return modo==='no'?`<details class="excl31d"><summary class="st">Ninguna de las 7 condiciones del instructivo (punto 5.4). Ver la lista</summary>${ul}</details>`:`${ul}<p class="st" style="margin:6px 0 0">Instructivo, punto 5.4: iniciativas que no se pueden presentar en esta modalidad.</p>`})()}</div>`}
document.addEventListener('change',e=>{const el=e.target;if(!cur||!projs[cur]||!(el.dataset.s31exm||el.dataset.s31ex))return;const P=projs[cur],S=PerfilaS31.asegurar(P);
 if(el.dataset.s31exm){S.exclModo=el.dataset.s31exm;PerfilaS31.EXCL.forEach(([k])=>{if(S.exclModo==='no'||!S.excl[k])S.excl[k]='no'})}
 else{S.excl[el.dataset.s31ex]=el.checked?'si':'no';S.exclModo='si'}
 touch()},true);
// Obras territoriales (calles, veredas, plazas, canchas, luminarias, alarmas): se ubican por sector o villa, no por establecimiento.
const LUG_TERR=['seguridad','alumbrado','deporte','espacio','peatonal','vial'];
const lugTerr=P=>PerfilaS31.es(P)||LUG_TERR.includes(lugTema(P));
const qk=(k,l,o)=>F('claves.'+k,l,o);
// ¿Obra nueva o recinto existente? Se pregunta antes del lugar: define la acción (Construcción o Mejoramiento) y qué se pide como lugar.
function nuevoAplica(P){if(PerfilaV.esVia(P)){const T=PerfilaV.tipo(P.v.tip)||{};return ['obra','vial'].includes(T.kind)}return PerfilaG2.esGen(P)}
function esNuevo(P){if(!nuevoAplica(P))return false;return PerfilaV.esVia(P)?!PerfilaV.existeDe(P):accGen(P)==='Construcción'}
function kqNuevo(P){if(!nuevoAplica(P))return '';const nv=esNuevo(P);
 return `<div class="f wide"><label>¿Es una obra nueva o un recinto que ya existe? *</label><div class="seg" role="radiogroup" aria-label="Obra nueva o recinto existente"><label class="segop${nv?' on':''}"><input type="radio" name="nuevo" data-nuevo="si"${nv?' checked':''}> Obra nueva <span>Construcción en un terreno o sector donde hoy no existe</span></label><label class="segop${nv?'':' on'}"><input type="radio" name="nuevo" data-nuevo="no"${nv?'':' checked'}> Ya existe <span>Mejoramiento, reposición, ampliación o normalización de un recinto que funciona</span></label></div></div>`}
function setNuevo(P,nv){const lk=P.v?'v':'g',o=P[lk],prev=PerfilaV.esVia(P)?PerfilaV.accDe(P):accGen(P);
 let a=nv?'Construcción':(prev==='Construcción'?'Mejoramiento':prev);o.accion=a;
 const n=String(P.meta.nombre||''),w=PerfilaV.ACCS.concat(['Diseño']).find(x=>n.toLowerCase().startsWith(x.toLowerCase()+' '));if(w&&w!==a&&!(w==='Diseño'&&nv))P.meta.nombre=a+n.slice(w.length);
 if(!nv){if(P.v)P.v.problemas=(P.v.problemas||[]).filter(x=>x!=='inexistente');if(P.g){P.g.problemas=(P.g.problemas||[]).filter(x=>x!=='inexistencia');(P.g.alts||[]).forEach((x,i)=>{if(/^Construcción de nueva infraestructura$/.test(x.desc||''))x.desc=PerfilaCoh.altDef(P,i)})}}
 else if(P.g)(P.g.alts||[]).forEach(x=>{if(/ de la infraestructura existente( en su emplazamiento actual)?$/.test(x.desc||''))x.desc='Construcción de nueva infraestructura'})}
document.addEventListener('change',e=>{const t=e.target.closest('[data-nuevo]');if(!t||!cur)return;const P=projs[cur];if(!P)return;setNuevo(P,t.dataset.nuevo==='si');touch();setTimeout(rerenderSec,0)});
// Ubicación y etapa: van en la ficha compacta del paso 1, junto al nombre y el código BIP.
function lugarF(P){const K=P.claves,via=viaDe(P);
 if(via==='f8')return F('v.lugar','Nombre o lugar del proyecto',{ph:'Ej.: Escuela de fútbol Los Aromos'});
 if(PerfilaV.esVia(P)){const T=PerfilaV.tipo(P.v.tip)||{};return F('v.lugar',T.kind==='estudio'?'Tema del estudio':T.id==='c33-alarmas'?'Sectores o villas beneficiadas':T.kind==='anf'?'Unidad o servicio que usará el activo':esNuevo(P)?'¿En qué terreno o sector se construirá?':lugTerr(P)?'Sector o villa':'¿Dónde? (sector, villa o recinto)',{list:'dl-lugar',ph:T.kind==='estudio'?'Ej.: plan de movilidad del centro':T.kind==='anf'?'Ej.: Dirección de Aseo y Ornato':esNuevo(P)?'Ej.: terreno municipal de calle Los Toros, sector Bajos de Mena':'Ej.: Villa Los Aromos o sector Bajos de Mena',h:T.kind==='estudio'||T.kind==='anf'||via==='f8'?'':'Marca la zona en el mapa de arriba y se completa sola, o escribe el sector o villa'})}
 if(PerfilaG2.esGen(P))return esNuevo(P)&&!lugTerr(P)?F('g.lugar','¿En qué terreno o sector se construirá?',{list:'dl-lugar',ph:K.comuna?'Ej.: terreno municipal de Av. Concha y Toro con calle X, sector El Peñón':'Primero elige la comuna',h:'Indica el terreno o sector donde se emplazará la nueva obra; la tenencia del terreno se detalla en el paso de terreno'}):lugTerr(P)?F('g.lugar',esNuevo(P)?'¿En qué terreno o sector se construirá?':'Sector o villa',{list:'dl-lugar',ph:K.comuna?'Ej.: Villa Los Aromos o sector Bajos de Mena':'Primero elige la comuna',h:mapaEnLoc(P)?'Marca la zona en el mapa de arriba y se completa sola, o escribe el sector o villa':''}):F('g.lugar','¿Dónde o en qué establecimiento?',{list:'dl-lugar',ph:K.comuna?'Elige o escribe un lugar de '+K.comuna:'Primero elige la comuna'});
 return qk('establecimiento','¿En qué establecimiento o SAPU se instala? *',{list:'dl-lugar',ph:'Ej.: CESFAM Las Ánimas',h:'Se usa en el nombre del proyecto'})}
function etapaF(P){if(PerfilaV.esVia(P))return '';if(!PerfilaG2.esGen(P))return F('meta.etapa','Etapa',{sel:[['Ejecución','Ejecución']],h:'El SAR es prototipo MINSAL: postula directo a ejecución'});
 const T=PerfilaG2.tipo(P.g.tip)||{};return F('g.etapa','¿A qué etapa postula?',{sel:PerfilaS31.es(P)?PerfilaG2.ETAPAS.filter(([k])=>k==='ejecucion'||(k==='diseno'&&PerfilaS31.reglas(P).diseno)||P.g.etapa===k):PerfilaG2.ETAPAS.filter(([k])=>!T.etapas||!T.etapas.length||T.etapas.includes(k)||k==='perfil')})}
function fichaCard(P){return `<section class="card kq" aria-label="Ficha del proyecto"><div class="ch"><h2>Ficha del proyecto</h2></div><div class="grid">${F('meta.nombre','Nombre del proyecto',{wide:1,h:'Acción + objeto + localización, como aparecerá en el BIP'})}${lugarF(P)}${F('meta.idi','Código BIP',{h:'Déjalo vacío si aún no tiene'})}${etapaF(P)}${PerfilaShell.pobF(P)}</div>${PerfilaShell.pobChipsBox(P)}</section>`}
function kqLoc(P){const K=P.claves,via=viaDe(P),com='',dls=dl('dl-inst',sugInst({meta:{comuna:K.comuna,region:K.region}}))+dl('dl-lugar',lugaresDe(K.comuna,P))+(K.lugarAviso?`<p class="st" style="color:var(--warn);margin-top:6px">${esc(K.lugarAviso)}</p>`:'');
 if(!K.tipo)return '';
 if(PerfilaV.esVia(P)){const T=PerfilaV.tipo(P.v.tip)||{};
  if(via==='f8')return `<h3>La organización</h3><div class="grid">${F('v.org.nombre','Nombre de la organización *',{ph:'Ej.: Junta de Vecinos Villa Los Aromos'})}${F('v.org.rut','RUT de la organización')}${F('v.org.tipo','Tipo de organización',{sel:['Junta de vecinos','Organización comunitaria funcional','Club deportivo','Corporación o fundación','Comunidad indígena','Agrupación cultural','Municipalidad','Otra'].map(x=>[x,x])})}${F('v.org.antig','Antigüedad (años)',{n:'años'})}${F('v.comunas','¿En cuántas comunas se realiza?',{n:'comunas',h:'Con dos o más, el proyecto es regional y cambian los montos'})}${com}</div>${dls}`;
  return `<h3>Localización e institución</h3><div class="grid">${com}${qk('institucion','¿Qué institución postula? *',{list:'dl-inst',ph:'Ej.: Municipalidad de …'})}${kqNuevo(P)}</div>${dls}`}
 if(PerfilaG2.esGen(P)){return `<h3>Localización e institución</h3><div class="grid">${com}${qk('institucion','¿Qué institución postula? *',{list:'dl-inst',ph:'Ej.: Municipalidad de …'})}${kqNuevo(P)}</div>${dls}`}
 return `<h3>Localización y red</h3><div class="grid">${com}${qk('institucion','¿Qué institución postula? *',{list:'dl-inst',ph:'Ej.: Municipalidad de …'})}${qk('servicioSalud','¿A qué Servicio de Salud pertenece? *',{ph:'Ej.: Metropolitano Sur Oriente',h:'Se completa con la comuna'})}${qk('hospitales','¿A qué hospitales deriva?',{ph:'Ej.: Hospital Base Valdivia'})}${qk('reemplazaSapu','',{chk:'Reemplaza un SAPU que ya funciona'})}</div>${dls}`}
const temaP=P=>{try{if(PerfilaV.esVia(P)){const T=PerfilaV.tipo(P.v.tip)||{};return PerfilaProf.temaDe(P.v.tip,T.nombre||'','')}if(PerfilaG2.esGen(P)){const T=PerfilaG2.tipo(P.g.tip)||{};return PerfilaProf.temaDe(P.g.tip,T.nombre||'',T.sector||'')}}catch(e){}return ''};
const kqVial=P=>temaP(P)!=='vial'||/interurb|rural|camino/i.test((P.v&&P.v.tip)||(P.g&&P.g.tip)||'')?'':`<h3 style="margin-top:16px">Clasificación de la vía (OGUC art. 2.3.2)</h3><div class="grid">${qk('catVial','Categoría de la vía según el PRC',{sel:[['','Elige']].concat(PerfilaProf.VIAS.map(x=>[x.id,x.n])),h:'Revisa la ordenanza o el plano de vialidad estructurante del Plan Regulador'})}${qk('anchoLO','Ancho entre líneas oficiales',{n:'m'})}${qk('calzada','Ancho de calzada proyectado',{n:'m'})}${qk('acera','Ancho de acera proyectado',{n:'m'})}</div>`;
const kqPlan=P=>`<h3 style="margin-top:16px">Coherencia con los instrumentos de planificación</h3><div class="grid">${qk('erd','Lineamiento de la ERD al que aporta',{ph:'Ej.: L2 Seguridad regional y barrial a escala humana',h:'Copia el nombre del lineamiento de la Estrategia Regional de Desarrollo; el Gobierno Regional lo pide siempre'})}${qk('pladeco','Lineamiento del PLADECO',{ph:'Ej.: Comuna segura e integrada',h:'Lineamiento o eje estratégico del Plan de Desarrollo Comunal'})}${qk('pladecoAnio','Período del PLADECO',{ph:'Ej.: 2022-2027'})}</div>${invCard(P)}`;
const kqAlts=P=>{const v=P.v,T=PerfilaV.tipo(v.tip)||{};if(!PerfilaV.conAlts||!PerfilaV.conAlts(T.kind))return '';v.alt1=v.alt1||{};v.alt2=v.alt2||{};const D=PerfilaV.altDef(T),d2=D[1]||D[0],f$=x=>'$'+Math.round(x).toLocaleString('de-DE');
 let EA=null;try{EA=PerfilaV.evalAlts(P)}catch(e){}const A=EA?EA.alts:null;
 const cell=h=>`<div class="altc">${h}</div>`,row=(lab,sub,c1,c2)=>`<div class="altl"><b>${esc(lab)}</b>${sub?`<span class="h">${esc(sub)}</span>`:''}</div>${cell(c1)}${cell(c2)}`,ro=(t,s)=>`<div class="altro">${t}${s?`<span class="h">${esc(s)}</span>`:''}</div>`;
 const grid=`<div class="altg"><div></div><div class="alth">Alternativa 1 <span class="st">(la del presupuesto)</span></div><div class="alth">Alternativa 2</div>`+
  row('Solución técnica','Describe en pocas palabras',F('v.alt1.nombre','',{ph:D[0].n}),F('v.alt2.nombre','',{ph:d2.n}))+
  row('Inversión','IVA incluido. En blanco, la 2 se estima en '+Math.round((d2.f||1)*100)+'% de la 1',ro(A?f$(A[0].inv):'Se toma del costo total de arriba','del presupuesto'),F('v.alt2.inv','',{n:'$'}))+
  row('Mantención anual','IVA incluido. En blanco: la 1 se estima en 1,5% de la inversión y la 2 en '+Math.round((d2.m||1)*100)+'% de la 1',F('v.mantCosto','',{n:'$'}),F('v.alt2.mant','',{n:'$'}))+
  row('Vida útil de la obra','En blanco: '+D[0].vida+' y '+d2.vida+' años',F('v.alt1.vida','',{n:'años'}),F('v.alt2.vida','',{n:'años'}))+
  row('¿En qué se diferencia?','Opcional',F('v.alt1.desc','',{ph:'Ej.: mayor durabilidad, menos mantención'}),F('v.alt2.desc','',{ph:'Ej.: menor costo inicial, repintado cada 3 años'}))+`</div>`;
 let res='';if(EA){res=`<div class="card" style="margin-top:12px;padding:12px 14px" aria-label="Comparación de alternativas"><b>Resultado a precios sociales</b> <span class="st">(10 años, tasa social 5,5%)</span><table style="width:100%;margin-top:6px;font-size:13px"><tr><th style="text-align:left"></th><th style="text-align:right">VAC</th><th style="text-align:right">CAE</th><th style="text-align:right">CAE por beneficiario</th></tr>${A.map(a=>`<tr${a.i===EA.best?' style="font-weight:700;color:var(--ok)"':''}><td>Alternativa ${a.i+1}${a.i===EA.best?' ✓ elegida':''}</td><td style="text-align:right">${f$(a.vac)}</td><td style="text-align:right">${f$(a.cae)}</td><td style="text-align:right">${a.caeB?f$(a.caeB):'–'}</td></tr>`).join('')}</table>${EA.best===1?'<p class="h" style="color:var(--warn)">La alternativa 2 resulta más conveniente: el presupuesto debe corresponder a la solución elegida.</p>'+(PerfilaV.puedeCambiarAlts(P)?'<button type="button" class="btn sm" data-altswap="1">Usar la alternativa 2 en el presupuesto</button>':''):''}</div>`}
 return `<h3 style="margin-top:16px">Dos alternativas técnicas</h3><p class="h">El GORE pide comparar al menos dos soluciones. Se elige la de menor costo anual equivalente (CAE) y queda en el documento y en la planilla oficial VAC-CAE. Lo que dejes en blanco se completa con supuestos típicos de esta tipología.</p>${grid}${res}<div class="grid" style="margin-top:12px">${F('v.altJust','¿Por qué se elige esta alternativa?',{area:1,rows:12,h:'El GORE pide justificarla: diferencias técnicas, VAC y CAE de ambas, mantención y vida útil. Puedes escribirla tú o generarla con las cifras de arriba.'})}</div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px"><button class="btn sm sec" type="button" id="altcalc">${ic('check')} Escribir con las cifras calculadas</button><span class="st">Sin IA: no usa agentes ni saldo.</span></div>`};
// ---------- Llenado automático: ERD, PLADECO y beneficiarios (área de influencia + Censo 2024) ----------
const pobUV=u=>u&&u.h?u.h[0]:0,uvNom=u=>u&&u.n&&String(u.n)!==String(u.c)&&String(u.n)!==String(+u.c)?String(u.n):'';
function mapaEnLoc(P){if(!P||!P.claves||!P.claves.tipo)return false;if(PerfilaV.esVia(P)){const T=PerfilaV.tipo(P.v.tip)||{};return P.v.via!=='f8'&&T.kind!=='estudio'&&!(T.kind==='anf'&&T.id!=='c33-alarmas')}return PerfilaG2.esGen(P)}
function comPob(P){try{const c=PreinvGen.contexto(P,DCDATA);return c&&c.c0&&c.c0.pir?c.c0.pir.reduce((a,b)=>a+b,0):0}catch(e){return 0}}
function autoBenef(P){if(!PerfilaV.esVia(P)||P.v.via==='f8')return false;const v=P.v,K=P.claves||{},ed=P.edit||{},T=PerfilaV.tipo(v.tip)||{};let ch=false;
 const cp=comPob(P),sel=K.uvInfo||[],sp=sel.reduce((a,x)=>a+(+x.p||0),0),ter=!(T.kind==='anf'||T.kind==='estudio');
 const dir=ter?sp:cp,ind=cp;
 if(!ed['v.benefDir']&&dir&&num(v.benefDir)!==dir){v.benefDir=dir;ch=true}
 if(!ed['v.benefInd']&&ind&&num(v.benefInd)!==ind){v.benefInd=ind;ch=true}
 return ch}
// Buscar en qué paso está un campo dibuja las secciones en memoria: eso no debe rellenar datos (CPASO.busy).
function autoTerr(P){if(CPASO.busy||!window.PerfilaTerr||!P||!P.claves)return false;const K=P.claves;let ch=false;
 const reg=K.region||P.meta.region||'',E=reg&&PerfilaTerr.erdDe(reg);
 if(E&&E.estado==='vigente'&&E.ejes&&E.ejes.length&&!String(K.erd||'').trim()&&K.erdAuto!==reg){const sg=PerfilaTerr.sugerirEje(E,temaDeP(P));K.erdAuto=reg;if(sg){K.erd=sg[0]+' '+sg[1];ch=true}}
 let ctx=null;try{ctx=typeof DCDATA!=='undefined'&&DCDATA&&K.comuna?PreinvGen.contexto(P,DCDATA):null}catch(e){}
 if(ctx&&ctx.cut){const L=PerfilaTerr.pladecoDe(ctx.cut);
  if(L&&K.plaAuto!==ctx.cut){K.plaAuto=ctx.cut;
   if(!String(K.pladeco||'').trim()&&L.lin&&L.lin.length){const s=PerfilaTerr.pladecoSug(L.lin,temaDeP(P));const pick=s[0]||'';if(pick){K.pladeco=pick;ch=true}}
   if(!String(K.pladecoAnio||'').trim()&&L.periodo){K.pladecoAnio=String(L.periodo);ch=true}
   if(K.pladeco){K.pladecoImg=L.img||'';K.pladecoDoc=L.dt||''}}}
 if(autoBenef(P))ch=true;
 if(ch&&typeof touch==='function')touch();return ch}
// UTM: la del 1 de enero del año presupuestario (instructivos FRIL Res. Ex. 694/2026 y menor a 5.000 UTM Res. Ex. 453/2026), la pone
// PerfilaV.utmVig. Queda editable por si otro instructivo regional fija otra. Ya no se consulta la UTM del día.
function utmAuto(P){if(PerfilaV.esVia(P)&&PerfilaV.utmVig)PerfilaV.utmVig(P)}
const utmNota=v=>{const ed=(projs[cur]&&projs[cur].edit||{})['v.utm'];return ed?'Valor ingresado por ti':v.utmMes?`UTM al 1 de enero de ${String(v.utmMes).slice(0,4)} (SII), la que fijan los instructivos FRIL y menor a 5.000 UTM`:(v.utmErr||'Se completa sola al abrir este paso')};
function kqBody(P,t){const K=P.claves;if(!K)return '';if(t===3&&K.tipo&&PerfilaV.esVia(P))utmAuto(P);if(t===1&&K.tipo)autoTerr(P);
 if(t===0){if(!comunaOK(K))return kqComuna(P);eligPresel(P);s31Fix(P);return kqComuna(P)+fondoSel(K,P)+eligAlerta(P)+tipoSel(P)+kqRequisitos(P)+kqLoc(P)+(K.tipo&&window.PerfilaAdm?PerfilaAdm.tarjeta(P):'')+kqS31(P)}
 if(!K.tipo)return '';
 if(PerfilaV.esVia(P)){const v=P.v,T=PerfilaV.tipo(v.tip)||{},k=T.kind,u=T.unidad||'';
  if(t===1)return `${kqAccion(P)}<h3>¿Qué problemas hay hoy?</h3>${chipsV(P)}<div class="grid" style="margin-top:14px">${F('v.benefDir','Beneficiarios directos *',{n:v.via==='f8'?u:'pers.',h:v.via==='f8'?'Participantes del proyecto':(k==='anf'||k==='estudio')?'Se llena con la población comunal (Censo 2024); ajústalo si atiende a menos':'Población (Censo 2024) de las zonas marcadas en el mapa del paso 1'})}${(()=>{const U=pobUVs(P),ed=(P.edit||{})['v.benefDir'];return U.n&&ed&&num(v.benefDir)!==U.n&&v.via!=='f8'?`<div class="f" style="margin-top:-6px"><button type="button" class="btn sm sec" data-sugpob="v.benefDir|${U.n}">Usar población UV (${fmt(U.n)} hab.)</button><p class="st" style="margin:4px 0 0">Puedes editarlo si tienes un conteo específico de manzanas, beneficiarios directos o padrón vecinal.</p></div>`:''})()}${F('v.benefInd','Beneficiarios indirectos',{n:'pers.',h:'Se llena con la población de la comuna (Censo 2024)'})}${v.via!=='f8'?F('v.benefJust','Fundamento del área de influencia y de los beneficiarios',{area:1,rows:6,h:'Por qué esas zonas y de dónde sale cada cifra. Escríbelo tú o usa el botón de abajo (no usa IA).'})+`<div class="wide"><button type="button" class="btn sec sm" id="benefcalc">${ic('refresh')} Escribir con los datos del mapa y del Censo (sin IA)</button></div>`:''}${k==='anf'||k==='cons'||k==='vial'||k==='emerg'?F('v.activoAnio',k==='anf'?'Año del activo actual':'Año de construcción',{n:''})+F('v.activoEstado','Estado actual',{sel:[['','Elige'],['Bueno','Bueno'],['Regular','Regular'],['Malo','Malo'],['Inutilizable','Inutilizable']]}):''}</div>${kqPlan(P)}${kqVial(P)}`;
  if(t===2){if(v.via==='f8')return `<div class="grid">${F('v.plazo','Duración del proyecto',{n:'meses',h:PerfilaVia.ayudaPlazo8(K.region||P.meta.region)})}</div>`;
   if(k==='anf')return `<div class="grid">${F('v.cant','¿Cuántas unidades?',{n:u})}${F('v.vida','Vida útil referencial',{n:'años',h:'Ajústala con la ficha técnica del bien'})}${F('v.arrAnual','¿Cuánto costaría arrendar uno equivalente?',{n:'$ al año',h:'Costo anual por unidad. La Circular N° 33 pide comparar comprar con arrendar'})}${F('v.provUnico','',{chk:'Existe un solo proveedor (se adjunta informe firmado)'})}</div>`;
   if(k==='estudio')return `<div class="grid">${F('v.cant','Plazo del estudio',{n:'meses'})}</div>`;
   return `<div class="grid">${F('v.cant',T.mag||'Magnitud',{n:u})}${(k==='obra'||k==='cons'||k==='vial')&&ofCat(P)?ofCatF(P,'Oferta actual ('+u+')'):k==='obra'||k==='cons'||k==='vial'?F('v.ofertaBuena','De eso, ¿cuánto está hoy en buen estado?',{n:u,h:'Es la oferta actual del diagnóstico. 0 si es obra nueva o si todo está deteriorado.'})+`<div class="f" style="margin-top:-6px"><button type="button" class="btn sm sec" data-capcero="v.ofertaBuena">Usar 0 (obra nueva o todo deteriorado)</button></div>`:''}${F('v.terreno','¿Dónde se ejecuta?',{sel:[['propio','En terreno propio'],['comodato','En comodato o concesión'],['bnup','En un bien nacional de uso público (calle, plaza)']]})}${F('v.direccion','Dirección o ubicación',{ph:'Calle y número, o sector'})}${k==='cons'||k==='emerg'?F('v.costoRepo','Costo de reposición del activo',{n:'$',h:'Lo que costaría construirlo nuevo. La conservación '+(k==='emerg'?'de emergencia debe costar menos del 30%':'no puede superar el 30%')}):''}</div>`}
  if(t===3){if(v.via==='f8')return `<div class="grid">${F('v.montoEst','Monto total del proyecto',{n:'$',h:'Se reparte en los ítems típicos de la línea; después lo ajustas con tus cotizaciones'})}${F('v.aporte','Aporte propio',{n:'$'})}${F('v.montoMax','Monto máximo de la línea',{n:'$',h:PerfilaVia.ayudaMonto8((P.meta||{}).region||(P.claves||{}).region,v,num(v.montoEst)-num(v.aporte))})}${F('v.topeHonor','Tope de honorarios',{n:'%',h:'Déjalo en 0 si las bases no fijan tope'})}${F('v.topeEquip','Tope de equipamiento',{n:'%'})}</div>`;
   if(k==='anf')return `<div class="grid">${F('v.utm','Valor UTM',{n:'$',h:utmNota(v)})}</div>`;
   return `<div class="grid">${F('v.montoEst','Costo total estimado (IVA incluido)',{n:'$',h:'Se reparte en partidas típicas que luego ajustas'})}${k==='estudio'?'':F('v.gg','Gastos generales y utilidades',{n:'%'})}${F('v.utm','Valor UTM',{n:'$',h:utmNota(v)})}${v.via==='fril'?F('v.umbralUTM','Máximo FRIL de tu región',{n:'UTM',h:'Instructivo regional (3.000 a 5.000 UTM)'}):''}</div>${k==='estudio'?'':kqAlts(P)}`}
  if(t===4)return `<div class="grid">${v.via==='f8'?'':F('v.plazo','Plazo de ejecución',{n:'meses'})}${k==='estudio'||v.via==='f8'?'':F('v.mantResp','¿Quién opera y mantiene?',{ph:'Ej.: Municipalidad de …'})+F('v.mantCosto','Costo anual de operación y mantención',{n:'$'})}</div>`;
  return ''}
 if(PerfilaG2.esGen(P)){const g=P.g,T=PerfilaG2.tipo(g.tip)||{},u=T.unidad||'usuarios';
  if(t===1)return kqPlan(P)+kqVial(P);
  if(t===3){const ex=accGen(P)!=='Construcción';return `${kqAccionGen(P)}<h3>¿Qué problemas tiene hoy la situación actual?</h3><div class="chips">${Object.entries(PerfilaG2.PROB).filter(([k])=>!(ex&&k==='inexistencia')).map(([k,v])=>`<label><input type="checkbox" data-probg="${k}"${(g.problemas||[]).includes(k)?' checked':''}> ${esc(v.t)}</label>`).join('')}</div>`}
  if(t===4)return `<div class="grid">${pobUIGen(P)}${capUI(P)}</div>`;
  if(t===5)return `<div class="grid">${qk('terreno','¿Dónde se construye?',{sel:[['propio','En terreno propio'],['concesion','En terreno en concesión o comodato'],['compra','En un terreno que hay que comprar'],['bnup','En un bien nacional de uso público']]})}${qk('direccion','Dirección o ubicación *',{ph:'Calle y número, o sector'})}${qk('rol','Rol de avalúo SII',{ph:K.terreno==='bnup'?'No aplica en un BNUP':'Manzana-predio, ej.: 1234-56',h:'Si aún no lo tienes, déjalo en blanco: queda como pendiente en la hoja de revisión, no en el documento.'})}${qk('supTerreno','Superficie del terreno',{n:'m²'})}${K.terreno==='compra'?qk('valorTerreno','Valor del terreno',{n:'$'}):''}${F('g.invEstimada','Inversión total estimada',{n:'$',h:'Con IVA. Se reparte en obras, equipamiento, equipos y otros'})}${F('g.opEstimada','Costo anual de operación y mantención',{n:'$'})}${T.enfoque==='MIX'?F('g.enfoque','Enfoque de evaluación',{sel:[['CE','Costo-eficiencia (VAC, CAE)'],['CB','Costo-beneficio (VAN, TIR)']]}):''}</div>`;
  return ''}
 if(t===1)return kqPlan(P);
 if(t===3)return `<h3>¿Qué problemas tiene hoy la urgencia?</h3><div class="chips">${Object.entries(GSAR.PROBLEMAS).map(([k,v])=>`<label><input type="checkbox" data-prob="${k}"${K.problemas.includes(k)?' checked':''}> ${esc(v.t)}</label>`).join('')}</div>`;
 if(t===4)return `<div class="grid">${pobUI(P,'claves')}${qk('produccion','Atenciones de urgencia del último año *',{n:'aten.',h:'Del SAPU actual (informe de producción)'})}${qk('supActual','Superficie del SAPU actual',{n:'m²'})}${qk('sectores','¿Qué sectores o unidades vecinales cubre?',{ph:'Ej.: sectores 4, 5 y 8'})}</div>`;
 if(t===5)return `<div class="grid">${qk('terreno','¿Dónde se construye?',{sel:[['propio','En terreno propio del establecimiento'],['concesion','En terreno en concesión o comodato'],['compra','En un terreno que hay que comprar']]})}${qk('direccion','Dirección *',{ph:'Calle y número'})}${qk('rol','Rol de avalúo SII',{ph:K.terreno==='bnup'?'No aplica en un BNUP':'Manzana-predio, ej.: 1234-56',h:'Si aún no lo tienes, déjalo en blanco: queda como pendiente en la hoja de revisión, no en el documento.'})}${qk('supTerreno','Superficie del terreno',{n:'m²'})}${K.terreno==='compra'?qk('valorTerreno','Valor del terreno',{n:'$'}):''}</div>`;
 if(t===6)return qk('costosRef','',{chk:'Partir con costos estimados según referencias públicas de otros SAR (quedan marcados como referenciales hasta que pongas los tuyos)'});
 return ''}
const KQTXT={0:'el nombre, la portada y la identificación',1:'el diagnóstico, el problema y la justificación',2:'la descripción y la evaluación',3:'el árbol de problemas',4:'la población, la demanda y el déficit',5:'las alternativas, el terreno y la evaluación',6:'el presupuesto y los costos'};
function kqCard(P,t){const b=kqBody(P,t);if(!b)return '';const via=PerfilaV.esVia(P);
 const txt=t===0?'Elige primero la comuna, luego el fondo y la tipología disponibles. Con tus respuestas Perfila redacta el nombre, la portada y los capítulos siguientes.':via?`Con estas respuestas se redacta ${t===1?'el diagnóstico, el problema y la justificación':t===2?'la descripción y la evaluación':t===3?'el presupuesto por partida':t===4?'el cronograma y el compromiso de operación':'este capítulo'}.`:`Con estas respuestas se redacta ${KQTXT[t]||'este capítulo'}.`;
 return `<section class="card kq" aria-label="Preguntas clave"><div class="kqh"><span class="ki">${ic('bulb')}</span><div><h2>Preguntas clave de este paso</h2><p class="sub">${esc(txt)} Lo redactado se actualiza solo y puedes corregirlo abajo.</p></div></div>${b}${prcSlot(P,t)}</section>`}
function kqErr(P,t){const K=P.claves||{},out=[];if(!P.claves)return out;
 if(t===0){if(!K.fondo)out.push('Elige el fondo al que postulas.');else if(!K.tipo)out.push('Elige la tipología del proyecto.');else{
  if(!findCom(K.comuna))out.push('Elige la comuna de la lista.');
  if(PerfilaV.esVia(P)&&P.v.via==='f8'){if(!String(P.v.org.nombre||'').trim())out.push('Escribe el nombre de la organización.')}
  else if(!String(K.institucion||P.meta.institucion||'').trim())out.push('Indica la institución que postula.');
  if(!PerfilaV.esVia(P)&&!PerfilaG2.esGen(P)){if(!String(K.servicioSalud||'').trim())out.push('Indica el Servicio de Salud.');if(!String(K.establecimiento||'').trim())out.push('Indica el establecimiento.')}}
  return out}
 if(!K.tipo)return out;
 if(PerfilaV.esVia(P)){if(t===1&&!(P.v.problemas||[]).length)out.push('Marca al menos un problema.');return out}
 const pob=()=>{if((K.alcance||'inscrita')==='inscrita'&&!num(K.pobObj)&&!num(P.demanda&&P.demanda.pobObj)&&!num(P.g&&P.g.pobObj))out.push('Ingresa la población objetivo.');if(K.alcance==='intercomunal'&&!(K.zona||[]).length)out.push('Agrega al menos otra comuna del área de influencia.')};
 if(PerfilaG2.esGen(P)){if(t===3&&!(P.g.problemas||[]).length)out.push('Marca al menos un problema.');if(t===4)pob();if(t===5&&!String(K.direccion||'').trim())out.push('Indica la dirección o ubicación.');return out}
 if(t===3&&!(K.problemas||[]).length)out.push('Marca al menos un problema.');
 if(t===4)pob();
 if(t===5){if(!String(K.direccion||'').trim())out.push('Indica la dirección.');if(K.terreno==='compra'&&!num(K.valorTerreno))out.push('Indica el valor del terreno a comprar.')}
 return out}

// ---------- redacción progresiva ----------
const isObj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const vacioV=v=>v==null||v===''||v===0||v===false||(typeof v==='string'&&!v.trim())||(Array.isArray(v)&&!v.length)||(isObj(v)&&!Object.keys(v).length);
const SKIPTOP=new Set(['claves','auto','edit','paso','ult','upd','recordatorios','v_','tipologia']);
function markEdit(P,k){P.edit=P.edit||{};P.edit[k]=1;if(P.auto){for(const a of Object.keys(P.auto))if(a===k||a.startsWith(k+'.'))delete P.auto[a]}}
function protegido(P,p){const E=P.edit||{};for(const e in E)if(p===e||p.startsWith(e+'.')||e.startsWith(p+'.'))return true;return false}
function esAuto(P,p){const A=P.auto||{};if(A['*'])return true;for(const a in A)if(p===a||p.startsWith(a+'.'))return true;return false}
function setPath(o,p,v){const ks=p.split('.');let x=o;ks.slice(0,-1).forEach((k,i)=>{if(x[k]==null)x[k]=/^\d+$/.test(ks[i+1])?[]:{};x=x[k]});x[ks.at(-1)]=v}
function genPrep(P){const K=P.claves,g=P.g,T=PerfilaG2.tipo(g.tip)||{};
 Object.assign(P.meta,{comuna:K.comuna||P.meta.comuna,region:K.region||P.meta.region,institucion:K.institucion||P.meta.institucion,fuente:K.fondo||P.meta.fuente});
 if(K.comuna)P.meta.unidadTecnica='SECPLA, Municipalidad de '+K.comuna;
 P.meta.nombre=((g.accion?g.accion+' ':g.etapa==='diseno'?'Diseño ':'Construcción ')+(P.s31&&P.s31.sub&&P.s31.sub!=='Otros'&&PerfilaS31.es(P)?P.s31.sub:T.nombre.split(':')[0].split(' (')[0]).replace(/^.(?=[a-záéíóúñ])/,c=>c.toLowerCase())+(g.lugar?' '+g.lugar:'')+', '+(K.comuna||'[comuna]')).replace(/^./,c=>c.toUpperCase());
 g.pobObj=num(K.pobObj)||g.pobObj;g.pobRef=num(K.pobArea)||(PerfilaG2.pobUV(P).edad&&PerfilaG2.pobUV(P).t)||num(K.pobObj)||g.pobRef;
 {const cr=crecReg(K.region||P.meta.region||'');if(cr)g.crec=cr[1]}
 P.diag.influencia=K.alcance==='intercomunal'?'El área de influencia es intercomunal y comprende las comunas de '+(K.zonaPob||[]).map(r=>r[0]).join(', ')+'.':K.alcance==='regional'?'El área de influencia es regional.':K.alcance==='comunal'?'El área de influencia corresponde a toda la comuna de '+K.comuna+'.':P.diag.influencia;
 g.terreno=PerfilaPuntos.multi(P)?PerfilaPuntos.textoTerreno(P):[K.terreno==='compra'?'El proyecto requiere la compra de un terreno':K.terreno==='concesion'?'El proyecto se emplaza en un terreno en concesión o comodato':K.terreno==='bnup'?'El proyecto se emplaza en un bien nacional de uso público':'El proyecto se emplaza en un terreno propio de la institución',K.direccion?'ubicado en '+K.direccion:'',rolOK(K.rol)?'rol de avalúo '+K.rol:'',num(K.supTerreno)?'con una superficie de '+fmt(num(K.supTerreno))+' m²':''].filter(Boolean).join(', ')+'.';
 if(K.terreno==='compra'&&num(K.valorTerreno))g.alts.forEach(a=>{a.ter=num(K.valorTerreno)})}
function genRun(Q){const K=Q.claves;if(!K||!K.tipo)return;
 if(PerfilaV.esVia(Q))PerfilaV.generar(Q,false);
 else if(PerfilaG2.esGen(Q)){genPrep(Q);PerfilaG2.generar(Q,false)}
 else{GSAR.generar(Q,false);if(K.servicioSalud)Q.meta.servicio=K.servicioSalud}
 if(Q.meta.comuna)autoComuna(Q,Q.meta.comuna)}
function syncAuto(P){if(!P||!P.claves||!P.claves.tipo)return [];const K=P.claves;
 const c=findCom(K.comuna||'');if(c){K.comuna=c[0];if(!K.region||K.region!==c[1])K.region=c[1];if(P._com!==c[0]){P._com=c[0];P.meta.comuna=c[0];P.meta.region=c[1];autoComuna(P,c[0])}}
 if(PerfilaV.esVia(P)&&P.v.via==='f8'&&P.v.org.nombre)K.institucion=P.v.org.nombre;
 const Q=JSON.parse(JSON.stringify(P));try{genRun(Q)}catch(e){console.warn('genRun',e);return []}
 K.generado=true;const ch=[];
 const walk=(pv,qv,p)=>{if(JSON.stringify(pv)===JSON.stringify(qv))return;
  if(isObj(qv)&&isObj(pv)){for(const k of Object.keys(qv)){if(!p&&SKIPTOP.has(k))continue;walk(pv[k],qv[k],p?p+'.'+k:k)}return}
  if(Array.isArray(qv)&&Array.isArray(pv)&&qv.length===pv.length&&qv.length&&qv.every(isObj)&&pv.every(isObj)){qv.forEach((x,i)=>walk(pv[i],x,p+'.'+i));return}
  if(protegido(P,p))return;if(!(vacioV(pv)||esAuto(P,p)))return;
  setPath(P,p,JSON.parse(JSON.stringify(qv??null)));ch.push(p)};
 walk(P,Q,'');return ch}
function domSync(ch){let need=false;
 for(const p of ch){const el=document.querySelector(`#sec [data-k="${CSS.escape(p)}"]`);
  if(el){if(el===document.activeElement)continue;const v=get(projs[cur],p);if(el.type==='checkbox')el.checked=!!v;else if(el.dataset.t==='n')el.value=fmtIn(v,!!el.dataset.plain);else el.value=v??'';const fm=document.querySelector(`[data-fmt="${CSS.escape(p)}"]`);if(fm)fm.textContent=num(v)?'$'+fmt(num(v)):'';continue}
  if(document.querySelector(`#sec [data-tk^="${CSS.escape(p)}|"]`)||document.querySelector(`#sec [data-tk^="${CSS.escape(p.split('.').slice(0,2).join('.'))}|"]`))need=true}
 return need}
function rerenderSec(){if(!cur||!$('sec'))return;const a=document.activeElement,key=a&&(a.dataset.k||a.id),s=a&&a.selectionStart,y=scY();
 pintaSec($('sec'));scTo(y);
 // Si el cambio vino de un desplegable (select), no se le devuelve el foco: al enfocarlo mientras su lista se cierra el navegador
 // saltaba ~500 px hacia abajo. Por si acaso, se vuelve a la posición en los cuadros siguientes.
 const esSel=a&&a.tagName==='SELECT';if(esSel){const fix=()=>{if(Math.abs(scY()-y)>40)scTo(y)};requestAnimationFrame(fix);setTimeout(fix,250)}if(key&&!esSel){const el=document.querySelector(`[data-k="${CSS.escape(key)}"]`)||document.getElementById(key);if(el){el.focus({preventScroll:true});try{if(s!=null)el.setSelectionRange(s,s)}catch(e){}}}refreshLive()}
let kqT=null;
function kqChanged(full){const P=projs[cur];if(!P)return;clearTimeout(kqT);
 const run=()=>{const ch=syncAuto(P);if(ch.length){touch();const need=domSync(ch);if(full||need)rerenderSec();else refreshLive()}else if(full){rerenderSec()}};
 if(full)run();else kqT=setTimeout(run,450)}

// ---------- secciones de las vías GORE ----------
function secVia(i,P,C){const v=P.v,T=C.T||{},k=T.kind,u=T.unidad||'';
 Object.assign(NEWROW,{'v.cotiz':()=>['',0,num(v.vida)||T.vida||8,0],'v.actividades':()=>['',1,''],'v.partidas':()=>PerfilaPtsUI.nueva(projs[cur],['','gl',1,0]),'v.items':()=>['','gestion',1,0]});
 const add=key=>`<button type="button" class="btn sec sm" data-add="${key}" style="margin-top:10px">${ic('plus')} Agregar fila</button>`;
 switch(i){
 case 0:return card('Datos de la postulación',`<div class="grid">${F('meta.institucion',v.via==='f8'?'Organización postulante':'Institución responsable',{list:'dl-inst'})}${v.via==='f8'?F('v.org.repLegal','Representante legal'):F('meta.unidadTecnica','Unidad técnica',{list:'dl-ut'})}${F('meta.fecha','Fecha')}</div>${dl('dl-ut',sugUT(P))}`,PerfilaV.VIAS[v.via].resumen);
 case 1:return card('Situación actual',`<div class="grid">${F('v.situacion','Situación actual',{area:1,rows:5})}</div>`)+card('Problema',`<div class="grid">${F('problema.central','Problema central',{area:1,rows:2})}${FCorto(P,'p')}${F('problema.causas','Causas',{area:1,rows:4,h:'Una por línea'})}${F('problema.efectos','Efectos',{area:1,rows:4,h:'Uno por línea'})}</div>`)+(window.PerfilaCal?PerfilaCal.tarjeta(P):'')+card('Justificación',`<div class="grid">${F('v.justificacion','Justificación',{area:1,rows:4})}</div>`);
 case 2:{let h=card('Objetivos',`<div class="grid">${F('objetivos.general','Objetivo general',{area:1,rows:2})}${FCorto(P,'o')}${F('objetivos.especificos','Objetivos específicos',{area:1,rows:4,h:'Uno por línea'})}</div>`);
  if(v.via==='f8')return h+card('Descripción del proyecto',`<div class="grid">${F('v.descripcion','Descripción del proyecto',{area:1,rows:5})}</div>`)+card('Actividades',TB('v.actividades',[{t:'Actividad',w:220},{t:'Mes',n:1},{t:'Descripción',w:280}]))+card('Difusión',`<div class="grid">${F('v.difusionTxt','Plan de difusión',{area:1,rows:3})}</div>`);
  if(k==='anf'){
   return h+card('Descripción de la adquisición',`<div class="grid">${F('v.descripcion','Descripción',{area:1,rows:4})}</div>`)+card('Cotizaciones y evaluación',TB('v.cotiz',[{t:'Proveedor',w:180},{t:'Precio unitario con IVA ($)',n:1},{t:'Vida útil (años)',n:1},{t:'Costo anual O&M ($)',n:1}])+`<div id="live-cot">${cotTable(C)}</div>`,`Circular N° 33: ${PerfilaVia.cotizMin(T.id,(P.claves||{}).region||P.meta.region)===2?'dos':'tres'} cotizaciones o informe de proveedor único. Se elige la de menor VAC si las vidas útiles son iguales, o menor CAE si difieren.`)}
  if(k==='estudio')return h+card('Descripción y términos de referencia',`<div class="grid">${F('v.descripcion','Descripción del estudio',{area:1,rows:3})}${F('v.tdrObjetivo','Objetivo según los términos de referencia',{area:1,rows:3})}${F('v.tdrProductos','Productos esperados',{area:1,rows:4,h:'Uno por línea'})}</div>`);
  h+=card('Descripción del proyecto',`<div class="grid">${F('v.descripcion','Descripción de las obras',{area:1,rows:5})}${F('v.terrenoTxt','Localización y terreno',{area:1,rows:2})}</div>`);
  if(k!=='anf'&&k!=='estudio'&&k!=='f8')h+=fotosCard(P);
  if(k==='cons'||k==='emerg')h+=card('Límite de la conservación (30%)',`<div class="kp" id="live-30"></div>`,k==='emerg'?'NIP 2026 (2.4.2.5): la conservación de emergencia debe costar menos del 30% de reponer el inmueble; si no, va al SNI.':'Circular N° 33, punto 4: la reparación debe costar 30% o menos del costo total de reponer el activo; si no, va al SNI.');
  return h}
 case 3:{if(k==='anf')return card('Presupuesto de la adquisición',`<div class="kp" id="live-v"></div><p class="sub">El precio sale de la cotización elegida en el paso anterior, multiplicado por la cantidad.</p>`);
  if(k==='f8')return card('Presupuesto por ítem',pptoSubir(P)+TB('v.items',[{t:'Ítem',w:240},{t:'Categoría',sel:[['equip','Equipamiento'],['gestion','Gestión y producción'],['honor','Honorarios'],['difusion','Difusión']]},{t:'Cantidad',n:1},{t:'Precio unitario ($)',n:1}])+`<div class="kp" id="live-v" style="margin-top:14px"></div>`,'Respalda cada ítem con cotizaciones. Los topes por ítem los fija cada región en sus bases.');
  return card('Presupuesto por partida',pptoSubir(P)+PerfilaPtsUI.chips(P)+TB('v.partidas',[{t:'Partida',w:260},{t:'Unidad',w:70},{t:'Cantidad',n:1},{t:'Precio unitario ($)',n:1}].concat(k==='estudio'?[]:PerfilaPtsUI.columna(P)),{oculta:PerfilaPtsUI.oculta(P)})+`<div id="live-res">${resVia(P)}</div><div class="kp" id="live-v" style="margin-top:14px"></div>`,k==='estudio'?'Honorarios y gastos del estudio.':'Costo directo + gastos generales y utilidades + IVA 19%.')}
 case 4:return card('Cronograma',TB('gantt',[{t:'Actividad',w:260},{t:'Mes inicio',n:1},{t:'Mes término',n:1}]))+(k!=='f8'&&k!=='estudio'?cronoCard(P):'')+(k!=='f8'&&k!=='estudio'?card('Operación y mantención',`<div class="grid">${F('v.mantTxt','Compromiso de operación y mantención',{area:1,rows:3})}</div>`):'');
 case 5:{return card('Antecedentes que se adjuntan',docsTabla(P),v.via==='f8'?'Lista basada en las bases 2026 de fondos concursables del 8% FNDR. Revisa las bases de tu región, que pueden pedir más.':'Lista basada en los instructivos regionales vigentes. El analista del Gobierno Regional puede pedir antecedentes adicionales.')}
 case 6:return revisionVia(P,C)}}
function cotTable(C){const rows=C.cot.map((c,j)=>`<tr${j===C.best?' style="font-weight:700"':''}><td>${esc(c.prov||'Proveedor '+(j+1))}${j===C.best?' <span class="tag ok">Elegida</span>':''}</td><td class="n">$${fmt(c.precio)}</td><td class="n">${c.vida}</td><td class="n">$${fmt(c.vac)}</td><td class="n">$${fmt(c.cae)}</td></tr>`).join('');
 return `<h3 style="margin:16px 0 8px;font-size:14px">Resultado (${C.igual?'VAC, vidas útiles iguales':'CAE, vidas útiles distintas'}, tasa social ${String(PerfilaV.TSD*100).replace('.',',')}%, precios sociales${C.cant>1?', '+fmt(C.cant)+' unidades':''})</h3><div class="scroll"><table><thead><tr><th>Proveedor</th><th class="n">Precio unitario</th><th class="n">Vida útil</th><th class="n">VAC</th><th class="n">CAE</th></tr></thead><tbody>${rows||'<tr><td colspan="5" class="st">Ingresa los precios de las cotizaciones.</td></tr>'}</tbody></table></div>`}
function kpVia(P,C){const v=P.v,k=C.kind;const $=x=>'$'+fmt(x);
 if(k==='f8'){const nom={equip:'Equipamiento',gestion:'Gestión y producción',honor:'Honorarios',difusion:'Difusión'};return `<div><span class="sub">Total del proyecto</span><b>${$(C.total)}</b><span class="sub">aporte propio ${$(C.aporte)}</span></div><div><span class="sub">Monto solicitado</span><b>${$(C.solicitado)}</b><span class="sub">${num(v.montoMax)?'máximo '+$(num(v.montoMax)):'ingresa el máximo de la línea'}</span></div>`+Object.entries(C.cats).map(([c,m])=>`<div><span class="sub">${nom[c]}</span><b>${C.total?(m/C.total*100).toFixed(0):0}%</b><span class="sub">${$(m)}</span></div>`).join('')}
 if(k==='anf')return `<div><span class="sub">Alternativa elegida</span><b style="font-size:17px">${esc(C.best>=0?(C.cot[C.best].prov||'Proveedor '+(C.best+1)):'–')}</b><span class="sub">${C.best>=0?'CAE $'+fmt(C.cot[C.best].cae):'sin cotizaciones'}</span></div><div><span class="sub">Total (${fmt(C.cant)} ${esc(C.T.unidad||'')})</span><b>${$(C.total)}</b><span class="sub">${fmt(C.totUTM)} UTM</span></div>`;
 return `<div><span class="sub">Costo directo</span><b>${$(C.cd)}</b></div>${k==='estudio'?'':`<div><span class="sub">Neto + IVA</span><b>${$(C.total)}</b><span class="sub">GG ${$(C.ggM)} · IVA ${$(C.iva)}</span></div>`}<div><span class="sub">Total en UTM</span><b>${fmt(C.totUTM)}</b><span class="sub">${v.via==='fril'?'máximo '+fmt(num(v.umbralUTM))+' UTM':'UTM $'+fmt(C.utm)}</span></div>`}
// Pie del presupuesto como el Excel del arquitecto: costo neto, GG y utilidades, subtotal, IVA y valor total.
function resTabla(L){if(!L||!L.length)return '';return `<table class="ptab" style="margin:12px 0 0 auto;max-width:520px;width:100%"><tbody>${L.map(r=>`<tr${r[2]?' style="font-weight:700;background:var(--bg-elevated)"':''}><td>${esc(r[0])}</td><td style="text-align:right;white-space:nowrap">$${fmt(Math.round(r[1]))}</td></tr>`).join('')}</tbody></table>`}
function resVia(P,C){return resTabla(filasVia(P,C))}
function filasVia(P,C){C=C||PerfilaV.calc(P);if(!C.pa||!C.cd)return [];if(C.kind==='estudio')return [['Valor total',C.total,1]];const gg=num(P.v.gg),sub=Math.round(C.neto);
 return [['Costo neto',C.cd,1]].concat(gg?[['Gastos generales y utilidades '+String(gg).replace('.',',')+'%',C.ggM],['Subtotal',sub,1]]:[]).concat([['IVA 19%',Math.round(C.total)-sub],['Valor total',C.total,1]])}
function resGen(P){return resTabla(filasGen(P))}
function filasGen(P){const g=P.g;if(!g||!(g.partidas||[]).length)return [];const t=g.partidas.reduce((a,r)=>a+num(r[2]),0);if(!t)return [];const sub=Math.round(t/1.19),gg=num(g.gg),neto=gg?Math.round(sub/(1+gg/100)):sub;
 return [['Costo neto',neto,1]].concat(gg?[['Gastos generales y utilidades '+String(gg).replace('.',',')+'%',sub-neto],['Subtotal',sub,1]]:[]).concat([['IVA 19%',t-sub],['Valor total',t,1]])}
function liveVia(P){const C=PerfilaV.calc(P);const lr=$('live-res');if(lr)lr.innerHTML=resVia(P,C);const lc=$('live-cot');if(lc)lc.innerHTML=cotTable(C);const a=$('live-v');if(a)a.innerHTML=kpVia(P,C);const b=$('live-30');if(b)b.innerHTML=`<div><span class="sub">Costo de la conservación</span><b>$${fmt(C.total)}</b></div><div><span class="sub">Costo de reposición</span><b>$${fmt(num(P.v.costoRepo))}</b></div><div><span class="sub">Porcentaje</span><b style="color:${C.pctRepo>0.3?'var(--bad)':'var(--ok)'}">${C.pctRepo?(C.pctRepo*100).toFixed(1).replace('.',',')+'%':'–'}</b><span class="sub">límite 30%</span></div>`}
function revisionVia(P,C){const O=PerfilaV.observaciones(P,C),errs=O.filter(o=>o.nivel==='error').length;
 const caps=SECS.slice(0,-1).map((S,i)=>{const os=O.filter(o=>S.caps.includes(o.cap)),lv=os.some(o=>o.nivel==='error')||kqErr(P,i).length?'error':os.length?'aviso':'ok';return `<tr><td>${i+1}</td><td><a href="#p/${cur}/${i}">${esc(S.t)}</a></td><td>${esc(S.d)}</td><td><span class="tag ${lv}">${lv==='ok'?'Listo':lv==='error'?'Falta información':'Con observaciones'}</span></td></tr>`}).join('');
 return `<div class="kp">${kpVia(P,C)}</div>`+dlCard(errs)+orqCard(P)+agCard(P)+obsTodas(O)+card('Estado por paso',`<div class="scroll"><table><thead><tr><th>Paso</th><th>Sección</th><th>Capítulos</th><th>Estado</th></tr></thead><tbody>${caps}</tbody></table></div>`)+`<div class="row"><button class="btn ghost sm" type="button" id="borrar">${ic('trash')} Eliminar esta postulación</button></div>`}
function dlCard(errs){{const P0=cur&&projs[cur],m=P0&&eligBloqueo(P0);if(m)return `<section class="card" role="alert" style="border-color:var(--bad)"><div class="ch"><div><h2>No se puede generar esta postulación</h2><p class="sub" style="margin:4px 0 0;color:var(--bad)">${esc(m)}</p><p class="st" style="margin:6px 0 0">Cambia la línea de financiamiento, la tipología o el monto en el paso 1. Mientras la línea esté bloqueada no se genera el Word ni se usan los agentes.</p></div></div><a class="btn" href="#p/${cur}/0">Ir al paso 1</a></section>`}
 let crit=[],auto=[],P=projs[cur];try{useP(P);if(PerfilaAg.arreglosRapidos(P,G).length){P.upd=Date.now();clearTimeout(saveT);saveT=setTimeout(()=>queueSave(cur,P),700)}cfAnota(P);crit=PerfilaAg.criticas(P,G);
  // El botón se ofrece solo por lo que de verdad resuelve: se prueba antes en una copia.
  if(crit.length){const q=JSON.parse(JSON.stringify(P)),id=new Set(PerfilaAg.corregirTodo(q,G).quedan.map(x=>x.accion||x.t));auto=crit.filter(x=>!id.has(x.accion||x.t))}}catch(e){console.warn('dlCard',e)}
 const hecho=FIXU&&FIXU.id===cur&&FIXU.upd===P.upd?`<div class="alert ok" role="status" id="fixok" style="margin-top:10px"><b>${FIXU.log.length===1?'Perfila corrigió 1 texto':`Perfila corrigió ${FIXU.log.length} textos`}</b> con las cifras vigentes del estudio, sin usar IA: ${esc(FIXU.log.map(x=>x.titulo).join(', '))}. <button type="button" class="lk" data-fixundo="1">Deshacer</button></div>`:'';
 if(!crit.length)return hecho?`<section class="card dlx"><h2>Antes de ingresar la postulación</h2>${hecho}<p class="st" style="margin:10px 0 0">No quedan observaciones críticas del auditor.</p></section>`:'';
 const tuyo=crit.filter(x=>!auto.includes(x)),conIA=tuyo.some(x=>/Auditar y corregir/.test(x.accion||x.t||'')||/^(benefTxt|montoTxt)$/.test(x.id)),li=x=>{const k=campoDe(x),pp=k?pasoDeCampo(P,k):null;return `<li style="margin:4px 0">${esc(x.accion||x.t)}${pp!=null?` <a href="#p/${cur}/${pp}" data-irk="${esc(k)}" data-paso="${pp}">Ir al campo</a>`:''}</li>`},ul=L=>`<ul style="margin:6px 0 0 18px;padding:0">${L.map(li).join('')}</ul>`;
 return `<section class="card dlx"><h2>Antes de ingresar la postulación</h2>${hecho}<div class="dlcrit" role="alert"><b>${crit.length} ${crit.length>1?'observaciones críticas':'observación crítica'} del auditor:</b> el GORE devolvería la postulación. Puedes descargar el borrador, pero resuélvelas antes de ingresarla.${auto.length?(tuyo.length?`<p style="margin:10px 0 0"><b>Las corrige Perfila (${auto.length})</b></p>`:'')+ul(auto):''}${!auto.length?ul(tuyo):''}</div>${auto.length?`<button type="button" class="btn sm" data-fixcifras="1" style="margin-top:10px">${auto.length===1?'Corregirla ahora (sin IA)':tuyo.length?`Corregir estas ${auto.length} (sin IA)`:'Corregir todo (sin IA)'}</button>`:''}${auto.length&&tuyo.length?`<div class="dlcrit"><b>${conIA?'Necesitan un dato tuyo o la IA':'Necesitan un dato tuyo'} (${tuyo.length})</b>${ul(tuyo)}</div>`:''}${conIA?`<div class="row" style="margin-top:10px"><button class="btn sm" type="button" id="auditar2"${AGRUN?' disabled':''}>${ic('check')} ${AGRUN?esc(AGMSG||'Auditando…'):'Auditar y corregir con los agentes'}</button><span class="st">Usa la IA de Claude: unas 10 a 20 consultas${window.PERFILA_WEB?', que se descuentan de tu saldo de la API':''}.</span></div>`:''}</section>`}
// Un botón, todas las observaciones que no necesitan un dato nuevo. Si los textos venían recién redactados, corregir cifras no obliga a pagar otra redacción.
let FIXU=null;
function corrigeTodo(P){useP(P);const alDia=P.orqUpd&&P.upd&&P.upd<=P.orqUpd,r=PerfilaAg.corregirTodo(P,G);r.log.forEach(c=>{if(P.auto)delete P.auto[c.campo]});
 touch();if(alDia)P.orqUpd=P.upd;FIXU=r.log.length?{id:cur,upd:P.upd,log:r.log}:null;pintaFix();return r}
function pintaFix(){const y=scY(),s=$('sec');if(s)pintaSec(s);if(typeof VISTA!=='undefined'&&VISTA==='r'&&typeof ajustaAltos==='function')ajustaAltos();scTo(y)}
document.addEventListener('click',e=>{if(!e.target.closest('[data-fixundo]')||!FIXU||FIXU.id!==cur)return;const P=projs[cur],alDia=P.orqUpd===P.upd;FIXU.log.forEach(c=>set(P,c.campo,c.antes));FIXU=null;touch();if(alDia)P.orqUpd=P.upd;pintaFix()});

// ---------- Agente Investigador territorial ----------
window.addEventListener('DOMContentLoaded',()=>{if(window.PerfilaTerr){PerfilaTerr.load().then(()=>{const el=document.getElementById('invcard');if(el&&cur&&projs[cur])el.outerHTML=invCard(projs[cur])});PerfilaTerr.uvIdx()}});
function temaDeP(P){const t=temaP(P);if(t)return t;return !P.tipologia||P.tipologia==='sar'?'salud':'general'}
function invCard(P){if(!window.PerfilaTerr||!P)return '';const K=P.claves||{},reg=K.region||P.meta.region||'',E=PerfilaTerr.erdDe(reg),sug=PerfilaTerr.sugerirEje(E,temaDeP(P));
 let erd='';
 if(!reg)erd='<p class="st">Elige la comuna en el paso anterior para identificar la Estrategia Regional de Desarrollo.</p>';
 else if(!E)erd='<p class="st">Aún no tengo cargada la ERD de esta región.</p>';
 else{const est=E.estado==='vigente'?'<span class="tag ok">Vigente</span>':'<span class="tag aviso">Vigencia por verificar</span>';
  erd=`<p style="margin:0 0 6px"><b>${esc(E.nombre)}</b>${E.periodo&&!E.nombre.includes(E.periodo)?' '+esc(E.periodo):''} ${est}${E.aprob?`<br><span class="st">Aprobada por el ${esc(E.aprob)}</span>`:''}${E.fuente?` · <a href="${esc(E.fuente)}" target="_blank" rel="noopener">documento</a>`:''}</p>${E.obs?`<p class="st" style="margin:0 0 8px">${esc(E.obs)}</p>`:''}`+
  (E.ejes&&E.ejes.length?`<p class="st" style="margin:4px 0">Toca el lineamiento al que aporta la iniciativa${sug?'; el sugerido para este tipo de proyecto está marcado':''}:</p><div class="chips">${E.ejes.map(e=>{const v=e[0]+' '+e[1],on=String(K.erd||'').trim()===v,s=sug&&sug[0]===e[0];return `<button type="button" class="chip${on?' on':s?' sug':''}" data-erdset="${esc(v)}">${esc(e[0])} · ${esc(e[1])}${s?' ★':''}</button>`}).join('')}</div>`:'<p class="st">No tengo los lineamientos de esta ERD; copia el lineamiento desde el documento oficial en el campo de arriba.</p>')+
  (E.requisitos&&E.requisitos.length?`<h4 style="margin:14px 0 4px">Requisitos de entrada del Gobierno Regional</h4><ul class="obs">${E.requisitos.map(r=>`<li class="aviso">${ic('bulb')}<span><b>${esc(r[0])}</b><br><span class="st">${esc(r[1])}</span></span></li>`).join('')}</ul><p class="st">Perfila los incluye en el documento con una tabla de cumplimiento.${E.circular?' Fuente: '+esc(E.circular.nombre)+'.':''}</p>`:'')+
  (E.noPrioritarios&&E.noPrioritarios.length?`<details style="margin-top:6px"><summary class="st">Iniciativas no prioritarias para este Gobierno Regional</summary><ul>${E.noPrioritarios.map(x=>`<li class="st">${esc(x)}</li>`).join('')}</ul></details>`:'')}
 let fic='';const ctx=typeof DCDATA!=='undefined'&&DCDATA&&K.comuna?PreinvGen.contexto(P,DCDATA):null;
 let pla='';if(ctx&&ctx.cut){const L=PerfilaTerr.pladecoDe(ctx.cut);
  if(!L)pla='<h4 style="margin:14px 0 4px">PLADECO</h4><p class="st">Cargando el PLADECO de la comuna…</p>';
  else{const tag=L.ok?'<span class="tag ok">Vigente</span>':L.mal?'<span class="tag aviso">Vencido o en actualización</span>':'<span class="tag aviso">Vigencia por verificar</span>';
   pla=`<h4 style="margin:14px 0 4px">PLADECO de ${esc(L.n||K.comuna)}</h4><p style="margin:0 0 6px"><b>${esc(L.dt||'Plan de Desarrollo Comunal')}</b>${L.periodo?' · '+esc(L.periodo):''} ${tag}${L.du?` · <a href="${esc(L.du)}" target="_blank" rel="noopener">documento</a>`:''}</p><p class="st" style="margin:0 0 6px">${esc(L.estadoTxt)}${L.nt?'. '+esc(L.nt):''}</p>`+
   (L.mal?`<p class="st" style="margin:0 0 6px;color:var(--warn)">El GORE observa cuando se cita un PLADECO vencido. Confirma con la SECPLA si hay una actualización aprobada y usa ese período.</p>`:'')+
   (L.img?`<details style="margin:4px 0"><summary class="st">Imagen objetivo</summary><p class="st">${esc(L.img)}</p></details>`:'')+
   (L.lin&&L.lin.length?(()=>{const sug=PerfilaTerr.pladecoSug(L.lin,temaDeP(P)),sel=String(K.pladeco||'').trim(),chip=(v,s)=>{const on=sel===v;return `<button type="button" class="chip${on?' on':s?' sug':''}" data-plaset="${esc(v)}">${esc(v)}${s?' ★':''}</button>`};
    const top=sug.length?sug:[],rest=L.lin.map(l=>l[1]).filter(v=>!top.includes(v));if(sel&&!top.includes(sel)&&rest.includes(sel)){top.unshift(sel);rest.splice(rest.indexOf(sel),1)}
    return `<p class="st" style="margin:6px 0 4px">${top.length?'Lineamientos que calzan con este tipo de proyecto. Toca el que corresponde:':'Toca el lineamiento del PLADECO al que aporta la iniciativa:'}</p>`+(top.length?`<div class="chips">${top.map(v=>chip(v,sug.includes(v))).join('')}</div><details style="margin-top:6px"><summary class="st">Ver los ${rest.length} lineamientos restantes</summary><div class="chips">${rest.map(v=>chip(v,false)).join('')}</div></details>`:`<div class="chips">${rest.map(v=>chip(v,false)).join('')}</div>`)})():'<p class="st">No tengo los lineamientos de este PLADECO. Copia el lineamiento desde el documento en el campo de arriba.</p>')}}
 if(ctx){const L=PerfilaTerr.ficha(ctx,K.uvN?[{dato:'Unidades vecinales de la comuna',valor:String(K.uvN),fuente:PerfilaTerr.UVF,anio:'2026'}]:[]);fic=`<details style="margin-top:12px"><summary><b>Ficha territorial de ${esc(ctx.c0?ctx.c0.n:K.comuna)}</b> <span class="st">(${L.length} datos con fuente y año, van al documento)</span></summary><div class="scroll"><table><thead><tr><th>Dato</th><th class="n">Valor</th><th>Fuente</th><th>Año</th></tr></thead><tbody>${L.map(x=>`<tr><td>${esc(x.dato)}</td><td class="n">${esc(x.valor)}</td><td class="st">${esc(x.fuente)}</td><td>${esc(x.anio)}</td></tr>`).join('')}</tbody></table></div></details>`}
 const uv=K.comuna&&!mapaEnLoc(P)&&!PerfilaV.esVia(P)?`<h4 style="margin:14px 0 4px">Unidades vecinales del área de influencia</h4><p class="st" style="margin:0 0 6px">Toca en el mapa la unidad vecinal donde está el proyecto y las que atiende. Fuente: ${esc(PerfilaTerr.UVF)}.</p><div id="uv-map"><p class="st">Cargando unidades vecinales…</p></div><div id="uv-res" class="st"></div>`:'';
 return `<div id="invcard" style="margin-top:18px">${card('Agente Investigador territorial',`<p class="sub" style="margin-top:0">Reúne la información oficial del territorio con su fuente y año, identifica la Estrategia Regional de Desarrollo vigente y los requisitos del Gobierno Regional.</p>${erd}${pla}${uv}${fic}`)}</div>`}
function uvRes(P,D){const K=P.claves,sel=new Set((K.uv||[]).map(String)),U=(D&&D.u)||[],S=U.filter(u=>sel.has(String(u.c)));const r=document.getElementById('uv-res');const pt=S.reduce((a,u)=>a+pobUV(u),0),h=S.reduce((a,u)=>a+(u.h?u.h[1]:0),0),m=S.reduce((a,u)=>a+(u.h?u.h[2]:0),0),f=n=>Math.round(n).toLocaleString('de-DE');if(r)r.innerHTML=S.length?`<b>Seleccionadas:</b> ${S.map(u=>'UV '+esc(u.c)+(uvNom(u)?' '+esc(uvNom(u)):'')).join(', ')} · ${S.reduce((a,u)=>a+u.k,0).toFixed(2).replace('.',',')} km²${pt?` · <b>${f(pt)} habitantes</b> (${f(h)} hombres y ${f(m)} mujeres, Censo 2024)`:''}`:'Aún no eliges zonas en el mapa.'}
async function uvMount(){const el=document.getElementById('uv-map');if(!el||el.dataset.mounted)return;el.dataset.mounted='1';const P=projs[cur];if(!P)return;el.dataset.com=String((P.claves||{}).comuna||'');
 await dcReady;const ctx=DCDATA&&PreinvGen.contexto(P,DCDATA);if(!ctx||!ctx.cut){el.innerHTML='<p class="st">Elige primero la comuna.</p>';return}
 const D=await PerfilaTerr.uv(ctx.cut);if(!document.body.contains(el))return;if(!D||!D.u||!D.u.length){el.innerHTML='<p class="st">No hay unidades vecinales para esta comuna.</p>';return}
 const K=P.claves;if(K.uvN!==D.u.length){K.uvN=D.u.length;touch()}
 const all=[];D.u.forEach(u=>u.p.forEach(r=>all.push(r)));let b=[1e9,1e9,-1e9,-1e9];all.forEach(r=>r.forEach(([x,y])=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}));
 const kx=Math.cos((b[1]+b[3])/2*Math.PI/180),W=760,sc=W/((b[2]-b[0])*kx||1e-3),H=Math.min(620,Math.max(260,(b[3]-b[1])*sc));const s2=Math.min(sc,H/((b[3]-b[1])||1e-3));
 const X=x=>((x-b[0])*kx*s2).toFixed(1),Y=y=>((b[3]-y)*s2).toFixed(1),w=((b[2]-b[0])*kx*s2),h=((b[3]-b[1])*s2);
 // Encuadre: con zonas marcadas se acerca a ellas (y a sus vecinas); el botón muestra toda la comuna. Al marcar no se mueve el mapa.
 const full=[-4,-4,w+8,h+8],XN=x=>(x-b[0])*kx*s2,YN=y=>(b[3]-y)*s2,V=u=>{if(!u._v)u._v=new Set(u.p.flatMap(r=>r.map(([x,y])=>x.toFixed(4)+','+y.toFixed(4))));return u._v};
 const punto=()=>Array.isArray(K.ubic)&&isFinite(K.ubic[0])?[+K.ubic[1],+K.ubic[0]]:null,marcadas=()=>{const s=new Set((K.uv||[]).map(String));return D.u.filter(u=>s.has(String(u.c)))};
 const cerca=()=>{const S=marcadas(),pt=punto(),q=S.flatMap(u=>u.p.flat()).concat(pt?[pt]:[],PerfilaPuntos.multi(P)?PerfilaPuntos.lista(P).filter(p=>p.ubic).map(p=>[p.ubic[1],p.ubic[0]]):[]);if(!q.length)return full;const x0=Math.min(...q.map(p=>XN(p[0]))),x1=Math.max(...q.map(p=>XN(p[0]))),y0=Math.min(...q.map(p=>YN(p[1]))),y1=Math.max(...q.map(p=>YN(p[1])));
  const bh=Math.max((y1-y0)*2.1,(x1-x0)/1.9*2.1,w/40),bw=bh*1.9;if(bw>w)return full;return [(x0+x1)/2-bw/2,(y0+y1)/2-bh/2,bw,bh]};
 let vb=cerca(),M=null;const lim={limites:full,min:w/60,max:full[2]*1.25};
 // El botón ofrece siempre la vista en la que no se está: la zona del proyecto o la comuna completa.
 const igual=(a,b)=>Math.abs(a[2]-b[2])<b[2]*.03&&Math.hypot(a[0]+a[2]/2-b[0]-b[2]/2,a[1]+a[3]/2-b[1]-b[3]/2)<b[2]*.03;
 const boton=()=>{const b=el.querySelector('.mzoom');if(!b)return;const c=cerca(),hay=c!==full,enZona=hay&&igual(vb,PerfilaMapa.acota(c,lim)),t=hay&&!enZona?'Acercar a la zona':'Ver toda la comuna';if(b.textContent!==t)b.textContent=t;b.hidden=!hay&&igual(vb,full)};
 const letra=()=>{const s=el.querySelector('svg');if(s)s.style.setProperty('--uvf',Math.max(8,Math.min(13,8.5+1.6*Math.log2(full[2]/vb[2]))).toFixed(1)+'px')};
 const draw=()=>{const S=marcadas(),sel=new Set(S.map(u=>String(u.c))),vs=new Set(S.flatMap(u=>[...V(u)])),ady=u=>!sel.has(String(u.c))&&vs.size&&[...V(u)].some(z=>vs.has(z));
  const pt=punto(),ce=pt||(S.length?[S.reduce((a,u)=>a+u.x[0],0)/S.length,S.reduce((a,u)=>a+u.x[1],0)/S.length]:null),km=S.reduce((a,u)=>a+u.k,0),c4=(v,n,p)=>Math.abs(v).toFixed(4).replace('.',',')+'° '+(v<0?n:p);
  el.innerHTML=`<div class="mapw"><svg viewBox="${vb.map(z=>z.toFixed(1)).join(' ')}" style="height:min(46vh,440px)" role="group" aria-label="Mapa de unidades vecinales. Arrastra para moverlo y usa la rueda, o las teclas + y −, para acercar.">${D.u.map(u=>{const on=sel.has(String(u.c)),ad=!on&&ady(u);return `<path data-uvc="${esc(u.c)}" d="${u.p.map(r=>'M'+r.map(([x,y])=>X(x)+','+Y(y)).join('L')+'Z').join('')}" fill="${on?'var(--map-on)':ad?'var(--map-ady)':'var(--map-uv)'}" stroke="${on?'var(--accent)':'var(--map-lin)'}" stroke-width="${on?2:0.7}"${ad?' stroke-dasharray="4 3"':''} vector-effect="non-scaling-stroke" fill-rule="evenodd"><title>UV ${esc(u.c)}${uvNom(u)?' '+esc(uvNom(u)):''} · ${String(u.k).replace('.',',')} km²${pobUV(u)?' · '+pobUV(u).toLocaleString('de-DE')+' hab.':''}</title></path>`}).join('')}${D.u.map(u=>`<text class="uvt${pt&&Math.hypot(XN(u.x[0])-XN(pt[0]),YN(u.x[1])-YN(pt[1]))<w/110?' alto':''}" x="${X(u.x[0])}" y="${Y(u.x[1])}" text-anchor="middle" fill="var(${sel.has(String(u.c))?'--text-primary':'--text-secondary'})" font-weight="${sel.has(String(u.c))?600:400}" pointer-events="none">${esc(u.c)}</text>`).join('')}${PerfilaPtsUI.marcadores(P,X,Y)??(pt?`<circle class="mpt" cx="${X(pt[0])}" cy="${Y(pt[1])}" fill="var(--danger)" stroke="var(--bg-surface)" stroke-width="2" vector-effect="non-scaling-stroke" pointer-events="none"/>`:'')}</svg>${ce?`<div class="mchip"><span>${c4(ce[1],'S','N')}, ${c4(ce[0],'O','E')}</span>${S.length?`<span>Área <b>${km.toFixed(2).replace('.',',')} km²</b></span>`:''}</div>`:''}<button type="button" class="btn sec sm mzoom" data-sh="zuv">Acercar a la zona</button>${PerfilaMapa.BOT}</div>`;
  const mw=el.firstElementChild;M=mw._mapa=PerfilaMapa.libre(mw.querySelector('svg'),Object.assign({vista:vb,cambio:z=>{vb=z;letra();boton()}},lim));vb=M.vista();letra();boton();uvRes(P,D);const ly=document.getElementById('uv-pts');if(ly)ly.innerHTML=PerfilaPtsUI.leyenda(P)};el._pinta=draw;el._cerca=()=>{const c=cerca();if(c!==full)M.ir(c)};
 el._zoom=()=>{const c=cerca();M.ir(c!==full&&!igual(vb,PerfilaMapa.acota(c,lim))?c:full)};
 el.addEventListener('click',e=>{const sv=e.target.closest('svg.libre');if(sv&&PerfilaPtsUI.marcando()){const m=sv.getScreenCTM(),vx=(e.clientX-m.e)/m.a,vy=(e.clientY-m.f)/m.d;PerfilaPtsUI.alTocar(P,b[3]-vy/s2,b[0]+vx/(kx*s2));return}
  const p=e.target.closest('[data-uvc]');if(!p)return;const c=p.dataset.uvc,fj=PerfilaPtsUI.fija(P,c);if(fj){const r=document.getElementById('uv-res');if(r)r.innerHTML=`La UV ${esc(c)} es parte del área directa porque ahí está ${fj.cod}${fj.nom?' ('+esc(fj.nom)+')':''}. Mueve o quita ese punto si no corresponde.`;return}K.uv=K.uv||[];const i=K.uv.indexOf(c);const an=pobUVs(P).n;if(i>=0)K.uv.splice(i,1);else K.uv.push(c);uvSet(P,D);PerfilaPtsUI.poblar(P,an);touch();draw()});
 if(!(K.uv||[]).length){const v=P.v,m=String((v&&v.lugar)||(P.g&&P.g.lugar)||'').match(/^Unidad vecinal\s+(\S+)/i);if(m){const u=D.u.find(x=>String(x.c)===m[1]||String(+x.c)===String(+m[1]));if(u){K.uv=[String(u.c)];uvSet(P,D);touch()}}}
 if((K.uv||[]).length&&(K.uvInfo||[]).some(x=>x.p===undefined))uvSet(P,D);draw()}
function uvSet(P,D){const K=P.claves;K.uvInfo=(K.uv||[]).map(cc=>{const u=D.u.find(x=>String(x.c)===cc);return {c:cc,n:uvNom(u),k:u?u.k:0,p:pobUV(u),h:u&&u.h?u.h.slice(1):null}});
 const lk=P.v?'v':P.g?'g':null;if(lk&&K.uvInfo.length&&(!String(P[lk].lugar||'').trim()||/^Unidad vecinal\b/i.test(String(P[lk].lugar||'')))){const x=K.uvInfo[0],tc=t=>t.toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());const nm=String(x.n||'').trim();P[lk].lugar=nm&&nm!==String(x.c)&&!/^[A-Z]?\d+[A-Z]?$/i.test(nm)?tc(nm):'';const el=document.querySelector('[data-k="'+lk+'.lugar"]');if(el&&el.value!==P[lk].lugar){el.value=P[lk].lugar;el.dispatchEvent(new Event('change',{bubbles:true}))}}
 if(autoBenef(P)){[['v.benefDir',P.v.benefDir],['v.benefInd',P.v.benefInd]].forEach(([k,val])=>{const el=document.querySelector('[data-k="'+k+'"]');if(el&&document.activeElement!==el)el.value=fmtIn(val)})}}
new MutationObserver(()=>{const m=document.getElementById('uv-map');if(m&&!m.dataset.mounted)uvMount()}).observe(document.documentElement,{childList:true,subtree:true});
document.addEventListener('click',e=>{const t=e.target.closest('[data-erdset]');if(!t)return;const P=projs[cur];if(!P||!P.claves)return;P.claves.erd=t.dataset.erdset;touch();const s=$('sec');if(s)pintaSec(s)});


// ---------- Lugares de la comuna elegida (evita mezclar sectores de otra comuna) ----------
// Sugerencias según la tipología: salud → establecimientos de salud; educación → establecimientos educacionales;
// obras territoriales (deporte, plazas, vías, alumbrado, seguridad…) → unidades vecinales de la comuna; estudios y ANF → nada.
const LUGUV={};
function lugTema(P){if(!P)return '';if(PerfilaV.esVia(P)){const T=PerfilaV.tipo(P.v.tip)||{};if(T.kind==='estudio'||(T.kind==='anf'&&T.id!=='c33-alarmas'))return 'nada';return PerfilaProf.temaDe(T.id,T.nombre)||'territorio'}
 if(!P.tipologia||P.tipologia==='sar')return 'sar';const T=PerfilaG2.tipo(P.tipologia)||{};return PerfilaProf.temaDe(P.tipologia,T.nombre)||'territorio'}
function lugaresDe(comuna,P){if(!comuna||typeof DCDATA==='undefined'||!DCDATA)return [];const n=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
 const c=Object.values(DCDATA.com||{}).find(x=>n(x.n)===n(comuna));if(!c)return [];const t=lugTema(P||(cur&&projs[cur]));const u=a=>[...new Set(a)].sort((x,y)=>x.localeCompare(y,'es'));
 if(t==='nada')return [];
 if(P&&esNuevo(P)&&!LUG_TERR.includes(t)&&t!=='sar')return [];
 if(t==='sar')return u((c.est||[]).filter(e=>/sapu|sar|cesfam|cecosf|consultorio|centro de salud/i.test(e[0]+' '+e[1])).map(e=>e[0]));
 if(t==='salud')return u((c.est||[]).map(e=>e[0]));
 if(t==='educacion')return u((c.edu||[]).map(e=>e[0]));
 // Obras territoriales: la zona se marca en el mapa (paso 2), así que aquí no se sugieren unidades vecinales para no pedir el dato dos veces.
 if(t!=='uvlista')return [];
 // Resto: unidades vecinales (fuente MDSF/RSH 2026). Se cargan en segundo plano y se insertan en la lista.
 const cut=String(+(Object.keys(DCDATA.com).find(k=>DCDATA.com[k]===c)||c.cut||0));
 if(LUGUV[cut])return LUGUV[cut];
 if(window.PerfilaTerr&&+cut&&!LUGUV['_'+cut]){LUGUV['_'+cut]=1;PerfilaTerr.uv(cut).then(D=>{const tc=x=>x.toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
  LUGUV[cut]=(D&&D.u||[]).map(x=>{const nm=String(x.n||'').trim(),cd=String(x.c||'').trim();return /^[A-Z]?\d+[A-Z]?$/i.test(nm)||nm===cd?'Unidad vecinal '+cd:'Unidad vecinal '+cd+' '+tc(nm)}).sort((a,b)=>a.localeCompare(b,'es',{numeric:true}));
  const el=document.getElementById('dl-lugar');if(el)el.innerHTML=LUGUV[cut].map(x=>`<option value="${esc(x)}"></option>`).join('')}).catch(()=>{})}
 return []}
const LUGK=['v.lugar','g.lugar','claves.establecimiento'];
document.addEventListener('input',e=>{const el=e.target;if(!cur||!projs[cur])return;const P=projs[cur],K=P.claves;if(!K)return;
 if(K._com===undefined)K._com=K.comuna||'';
 if(LUGK.includes(el.dataset.k)){K.lugarCom=K.comuna||'';K.lugarAviso='';return}
 if(el.dataset.k==='claves.comuna')setTimeout(()=>{const prev=K._com;if(!K.comuna||K.comuna===prev)return;if(!COMUNAS.some(c=>c[0]===K.comuna))return;K._com=K.comuna;{const c=findCom(K.comuna);if(c){K.region=c[1];P.meta.comuna=c[0];P.meta.region=c[1]}}if(!prev){touch();const sc0=$('sec');if(sc0)pintaSec(sc0);const m=document.getElementById('uv-map');if(m){delete m.dataset.mounted;m.innerHTML='<p class="st">Cargando el mapa de la comuna…</p>';uvMount()}return}
  const borr=[];LUGK.forEach(k=>{const [a,b]=k.split('.');if(P[a]&&P[a][b]&&(!K.lugarCom||K.lugarCom===prev)){borr.push(P[a][b]);P[a][b]=''}});
  if(K.institucion&&new RegExp(prev.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$','i').test(K.institucion)){K.institucion=K.institucion.replace(new RegExp(prev.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$','i'),K.comuna);if(P.meta)P.meta.institucion=K.institucion}
  if((K.uv||[]).length){K.uv=[];K.uvInfo=[];K.uvN=0}
  if(PerfilaPuntos.multi(P))K.ubic=null;delete K.puntos;['p1Uv','p1Zona','uvPts'].forEach(k=>delete K[k]);
  K.lugarCom=K.comuna;K.lugarAviso=borr.length?`Cambiaste la comuna de ${prev} a ${K.comuna}: se borró "${borr[0]}" y las unidades vecinales marcadas, para no mezclar datos. Indica el sector, villa o recinto de ${K.comuna}.`:'';touch();const sc=$('sec');if(sc)pintaSec(sc)},0)});

// ---------- Agente Orquestador ----------
const ORQ_VER=3;let ORQRUN=false,ORQMSG='',ORQEST=0,ORQT0=0,ORQPROM=null;
const orqResta=()=>{if(!ORQEST)return '';const q=Math.max(5,Math.round(ORQEST-(Date.now()-ORQT0)/1000));return q>=60?` · quedan ~${Math.round(q/60)} min`:` · quedan ~${q} s`};
async function orqOpts(P){const K=P.claves||{};let ficha=[];try{const ctx=typeof DCDATA!=='undefined'&&DCDATA&&K.comuna?PreinvGen.contexto(P,DCDATA):null;if(ctx&&window.PerfilaTerr){ficha=PerfilaTerr.ficha(ctx,K.uvN?[{dato:'Unidades vecinales de la comuna',valor:String(K.uvN),fuente:PerfilaTerr.UVF,anio:'2026'}]:[]);if((K.uv||[]).length){const D=await PerfilaTerr.uv(ctx.cut);ficha=ficha.concat(PerfilaTerr.equipFicha(PerfilaTerr.equipUV(ctx.c0,D,K.uv)))}}}catch(e){}
 let docs=docsItems(P).map(x=>({t:x.t,ok:x.st!=='pend'}));
 return {tema:temaDeP(P),ficha,docs,onEdit:k=>markEdit(P,k)}}
// Datos que cambian la justificación o la evaluación (qué problema resuelve, de dónde sale la demanda, costos propios). Si faltan, los textos se redactan sobre un supuesto.
function orqPrevios(P){try{useP(P);const O=G.observaciones(P,G.calc(P)).filter(o=>o.decide),pasos=SECS.slice(0,-1);return O.map(o=>{const i=pasos.findIndex((S,j)=>j===0?o.cap===0||S.caps.includes(o.cap):S.caps.includes(o.cap));return Object.assign({c:obsCampo(P,o,i)},o)})}catch(e){console.warn('previos',e);return []}}
// Respuestas que cambian la justificación: si cambian después de redactar, los textos de IA que se apoyaban en la anterior se vuelven a escribir. Lo que escribió el usuario no se toca.
const decFirma=P=>JSON.stringify([P.cal&&P.cal.modo?P.cal:0,(P.g&&P.g.dep&&P.g.dep.modo)||0,(P.g&&P.g.dfu&&P.g.dfu.modo)||0,((P.claves||{}).catProy||{}).id||0]);
const DEC_NO=/terreno|gestion|finOp|politica|nombre/,deIA=(P,k)=>!!(P.redactado||{})[k]||(P.edit||{})[k]>1e12; // edit guarda la fecha cuando el texto lo escribió el botón de IA
function decTextos(P){const s=decFirma(P);if(s===(P.decSig===undefined?decFirma({}):P.decSig))return [];let L=[];try{L=PerfilaAg.campos(P).filter(([k])=>PerfilaAg.PROSA[k]&&!DEC_NO.test(k)&&deIA(P,k))}catch(e){}return L.concat(deIA(P,'problema.det')?[['problema.det','Árbol de problemas']]:[])}
function decRenueva(P,L){L.forEach(([k])=>{[k].concat(k==='problema.det'?['problema.causas','problema.efectos'].filter(x=>deIA(P,x)):[]).forEach(x=>{delete (P.redactado||{})[x];delete (P.edit||{})[x]});if(k==='problema.det')P.problema.det={}});P.decSig=decFirma(P);
 // La IA conserva las causas que ya están: las automáticas se rehacen con la respuesta nueva antes de pedirle el texto.
 const ed=P.edit||{},li=k=>!ed['problema.'+k]&&!(P.redactado||{})['problema.'+k];if(P.g&&PerfilaG2.esGen(P)&&P.g.generado){if(!ed['objetivos.especificos'])P.objetivos.especificos='';['central','causas','efectos'].forEach(k=>{if(li(k))P.problema[k]=''});PerfilaG2.generar(P,true)}
 else if(PerfilaCal.solo(P)&&li('causas'))P.problema.causas=String(P.problema.causas||'').split('\n').filter(l=>!/insuficiente capacidad|capacidad[^.]{0,40}insuficiente|falta de capacidad|oferta insuficiente/i.test(l)).join('\n')}
const prevFirma=L=>L.map(o=>o.t.slice(0,60)).join('|');
// Antes de gastar créditos: versión vigente y datos decisivos. Devuelve 'ia' (seguir), 'sin' (Word sin IA) o 'no' (el usuario va a responder).
async function orqPuede(P,descarga){if(typeof SAMPLE==='undefined'||!SAMPLE||ORQRUN)return 'ia';if(window.PerfilaVer&&await PerfilaVer.frena(true))return preguntaPrevia(`<h2>Hay una versión nueva de Perfila</h2><p>Esta pestaña sigue con la anterior. Recarga antes de redactar, para no gastar créditos en textos con errores que ya están corregidos. Tu proyecto queda guardado.</p>`,`<button type="button" class="btn" data-verrec="1">Guardar y recargar</button>`+(descarga?'<button type="button" class="btn sec" data-prev="sin">Descargar sin usar IA</button>':'')+'<button type="button" class="btn ghost" data-prev="no">Cancelar</button>');
 {const m=window.PerfilaPlan&&await PerfilaPlan.motivo(P);if(m)return preguntaPrevia(PerfilaPlan.cuerpo(m,P),(descarga?'<button type="button" class="btn" data-prev="sin">Descargar sin usar IA</button>':'')+PerfilaPlan.boton(m)+'<button type="button" class="btn ghost" data-prev="no">Cerrar</button>')}
 const L=orqPrevios(P),f=prevFirma(L),D=decTextos(P),m=D.length,rehace=m?`<p><b>${m===1?'1 sección se volverá':m+' secciones se volverán'} a redactar</b>, porque cambiaste una respuesta en la que se apoyaba${m===1?'':'n'}: ${esc(D.map(x=>x[1]).join(', '))}. Lo que escribiste tú no se toca.</p>`:'';
 if(!L.length||P.prevOk===f){if(!m)return 'ia';const r=await preguntaPrevia('<h2>Hay textos que ya no calzan con tus respuestas</h2>'+rehace,`<button type="button" class="btn" data-prev="ia">Volver a redactar (usa créditos)</button>`+(descarga?'<button type="button" class="btn sec" data-prev="sin">Descargar sin usar IA</button>':'')+'<button type="button" class="btn ghost" data-prev="no">Cancelar</button>');if(r==='ia'){decRenueva(P,D);touch()}return r}
 const n=L.length;
 const r=await preguntaPrevia(`<h2>${n===1?'Falta un dato que cambia':`Faltan ${n} datos que cambian`} el estudio</h2><p>Los demás datos están bien. Si respondes esto primero, los textos salen bien fundamentados y no gastas créditos en redactarlos dos veces.</p><ul>${L.map(o=>`<li><span>${esc(o.t)}</span>${o.c?`<a class="btn sec sm" href="#p/${cur}/${o.c.paso}" data-irk="${esc(o.c.k)}" data-paso="${o.c.paso}" data-prev="no">Responder</a>`:''}</li>`).join('')}</ul>`+rehace,
  `<button type="button" class="btn sec" data-prev="ia">Redactar igual (usa créditos)</button>`+(descarga?'<button type="button" class="btn sec" data-prev="sin">Descargar sin usar IA</button>':'')+'<button type="button" class="btn ghost" data-prev="no">Cancelar</button>');
 if(r==='ia'){P.prevOk=f;decRenueva(P,D);touch()}return r}
function preguntaPrevia(cuerpo,botones){return new Promise(ok=>{const d=document.createElement('dialog');d.className='prev';d.innerHTML=cuerpo+`<div class="row">${botones}</div>`;document.body.appendChild(d);let r='no';d.addEventListener('click',e=>{const b=e.target.closest('[data-prev]');if(b){r=b.dataset.prev;d.close()}});d.addEventListener('close',()=>{d.remove();ok(r)});d.showModal()})}
async function orqRun(P,onMsg){if(ORQRUN)return ORQPROM;ORQRUN=true;ORQT0=Date.now();ORQEST=40;useP(P);let fin;ORQPROM=new Promise(r=>fin=r);const sm=iaDe(P);
 try{if(P.g&&!(P.edit||{})['g.base']&&typeof SAMPLE!=='undefined'&&SAMPLE){const b=PerfilaCoh.avisos(P,{base:0}).find(o=>o.fix==='base');if(b)cambiaBase(P,b.anio)}
  const rep=await PerfilaAg.orquestar(sm,P,G,Object.assign(await orqOpts(P),{onEst:e=>{ORQEST=e+(Date.now()-ORQT0)/1000},onStep:m=>{ORQMSG=m;onMsg&&onMsg(m)}}));
  if(!decTextos(P).length)P.decSig=decFirma(P);P.orq=rep;P.auditoria=rep.auditoria;P.orqHist=(P.orqHist||[]).concat([{fecha:rep.fecha,antes:rep.antes,despues:rep.despues,errores:rep.errores,red:(rep.pasos.find(x=>x.agente==='Redactor')||{red:[]}).red.filter(r=>!r.error).length,pend:rep.pendientes.length,conIA:rep.conIA,pasos:rep.pasos.map(x=>({agente:x.agente,estado:x.estado,items:x.items}))}]).slice(-12);
  P.orqVer=ORQ_VER;touch();P.orqUpd=P.upd;fin(rep);try{const sc=$('sec'),ae=document.activeElement;if(sc&&cur&&projs[cur]===P&&!(ae&&sc.contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)))pintaSec(sc)}catch(e){}return rep}
 catch(e){console.warn('orq',e);fin(null);return null}
 finally{ORQRUN=false;ORQMSG='';ORQEST=0}}
async function orqAntesDeDescargar(P,st){if(typeof PerfilaAg==='undefined')return;
 if(!ORQRUN&&P.orq&&P.orqUpd&&P.upd&&P.upd<=P.orqUpd&&P.orqVer===ORQ_VER)return;
 if(!ORQRUN){const q=await orqPuede(P,true);if(q==='sin')return;if(q==='no'){const e=new Error('cancelada');e.code='cancelada';throw e}}
 // Avance con tiempo estimado y opción de bajar el borrador sin esperar (los agentes siguen trabajando y el próximo Word sale completo).
 let salto;const corte=new Promise(r=>salto=r);if(st){st.innerHTML='<span id="orqtx"></span> <button class="btn sm" type="button" id="dlnow" style="margin-left:8px">Descargar borrador ahora</button>';const b=$('dlnow');if(b)b.onclick=()=>salto('ya')}
 const msg=m=>{const t=$('orqtx');if(t)t.textContent=`Agentes trabajando · ${m||ORQMSG||'preparando…'}${orqResta()}`};
 msg('');const tic=setInterval(()=>msg(ORQMSG),1000);
 const r=await Promise.race([orqRun(P,msg),corte]);clearInterval(tic);
 if(r==='ya'){if(st)st.textContent='Descargando el borrador; los agentes siguen mejorándolo en segundo plano.';return}
 const s=$('sec');if(s&&cur)pintaSec(s)}
const AGIC={'Investigador territorial':'pin','Normativo':'layers','Motor de cálculo':'chart','Redactor':'bulb','Auditor':'check'};
function orqFaltas(P){const out=[];let red=0;try{useP(P);const det=PerfilaAg.auditar(P,G);const MAP=PerfilaV.esVia(P)?AG_PASO_V:AG_PASO;
  const ids=new Set(det.items.filter(x=>x.ok===false).map(x=>x.id));const vac=[];try{PerfilaAg.campos(P).forEach(([k,l])=>{if(!String(get(P,k)||'').trim())vac.push([k,l])})}catch(e){}
  det.items.filter(x=>x.ok===false).forEach(x=>{if(x.quien==='redactor'){red++;return}if(x.id==='textos'&&vac.length){vac.forEach(([k,l])=>out.push({ag:'Auditor',t:`Falta el texto "${l}". Escríbelo en su paso o pulsa "Auditar y corregir".`,paso:pasoDeCampo(P,k),k,nivel:x.nivel}));return}if(/^obs/.test(x.id)&&((/instituci|comuna/i.test(x.t)&&ids.has('inst'))||(/presupuesto|monto|costo/i.test(x.t)&&ids.has('monto'))||(/beneficiari/i.test(x.t)&&ids.has('benef'))))return;const kc=campoDe(x),pc=kc?pasoDeCampo(P,kc):null;out.push({ag:'Auditor',t:x.accion||x.t,paso:pc!=null?pc:MAP[x.id],k:pc!=null?kc:'',nivel:x.nivel})});
  {const D=docsItems(P),f=D.filter(x=>x.st==='pend'),pd=PerfilaV.esVia(P)?5:SECS.length-2;if(f.length)out.unshift({ag:'Normativo',t:`Marca los antecedentes que ya tienes: falta${f.length>1?'n':''} ${f.length} de ${D.length} (${f.slice(0,2).map(x=>x.t).join('; ')}${f.length>2?'…':''})`,paso:pd,k:'@docs',nivel:'aviso'})}}catch(e){console.warn('faltas',e)}
 return {out,red}}
function orqCard(P){if(typeof PerfilaAg==='undefined')return '';const R=P.orq;const {out,red}=orqFaltas(P);
 const n=out.length,ok=!n;
 const titulo=ok?`${ic('check')} Todo listo para descargar`:`${ic('alert')} Falta${n>1?'n':''} ${n} cosa${n>1?'s':''} para que el Word quede listo`;
 const sub=ok?'Los agentes no tienen nada pendiente que dependa de ti.'+(red?` Al descargar, el redactor hará ${red} ajuste${red>1?'s':''} de redacción.`:''):'Solo se muestra lo que falta. Lo demás está bien.'+(red?` Además, al descargar el redactor hará ${red} ajuste${red>1?'s':''} de redacción.`:'');
 let mk=[];try{mk=PerfilaAg.marcadores(P)}catch(e){}
 const form=mk.length?`<details class="mkform" open style="margin-top:10px"><summary class="st"><b>Datos pendientes del texto (${mk.length})</b>: escribe el dato y pulsa Usar, o Quitar si no aplica</summary>${mk.map((m,j)=>`<div class="mkrow"><div><span class="agq">${esc(m.l)}</span> ${esc(m.d)}</div><div class="row" style="gap:6px;flex-wrap:nowrap"><input type="text" id="mk-${j}" data-mkin="${j}" placeholder="Escribe el dato" style="min-width:180px"><button class="btn sm" type="button" data-mkok="${j}">Usar</button><button class="btn ghost sm" type="button" data-mkdel="${j}">Quitar</button></div></div>`).join('')}</details>`:'';
 const lista=n?`<ul class="obs faltas" style="margin-top:10px">${out.map(x=>`<li class="${x.nivel}"><span><span class="agq">${esc(x.ag)}</span> <b>${esc(x.t)}</b></span>${x.paso!=null&&(x.paso!==tab||x.k)?`<a class="btn ghost sm" href="#p/${cur}/${x.paso}"${x.k?` data-irk="${esc(x.k)}" data-paso="${x.paso}"`:''}>Ir</a>`:''}</li>`).join('')}</ul>`:'';
 const top=`<div class="orqest ${ok?'ok':'falta'}"><div class="ot">${titulo}</div><div class="st">${sub}</div>${lista}${form}</div>
 <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn${ok?' ghost':''}" type="button" id="orqrun"${ORQRUN?' disabled':''}>${ic('refresh')} ${ORQRUN?esc(ORQMSG||'Trabajando…'):'Revisar de nuevo ahora'}</button></div>`;
 const expl=`<p class="st" style="margin:8px 0">El orquestador coordina a los agentes en orden: el <b>Investigador territorial</b> reúne los datos con fuente y año y la ERD; el <b>Normativo</b> revisa anexos y requisitos del Gobierno Regional; el <b>Motor de cálculo</b> valida cifras; el <b>Redactor</b> escribe el preinversional sin inventar cifras; y el <b>Auditor</b> lo revisa como analista y lo devuelve al Redactor hasta dejarlo corregido. ${typeof SAMPLE!=='undefined'&&SAMPLE?'Corren solos cada vez que descargas el Word, si cambiaste algo.':'La redacción con Claude necesita permiso para usar Claude.'}</p>`;
 let tec='';if(R){const d=new Date(R.fecha),viejo=P.upd&&P.orqUpd&&P.upd>P.orqUpd,EST={ok:['ok','Listo'],aviso:['aviso','Con avisos'],error:['error','Con faltas']};
  tec=`<p class="st" style="margin:8px 0">Última ejecución: ${d.toLocaleDateString('es-CL')} ${d.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'})} · ${R.seg} s · cumplimiento ${R.antes}% → ${R.despues}%${viejo?' · hubo cambios después; se actualiza al descargar':''}</p><div class="scroll"><table><tbody>${R.pasos.map(x=>`<tr><td style="white-space:nowrap;vertical-align:top">${ic(AGIC[x.agente]||'bulb')} <b>${esc(x.agente)}</b></td><td><span class="tag ${x.estado}">${(EST[x.estado]||EST.aviso)[1]}</span></td><td class="st">${x.items.map(esc).join('<br>')}</td></tr>`).join('')}</tbody></table></div>`}
 const body=top+`<details class="orqdet" style="margin-top:12px"><summary><span class="st">Ver cómo trabajan los agentes y el detalle técnico</span></summary>${expl}${tec}</details>`;
 return `<div id="orqcard">${card('Agentes de Perfila',body)}</div>`}
document.addEventListener('click',async e=>{const t=e.target.closest('#orqrun');if(!t)return;const P=projs[cur];if(!P||await orqPuede(P)!=='ia')return;const upd=()=>{const el=$('orqcard');if(el)el.outerHTML=orqCard(P)};
 const p=orqRun(P,()=>upd());upd();await p;const s=$('sec');if(s)pintaSec(s)});
// ---------- Panel de administrador ----------
function renderAdmin(){const ids=Object.keys(projs).filter(id=>projs[id]&&projs[id].meta);const L=ids.map(id=>({id,P:projs[id]}));
 const runs=[];L.forEach(({id,P})=>(P.orqHist||[]).forEach(h=>runs.push(Object.assign({id,nom:nombreDe(P)},h))));runs.sort((a,b)=>String(b.fecha).localeCompare(String(a.fecha)));
 const con=L.filter(x=>x.P.orq),prom=con.length?Math.round(con.reduce((a,x)=>a+x.P.orq.despues,0)/con.length):0,red=runs.reduce((a,r)=>a+(r.red||0),0),pend=con.reduce((a,x)=>a+x.P.orq.pendientes.length,0);
 const kp=`<div class="kp"><div><span class="sub">Postulaciones</span><b>${L.length}</b><span class="sub">${con.length} revisadas por los agentes</span></div><div><span class="sub">Ejecuciones de agentes</span><b>${runs.length}</b></div><div><span class="sub">Cumplimiento promedio</span><b>${prom}%</b><span class="sub">criterios del analista GORE/MDSF</span></div><div><span class="sub">Textos redactados</span><b>${red}</b></div><div><span class="sub">Pendientes de datos</span><b>${pend}</b></div></div>`;
 const tb=`<div class="scroll"><table><thead><tr><th>Postulación</th><th>Vía</th><th>Comuna</th><th>Última revisión</th><th class="n">Cumplimiento</th><th class="n">Pendientes</th><th></th></tr></thead><tbody>${L.sort((a,b)=>(b.P.upd||0)-(a.P.upd||0)).map(({id,P})=>{const R=P.orq;return `<tr><td>${esc(nombreDe(P))}</td><td>${vtag(viaV(P))}</td><td>${esc(P.meta.comuna||(P.claves&&P.claves.comuna)||'–')}</td><td>${R?new Date(R.fecha).toLocaleString('es-CL',{dateStyle:'short',timeStyle:'short'}):'<span class="st">Sin revisar</span>'}</td><td class="n">${R?`${R.antes}% → <b>${R.despues}%</b>`:'–'}</td><td class="n">${R?R.pendientes.length:'–'}</td><td><a class="btn ghost sm" href="#p/${id}/${SECS_LAST(P)}">Abrir</a></td></tr>`}).join('')}</tbody></table></div>`;
 const act=runs.slice(0,15).map(r=>`<details style="border-bottom:1px solid var(--border-subtle);padding:8px 0"><summary><b>${esc(r.nom)}</b> <span class="st">· ${new Date(r.fecha).toLocaleString('es-CL',{dateStyle:'short',timeStyle:'short'})} · ${r.antes}% → ${r.despues}% · ${r.red||0} textos redactados · ${r.pend} pendientes${r.conIA?'':' · sin Claude'}</span></summary><div style="padding:6px 0 0 8px">${(r.pasos||[]).map(x=>`<p style="margin:4px 0"><b>${esc(x.agente)}</b> <span class="tag ${x.estado}">${x.estado==='ok'?'Listo':x.estado==='error'?'Con faltas':'Con avisos'}</span><br><span class="st">${(x.items||[]).map(esc).join(' · ')}</span></p>`).join('')}</div></details>`).join('')||'<p class="st">Aún no hay ejecuciones. Los agentes corren al descargar el Word o con el botón del último paso.</p>';
 $('main').innerHTML=`<div class="shd"><div><div class="st">Administración</div><h2>Panel de agentes</h2></div></div>${kp}${card('Estado de las postulaciones',tb)}${card('Actividad de los agentes',act)}`}
function SECS_LAST(P){useP(P);return SECS.length-1}

// ---------- Agente Auditor (analista GORE / MDSF) ----------
let AGRUN=false,AGMSG='';
const AG_PASO={descriptor:0,inst:0,erd:1,pladeco:1,pladecoVig:1},AG_PASO_V={benefTxt:1,benefUsuarios:1,erdVig:1,montoTxt:3,altJust:3,accCoh:1,descriptor:0,inst:0,idi:0,zona:0,benef:1,benefRef:1,erd:1,pladeco:1,pladecoVig:1,erdReg:1,problema:1,probFalta:1,causas:1,efectos:1,evid:1,objetivo:2,monto:3,topeFril:3,mantIgual:3,omDif:3,omConcejo:4,plazo8:4,pend:6,textos:6};
function agCard(P){if(typeof PerfilaAg==='undefined')return '';useP(P);const det=PerfilaAg.auditar(P,G),A=P.auditoria;
 const fails=det.items.filter(x=>x.ok===false),oks=det.items.filter(x=>x.ok===true);
 const ring=`<div style="display:flex;align-items:center;gap:14px"><div style="width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:18px;background:conic-gradient(${det.errores?'var(--danger)':det.score<90?'var(--warning)':'var(--success)'} ${det.score*3.6}deg,var(--border-subtle) 0)"><span style="background:var(--bg-surface);border-radius:50%;width:50px;height:50px;display:grid;place-items:center">${det.score}%</span></div><div><b>${det.ok} de ${det.total} criterios del analista cumplidos</b><div class="st">${det.errores?det.errores+' observación'+(det.errores>1?'es':'')+' que haría devolver la postulación':'Sin observaciones graves'}</div></div></div>`;
 const MAP=PerfilaV.esVia(P)?AG_PASO_V:AG_PASO;const li=x=>{const s=MAP[x.id];const tx=x.accion||x.t;return `<li class="${x.nivel}">${ic(x.nivel==='error'?'alert':'bulb')}<span><b>${esc(tx)}</b>${!x.accion&&x.det?'<br><span class="st">'+esc(x.det)+'</span>':''}<br><span class="st">${esc(x.grupo||'')}${x.nivel==='error'?' · el GORE lo observaría':' · recomendado'}${x.quien==='redactor'?' · lo corrige el redactor':' · depende de ti'}</span></span>${s!=null&&s!==tab?`<a class="btn ghost sm" href="#p/${cur}/${s}">Ir</a>`:''}</li>`};
 let last='';if(A&&A.fecha){const d=new Date(A.fecha);
  last=`<h3 style="margin:18px 0 6px">Última auditoría · ${d.toLocaleDateString('es-CL')} ${d.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit'})}</h3><p class="st">Cumplimiento ${A.antes.score}% → ${A.despues.score}%${A.conIA?'':' (solo checklist, sin revisión con Claude)'}</p>${agResumen(A)}`+
  (A.correcciones.length?`<h4 style="margin:10px 0 4px">Corregido automáticamente</h4><ul class="obs">${A.correcciones.map((c,i)=>`<li class="ok">${ic('check')}<span><b>${esc(c.titulo||c.campo)}</b>${c.tipo==='sin IA'?' · sin IA':' · redactor'}${c.error==='deshecho'?' · deshecho':c.error?' · no se pudo corregir':''}<br><span class="st">${esc((c.obs||[]).join(' · '))}</span></span>${c.antes!=null&&!c.error?`<button class="btn ghost sm" type="button" data-agundo="${i}">Deshacer</button>`:''}</li>`).join('')}</ul>`:'')+
  agObsHtml(P,A)}
 const body=`<p style="margin-top:0">Revisa el borrador como lo haría el analista del Gobierno Regional y del MDSF: descriptor, coherencia de beneficiarios y montos entre capítulos, ERD y PLADECO vigentes, árbol de problemas y datos pendientes. Lo que es redacción lo devuelve al redactor para corregirlo${typeof SAMPLE!=='undefined'&&SAMPLE?'':' (la corrección automática necesita permiso para usar Claude)'}; lo que depende de un dato tuyo te lo deja indicado. El redactor nunca inventa cifras: si falta un dato escribe [DATO PENDIENTE].</p>
 <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">${ring}<button class="btn" type="button" id="auditar"${AGRUN?' disabled':''}>${ic('check')} ${AGRUN?esc(AGMSG||'Auditando…'):'Auditar y corregir el borrador'}</button></div>
 ${fails.filter(x=>x.quien!=='redactor').length?`<p class="st" style="margin:14px 0 0">${ic('bulb')} Lo que depende de ti está arriba, en <b>Agentes de Perfila</b>, con un botón para ir a cada campo.</p>`:''}${fails.filter(x=>x.quien==='redactor').length?`<details style="margin-top:12px"><summary class="st">Ajustes de redacción que hará el redactor (${fails.filter(x=>x.quien==='redactor').length})</summary><ul class="obs">${fails.filter(x=>x.quien==='redactor').map(li).join('')}</ul></details>`:''}
 ${last}
 <details style="margin-top:12px"><summary class="st">Criterios cumplidos (${oks.length})</summary><ul class="obs">${oks.map(x=>`<li class="ok">${ic('check')}<span>${esc(x.t)}</span></li>`).join('')}</ul></details>`;
 return `<div id="agcard">${card('Agente Auditor · analista GORE / MDSF',body)}</div>`}
// Observaciones del analista: cada una con su acción (sin IA, con IA o dato tuyo)
const AG_IR=[[/ficha|recinto|catastro|encuesta|conteo/i,['@evid']],[/acuerdo|concejo|certificad|\bCIP\b|dominio|comodato|factibilidad|documento|antecedente|tasaci|aval[uú]o|gravamen/i,['@docs']],[/terreno|direcci/i,['claves.direccion','v.direccion']],[/presupuesto|partida|planilla/i,['@presupuesto']]];
function agIr(P,o,soloDocs){const t=o.t+' '+(o.sug||'');for(const [re,ks] of (soloDocs?AG_IR.slice(0,2):AG_IR))if(re.test(soloDocs?(o.sug||''):t))for(const k of ks){if(k[0]==='@'&&!SEL_ESP[k])continue;const pp=pasoDeCampo(P,k);if(pp!=null)return {k,paso:pp}}
 if(soloDocs)return null;if(o.campo){const pp=pasoDeCampo(P,o.campo);if(pp!=null)return {k:o.campo,paso:pp}}const q=OBS_K.find(([re])=>re.test(t));if(q)for(const k of q[1]){const pp=pasoDeCampo(P,k);if(pp!=null)return {k,paso:pp}}return null}
const TIPO_TX={auto_deterministico:'Se corrige sin IA',auto_ia:'Se corrige con IA',accion_usuario:'Requiere un dato o documento tuyo'};
function agCuenta(A){const ia=(A&&A.ia)||[],c=(A&&A.correcciones)||[];return {auto:c.filter(x=>!x.error).length+ia.filter(o=>o.estado==='corregida'&&o.via==='con IA').length,ia:ia.filter(o=>o.tipo==='auto_ia'&&o.estado!=='corregida'&&o.campo).length,det:ia.filter(o=>o.tipo==='auto_deterministico'&&o.estado!=='corregida').length,usr:ia.filter(o=>o.tipo==='accion_usuario'||(!o.campo&&o.estado!=='corregida')).length}}
function agResumen(A){if(!A||!A.fecha)return '';const n=agCuenta(A);return `<div class="agres"><span><b>${n.auto}</b> corregida${n.auto===1?'':'s'} automáticamente</span><span><b>${n.ia}</b> esperan tu clic para reescribir con IA</span><span><b>${n.usr}</b> requieren un dato o documento tuyo</span>${n.det?`<span><b>${n.det}</b> se corrigen sin IA con su botón</span>`:''}</div>`}
function agObsHtml(P,A){if(!A.ia||!A.ia.length)return '';const ia=SAMPLE||(typeof window!=='undefined'&&window.PERFILA_WEB);
 A.ia.forEach(o=>{if(!o.tipo)PerfilaAg.clasificarObs(P,o)});
 const pend=agPendIA(A),corriendo=A.ia.some(o=>o.estado==='corrigiendo');
 const todas=pend.length>1?`<div class="agtodas"><button class="btn sm" type="button" data-agiaall="1"${corriendo||!ia?' disabled':''}>${corriendo?'Reescribiendo con IA…':`Reescribir las ${pend.length} secciones observadas con IA`}</button><span class="st">Usa IA y consume créditos. Puedes deshacer cada una.</span></div>`:'';
 return `<h4 style="margin:10px 0 4px">Observaciones del analista</h4>${A.msgTodas?`<p class="st agmsg">${esc(A.msgTodas)}</p>`:''}${todas}<ul class="obs agobs">${A.ia.map((o,i)=>{const ok=o.estado==='corregida',run=o.estado==='corrigiendo',ir=ok?null:o.tipo==='auto_deterministico'&&o.campo?{k:o.campo,paso:pasoDeCampo(P,o.campo)}:agIr(P,o,o.tipo!=='accion_usuario'&&!!o.campo);if(ir&&ir.paso==null)ir=null;
  const bts=ok?`<button class="btn ghost sm" type="button" data-agiaundo="${i}">Deshacer</button>`:[
   o.tipo==='auto_deterministico'?`<button class="btn sm" type="button" data-agdet="${i}">Corregir ahora (sin IA)</button>`:'',
   o.campo&&o.tipo!=='auto_deterministico'?`<button class="btn ${o.tipo==='accion_usuario'?'ghost':''} sm" type="button" data-agia="${i}"${run||!ia?' disabled':''} title="Usa IA (consume créditos)">${run?'Reescribiendo…':o.tipo==='accion_usuario'?'Reescribir la redacción con IA':'Reescribir esta sección con IA'}</button>`:'',
   ir?`<a class="btn ghost sm" href="#p/${cur}/${ir.paso}" data-irk="${esc(ir.k)}" data-paso="${ir.paso}">${o.tipo==='accion_usuario'||o.tipo==='auto_deterministico'?'Ir al campo':'Adjuntar el respaldo'} →</a>`:''].join('');
  return `<li class="${ok?'ok':o.nivel}">${ic(ok?'check':o.nivel==='error'?'alert':'bulb')}<div class="agtx"><b>${esc(o.t)}</b>${o.sug?'<br><span class="st">'+esc(o.sug)+'</span>':''}<br><span class="st">${ok?'Corregida'+(o.via?' · '+esc(o.via):''):esc(TIPO_TX[o.tipo]||'')}${o.campo&&!ok?' · '+esc(agTit(P,o.campo)):''}${o.err?' · '+esc(o.err):''}</span>${bts?`<div class="agbt">${bts}</div>`:''}</div></li>`}).join('')}</ul>${!ia&&A.ia.some(o=>o.campo&&o.tipo!=='auto_deterministico')?'<p class="st">La reescritura con IA necesita permiso para usar Claude.</p>':''}`}
const agPendIA=A=>((A&&A.ia)||[]).map((o,i)=>[o,i]).filter(([o])=>o.campo&&o.tipo==='auto_ia'&&o.estado!=='corregida'&&o.estado!=='corrigiendo').map(([,i])=>i);
function agTit(P,k){const L=Object.fromEntries(PerfilaAg.campos(P).concat(PerfilaAg.altCampos(P)));return L[k]||k}
function agRedibuja(){const P=projs[cur],el=$('agcard');if(el&&P)el.outerHTML=agCard(P)}
const agTxt=v=>Array.isArray(v)?v.join('\n'):String(v==null?'':v);
const agPone=(P,k,t)=>set(P,k,Array.isArray(get(P,k))?String(t).split('\n').filter(Boolean):t);
// Corrección sin IA con guardia: si baja el cumplimiento del checklist, se deshace.
function agDet(P){useP(P);const a0=PerfilaAg.auditar(P,G).score,L=PerfilaAg.corregirSinIA(P,G,k=>markEdit(P,k));if(L.length&&PerfilaAg.auditar(P,G).score<a0){L.forEach(c=>agPone(P,c.campo,c.antes));return []}return L}
// Marca una observación como corregida: queda cerrada mientras su sección y los DATOS no cambien.
function agCierra(P,o,via){const A=P.auditoria;o.estado='corregida';o.via=via;o.err='';PerfilaAg.cerrarObs(P,G,o);if(A){A.huellas=A.huellas||{};if(o.campo)A.huellas[o.campo]=PerfilaAg.huellaCampo(P,o.campo);(o.det||[]).forEach(c=>{A.huellas[c.campo]=PerfilaAg.huellaCampo(P,c.campo)})}}
// Reescribe una sección con IA atendiendo todas sus observaciones; verifica sin IA y revierte si empeora.
// forzar: el usuario pidió el texto nuevo. Se deja siempre (puede deshacerlo) y se avisa qué criterio quedó por revisar.
async function agReescribe(P,k,obs,forzar){const sm=iaDe(P);if(!sm)throw new Error('sin IA');useP(P);const prev=agTxt(get(P,k)),A0=PerfilaAg.auditar(P,G),a0=A0.score;
 const nuevo=await PerfilaAg.redactor(sm,P,G,k,obs.map(o=>({t:o.t,sug:o.sug})),{obligatoria:1});if(!nuevo||!nuevo.trim())throw Object.assign(new Error('la IA respondió sin un texto utilizable'),{code:'vacio'});
 agPone(P,k,nuevo);markEdit(P,k);PerfilaAg.corregirSinIA(P,G,null);
 const A1=PerfilaAg.auditar(P,G);if(A1.score<a0){if(forzar){const n=A1.items.find(x=>x.ok===false&&!A0.items.some(y=>y.id===x.id&&y.ok===false));return {ok:true,prev,aviso:n?n.accion||n.t:'el checklist bajó de '+a0+' a '+A1.score}}agPone(P,k,prev);return {ok:false,prev}}return {ok:true,prev}}
async function agIA(i){const P=projs[cur],A=P&&P.auditoria,o=A&&A.ia&&A.ia[i];if(!o||!o.campo||o.estado==='corrigiendo')return;if(!SAMPLE){o.err='la IA no está disponible';agRedibuja();return}
 o.estado='corrigiendo';o.err='';agRedibuja();
 try{const r=await agReescribe(P,o.campo,[o]);if(r.ok){o.antes=r.prev;agCierra(P,o,'con IA')}else{o.estado='';o.err='la reescritura bajaba el cumplimiento: se mantuvo el texto anterior'}A.despues=PerfilaAg.auditar(P,G);touch()}
 catch(e){o.estado='';o.err='no se pudo reescribir; intenta de nuevo'}agRedibuja()}
// Todas juntas: una llamada por sección en paralelo, luego verificación rápida solo de esas secciones.
async function agIATodas(){const P=projs[cur],A=P&&P.auditoria;if(!A||!SAMPLE)return;const idx=agPendIA(A);if(!idx.length)return;
 const porCampo={};idx.forEach(i=>{const o=A.ia[i];(porCampo[o.campo]=porCampo[o.campo]||[]).push(o);o.estado='corrigiendo';o.err=''});const a0=PerfilaAg.auditar(P,G).score;A.msgTodas='';agRedibuja();
 const ks=Object.keys(porCampo),res=await Promise.all(ks.map(k=>agReescribe(P,k,porCampo[k]).then(r=>[k,r],()=>[k,null])));
 let ok=0,mal=0;res.forEach(([k,r])=>porCampo[k].forEach(o=>{if(r&&r.ok){o.antes=r.prev;agCierra(P,o,'con IA');ok++}else{o.estado='';o.err=r?'la reescritura bajaba el cumplimiento: se mantuvo el texto anterior':'no se pudo reescribir; intenta de nuevo';mal++}}));
 // verificación rápida (sin IA) solo de las secciones reescritas
 const det=PerfilaAg.auditar(P,G),malos=det.items.filter(x=>x.ok===false&&x.campo&&ks.includes(x.campo));A.despues=det;
 A.msgTodas=`Se reescribi${ks.length>1?'eron':'ó'} ${ks.length} ${ks.length>1?'secciones':'sección'} (${ok} observaci${ok===1?'ón':'ones'} cerrada${ok===1?'':'s'}${mal?`, ${mal} sin cambio`:''}). Verificación sin IA de esas secciones: ${malos.length?malos.length+' criterio'+(malos.length>1?'s':'')+' aún pendiente'+(malos.length>1?'s':''):'todo en verde'}. Cumplimiento ${a0}% → ${det.score}%.`;
 touch();const s=$('sec');if(s)pintaSec(s);else agRedibuja()}
async function agRun(){const P=projs[cur];if(AGRUN)return;AGRUN=true;AGMSG='Revisando…';const upd=()=>{const el=$('agcard');if(el)el.outerHTML=agCard(P)};upd();
 try{useP(P);const sm=iaDe(P);
  AGMSG='Corrigiendo sin IA…';upd();const a0=PerfilaAg.auditar(P,G),det=agDet(P);touch();
  const r=await PerfilaAg.ciclo(sm,P,G,{rondas:2,onStep:m=>{AGMSG=m;upd()},onEdit:k=>markEdit(P,k)});
  r.correcciones=det.concat(r.correcciones);r.antes={score:a0.score,errores:a0.errores};P.auditoria=r;
  (r.ia||[]).forEach(o=>{if(o.tipo!=='auto_deterministico'||o.estado==='corregida')return;const L=det.filter(c=>!o.campo||c.campo===o.campo);if(!L.length){const G2=PerfilaAg.corregirSegunObs(P,G,o);G2.forEach(c=>markEdit(P,c.campo));if(G2.length){r.correcciones=G2.concat(r.correcciones);L.push(...G2)}else o.tipo=o.campo?'auto_ia':'accion_usuario'}if(L.length){o.det=L;agCierra(P,o,'sin IA, al auditar')}});
  r.huellas=PerfilaAg.huellas(P);r.despues=PerfilaAg.auditar(P,G);r.msgTodas='';touch()}
 catch(e){AGMSG='No se pudo completar la auditoría'}
 AGRUN=false;AGMSG='';const s=$('sec');if(s)pintaSec(s);else upd()}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.id==='auditar'){agRun();return}
 if(t.dataset.agia!=null){agIA(+t.dataset.agia);return}
 if(t.dataset.agiaall){agIATodas();return}
 if(t.dataset.agdet!=null){const P=projs[cur],A=P.auditoria,o=A&&A.ia[+t.dataset.agdet];useP(P);let L=agDet(P);if(o&&!L.length){L=PerfilaAg.corregirSegunObs(P,G,o);L.forEach(c=>markEdit(P,c.campo))}if(o){if(L.length){o.antes=null;o.det=L;agCierra(P,o,'sin IA')}else{o.tipo=o.campo?'auto_ia':'accion_usuario';o.err='no había una cifra que cambiar sin IA: reescríbela con IA o corrígela en su campo'}}if(A&&L.length)A.correcciones=L.concat(A.correcciones||[]);touch();const s=$('sec');if(s)pintaSec(s);else agRedibuja();return}
 if(t.dataset.agiaundo!=null){const P=projs[cur],A=P.auditoria,o=A&&A.ia[+t.dataset.agiaundo];if(!o)return;
  if(o.antes!=null&&o.campo){set(P,o.campo,Array.isArray(get(P,o.campo))?o.antes.split('\n'):o.antes)}
  else if(o.det)o.det.forEach(c=>{set(P,c.campo,Array.isArray(get(P,c.campo))?c.antes.split('\n'):c.antes);const x=(A.correcciones||[]).find(y=>y.campo===c.campo&&y.antes===c.antes);if(x)x.error='deshecho'});
  PerfilaAg.reabrirObs(P,o);o.estado='';o.antes=undefined;o.det=undefined;A.huellas=A.huellas||{};if(o.campo)A.huellas[o.campo]=PerfilaAg.huellaCampo(P,o.campo);touch();const s=$('sec');if(s)pintaSec(s);else agRedibuja();return}
 if(t.id==='altcalc'){const P=projs[cur];const par=PerfilaAg.altJustCalc(P);if(par){P.v.altJust=par;P.edit=P.edit||{};P.edit['v.altJust']=Date.now();if(P.redactado)delete P.redactado['v.altJust'];touch();pintaSec($('sec'));const f=document.querySelector('[data-k="v.altJust"]');if(f)f.scrollIntoView({block:'center'})}return}
 if(t.id==='auditar2'){const c=$('agcard');if(c)c.scrollIntoView({behavior:'smooth',block:'start'});agRun();return}
 if(t.dataset.agundo!=null){const P=projs[cur],c=P.auditoria&&P.auditoria.correcciones[+t.dataset.agundo];if(!c)return;const ks=c.campo.split('.');let o=P;ks.slice(0,-1).forEach(k=>o=o[k]);o[ks.at(-1)]=Array.isArray(o[ks.at(-1)])?c.antes.split('\n'):c.antes;c.error='deshecho';touch();const s=$('sec');if(s)pintaSec(s)}});
// Resumen de la última página: todas las observaciones, con su paso. (obsCard(P,i), más abajo, es la del paso abierto.)
function obsTodas(O){return card('Observaciones antes de postular',O.length?`<ul class="obs">${O.map(o=>{const s=SECS.findIndex((S,i)=>S.caps.includes(o.cap)||(i===0&&o.cap===0));return `<li class="${o.nivel}">${ic(o.nivel==='error'?'alert':'bulb')}<span>${o.nivel==='error'?'Falta':'Revisar'}: ${esc(o.t)}</span>${s>=0?`<a class="btn ghost sm" href="#p/${cur}/${s}">Ir</a>`:''}</li>`}).join('')}</ul>`:'<p>Sin observaciones.</p>')}


// ---------- Evidencia de terreno (catastro, encuesta, conteos) ----------
function evStep(P,i){if(PerfilaV.esVia(P))return i===1;if(PerfilaG2.esGen(P))return i===4;return i===2}
// El catastro es de la oferta del MISMO servicio en el área de influencia (no de todo el equipamiento): define la brecha oferta-demanda.
const CATX={deporte:'Recintos deportivos del área de influencia: multicanchas, canchas, gimnasios y plazas activas, con su estado y distancia al proyecto. Los colegios solo cuentan si su cancha es de uso comunitario (indícalo en Observación).',
 espacio:'Plazas, áreas verdes y parques del área de influencia, con su superficie, estado y distancia al proyecto.',
 comunitario:'Sedes sociales y recintos comunitarios del área de influencia, con su capacidad, estado y distancia al proyecto.',
 alumbrado:'Tramos o calles del sector y el estado de su alumbrado actual (tipo de luminaria, luminarias apagadas o dañadas).',
 vial:'Calles y vías del sector con su carpeta, estado y alternativas de circulación.',peatonal:'Tramos de veredas y aceras del sector con su materialidad, estado y obstáculos para la accesibilidad.',
 seguridad:'Medios de seguridad que ya existen en el sector (alarmas, cámaras, iluminación, presencia policial), con su estado y cobertura.',
 agua:'Sistemas de agua potable o saneamiento que abastecen hoy al sector, con su estado y cobertura.',
 salud:'Establecimientos de salud del área de influencia, con su tipo, estado y distancia al proyecto.',educacion:'Establecimientos educacionales del área de influencia, con su matrícula, estado y distancia al proyecto.',
 cultura:'Centros culturales, bibliotecas y espacios para actividades artísticas del área de influencia, con su estado y distancia.',
 anf:'Activos que la institución usa hoy para prestar el servicio (vehículos, equipos o mobiliario), con su año, estado y vida útil restante.'};
// Oferta cercana desde OpenStreetMap (vía /api/osm de la web): Perfila la lista y el formulador marca cuáles entran al catastro.
const OSM_T={deporte:'recintos deportivos',espacio:'plazas y áreas verdes',comunitario:'sedes y centros comunitarios',cultura:'espacios culturales'};
const OSM_N={pitch:'Cancha',sports_centre:'Centro deportivo o gimnasio',fitness_station:'Máquinas de ejercicio',track:'Pista atlética',stadium:'Estadio',park:'Parque o plaza',playground:'Juegos infantiles',garden:'Jardín',dog_park:'Parque para perros',community_centre:'Centro comunitario o sede',social_centre:'Centro social',arts_centre:'Centro cultural',library:'Biblioteca',theatre:'Teatro'};
const OSM_S={basketball:'básquetbol',soccer:'fútbol',multi:'multideporte',tennis:'tenis',volleyball:'vóleibol',skateboard:'skate',futsal:'futsal',handball:'balonmano',baseball:'béisbol',athletics:'atletismo',fitness:'acondicionamiento físico',padel:'pádel',swimming:'natación',boxing:'boxeo',equestrian:'ecuestre',rugby:'rugby',hockey:'hockey'};
const OSM_SUP={concrete:'hormigón',asphalt:'asfalto',artificial_turf:'pasto sintético',grass:'pasto',dirt:'tierra',ground:'tierra',gravel:'maicillo o ripio',sand:'arena',paving_stones:'adoquín',tartan:'tartán',wood:'madera',clay:'arcilla'};
let OSMR=null;
const osmTipo=x=>{const t=OSM_N[x.tipo]||x.tipo,sp=String(x.deporte||'').split(';').map(z=>OSM_S[z]||z).filter(Boolean);return x.tipo==='pitch'&&sp.length?(sp.includes('multideporte')||sp.length>1?'Multicancha':'Cancha de '+sp[0]):t};
// Base propia de recintos por comuna (osm/r<región>.json con los datos por CUT, armada desde OpenStreetMap vía Overture Maps): búsqueda instantánea.
const OSMB={};let OSMI=null;
async function osmBase(cen,rq,tema){if(!OSMI)OSMI=fetch('osm/indice.json').then(r=>{if(!r.ok)throw new Error('sin base');return r.json()}).catch(e=>{OSMI=null;throw e});const I=await OSMI;
 const dy=rq/110540,dx=rq/(Math.cos(cen[1]*Math.PI/180)*111320),cs=Object.keys(I.b).filter(c=>{const b=I.b[c];return b[0]<=cen[0]+dx&&b[2]>=cen[0]-dx&&b[1]<=cen[1]+dy&&b[3]>=cen[1]-dy});
 // Web: un archivo chico por comuna (osm/c/<CUT>.json). Versión de Claude (máx. 512 archivos): uno por región.
 const web=!!window.PERFILA_WEB,rs=web?cs:[...new Set(cs.map(c=>c.slice(0,-3)))],F=await Promise.all(rs.map(g=>OSMB[g]||(OSMB[g]=fetch(web?'osm/c/'+g+'.json':'osm/r'+g+'.json').then(r=>r.ok?r.json():{d:{}}).then(j=>Array.isArray(j.d)?{d:{[g]:j.d}}:j).catch(()=>{delete OSMB[g];return{d:{}}}))));
 const D={};F.forEach(f=>Object.assign(D,f.d||{}));
 return {v:I.v,lista:cs.flatMap(c=>D[c]||[]).filter(x=>x[2]===tema).map(x=>({lat:x[0],lon:x[1],nombre:x[3],tipo:x[4],deporte:x[5],superficie:x[6],acceso:x[7],iluminado:x[8],calle:x[9],id:x[10]||(x[0]+','+x[1]),fuente:x[11]}))}}
const osmObs=x=>[x.fuente==='ov'?'Overture Maps':'OpenStreetMap',x.superficie?'superficie de '+(OSM_SUP[x.superficie]||x.superficie):'',x.iluminado==='yes'?'iluminada':x.iluminado==='no'?'sin iluminación':'',/private|no|customers/.test(x.acceso)?'acceso restringido':''].filter(Boolean).join('; ');
const osmPip=(x,y,rings)=>{let ins=false;for(const r of rings)for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))ins=!ins}return ins};
const osmNom=x=>x.nombre||(osmTipo(x)+(x.calle?' en '+x.calle:x.uv?' en la UV '+x.uv:' sin nombre'));
const osmVis=x=>!OSMR.fuv||(OSMR.fuv==='area'?OSMR.sel.has(String(x.uv)):String(x.uv)===OSMR.fuv);
// Mapa de resultados: unidades vecinales, radio de búsqueda, terreno del proyecto y recintos numerados (clic para marcar).
// Teselas de OpenStreetMap como fondo (calles y nombres para ubicarse). Proyección local en metros; dentro de cada tesela el error es despreciable.
function osmTiles(c0,c1,E,X,Y){const kx=Math.cos(c1*Math.PI/180),mpp=2*E/560,z=Math.max(12,Math.min(18,Math.round(Math.log2(156543*kx/mpp))));const n=2**z;
 const tx=lon=>(lon+180)/360*n,ty=lat=>(1-Math.log(Math.tan(lat*Math.PI/180)+1/Math.cos(lat*Math.PI/180))/Math.PI)/2*n,lon=x=>x/n*360-180,lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI;
 const dl=E/(111320*kx),da=E/110540,x0=Math.floor(tx(c0-dl)),x1=Math.floor(tx(c0+dl)),y0=Math.floor(ty(c1+da)),y1=Math.floor(ty(c1-da));let o='';
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const ax=X(lon(x)),ay=Y(lat(y)),bx=X(lon(x+1)),by=Y(lat(y+1));o+=`<image href="https://tile.openstreetmap.org/${z}/${x}/${y}.png" x="${ax.toFixed(1)}" y="${ay.toFixed(1)}" width="${(bx-ax+0.6).toFixed(1)}" height="${(by-ay+0.6).toFixed(1)}" preserveAspectRatio="none"/>`}
 return o}
function osmMapa(){const R=OSMR,[c0,c1]=R.cen,kx=Math.cos(c1*Math.PI/180)*111320,ky=110540,X=lon=>(lon-c0)*kx,Y=lat=>-(lat-c1)*ky,E=R.r*1.12,s=E/260;
 const uvs=(R.uvs||[]).filter(u=>u.p.some(rg=>rg.some(([lo,la])=>Math.abs(X(lo))<E*1.3&&Math.abs(Y(la))<E*1.3)));
 const pth=u=>u.p.map(rg=>'M'+rg.map(([lo,la])=>X(lo).toFixed(0)+' '+Y(la).toFixed(0)).join('L')+'Z').join('');
 return `<svg viewBox="${-E} ${-E} ${2*E} ${2*E}" style="width:100%;height:100%;background:var(--bg-elevated);border-radius:10px;display:block" role="img" aria-label="Mapa de los recintos encontrados">
 <g class="tiles">${osmTiles(c0,c1,E,X,Y)}</g>
 ${uvs.map(u=>{const on=R.sel.has(String(u.c));return `<path d="${pth(u)}" fill="${on?'var(--map-on)':'none'}" stroke="${on?'var(--accent)':'var(--map-lin)'}" stroke-width="${(on?2.5:1)*s}" stroke-dasharray="${on?'':(4*s)+' '+(3*s)}"/>`}).join('')}
 ${uvs.map(u=>Math.abs(X(u.x[0]))<E&&Math.abs(Y(u.x[1]))<E?`<text x="${X(u.x[0]).toFixed(0)}" y="${Y(u.x[1]).toFixed(0)}" font-size="${11*s}" fill="${R.sel.has(String(u.c))?'var(--accent)':'var(--text-secondary)'}" stroke="var(--bg-surface)" stroke-width="${3*s}" paint-order="stroke" text-anchor="middle" font-weight="${R.sel.has(String(u.c))?700:400}">UV ${esc(u.c)}</text>`:'').join('')}
 <circle cx="0" cy="0" r="${R.r}" fill="none" stroke="var(--text-muted)" stroke-width="${1.2*s}" stroke-dasharray="${6*s} ${5*s}"/>
 <g transform="translate(${X(R.pt[0]).toFixed(0)} ${Y(R.pt[1]).toFixed(0)})"><circle r="${10*s}" fill="var(--danger)" stroke="var(--bg-surface)" stroke-width="${3*s}"/></g>
 ${R.lista.map((x,i)=>{const v=osmVis(x);return `<g data-osmp="${i}" style="cursor:pointer" transform="translate(${X(x.lon).toFixed(0)} ${Y(x.lat).toFixed(0)})" opacity="${v?1:0.25}"><title>${esc((i+1)+'. '+osmNom(x))}</title><circle r="${12*s}" fill="${x.sel?'var(--success)':'var(--accent)'}" stroke="var(--bg-surface)" stroke-width="${2.5*s}"/><text y="${4.5*s}" font-size="${12.5*s}" fill="var(--on-accent)" text-anchor="middle" font-weight="700">${i+1}</text></g>`}).join('')}
 <text x="${E-6*s}" y="${E-6*s}" font-size="${9*s}" fill="var(--text-secondary)" text-anchor="end" stroke="var(--bg-surface)" stroke-width="${3*s}" paint-order="stroke">© colaboradores de OpenStreetMap</text>
 </svg>`}
function osmFuente(){const R=OSMR;return `<p class="st" style="margin:0 0 8px;font-size:12px">${R.vivo?'Datos consultados en vivo a OpenStreetMap.':`Base de recintos de Perfila (OpenStreetMap y Overture Maps, corte ${esc(R.base||'')}).`}${!R.vivo&&window.PERFILA_WEB?' <button type="button" class="btn sec sm" data-osmlive="1" style="margin-left:6px">Actualizar en vivo con OpenStreetMap (tarda hasta un minuto)</button>':''}${R.aviso?' '+esc(R.aviso):''}</p>`}
function osmPick(P){if(!OSMR||OSMR.pid!==cur)return '';if(OSMR.msg)return `<p class="st" style="margin-top:6px">${esc(OSMR.msg)}</p>`;
 const L=OSMR.lista;if(!L.length)return `<p class="st" style="margin-top:6px">OpenStreetMap no registra ${OSM_T[OSMR.tema]} a menos de ${fmt(OSMR.r)} m ${OSMR.ub?'del terreno':'del área de influencia'}. Prueba con un radio mayor o agrégalos a mano con "Agregar fila".</p>${osmFuente()}`;
 const cuenta={};L.forEach(x=>{if(x.uv)cuenta[x.uv]=(cuenta[x.uv]||0)+1});const nSel=L.filter(x=>x.sel).length;
 const opsUV=[['','Todas las unidades vecinales ('+L.length+')']].concat(OSMR.sel.size?[['area','Solo el área de influencia ('+L.filter(x=>OSMR.sel.has(String(x.uv))).length+')']]:[]).concat(Object.keys(cuenta).sort((a,b)=>a.localeCompare(b,'es',{numeric:true})).map(u=>[u,'UV '+u+(OSMR.sel.has(u)?' (área de influencia)':'')+' · '+cuenta[u]]));
 return `<div class="card" style="margin-top:8px;padding:12px;box-shadow:none"><p class="st" style="margin:0 0 8px">${L.length} resultado${L.length===1?'':'s'} a menos de ${fmt(OSMR.r)} m ${OSMR.ub?'del terreno del proyecto (punto rojo)':'del centro del área de influencia (punto rojo)'}. Marca en el mapa o en la lista los que son oferta del mismo servicio. Los datos de OpenStreetMap los aportan voluntarios: el estado se completa después de la visita.</p>${osmFuente()}
 <div class="row" style="gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><label class="st" for="osm-fuv" style="margin:0">Mostrar</label><select id="osm-fuv" style="max-width:340px">${opsUV.map(([a,b])=>`<option value="${esc(a)}"${OSMR.fuv===a?' selected':''}>${esc(b)}</option>`).join('')}</select><button type="button" class="btn sec sm" data-osmall="1">Marcar los visibles</button><button type="button" class="btn sec sm" data-osmnone="1">Desmarcar todos</button></div>
 <div style="display:flex;gap:12px;flex-wrap:wrap"><div id="osm-map" style="flex:1 1 380px;height:420px;min-width:280px">${osmMapa()}</div>
 <div style="flex:1 1 300px;max-height:420px;overflow:auto">${L.map((x,i)=>osmVis(x)?`<label style="display:flex;gap:8px;align-items:flex-start;padding:5px 0;border-top:1px solid var(--border-subtle);font-weight:400"><input type="checkbox" style="width:auto;margin-top:3px" data-osmi="${i}"${x.sel?' checked':''}><span><b>${i+1}. ${esc(osmNom(x))}</b><br><span class="h">${esc([osmTipo(x),fmt(x.d)+' m',x.calle&&x.nombre?'calle '+x.calle:'',x.uv?'UV '+x.uv:'fuera de las UV',osmObs(x).replace(/^OpenStreetMap;?\s*/,'')].filter(Boolean).join(' · '))}</span></span></label>`:'').join('')}</div></div>
 <div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn sm" data-osmadd="1"${nSel?'':' disabled'}>Agregar ${nSel||''} marcado${nSel===1?'':'s'} al catastro</button><button type="button" class="btn sec sm" data-osmx="1">Cerrar</button></div></div>`}
const catTxt=P=>CATX[temaDeP(P)]||'Recintos que hoy entregan el mismo servicio en el área de influencia, con su estado y distancia al proyecto.';
function evCard(P,i){if(!evStep(P,i))return '';P.ev=P.ev||{};['cat','enc','conteo'].forEach(k=>{if(!Array.isArray(P.ev[k]))P.ev[k]=[]});const ev=P.ev;
 const n=['enc','conteo'].reduce((a,k)=>a+ev[k].filter(r=>r.some(x=>String(x||'').trim())).length,0);
 return `<section class="card" aria-label="Encuesta y conteos en terreno"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:12px"><div><h2>Encuesta y conteos en terreno</h2><p class="sub">Es lo que más diferencia un preinversional aprobado: el analista quiere ver que el problema se midió en el lugar. Todo lo que ingreses aquí va al Word con su tabla y el Redactor lo usa para fundamentar causas, efectos y demanda.</p></div><span class="tag">${n?n+' registros':'Sin registros'}</span></div>
 <h3 style="margin-top:18px">1. Encuesta o consulta vecinal</h3><p class="st">Resultados principales, como porcentaje de respuestas.</p>
 <div class="grid">${F('ev.encN','Personas u hogares encuestados',{n:''})}${F('ev.encU','Unidad',{ph:'personas, hogares, vecinos…'})}${F('ev.encFecha','Fecha',{ph:'Ej.: octubre de 2026'})}</div>
 ${TB('ev.enc',[{t:'Pregunta o afirmación',w:320},{t:'% de respuestas',n:1}])}
 <h3 style="margin-top:18px">2. Conteos en terreno</h3><p class="st">Uso o flujo medido: personas en la plaza, vehículos en la vía, atenciones en un día.</p>
 ${TB('ev.conteo',[{t:'Punto de conteo',w:200},{t:'Fecha y horario',w:160},{t:'Valor',n:1},{t:'Unidad',w:120}])}
 </section>`}
document.addEventListener('click',async e=>{const t=e.target.closest('[data-osm],[data-osmlive],[data-osmadd],[data-osmx],[data-osmp],[data-osmall],[data-osmnone]');if(!t||!cur)return;const P=projs[cur],K=P.claves||{},tema=temaDeP(P);
 const pinta=()=>{const d=$('osmpick');if(d){const y=scY();d.innerHTML=osmPick(P);scTo(y)}};
 if(t.dataset.osmx){OSMR=null;pinta();return}
 if(t.dataset.osmp!==undefined&&OSMR){const x=OSMR.lista[+t.dataset.osmp];if(x){x.sel=!x.sel;pinta()}return}
 if(t.dataset.osmall&&OSMR){OSMR.lista.forEach(x=>{if(osmVis(x))x.sel=true});pinta();return}
 if(t.dataset.osmnone&&OSMR){OSMR.lista.forEach(x=>x.sel=false);pinta();return}
 if(t.dataset.osmadd){if(!OSMR)return;P.ev=P.ev||{};P.ev.cat=P.ev.cat||[];OSMR.lista.filter(x=>x.sel).forEach(x=>filaOsm(P,x));OSMR=null;markEdit(P,'ev.cat');touch();const s=$('sec');if(s)pintaSec(s);return}
 const vivo=!!t.dataset.osmlive;if(vivo&&!window.PERFILA_WEB){OSMR=Object.assign(OSMR||{pid:cur},{aviso:'La consulta en vivo a OpenStreetMap está disponible en la versión web de Perfila (perfila-web.vercel.app).'});pinta();return}
 try{const ctx=PreinvGen.contexto(P,DCDATA);let D=null;try{D=await PerfilaTerr.uv(ctx.cut)}catch(_){}const S=new Set((K.uv||[]).map(String)),us=((D&&D.u)||[]).filter(u=>S.has(String(u.c)));
  const ub=Array.isArray(K.ubic)&&isFinite(K.ubic[0])&&isFinite(K.ubic[1])?[+K.ubic[1],+K.ubic[0]]:null;
  if(!us.length&&!ub){OSMR={pid:cur,msg:'Primero marca en el mapa las unidades vecinales del área de influencia o el terreno del proyecto: la búsqueda se hace alrededor de ellos.'};pinta();return}
  const cen=ub||[us.reduce((a,u)=>a+u.x[0],0)/us.length,us.reduce((a,u)=>a+u.x[1],0)/us.length];const km=(a,b)=>{const R=6371,r=Math.PI/180,dl=(b[1]-a[1])*r,dn=(b[0]-a[0])*r,h=Math.sin(dl/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))};
  // Se busca al menos a 2 km: achicar el radio filtra al instante sin volver a consultar; agrandarlo más allá vuelve a buscar solo.
  const r=+K.osmR||1000,rq=vivo?Math.max(r,2000):3000;let resp,j={};
  if(!vivo){try{j=await osmBase(cen,rq,tema);resp={ok:true}}catch(_){resp={ok:false}}}
  if(vivo||!resp.ok){if(!window.PERFILA_WEB){OSMR={pid:cur,msg:'No se pudo cargar la base de recintos. Agrega los recintos a mano.'};pinta();return}
  t.disabled=true;const t0=t.innerHTML;t.textContent='Consultando OpenStreetMap en vivo (puede tardar hasta un minuto)…';
  const url=`/api/osm?lat=${cen[1].toFixed(3)}&lon=${cen[0].toFixed(3)}&r=${rq}&tema=${tema}&v=2`;
  for(let k=0;k<2;k++){if(k)t.textContent='OpenStreetMap está lento, reintentando…';try{resp=await fetch(url);j=await resp.json().catch(()=>({}));if(resp.ok)break}catch(e){resp={ok:false}}}
  t.disabled=false;t.innerHTML=t0;if(!resp.ok){OSMR={pid:cur,msg:j.error||'OpenStreetMap no respondió. Intenta de nuevo en unos minutos.'};pinta();return}}
  const U=(D&&D.u)||[],uvDe=(lo,la)=>{const u=U.find(u=>osmPip(lo,la,u.p));return u?String(u.c):''};
  const PTS=PerfilaPuntos.multi(P)&&ub?PerfilaPuntos.lista(P).filter(p=>p.ubic).map(p=>[p.ubic[1],p.ubic[0]]):[cen];const prev=OSMR&&OSMR.pid===cur&&OSMR.all?new Set(OSMR.all.filter(x=>x.sel).map(x=>x.id)):new Set();const all=PerfilaCoh.sinRepetir((j.lista||[]).map(x=>Object.assign(x,{d:Math.round(Math.min(...PTS.map(c=>km(c,[x.lon,x.lat])))*1000),uv:uvDe(x.lon,x.lat),sel:prev.has(x.id)})).filter(x=>x.d<=rq)).sort((a,b)=>a.d-b.d).slice(0,150);
  OSMR={pid:cur,tema,r,rq,vivo,base:j.v||'',ub:!!ub,cen:[+cen[0].toFixed(3),+cen[1].toFixed(3)],pt:cen,uvs:U,sel:S,fuv:'',all,lista:all.filter(x=>x.d<=r).slice(0,80)};pinta();
  const d=$('osmpick');if(d)d.scrollIntoView({block:'nearest'})}
 catch(err){t.disabled=false;OSMR={pid:cur,msg:'No se pudo consultar OpenStreetMap: '+(err.message||err)};pinta()}});
document.addEventListener('change',e=>{const el=e.target;if(!cur)return;
 if(el.id==='osm-r'){const K=projs[cur].claves,r=+el.value;K.osmR=r;touch();
  if(OSMR&&OSMR.pid===cur&&OSMR.all){if(r<=OSMR.rq){OSMR.r=r;OSMR.lista=OSMR.all.filter(x=>x.d<=r).slice(0,80);const d=$('osmpick');if(d){const y=scY();d.innerHTML=osmPick(projs[cur]);scTo(y)}}else{const b=document.querySelector('[data-osm]');if(b)b.click()}}return}
 if(el.id==='osm-fuv'&&OSMR){OSMR.fuv=el.value;const d=$('osmpick');if(d){const y=scY();d.innerHTML=osmPick(projs[cur]);scTo(y)}return}
 if(el.dataset&&el.dataset.osmi!==undefined&&OSMR&&OSMR.lista){OSMR.lista[+el.dataset.osmi].sel=el.checked;const d=$('osmpick');if(d){const y=scY();d.innerHTML=osmPick(projs[cur]);scTo(y)}}});
document.addEventListener('click',async e=>{const t=e.target.closest('[data-evauto]');if(!t||!cur)return;const P=projs[cur],K=P.claves||{};
 try{const ctx=PreinvGen.contexto(P,DCDATA);const D=await PerfilaTerr.uv(ctx.cut);const q=PerfilaTerr.equipUV(ctx.c0,D,K.uv||[]);if(!q){t.textContent='Primero marca las unidades vecinales del área de influencia en el mapa del paso 1';return}
  P.ev=P.ev||{};P.ev.cat=P.ev.cat||[];const ya=new Set(P.ev.cat.map(r=>r[0]));
  const tm=temaDeP(P),sal=/salud/.test(tm),edu=/salud|educ|deporte|espacio|cultura|comunitario|general/.test(tm);(sal?q.salud.filter(x=>x.uv||x.d<=2).slice(0,6):[]).concat(edu?q.edu.filter(x=>x.uv||x.d<=1.5).slice(0,6):[]).forEach(x=>{if(!ya.has(x.n))P.ev.cat.push([x.n,x.g==='Salud'?x.tipo:'Establecimiento educacional',x.uv?'':'',Math.round(x.d*1000),(x.uv?'Dentro de la UV '+x.uv:'Fuera del área')+(x.g==='Salud'?' (registro DEIS)':' (registro MINEDUC)')])});
  markEdit(P,'ev.cat');touch();const s=$('sec');if(s)pintaSec(s)}catch(err){console.warn(err)}});

// ---------- vista del proyecto ----------
function sec(i){const P=projs[cur];useP(P);let body='';const C=G.calc(P);
 if(!P.claves||!P.claves.tipo){if(i!==0)return kqCard(P,0);return kqCard(P,0)+(P.claves&&P.claves.fondo?'':'')}
 if(PerfilaV.esVia(P))body=secVia(i,P,C);else body=secBody(i);
 const rd=i>0&&i<SECS.length-1?`<div class="row" style="justify-content:flex-end;margin:-6px 0 10px"><button class="lnk" type="button" id="reredactar">${ic('refresh')} Volver a redactar este paso con mis respuestas</button></div>`:'';
 if(i===SECS.length-1)return PerfilaShell.final(P,C)+body;
 return obsCard(P,i)+PerfilaShell.antes(P,i,C)+kqCard(P,i)+rd+body+(window.PerfilaRespUI?PerfilaRespUI.tarjetas(P,i):'')+evCard(P,i)}
function asist(P){return sec(tab)}
function renderProj(){
 const P=projs[cur];useP(P);if(P.claves&&P.claves.tipo){const ch=syncAuto(P);if(ch.length)queueSave(cur,P)}useP(P);
 PerfilaShell.pinta(P)}
function progreso(P){useP(P);const C=G.calc(P),O=G.observaciones(P,C);const n=SECS.length;
 const items=SECS.slice(0,-1).map((S,i)=>{const os=O.filter(o=>i===0?o.cap===0||S.caps.includes(o.cap):S.caps.includes(o.cap)),e=kqErr(P,i).length||os.some(o=>o.nivel==='error');return [S.t,e?'error':os.length?'aviso':'ok',i,S.d]});
 if(!P.claves||!P.claves.tipo)items.forEach(x=>x[1]='error');
 const w={ok:1,aviso:0.8,error:0},pc=Math.round(items.reduce((a,x)=>a+w[x[1]],0)/items.length*100);
 return {items,pc,errs:items.filter(x=>x[1]==='error').length,C}}
function renderProg(){const P=projs[cur];if(P)PerfilaShell.vivo(P)}
function refreshLive(){const P=projs[cur];if(!P)return;useP(P);
 if(PerfilaV.esVia(P))liveVia(P);else if(PerfilaG2.esGen(P))liveGen(P);else{const C=G.calc(P);
  const d=$('live-dem');if(d)d.innerHTML=`<div><span class="sub">Atenciones año 1</span><b>${fmt(C.at1)}</b></div><div><span class="sub">Atenciones año 10</span><b>${fmt(C.at10)}</b></div><div><span class="sub">Déficit actual</span><b>${fmt(C.at1-num(P.demanda.produccion))}</b></div>`;
  const c=$('live-cea');if(c)c.innerHTML=P.alts.map((a,i)=>`<div><span class="sub">CEA ${esc(a.nombre)}${i===C.best?' (menor)':''}</span><b>$${fmt(C.alts[i].cea)}</b></div>`).join('')+`<div><span class="sub">Inversión total</span><b>$${fmt(C.invTotal)}</b></div>`;
  const f=$('live-fin');if(f)f.textContent=`Costo anual proyectado $${fmt(C.finTot[0])}; aporte MINSAL $${fmt(C.finTot[1])}; el municipio debe comprometer $${fmt(C.finTot[0]-C.finTot[1])} al año.`}
 if(window.PerfilaRespUI)PerfilaRespUI.vivo(P);
 renderProg()}
function erroresPaso(P,t){useP(P);const O=G.observaciones(P,G.calc(P));const S=SECS[t]||{caps:[]};
 return kqErr(P,t).map(x=>({t:x})).concat(O.filter(o=>o.nivel==='error'&&!o.sigue&&(t===0?o.cap===0||S.caps.includes(o.cap):S.caps.includes(o.cap))))}
function pasoDe(P){useP(P);const n=SECS.length;if(P.paso==null)P.paso=(P.claves&&P.claves.generado)||!P.claves?n-1:0;if(P.paso>n-1)P.paso=n-1;return P.paso}

// ---------- barra lateral ----------
function renderLista(){const ids=ordenados().slice(0,6);
 $('lista').innerHTML=ids.length?ids.map(id=>{const P=projs[id],pc=pcDe(id);return `<button type="button" class="pl${id===cur?' on':''}" data-open="${id}" title="${esc(nombreDe(P))}"><span class="vd" style="background:${VCOL[viaV(P)]||'var(--border-strong)'}"></span><span class="tx"><span class="clamp">${esc(nombreDe(P))}</span><small>${esc(P.meta.comuna||'Sin comuna')} · ${pc}%</small><span class="mini"><i style="width:${pc}%"></i></span></span></button>`}).join(''):'<p class="st" style="padding:4px 10px">Aún no tienes postulaciones.</p>';
 const h=location.hash;const ni=$('nav-inicio');if(ni)ni.classList.toggle('on',!cur&&h!=='#perfil'&&h!=='#admin'&&!h.startsWith('#catalogo'));const nc=$('nav-cat');if(nc)nc.classList.toggle('on',h.startsWith('#catalogo'));const np=$('nav-perfil');if(np)np.classList.toggle('on',h==='#perfil');const na=$('nav-adm');if(na)na.classList.toggle('on',h==='#admin');
 const vt=$('vertodas');if(vt)vt.hidden=Object.keys(projs).length<=6;if(!cur)PerfilaShell.fuera()}
function renderMe(){const el=$('me');if(!el)return;const nom=(PERFIL&&PERFIL.nombre)||(ME&&ME.name)||'Mi cuenta';
 el.innerHTML=`${ME&&ME.avatarUrl?`<img alt="" src="${esc(ME.avatarUrl)}">`:`<span class="av">${esc(nom.charAt(0).toUpperCase())}</span>`}<div><b></b><small></small></div><a class="ib" href="#perfil" title="Mi perfil" aria-label="Mi perfil">${ic('user')}</a><button class="ib" type="button" id="salir" title="Salir" aria-label="Salir">${ic('out')}</button>`;
 el.querySelector('b').textContent=nom;el.querySelector('small').textContent=(PERFIL&&PERFIL.institucion)||''}

// ---------- inicio (dashboard) ----------
let calMes=null;
function calHTML(R){const hoy=new Date(),base=calMes||new Date(hoy.getFullYear(),hoy.getMonth(),1),y=base.getFullYear(),m=base.getMonth();
 const first=(new Date(y,m,1).getDay()+6)%7,dim=new Date(y,m+1,0).getDate(),iso=d=>y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
 const ev={};R.filter(r=>!r.hecho&&r.fecha).forEach(r=>{(ev[r.fecha]=ev[r.fecha]||[]).push(r)});
 let cells=['L','M','M','J','V','S','D'].map(d=>`<span class="dw">${d}</span>`).join('');for(let i=0;i<first;i++)cells+='<span></span>';
 for(let d=1;d<=dim;d++){const k=iso(d),e=ev[k],h=k===hoyISO(),vc=e&&k<hoyISO();cells+=`<button type="button" class="${h?'hoy':''}${e?' ev':''}${vc?' vc':''}" data-cald="${k}" title="${e?esc(e.map(r=>r.texto).join(' · ')):''}" aria-label="${d}${e?', '+e.length+' recordatorio(s)':''}">${d}</button>`}
 const mes=(s=>s.charAt(0).toUpperCase()+s.slice(1))(base.toLocaleDateString('es-CL',{month:'long',year:'numeric'}));
 return `<div class="ch"><div><h2>Calendario</h2><p class="sub" style="margin:0">Plazos y recordatorios</p></div><div class="row"><button class="ib2" type="button" data-calm="-1" aria-label="Mes anterior">${ic('left')}</button><button class="ib2" type="button" data-calm="1" aria-label="Mes siguiente">${ic('right')}</button></div></div><p style="margin:0 0 8px;font-weight:600">${esc(mes)}</p><div class="cal">${cells}</div>`}
function renderHome(){
 const ids=ordenados(),f=norm(filtro);
 const vis=ids.filter(id=>{const P=projs[id];return !f||norm(nombreDe(P)+' '+(P.meta.comuna||'')+' '+(P.meta.institucion||'')+' '+tipoNom(P)).includes(f)});
 const pcs=Object.fromEntries(ids.map(id=>[id,pcDe(id)]));
 const R=todosRecs(),pend=R.filter(r=>!r.hecho),venc=pend.filter(r=>r.fecha&&r.fecha<hoyISO()).length,prox=pend.filter(r=>r.fecha&&r.fecha>=hoyISO())[0];
 const listos=ids.filter(id=>pcs[id]>=90).length,vacios=ids.filter(id=>vacio(projs[id]));
 const nom=(PERFIL&&PERFIL.nombre)||(ME&&ME.name)||'';const hora=new Date().getHours();
 const saludo=(hora<12?'Buenos días':hora<20?'Buenas tardes':'Buenas noches')+(nom?', '+nom.split(' ')[0]:'');
 const fecha=new Date().toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'});
 const top=`<div class="topbar"><div><h1>${esc(saludo)}</h1><p class="sub">Formula postulaciones al Gobierno Regional por SNI, proyecto menor a 5.000 UTM, FRIL, Circular 33 y FNDR 8%.</p></div><div class="tb-r"><label class="srch">${ic('search')}<span class="sr">Buscar</span><input type="search" id="filtro" placeholder="Buscar postulación o comuna" value="${esc(filtro)}"></label><span class="chipd">${ic('cal')}${esc(fecha)}</span><button class="btn" type="button" data-new="blanco">${ic('plus')} Nueva postulación</button></div></div>`;
 const viasCards=`<div class="vias">${FONDOS.map(x=>`<button type="button" class="via" data-newvia="${esc(x.f)}"><span class="vh"><i style="background:${VCOL[x.via]}"></i>${esc(x.t)}</span><span>${esc(x.d)}</span></button>`).join('')}</div>`;
 if(!ids.length){$('main').innerHTML=top+`<section class="card" style="padding:28px"><h2 style="font-size:20px">Parte tu primera postulación</h2><p class="sub" style="margin:4px 0 18px">Elige la vía de financiamiento. En cada paso respondes las preguntas clave y Perfila redacta el documento en el formato que pide el Gobierno Regional.</p>${viasCards}${guiaVias()}<div class="row" style="margin-top:18px"><button class="btn sec" type="button" data-new="ejemplo">${ic('file')} Ver el ejemplo SAR Alejandro del Río</button><a class="btn ghost" href="#catalogo">${ic('book')} Explorar el catálogo</a></div></section>`;return}
 const avg=Math.round(ids.reduce((a,id)=>a+pcs[id],0)/ids.length);
 const byVia={sni:0,s31:0,fril:0,c33:0,f8:0};ids.forEach(id=>{const v=viaV(projs[id]);byVia[v]=(byVia[v]||0)+1});
 const errTot=ids.reduce((a,id)=>{try{return a+progreso(projs[id]).errs}catch(e){return a}},0);cur=null;
 const kpis=`<div class="kpis">
  <div class="kpi"><div class="kt">Postulaciones<span class="ki">${ic('file')}</span></div><div class="kv">${ids.length}</div><div class="kf"><span class="kd">${ids.length-listos} en formulación</span>${sparkBars(ids.slice(0,8).reverse().map(id=>pcs[id]))}</div></div>
  <div class="kpi"><div class="kt">Avance promedio<span class="ki">${ic('target')}</span></div><div class="kf" style="margin-top:0"><div class="kv">${avg}%</div>${gauge(avg,110)}</div><span class="kd">de los documentos en curso</span></div>
  <div class="kpi"><div class="kt">Listas para descargar<span class="ki">${ic('dl')}</span></div><div class="kv">${listos}</div><div class="kf"><span class="kd"><span class="${errTot?'dn':'up'}">${errTot}</span> pasos con información pendiente</span></div></div>
  <div class="kpi"><div class="kt">Recordatorios<span class="ki">${ic('bell')}</span></div><div class="kv">${pend.length}</div><div class="kf"><span class="kd">${venc?`<span class="dn">${venc} vencido${venc>1?'s':''}</span> · `:''}${prox?'próximo '+esc(fechaTxt(prox.fecha)):'sin plazos próximos'}</span></div></div></div>`;
 const tabla=`<section class="card"><div class="ch"><div><h2>Mis postulaciones</h2><p class="sub" style="margin:0">Retoma donde quedaste</p></div>${vacios.length>1?`<button class="btn sm ghost" type="button" id="limpiar">${ic('trash')} Limpiar ${vacios.length} borradores vacíos</button>`:''}</div>
  <div class="scroll"><table class="ptab"><thead><tr><th>Postulación</th><th>Vía</th><th>Avance</th><th>Editada</th><th><span class="sr">Acciones</span></th></tr></thead><tbody>${vis.map(id=>{const P=projs[id],pc=pcs[id];
   if(renombrando===id)return `<tr><td colspan="5"><div class="row"><input id="rn-in" value="${esc(P.meta.nombre)}" aria-label="Nuevo nombre" style="flex:1;min-width:220px;padding:8px 10px"><button class="btn sm" type="button" data-rnok="${id}">Guardar</button><button class="btn sm ghost" type="button" data-rncancel="1">Cancelar</button></div></td></tr>`;
   if(borrando===id)return `<tr><td colspan="5"><div class="row"><span style="color:var(--bad)"><b>¿Eliminar «${esc(nombreDe(P))}»?</b> No se puede deshacer.</span><button class="btn sm" style="background:var(--bad);border-color:var(--bad)" type="button" data-delok="${id}">Eliminar</button><button class="btn sm ghost" type="button" data-rncancel="1">Cancelar</button></div></td></tr>`;
   return `<tr><td><a class="nm clamp" href="#p/${id}/${P.ult&&P.ult!=='a'?P.ult:0}">${esc(nombreDe(P))}</a><div class="st">${esc(P.meta.comuna||'Comuna por definir')} · ${esc(tipoNom(P))}</div></td><td>${vtag(viaV(P))}</td><td><div class="pp"><div class="bar"><i style="width:${pc}%;background:${VCOL[viaV(P)]}"></i></div><b style="font-size:13px">${pc}%</b></div></td><td class="st">${esc(hace(P.upd))}</td><td><div class="acts"><a class="btn sm" href="#p/${id}/${P.ult&&P.ult!=='a'?P.ult:0}">Abrir</a><button class="ib2" type="button" data-rn="${id}" title="Renombrar" aria-label="Renombrar">${ic('pen')}</button><button class="ib2" type="button" data-dup="${id}" title="Duplicar" aria-label="Duplicar">${ic('copy')}</button><button class="ib2" type="button" data-delask="${id}" title="Eliminar" aria-label="Eliminar">${ic('trash')}</button></div></td></tr>`}).join('')||'<tr><td colspan="5" class="st">No hay postulaciones que coincidan con la búsqueda.</td></tr>'}</tbody></table></div></section>`;
 const charts=`<div class="charts"><section class="card"><div class="ch"><div><h2>Postulaciones por vía</h2><p class="sub" style="margin:0">Las 5 vías del Gobierno Regional</p></div></div><div class="row" style="gap:24px;flex-wrap:nowrap">${donut(Object.entries(byVia).map(([k,v])=>({l:VNOM[k],v,c:VCOL[k]})))}<div class="legend" style="flex:1">${Object.entries(byVia).map(([k,v])=>`<div><i style="background:${VCOL[k]}"></i>${esc(VNOM[k])}<b>${v}</b></div>`).join('')}</div></div></section>
  <section class="card"><div class="ch"><div><h2>Avance por postulación</h2><p class="sub" style="margin:0">Las 6 más recientes</p></div></div><div class="hbars">${ids.slice(0,6).map(id=>`<div><span><span class="clamp" style="-webkit-line-clamp:1">${esc(nombreDe(projs[id]))}</span><span class="bar" style="display:block;margin-top:4px"><i style="width:${pcs[id]}%;background:${VCOL[viaV(projs[id])]}"></i></span></span><b>${pcs[id]}%</b></div>`).join('')}</div></section></div>`;
 $('main').innerHTML=top+kpis+`<div class="hgrid"><div>${tabla}${charts}<section class="card"><div class="ch"><div><h2>Nueva postulación por vía</h2><p class="sub" style="margin:0">Cada vía tiene su propio formato y sus preguntas clave</p></div></div>${viasCards}${guiaVias()}</section></div>
 <aside><section class="card" aria-label="Recordatorios"><h2>Recordatorios</h2><p class="sub">Plazos del RATE, visitas a terreno, cotizaciones, firmas.</p><ul class="rem">${R.length?R.slice(0,10).map(r=>recLi(r,r.pid,true)).join(''):'<li class="st">No tienes recordatorios.</li>'}</ul>${remForm(null)}</section></aside></div>`}

// Guía rápida para elegir la vía (sobre todo: ¿pasa o no por el MDSF?). Plegada para no ocupar espacio.
const GUIA_VIAS=[['sni','Cuesta 5.000 UTM o más, o tiene alguna exclusión (SEIA, Monumentos, SEIM, tramos de una obra mayor, gestiones de terreno). Necesita la recomendación (RS) del MDSF.'],
 ['s31','Ejecución bajo 5.000 UTM (o diseño con preinversión aprobada), sin exclusiones. Se registra en el BIP y la revisa directamente el Gobierno Regional. Cada región fija las tipologías que financia.'],
 ['fril','Obras municipales menores dentro del tope de tu región (por lo general 3.000 a 5.000 UTM): plazas, sedes, veredas, multicanchas.'],
 ['c33','Conservación de infraestructura, compra de vehículos y equipos, estudios propios del giro y emergencias.'],
 ['f8','Concursos del 8% del FNDR para organizaciones y municipios: cultura, deporte, social, ambiente y seguridad.']];
const guiaVias=()=>`<details class="card guia"><summary><b>¿Tu proyecto pasa por el MDSF?</b> <span class="st">Guía rápida para elegir la vía</span></summary><div class="gv">${GUIA_VIAS.map(([v,t])=>`<div><span class="vh"><i style="background:${VCOL[v]}"></i><b>${esc(VNOM[v]==='SNI'?'FNDR · SNI':VNOM[v])}</b></span><p class="st">${esc(t)}</p></div>`).join('')}</div><p class="st" style="margin:10px 0 0">Si un proyecto menor a 5.000 UTM sube a 5.000 UTM o más al adjudicar o reevaluar, debe ir al MDSF por su RATE.</p></details>`;

// ---------- catálogo (todas las vías) ----------
let catVia='sni';
function renderCatalogo(id){
 const tabs=`<div class="row" style="margin-bottom:16px" role="tablist">${['sni','fril','c33','f8'].map(v=>`<button type="button" class="btn sm ${catVia===v?'':'sec'}" data-catvia="${v}" role="tab" aria-selected="${catVia===v}"><i style="width:8px;height:8px;border-radius:50%;display:inline-block;background:${VCOL[v]}"></i>${esc(VNOM[v])}</button>`).join('')}</div>`;
 if(catVia==='sni'||id){renderCatalogoSNI(id);if(!id){const m=$('main');const t=m.querySelector('.top');if(t)t.insertAdjacentHTML('afterend',tabs)}return}
 const V=PerfilaV.VIAS[catVia],L=PerfilaV.tiposDe(catVia);
 $('main').innerHTML=`<div class="top topbar"><div><h1>Catálogo de iniciativas</h1><p class="sub">${esc(V.largo)}</p></div></div>${tabs}<section class="card"><p style="margin:0">${esc(V.resumen)}</p></section>
 <div class="opt" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${L.map(t=>{const pv={v:{via:catVia,tip:t.id},claves:{}};return `<section class="card" style="margin:0;display:flex;flex-direction:column;gap:8px"><div class="row" style="justify-content:space-between"><b>${esc(t.nombre)}</b>${vtag(catVia)}</div><p class="st" style="margin:0">${esc((t.partidas||t.items||[]).map(p=>p[0].replace(/\s*\(.*\)$/,'')).slice(0,4).join(' · ')||'Evaluación de cotizaciones por VAC o CAE')}</p><p class="st" style="margin:0">${PerfilaV.docsDe(pv).length} antecedentes de postulación</p><button class="btn sm" type="button" data-newtip="v:${t.id}" style="margin-top:auto;align-self:flex-start">Formular ${ic('right')}</button></section>`}).join('')}</div>`}

// ---------- eventos ----------
document.addEventListener('input',e=>{const el=e.target;if(!cur||!projs[cur])return;const P=projs[cur];
 if(el.dataset.k&&!el.dataset.k.startsWith('claves.')){markEdit(P,el.dataset.k);if(P.redactado)delete P.redactado[el.dataset.k]}
 if(el.dataset.tk)markEdit(P,el.dataset.tk.split('|')[0]);
 if(el.closest('.kq'))setTimeout(()=>kqChanged(false),0);
 else if(PerfilaV.esVia(P)&&(el.dataset.tk||'').startsWith('v.'))setTimeout(()=>liveVia(P),0);
 if((el.dataset.tk||'').startsWith('g.partidas'))setTimeout(()=>{const r=$('live-resg');if(r)r.innerHTML=resGen(P)},0)});
document.addEventListener('change',e=>{const el=e.target;if(!cur||!projs[cur])return;const P=projs[cur];
 // Nombre de la partida escrito a mano: solo ortografía, al salir de la celda.
 {const m=/^([vg])\.partidas\|(\d+)\|0$/.exec(el.dataset.tk||'');if(m){const r=((P[m[1]]||{}).partidas||[])[+m[2]],n=PerfilaPpto.sanitizarDescripcionPartida(el.value);if(r&&n!==el.value){r[0]=el.value=n;touch()}}}
 if(el.dataset.k==='g.accion'&&P.g){P.g.accion=el.value;const a=accGen(P),n=String(P.meta.nombre||'');const w=PerfilaV.ACCS.concat(['Diseño']).find(x=>n.toLowerCase().startsWith(x.toLowerCase()+' '));if(w&&w!==a)P.meta.nombre=a+n.slice(w.length);
  if(a!=='Construcción'){P.g.problemas=(P.g.problemas||[]).filter(x=>x!=='inexistencia');P.g.alts.forEach((x,i)=>{if(/^Construcción de nueva infraestructura$/.test(x.desc||''))x.desc=PerfilaCoh.altDef(P,i)})}touch();setTimeout(rerenderSec,0)}
 if(el.dataset.k==='v.accion'){P.v.accion=el.value;if(PerfilaV.existeDe(P))P.v.problemas=(P.v.problemas||[]).filter(x=>x!=='inexistente');touch();setTimeout(rerenderSec,0)}
 if(el.dataset.probv){const v=P.v;v.problemas=(v.problemas||[]).filter(x=>x!==el.dataset.probv);if(el.checked)v.problemas.push(el.dataset.probv);touch()}
 if(el.dataset.vdoc){P.v.docs[el.dataset.vdoc]=el.value;touch();refreshLive();return}
 if(el.dataset.k&&!el.dataset.k.startsWith('claves.'))markEdit(P,el.dataset.k);
 if(el.closest('.kq'))setTimeout(()=>kqChanged(true),0);
});
document.addEventListener('click',e=>{const t=e.target.closest('button,a');if(!t)return;
 if(t.dataset.kqopen){kqAbrir[t.dataset.kqopen]=true;rerenderSec();return}
 if(t.dataset.s31tip){const P=projs[cur];elegirS31(P,t.dataset.s31tip);touch();syncAuto(P);renderProj();return}
 if(t.dataset.s31all){kqAbrir.s31all=t.dataset.s31all==='1';rerenderSec();return}
 if(t.dataset.calm){const h=new Date();const b=calMes||new Date(h.getFullYear(),h.getMonth(),1);calMes=new Date(b.getFullYear(),b.getMonth()+(+t.dataset.calm),1);renderHome();return}
 if(t.dataset.cald){const f=$('rem-f');if(f){f.value=t.dataset.cald;$('rem-t').focus()}return}
 if(t.dataset.catvia){catVia=t.dataset.catvia;if(location.hash!=='#catalogo')location.hash='#catalogo';else renderCatalogo();return}
 if(t.dataset.newvia){nuevoProyecto('blanco',null,t.dataset.newvia);return}
 if(t.id==='reredactar'){const P=projs[cur];P.edit=P.edit||{};if(P.g&&typeof fixCifras==='function')fixCifras(P);document.querySelectorAll('#sec [data-k],#sec [data-tk]').forEach(el=>{if(el.closest('.kq'))return;const k=el.dataset.k||el.dataset.tk.split('|')[0];delete P.edit[k];P.auto=P.auto||{};P.auto[k]=1});kqChanged(true);return}
 if(cur&&t.closest('.kq')&&(t.dataset.alc||t.dataset.zadd||t.dataset.zprov||t.dataset.zrm))setTimeout(()=>kqChanged(true),0);
 if(cur&&(t.dataset.add||t.dataset.rm)){const P=projs[cur];markEdit(P,(t.dataset.add||t.dataset.rm.split('|')[0]));
  // Quitar una fila del catastro es una decisión: no se vuelve a avisar por ese recinto.
  const m=/^ev\.cat\|(\d+)$/.exec(t.dataset.rm||''),r=m&&P.ev.cat[+m[1]];if(r&&Array.isArray(r[5])&&P.claves)P.claves.catRev=[...new Set((P.claves.catRev||[]).concat('@'+r[5].join(',')))]}
},true);

// ---- PRC: mapa de zonificación en el paso de terreno ----
function prcPaso(P){if(!P.claves||!P.claves.tipo)return -1;if(PerfilaV.esVia(P)){const v=P.v,T=PerfilaV.tipo(v.tip)||{};return v.via==='f8'||T.kind==='anf'||T.kind==='estudio'?-1:2}return 5}
function prcSlot(P,t){if(!window.PerfilaPRC||t!==prcPaso(P))return '';const K=P.claves;
 return `<div class="prc" style="margin-top:16px"><h3 style="margin:0 0 4px">Ubicación en el Plan Regulador Comunal</h3><p class="sub" style="margin:0 0 10px">Marca el terreno en el mapa: Perfila identifica la zona del PRC, sus usos permitidos y si hay áreas de riesgo, y lo redacta en el capítulo de antecedentes comunales.${PerfilaPuntos.multi(P)?' Este mapa y estos datos son del punto principal (P1); los demás recintos se editan en "Puntos de intervención", en el paso 1.':''}</p><div id="prc-map" data-cut=""><p class="st">Cargando la zonificación de la comuna…</p></div><div id="prc-res" style="margin-top:10px"></div><div class="grid" style="margin-top:8px">${qk('prcZona','Zona del PRC (solo si no aparece en el mapa)',{ph:'Ej.: ZH-2 Zona habitacional mixta'})}</div></div>`}
async function prcMount(){const el=document.getElementById('prc-map');if(!el||el.dataset.mounted)return;el.dataset.mounted='1';const P=projs[cur];if(!P)return;el.dataset.com=String((P.claves||{}).comuna||'');
 await dcReady;const ctx=DCDATA&&G.contexto(P,DCDATA);const cut=ctx&&ctx.cut;if(!cut){el.innerHTML='<p class="st">Elige primero la comuna en el paso 1.</p>';return}
 const D=await PerfilaPRC.load(cut);if(!document.body.contains(el))return;const K=P.claves;
 const show=pt=>{const q=pt?PerfilaPRC.consultar(D,pt[0],pt[1]):null;if(pt){const z=q&&q.zona&&!q.dist&&PerfilaPRC.propZona(q.zona);K.prcZ=z?{cod:z.cod,permitidos:z.uperm||'',prohibidos:z.uproh||''}:undefined}const r=document.getElementById('prc-res');if(r)r.innerHTML=PerfilaPRC.resumenHTML(D,q,esc)+(pt?'':'<p class="st">Aún no marcas el terreno.</p>')};
 PerfilaPRC.mapa(el,D,K.ubic,pt=>{if(!PerfilaPuntos.multi(P))PerfilaCoh.redistancia(P,K.ubic,pt);K.ubic=pt;show(pt);delete K.p1Uv;delete K.p1Zona;touch();if(PerfilaPuntos.multi(P))PerfilaPtsUI.alCambiar(P,0)});show(K.ubic)}
new MutationObserver(()=>{if(document.getElementById('prc-map')&&!document.getElementById('prc-map').dataset.mounted)prcMount()}).observe(document.documentElement,{childList:true,subtree:true});

// ---------- Planillas de cálculo (Excel con fórmulas) ----------
// Arma una planilla sin descargarla: la usan el botón y la carpeta BIP (.zip).
async function armarXL(P,oficial){const data=oficial?await PerfilaXL.oficialBytes(P,PerfilaG2):await PerfilaXL.bytes(P);const blob=new Blob([data],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const name=(oficial?'Calculo_Indicadores_VAC-CAE_':(PerfilaG2.esGen(P)?'PCPS_y_demanda_':'Planillas_apoyo_'))+(P.meta.nombre||'iniciativa').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w]+/g,'_').slice(0,60)+'.xlsx';
 return {name,blob}}
async function descargarXL(btn,oficial){const P=projs[cur],st=document.getElementById('dl-st');btn.disabled=true;st.textContent='Armando las planillas…';
 try{const X=await armarXL(P,oficial);await guardarArchivo(X.name,X.blob);st.textContent='Listo.'
 }catch(err){st.textContent=err&&/declin|cancel|abort/i.test(String(err.code||err.message))?'Descarga cancelada.':'No se pudo descargar: '+(err?.message||err)}
 btn.disabled=false}
// El 8% y los estudios no se evalúan con VAC-CAE: no se ofrece esa planilla.
const sinVac=P=>PerfilaV.esVia(P)&&/^(f8|estudio)$/.test((PerfilaV.tipo(P.v.tip)||{}).kind||'');
function xlBotones(){const P=cur&&projs[cur],b=(id,t)=>`<button class="btn ghost" type="button" id="${id}">${ic('dl')} ${t}</button>`;
 return (sinVac(P)?'':b('dlof','Indicadores VAC-CAE (planilla oficial)'))+b('dlxl',PerfilaG2.esGen(P)?'PCPS y demanda (.xlsx)':'Planillas de apoyo (.xlsx)')}

// PLADECO: elegir lineamiento y completar período, imagen objetivo y documento
function onPLA(){if(cur&&projs[cur]&&autoTerr(projs[cur])){const s=$('sec');if(s){pintaSec(s);return}}const el=document.getElementById('invcard');if(el&&cur&&projs[cur])el.outerHTML=invCard(projs[cur])}
document.addEventListener('click',e=>{const t=e.target.closest('[data-plaset]');if(!t)return;const P=projs[cur];if(!P||!P.claves)return;const K=P.claves;K.pladeco=t.dataset.plaset;
 try{const ctx=PreinvGen.contexto(P,DCDATA),L=PerfilaTerr.pladecoDe(ctx.cut);if(L){if(!String(K.pladecoAnio||'').trim()&&L.periodo)K.pladecoAnio=String(L.periodo);K.pladecoImg=L.img||'';K.pladecoDoc=L.dt||''}}catch(err){}
 touch();const s=$('sec');if(s)pintaSec(s)});

// Antecedentes: un clic por fila (botones segmentados) y acciones masivas, en vez de un menú por fila.
const DOCST=[['pend','Por adjuntar'],['ok','Adjunto'],['na','No aplica']];
// Las tres familias guardan el estado distinto: vías en P.v.docs, SNI genérico en P.g.ris (RIS por etapa), SAR en P.ris (filas [antecedente, estado]).
const DOCSAR={pend:'Por adjuntar',ok:'Adjunto',na:'No aplica'};
function docsItems(P){return docsBase(P).map(x=>{const n=PerfilaPuntos.notaDoc(P,x.t);return n?Object.assign(x,{det:[x.det,n+'.'].filter(Boolean).join(' ')}):x})}
function docsBase(P){if(PerfilaV.esVia(P)){const d=P.v.docs||{};return PerfilaV.docsDe(P).map(([k,t])=>({k,t,st:PerfilaV.estadoDocV(P,k),det:!d[k]&&PerfilaV.estadoDocV(P,k)==='na'?'No aplica según tus respuestas. Puedes cambiarlo aquí.':''}))}
 if(PerfilaS31.es(P)&&P.g){PerfilaS31.asegurar(P);return PerfilaS31.docs(P).map(([k,t])=>{const e=PerfilaS31.estadoDoc(P,k);return {k,t,st:e.st,det:e.motivo?'No aplica según tus datos: '+e.motivo+'. Puedes cambiarlo aquí.':''}})}
 if(PerfilaG2.esGen(P)){const r=(P.g&&P.g.ris)||{};return PerfilaG2.risItems(P).map(x=>({k:x.k,t:x.req,obs:x.obs,st:r[x.k]||'pend'}))}
 return (P.ris||[]).filter(r=>r&&String(r[0]||'').trim()).map((r,i)=>{const e=String(r[1]||'');return {k:String(i),t:r[0],st:!e.trim()||/adjuntar|pendiente/i.test(e)?'pend':/no aplica/i.test(e)?'na':'ok',det:/^(adjunto|por adjuntar|no aplica)$/i.test(e.trim())?'':e}})}
function docSet(P,k,a,masivo){if(PerfilaV.esVia(P)){P.v.docs=P.v.docs||{};P.v.docs[k]=a;return}if(PerfilaS31.es(P)&&P.g){PerfilaS31.marcarDoc(P,k,a,masivo);return}if(PerfilaG2.esGen(P)){P.g.ris=P.g.ris||{};P.g.ris[k]=a;return}const r=(P.ris||[])[+k];if(r)r[1]=DOCSAR[a]}
function docsTabla(P){const D=docsItems(P),n=D.filter(x=>x.st!=='pend').length;if(!D.length)return '<p class="st">No hay antecedentes requeridos para esta etapa.</p>';
 return `<div class="row" style="justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px"><span class="st"><b>${n} de ${D.length}</b> listos</span><span class="row" style="gap:8px"><button type="button" class="btn sec sm" data-vdocall="ok">${ic('check')} Marcar todos como adjuntos</button><button type="button" class="btn ghost sm" data-vdocall="pend">Desmarcar todos</button></span></div>
 <div class="scroll"><table><thead><tr><th>Antecedente</th><th style="width:300px">Estado</th></tr></thead><tbody>${D.map(x=>`<tr><td>${esc(x.t)}${x.obs?`<details class="st" style="margin-top:4px"><summary>Lo que pide la RIS</summary><div style="white-space:pre-line">${esc(x.obs)}</div></details>`:''}${x.det?`<div class="st" style="font-size:12px">${esc(x.det)}</div>`:''}</td><td><div class="segc" role="radiogroup" aria-label="Estado de ${esc(x.t)}">${DOCST.map(([a,b])=>`<button type="button" role="radio" aria-checked="${x.st===a}" class="${x.st===a?'on '+a:''}" data-vdocset="${esc(x.k)}|${a}">${b}</button>`).join('')}</div></td></tr>`).join('')}</tbody></table></div>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-vdocset],[data-vdocall]');if(!t||!cur)return;const P=projs[cur];if(!P)return;useP(P);
 if(t.dataset.vdocset){const i=t.dataset.vdocset.lastIndexOf('|');docSet(P,t.dataset.vdocset.slice(0,i),t.dataset.vdocset.slice(i+1))}else docsItems(P).forEach(x=>{if(t.dataset.vdocall==='pend'||x.st!=='na')docSet(P,x.k,t.dataset.vdocall,1)});
 touch();const y=scY(),sc=$('sec');if(sc)pintaSec(sc);scTo(y)});

document.addEventListener('click',e=>{const t=e.target.closest('[data-mkok],[data-mkdel]');if(!t)return;const P=projs[cur];if(!P)return;const j=+(t.dataset.mkok??t.dataset.mkdel);const mk=PerfilaAg.marcadores(P)[j];if(!mk)return;
 const val=t.dataset.mkok!=null?(($('mk-'+j)||{}).value||'').trim():'';if(t.dataset.mkok!=null&&!val){const i=$('mk-'+j);if(i)i.focus();return}
 PerfilaAg.completarMarc(P,mk.k,mk.i,val);touch();const y=scY();pintaSec();scTo(y)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.mkin!=null){e.preventDefault();const b=document.querySelector(`[data-mkok="${e.target.dataset.mkin}"]`);if(b)b.click()}});

// ---------- Pendientes visibles: "Ir" al campo exacto y campos que faltan en rojo suave ----------
// Cada pendiente sabe su campo (data-k); el paso se averigua buscando en qué paso se dibuja ese campo.
let IRK=null;const CPASO={sig:'',m:{}};
// Pendientes del auditor sin campo propio → elemento del formulario ('@' = tabla, mapa u otro control)
const ID_CAMPO={inst:'meta.institucion',benef:'v.benefDir',benefRef:'v.benefDir',benefTxt:'v.benefDir',monto:'@presupuesto',montoTxt:'@presupuesto',erd:'claves.erd',erdReg:'claves.erd',pladeco:'@pladeco',zona:'@zona',evid:'@evid'};
const SEL_ESP={'@dep':'#dep','@dfu':'#dfu','@cal':'#cal','@pts':'#pts','@presupuesto':'[data-tk^="v.partidas|"],[data-tk^="v.cotiz|"],[data-tk^="v.items|"],[data-add="v.partidas"],[data-add="v.cotiz"],[data-add="v.items"],[data-tk^="inv|"],[data-k="g.alts.0.obra"]','@docs':'[data-vdocall],[data-vdocset]','@pladeco':'[data-plaset]','@zona':'#uv-map','@excl':'[data-s31exm],[data-s31ex]','@adm':'[data-admm],[data-admk]','@gantt':'[data-tk^="gantt|"],[data-add="gantt"]','@personal':'[data-tk^="personal|"],[data-tk^="g.op."]','@catfal':'#catfal','@prcmapa':'#prc-map','@evid':'[data-tk^="ev.cat|"],[data-osm],[data-evauto],[data-add="ev.cat"]'};
const selCampo=k=>k[0]==='@'?SEL_ESP[k]:`[data-k="${CSS.escape(k)}"],[data-tk^="${CSS.escape(k)}|"]`;
const ID_NOVIA={benef:['claves.pobObj','g.pobObj','demanda.pobObj'],benefRef:['g.pobRef','claves.pobObj','demanda.pobObj'],benefTxt:['claves.pobObj','g.pobObj','demanda.pobObj'],idi:['meta.idi'],erd:['claves.erd'],erdReg:['claves.erd'],pladeco:['@pladeco','claves.pladeco'],pladecoVig:['claves.pladecoAnio','@pladeco'],zona:['@zona'],evid:['@evid'],monto:['@presupuesto'],montoTxt:['@presupuesto'],altJust:['g.altJust','textos.altJust'],inst:['meta.institucion','claves.institucion']};
const campoDe=x=>{if(x.campo)return x.campo;const P=cur&&projs[cur];if(P&&/^obs\d/.test(x.id||'')){const c=obsCampo(P,x,-1);if(c)return c.k}if(P&&!PerfilaV.esVia(P)){const L=(ID_NOVIA[x.id]||[]).slice();if(!L.length){const q=KQK.find(([re])=>re.test(x.t||'')||re.test(x.accion||''));if(q)L.push(...q[1])}for(const k of L){if(pasoDeCampo(P,k)!=null)return k}return ''}const k=ID_CAMPO[x.id]||'';if(P&&/^pladeco/.test(x.id||'')&&(!k||pasoDeCampo(P,k)==null)){for(const c of (x.id==='pladecoVig'?['claves.pladecoAnio','claves.pladeco']:['claves.pladeco']))if(pasoDeCampo(P,c)!=null)return c}return k};
function pasoDeCampo(P,k){const sig=cur+'|'+viaDe(P)+'|'+((P.v&&P.v.tip)||'')+'|'+((P.claves&&P.claves.tipo)||'');if(CPASO.sig!==sig){CPASO.sig=sig;CPASO.m={}}
 if(k in CPASO.m)return CPASO.m[k];if(CPASO.busy)return null;CPASO.busy=1;let r=null;const sl=selCampo(k),tp=document.createElement('template');try{for(let i=0;i<SECS.length-1;i++){tp.innerHTML=sec(i);if(tp.content.querySelector(sl)){r=i;break}}}catch(e){}finally{CPASO.busy=0}CPASO.m[k]=r;return r}
// Observaciones del paso → campo donde se corrigen (para que "con observaciones" se pueda subsanar en el mismo paso)
const OBS_K=[[/^El plazo de ejecución de|recibió postulaciones hasta/,['v.plazo','@presupuesto']],[/^Una municipalidad (solo|no) puede/,['v.org.tipo']],[/antig[uü]edad/i,['v.org.antig']],[/^Falta el ítem de difusi|^El monto máximo depende del área|^Las bases \d+ .* no informan|^Perfila usa las bases|^El llamado informa un rango|^La difusión es|^Los gastos administrativos|^El presupuesto solo tiene equipamiento/,['@presupuesto']],[/^Falta el decreto de zona|visaci[oó]n del Ministerio de Salud/,['@docs']],[/enfoque deportivo/,['g.partidas']],[/^El presupuesto es de la alternativa 1/,['v.alt2.nombre','@presupuesto']],[/^El nombre dice "Adquisici/,['meta.nombre']],[/^Indica cu[aá]ntos .* en buen estado/,['v.ofertaBuena','@evid']],[/comparar comprar con arrendar/,['v.arrAnual']],[/^Falta el objetivo del estudio/,['v.tdrObjetivo']],[/^Faltan los productos que entregar/,['v.tdrProductos']],[/^El plazo de \d+ meses supera|^Confirma que \d+ meses/,['v.plazo']],[/^".+" está en la misma calle/,['@evid']],[/^El código BIP/,['meta.idi']],[/^El rol de aval/,['claves.rol']],[/^No hay déficit|^Con los datos de hoy, lo que ya existe/,['@dep','@dfu','@cal','@evid']],[/^La cantidad de deporte por habitante/,['@dep']],[/^La demanda de este proyecto usa|^Falta la demanda|^La demanda no dice/,['@dfu']],[/^Dijiste que un problema es/,['@cal']],[/^El nombre dice|^Falta decir qué está malo|aspectos? de calidad no/,['@cal']],[/^La oferta actual está en 0, pero/,['g.ofertaActual','v.ofertaBuena','@evid']],[/^La inversión de la alternativa 1/,['g.alts.0.obra']],[/^Los costos de la alternativa 2/,['g.alts.1.obra']],[/^Hay una sola alternativa/,['g.alts.0.nombre']],[/^Falta la vida útil/,['g.alts.#.vida']],[/^Con los datos de hoy/,['@dep','@dfu','@cal','@evid']],[/^\d+ recintos? del catastro/,['@evid']],[/^Hay \d+ recintos? cercanos?/,['@catfal','@evid']],[/^El punto del proyecto/,['@prcmapa']],[/^La superficie del terreno/,['claves.supTerreno']],[/^El año base/,['g.base']],[/^Al punto P\d/,['@pts']],[/capacidad estimada|capacidad de los recintos|capacidades estimadas/i,['@evid']],[/nombre de la iniciativa/i,['meta.nombre']],[/c[oó]digo IDI|BIP\)/i,['meta.idi']],[/instituci[oó]n/i,['meta.institucion','claves.institucion']],[/RUT de la organizaci/i,['v.org.rut']],[/organizaci[oó]n que postula/i,['v.org.nombre']],[/\bcomuna\b/i,['meta.comuna','claves.comuna']],
 [/pol[ií]tica sectorial|alcance/i,['textos.politica','textos.alcance']],[/objetivo general/i,['objetivos.general']],[/objetivos espec/i,['objetivos.especificos']],[/frase central del problema|problema central|problema que resuelve/i,['problema.central','v.justificacion']],[/frase central del objetivo/i,['objetivos.general']],[/causas/i,['problema.causas']],[/efectos/i,['problema.efectos']],
 [/coeficiente de demanda/i,['g.coef','demanda.coef']],[/poblaci[oó]n de referencia/i,['g.pobRef']],[/poblaci[oó]n objetivo/i,['g.pobObj','claves.pobObj','demanda.pobObj']],[/tasa de crecimiento/i,['g.crec','demanda.crec']],[/sectores del [aá]rea/i,['demanda.pobSectores']],
 [/oferta actual|no supera la oferta|catastro tiene/i,['g.ofertaDesc','g.ofertaActual','v.ofertaBuena']],[/situaci[oó]n base/i,['g.situacionBase','g.base']],[/situaci[oó]n actual/i,['v.situacion']],[/beneficiarios directos/i,['v.benefDir']],
 [/inversi[oó]n de/i,['g.alts.#.obra']],[/operaci[oó]n y mantenci[oó]n de/i,['g.alts.#.pers','g.alts.#.mant']],[/beneficios anuales/i,['g.alts.#.ben']],[/al menos dos alternativas|alternativas de soluci/i,['g.alts.1.nombre','v.alt2.nombre','g.alts.0.nombre']],[/valor del terreno|valora el terreno|compra de terreno/i,['g.alts.0.ter','claves.valorTerreno']],
 [/rol de aval[uú]o/i,['claves.rol']],[/carta Gantt|cronograma/i,['@gantt','crono.inicio']],[/qui[eé]n financia la operaci|quien se hace cargo de la operaci|operaci[oó]n y mantenci[oó]n\./i,['g.finOp','v.mantResp']],[/mantenci[oó]n anual de las alternativas/i,['v.alt2.mant','v.mantCosto']],
 [/cotizaci/i,['@presupuesto']],[/presupuesto|costo total|monto solicitado|honorarios|equipamiento supera|gastos administrativos|difusi[oó]n con los logos|otros gastos/i,['@presupuesto','v.montoMax']],[/monto m[aá]ximo de la l[ií]nea/i,['v.montoMax']],[/costo de reposici/i,['v.costoRepo']],[/m[aá]ximo FRIL/i,['@presupuesto','v.umbralUTM']],
 [/magnitud/i,['v.cant']],[/descripci[oó]n del proyecto/i,['v.descripcion']],[/actividades del proyecto/i,['v.actividades','v.items']],[/aporte MINSAL/i,['fin.minsalPers','fin.respaldoMinsal']],[/costos de operaci[oó]n \(personal\)/i,['@personal']],[/antecedentes/i,['@docs']],[/exclusi[oó]n/i,['@excl']],[/establecimiento/i,['claves.establecimiento']],[/fuente elegida/i,['meta.fuente','claves.fondo']],[/direcci[oó]n|ubicaci[oó]n/i,['claves.direccion']],[/borrador|marcas \[completar\]/i,[]]];
function obsLista(P,i){if(!P.claves||!P.claves.tipo||i<0||i>=SECS.length-1)return [];let O=[];try{O=G.observaciones(P,G.calc(P))}catch(e){return []}const S=SECS[i];
 const os=O.filter(o=>i===0?o.cap===0||S.caps.includes(o.cap):S.caps.includes(o.cap));let kq=[];try{kq=kqErr(P,i)}catch(e){}
 const L=kq.map(t=>({nivel:'error',t})).concat(os),ya=new Set();return L.filter(o=>{const k=o.t;if(ya.has(k))return false;ya.add(k);return true})}
function obsCampo(P,o,i){if(window.PerfilaAdm&&PerfilaAdm.observaciones(P).some(a=>a.t===o.t))return {k:'@adm',paso:0};const t=o.t||'',alts=(P.g&&P.g.alts)||[];let j=alts.findIndex(a=>a&&a.nombre&&t.includes(a.nombre));const m=t.match(/alternativa (\d)/i);if(j<0)j=m?+m[1]-1:0;
 if(/\[completar\]/i.test(t)){const ks=Object.keys(P.textos||{}).map(x=>'textos.'+x);try{PerfilaAg.campos(P).forEach(([k])=>ks.push(k))}catch(e){}const k=ks.find(k=>/\[complet/i.test(String(get(P,k)||''))&&pasoDeCampo(P,k)!=null);return k?{k,paso:pasoDeCampo(P,k)}:null}
 const q=OBS_K.find(([re])=>re.test(t));if(!q)return null;let otro=null;for(const k0 of q[1]){const k=k0.replace('#',j);if(k[0]==='@'&&!SEL_ESP[k])continue;const pp=pasoDeCampo(P,k);if(pp===i)return {k,paso:i};if(pp!=null&&!otro)otro={k,paso:pp}}return otro}
function obsCard(P,i){const L=obsLista(P,i);if(!L.length)return '';const err=L.some(o=>o.nivel==='error');
 return `<div class="obsbox${err?' err':''}" role="status"><b>${err?'Este paso tiene datos por completar':'Este paso tiene observaciones'} (${L.length})</b><span class="st"> · corrígelas aquí; el menú de pasos se actualiza solo.</span><ul>${L.map(o=>{const c=obsCampo(P,o,i);return `<li><span class="obsn ${o.nivel==='error'?'e':'a'}">${o.nivel==='error'?'Falta':'Revisar'}</span> ${esc(o.t)}${c&&o.fix!=='propio'?` <a href="#p/${cur}/${c.paso}" class="lnk" data-irk="${esc(c.k)}" data-paso="${c.paso}">${o.fix==='cat'?'Revisarlos uno por uno':c.paso===i?'Ir al campo':'Ir a '+esc(SECS[c.paso].t)} →</a>`:''}${o.fix==='edad'?` <button type="button" class="lnk" data-fixedad="${o.n}">Usar ${fmt(o.n)} personas</button>`:''}${o.fix==='base'?` <button type="button" class="lnk" data-fixbase="${o.anio}">Cambiar el año base a ${o.anio}</button>`:''}${o.fix==='altswap'?` <button type="button" class="btn sm" data-altswap="1">Usar la alternativa 2 en el presupuesto</button>`:''}${o.fix==='mover'?` <button type="button" class="btn sm" data-moverpto="1">Mover el punto a esa ubicación</button> <button type="button" class="btn ghost sm" data-moverpto="no">Ese no es mi recinto</button>`:''}${o.fix==='cal'?` <button type="button" class="lnk" data-calquita="${esc(o.asp)}">Quitar "${esc(o.asp)}" de la lista</button>`:''}${o.fix==='propio'?` <button type="button" class="btn sm" data-propio="si|${o.fila}">Sí, es el de mi proyecto</button> <button type="button" class="btn ghost sm" data-propio="no|${o.fila}">No, es otro</button>`:''}${o.fix==='cifras'?` <button type="button" class="lnk" data-fixcifras="1">Corregir ahora (sin IA)</button>`:''}</li>`}).join('')}</ul></div>`}
// Preguntas clave (kqErr) → campo del formulario
const KQK=[[/comuna/i,['claves.comuna']],[/organizaci/i,['v.org.nombre']],[/instituci/i,['claves.institucion','meta.institucion']],[/Servicio de Salud/i,['claves.servicioSalud']],[/establecimiento/i,['claves.establecimiento']],[/valor del terreno/i,['claves.valorTerreno']],[/direcci|ubicaci/i,['claves.direccion']],[/poblaci/i,['claves.pobObj','demanda.pobObj','g.pobObj']],[/otra comuna/i,['claves.zona']]];
function camposFalta(P){const out=[];useP(P);
 for(let t=0;t<SECS.length-1;t++){let L=[];try{L=kqErr(P,t)}catch(e){}L.forEach(m=>{const q=KQK.find(([re])=>re.test(m));(q?q[1]:[]).forEach(k=>out.push({k,msg:m,paso:t,kq:1}));if(!q)out.push({k:'',msg:m,paso:t,kq:1})})}
 if(typeof PerfilaAg==='undefined')return out;
 let det=null;try{det=PerfilaAg.auditar(P,G)}catch(e){return out}
 const vac=new Set();try{PerfilaAg.campos(P).forEach(([k,l])=>{if(!String(get(P,k)||'').trim()){vac.add(k);out.push({k,msg:'Falta este texto: escríbelo o usa el botón del paso.',paso:pasoDeCampo(P,k),txt:l})}})}catch(e){}
 det.items.filter(x=>x.ok===false&&x.quien!=='redactor'&&campoDe(x)&&x.id!=='textos'&&!vac.has(campoDe(x))).forEach(x=>{const k=campoDe(x);out.push({k,msg:x.accion||x.t,paso:pasoDeCampo(P,k)})});
 return out}
function focoCampo(k){const n=k&&document.querySelector('#sec '+selCampo(k).split(',').join(',#sec '));if(!n)return false;const f=n.closest('.f')||n;f.scrollIntoView({block:'center',behavior:'smooth'});try{n.focus({preventScroll:true})}catch(e){}f.classList.add('irflash');setTimeout(()=>f.classList.remove('irflash'),1800);return true}
function marcarFaltas(){const P=cur&&projs[cur],el=$('sec');if(!P||!el||VISTA==='o'||!P.claves||!P.claves.tipo)return;let L=[];try{L=camposFalta(P)}catch(e){console.warn('faltas',e);return}
 if(VISTA!=='r'){const ob=el.querySelector('.obsbox'),nh=obsCard(P,tab);if(ob&&!ob.contains(document.activeElement)){if(!nh)ob.remove();else if(ob.outerHTML!==nh)ob.outerHTML=nh}else if(!ob&&nh&&el.firstElementChild)el.insertAdjacentHTML('afterbegin',nh)}
 el.querySelectorAll('.f.falta,.faltab').forEach(f=>f.classList.remove('falta','faltab'));el.querySelectorAll('.fmsg').forEach(m=>m.remove());
 const ya=new Set();L.forEach(x=>{if(!x.k||ya.has(x.k))return;const n=el.querySelector(selCampo(x.k));if(!n)return;ya.add(x.k);const m=document.createElement('span');m.className='fmsg';m.textContent=x.msg;
  const f=n.closest('.f');if(f){f.classList.add('falta');f.appendChild(m);return}const c=n.closest('.scroll')||(x.k==='@evid'&&n.matches('[data-osm]')?n.parentElement:n);c.classList.add('faltab');m.style.display='block';m.style.margin='4px 0 8px';c.insertAdjacentElement('afterend',m)});
 const pasos=new Set(L.map(x=>x.paso).filter(x=>x!=null));document.querySelectorAll('#subt a[href]').forEach(a=>{const i=+String(a.getAttribute('href')).split('/').pop(),f=pasos.has(i);a.classList.toggle('conf',f);a.title=f?'Esta sección tiene campos por completar o corregir':''})}
let FALTA_T=0;function marcarLuego(){clearTimeout(FALTA_T);FALTA_T=setTimeout(marcarFaltas,450)}
// Recintos de la base que faltan en el catastro: se cargan en segundo plano y el aviso aparece al terminar.
const TEMA_OSM=/^(deporte|espacio|comunitario|cultura)$/;
async function revisaCat(P,id){const CH=window.PerfilaCoh,K=(P&&P.claves)||{},tema=temaDeP(P);if(!CH||!TEMA_OSM.test(tema)||!Array.isArray(K.ubic)||!isFinite(K.ubic[0]))return;
 const antes=CH.getFaltan(P).map(x=>x.id).join();let L=[];
 try{const PT=PerfilaPuntos.multi(P)?PerfilaPuntos.lista(P).filter(p=>p.ubic).map(p=>p.ubic):[K.ubic];const vis=new Set(),B=[];for(const u of PT)(await osmBase([+u[1],+u[0]],1500,tema)).lista.forEach(x=>{if(!vis.has(x.id)){vis.add(x.id);B.push(Object.assign({},x,{nombre0:x.nombre,nombre:x.nombre||osmNom(x)}))}});L=CH.faltantes(P,B)}catch(e){return}
 CH.setFaltan(P,L);if(id===cur&&L.map(x=>x.id).join()!==antes&&!$('osmpick')?.innerHTML&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'')){const y=scY();renderProj();scTo(y)}}
// Tarjeta junto a la tabla del catastro: cada recinto que falta se resuelve con un botón y desaparece.
function catFaltan(P){const CH=window.PerfilaCoh,K=P.claves||{};if(!CH)return '';const F=CH.getFaltan(P),nd=(K.catRev||[]).length,u=F.length===1;
 const dec=[K.catProy?`Recinto de tu proyecto: ${esc(K.catProy.n)}.`:'',nd?`${nd} recinto${nd===1?'':'s'} descartado${nd===1?'':'s'}.`:''].filter(Boolean).join(' ');
 const pie=dec?`<p class="st" style="margin:8px 0 0">${dec} <button type="button" class="lnk" data-catf="ver">Volver a revisar</button></p>`:'';if(!F.length)return pie;
 return `<div class="catfal"><b>${u?'Hay 1 recinto cercano que no está':`Hay ${F.length} recintos cercanos que no están`} en tu tabla</b><p>Aparece${u?'':'n'} en el mapa a menos de ${fmt(CH.radioCat(P))} m del proyecto. Elige qué hacer con ${u?'él':'cada uno'}.</p><ul>${F.map(x=>`<li><div class="cfn"><b>${esc(x.n)}</b> <span class="st">a ${fmt(x.d)} m del proyecto · <a class="lnk" target="_blank" rel="noopener" href="https://www.google.com/maps?q=${x.p[0]},${x.p[1]}&t=k&z=19">Ver foto satelital</a></span>${x.ig?`<span class="st cfi">Se llama igual que tu recinto #${x.ig.fila}, pero en el mapa es otro, a ${fmt(x.ig.m)} m de ese.</span>`:''}</div><div class="cfb"><button type="button" class="btn sm" data-catf="add" data-id="${esc(x.id)}">Agregar a la tabla</button>${K.catProy?'':`<button type="button" class="btn sec sm" data-catf="proy" data-id="${esc(x.id)}">Es el de mi proyecto</button>`}<button type="button" class="btn ghost sm" data-catf="no" data-id="${esc(x.id)}">No corresponde</button></div></li>`).join('')}</ul></div>${pie}`}
function filaOsm(P,x){const cat=P.ev.cat,ya=new Set(cat.map(r=>r[0])),p=[+(+x.lat).toFixed(6),+(+x.lon).toFixed(6)];if(cat.some(r=>Array.isArray(r[5])&&PerfilaCoh.metros([+r[5][0],+r[5][1]],p)<8))return;let n=osmNom(x);if(ya.has(n))n+=' ('+fmt(x.d)+' m)';if(ya.has(n))return;
 cat.push([n,osmTipo(x),'',x.d,[osmObs(x),x.nombre&&x.calle?'calle '+x.calle:'',x.uv?'UV '+x.uv:''].filter(Boolean).join('; '),p])}
document.addEventListener('click',async e=>{const t=e.target.closest('[data-catf]');if(!t||!cur)return;const id0=cur,P=projs[cur],K=P.claves,CH=window.PerfilaCoh,F=CH.getFaltan(P),q=t.dataset.catf,f=F.find(x=>x.id===t.dataset.id);
 if(q==='ver'){delete K.catRev;delete K.catProy}
 else{if(!f)return;if(q==='add'){t.disabled=true;let uv='';try{const c=PreinvGen.contexto(P,DCDATA),D=await PerfilaTerr.uv(c.cut),u=((D&&D.u)||[]).find(u=>osmPip(f.p[1],f.p[0],u.p));uv=u?String(u.c):''}catch(_){}
   if(!CH.getFaltan(P).some(x=>x.id===f.id))return;P.ev=P.ev||{};P.ev.cat=P.ev.cat||[];filaOsm(P,Object.assign({},f.x,{nombre:f.x.nombre0||'',d:f.d,uv}));markEdit(P,'ev.cat')}
  else if(q==='proy')K.catProy={id:f.id,n:f.n,p:f.p};else K.catRev=[...new Set((K.catRev||[]).concat(f.id))];
  CH.setFaltan(P,CH.getFaltan(P).filter(x=>x.id!==f.id))}
 touch();if(cur===id0){const y=scY();renderProj();scTo(y)}});
// "¿Es el recinto que vas a intervenir?": deja de contarse como oferta de otros, o no se vuelve a preguntar.
document.addEventListener('click',e=>{const t=e.target.closest('[data-propio]');if(!t||!cur)return;const P=projs[cur],[q,i]=t.dataset.propio.split('|'),r=((P.ev||{}).cat||[])[+i];if(!r)return;P.claves=P.claves||{};
 if(q==='si'){const p=Array.isArray(r[5])?[+r[5][0],+r[5][1]]:null;P.claves.catProy={id:p?'@'+p.join(','):r[0],n:r[0],p};P.ev.cat.splice(+i,1);markEdit(P,'ev.cat')}else P.claves.catOtra=[...new Set((P.claves.catOtra||[]).concat(r[0]))];
 touch();const y=scY();renderProj();scTo(y)});
// El punto se lleva al recinto del proyecto; las distancias del catastro y de los textos quedan medidas desde ahí.
document.addEventListener('click',async e=>{const t=e.target.closest('[data-moverpto]');if(!t||!cur)return;const id0=cur,P=projs[cur],K=P.claves;t.disabled=true;if(t.dataset.moverpto==='no'){delete K.catProy;touch();const y=scY();renderProj();scTo(y);return}
 const F=PerfilaAg.campos(P).map(([k])=>[get(P,k),v=>set(P,k,v)]);const D=(P.problema||{}).det;if(D)['c','e'].forEach(z=>(D[z]||[]).forEach(x=>{if(x)F.push([x.d,v=>{x.d=v}])}));
 PerfilaCoh.moverPunto(P,F);markEdit(P,'ev.cat');P.decSig='';delete K.p1Uv;delete K.p1Zona;PerfilaCoh.setFaltan(P,[]);
 try{const c=DCDATA&&G.contexto(P,DCDATA);if(c&&c.cut&&window.PerfilaPRC){const q=PerfilaPRC.consultar(await PerfilaPRC.load(c.cut),K.ubic[0],K.ubic[1]),z=q&&q.zona&&!q.dist&&PerfilaPRC.propZona(q.zona);K.prcZ=z?{cod:z.cod,permitidos:z.uperm||'',prohibidos:z.uproh||''}:undefined}}catch(_){}
 touch();if(cur===id0){const y=scY();renderProj();scTo(y)}});
document.addEventListener('click',e=>{const t=e.target.closest('[data-calquita]');if(!t||!cur)return;const P=projs[cur];if(!P.cal)return;P.cal.filas=(P.cal.filas||[]).filter(r=>String((r||[])[0]||'').trim()!==t.dataset.calquita);{const re=new Set(decTextos(P).map(x=>x[0])),ot=P.cal.filas.map(r=>r[0]);PerfilaAg.campos(P).forEach(([k])=>{if(re.has(k)||/^(meta|problema)\./.test(k))return;const v=get(P,k);if(typeof v!=='string')return;const w=PerfilaCal.sinAspecto(v,t.dataset.calquita,ot);if(w!==v){set(P,k,w);(P.revNotas=P.revNotas||{})[k]=(P.revNotas[k]||[]).concat('Se quitó lo que decía de "'+t.dataset.calquita+'", que ya no es parte del proyecto.').slice(-12)}})}markEdit(P,'cal');touch();const y=scY();renderProj();scTo(y)});
// La solución más conveniente pasa a ser la del presupuesto (gen3.js, intercambiaAlts): cambia montos, así que siempre lo decide el usuario.
document.addEventListener('click',e=>{const t=e.target.closest('[data-fixedad]');if(!t||!cur)return;const P=projs[cur],n=+t.dataset.fixedad;if(!P.g||!n)return;P.g.pobObj=n;(P.claves=P.claves||{}).pobObj=n;markEdit(P,'g.pobObj');P.decSig='';touch();const y=scY();renderProj();scTo(y)});
document.addEventListener('click',e=>{const t=e.target.closest('[data-altswap]');if(!t||!cur)return;const P=projs[cur];if(!PerfilaV.intercambiaAlts(P))return;P.decSig='';touch();const y=scY();renderProj();scTo(y)});
// Cambia el año base y lo que los textos dicen de él.
function cambiaBase(P,a){const g=P.g,b=num(g.base)||2026,H=PerfilaG2.calc(P).H;g.base=a;
 try{PerfilaAg.campos(P).forEach(([k])=>{const v=get(P,k);if(typeof v!=='string')return;const w=PerfilaCoh.textoBase(v,b,a,H);if(w!==v)set(P,k,w)});if(typeof fixCifras==='function')fixCifras(P)}catch(err){console.warn('año base',err)}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-fixbase]');if(!t||!cur)return;const P=projs[cur],a=+t.dataset.fixbase;if(!P.g||!a)return;cambiaBase(P,a);markEdit(P,'g.base');
 touch();const y=scY();renderProj();scTo(y)});
{const rp=renderProj;renderProj=function(){rp.apply(this,arguments);marcarFaltas();try{const P=projs[cur],K=(P&&P.claves)||{};if(document.querySelector('#sec [data-osm]')&&Array.isArray(K.ubic)&&isFinite(K.ubic[0]))osmBase([+K.ubic[1],+K.ubic[0]],3000,temaDeP(P)).catch(()=>{})}catch(e){}try{if(projs[cur])revisaCat(projs[cur],cur)}catch(e){}if(IRK){const k=IRK;IRK=null;setTimeout(()=>focoCampo(k),60)}}}
{const ps=pintaSec;pintaSec=function(){ps.apply(this,arguments);marcarFaltas()}}
{const rl=refreshLive;refreshLive=function(){rl.apply(this,arguments);marcarLuego()}}
document.addEventListener('click',e=>{const a=e.target.closest('[data-irk]');if(!a||!cur)return;const k=a.dataset.irk,p=+a.dataset.paso;if(p===tab&&!VISTA){e.preventDefault();focoCampo(k)}else IRK=k});
// Fundamento de beneficiarios sin IA, con los datos del mapa y del Censo 2024
function benefJustCalc(P){const v=P.v||{},K=P.claves||{},com=P.meta.comuna||K.comuna||'la comuna',uv=(K.uv||[]).map(String),d=num(v.benefDir),i=num(v.benefInd);
 const zona=uv.length?`la${uv.length>1?'s':''} unidad${uv.length>1?'es':''} vecinal${uv.length>1?'es':''} ${uv.length>1?uv.slice(0,-1).join(', ')+' y '+uv[uv.length-1]:uv[0]} de la comuna de ${com}`:`el entorno inmediato del proyecto en la comuna de ${com}`;
 const p=[`El área de influencia del proyecto corresponde a ${zona}, ${PerfilaPuntos.multi(P)?'donde se emplazan los recintos y desde donde':'donde se emplaza el recinto y desde donde'} la población puede acceder a pie o en trayectos cortos, sin barreras urbanas relevantes. Se define a partir de la ubicación del terreno marcada en el mapa de unidades vecinales del municipio.`];
 if(d)p.push(`Los beneficiarios directos son ${fmt(d)} personas, que corresponden a la población residente en ${uv.length?'esas unidades vecinales':'el área de influencia'} según el Censo de Población y Vivienda 2024 (INE). Es la población que usará el recinto de manera habitual.`);
 if(i)p.push(`Los beneficiarios indirectos son ${fmt(i)} personas, que corresponden a la población total de la comuna de ${com} según el mismo Censo 2024. Es la población que puede hacer uso ocasional del recinto, por ejemplo en actividades comunales o competencias.`);
 const cat=(typeof PerfilaTerr!=='undefined'&&PerfilaTerr.catOficial)?(c=>c.todos||c)(PerfilaTerr.catOficial((P.ev&&P.ev.cat)||[],temaDeP(P))):((P.ev&&P.ev.cat)||[]).filter(r=>r&&r[0]);if(cat.length)p.push(`El catastro de la oferta del mismo servicio identifica ${cat.length} recinto${cat.length>1?'s':''} en el entorno; su distancia, estado y capacidad no permiten cubrir la demanda del área de influencia, lo que justifica la intervención.`);
 return p.join('\n\n')}
document.addEventListener('click',e=>{const t=e.target.closest('#benefcalc');if(!t||!cur)return;const P=projs[cur];P.v.benefJust=benefJustCalc(P);P.edit=P.edit||{};P.edit['v.benefJust']=Date.now();if(P.redactado)delete P.redactado['v.benefJust'];touch();pintaSec($('sec'));setTimeout(()=>focoCampo('v.benefJust'),30)});

/* SNI genérico y SAR: justificación de alternativas y fundamento del área de influencia, sin IA (mismas reglas que las vías). */
function inflGenCalc(P){const g=P.g||{},K=P.claves||{},com=P.meta.comuna||K.comuna||'la comuna',uv=(K.uv||[]).map(String),ref=num(g.pobRef),obj=num(g.pobObj),T=(typeof PerfilaG2!=='undefined'&&PerfilaG2.tipo(g.tip))||{},u=T.unidad||'usuarios';
 const zona=uv.length?`la${uv.length>1?'s':''} unidad${uv.length>1?'es':''} vecinal${uv.length>1?'es':''} ${uv.length>1?uv.slice(0,-1).join(', ')+' y '+uv[uv.length-1]:uv[0]} de la comuna de ${com}`:`la comuna de ${com}`;
 const p=[`El área de estudio corresponde a la comuna de ${com} y el área de influencia del proyecto a ${zona}${g.lugar?', en torno a '+String(g.lugar).replace(/\.$/,''):''}. Se define a partir de la localización del proyecto${uv.length?', marcada en el mapa de unidades vecinales,':''} y de la distancia que la población está dispuesta a recorrer para acceder al servicio, sin barreras urbanas ni geográficas relevantes dentro de ella.`];
 if(ref)p.push(`La población afectada es de ${fmt(ref)} personas, que corresponden a los habitantes del área de influencia según el Censo de Población y Vivienda 2024 (INE).`+(obj?` La población objetivo es de ${fmt(obj)} personas, la parte de la población afectada que presenta el problema y que el proyecto atenderá${obj<ref?' ('+Math.round(obj/ref*100)+'% de la población afectada)':''}.`:''));
 const cat=(typeof PerfilaTerr!=='undefined'&&PerfilaTerr.catOficial)?(c=>c.todos||c)(PerfilaTerr.catOficial((P.ev&&P.ev.cat)||[],temaDeP(P))):((P.ev&&P.ev.cat)||[]).filter(r=>r&&r[0]);if(cat.length)p.push(`El catastro de la oferta del mismo servicio identifica ${cat.length} recinto${cat.length>1?'s':''} en el área; su capacidad, estado y distancia no permiten atender a la población objetivo, lo que justifica la intervención.`);
 return p.join('\n\n')}
document.addEventListener('click',e=>{const t=e.target.closest('#reddeis');if(!t||!cur)return;const P=projs[cur];const com=(P.claves&&P.claves.comuna)||P.meta.comuna;const d=(window.PerfilaSalud&&typeof DCDATA!=='undefined')?PerfilaSalud.redDeis(DCDATA,com):[];
 if(!d.length){let m=t.parentNode.querySelector('.altmsg');if(!m){m=document.createElement('span');m.className='st altmsg';m.style.color='var(--bad)';t.parentNode.appendChild(m)}m.textContent=com?'El DEIS no registra SAPU, SAR ni SUR con atenciones en '+com+'.':'Elige primero la comuna.';return}
 P.diag.red=d;P.diag.redDeis=2025;P.edit=P.edit||{};P.edit['diag.red']=Date.now();touch();pintaSec($('sec'))});
document.addEventListener('click',e=>{const t=e.target.closest('[data-altcalc],#inflcalc');if(!t||!cur)return;const P=projs[cur];let k,val='';
 if(t.id==='inflcalc'){k='diag.influencia';P.diag=P.diag||{};val=inflGenCalc(P)}
 else{k=t.dataset.altcalc;val=k==='g.altJust'?PerfilaAg.altJustGen(P):PerfilaAg.altJustSar(P);if(!val){let m=t.parentNode.querySelector('.altmsg');if(!m){m=document.createElement('span');m.className='st altmsg';m.style.color='var(--bad)';t.parentNode.appendChild(m)}m.textContent='Faltan los costos de al menos dos alternativas para calcular la comparación.';return}}
 const ks=k.split('.');let o=P;ks.slice(0,-1).forEach(z=>{o[z]=o[z]||{};o=o[z]});o[ks[ks.length-1]]=val;P.edit=P.edit||{};P.edit[k]=Date.now();if(P.redactado)delete P.redactado[k];touch();pintaSec($('sec'));setTimeout(()=>focoCampo(k),30)});

// ---------- Cronograma: plazo en días corridos y avance por estado de pago (lo usa el motor Core) ----------
function cronoCard(P){P.crono=P.crono||{};const c=P.crono,d=num(c.dias),m=d?Math.ceil(d/30):0,ep=String(c.ep||'').split(/[;\s]+/).filter(Boolean).map(num),s=ep.reduce((a,b)=>a+b,0);
 const est=!m?'':!ep.length?`Sin avance por mes: el monto se reparte parejo en ${m} estados de pago.`:ep.length===m&&Math.abs(s-100)<0.01?`${m} estados de pago que suman 100 %.`:`Ingresaste ${ep.length} porcentaje${ep.length>1?'s':''} que suman ${s.toLocaleString('es-CL')} %; con ${d} días van ${m} meses de obra que sumen 100 %. Si no calza, se reparte parejo.`;
 let aj='';try{const PC=window.PerfilaCore;if(PC&&d&&(P.gantt||[]).length){const R=PC.calcularCronograma({plazo_dias:d,actividades:P.gantt.map(g=>({actividad:String(g[0]||''),mes_inicio:num(g[1]),mes_termino:num(g[2])}))},1);if(R.ajustado)aj=`<div class="alert" style="margin:10px 0 0">La carta Gantt no calza con ${d} días corridos (${m} meses de obra). En el documento se ajusta sola; <button type="button" class="btn sm sec" id="ganttaj">Ajustar la carta Gantt aquí</button></div>`}}catch(e){}
 return card('Plazo y estados de pago',`${aj}<div class="grid">${F('crono.inicio','Mes 1 de la carta Gantt',{ph:'AAAA-MM, ej.: 2027-03',h:'Normalmente el inicio de la licitación'})}${F('crono.dias','Plazo de ejecución de las obras',{n:'días corridos'})}${F('crono.ep','Avance físico de cada mes de obra (%)',{ph:'Ej.: 20 30 30 20',h:'Un porcentaje por mes, separados por espacio. En blanco se reparte parejo.'})}</div>${est?`<p class="h" style="margin:8px 0 0">${esc(est)}</p>`:''}`,'Con esto el informe completo arma la carta Gantt con fechas y el flujo de estados de pago, que cuadra al peso con el presupuesto.')}

document.addEventListener('click',e=>{const t=e.target.closest('#ganttaj');if(!t||!cur)return;const P=projs[cur],d=num((P.crono||{}).dias),PC=window.PerfilaCore;if(!PC||!d)return;
 const R=PC.calcularCronograma({plazo_dias:d,actividades:P.gantt.map(g=>({actividad:String(g[0]||''),mes_inicio:num(g[1]),mes_termino:num(g[2])}))},1);P.gantt=R.actividades.map(a=>[a.actividad,a.mes_inicio,a.mes_termino]);markEdit(P,'gantt');touch();rerenderSec()});
// ---------- Detalle por partida del menor a 5.000 UTM (el motor lo usa para el presupuesto y la regla del 50 % deportivo) ----------
const CAT_PART=[['obras_civiles','Obras civiles'],['equipamiento','Equipamiento'],['equipos','Equipos'],['asesorias','Consultorías e ITO'],['gastos_administrativos','Gastos administrativos'],['otros','Otros']];
function partidasS31Card(P){NEWROW['g.partidas']=()=>PerfilaPtsUI.nueva(projs[cur],['','obras_civiles',0,'no']);const g=P.g;g.partidas=g.partidas||[];const a=g.alts[0]||{},inv=['obra','eqm','eq','otros','ter'].reduce((t,k)=>t+num(a[k]),0),sum=g.partidas.reduce((t,r)=>t+num(r[2]),0);
 const st=!g.partidas.length?'':Math.abs(sum-inv)<=1?`<span class="tag ok">Cuadra</span> El detalle suma $${fmt(sum)}, igual que la alternativa 1.`:`<span class="tag error">No cuadra</span> El detalle suma $${fmt(sum)} y la alternativa 1 $${fmt(inv)} (diferencia $${fmt(sum-inv)}).`;
 return card('Presupuesto por partida de la alternativa 1',pptoSubir(P)+PerfilaPtsUI.chips(P)+TB('g.partidas',[{t:'Partida',w:240},{t:'Categoría',sel:CAT_PART},{t:'Monto final con IVA ($)',n:1},{t:'¿Enfoque deportivo?',sel:[['no','No'],['si','Sí']]}].concat(PerfilaPtsUI.columna(P)),{oculta:PerfilaPtsUI.oculta(P)})+`<div id="live-resg">${resGen(P)}</div>`+(st?`<p class="h" style="margin:8px 0 0">${st}</p>`:'')+(g.partidas.length?`<button type="button" class="btn sec sm" id="partalt" style="margin-top:8px">Pasar los totales por categoría a la alternativa 1</button>`:''),'Opcional. Sube el presupuesto o copia las partidas con su monto final (gastos generales, utilidades e IVA incluidos). El informe completo las usa tal cual.')}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||t.id!=='partalt'||!cur)return;const P=projs[cur],g=P.g,a=g.alts[0];if(!a)return;
 const s=k=>Math.round((g.partidas||[]).filter(r=>r[1]===k).reduce((x,r)=>x+num(r[2]),0));
 a.obra=s('obras_civiles')+s('asesorias');a.eqm=s('equipamiento');a.eq=s('equipos');a.otros=s('gastos_administrativos')+s('otros');
 ['obra','eqm','eq','otros'].forEach(k=>markEdit(P,'g.alts.0.'+k));touch();pintaSec($('sec'))});

// ---------- Informe completo con el motor Core (usa IA) ----------
let INFRUN=false;
function informeCard(P){if(typeof PerfilaInforme==='undefined'||!PerfilaInforme.soporta(P))return '';const u=P.informeCore;
 return card('Informe completo con el motor (usa IA)',`<p class="st" style="margin:0 0 10px">El motor cierra primero todas las cifras sin IA (presupuesto por partida, operación y mantención, evaluación a precios sociales, carta Gantt y estados de pago). Después la IA redacta los capítulos en paralelo copiando esas cifras, y se descargan el Word y un Excel con las mismas cifras y fórmulas. Son 4 llamadas a la IA y tarda 1 a 2 minutos.</p>
 <div class="row" style="margin:0"><button class="btn" type="button" id="infcore"${INFRUN?' disabled':''}>Generar informe completo (usa IA)</button><span class="st" id="inf-st" role="status" aria-live="polite">${u?`Último: ${new Date(u.fecha).toLocaleString('es-CL')} · ${u.segundos} s · ${u.completar} datos por completar en el Word${u.hallazgos&&u.hallazgos.length?' · '+u.hallazgos.length+' observaciones del revisor':''}.`:''}</span></div><div id="inf-err"></div>`,'Sin IA: la descarga habitual del Word de arriba no gasta créditos.')}
const sinCodigo=m=>String(m).replace(/^\[[^\]]+\]\s*/,'');
document.addEventListener('click',async e=>{const t=e.target.closest('button');if(!t||t.id!=='infcore'||!cur||INFRUN)return;const P=projs[cur];
 INFRUN=true;t.disabled=true;$('inf-err').innerHTML='';
 try{const r=await PerfilaInforme.generar(P,m=>{const s=$('inf-st');if(s)s.textContent=m});touch();
  const s=$('inf-st');if(s)s.textContent=`Listo: se descargaron el Word y el Excel. Quedan ${r.pend} datos por completar en el Word${r.ens.revision&&!r.ens.revision.aprobado?' y el revisor dejó observaciones':''}.`}
 catch(err){const s=$('inf-st'),x=$('inf-err');if(s)s.textContent='No se pudo generar: '+(err&&err.message||err);if(x&&err&&err.errores&&err.errores.length)x.innerHTML=`<ul class="obs" style="margin-top:8px">${err.errores.map(m=>`<li class="error"><span>${esc(sinCodigo(m))}</span></li>`).join('')}</ul>`}
 INFRUN=false;const b=$('infcore');if(b)b.disabled=false});

// ---------- Subir el presupuesto (Excel sin IA, PDF con IA) y llenar las partidas ----------
function pptoSubir(P){const u=P&&P.pptoFuente;return `<div class="alert" style="margin:0 0 12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center"><div style="flex:1;min-width:240px"><b>¿Ya tienes el presupuesto del proyecto?</b><br><span class="st">Súbelo y Perfila llena las partidas y calcula el total. Excel o CSV: sin IA. PDF: lo lee la IA (usa créditos).</span></div>
 <label class="btn sec sm" style="cursor:pointer">Subir Excel o PDF<input type="file" id="ppto-file" accept=".xlsx,.xls,.csv,.pdf" style="display:none"></label><div id="ppto-st" class="st" role="status" aria-live="polite" style="flex-basis:100%">${u?esc(`Última carga: ${u.archivo}${u.ia?" (leído con IA)":""} · ${u.resumen}.`):""}</div>${pptoControl(P)}</div>`}
// Resultado del control de sumas y de la ortografía del archivo que se subió. Los montos nunca se cambian.
function pptoControl(P){const D=(P&&P.pptoDet)||{},A=D.aud;if(!A)return '';const o=num(D.orto);
 return `<div class="st" style="flex-basis:100%">${A.length?`<b>${A.length===1?'Hay 1 descuadre':`Hay ${A.length} descuadres`} en el archivo.</b> Corrígelo en tu Excel y vuelve a subirlo.<ul class="obs" style="margin-top:6px">${A.slice(0,12).map(t=>`<li class="aviso">${ic('alert')}<span>${esc(t)}</span></li>`).join('')}</ul>${A.length>12?`<p>Y ${A.length-12} más.</p>`:''}`:'Control de sumas: cada partida y cada subtotal cuadran.'}${o?` Se corrigió la ortografía de ${o} ${o===1?'partida':'partidas'}, sin tocar cantidades, precios ni totales.`:''}</div>`}
document.addEventListener('change',async e=>{const inp=e.target;if(!inp||inp.id!=='ppto-file'||!cur)return;const f=inp.files&&inp.files[0];if(!f)return;const P=projs[cur],st=$('ppto-st');
 const pdf=/\.pdf$/i.test(f.name);const hay=(P.v&&((P.v.partidas||[]).length||(P.v.items||[]).length))||(P.g&&(P.g.partidas||[]).length);
 if(hay&&!confirm('Las partidas que ya ingresaste se reemplazarán por las del archivo. ¿Continuar?')){inp.value='';return}
 st.textContent=pdf?'Leyendo el PDF con IA…':'Leyendo el Excel…';
 try{const sm=pdf?(iaDe(P)||await window.claude?.use('sample')):null;
  const R=await PerfilaPpto.leerArchivo(f,P,sm);const r=PerfilaPpto.aplicar(P,R);markEdit(P,r.destino);if(P.v&&r.destino==='v.partidas')markEdit(P,'v.gg');else['obra','eqm','eq','otros'].forEach(k=>markEdit(P,'g.alts.0.'+k));
  P.pptoFuente={archivo:f.name,fecha:new Date().toISOString(),ia:pdf,resumen:PerfilaPpto.resumen(R)};touch();pintaSec($('sec'));
  if(P.pptoDet)P.pptoDet.archivo=f.name;const s2=$('ppto-st');if(s2)s2.textContent='Listo: '+PerfilaPpto.resumen(R)+'. Revisa la tabla'+(r.destino==='g.partidas'?', sobre todo la categoría y el enfoque deportivo.':'.')}
 catch(err){const s2=$('ppto-st');if(s2)s2.textContent='No se pudo leer: '+(err&&err.message||err)}
 inp.value=''});

// ---------- Planos y fotografías (van al Word como figuras, sin IA) ----------
const IMG_MAX=6;
function fotosCard(P){const L=P.imgs||[];return card('Planos y fotografías',`<p class="st" style="margin:0 0 10px">Sube el plano de emplazamiento, una vista aérea del terreno o fotos del estado actual. Van al Word como figuras en "Localización y terreno". Escribe el título de cada una. Hasta ${IMG_MAX} imágenes.</p>
 ${L.length?`<div class="row" style="gap:12px;flex-wrap:wrap;align-items:flex-start">${L.map((f,i)=>`<figure style="margin:0;width:200px"><img src="${f.src}" alt="${esc(f.t||'')}" style="width:200px;height:130px;object-fit:cover;border-radius:8px;border:1px solid var(--border-subtle)"><input type="text" data-imgt="${i}" value="${esc(f.t||'')}" aria-label="Título de la imagen ${i+1}" style="width:100%;margin-top:6px"><button type="button" class="btn ghost sm" data-imgdel="${i}" style="margin-top:4px">Quitar</button></figure>`).join('')}</div>`:''}
 ${L.length<IMG_MAX?`<label class="btn sec sm" style="cursor:pointer;margin-top:10px">Subir imagen<input type="file" id="img-file" accept="image/png,image/jpeg,image/webp" multiple style="display:none"></label>`:''}<span id="img-st" class="st" role="status" aria-live="polite" style="margin-left:8px"></span>`,'Opcional. No usa IA. Las imágenes se achican a 1.400 px para que el proyecto no pese.')}
function imgTitulo(n){n=String(n||'').toLowerCase();return /plano|emplaz|layout|planta/.test(n)?'Plano de emplazamiento del proyecto':/aere|aére|satel|google|dron|drone/.test(n)?'Vista aérea del terreno':/ubica/.test(n)?'Plano de ubicación':'Situación actual del terreno'}
function imgReducir(file){return new Promise((ok,ko)=>{const r=new FileReader();r.onerror=ko;r.onload=()=>{const im=new Image();im.onerror=()=>ko(new Error('No se pudo leer la imagen'));im.onload=()=>{const k=Math.min(1,1400/Math.max(im.width,im.height)),w=Math.round(im.width*k),h=Math.round(im.height*k),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);ok({src:c.toDataURL('image/jpeg',0.78),w,h})};im.src=r.result};r.readAsDataURL(file)})}
document.addEventListener('change',async e=>{const inp=e.target;if(!inp||inp.id!=='img-file'||!cur)return;const P=projs[cur],st=$('img-st');P.imgs=P.imgs||[];
 const fs=[...(inp.files||[])].slice(0,IMG_MAX-P.imgs.length);if(st)st.textContent='Procesando…';
 try{for(const f of fs){const r=await imgReducir(f);P.imgs.push({t:imgTitulo(f.name),src:r.src,w:r.w,h:r.h,archivo:f.name})}markEdit(P,'imgs');touch();pintaSec($('sec'))}
 catch(err){const s2=$('img-st');if(s2)s2.textContent='No se pudo leer: '+(err&&err.message||err)}inp.value=''});
document.addEventListener('input',e=>{const el=e.target;if(!el||el.dataset.imgt==null||!cur)return;const P=projs[cur],f=(P.imgs||[])[+el.dataset.imgt];if(f){f.t=el.value;touch()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-imgdel]');if(!b||!cur)return;const P=projs[cur];(P.imgs||[]).splice(+b.dataset.imgdel,1);touch();pintaSec($('sec'))});
