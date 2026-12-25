/* Perfila · estructura de la interfaz ("sala de control").
   Barra superior, lista de capítulos, los 5 pasos, panel de auditoría, buscador Ctrl+K y tema oscuro/claro.
   Solo dibuja: los datos y cálculos salen de los motores (gen, gen2, gen3, s31), de agentes.js y de las funciones de appflow/appgen.
   Se carga después de appflow.js y antes del script principal; usa en ejecución sus globales (projs, cur, tab, SECS, G, F, card, esc, fmt, num…). */
let VISTA='',RCAP=0; // VISTA 'r' = paso 4 (redacción), 'o' = Observaciones GORE (obsui.js); RCAP = capítulo abierto en el paso 4
window.PerfilaShell=(function(){
'use strict';
const el=id=>document.getElementById(id);
const u1=x=>(Math.round(num(x)*10)/10).toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1});
const n0=x=>Math.round(num(x)).toLocaleString('es-CL');
const pesos=x=>'$'+n0(x);
const dos=n=>String(n).padStart(2,'0');
const P_=()=>cur&&projs[cur]||null;
const esV=P=>PerfilaV.esVia(P),esG=P=>!esV(P)&&PerfilaG2.esGen(P);
const conTipo=P=>!!(P&&P.claves&&P.claves.tipo);
const ruta=x=>'#p/'+cur+'/'+x;
const kind=P=>((PerfilaV.tipo((P.v||{}).tip)||{}).kind)||'';

/* ---------- tema ---------- */
const LST='perfila.tema';
// El cambio es inmediato: se apagan las transiciones de los componentes mientras el navegador aplica los colores nuevos.
function tema(t,anima){const r=document.documentElement;if(anima)r.classList.add('temando');r.dataset.theme=t;
 if(anima)requestAnimationFrame(()=>requestAnimationFrame(()=>r.classList.remove('temando')));
 try{localStorage.setItem(LST,t)}catch(e){}const b=el('tb-tema');if(b){const s=t==='dark'?'Cambiar a tema claro':'Cambiar a tema oscuro';b.title=s;b.setAttribute('aria-label',s)}}
const temaHoy=()=>document.documentElement.dataset.theme||'dark';

/* ---------- pasos y capítulos según la vía ---------- */
const PASOS=['Territorio','Catastro y Diagnóstico','Alternativas y Presupuesto','Redacción IA','Exportar DOCX'];
// Secciones del formulario (SECS) que reúne cada paso y cuál es su pantalla principal.
function fases(P){useP(P);const n=SECS.length-1;
 const m=esV(P)?[[0],[1],[2,3,4,5],[],[n]]:esG(P)?[[0],[1,2,3,4],[5,6,7],[],[n]]:[[0],[1,2,3,4],[5,6,7,8],[],[n]];
 const pr=esV(P)?[0,1,3,null,n]:esG(P)?[0,4,5,null,n]:[0,2,6,null,n];
 return PASOS.map((t,i)=>({n:i+1,t:i===1&&P.v&&P.v.via==='f8'?'Diagnóstico':i===2&&esV(P)&&!PerfilaV.conAlts(kind(P))&&kind(P)!=='anf'?'Presupuesto':t,secs:m[i],pr:pr[i]}))}
function faseAct(P){if(VISTA==='o')return -1;if(VISTA==='r')return 3;const f=fases(P).findIndex(x=>x.secs.includes(tab));return f<0?0:f}
const finDatos=P=>pasoDe(P)>=SECS.length-1;
function faseAbierta(P,i){const f=fases(P)[i],p=pasoDe(P);if(!conTipo(P))return i===0;return i===3?finDatos(P):f.secs[0]<=p}
function faseRuta(P,i){const f=fases(P)[i],p=pasoDe(P);if(i===3)return ruta('r');return ruta(f.pr<=p?f.pr:Math.min(p,f.secs[f.secs.length-1]))}
// Capítulos reales del Word de cada vía: título, sección donde están sus datos, textos editables y observaciones que le tocan.
function capitulos(P){useP(P);const c=(t,sec,k,caps,nota)=>({t,sec,k:k||[],caps:caps||[],nota:nota||''});let L=[];
 if(esV(P)){const k=kind(P),v=P.v,f8=v.via==='f8',alt=PerfilaV.conAlts(k),salud=temaDeP(P)==='salud';
  L=[c('Identificación',0,['meta.nombre'],[0]),c('Antecedentes del territorio',0,[],[],'Se escribe solo con la base comunal: población, pobreza, vivienda y mapas de la comuna.')];
  if(salud)L.push(c('Antecedentes sanitarios',0,[],[],'Sale de los registros FONASA y DEIS de la comuna, si existen.'));
  L.push(c('Fundamentación',1,[],[],'Se arma con la Estrategia Regional, el PLADECO y el marco normativo que elegiste en el paso 2.'),
   c('Diagnóstico',1,['v.situacion','problema.central','problema.causas','problema.efectos'].concat(f8?[]:['v.benefJust'],['v.justificacion']),[1]),
   c(k==='f8'?'Objetivos y actividades':'Objetivos y descripción',2,['objetivos.general','objetivos.especificos'].concat(f8?['v.descripcion','v.difusionTxt']:['v.descripcion'],k!=='anf'&&k!=='estudio'&&!f8?['v.terrenoTxt']:[]),[2]));
  if(k==='anf')L.push(c('Evaluación de alternativas de compra',2,[],[],'Compara las cotizaciones con VAC o CAE. Las cifras salen de la tabla de cotizaciones.'));
  if(k==='cons'||k==='vial')L.push(c('Pertinencia de la conservación',2,[],[],'Verifica que la conservación cueste 30% o menos que reponer el activo.'));
  if(alt)L.push(c('Análisis de alternativas',3,['v.alt1.desc','v.alt2.desc','v.altJust'],[]));
  L.push(c('Presupuesto',3,[],[3],'Las tablas salen del presupuesto por partida o por ítem. No lleva texto que editar.'),c('Cronograma',4,[],k==='f8'||k==='estudio'?[4]:[],'Sale de la carta Gantt del paso 3.'));
  if(!f8&&k!=='estudio')L.push(c('Operación y mantención',4,['v.mantTxt'],[4]));
  L.push(c('Conclusión',3,[],[],'Se escribe sola con el monto, los beneficiarios y la alternativa elegida, para que siempre concuerde con las tablas.'))}
 else if(esG(P)){L=[c('Identificación',0,['meta.nombre'],[0]),c('Orientaciones sectoriales',1,['textos.politica','textos.alcance'],[1]),c('Objetivos',1,['objetivos.general','objetivos.especificos'],[2]),c('Antecedentes comunales',2,[],[3],'Se escribe solo con la base comunal: población, pobreza, vivienda, plan regulador y mapas.')];
  if(temaDeP(P)==='salud')L.push(c('Antecedentes sanitarios',2,[],[],'Sale de los registros FONASA y DEIS de la comuna.'));
  L.push(c('Identificación del problema',3,['problema.central','problema.causas','problema.efectos'],[4]),c('Área de influencia y población',4,['diag.influencia'],[5]),c('Oferta, demanda y déficit',4,['g.ofertaDesc','g.demandaDesc'],[6]),
   c('Alternativas de solución',5,['g.situacionBase','g.terreno'].concat((P.g.alts||[]).map((a,j)=>'g.alts.'+j+'.desc')),[7]),c('Evaluación social',5,[],[8],'VAC, CAE e indicadores a precios sociales, calculados por el motor.'),c('Justificación de la alternativa',5,['g.altJust'],[]),
   c('Presupuesto y cronograma',6,[],[9],'Las tablas salen de la inversión por componente, las partidas y la carta Gantt.'),c('Operación y sostenibilidad',7,['g.gestion','g.finOp'],[10]),c('Resumen de la alternativa',5,[],[],'Ficha con las cifras de la alternativa seleccionada.'),c('Conclusiones',5,[],[],'Se escriben solas con las mismas cifras de las tablas, para que siempre concuerden.'))}
 else L=[c('Presentación',1,['textos.politica','textos.alcance'],[0,1]),c('Objetivos',1,['objetivos.general','objetivos.especificos'],[2]),c('Área de estudio',2,['diag.influencia'],[3]),c('Antecedentes comunales',2,[],[],'Se escribe solo con la base comunal.'),c('Salud pública y eficiencia',2,[],[],'Marco sectorial MINSAL. No lleva texto que editar.'),c('Red de urgencia de la comuna',2,[],[],'Sale de las atenciones DEIS por establecimiento.'),
  c('Identificación del problema',3,['problema.central','problema.causas','problema.efectos'],[4]),c('Oferta actual y proyectada',2,['textos.oferta'],[]),c('Estimación de la demanda',4,[],[5],'Proyección a 10 años con la población objetivo y la tasa de consultas.'),c('Infraestructura',5,['proyecto.rrhh'],[6]),c('Proyecto definitivo',5,['textos.alternativaBase','textos.localizacion'],[7]),
  c('Presupuesto',6,[],[8],'Las tablas salen de los ítems de inversión.'),c('Carta Gantt',7,[],[9],'Sale de la carta Gantt del paso 3.'),c('Costos',6,[],[10],'Operación y mantención a precios de mercado y sociales.'),c('Evaluación social',6,['textos.altJust'],[11,12]),c('Conclusiones',6,[],[],'Se escriben solas con las mismas cifras de las tablas, para que siempre concuerden.')];
 L.forEach((x,i)=>x.n=i+1);return L}
const valor=(P,k)=>{const v=get(P,k);return Array.isArray(v)?v.join('\n'):String(v==null?'':v)};
const etiquetas=P=>{const L={'objetivos.especificos':'Objetivos específicos','diag.influencia':'Área de influencia','proyecto.rrhh':'Recursos humanos adicionales'};try{PerfilaAg.campos(P).concat(PerfilaAg.altCampos(P)).forEach(([k,t])=>L[k]=t)}catch(e){}return L};
const opcional=k=>/^v\.alt\d\.desc$|^proyecto\.rrhh$|^diag\.influencia$/.test(k);
// Estado de cada capítulo: ok (validado), av (con observaciones), pe (pendiente). El activo se marca aparte.
function estados(P,E){const p=pasoDe(P),tip=conTipo(P);return capitulos(P).map(c=>{let s='ok';const vac=c.k.filter(k=>!opcional(k)&&!valor(P,k).trim());
 const obs=E.obs.filter(o=>c.caps.includes(o.cap)),kq=E.kq[c.sec]||0;
 if(!tip||c.sec>p)s='pe';else if(vac.length&&vac.length===c.k.filter(k=>!opcional(k)).length&&!obs.length&&!kq)s='pe';else if(vac.length||obs.length||(kq&&c.caps.length))s='av';
 return Object.assign(c,{s,vac,obs})})}
// Todo lo que muestran la barra, los capítulos y el panel sale de esta lectura del estado del proyecto.
function lee(P){useP(P);let C=null,obs=[],aud=null;const kq={};try{C=G.calc(P)}catch(e){}try{obs=G.observaciones(P,C)}catch(e){}
 for(let i=0;i<SECS.length-1;i++){try{kq[i]=kqErr(P,i).length}catch(e){kq[i]=0}}
 if(conTipo(P)&&typeof PerfilaAg!=='undefined'){try{aud=PerfilaAg.auditar(P,G)}catch(e){console.warn('auditar',e)}}
 return {C,obs,kq,aud,bloqueo:eligBloqueo(P)}}
function utmDe(P,C){try{if(PerfilaS31.es(P)){const R=PerfilaS31.calc(P);return {v:R.utmMonto,tope:R.tope/R.utm,m:R.monto}}
  if(esV(P)){if(P.v.via==='f8')return {pesos:1,v:C.monto,tope:num(P.v.montoMax),m:C.monto};return {v:C.totUTM,tope:P.v.via==='fril'?num(P.v.umbralUTM):0,m:C.monto}}
  const utm=num(PerfilaS31.reglas(P).utm)||69751,m=esG(P)?((C.alts||[])[C.best]||{}).invM:C.invTotal;return {v:num(m)/utm,tope:0,m:num(m)}}catch(e){return {v:0,tope:0,m:0}}}
const utmTx=U=>U.pesos?`<b>${pesos(U.v)}</b>${U.tope?' / '+pesos(U.tope):''}`:`<b>${u1(U.v)}</b>${U.tope?' / '+n0(U.tope):''} UTM`;

/* ---------- barra superior ---------- */
function barra(P,E){const s=el('shell');s.classList.toggle('proy',!!P);el('tb-utm').hidden=el('tb-exp').hidden=el('tb-insp').hidden=!P;
 if(!P){const h=location.hash,t={'#catalogo':'Catálogo de iniciativas','#admin':'Panel de agentes','#perfil':'Mi perfil','#usuarios':'Usuarios','#adm-ia':'Uso de IA','#adm-planes':'Planes','#adm-sol':'Solicitudes'}[h.split('/')[0]]||'Inicio';
  el('tb-path').innerHTML=`<span class="sep">/</span><span class="t">${esc(t)}</span>`;return}
 const muni=P.meta.institucion||(P.claves&&P.claves.institucion)||P.meta.comuna||(P.claves&&P.claves.comuna)||'Institución por definir',idi=PerfilaCoh.bip(P.meta.idi);
 const et=esG(P)?PerfilaG2.etapaNom(P.g.etapa):P.meta.etapa||'Ejecución';
 el('tb-path').innerHTML=`<span class="sep">/</span><span class="m" title="${esc(muni)}">${esc(muni)}</span><span class="sep">/</span><span class="t" title="${esc(P.meta.nombre||'')}">${esc(P.meta.nombre||'Nueva postulación')}</span>${idi?`<span class="bdg">BIP <b>${esc(idi)}</b></span>`:'<span class="bdg av">BIP pendiente</span>'}${conTipo(P)?`<span class="bdg et">${esc(et)}</span>`:''}`;
 const U=E.C?utmDe(P,E.C):{v:0},pc=U.tope?Math.min(100,U.v/U.tope*100):0,mal=U.tope&&(U.pesos?U.v>U.tope:PerfilaS31.es(P)?U.v>=U.tope:U.v>U.tope);
 el('tb-utm').title=U.tope?`Costo del proyecto respecto del tope de la vía (${VNOM[viaV(P)]||''})`:'Costo del proyecto. Esta vía no tiene tope en UTM.';
 el('tb-utm').innerHTML=`<span>${utmTx(U)}</span><span class="bar" aria-hidden="true"><i style="width:${U.tope?pc:0}%${mal?';background:var(--danger)':pc>=90?';background:var(--warning)':''}"></i></span>`;
 sincroExp()}
function sincroExp(){const b=el('tb-exp'),d=el('dl');if(!b)return;const oc=!!(d&&d.disabled);b.disabled=oc;b.querySelector('span').textContent=oc?'Generando…':'Exportar DOCX'}

/* ---------- capítulos (izquierda) ---------- */
// Acceso a Observaciones GORE, aparte de los 5 pasos. El contador son las observaciones sin aprobar de la última ronda.
function postPostula(P){const n=el('postn');if(!n)return;if(!P||!conTipo(P)){n.innerHTML='';return}const c=PerfilaObs.pendientes(P);
 n.innerHTML=`<h3>Post-postulación</h3><a class="navl${VISTA==='o'?' on':''}" href="${ruta('o')}"${VISTA==='o'?' aria-current="page"':''}>${ic('file')}<span>Observaciones GORE</span>${c?`<b class="cta num" aria-label="${c} sin aprobar">${c}</b>`:''}</a>`}
function lateral(P,E){postPostula(P);const box=el('caps');if(!box)return;if(!P){box.innerHTML='';el('capsf').innerHTML='';return}
 if(!conTipo(P)){box.innerHTML='<h3>Capítulos del estudio</h3><p class="st" style="padding:0 10px">Elige la comuna, el fondo y la tipología. La lista de capítulos se adapta a la vía.</p>';el('capsf').innerHTML='';return}
 const L=estados(P,E),p=pasoDe(P),fin=finDatos(P),ok=L.filter(c=>c.s==='ok').length,err=E.aud?E.aud.errores:0;
 const act=c=>VISTA==='o'?false:VISTA==='r'?c.n===RCAP:c.n===(capDeSec(P,tab)||{}).n&&tab<SECS.length-1;
 const nom={ok:'completo',av:'con observaciones',pe:'pendiente'};
 box.innerHTML=`<h3>Capítulos del estudio</h3><ol>${L.map(c=>{const a=act(c),bl=c.sec>p;return `<li><a ${bl?'aria-disabled="true" title="Completa los pasos anteriores"':`href="${VISTA==='r'||fin&&tab===SECS.length-1?ruta('r/'+c.n):ruta(c.sec)}"`} class="${a?'on':''}"${a&&VISTA==='r'?' aria-current="page"':''}><span class="nn">${dos(c.n)}</span><span class="tt">${esc(c.t)}</span><span class="dot ${a?'act':c.s}" title="${a?'En edición, '+nom[c.s]:nom[c.s]}"></span></a></li>`}).join('')}</ol>`;
 el('capsf').innerHTML=`<b>${ok}/${L.length}</b> secciones completas · <b${err?' style="color:var(--bad)"':''}>${err}</b> error${err===1?'':'es'} crítico${err===1?'':'s'}`}

/* ---------- encabezado del lienzo ---------- */
function pasosHTML(P){const F=fases(P),a=faseAct(P);return `<nav class="stp" aria-label="Pasos de la formulación">${F.map((f,i)=>{const ab=faseAbierta(P,i),ok=ab&&i<a||(i<a);return `${i?'<hr>':''}<a ${ab?`href="${faseRuta(P,i)}"`:'aria-disabled="true" title="Completa los pasos anteriores"'} class="${i===a?'on':ok?'ok':''}"${i===a?' aria-current="step"':''}><i>${dos(f.n)}</i>${esc(f.t)}</a>`}).join('')}</nav>`}
const TEMAC={deporte:'RECINTOS DEPORTIVOS',espacio:'PLAZAS Y ÁREAS VERDES',comunitario:'SEDES Y RECINTOS COMUNITARIOS',alumbrado:'ALUMBRADO EXISTENTE',vial:'VÍAS DEL SECTOR',peatonal:'VEREDAS Y ACERAS',seguridad:'MEDIOS DE SEGURIDAD',agua:'SISTEMAS DE AGUA Y SANEAMIENTO',salud:'ESTABLECIMIENTOS DE SALUD',educacion:'ESTABLECIMIENTOS EDUCACIONALES',cultura:'ESPACIOS CULTURALES',anf:'ACTIVOS EXISTENTES'};
function capDeSec(P,i){const L=capitulos(P),M=i===fases(P)[1].pr?/^(Diagnóstico|Oferta)/:null;return (M&&L.find(c=>c.sec===i&&M.test(c.t)))||L.find(c=>c.sec===i)}
function encabezado(P){if(VISTA==='o')return PerfilaObsUI.encabezado(P);const F=fases(P),a=faseAct(P),f=F[a],n=SECS.length;let k='',t='',d='';
 if(VISTA==='r'){const c=capAct(P);k=`Paso 4 · Capítulo ${c.n} de ${capitulos(P).length}`;t=`${c.n}. ${c.t}`;d=''}
 else if(tab===n-1){k='Paso 5';t='Paso 05: Preflight de Admisibilidad GORE, Carpeta BIP y Exportación Final'}
 else{const S=SECS[tab],c=conTipo(P)?capDeSec(P,tab):null,num2=c?dos(tab===0?1:c.n)+'_':'';
  k=`Paso ${f.n}${f.secs.length>1?` · sección ${f.secs.indexOf(tab)+1} de ${f.secs.length}`:''}`;
  if(tab===0){t='01_IDENTIFICACIÓN Y DELIMITACIÓN TERRITORIAL';d='Marca dónde está el proyecto y a quién atiende. Con eso se completan el lugar, la población y el área de influencia.'}
  else if(tab===F[1].pr){t=`${num2}DIAGNÓSTICO: CATASTRO DE ${TEMAC[temaDeP(P)]||'LA OFERTA EXISTENTE'}`;d='La oferta del mismo servicio que ya existe en el entorno define la brecha que justifica el proyecto.'}
  else if(tab===F[2].pr){const alt=!esV(P)||PerfilaV.conAlts(kind(P));t=`${num2}${alt?'ALTERNATIVAS Y PRESUPUESTO DEL PROYECTO':kind(P)==='anf'?'PRESUPUESTO DE LA ADQUISICIÓN':kind(P)==='f8'?'PRESUPUESTO POR ÍTEM':'PRESUPUESTO DEL ESTUDIO'}`;d=alt?'Perfila selecciona la alternativa más costo-eficiente con las cifras que ingreses abajo.':''}
  else t=num2+S.t.toUpperCase()}
 const sub=f.secs.length>1&&conTipo(P)?`<nav class="subt" id="subt" aria-label="Secciones del paso">${f.secs.map(i=>{const bl=i>pasoDe(P);return `<a ${bl?'aria-disabled="true" title="Completa las secciones anteriores con Siguiente"':`href="${ruta(i)}"`} class="${i===tab?'on':''}"${i===tab?' aria-current="page"':''}>${esc(SECS[i].t)}${bl?ic('lock'):''}</a>`}).join('')}</nav>`:'';
 return `${sub}<header class="lz-h"><span class="lz-k">${esc(k)}</span><h1>${esc(t)}</h1>${d?`<p>${esc(d)}</p>`:''}</header>`}

/* ---------- vista completa del proyecto ---------- */
function vista(P){return VISTA==='o'?PerfilaObsUI.vista(P):VISTA==='r'?redaccion(P):sec(tab)}
function pinta(P){useP(P);const n=SECS.length;let pie='';
 if(VISTA==='o')pie='';else if(VISTA==='r'){const L=capitulos(P),c=capAct(P),a=L[c.n-2],s=L[c.n];pie=(a?`<a class="btn ghost" href="${ruta('r/'+a.n)}">${ic('left')} ${esc(a.t)}</a>`:'<span></span>')+(s?`<a class="btn sec" href="${ruta('r/'+s.n)}">${esc(s.t)} ${ic('right')}</a>`:`<a class="btn" href="${ruta(n-1)}">Proceder al Paso 5 ${ic('right')}</a>`)}
 else{const at=tab===n-1?ruta('r'):tab>0?ruta(tab-1):'';pie=(at?`<a class="btn ghost" href="${at}">${ic('left')} Atrás</a>`:'<span></span>')+(tab<n-1&&conTipo(P)?`<button class="btn sec" type="button" data-next="${tab}">Siguiente: ${esc(tab===n-2?'Redacción IA':SECS[tab+1].t)} ${ic('right')}</button>`:'')}
 el('main').innerHTML=`${pasosHTML(P)}<div class="lz">${encabezado(P)}<div id="sec">${vista(P)}</div><div id="bloq"></div><div class="nav2">${pie}</div></div>`;
 if(VISTA==='r')ajustaAltos();if(VISTA==='o')PerfilaObsUI.altos();refreshLive()}
let VIVO=0;
function vivo(P){clearTimeout(VIVO);const f=()=>{if(P_()!==P)return;sincOferta(P);const E=lee(P);barra(P,E);lateral(P,E);panel(P,E);bloquesVivos(P,E)};
 const a=document.activeElement;if(a&&el('sec')&&el('sec').contains(a)&&/INPUT|TEXTAREA/.test(a.tagName))VIVO=setTimeout(f,280);else f()}
function fuera(){clearTimeout(VIVO);barra(null);lateral(null);const s=el('shell');s.classList.remove('vside','vinsp')}

/* ---------- paso 1: territorio ---------- */
function mapaUV(P){return `<section class="card" aria-label="Mapa del territorio"><div class="ch"><div><h2>Mapa territorial</h2><p class="sub" style="margin:2px 0 0">Toca las unidades vecinales que atiende el proyecto. No necesitas saber su número: al pasar el mouse ves el nombre y la población.</p></div></div><div id="uv-map"><p class="st">Cargando el mapa de la comuna…</p></div><div class="mley"><span><i style="background:var(--map-on);border-color:var(--accent)"></i>Influencia directa</span><span><i style="background:var(--map-ady)"></i>Unidad vecinal adyacente</span><span id="uv-pts" style="display:contents">${PerfilaPtsUI.leyenda(P)}</span><span>Fuentes: ${esc(PerfilaTerr.UVF)}; INE, Censo 2024.</span></div><div id="uv-res" class="st" style="margin-top:6px"></div></section>`}
// Campo de población objetivo que realmente usa cada motor. En alcance comunal o regional se calcula, no se escribe.
function campoPob(P){if(esV(P))return {k:'v.benefDir',ed:1};if(P.claves&&P.claves.tipo){const a=P.claves.alcance||'inscrita';return {k:'claves.pobObj',ed:a==='inscrita'}}return {k:'demanda.pobObj',ed:1}}
function pobVal(P){const v=num(get(P,campoPob(P).k));return v||(esG(P)?num(P.g.pobObj):!esV(P)?num((P.demanda||{}).pobObj):0)}
function pobChips(P){const S=((P.claves||{}).uvInfo||[]).filter(x=>x&&x.p&&x.h),p=S.reduce((a,x)=>a+x.p,0),dc=datoCom(P.meta.comuna||(P.claves||{}).comuna),pc=(a,b)=>u1(a/b*100)+'%';
 const hog=dc&&num(dc[11])?num(dc[3])/num(dc[11]):0;let L=[];
 if(p){const s=i=>S.reduce((a,x)=>a+num(x.h[i]),0);L=[['niños (0 a 13)',pc(s(2)+s(3),p)],['personas mayores (60 o más)',pc(s(8),p)]];if(hog)L.push(['hogares, estimado','≈ '+n0(p/hog)]);L.push(['en las UV marcadas',n0(p)+' hab.'])}
 else if(dc){L=[['niños (0 a 14), comuna',pc(num(dc[5]),num(dc[3]))],['personas mayores (65 o más), comuna',pc(num(dc[4]),num(dc[3]))]];if(num(dc[11]))L.push(['hogares en la comuna',n0(dc[11])])}
 return L.map(([t,v])=>`<span class="bdg"><b>${v}</b> ${esc(t)}</span>`).join('')}
function pobF(P){const c=campoPob(P),u=esV(P)&&P.v.via==='f8'?'pers.':'hab.';return `<div class="f"><label for="pob-obj">Población objetivo</label><div class="u"><input id="pob-obj" type="text" inputmode="decimal" autocomplete="off" data-t="n" data-pobobj="${c.k}" value="${fmtIn(pobVal(P))}"${c.ed?'':' readonly'}><span>${u}</span></div><span class="h fh">${c.ed?'Es la misma cifra que usa el diagnóstico: si la cambias aquí, cambia en todo el estudio.':'Se calcula con el alcance que elegiste en el paso 2.'}</span></div>`}
const pobChipsBox=P=>`<div class="pchips" id="pob-chips">${pobChips(P)}</div>`;

/* ---------- paso 2: catastro ---------- */
const filasCat=P=>((P.ev||{}).cat||[]).map((r,i)=>({r,i})).filter(x=>x.r&&x.r.slice(0,5).some(y=>String(y||'').trim()));
const uvFila=r=>(String(r[4]||'').match(/\bUV\s+([\w-]+)/i)||[])[1]||'';
function conteo(P){const rows=filasCat(P).map(x=>x.r).filter(r=>String(r[0]||'').trim());try{return PerfilaTerr.catConteo(rows,P.claves||{})}catch(e){return {total:rows.length,dentro:null,fuera:null}}}
const ofCalc=P=>PerfilaOferta.calc(P),uOf=(P,O)=>esV(P)?O.u:uAnio(O.u);
function ofertaDe(P,C){const O=ofCalc(P);if(esV(P)){const T=C.T||{};return {v:O.aplica?O.v:num(P.v.ofertaBuena),d:num(P.v.cant),u:T.unidad||'',ok:C.kind!=='f8'&&C.kind!=='anf'&&C.kind!=='estudio',O}}
 if(esG(P))return {v:num(C.of),d:num(C.dem1),u:String((C.T||{}).unidad||'usuarios').replace(/\s+anuales?$/i,''),anual:1,ok:1,O};
 return {v:num((P.demanda||{}).produccion),d:num(C.at1),u:'atenciones',anual:1,ok:1,O}}
function pillsCat(P,C){const c=conteo(P),o=ofertaDe(P,C),q=x=>x==null?'<b class="st">sin UV</b>':`<b>${n0(x)}</b>`;
 return `<div class="pill4"><span>Total recintos entorno</span><b>${n0(c.total)}</b>${c.radio?`<small>hasta ${esc(c.radio)}</small>`:''}</div><div class="pill4"><span>En UV directa</span>${q(c.dentro)}</div><div class="pill4"><span>En UV indirecta (fuera)</span>${q(c.fuera)}</div><div class="pill4"><span>Oferta efectiva</span>${o.ok?`<b>${n0(o.v)}</b><small>${esc(o.u)}${o.anual?' al año':''}</small>${o.O.estimada?' <span class="tag aviso">Estimada</span>':''}`:'<b class="st">no aplica</b>'}</div>`}
const clsE=e=>({Bueno:'bueno',Regular:'regular',Malo:'malo','Muy malo':'malo','No existe':'malo'})[e]||'';
let CDET=null; // recinto con el detalle abierto: {id, i}
const detAb=i=>!!(CDET&&CDET.id===cur&&CDET.i===i);
// La ubicación suele traer solo la fuente y la UV: se muestra una etiqueta corta y el texto completo queda en el detalle.
function ubiCorta(r){const t=String(r[4]||'').trim(),f=/OpenStreetMap/i.test(t)?'OSM':/Overture/i.test(t)?'Overture':/MINEDUC/i.test(t)?'MINEDUC':/DEIS/i.test(t)?'DEIS':'',x=t.replace(/OpenStreetMap|Overture Maps/ig,'').replace(/\bUV\s+[\w-]+/i,'').replace(/^[;,.\s]+|[;,.\s]+$/g,'').replace(/;\s*;/g,';').trim();
 return !t?'+ Ubicación':x&&!f?x:f||'Ubicación'}
const ORG={est:['aviso','Estimado'],ver:['ok','Verificado en terreno'],'':['n','Sin dato']};
function capChip(P,i,O){const r=P.ev.cat[i],c=PerfilaOferta.cap(r),o=c?(c.o==='ver'?'ver':'est'):'',f=O.filas.find(x=>x.i===i);if(!f)return '';
 const no=o&&!f.suma&&O.modo!=='man'?(f.dup?'repetido, no se suma':!f.dir?'fuera de la UV directa, no se suma':o==='est'?'no se suma en modo conservador':''):'';
 return `<button type="button" class="tag ${ORG[o][0]}" data-capdet="${i}" aria-expanded="${detAb(i)}" title="${esc((o==='est'?(c.m?'Ingresado por ti, sin ficha de terreno':'Calculado con supuestos referenciales'):o==='ver'?'Con ficha de terreno':'Aún no se conoce su capacidad')+(no?'; '+no:''))}">${ORG[o][1]}</button>${!o&&O.est&&PerfilaOferta.tipoDe(r)?`<button type="button" class="lk" data-capest="${i}">Estimar</button>`:no?'<span class="st" aria-hidden="true">no suma</span>':''}`}
const uvChip=(P,r)=>{const uv=PerfilaOferta.uvDe(r),set=((P.claves||{}).uv||[]).map(String);return uv?`<span class="tag ${set.includes(uv)?'ok':'n'}" title="${set.includes(uv)?'Dentro del área de influencia directa':'Fuera del área de influencia directa'}">${esc(uv)}</span>`:`<span class="st">${set.length?'Fuera':'–'}</span>`};
const capTxt=(P,r,O)=>{const v=PerfilaOferta.valor(r,O.est);return v==null?'':n0(v)};
// Resultado de la calculadora de un recinto: supuestos × factor del estado.
function detEq(P,i,O){const r=P.ev.cat[i],c=PerfilaOferta.cap(r)||{},e=PerfilaOferta.estimar(r,O.est,c.p);if(!e)return '';return `${O.est==='hab'?'÷ 10 m² por habitante ':''}× ${n0(e.f*100)}% por estado ${esc(String(r[2]||'').toLowerCase()||'sin verificar')} = <b class="num">${n0(e.v)}</b> ${esc(O.u)}`}
function detalle(P,i,O){const r=P.ev.cat[i],c=PerfilaOferta.cap(r)||{},e=PerfilaOferta.estimar(r,O.est,c.p),et=O.est==='m2'||O.est==='hab'?['Superficie útil (m²)']:['Usuarios a la vez','Horas de uso al día','Días al año'];
 return `<div class="detg"><label>Ubicación y unidad vecinal<input class="cu" type="text" data-tk="ev.cat|${i}|4" value="${esc(r[4]||'')}" placeholder="Calle, y UV A04 si la conoces"></label>${O.aplica?`<label class="ck"><input type="checkbox" data-capver="${i}"${c.o==='ver'?' checked':''}${PerfilaOferta.cap(r)?'':' disabled'}> Verificado en terreno, con ficha</label>`:''}</div>
 ${O.aplica&&e?`<div class="detg" style="margin-top:12px">${e.p.map((x,k)=>`<label>${et[k]}<input class="cn" type="text" inputmode="decimal" autocomplete="off" data-t="n" data-capsup="${i}|${k}" value="${fmtIn(x)}"></label>`).join('')}<span class="eq" data-capeq="${i}">${detEq(P,i,O)}</span>${c.o==='ver'||c.o&&!c.m?'':`<button type="button" class="btn sec sm" data-capest="${i}">${c.m?'Usar esta estimación':'Estimar capacidad'}</button>`}</div><p class="st" style="margin:8px 0 0">Valores referenciales de Perfila para ${esc(e.tipo.toLowerCase())}, no provienen de una norma: ajústalos a lo que observes en el recinto.</p>`:O.aplica&&O.est?`<p class="st" style="margin:8px 0 0">No reconozco el tipo de este recinto para estimarlo. Escribe su tipo (multicancha, cancha de fútbol, plaza activa) o ingresa la capacidad.</p>`:''}
 ${O.aplica&&PerfilaOferta.cap(r)?`<button type="button" class="lk" data-capdel="${i}" style="margin-top:8px;font-size:12.5px">Borrar la capacidad</button>`:''}`}
function tablaCat(P){const L=P.ev.cat,O=ofCalc(P),A=O.aplica,cols=A?7:6;
 const inp=(i,c,v,x,ph)=>`<input ${x} data-tk="ev.cat|${i}|${c}" value="${c===3?fmtIn(v):esc(v)}" aria-label="${c===3?'Distancia en metros':'Tipo'}"${ph?` placeholder="${ph}"`:''}>`;
 const filas=L.map((r,i)=>`<tr data-cf="${i}"><td class="nr">#${i+1}</td><td class="c1"><textarea class="nom" rows="${Math.max(1,Math.ceil(String(r[0]||'').length/34))}" data-tk="ev.cat|${i}|0" aria-label="Recinto" placeholder="Nombre">${esc(r[0])}</textarea><div class="sg">${inp(i,1,r[1],'type="text"','Tipo')}<button type="button" class="ubi" data-capdet="${i}" aria-expanded="${detAb(i)}" title="${esc(r[4]||'Agregar calle y unidad vecinal')}">${esc(ubiCorta(r))}</button></div></td><td data-l="Distancia (m)">${inp(i,3,r[3],'data-t="n" type="text" inputmode="decimal" autocomplete="off"')}</td><td data-l="UV" data-uvch="${i}">${uvChip(P,r)}</td>${A?`<td class="c5" data-l="Capacidad"><input class="capn" type="text" inputmode="decimal" autocomplete="off" data-t="n" data-cap="${i}" value="${capTxt(P,r,O)}" placeholder="Ingresar" aria-label="Capacidad de ${esc(r[0]||'recinto '+(i+1))} en ${esc(O.u)}"><div class="capc" data-capch="${i}">${capChip(P,i,O)}</div></td>`:''}<td class="edo ${clsE(r[2])}" data-l="Estado"><select data-tk="ev.cat|${i}|2" aria-label="Estado">${[['','Por verificar']].concat(PerfilaOferta.ESTADOS.map(x=>[x,x])).map(([a,b])=>`<option value="${a}"${r[2]===a?' selected':''}>${b}</option>`).join('')}</select></td><td><button type="button" class="del" data-rm="ev.cat|${i}" aria-label="Quitar fila">×</button></td></tr>${detAb(i)?`<tr class="det"><td colspan="${cols}">${detalle(P,i,O)}</td></tr>`:''}`).join('');
 return `${A?barraOferta(P,O):''}<div class="scroll"><table class="cat-t"><thead><tr><th>N°</th><th class="c1">Recinto y tipo</th><th class="n c3">Dist. (m)</th><th>UV</th>${A?`<th class="c5" title="${esc(O.u)}">Capacidad<br><span class="st" style="font-weight:400">${esc(uOf(P,O))}</span></th>`:''}<th class="c4">Estado</th><th><span class="sr">Quitar</span></th></tr></thead><tbody>${filas||`<tr><td colspan="${cols}" class="st" style="padding:16px 10px">Aún no hay recintos. Búscalos en el mapa o agrega una fila.</td></tr>`}</tbody></table></div>`}
function barraOferta(P,O){const b=(m,t,h)=>`<button type="button" data-ofmodo="${m}" aria-pressed="${O.modo===m}" title="${esc(h)}">${t}</button>`,sin=O.est?porEstimar(P,O).length:0;
 return `<div class="ofbar"><div class="modo" role="group" aria-label="Cómo se cuenta la oferta">${b('cons','Modo conservador (estricto GORE)','Solo suma recintos con capacidad verificada en terreno')}${b('ref','Modo sensible (con estimación)','Suma también la capacidad ingresada o estimada de los recintos de la UV directa')}${O.modo==='man'||O.manual?b('man','Total escrito: '+n0(O.manual),'Usa el total que escribiste en Capacidad actual'):''}</div>${O.est?`<button type="button" class="btn sec sm" data-capest="todo"${sin?'':' disabled'}>Estimar capacidad${sin?` (${sin})`:''}</button>`:''}<span class="st">${O.est?'La estimación usa el tipo y el estado de cada recinto. Sin IA.':'Escribe la capacidad de cada recinto: en esta tipología no hay una estimación referencial.'}</span></div>`}
const porEstimar=(P,O)=>O.filas.filter(f=>!f.org&&!f.dup&&PerfilaOferta.tipoDe(P.ev.cat[f.i])).map(f=>f.i);
function estima(P,L,O){L.forEach(i=>{const r=P.ev.cat[i],c=PerfilaOferta.cap(r)||{},e=PerfilaOferta.estimar(r,O.est,c.p);if(e)r[6]={v:e.v,o:'est',p:e.p}})}
function catastro(P,C){P.ev=P.ev||{};if(!Array.isArray(P.ev.cat))P.ev.cat=[];const K=P.claves||{};
 const tm=temaDeP(P),busca=/^(salud|educacion)$/.test(tm)?`<button type="button" class="btn sec sm" data-evauto="1">${ic('plus')} ${tm==='salud'?'Traer establecimientos de salud cercanos':'Traer establecimientos educacionales cercanos'}</button><span class="st">Registros oficiales por unidad vecinal.</span>`
  :OSM_T[tm]?`<button type="button" class="btn sm" data-osm="1">${ic('search')} Buscar ${OSM_T[tm]} cercanos</button><label class="st" for="osm-r">en un radio de</label><select id="osm-r" style="padding:5px 8px;min-height:34px">${[500,1000,2000,3000].map(m=>`<option value="${m}"${(+K.osmR||1000)===m?' selected':''}>${m<1000?m+' m':m/1000+' km'}</option>`).join('')}</select><span class="st">Tú eliges en el mapa cuáles entran al catastro.</span>`:'';
 return `<div class="pills num" id="cat-pills">${pillsCat(P,C)}</div>
 <div id="cat-nota">${notaOferta(P,C)}</div>
 <section class="card" aria-label="Catastro de la oferta"><div class="ch"><div><h2>Catastro de la oferta del mismo servicio</h2><p class="sub" style="margin:2px 0 0">${esc(catTxt(P))}</p></div></div>
 <div class="split"><div><div id="cat-map"><p class="st">Cargando el mapa…</p></div></div><div><div id="catfal">${typeof catFaltan==='function'?catFaltan(P):''}</div><div id="cat-tab">${tablaCat(P)}</div><button type="button" class="btn ghost sm" style="margin-top:8px" data-add="ev.cat">${ic('plus')} Agregar fila</button></div></div>
 ${busca?`<div class="row" style="margin-top:12px">${busca}</div>`:''}<div id="osmpick">${typeof osmPick==='function'&&OSM_T[tm]?osmPick(P):''}</div>
 <div class="grid" style="margin-top:12px">${F('ev.catFecha','Fecha del catastro',{ph:'Ej.: noviembre de 2026'})}</div></section>`}
// Aviso del balance: siempre dice qué cifra se está usando, de dónde sale y cómo cambiarla.
function notaOferta(P,C){const o=ofertaDe(P,C),O=o.O,T=O.total;if(!T)return '';
 if(!O.aplica)return o.ok?`<div class="alert info"><b>Balance de la oferta.</b> En esta vía la oferta se mide con ${esV(P)?'la magnitud en buen estado':'la producción o la población inscrita de la red de salud'}, no con la capacidad de cada recinto. El catastro describe el entorno.</div>`:'';
 const u=esc(uOf(P,O)),z=O.sinUV?'del catastro':'de la UV directa',est=porEstimar(P,O).length,bE=(t,x='')=>`<button type="button" class="btn sm" data-ofest="1"${x}>${t}</button>`,rec=k=>k+' recinto'+(k===1?'':'s');
 const uvN=O.sinUV?' Marca las unidades vecinales del proyecto en el mapa para contar solo los de su área directa.':'';
 if(O.modo==='man')return `<div class="alert info"><b>Oferta actual: ${n0(O.v)} ${u}.</b> Es el total que escribiste a mano. El catastro tiene ${rec(T)}${O.sinUV?'':`, ${O.directos} en la UV directa`}.<div class="row"><button type="button" class="btn sec sm" data-ofmodo="cons">Calcular con el catastro, modo conservador</button>${O.est?bE('Calcular con estimación'):''}</div></div>`;
 if(O.v){const cu=O.nVer+O.nEst,cub=o.d?O.v/o.d:0;return `<div class="alert${O.estimada?'':' ok'}"><b>Oferta actual: ${n0(O.v)} ${u}.</b> ${O.sinUV?`El catastro tiene ${rec(T)}`:`Hay ${rec(O.directos)} en la UV directa (de ${T} en el entorno)`} y ${cu} aporta${cu===1?'':'n'} capacidad: ${[O.nVer?`${O.nVer} verificado${O.nVer===1?'':'s'}`:'',O.nEst?`${O.nEst} estimado${O.nEst===1?'':'s'}`:''].filter(Boolean).join(' y ')}.${uvN}${O.estimada?' La parte estimada va declarada como tal en el Word.':''}${cub>=1?` <b>Con esta oferta la demanda queda cubierta y el proyecto no tiene déficit:</b> revisa los supuestos antes de seguir.`:cub?` Cubre ${u1(cub*100)}% de la demanda.`:''}${O.modo==='ref'?'<div class="row"><button type="button" class="btn sec sm" data-ofmodo="cons">Volver al modo conservador</button></div>':''}</div>`}
 const pq=!O.directos?`El catastro tiene ${rec(T)}, pero ninguno indica una UV directa del proyecto (${esc(((P.claves||{}).uv||[]).join(', '))}), y solo esos se suman. Si falta el dato, abre la ubicación del recinto y escribe su UV.`:O.conCap&&O.modo==='cons'?`El modo conservador solo suma recintos verificados en terreno. Hay ${n0(O.todo)} ${u} ingresados o estimados que no se están contando.`:O.conCap?`La capacidad de los recintos ${z} queda en 0 por su estado.`:`El catastro tiene ${rec(T)}${O.sinUV?'':`, ${O.directos} en la UV directa`}, sin capacidad ingresada. Se usa 0 hasta verificarla en terreno.`;
 return `<div class="alert"><b>Balance de la oferta.</b> ${pq} La oferta efectiva es 0 y el déficit es igual a la demanda.${uvN}${O.directos&&(O.conCap||O.est&&est)&&!(O.modo==='ref'&&O.conCap)?`<div class="row">${bE(O.conCap?'Sumar también lo estimado':'Estimar la capacidad y recalcular')}<span class="st" style="color:inherit">Usa el modo sensible. Puedes volver al conservador cuando quieras.</span></div>`:''}</div>`}
function pintaTab(){const P=P_(),n=el('cat-tab');if(!P||!n)return;useP(P);const y=n.querySelector('.scroll'),x=y?y.scrollLeft:0;n.innerHTML=tablaCat(P);const z=n.querySelector('.scroll');if(z)z.scrollLeft=x}
// Refresca valores, etiquetas y factor sin redibujar la tabla: no se pierde el foco ni el desplegable abierto.
function vivoCat(P){const n=el('cat-tab');if(!n)return;const O=ofCalc(P),cat=(P.ev||{}).cat||[],pon=(x,h)=>{if(x&&x._h!==h){x._h=h;x.innerHTML=h}};
 n.querySelectorAll('[data-cap]').forEach(x=>{const r=cat[+x.dataset.cap];if(r&&x!==document.activeElement)x.value=capTxt(P,r,O)});
 n.querySelectorAll('[data-capch]').forEach(x=>{if(cat[+x.dataset.capch]&&!x.contains(document.activeElement))pon(x,capChip(P,+x.dataset.capch,O))});
 n.querySelectorAll('[data-uvch]').forEach(x=>{const r=cat[+x.dataset.uvch];if(r)pon(x,uvChip(P,r))});
 n.querySelectorAll('[data-capeq]').forEach(x=>{if(cat[+x.dataset.capeq])pon(x,detEq(P,+x.dataset.capeq,O))});
 n.querySelectorAll('.edo select').forEach(x=>{x.parentElement.className='edo '+clsE(x.value)});
 const b=n.querySelector('.ofbar');if(b&&!b.contains(document.activeElement)){const h=barraOferta(P,O);if(b._h!==h){b._h=h;b.outerHTML=h}}}
// Si cambia la oferta, los textos ya redactados que citan la oferta o el déficit pasan a la cifra nueva. La referencia vive en memoria.
const SINC=new Map();
// Va antes de auditar, para que el panel revise los textos ya igualados.
function sincOferta(P){const O=ofCalc(P);if(!O.aplica||!cur)return;const CF=esG(P)?PerfilaG2.cifrasDemanda(P):null,d=num((P.v||{}).cant);
 const n={oferta:O.v,frase:PerfilaOferta.frase(O),deficit:CF?[CF.deficit_anio_base,CF.deficit_anio_1,CF.deficit_ultimo_anio]:[d-O.v]},a=SINC.get(cur);SINC.set(cur,n);if(!a||a.oferta===n.oferta&&a.frase===n.frase)return;
 const pon=(k,v)=>{set(P,k,v);const t=document.querySelector(`#sec [data-k="${CSS.escape(k)}"]`);if(t&&t!==document.activeElement)t.value=v};
 try{if(esG(P)&&P.g.demandaDesc&&!(P.edit||{})['g.demandaDesc']&&!(P.redactado||{})['g.demandaDesc']){P.g.demandaDesc='';PerfilaG2.generar(P,true);pon('g.demandaDesc',P.g.demandaDesc)}
  PerfilaAg.campos(P).map(x=>x[0]).filter(k=>k!=='meta.nombre').forEach(k=>{const v=get(P,k);if(typeof v!=='string'||!v.trim())return;const w=PerfilaOferta.alinear(PerfilaOferta.reCifras(v,a,n),O);if(w!==v)pon(k,w)})}catch(e){console.warn('sincOferta',e)}}
function ofModo(P,m){P.ev=P.ev||{};P.ev.ofModo=m;touch();if(el('cat-tab'))pintaTab();else rerenderSec()}
document.addEventListener('click',e=>{if(e.target.closest('[data-rm^="ev.cat|"],[data-osmadd]'))CDET=null},true); // al quitar una fila cambian los números
document.addEventListener('click',e=>{const t=e.target.closest('[data-ofmodo],[data-ofest],[data-capest],[data-capdet],[data-capdel]'),P=P_();if(!t||!P)return;useP(P);const D=t.dataset,O=ofCalc(P);
 if(D.ofmodo)return ofModo(P,D.ofmodo);
 if(D.ofest){estima(P,porEstimar(P,O),O);return ofModo(P,'ref')}
 if(D.capest){estima(P,D.capest==='todo'?porEstimar(P,O):[+D.capest],O);touch();return pintaTab()}
 if(D.capdel){P.ev.cat[+D.capdel].length=6;touch();return pintaTab()}
 const i=+D.capdet;CDET=detAb(i)?null:{id:cur,i};pintaTab();const n=document.querySelector(`#cat-tab ${t.classList.contains('ubi')?'.ubi':'.tag'}[data-capdet="${i}"]`);if(n)n.focus({preventScroll:true})});
document.addEventListener('input',e=>{const t=e.target,D=t.dataset||{},P=P_();if(!P||D.cap===undefined&&D.capsup===undefined)return;const O=ofCalc(P);
 if(D.cap!==undefined){const r=P.ev.cat[+D.cap],a=PerfilaOferta.cap(r);if(!r)return;const v=t.value.trim();if(!v){if(a)r[6]=null}else r[6]={v:parseN(t),o:a&&a.o==='ver'?'ver':'est',m:1,p:a&&a.p||undefined}}
 else{const [i,k]=D.capsup.split('|').map(Number),r=P.ev.cat[i],a=PerfilaOferta.cap(r),e0=PerfilaOferta.estimar(r,O.est,a&&a.p);if(!e0)return;const p=e0.p.slice();p[k]=parseN(t);r[6]=a&&a.o==='ver'?Object.assign({},a,{p}):{v:PerfilaOferta.estimar(r,O.est,p).v,o:'est',p}}
 touch()});
document.addEventListener('change',e=>{const t=e.target,D=t.dataset||{},P=P_();if(!P)return;
 if(D.cap!==undefined||D.capsup!==undefined){reformat(t);return}
 if(D.capver!==undefined){const r=P.ev.cat[+D.capver],O=ofCalc(P),a=PerfilaOferta.cap(r);if(!a)return;r[6]=Object.assign({},a,{v:PerfilaOferta.valor(r,O.est),o:t.checked?'ver':'est'});if(t.checked)r[6].m=1;touch();return}
});
// El nombre ocupa las líneas que necesite, pero es un solo dato: sin saltos de línea.
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches&&e.target.matches('.cat-t .nom'))e.preventDefault()});
let CATN=0;
async function montaCat(){const box=el('cat-map'),P=P_();if(!box||!P)return;const v=++CATN,K=P.claves||{};let D=null;try{await dcReady;const x=PreinvGen.contexto(P,DCDATA);D=x&&x.cut?await PerfilaTerr.uv(x.cut):null}catch(e){}
 if(v!==CATN||!box.isConnected)return;const sel=new Set((K.uv||[]).map(String)),U=(D&&D.u)||[],S=U.filter(u=>sel.has(String(u.c)));
 const ub=Array.isArray(K.ubic)&&isFinite(K.ubic[0])?[+K.ubic[1],+K.ubic[0]]:S.length?[S.reduce((a,u)=>a+u.x[0],0)/S.length,S.reduce((a,u)=>a+u.x[1],0)/S.length]:null;
 if(!ub){box.innerHTML='<div class="mapw" style="padding:22px 16px"><p class="st" style="margin:0">Marca las unidades vecinales del proyecto para ver aquí su entorno.</p></div>';return}
 const kx=Math.cos(ub[1]*Math.PI/180)*111320,X=lo=>(lo-ub[0])*kx,Y=la=>-(la-ub[1])*110540,pts=(P.ev.cat||[]).map((r,i)=>({r,i})).filter(x=>Array.isArray(x.r[5])).map(x=>({i:x.i,n:x.r[0],x:X(x.r[5][1]),y:Y(x.r[5][0])}));
 const mx=Math.max(0,...pts.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y)))),E=Math.max(480,Math.min(2600,mx*1.12)),an=box.clientWidth>560?2.3:1,W=E*an,s=E/(an>1?165:200),sinU=(P.ev.cat||[]).filter(r=>String(r[0]||'').trim()&&!Array.isArray(r[5])).length;
 const cerca=U.filter(u=>u.p.some(g=>g.some(([a,b])=>Math.abs(X(a))<W*1.3&&Math.abs(Y(b))<E*1.3)));
 const vista=[-W,-E,2*W,2*E],tes=v=>osmTiles(ub[0]+(v[0]+v[2]/2)/kx,ub[1]-(v[1]+v[3]/2)/110540,Math.max(v[2],v[3])/2,X,Y),uni='vector-effect="non-scaling-stroke"';
 box.innerHTML=`<div class="mapw"><svg viewBox="${vista.join(' ')}" role="group" aria-label="Mapa del catastro con radio de 400 metros. Arrastra para moverlo y usa la rueda para acercar."><g class="tiles">${tes(vista)}</g>${cerca.map(u=>{const on=sel.has(String(u.c));return `<path d="${u.p.map(g=>'M'+g.map(([a,b])=>X(a).toFixed(0)+' '+Y(b).toFixed(0)).join('L')+'Z').join('')}" fill="${on?'var(--map-on)':'none'}" stroke="${on?'var(--accent)':'var(--map-lin)'}" stroke-width="${on?1.6:.6}" ${uni}/>`}).join('')}<circle r="400" fill="none" stroke="var(--text-secondary)" stroke-width="1" stroke-dasharray="5 4" ${uni}/><text class="mrad" y="-410" text-anchor="middle" fill="var(--text-secondary)">400 m</text>${PerfilaPtsUI.marcadores(P,a=>X(a).toFixed(0),b=>Y(b).toFixed(0))||`<circle class="mpt" fill="var(--danger)" stroke="var(--bg-surface)" stroke-width="2" ${uni}/>`}${pts.map(p=>`<g class="mrec" transform="translate(${p.x.toFixed(0)} ${p.y.toFixed(0)})"><title>${esc('#'+(p.i+1)+' '+p.n)}</title><circle fill="var(--accent)" stroke="var(--bg-surface)" stroke-width="2" ${uni}/><text font-weight="600" fill="var(--on-accent)" text-anchor="middle">${p.i+1}</text></g>`).join('')}</svg>${PerfilaMapa.BOT}</div><p class="st" style="margin:6px 0 0">Punto rojo: el proyecto.${sinU?` ${sinU} recinto${sinU>1?'s':''} sin ubicación: agrégalo${sinU>1?'s':''} con el buscador para verlo${sinU>1?'s':''} en el mapa.`:''} © OpenStreetMap</p>`;
 // Al detenerse el mapa se piden las teselas de lo que se ve, con el detalle de ese acercamiento.
 const mw=box.firstElementChild,sv=mw.querySelector('svg');let ult=vista.join();
 mw._mapa=PerfilaMapa.libre(sv,{vista,limites:vista,min:Math.min(240,2*W),max:2*W,quieto:v=>{const k=v.map(z=>z.toFixed(0)).join();if(k===ult||!sv.isConnected)return;ult=k;sv.querySelector('.tiles').innerHTML=tes(v)}})}

/* ---------- paso 3: alternativas y presupuesto ---------- */
function alternativas(P,C){const mejor=(L,b)=>L.map((x,i)=>Object.assign(x,{on:i===b}));let utm=69751;try{utm=esV(P)?num(C.utm)||utm:num(PerfilaS31.reglas(P).utm)||utm}catch(e){}
 if(esV(P)){const k=C.kind;if(k==='anf')return mejor((C.cot||[]).filter(c=>c.precio).map((c,i)=>({n:c.prov||'Proveedor '+(i+1),inv:c.precio*(C.cant||1),cae:c.cae,uni:c.vida,uT:'Vida útil (años)',uP:0,ir:'[data-tk^="v.cotiz|"]'})),C.best).map(x=>Object.assign(x,{utm:x.inv/utm}));
  let E=null;try{E=PerfilaV.evalAlts(P)}catch(e){}return E?mejor(E.alts.map((a,i)=>({n:a.nombre||'Alternativa '+(i+1),inv:a.inv,utm:a.inv/utm,cae:a.cae,uni:a.caeB,uT:'CAE por beneficiario',uP:1,ir:`[data-k="v.alt${i+1}.nombre"]`})),E.best):[]}
 if(esG(P))return C.alts.some(a=>a.invM)?mejor(C.alts.map((a,i)=>({n:P.g.alts[i].nombre+(P.g.alts[i].desc?': '+P.g.alts[i].desc:''),inv:a.invM,utm:a.invM/utm,cae:C.cb?a.van:a.cae,caT:C.cb?'VAN social':'Total CAE',uni:C.cb?(a.tir==null?0:a.tir*100):a.ind,uT:C.cb?'TIR social (%)':PerfilaG2.indicadorNom(C.T),uP:!C.cb,ir:`[data-k="g.alts.${i}.nombre"]`})),C.best):[];
 return mejor(P.alts.map((a,i)=>({n:a.nombre+(a.desc?': '+a.desc:''),inv:num(C.invTotal)+num(a.valorTerreno),utm:(num(C.invTotal)+num(a.valorTerreno))/utm,cae:C.alts[i].anual,caT:'Costo anual social',uni:C.alts[i].cea,uT:'CEA por atención',uP:1,ir:''})),C.best)}
function altsHTML(P,C){const A=alternativas(P,C);if(!A.length)return '';return `<div class="altcs">${A.map(a=>`<button type="button" class="altx${a.on?' on':''}" data-sh="alt" data-ir="${esc(a.ir)}"><header><b class="clamp">${esc(a.n)}</b>${a.on?'<span class="tag ok">Seleccionada</span>':''}</header><dl><dt>Inversión</dt><dd class="g">${pesos(a.inv)}</dd><dt>Equivalente</dt><dd>${u1(a.utm)} UTM</dd><dt>${esc(a.caT||'Total CAE')}</dt><dd>${pesos(a.cae)}</dd><dt>${esc(a.uT)}</dt><dd>${a.uP?pesos(a.uni):u1(a.uni)}</dd></dl></button>`).join('')}</div><p class="st" style="margin:8px 0 16px">La selección la hace el motor por menor costo anual. Toca una alternativa para editar sus datos.</p>`}
// Desglose del presupuesto y torta por categoría. Las cifras son las mismas del Word (resVia/resGen) o los componentes ingresados.
const CATP=[['Provisionales',/provis|instalaci[oó]n de faena|letrero|cierre? provis/i],['Preliminares',/prelim|demolic|trazado|excava|escarpe|movimiento de tierra|despeje|limpieza/i],['Complementarias',/complement|cierre|ilumin|luminaria|mobiliario|paisaj|[aá]reas? verdes?|se[ñn]al|equipamiento|juegos|grader|ornament|riego/i]];
const catDe=n=>(CATP.find(([,re])=>re.test(n))||['Construcción'])[0];
function desglose(P,C){let filas=[],por={};const mas=(k,v)=>{if(num(v)>0)por[k]=(por[k]||0)+num(v)};
 if(esV(P)){const k=C.kind;if(k==='f8'){const N={equip:'Equipamiento',gestion:'Gestión y producción',honor:'Honorarios',difusion:'Difusión'};Object.entries(C.cats||{}).forEach(([c,v])=>{mas(N[c],v);if(v)filas.push([N[c],v])});if(C.aporte)filas.push(['Aporte propio',-C.aporte]);if(C.total)filas.push(['Total CLP solicitado',C.solicitado,1])}
  else if(k==='anf'){if(C.total){filas=[['Neto',C.total/1.19],['IVA 19%',C.total-C.total/1.19],['Total CLP',C.total,1]];mas('Adquisición',C.total)}}
  else{filas=filasVia(P,C)||[];(C.pa||[]).forEach(p=>mas(k==='estudio'?p.item:catDe(p.item),p.tot))}}
 else if(esG(P)){const pa=(P.g.partidas||[]).filter(r=>num(r[2])>0),A=C.alts[C.best],i=(A&&A.inv)||{};
  if(pa.length){filas=filasGen(P)||[];pa.forEach(r=>mas(r[1]==='obras_civiles'?catDe(r[0]):r[1]==='equipamiento'?'Complementarias':(CAT_PART.find(x=>x[0]===r[1])||[0,'Otros'])[1],r[2]))}
  else if(A&&A.invM){const N=[['obra','Construcción'],['eqm','Equipamiento'],['eq','Equipos'],['otros','Administración y otros'],['ter','Terreno']];N.forEach(([k,t])=>{mas(t,i[k]);if(num(i[k]))filas.push([t,i[k]])});filas.push(['Total CLP (IVA incluido)',A.invM,1])}}
 else{(C.inv||[]).forEach(r=>{mas(r.item,r.mercado);filas.push([r.item,r.mercado])});const ot=num(C.invTotal)-num(C.invM);if(ot)filas.push(['Gastos administrativos y otros',ot]);if(C.invTotal)filas.push(['Total CLP (IVA incluido)',C.invTotal,1])}
 return {filas:filas.map(f=>f[2]&&/^Valor total|^Costo neto/.test(f[0])&&!/total/i.test(f[0])?[f[0],f[1]]:[f[0].replace(/^Valor total$/,'Total CLP'),f[1],f[2]]),por:Object.entries(por).sort((a,b)=>b[1]-a[1])}}
const G5=['var(--g1)','var(--g2)','var(--g3)','var(--g4)','var(--g5)','var(--text-muted)'];
function desgloseHTML(P,C){const D=desglose(P,C);if(!D.filas.length)return card('Desglose presupuestario','<p class="st">Ingresa el costo o las partidas para ver el desglose.</p>');
 let por=D.por;if(por.length>6)por=por.slice(0,5).concat([['Otros',por.slice(5).reduce((a,x)=>a+x[1],0)]]);const T=por.reduce((a,x)=>a+x[1],0)||1,r=44,c=2*Math.PI*r;let o=0;
 const seg=por.map(([,v],i)=>{const L=c*v/T,h=`<circle cx="60" cy="60" r="${r}" fill="none" stroke="${G5[i]}" stroke-width="18" stroke-dasharray="${Math.max(0,L-1.5)} ${c}" stroke-dashoffset="${-o}" transform="rotate(-90 60 60)"/>`;o+=L;return h}).join('');
 return `<div class="dosc">${card('Desglose presupuestario',`<div class="scroll"><table class="dgl"><tbody>${D.filas.map(f=>`<tr${f[2]&&/total/i.test(f[0])&&!/sub/i.test(f[0])?' class="tot"':''}><td>${esc(f[0])}</td><td>${f[1]<0?'-':''}${pesos(Math.abs(f[1]))}</td></tr>`).join('')}</tbody></table></div>`)}${card('Por categoría de obra',`<div class="dnt"><svg width="120" height="120" viewBox="0 0 120 120" role="img" aria-label="Distribución del presupuesto">${seg}</svg><div class="lgm">${por.map(([t,v],i)=>`<div><i style="background:${G5[i]}"></i>${esc(t)}<b>${u1(v/T*100)}%</b></div>`).join('')}</div></div>`)}</div>`}

/* ---------- bloques que van antes de las preguntas de cada sección (los llama sec()) ---------- */
function antes(P,i,C){if(!conTipo(P))return '';const F=fases(P);
 if(i===0)return (mapaEnLoc(P)?mapaUV(P)+PerfilaPtsUI.tarjeta(P):'')+fichaCard(P);
 if(i===F[1].pr)return catastro(P,C);
 if(i===F[2].pr)return `<div id="f3-alt">${altsHTML(P,C)}</div><div id="f3-pre">${desgloseHTML(P,C)}</div><div id="f3-pts">${PerfilaPtsUI.desglose(P,C)}</div>`;
 return ''}
function bloquesVivos(P,E){const C=E.C;if(!C)return;const p=(id,f)=>{const n=el(id);if(!n)return;const ac=n.contains(document.activeElement)?document.activeElement:null;if(ac&&ac.tagName!=='BUTTON')return;const h=f();if(n._h!==h){n._h=h;n.innerHTML=h}};
 p('cat-pills',()=>pillsCat(P,C));p('cat-nota',()=>notaOferta(P,C));vivoCat(P);document.querySelectorAll('[data-ofcat]').forEach(n=>{const O=ofCat(P);if(O)n.innerHTML=ofCatT(O)});p('f3-alt',()=>altsHTML(P,C));p('f3-pre',()=>desgloseHTML(P,C));p('f3-pts',()=>PerfilaPtsUI.desglose(P,C));p('pob-chips',()=>pobChips(P));
 const po=el('pob-obj');if(po&&po!==document.activeElement)po.value=fmtIn(pobVal(P))}

/* ---------- paso 4: redacción ---------- */
function capAct(P){const L=capitulos(P);let c=L.find(x=>x.n===RCAP);if(!c){c=L.find(x=>x.k.some(k=>k!=='meta.nombre'&&!opcional(k)&&!valor(P,k).trim()))||L.find(x=>x.k.length&&x.n>1)||L[0];RCAP=c.n}return c}
let RK='',RMSG='',RBUSY=false,RPREV=null;
const REGLA={'textos.politica':'La política sectorial debe citar los instrumentos vigentes: Estrategia Regional, PLADECO y orientaciones del sector.','problema.central':'El problema se plantea como una situación negativa de la población, no como la falta de la obra.','g.ofertaDesc':'La oferta debe contar los mismos recintos del catastro, y decir si su capacidad está verificada en terreno o es una estimación.','g.demandaDesc':'Las cifras de demanda deben ser las mismas de las tablas del motor.','objetivos.general':'El objetivo general es la solución del problema central, en una sola oración.','v.situacion':'El diagnóstico usa la evidencia del catastro, la encuesta y los conteos que ingresaste.','v.descripcion':'La descripción debe coincidir con las partidas del presupuesto y la magnitud indicada.','g.finOp':'Debe quedar escrito quién paga la operación y con qué documento se compromete.','v.mantTxt':'Debe quedar escrito quién opera y mantiene, y el costo anual.','textos.oferta':'La oferta actual usa la producción y superficie del SAPU que ingresaste.'};
function reglaDe(c){const k=c.k.find(x=>REGLA[x]);if(k)return REGLA[k];if(c.k.some(x=>/altJust/.test(x)))return 'La justificación debe citar VAC, CAE, mantención y vida útil de ambas alternativas, con las cifras calculadas.';return 'Los textos solo pueden usar datos del proyecto y cifras calculadas. Lo que falta se marca, no se inventa.'}
const conMapa=(P,c)=>mapaEnLoc(P)&&/influencia|territorio|comunales/i.test(c.t);
function redaccion(P){const c=capAct(P),Et=etiquetas(P),ia=typeof SAMPLE!=='undefined'&&SAMPLE,bl=eligBloqueo(P);if(!c.k.includes(RK))RK=c.k.find(k=>!valor(P,k).trim())||c.k[0]||'';
 const ban=`<div class="cob">${ic('spark')}<span><b>Copiloto IA:</b> ${esc(reglaDe(c))}<span class="st" id="cob-ctx">${contexto(P,c)}</span></span></div>`;
 if(!c.k.length)return ban+card('Este capítulo se arma solo',`<p style="margin:0 0 12px;max-width:72ch">${esc(c.nota)}</p><a class="btn sec sm" href="${ruta(c.sec)}">Ver sus datos en «${esc(SECS[c.sec].t)}» ${ic('right')}</a>`)+(conMapa(P,c)?mapaUV(P):'');
 const ed=c.k.map(k=>{const v=valor(P,k);return `<div class="f edt${k===RK?' foco':''}"><label for="r_${k.replace(/\W/g,'_')}"><span>${esc(Et[k]||k)}</span><span class="st num" data-cta="${esc(k)}">${cuenta(v)}</span></label><textarea id="r_${k.replace(/\W/g,'_')}" data-k="${esc(k)}" rows="1" placeholder="Escribe aquí o usa Regenerar">${esc(v)}</textarea></div>`}).join('');
 const dis=RBUSY||!ia||bl?' disabled':'';
 return `${ban}<div class="red${conMapa(P,c)?' conm':''}"><div>${ed}<div class="acb" id="acb">${accionesHTML(P,Et,dis,ia,bl)}</div></div>${conMapa(P,c)?`<aside><div id="uv-map"><p class="st">Cargando el mapa…</p></div><div id="uv-res" class="st" style="margin-top:6px"></div></aside>`:''}</div>`}
const cuenta=v=>{const n=(String(v).trim().match(/\S+/g)||[]).length;return n?n0(n)+' palabras':'vacío'};
function contexto(P,c){const E=lee(P),o=E.obs.filter(x=>c.caps.includes(x.cap)),A=E.aud?E.aud.items.filter(x=>x.ok===false&&c.k.includes(x.campo)):[];const n=o.length+A.length;return n?esc(`${n} observaci${n>1?'ones':'ón'} en este capítulo: ${(o[0]||{}).t||A[0].accion||A[0].t}`):'Sin observaciones en este capítulo.'}
function accionesHTML(P,Et,dis,ia,bl){return `<span class="st" id="acb-m" role="status">${RMSG||`Sobre «${esc(Et[RK]||RK)}». ${bl?'La línea de financiamiento está bloqueada.':ia?'Regenerar y Ajustar usan IA y consumen créditos.':'La IA no está disponible en esta sesión.'}`}</span>${RPREV&&RPREV.k===RK&&RPREV.id===cur?'<button type="button" class="btn ghost sm" data-sh="deshacer">Deshacer</button>':''}<button type="button" class="btn sm" data-sh="regenerar"${dis}>${ic('refresh')} Regenerar</button><button type="button" class="btn sec sm" data-sh="tono"${dis}>${ic('pen')} Ajustar tono técnico</button><button type="button" class="btn sec sm" data-sh="verificar"${RBUSY?' disabled':''}>${ic('check')} Verificar datos</button>`}
function pintaAcc(){const P=P_(),n=el('acb');if(!P||!n)return;const ia=typeof SAMPLE!=='undefined'&&SAMPLE,bl=eligBloqueo(P);n.innerHTML=accionesHTML(P,etiquetas(P),RBUSY||!ia||bl?' disabled':'',ia,bl)}
function ajustaAltos(){document.querySelectorAll('.edt textarea').forEach(t=>{t.style.height='auto';t.style.height=t.scrollHeight+2+'px'})}
async function accionIA(modo){const P=P_(),k=RK,id=cur;if(!P||!k||RBUSY)return;RBUSY=true;RMSG=modo==='tono'?'Ajustando el tono con IA…':'Redactando con IA…';pintaAcc();
 const pide=modo==='tono'?{t:'Ajustar la redacción a un tono técnico y formal de estudio preinversional.',sug:'Conserva todos los datos, cifras y fuentes. No agregues información nueva.'}:{t:'Volver a redactar la sección completa con los datos vigentes del proyecto.',sug:'Usa solo los datos y las cifras del motor; más claridad y mejor fundamento.'};
 try{const r=await agReescribe(P,k,[pide],true);RPREV={id,k,v:r.prev};RMSG=r.aviso?'Texto actualizado, con un punto por revisar: '+esc(r.aviso)+' Puedes deshacerlo.':'Listo: texto actualizado. Revísalo antes de seguir.';if(cur===id)touch();else queueSave(id,P)}
 catch(e){RMSG=e&&e.code==='rate_limited'?'Llegaste al límite de uso de IA. Intenta en un rato.':'No se pudo redactar: '+esc(String((e&&e.message)||'error de conexión').slice(0,220))+'. Tu texto quedó igual.'}
 RBUSY=false;if(cur===id&&VISTA==='r')repinta()}
function verificar(){const P=P_();if(!P)return;useP(P);const L=agDet(P),k=RK;if(L.length)touch();const A=PerfilaAg.auditar(P,G).items.filter(x=>x.ok===false&&(x.campo===k||(L.length===0&&capAct(P).k.includes(x.campo)))),pp=/\.\.(?!\.)/.test(valor(P,k));
 RMSG=(L.length?`${L.length} cifra${L.length>1?'s':''} o dato${L.length>1?'s':''} corregido${L.length>1?'s':''} sin IA. `:'')+(A.length?'Por revisar: '+esc(A[0].accion||A[0].t):pp?'Hay puntos dobles en el texto: revísalos.':L.length?'':'Datos verificados sin IA: las cifras coinciden con las tablas.');repinta()}
function repinta(){const s=el('sec');if(!s)return;pintaSec(s);ajustaAltos();RMSG=''}

/* ---------- verificaciones de consistencia (pasos 4 y 5) ---------- */
function consistencia(P,E){const L=[],A=(E.aud&&E.aud.items)||[],it=(...ids)=>A.filter(x=>ids.some(i=>x.id===i||x.id.startsWith(i+'_'))&&x.ok!=null),add=(e,t,d,k)=>L.push({e,t,d,k});
 const de=(xs,t,ok,sin)=>{const m=xs.filter(x=>x.ok===false);if(!xs.length)return sin?add('pe',t,sin):0;m.length?add(m.some(x=>x.nivel==='error')?'er':'av',t,m[0].accion||m[0].det||m[0].t,campoDe(m[0])):add('ok',t,ok)};
 const c=conteo(P);if(!c.total)add('pe','Consistencia de recintos','Sin catastro ingresado','@evid');else if(c.dentro==null)add('av','Consistencia de recintos',`${c.total} recintos, sin unidad vecinal indicada`,'@evid');else add('ok','Consistencia de recintos',`${c.dentro} directa + ${c.fuera} indirecta = ${c.total}`);
 if(esG(P))de(it('ofecat','demnum'),'Oferta y demanda unificadas','Los textos usan las cifras del motor','Falta el texto de la oferta');
 const U=E.C?utmDe(P,E.C):{v:0};if(U.tope){const mal=PerfilaS31.es(P)?U.v>=U.tope:U.v>U.tope;add(!U.v?'pe':mal?'er':'ok',U.pesos?'Monto máximo de la línea':`Límite ${n0(U.tope)} UTM`,U.v?`${U.pesos?pesos(U.v):u1(U.v)+' UTM'} (${u1(U.v/U.tope*100)}%)`:'Falta el costo del proyecto','@presupuesto')}
 de(it('montoTxt','benefTxt'),'Concordancia en Conclusiones','Montos y beneficiarios calzan con las tablas','Se revisa cuando hay textos');
 de(it('altJust'),'Alternativa justificada','Cita las cifras de ambas alternativas');
 let pp=[];try{pp=PerfilaAg.campos(P).filter(([k])=>/\.\.(?!\.)|\.\s\./.test(valor(P,k).replace(/\.{3,}/g,'')))}catch(e){}add(pp.length?'av':'ok','Sanitizador: 0 puntos dobles',pp.length?'Revisa '+pp.map(x=>'«'+x[1]+'»').slice(0,2).join(', '):'Sin «..» en los textos',pp.length?pp[0][0]:'');
 let mk=0;try{mk=PerfilaAg.marcadores(P).length}catch(e){}if(mk)add('av','Datos por completar en el texto',`${mk} marca${mk>1?'s':''} pendiente${mk>1?'s':''}`);
 return L}
const ICE={ok:'check',av:'alert',er:'alert',pe:'clock'};
function enlace(P,k){if(!k)return '';const p=pasoDeCampo(P,k);return p==null||p>pasoDe(P)?'':` <a href="${ruta(p)}" data-irk="${esc(k)}" data-paso="${p}">Ir al dato</a>`}
const lista=(P,L)=>`<ul class="chk">${L.map(x=>`<li class="${x.e}">${ic(ICE[x.e])}<span>${esc(x.t)}${x.d?`<small>${esc(x.d)}</small>`:''}${x.e!=='ok'?enlace(P,x.k):''}</span></li>`).join('')}</ul>`;
function anillo(p,sub,col){return `<div class="anillo">${ring(Math.round(p),76,7,col)}<div>${sub}</div></div>`}
const colScore=A=>A.errores?'var(--danger)':A.score<90?'var(--warning)':'var(--success)';

/* ---------- paso 5: exportación ---------- */
// Los requisitos sectoriales vienen del PDF oficial con enlaces pegados al texto: aquí se muestran sin ellos.
const txDoc=t=>String(t||'').replace(/\s*\d{0,2}https?:\/\/\S*(?:\s+content\/\S+)?/g,'').trim();
const nDocs=P=>{const D=docsItems(P).filter(x=>txDoc(x.t));return {n:D.filter(x=>x.st!=='pend').length,t:D.length,D}};
function final(P,C){const E=lee(P),A=E.aud||{score:0,errores:0,ok:0,total:0},d=nDocs(P),listo=!E.bloqueo&&!A.errores&&d.n===d.t&&!E.obs.some(o=>o.nivel==='error'),K=consistencia(P,E);
 const est=E.bloqueo?['La línea de financiamiento no admite esta postulación',E.bloqueo]:listo?['Listo para postulación','No quedan errores críticos y la carpeta está completa.']:A.errores?[`En revisión: ${A.errores} error${A.errores>1?'es':''} crítico${A.errores>1?'s':''}`,`El Gobierno Regional devolvería la postulación. ${A.errores>1?'Resuélvelos':'Resuélvelo'} antes de ingresarla; el borrador se puede descargar igual.`]:['Estudio sin errores críticos',d.n<d.t?`Falta${d.t-d.n>1?'n':''} ${d.t-d.n} de ${d.t} documentos de la carpeta BIP.`:'Quedan observaciones recomendadas por revisar.'];
 const tg={ok:['ok','Aprobado'],av:['aviso','Revisar'],er:['error','Corregir'],pe:['n','Pendiente']},sd=fases(P)[2].secs.slice(-1)[0];
 return `<section class="hero${listo?' ok':''}">${ring(A.score,104,9,colScore(A))}<div><h2>${esc(est[0])}</h2><p>${esc(est[1])}</p><p>${A.ok} de ${A.total} criterios del analista cumplidos.</p></div></section>
 <div class="dos">${card('Consistencia de datos',`<ul class="lst">${K.map(x=>`<li><span>${esc(x.t)}<br><span class="st num">${esc(x.d||'')}${x.e!=='ok'?enlace(P,x.k):''}</span></span><span class="tag ${tg[x.e][0]}">${tg[x.e][1]}</span></li>`).join('')}</ul>`)}
 ${card('Documentos carpeta BIP',`<p class="row" style="justify-content:space-between;margin:0 0 6px"><b class="num">${d.n}/${d.t} Aprobados</b><a href="${ruta(sd)}" data-irk="@docs" data-paso="${sd}" class="st" style="color:var(--accent)">Marcar documentos</a></p><div class="bar"><i style="width:${d.t?d.n/d.t*100:0}%"></i></div><ul class="lst" style="margin-top:8px">${d.D.slice().sort((a,b)=>(a.st!=='pend')-(b.st!=='pend')).slice(0,7).map(x=>`<li><span>${esc(txDoc(x.t))}</span><span class="tag ${{ok:'ok',na:'n'}[x.st]||'aviso'}">${{ok:'Adjunto',na:'No aplica'}[x.st]||'Pendiente'}</span></li>`).join('')}</ul>${d.t>7?`<details><summary class="st">Ver los ${d.t}</summary><ul class="lst">${d.D.map(x=>`<li><span>${esc(txDoc(x.t))}</span><span class="tag ${{ok:'ok',na:'n'}[x.st]||'aviso'}">${{ok:'Adjunto',na:'No aplica'}[x.st]||'Pendiente'}</span></li>`).join('')}</ul></details>`:''}`)}</div>
 ${card('Archivo a exportar',`<div class="fich"><div class="doc">DOCX</div><div><b>${esc(nombreWord(P))}</b><div class="st num" id="prev-doc">${esc(prevTx(P)||'Contando capítulos y tablas…')}</div></div></div>`)}`}
const PREV={};const prevTx=P=>PREV[cur+':'+(P.upd||0)]||'';
// Vista previa: arma el documento en memoria sobre una copia (sin IA) para contar capítulos, tablas y páginas aproximadas.
async function cuentaDoc(){const P=P_(),id=cur;if(!P||!el('prev-doc')||prevTx(P))return;const k=cur+':'+(P.upd||0);
 try{const Q=JSON.parse(JSON.stringify(P)),[ctx]=await figurasDe(Q);if(cur!==id)return;let t=0,c=0,h=0,im=0;const D=Object.assign({},window.docx);
  D.Table=class extends window.docx.Table{constructor(o){super(o);t++}};D.TextRun=class extends window.docx.TextRun{constructor(o){super(o);c+=String(typeof o==='string'?o:(o&&o.text)||'').length}};D.ImageRun=class extends window.docx.ImageRun{constructor(o){super(o);im++}};
  D.Paragraph=class extends window.docx.Paragraph{constructor(o){super(o);if(o&&typeof o==='object'&&o.heading===window.docx.HeadingLevel.HEADING_1)h++}};
  useP(Q);G.buildDoc(Q,D,ctx);useP(P_()||P);PREV[k]=`${h} capítulos · ${t} tablas · ${im} figuras · unas ${Math.max(1,Math.round(c/2100+im*.42+2))} páginas (aproximado)`}catch(e){console.warn('vista previa',e);useP(P_()||P);PREV[k]='El número de páginas se ve al abrir el Word.'}
 const n=el('prev-doc');if(n&&cur===id)n.textContent=PREV[k]}
const firmaDl=P=>cur+'|'+viaV(P)+'|'+!!eligBloqueo(P);
function descargas(P){const b=(id,t,c='sec')=>`<button class="btn ${c}" type="button" id="${id}">${ic('dl')} ${t}</button>`;if(eligBloqueo(P))return `<p class="st" style="margin:0">Las descargas se habilitan al cambiar la línea, la tipología o el monto en el paso 1.</p><a class="btn sec" href="${ruta(0)}">Ir al paso 1</a>`;
 return `${b('dl','Descargar Estudio Word DOCX','')}${b('dlidi','Descargar Ficha IDI')}${b('dlzip','Descargar Carpeta BIP (.zip)')}<details><summary class="st">Más archivos</summary><div style="display:grid;gap:8px;padding-top:6px">${window.PerfilaXL?xlBotones():''}${b('dlrev','Hoja de revisión interna','ghost')}</div></details><span id="dl-st" class="st" role="status"></span><p class="st" style="margin:0">Si cambiaste algo, al descargar el Word o la carpeta los agentes revisan y redactan con IA, lo que consume créditos. Sin cambios no se usa IA.</p>`}

/* ---------- panel derecho ---------- */
function cta(P){if(VISTA==='o')return '';const F=fases(P),a=faseAct(P),n=SECS.length;if(!conTipo(P))return '';
 if(a===4)return '';if(a===3)return `<a class="btn" href="${ruta(n-1)}">Proceder al Paso 5 ${ic('right')}</a>`;
 const s=F[a].secs,ult=tab===s[s.length-1],sig=faseAbierta(P,a+1);
 return sig&&!ult?`<a class="btn" href="${faseRuta(P,a+1)}">Continuar al Paso ${a+2} ${ic('right')}</a>`:ult?`<button class="btn" type="button" data-next="${tab}">Continuar al Paso ${a+2} ${ic('right')}</button>`:`<button class="btn" type="button" data-next="${tab}">Siguiente: ${esc(SECS[tab+1].t)} ${ic('right')}</button>`}
function panel(P,E){const b=el('insp-b');if(!b)return;const a=faseAct(P),C=E.C,A=E.aud,bk=(t,h,x='')=>`<section class="blk"><h3><span>${t}</span>${x?`<span class="cnt">${x}</span>`:''}</h3>${h}</section>`;let h='',cab='Copilot Audit & Preflight',sub='';
 if(!conTipo(P)){sub='Paso 1';h=bk('Para empezar',lista(P,[{e:comunaOK(P.claves||{})?'ok':'pe',t:'Comuna',d:'Define qué líneas de financiamiento hay disponibles'},{e:(P.claves||{}).fondo?'ok':'pe',t:'Fondo o vía'},{e:'pe',t:'Tipología del proyecto'}]))}
 else if(VISTA==='o'){cab='Resumen del ciclo';sub='Ronda '+((PerfilaObs.rondas(P).find(r=>r.n===ORONDA)||PerfilaObs.ultima(P)||{n:1}).n);h=PerfilaObsUI.panel(P)}
 else if(a<3){sub=`Asistente del paso ${a+1}`;const falta=obsLista(P,tab),L=[];
  if(a===0){const K=P.claves||{},pb=pobVal(P),U=utmDe(P,C),uv=(K.uv||[]).length;
   L.push({e:PerfilaCoh.bip(P.meta.idi)?'ok':'av',t:'Código BIP vinculado',d:PerfilaCoh.bip(P.meta.idi)||'Ingrésalo cuando el proyecto esté en el BIP',k:'meta.idi'});
   L.push(mapaEnLoc(P)?{e:uv?'ok':'av',t:'Cartografía base',d:uv?`${uv} unidad${uv>1?'es':''} vecinal${uv>1?'es':''} marcada${uv>1?'s':''}`:'Marca la zona en el mapa',k:'@zona'}:{e:'ok',t:'Cartografía base',d:esV(P)?'Esta iniciativa cubre la comuna completa':'Datos comunales cargados'});
   L.push({e:pb?'ok':'av',t:'Población validada',d:pb?n0(pb)+' personas':'Falta la población objetivo'});
   L.push({e:E.bloqueo?'er':'ok',t:'Límite regional configurado',d:E.bloqueo||(U.tope?`Tope ${U.pesos?pesos(U.tope):n0(U.tope)+' UTM'}`:P.v&&P.v.via==='f8'?'Ingresa el máximo de la línea en el paso 3':'Sin tope en UTM para esta vía')});h=(z=>z?bk('Unidad de proyecto',z):'')(PerfilaPtsUI.panel(P))+bk('Ingesta automática',lista(P,L))}
  if(a===1){const o=ofertaDe(P,C),c=conteo(P),d=o.d,df=Math.max(0,d-o.v),mx=Math.max(d,o.v,1);
   if(o.ok&&d)h+=bk('Balance Oferta vs Demanda',`<div class="mbar"><div><span>Demanda<b>${n0(d)}</b></span><span class="bar"><i style="width:${d/mx*100}%;background:var(--accent)"></i></span></div><div><span>Oferta${o.O.estimada?' estimada':''}<b>${n0(o.v)}</b></span><span class="bar"><i style="width:${o.v/mx*100}%;background:var(--success)"></i></span></div><div><span>Déficit<b>${u1(d?df/d*100:0)}%</b></span><span class="bar"><i style="width:${d?df/d*100:0}%;background:var(--warning)"></i></span></div></div><p class="st" style="margin:8px 0 0">En ${esc(o.u)}${o.anual?' al año':''}.</p>`);
   L.push(!c.total?{e:'av',t:'Catastro de la oferta',d:'Agrega los recintos del entorno',k:'@evid'}:c.dentro==null?{e:'av',t:'Directa + indirecta = total',d:'Indica la unidad vecinal en la ubicación de cada recinto',k:'@evid'}:{e:'ok',t:'Directa + indirecta = total',d:`${c.dentro} + ${c.fuera} = ${c.total}`});
   const sinE=filasCat(P).filter(x=>!x.r[2]).length;if(c.total)L.push({e:sinE?'av':'ok',t:'Estado de los recintos',d:sinE?`${sinE} por verificar en terreno`:'Todos con estado'});L.push({e:pobVal(P)?'ok':'er',t:'Población objetivo',d:pobVal(P)?n0(pobVal(P))+' personas':'Falta'});h+=bk('Validaciones',lista(P,L))}
  if(a===2){const U=utmDe(P,C),AL=alternativas(P,C),b0=AL.find(x=>x.on),m=U.m,xl=window.PerfilaXL;
   if(U.tope){const pc=U.v/U.tope*100,mal=PerfilaS31.es(P)?pc>=100:pc>100;h+=bk(U.pesos?'Monto máximo de la línea':'Límite UTM',anillo(pc,`<b class="num">${U.pesos?pesos(U.v):u1(U.v)+' UTM'}</b><span class="st num">de ${U.pesos?pesos(U.tope):n0(U.tope)+' UTM'}</span>`,mal?'var(--danger)':pc>=90?'var(--warning)':'var(--accent)'));L.push({e:!m?'pe':mal?'er':'ok',t:U.pesos?`Hasta ${pesos(U.tope)}`:`${PerfilaS31.es(P)?'Menos de':'Hasta'} ${n0(U.tope)} UTM`,d:m?u1(pc)+'% del tope':'Falta el costo'})}
   else{h+=bk('Costo del proyecto',`<b class="num" style="font-size:18px">${U.pesos?pesos(U.v):u1(U.v)+' UTM'}</b><p class="st num" style="margin:2px 0 0">${pesos(m)}. ${P.v&&P.v.via==='f8'?'Ingresa el máximo de la línea para comparar.':'Esta vía no tiene tope en UTM.'}</p>`);L.push({e:m?'ok':'er',t:'Costo ingresado',d:m?pesos(m):'Falta el presupuesto',k:'@presupuesto'})}
   if(C.kind!=='f8'&&C.kind!=='estudio')L.push(b0?{e:b0.cae?'ok':'av',t:C.cb?'Mayor VAN':esV(P)||esG(P)?'CAE eficiente':'CEA eficiente',d:'Seleccionada: '+b0.n.slice(0,60)}:{e:'av',t:C.kind==='anf'?'Cotizaciones comparadas':'CAE eficiente',d:C.kind==='anf'?'Faltan las cotizaciones':'Falta la inversión de las alternativas',k:'@presupuesto'});
   if(xl)L.push({e:m?'ok':'pe',t:esG(P)?'Planilla PCPS':'Planillas de cálculo',d:m?'Se generan con fórmulas en el paso 5':'Se arman cuando exista el costo'});h+=bk('Checklist financiero',lista(P,L))}
  const er=falta.filter(o=>o.nivel==='error').length;L.length=0;h+=bk('Esta sección',lista(P,[falta.length?{e:er?'er':'av',t:er?`${er} dato${er>1?'s':''} obligatorio${er>1?'s':''} por completar`:`${falta.length} observaci${falta.length>1?'ones':'ón'} por revisar`,d:'El detalle está al inicio de la sección, con un enlace a cada campo'}:{e:'ok',t:'Todo completo'}]))}
 else{sub=a===3?'Auditoría en vivo':'Preflight final';if(A){const f=A.items.filter(x=>x.ok===false),av=f.filter(x=>x.nivel!=='error').length;
  h+=bk('Puntaje de Admisibilidad GORE',anillo(A.score,`<b class="num">${A.errores} error${A.errores===1?'':'es'} · ${av} alerta${av===1?'':'s'}</b><span class="st num">${A.ok} de ${A.total} criterios cumplidos</span>`,colScore(A)));
  if(a===3)h+=bk('Verificaciones en vivo',lista(P,consistencia(P,E)));
  const cr=f.filter(x=>x.nivel==='error').slice(0,5);if(cr.length)h+=bk('Errores críticos',lista(P,cr.map(x=>({e:'er',t:x.accion||x.t,k:campoDe(x)})))+(f.some(x=>/^(demnum|ofecat|benefTxt|montoTxt)/.test(x.id))?'<button type="button" class="btn sm" data-fixcifras="1" style="width:100%;justify-content:center;margin-top:10px">Corregir las cifras de los textos (sin IA)</button>':''),A.errores)}
  if(a===3)h+=bk('Exportar',`<a class="btn sec" style="width:100%;justify-content:center" href="${ruta(SECS.length-1)}">${ic('dl')} Descargar Word DOCX</a><a class="btn ghost" style="width:100%;justify-content:center;margin-top:8px" href="${ruta(SECS.length-1)}">${ic('dl')} Descargar Ficha IDI</a><p class="st" style="margin:8px 0 0">Las descargas se hacen desde el paso 5.</p>`)}
 const R=recs(cur).filter(r=>!r.hecho).length;h+=`<section class="blk"><details${el('insp-rec')&&el('insp-rec').open?' open':''} id="insp-rec"><summary>Recordatorios${R?` (${R})`:''}</summary><ul class="rem">${recs(cur).map(r=>recLi(r,cur,false)).join('')||'<li class="st">Sin recordatorios.</li>'}</ul>${remForm(cur)}</details></section>`;
 el('insp-t').innerHTML=`<b>${cab}</b><span class="st">${esc(sub)}</span>`;
 if(!(b.contains(document.activeElement)&&/^(text|date)$/.test(document.activeElement.type))){const y=b.scrollTop;b.innerHTML=h;b.scrollTop=y}
 // Los botones de descarga se dibujan una sola vez por proyecto: así no se pierde el avance mientras se genera un archivo.
 const f=el('insp-f'),ob=VISTA==='o',fi=ob?'o|'+PerfilaObsUI.pieFirma(P):a===4?'d|'+firmaDl(P):'c|'+cta(P);if(f.dataset.f!==fi){const oc=[...f.querySelectorAll('button')].some(x=>x.disabled&&x.id);if(!(oc&&a===4)){f.dataset.f=fi;f.innerHTML=ob?PerfilaObsUI.pie(P):a===4?`<b style="font-size:13px">Descarga de Expediente</b>${descargas(P)}`:cta(P);f.hidden=!f.innerHTML}}
 sincroExp()}

/* ---------- ficha IDI y carpeta BIP ---------- */
async function fichaIDI(P){useP(P);const D=window.docx,C=G.calc(P),U=utmDe(P,C),AL=alternativas(P,C).find(x=>x.on),K=P.claves||{},v=P.v||{},g=P.g||{};
 const t=(s,b,o={})=>new D.Paragraph(Object.assign({spacing:{after:80},children:[new D.TextRun({text:String(s),bold:!!b,font:'Arial',size:o.sz||20,color:o.c})]},o.p||{}));
 const T=filas=>new D.Table({width:{size:100,type:D.WidthType.PERCENTAGE},rows:filas.map(([a,b])=>new D.TableRow({children:[[a,34,1],[b,66,0]].map(([x,w,h])=>new D.TableCell({width:{size:w,type:D.WidthType.PERCENTAGE},margins:{top:70,bottom:70,left:110,right:110},shading:h?{fill:'F1F5F9'}:undefined,children:String(x||'Por completar').split('\n').filter(Boolean).map(y=>t(y,h,{p:{spacing:{after:20}},c:x?undefined:'B45309'}))}))}))});
 const plazo=num(v.plazo)||Math.max(0,...(P.gantt||[]).map(r=>num(r[2]))),docs=docsItems(P),nom=P.meta.nombre||'';
 const doc=new D.Document({sections:[{properties:{page:{margin:{top:1134,bottom:1134,left:1134,right:1134}}},children:[t('Ficha de datos para el BIP (IDI)',1,{sz:30}),t('Documento de apoyo generado por Perfila para digitar la iniciativa en el Banco Integrado de Proyectos. No reemplaza la ficha oficial que emite el BIP.',0,{sz:18,c:'475569'}),
  t('1. Identificación',1,{sz:24}),T([['Nombre de la iniciativa',nom],['Código BIP',PerfilaCoh.bip(P.meta.idi)],['Etapa a la que postula',esG(P)?PerfilaG2.etapaNom(g.etapa):P.meta.etapa||'Ejecución'],['Tipología',tipoNom(P)],['Fuente de financiamiento',P.meta.fuente||K.fondo],['Región y comuna',[P.meta.region||K.region,P.meta.comuna||K.comuna].filter(Boolean).join(', ')],['Localización',PerfilaPuntos.multi(P)?PerfilaPuntos.lista(P).map(p=>[p.cod,p.nom,p.dir,p.rol&&'rol '+p.rol,p.uv&&'UV '+p.uv].filter(Boolean).join(' · ')).join('\n'):K.direccion||v.direccion||v.lugar||g.lugar],['Institución responsable',P.meta.institucion||K.institucion],['Unidad técnica',P.meta.unidadTecnica]]),
  t('',0),t('2. Descripción y justificación',1,{sz:24}),T([['Problema',(P.problema||{}).central],['Objetivo general',(P.objetivos||{}).general],['Descripción',valor(P,esV(P)?'v.descripcion':'textos.alcance')||(AL&&AL.n)],['Beneficiarios directos',pobVal(P)?n0(pobVal(P))+' personas':''],['Unidades vecinales',(K.uv||[]).join(', ')||'No aplica']]),
  t('',0),t('3. Costos e indicadores',1,{sz:24}),T([['Costo total',U.m?pesos(U.m):''],['Equivalente en UTM',U.m&&!U.pesos?u1(U.v)+' UTM':esV(P)&&C.totUTM?u1(C.totUTM)+' UTM':'']].concat(AL?[['Alternativa seleccionada',AL.n],[AL.caT||'Costo anual equivalente (CAE)',pesos(AL.cae)],[AL.uT,AL.uP?pesos(AL.uni):u1(AL.uni)]]:[],[['Plazo de ejecución',plazo?n0(plazo)+' meses':'']])),
  t('',0),t('4. Documentos de la carpeta digital',1,{sz:24}),T(docs.map(x=>[x.t+(n=>n?'. '+n:'')(PerfilaPuntos.notaDoc(P,x.t)),{ok:'Adjunto',na:'No aplica'}[x.st]||'Pendiente']).concat(docs.length?[]:[['Documentos','Sin requisitos registrados']]))]}]});
 return {blob:await D.Packer.toBlob(doc),name:'Ficha_IDI_'+limpio(nom||'iniciativa')+'.docx'}}
const limpio=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w]+/g,'_').slice(0,60);
const CRCT=(()=>{const T=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;T[n]=c>>>0}return T})();
const crc=b=>{let c=~0;for(let i=0;i<b.length;i++)c=CRCT[(c^b[i])&255]^(c>>>8);return (~c)>>>0};
// ZIP sin compresión: los .docx y .xlsx ya vienen comprimidos.
async function zip(L){const te=new TextEncoder(),d=new Date(),h=d.getHours()<<11|d.getMinutes()<<5|d.getSeconds()>>1,f=(d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate(),P=[],D=[];let o=0;
 for(const [n,b] of L){const N=te.encode(n),B=new Uint8Array(b instanceof Blob?await b.arrayBuffer():b),c=crc(B),q=(sg,cd)=>{const x=new DataView(new ArrayBuffer(cd?46:30));let i=0;const w=v=>{x.setUint16(i,v,true);i+=2},l=v=>{x.setUint32(i,v,true);i+=4};l(sg);if(cd)w(20);w(20);w(0x800);w(0);w(h);w(f);l(c);l(B.length);l(B.length);w(N.length);w(0);if(cd){w(0);w(0);w(0);l(0);l(o)}return new Uint8Array(x.buffer)};
  P.push(q(0x04034b50),N,B);D.push(q(0x02014b50,1),N);o+=30+N.length+B.length}
 const t=D.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,L.length,true);e.setUint16(10,L.length,true);e.setUint32(12,t,true);e.setUint32(16,o,true);return new Blob([...P,...D,new Uint8Array(e.buffer)],{type:'application/zip'})}
async function bajar(btn,que){const P=P_(),st=el('dl-st');if(!P||eligBloqueo(P))return;btn.disabled=true;st.textContent=que==='idi'?'Armando la ficha…':'Armando la carpeta…';
 try{let r;if(que==='idi')r=await fichaIDI(P);
  else{const W=await armarWord(P,st),A=[['01_'+W.name,W.blob]],no=[];st.textContent='Agregando planillas y ficha…';const I=await fichaIDI(P);A.push(['02_'+I.name,I.blob]);
   if(window.PerfilaXL)for(const [i,of] of [['03_',true],['04_',false]]){try{const X=await armarXL(P,of);A.push([i+X.name,X.blob])}catch(e){no.push((of?'Planilla oficial VAC-CAE':'Planillas de apoyo')+': '+(e.message||e))}}
   const D=docsItems(P);A.push(['00_LEEME_documentos_de_la_carpeta.txt',new Blob(['\ufeffCarpeta BIP: '+(P.meta.nombre||'')+'\r\nGenerada por Perfila el '+new Date().toLocaleDateString('es-CL')+'\r\n\r\nEsta carpeta trae los documentos que genera Perfila. Los antecedentes firmados (certificados, planos, cartas) debes agregarlos tú.\r\n\r\nDOCUMENTOS REQUERIDOS\r\n'+D.map(x=>({ok:'[x]',na:'[no aplica]'}[x.st]||'[ ]')+' '+x.t+(n=>n?'. '+n:'')(PerfilaPuntos.notaDoc(P,x.t))).join('\r\n')+(no.length?'\r\n\r\nNO INCLUIDO\r\n'+no.join('\r\n'):'')+'\r\n'])]);
   r={blob:await zip(A.sort((a,b)=>a[0]<b[0]?-1:1)),name:'Carpeta_BIP_'+limpio(P.meta.nombre||'iniciativa')+'.zip'}}
  await guardarArchivo(r.name,r.blob);st.textContent='Listo.'}
 catch(err){st.textContent=/declin|cancel|abort/i.test(String(err&&(err.code||err.message)))?'Descarga cancelada.':'No se pudo descargar: '+(err&&err.message||err)}btn.disabled=false}

/* ---------- buscador Ctrl+K ---------- */
let CI=0,CL=[],CFOCO=null;
function comandos(){const P=P_(),L=[],a=(g,t,i,f,s,bl)=>L.push({g,t,i,f,s,bl}),ir=h=>()=>{location.hash=h};
 if(P&&conTipo(P)){fases(P).forEach((f,i)=>{const ab=faseAbierta(P,i);a('Pasos',`Paso ${f.n}: ${f.t}`,'layers',ir(ab?faseRuta(P,i):''),ab?'':'bloqueado',!ab)});
  const E=lee(P),fin=finDatos(P);estados(P,E).forEach(c=>a('Capítulos',`${dos(c.n)}. ${c.t}`,'file',ir(fin?ruta('r/'+c.n):ruta(c.sec)),c.sec>pasoDe(P)?'bloqueado':{ok:'completo',av:'con observaciones',pe:'pendiente'}[c.s],c.sec>pasoDe(P)));
  SECS.slice(0,-1).forEach((S,i)=>a('Secciones de datos',S.t,'pen',ir(ruta(i)),i>pasoDe(P)?'bloqueado':'',i>pasoDe(P)));
  a('Acciones','Exportar DOCX','dl',exportar);a('Post-postulación','Observaciones GORE','file',ir(ruta('o')),PerfilaObs.pendientes(P)?PerfilaObs.pendientes(P)+' sin aprobar':'');a('Acciones','Mostrar u ocultar el panel de auditoría','chart',panelLado);
  if(VISTA==='r')a('Acciones','Verificar datos del capítulo (sin IA)','check',verificar)}
 a('Acciones',temaHoy()==='dark'?'Cambiar a tema claro':'Cambiar a tema oscuro','bulb',()=>tema(temaHoy()==='dark'?'light':'dark',1));
 a('Acciones','Nueva postulación','plus',()=>nuevoProyecto('blanco'));a('Ir a','Inicio','home',ir('#inicio'));a('Ir a','Catálogo de iniciativas','book',ir('#catalogo'));a('Ir a','Panel de agentes','chart',ir('#admin'));a('Ir a','Mi perfil','user',ir('#perfil'));
 ordenados().filter(id=>id!==cur).slice(0,8).forEach(id=>{const Q=projs[id];a('Postulaciones',nombreDe(Q),'file',ir('#p/'+id+'/'+(Q.ult&&Q.ult!=='a'?Q.ult:0)),Q.meta.comuna||'')});return L}
function cmdAbre(){if(el('cmd')||el('loginv')&&!el('loginv').hidden)return;CFOCO=document.activeElement;const d=document.createElement('div');d.className='cmd';d.id='cmd';d.innerHTML=`<div class="cmd-c" role="dialog" aria-modal="true" aria-label="Buscar en Perfila"><div class="cmd-i">${ic('search')}<input id="cmd-q" type="text" role="combobox" aria-expanded="true" aria-controls="cmd-l" autocomplete="off" placeholder="Busca un capítulo, una acción o una sección"><kbd>Esc</kbd></div><ul id="cmd-l" role="listbox" aria-label="Resultados"></ul><div class="cmd-p"><span><kbd>↑</kbd> <kbd>↓</kbd> moverse</span><span><kbd>Enter</kbd> abrir</span></div></div>`;
 document.body.appendChild(d);d._t=comandos();CI=0;cmdPinta('');el('cmd-q').focus();
 d.addEventListener('mousedown',e=>{if(e.target===d)cmdCierra()});d.addEventListener('mousemove',e=>{const l=e.target.closest('[data-ci]');if(l&&+l.dataset.ci!==CI){CI=+l.dataset.ci;cmdMarca(false)}});d.addEventListener('click',e=>{const l=e.target.closest('[data-ci]');if(l){CI=+l.dataset.ci;cmdElige()}});
 el('cmd-q').addEventListener('input',e=>{CI=0;cmdPinta(e.target.value)})}
function cmdCierra(){const d=el('cmd');if(!d)return;d.remove();if(CFOCO&&CFOCO.isConnected)try{CFOCO.focus({preventScroll:true})}catch(e){}}
function cmdPinta(q){const w=norm(q).split(/\s+/).filter(Boolean);CL=el('cmd')._t.filter(c=>{const t=norm(c.g+' '+c.t);return w.every(x=>t.includes(x))});if(w.length)CL.sort((a,b)=>(norm(b.t).includes(norm(q))?1:0)-(norm(a.t).includes(norm(q))?1:0)||0);
 const gs=[...new Set(CL.map(c=>c.g))];CL=gs.flatMap(g=>CL.filter(c=>c.g===g));let g='';el('cmd-l').innerHTML=CL.map((c,i)=>`${c.g!==g?`<li class="g" role="presentation">${esc(g=c.g)}</li>`:''}<li role="option" id="ci-${i}" data-ci="${i}"${c.bl?' aria-disabled="true"':''}>${ic(c.i)}<span>${esc(c.t)}</span>${c.s?`<span class="st">${esc(c.s)}</span>`:''}</li>`).join('')||'<li class="st" style="padding:16px 10px">No hay resultados. Prueba con otra palabra.</li>';cmdMarca(true)}
function cmdMarca(ver){document.querySelectorAll('#cmd-l [data-ci]').forEach(l=>{const on=+l.dataset.ci===CI;l.setAttribute('aria-selected',on);if(on&&ver)l.scrollIntoView({block:'nearest'})});const q=el('cmd-q');if(q)q.setAttribute('aria-activedescendant','ci-'+CI)}
function cmdElige(){const c=CL[CI];if(!c||c.bl)return;CFOCO=null;cmdCierra();c.f()}
function cmdTecla(e){const n=CL.length;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();cmdCierra()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(n){CI=(CI+(e.key==='ArrowDown'?1:-1)+n)%n;cmdMarca(true)}}else if(e.key==='Home'&&e.ctrlKey){CI=0;cmdMarca(true)}else if(e.key==='Enter'){e.preventDefault();cmdElige()}else if(e.key==='Tab'){e.preventDefault()}}

/* ---------- acciones ---------- */
function aviso(t){const b=el('bloq');if(b){b.innerHTML=`<div class="bloq" role="alert">${esc(t)}</div>`;b.scrollIntoView({block:'center'})}}
function exportar(){const P=P_();if(!P)return;useP(P);const n=SECS.length-1;if(tab===n&&!VISTA){const d=el('dl');if(d&&!d.disabled)d.click();return}
 if(conTipo(P)&&finDatos(P)){location.hash=ruta(n);return}const p=conTipo(P)?pasoDe(P):0,ya=tab===p&&!VISTA;if(!ya)location.hash=ruta(p);setTimeout(()=>aviso('Para exportar, completa esta sección y avanza hasta el paso 5.'),ya?0:80)}
const angosto=()=>matchMedia('(max-width:1180px)').matches;
function panelLado(){const s=el('shell');if(angosto()){s.classList.toggle('vinsp');s.classList.remove('vside')}else{s.classList.toggle('sinsp');try{localStorage.setItem('perfila.panel',s.classList.contains('sinsp')?'0':'1')}catch(e){}}}
document.addEventListener('click',e=>{const t=e.target.closest('[data-sh],#dlidi,#dlzip,#tb-exp');if(!t)return;if(t.id==='dlidi')return void bajar(t,'idi');if(t.id==='dlzip')return void bajar(t,'zip');if(t.id==='tb-exp')return exportar();
 const s=el('shell');switch(t.dataset.sh){case 'tema':return tema(temaHoy()==='dark'?'light':'dark',1);case 'cmd':return cmdAbre();case 'insp':return panelLado();case 'menu':s.classList.toggle('vside');s.classList.remove('vinsp');return;case 'velo':s.classList.remove('vside','vinsp');return;
  case 'regenerar':return void accionIA('regenerar');case 'tono':return void accionIA('tono');case 'verificar':return verificar();
  case 'deshacer':{const P=P_();if(P&&RPREV){agPone(P,RPREV.k,RPREV.v);markEdit(P,RPREV.k);RPREV=null;RMSG='Se recuperó el texto anterior.';touch();repinta()}return}
  case 'zuv':{const m=el('uv-map');if(m&&m._zoom)m._zoom();return}
  case 'alt':{const n=t.dataset.ir&&document.querySelector('#sec '+t.dataset.ir);if(n){n.scrollIntoView({block:'center',behavior:'smooth'});n.focus({preventScroll:true})}else location.hash=ruta(5);return}}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){e.preventDefault();el('cmd')?cmdCierra():cmdAbre();return}if(el('cmd'))return cmdTecla(e);if(e.key==='Escape'){const s=el('shell');if(s)s.classList.remove('vside','vinsp')}},true);
document.addEventListener('focusin',e=>{const t=e.target;if(VISTA==='r'&&t.matches&&t.matches('.edt textarea')&&t.dataset.k!==RK){RK=t.dataset.k;RMSG='';document.querySelectorAll('.edt').forEach(x=>x.classList.toggle('foco',x.contains(t)));pintaAcc()}});
document.addEventListener('input',e=>{const t=e.target;if(t.matches('.edt textarea')){t.style.height='auto';t.style.height=t.scrollHeight+2+'px';const c=t.closest('.edt').querySelector('[data-cta]');if(c)c.textContent=cuenta(t.value)}
 if(t.dataset&&t.dataset.pobobj){const P=P_();if(!P)return;reformat(t);const k=t.dataset.pobobj;set(P,k,parseN(t));if(!k.startsWith('claves.'))markEdit(P,k);touch();if(P.claves&&P.claves.tipo)kqChanged(false)}});
new MutationObserver(()=>{const m=el('cat-map');if(m&&!m.dataset.m){m.dataset.m=1;montaCat()}const d=el('dl');if(d&&!d._ob){d._ob=new MutationObserver(sincroExp);d._ob.observe(d,{attributes:true,attributeFilter:['disabled']})}const p=el('prev-doc');if(p&&!p.dataset.m){p.dataset.m=1;setTimeout(cuentaDoc,500)}}).observe(document.documentElement,{childList:true,subtree:true});
window.addEventListener('resize',()=>{if(VISTA==='r')ajustaAltos()});
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>{if(VISTA==='r')ajustaAltos()});
if(/Mac|iPhone|iPad/.test(navigator.platform))el('tb-k').textContent='⌘K';
tema(temaHoy());try{if(localStorage.getItem('perfila.panel')==='0')el('shell').classList.add('sinsp')}catch(e){}
return {secRedaccion:P=>capAct(P).sec,tema,pinta,vista,vivo,fuera,antes,final,pobF,pobChipsBox,mapaUV,capitulos,fases,estados,lee,utmDe,consistencia,alternativas,desglose,montaCat,ajustaAltos,zip,fichaIDI}})();
