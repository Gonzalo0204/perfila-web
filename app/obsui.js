/* Perfila · Observaciones GORE: pantalla del módulo (POST-POSTULACIÓN), ruta #p/<id>/o/<ronda>.
   Dibuja la ingesta, la lista de observaciones y el panel derecho; la lógica está en observaciones.js.
   Usa en ejecución los globales del script principal (projs, cur, G, SAMPLE, esc, ic, ring, touch, pintaSec…). */
let ORONDA=0; // ronda abierta (0 = la última)
window.PerfilaObsUI=(function(){
'use strict';
const O=PerfilaObs,el=id=>document.getElementById(id);
const P_=()=>cur&&projs[cur]||null,ia=()=>typeof SAMPLE!=='undefined'&&SAMPLE||null;
const ronda=P=>O.rondas(P).find(r=>r.n===ORONDA)||O.ultima(P);
const pl=(n,a,b)=>n===1?a:b;
// Estado de la pantalla que no se guarda: archivo leído, trabajo en curso y paneles abiertos. Es por proyecto.
const UI={};const ui=()=>UI[cur]=UI[cur]||{modo:'archivo',F:null,texto:'',msg:'',err:'',lee:false,todas:false,run:{},ab:{},edit:{},elim:'',filtro:'todas',mas:false,oerr:{}};
const CRED='Usa IA y consume créditos.';
function guarda(id,P){if(cur===id)touch();else{P.upd=Date.now();queueSave(id,P)}}
function pinta(id){if((id==null||cur===id)&&VISTA==='o'&&el('sec')){const P=P_(),n=el('og-enc'),f=firmaEnc(P);if(n&&n.dataset.f!==f){n.innerHTML=encInt(P);n.dataset.f=f}pintaSec();altos()}}
const altos=()=>document.querySelectorAll('.og textarea.auto').forEach(t=>{t.style.height='auto';t.style.height=t.scrollHeight+2+'px'});

/* ---------- encabezado e ingesta ---------- */
const firmaEnc=P=>O.rondas(P).map(r=>{const c=O.cuenta(r);return r.n+':'+c.aprobadas+'/'+c.total}).join()+'|'+(ronda(P)||{}).n;
const encabezado=P=>`<div id="og-enc" data-f="${firmaEnc(P)}">${encInt(P)}</div>`; // pinta() lo refresca solo si cambian las rondas o su avance
function encInt(P){const L=O.rondas(P),R=ronda(P);
 return `${L.length?`<nav class="subt" aria-label="Rondas de observaciones">${L.map(r=>{const c=O.cuenta(r);return `<a href="#p/${cur}/o/${r.n}" class="${r===R?'on':''}"${r===R?' aria-current="page"':''}>Ronda ${r.n}${c.total?` <span class="st num">${c.aprobadas}/${c.total}</span>`:''}</a>`}).join('')}<button type="button" class="ognr" data-og="ronda"${O.ultima(P).obs.length?'':' disabled title="La última ronda aún no tiene observaciones"'}>${ic('plus')} Nueva ronda</button></nav>`:''}<header class="lz-h"><span class="lz-k">Post-postulación</span><h1>Observaciones GORE</h1><p><b>${esc(VNOM[viaV(P)])}.</b> Revisa ${esc(PerfilaObsVia.de(P).quien)}. Sube el oficio del analista, responde punto por punto y descarga el estudio corregido con su minuta. Nada cambia en el estudio hasta que apruebas.</p></header>`}
// Las rondas creadas antes de separar los plazos por vía traían 120 días corridos en todas: si nadie lo cambió, se usa el de la vía.
function plz(P,R){const V=PerfilaObsVia.de(P);if(!R)return V.plazo;if(R.habil===undefined){R.habil=V.habil;if(+R.plazo===120)R.plazo=V.plazo||0}return +R.plazo||0}
function ingesta(P,R){const VD=PerfilaObsVia.de(P);const u=ui(),n=R?R.obs.length:0,F=u.F,lista=u.modo==='texto'?u.texto.trim().length>20:!!F,oc=u.lee,sinIA=u.modo==='texto'||F&&F.tipo==='docx';
 const h=`<div class="ogf"><div class="f"><label for="og-fecha">Fecha del oficio (opcional)</label><input id="og-fecha" type="date" data-ogr="oficio" max="${hoyISO()}" value="${esc(R?R.oficio:'')}"></div><div class="f"><label for="og-plazo">Plazo para responder</label><div class="u"><input id="og-plazo" type="text" inputmode="numeric" autocomplete="off" data-ogr="plazo" value="${plz(P,R)||''}" placeholder="Lo dice el oficio"><span>días ${(R?R.habil:VD.habil)?'hábiles':'corridos'}</span></div><span class="h">${VD.plazo?`${VD.fuente.charAt(0).toUpperCase()+VD.fuente.slice(1)}. ${VD.nota}`:'Esta vía no tiene un plazo general: escribe el que indica el oficio. '+VD.nota}</span></div></div>
 <div class="modo" role="group" aria-label="Cómo ingresar las observaciones"><button type="button" data-og="modo" data-v="archivo" aria-pressed="${u.modo==='archivo'}">Subir archivo</button><button type="button" data-og="modo" data-v="texto" aria-pressed="${u.modo==='texto'}">Pegar texto</button></div>
 ${u.modo==='archivo'?`<label class="ogdrop${F?' con':''}" id="og-drop">${ic(F?'file':'dl')}<span><b>${F?esc(F.nombre):'Arrastra aquí el oficio o haz clic para elegirlo'}</b><span class="st">${F?`${F.kb.toLocaleString('es-CL')} KB${F.comentarios&&F.comentarios.length?` · ${F.comentarios.length} ${pl(F.comentarios.length,'comentario','comentarios')} del analista`:''}. Haz clic para cambiarlo.`:'PDF de hasta 3 MB o Word (.docx)'}</span></span><input type="file" id="og-file" class="sr" accept=".pdf,.docx"${oc?' disabled':''}></label>`:`<div class="f"><label for="og-texto">Observaciones recibidas</label><textarea id="og-texto" rows="7" data-ogt="1" placeholder="Pega aquí el correo o el texto del oficio">${esc(u.texto)}</textarea></div>`}
 <div class="row" style="margin-top:12px"><button type="button" class="btn" data-og="analizar"${!lista||oc||!ia()?' disabled':''}>${ic('spark')} ${oc?'Analizando…':'Analizar observaciones con IA'}</button>${sinIA?`<button type="button" class="btn sec" data-og="separar"${!lista||oc?' disabled':''}>Separar sin IA</button>`:''}<button type="button" class="btn ghost" data-og="nueva"${oc?' disabled':''}>Escribir una a mano</button></div>
 <p class="st" style="margin:8px 0 0" id="og-msg" role="status">${esc(u.msg||(ia()?`Analizar usa IA y consume créditos.${sinIA?' Separar sin IA usa la numeración del texto o los comentarios del Word.':''}`:'La IA no está disponible en esta sesión: puedes separar un texto o escribir las observaciones a mano.'))}</p>${u.err?`<div class="bloq" role="alert" style="margin:10px 0 0">${esc(u.err)}</div>`:''}`;
 if(!n)return `<section class="card"><h2>Documento de observaciones</h2><div style="height:12px"></div>${h}</section>`;
 const fu=(R.fuentes||[]).map(f=>f.nombre).join(', ');
 return `<details class="card ogmas" data-ogmas${u.mas?' open':''}><summary><span><b>Documento de observaciones</b><span class="st">${esc([fu,R.oficio?'oficio del '+O.fechaL(R.oficio):'sin fecha de oficio'].filter(Boolean).join(' · '))}</span></span></summary>${h}</details>`}

/* ---------- lista ---------- */
const TAG={pendiente:'n',propuesta:'aviso',aprobada:'ok',insumo:'error'};
const FIL=[['todas','Todas',()=>1],['resolver','Resolvibles por IA',o=>o.res==='ia'&&o.estado!=='aprobada'],['insumo','Requieren insumo',o=>o.res==='insumo'&&o.estado!=='aprobada'],['aprobadas','Aprobadas',o=>o.estado==='aprobada']];
const porSubsanar=(R,u)=>R.obs.filter(o=>o.res==='ia'&&o.estado==='pendiente'&&!u.run[o.uid]);
function barra(P,R){const u=ui(),n=porSubsanar(R,u).length,oc=Object.keys(u.run).length;
 return `<div class="ogbar"><div class="modo" role="group" aria-label="Filtrar observaciones">${FIL.map(([k,t,f])=>`<button type="button" data-og="filtro" data-v="${k}" aria-pressed="${u.filtro===k}">${t} <span class="num">${R.obs.filter(f).length}</span></button>`).join('')}</div><button type="button" class="btn" data-og="todas"${n&&!u.todas&&ia()?'':' disabled'}>${ic('spark')} ${u.todas?`Subsanando, quedan ${oc}…`:`Subsanar todas las resolvibles${n?` (${n})`:''}`}</button></div><p class="st" style="margin:0 0 14px">Cada propuesta usa IA dos veces, para corregir y para revisar, y consume créditos. Tú apruebas cada una.</p>${u.lerr?`<div class="bloq" role="alert">${esc(u.lerr)}</div>`:''}`}
const marcas=(D,t)=>D.filter(x=>x[0]==='='||x[0]===t).map(([k,s])=>k==='='?esc(s):`<${k==='-'?'del':'ins'}>${esc(s)}</${k==='-'?'del':'ins'}>`).join('');
function cambio(P,c){const D=O.diff(c.buscar,c.reemplazo);return `<div class="ogd"><div class="ogd-t">${esc(O.etiqueta(P,c.k))}</div><div class="ogd-g"><div><span class="st">Antes</span><p>${c.buscar?marcas(D,'-'):'<span class="st">Texto nuevo: se agrega al final de la sección.</span>'}</p></div><div><span class="st">Después</span><p>${c.reemplazo?marcas(D,'+'):'<span class="st">Se elimina este fragmento.</span>'}</p></div></div></div>`}
function qa(pr){const q=pr.qa;if(!q)return '';const L=q.det||[],c=q.cumple===true?'ok':q.cumple===null?'av':'er';
 return `<div class="ogqa ${c}">${ic(c==='ok'?'check':'alert')}<div><b>${c==='ok'?'El Revisor considera que cumple':c==='av'?'Sin revisión con IA':'El Revisor pide mirar algo'}</b>${q.detalle?`<p>${esc(q.detalle)}</p>`:''}${L.length?`<ul>${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${pr.editada?'<p class="st">Editaste la propuesta después de esta revisión.</p>':''}</div></div>`}
function clasif(P,o){const S=O.secciones(P),id='og-'+o.uid;return `<div class="ogcl"><div class="f"><label for="${id}-t">Tipo</label><select id="${id}-t" data-ogo="tipo|${o.uid}"><option value="FI"${o.tipo==='FI'?' selected':''}>FI · Falta de información</option><option value="OT"${o.tipo==='OT'?' selected':''}>OT · Observación técnica</option></select></div><div class="f"><label for="${id}-r">Cómo se resuelve</label><select id="${id}-r" data-ogo="res|${o.uid}">${Object.entries(O.RESOL).map(([k,t])=>`<option value="${k}"${o.res===k?' selected':''}>${t}</option>`).join('')}</select></div><div class="f"><label for="${id}-c">Sección citada</label><input id="${id}-c" type="text" data-ogo="cap|${o.uid}" value="${esc(o.cap)}" placeholder="Ej: 7.1 o Carpeta BIP"></div>
 <div class="f wide"><label for="${id}-x">Texto de la observación</label><textarea id="${id}-x" class="auto" rows="2" data-ogo="texto|${o.uid}">${esc(o.texto)}</textarea></div>
 ${o.res==='ia'?`<fieldset class="wide"><legend>Secciones que la IA puede cambiar</legend><div class="ogch">${S.map(([k,t])=>`<label><input type="checkbox" data-ogc="${o.uid}|${esc(k)}"${o.campos.includes(k)?' checked':''}> ${esc(t)}</label>`).join('')}</div></fieldset>`:''}
 <div class="wide row"><button type="button" class="btn sm" data-og="clok" data-u="${o.uid}">Listo</button><button type="button" class="btn ghost sm" data-og="elim" data-u="${o.uid}">${ui().elim===o.uid?'Confirmar eliminación':'Eliminar observación'}</button></div></div>`}
// Antecedente de la lista de esta vía que calza con lo que pide el analista, con su estado real.
function docVia(P,o){const D=docsItems(P);if(!D.length||!String(o.texto||'').trim())return '';const d=PerfilaObsVia.docDe(D,o.texto),EST={ok:'Adjunto',pend:'Pendiente',na:'No aplica'};
 if(!d)return '';return `<p class="st ogrev">${ic('file')} <span>Antecedente de esta vía: <b>${esc(d.t)}</b>. Estado: ${EST[d.st]||'Pendiente'}.${d.st==='ok'?' Lo tienes marcado como adjunto: revisa si el analista pide una versión nueva.':d.st==='na'?' Lo tienes marcado como no aplica: explica por qué en la respuesta o cámbialo.':''}</span>${d.st==='ok'?'':` <button type="button" class="lk" data-og="docok" data-u="${o.uid}" data-dk="${esc(d.k)}">Marcar como adjunto</button>`}</p>`}
function manual(P,o,abierto){const id='og-'+o.uid,ins=o.res==='insumo';return `<div class="ogm">${docVia(P,o)}${o.falta?`<p class="ogfalta">${ic('alert')} Falta: ${esc(o.falta)}</p>`:''}
 <div class="f"><label for="${id}-n">Nota o dato que tienes</label><textarea id="${id}-n" class="auto" rows="2" data-ogo="nota|${o.uid}" placeholder="Ej: certificado de dominio vigente N° 123, emitido el 05-01-2027">${esc(o.nota||'')}</textarea></div>
 <div class="ogf"><div class="f"><label for="${id}-u">Enlace al documento</label><input id="${id}-u" type="url" data-ogo="refurl|${o.uid}" value="${esc((o.ref||{}).url||'')}" placeholder="Drive, OneDrive o BIP"></div><div class="f"><span class="lb">Archivo de respaldo</span><label class="btn sec sm ogfile">${ic('file')} <span>${esc((o.ref||{}).nombre||'Elegir archivo')}</span><input type="file" class="sr" data-ogref="${o.uid}"></label><span class="h">Perfila anota solo el nombre. El archivo lo adjuntas tú en la carpeta.</span></div></div>
 <div class="f"><label for="${id}-m">Respuesta al analista</label><textarea id="${id}-m" class="auto" rows="3" data-ogo="borr|${o.uid}" placeholder="Ej: Se adjunta el certificado de dominio vigente actualizado.">${esc(o.borr||'')}</textarea></div>
 <div class="row"><button type="button" class="btn sm" data-og="manual" data-u="${o.uid}">${ic('check')} Marcar como resuelta</button>${ins&&String(o.nota||'').trim()&&ia()?`<button type="button" class="btn sec sm" data-og="conNota" data-u="${o.uid}" title="${CRED}">${ic('spark')} Corregir el estudio con esta nota (IA)</button>`:''}${abierto?`<button type="button" class="btn ghost sm" data-og="aman" data-u="${o.uid}">Cancelar</button>`:''}</div></div>`}
function propuesta(P,o){const u=ui(),pr=o.prop,ed=u.edit[o.uid],id='og-'+o.uid;
 return `<div class="ogp">${pr.cambios.length?ed?pr.cambios.map((c,i)=>`<div class="f"><label for="${id}-e${i}">Texto nuevo en ${esc(O.etiqueta(P,c.k))}</label><textarea id="${id}-e${i}" class="auto" rows="3" data-ogo="cam${i}|${o.uid}">${esc(c.reemplazo)}</textarea></div>`).join(''):pr.cambios.map(c=>cambio(P,c)).join(''):'<p class="st" style="margin:0">El estudio no cambia: la respuesta indica dónde está lo que pide el analista.</p>'}
 <div class="ogr"><span class="st">Respuesta al analista</span>${ed?`<textarea id="${id}-p" class="auto" rows="3" aria-label="Respuesta al analista" data-ogo="presp|${o.uid}">${esc(pr.respuesta)}</textarea>`:`<p>${esc(pr.respuesta)||'<span class="st">Sin respuesta.</span>'}</p>`}</div>${qa(pr)}
 <div class="row"><button type="button" class="btn sm" data-og="aprobar" data-u="${o.uid}">${ic('check')} Aprobar y aplicar</button><button type="button" class="btn sec sm" data-og="editar" data-u="${o.uid}">${ic('pen')} ${ed?'Ver los cambios':'Editar respuesta'}</button><button type="button" class="btn sec sm" data-og="reint" data-u="${o.uid}"${ia()?'':' disabled'} title="${CRED}">${ic('refresh')} Reintentar (IA)</button><button type="button" class="btn ghost sm" data-og="descartar" data-u="${o.uid}">Descartar</button></div></div>`}
function aprobada(P,o){const cs=o.via==='ia'&&o.prop?o.prop.cambios:[];return `<div class="ogp"><div class="ogr"><span class="st">Respuesta al analista</span><p>${esc(o.resp)}</p>${o.ref&&(o.ref.nombre||o.ref.url)?`<p class="st">Respaldo: ${esc([o.ref.nombre,o.ref.url].filter(Boolean).join(', '))}</p>`:''}</div>${cs.length?`<details><summary class="st">Ver ${pl(cs.length,'el cambio aplicado',`los ${cs.length} cambios aplicados`)}</summary>${cs.map(c=>cambio(P,c)).join('')}</details>`:''}<div class="row"><button type="button" class="btn ghost sm" data-og="reabrir" data-u="${o.uid}">Reabrir</button></div></div>`}
function tarjeta(P,o){const u=ui(),run=u.run[o.uid],e=u.oerr[o.uid],cl=u.ab[o.uid]==='cl',mn=u.ab[o.uid]==='man';
 const S=o.campos.map(k=>O.etiqueta(P,k)),p0=o.campos.length?pasoDeCampo(P,o.campos[0]):null,ir=p0!=null&&p0<=pasoDe(P)?`<a class="ogir" href="#p/${cur}/${p0}" data-irk="${esc(o.campos[0])}" data-paso="${p0}">Ir a la sección</a>`:'';
 let c='';if(run)c=`<p class="ogrun" role="status"><i class="ogsp" aria-hidden="true"></i>${esc(run)}</p>`;else if(cl)c=clasif(P,o);else if(o.estado==='aprobada')c=aprobada(P,o);else if(o.estado==='propuesta'&&o.prop)c=propuesta(P,o);
 else if(o.res==='insumo'||mn)c=manual(P,o,mn&&o.res!=='insumo');
 else c=`<div class="row"><button type="button" class="btn sm" data-og="proponer" data-u="${o.uid}"${ia()?'':' disabled'} title="${CRED}">${ic('spark')} Proponer corrección con IA</button><button type="button" class="btn sec sm" data-og="aman" data-u="${o.uid}">Responder a mano</button></div>`;
 return `<article class="card ogc ${o.estado}" id="obs-${o.uid}" aria-label="${o.id}"><header><b class="num">${o.id}</b><span class="tag n" title="${o.tipo==='FI'?'Falta de información':'Observación técnica'}">${o.tipo}</span>${o.cap?`<span class="ogcap">${/^\d/.test(o.cap)?'Sección ':''}${esc(o.cap)}</span>`:''}<span class="tag ${TAG[o.estado]}">${O.ESTADOS[o.estado]}</span>${!run&&!cl&&o.estado!=='aprobada'?`<button type="button" class="lk" data-og="clas" data-u="${o.uid}">Clasificación</button>`:''}</header>
 ${cl?'':`<p class="ogtx">${esc(o.texto)||'<span class="st">Sin texto todavía.</span>'}</p>${o.revisar?`<p class="st ogrev">${ic('alert')} ${esc(o.revisar)}</p>`:''}${o.estado==='aprobada'?'':`<p class="st ogse">${O.RESOL[o.res]}${S.length?` · ${esc(S.join(', '))}`:''} ${ir}</p>`}`}${e?`<div class="bloq" role="alert">${esc(e)}</div>`:''}${c}</article>`}
function vista(P){const R=ronda(P),u=ui();if(!R||!R.obs.length)return `<div class="og">${ingesta(P,R)}</div>`;const f=(FIL.find(x=>x[0]===u.filtro)||FIL[0])[2],L=R.obs.filter(f);
 return `<div class="og">${ingesta(P,R)}${barra(P,R)}${L.map(o=>tarjeta(P,o)).join('')||'<p class="st" style="padding:18px 0;text-align:center">No hay observaciones en este filtro.</p>'}</div>`}

/* ---------- panel derecho ---------- */
function panel(P){const R=ronda(P);plz(P,R);const c=O.cuenta(R),z=R&&O.plazo(R,hoyISO()),bk=(t,h)=>`<section class="blk"><h3><span>${t}</span></h3>${h}</section>`,mb=(L)=>`<div class="mbar">${L.map(([t,n,col])=>`<div><span>${t}<b>${n}</b></span><span class="bar"><i style="width:${c.total?n/c.total*100:0}%;background:${col}"></i></span></div>`).join('')}</div>`;
 if(!R||!c.total)return bk('Avance','<p class="st" style="margin:0">El resumen aparece al ingresar las observaciones.</p>')+(z?bloquePlazo(z,bk):'');
 return bk('Avance',`<div class="anillo">${ring(Math.round(c.aprobadas/c.total*100),76,7,c.abiertas?'var(--accent)':'var(--success)')}<div><b class="num">${c.aprobadas} / ${c.total} ${pl(c.total,'observación aprobada','observaciones aprobadas')}</b>${c.propuestas?`<span class="st">${c.propuestas} ${pl(c.propuestas,'propuesta espera','propuestas esperan')} tu decisión</span>`:c.abiertas?'':'<span class="st">Lista para responder</span>'}</div></div>`)
  +(z?bloquePlazo(z,bk):bk('Plazo',`<p class="st" style="margin:0">Ingresa la fecha del oficio${R.plazo?'':' y el plazo'} para ver los días que quedan.</p>`))
  +bk('Tipo',mb([['FI · Falta de información',c.FI,'var(--g3)'],['OT · Observación técnica',c.OT,'var(--g1)']]))+bk('Resolución',mb([['Resolvibles por IA',c.ia,'var(--g1)'],['Requieren insumo',c.insumo,'var(--g3)']]))}
function bloquePlazo(z,bk){const v=z.quedan<0,col=v||z.quedan<=7?'var(--danger)':z.quedan<=30?'var(--warning)':'var(--accent)',n=Math.abs(z.quedan);return bk('Plazo',`<b class="num ogdias"${v||z.quedan<=7?' style="color:var(--bad)"':''}>${v?`Vencido hace ${n} ${pl(n,'día','días')}`:z.quedan===0?'Vence hoy':`${pl(n,'Queda','Quedan')} ${n} ${pl(n,'día','días')}${z.habil?pl(n,' hábil',' hábiles'):''}`}</b><div class="bar" style="margin:8px 0 6px"><i style="width:${Math.min(100,z.usados/z.total*100)}%;background:${col}"></i></div><p class="st num" style="margin:0">Vence el ${O.fechaL(z.vence)} (${z.total} días ${z.habil?'hábiles':'corridos'})${z.habil?'. Confirma la fecha en el BIP: no se cuentan feriados locales':''}</p>`)}
const pieFirma=P=>{const c=O.cuenta(ronda(P));return cur+'|'+c.total+'|'+c.abiertas+'|'+!!eligBloqueo(P)+'|'+(ronda(P)||{}).n};
function pie(P){const c=O.cuenta(ronda(P)),bl=eligBloqueo(P);return `<button class="btn" type="button" data-og="xest"${bl||!c.aprobadas?' disabled':''}>${ic('dl')} Exportar estudio corregido (.docx)</button><button class="btn sec" type="button" data-og="xmin"${c.total?'':' disabled'}>${ic('dl')} Exportar Minuta de Respuestas (.docx)</button><span id="og-dl" class="st" role="status"></span><p class="st" style="margin:0">${bl?esc(bl):`Sin IA. ${c.abiertas&&c.total?`${pl(c.abiertas,'La observación sin aprobar sale como pendiente',`Las ${c.abiertas} sin aprobar salen como pendientes`)} en la minuta.`:'El estudio sale con los textos aprobados, sin volver a redactar.'}`}</p>`}

/* ---------- acciones ---------- */
const busca=(P,u)=>{for(const R of O.rondas(P)){const o=R.obs.find(x=>x.uid===u);if(o)return [R,o]}return [null,null]};
const mens=e=>e&&e.code==='rate_limited'?'Llegaste al límite de uso de IA. Intenta en un rato.':e&&e.code==='not_granted'?'La sesión no tiene permiso para usar IA: '+(e.message||''):(e&&e.message)||'No se pudo completar. Intenta de nuevo.';
const asegura=P=>ronda(P)||O.nuevaRonda(P);
function recibe(u,R,F,L,conIA){if(!L.length){u.err='No se encontraron observaciones en el documento. Prueba con "Pegar texto" o escríbelas a mano.';return}
 O.agrega(R,L);R.fuentes=(R.fuentes||[]).concat({nombre:F.nombre,tipo:F.tipo,ia:conIA,fecha:new Date().toISOString()});Object.assign(u,{F:null,texto:'',mas:false,err:'',filtro:'todas'})}
async function analizar(){const P=P_(),id=cur,u=ui(),sm=iaDe(P);if(!P||!sm||u.lee)return;const F=u.modo==='texto'?{tipo:'texto',nombre:'Texto pegado',texto:u.texto}:u.F;if(!F)return;const R=asegura(P);
 u.lee=true;u.err='';u.msg='Leyendo el documento y separando las observaciones…';pinta(id);let L=null,er='';try{L=await O.parser(sm,P,F,docsItems(P))}catch(e){er=mens(e)}
 u.lee=false;u.msg='';if(L){recibe(u,R,F,L,true);guarda(id,P)}else u.err=er;pinta(id)}
async function proponer(id,P,o){const u=UI[id],sm=iaDe(P);if(!sm||u.run[o.uid]&&u.run[o.uid]!=='En espera…')return;delete u.oerr[o.uid];delete u.edit[o.uid];delete u.ab[o.uid];
 const st=m=>{u.run[o.uid]=m;pinta(id)};st('Corrector: preparando el cambio…');let e=null;
 try{useP(P);const motor=G;await O.subsanar(sm,P,motor,o,st)}catch(x){e=x;u.oerr[o.uid]=mens(x)}
 delete u.run[o.uid];guarda(id,P);pinta(id);if(e)throw e}
// Varias a la vez, con tope de tres; si se acaba el cupo de IA, las que faltan quedan pendientes.
async function todas(){const P=P_(),id=cur,u=ui(),R=ronda(P);if(!R||u.todas||!ia())return;const Q=porSubsanar(R,u);if(!Q.length)return;u.todas=true;u.lerr='';Q.forEach(o=>u.run[o.uid]='En espera…');pinta(id);let corta=false,mal=0;
 await Promise.all([0,1,2].map(async()=>{while(Q.length&&!corta){const o=Q.shift();try{await proponer(id,P,o)}catch(e){mal++;if(e&&(e.code==='rate_limited'||e.code==='not_granted'||e.code==='plan')){corta=true;u.lerr=mens(e)}}}}));
 Q.forEach(o=>delete u.run[o.uid]);u.todas=false;if(mal&&!u.lerr)u.lerr=`${mal} ${pl(mal,'observación no se pudo','observaciones no se pudieron')} procesar. El motivo está en cada una.`;pinta(id)}
async function exportar(b,que){const P=P_(),R=ronda(P),id=cur;if(!P||!R)return;const st=()=>el('og-dl'),di=t=>{const n=st();if(n&&cur===id)n.textContent=t};b.disabled=true;di(que==='est'?'Generando mapas y gráficos…':'Armando la minuta…');
 try{const nom=String(P.meta.nombre||'proyecto').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w]+/g,'_').slice(0,50);let doc,f;
  if(que==='est'){const [ctx]=await figurasDe(P);di('Armando el Word…');useP(P);doc=G.buildDoc(P,window.docx,ctx).doc;f=`Estudio_corregido_Ronda_${R.n}_${nom}.docx`}
  else{doc=O.minuta(P,R,window.docx,{hoy:hoyISO(),via:VNOM[viaV(P)]});f=`Minuta_Respuestas_Ronda_${R.n}_${nom}.docx`}
  await guardarArchivo(f,await window.docx.Packer.toBlob(doc));di('Listo.')}
 catch(e){di(/declin|cancel|abort/i.test(String(e&&(e.code||e.message)))?'Descarga cancelada.':'No se pudo descargar: '+(e&&e.message||e))}
 if(cur===id){b.disabled=false}}
async function toma(f){const u=ui(),id=cur;if(!f||u.lee)return;u.err='';u.F=null;u.msg='Abriendo el archivo…';pinta(id);try{u.F=await O.leerArchivo(f)}catch(e){u.err=e.message||String(e)}u.msg='';pinta(id)}
function foco(o){const n=el('obs-'+o.uid);if(n)n.scrollIntoView({block:'nearest'})}

document.addEventListener('click',e=>{const t=e.target.closest('[data-og]');if(!t||!P_()||t.disabled)return;const P=P_(),u=ui(),[R,o]=t.dataset.u?busca(P,t.dataset.u):[ronda(P),null],id=cur,ok=()=>{touch();pinta()};
 if(t.dataset.og!=='elim')u.elim='';
 switch(t.dataset.og){
  case 'modo':u.modo=t.dataset.v;u.err='';return pinta();
  case 'filtro':u.filtro=t.dataset.v;return pinta();
  case 'analizar':return void analizar();
  case 'separar':{const F=u.modo==='texto'?{tipo:'texto',nombre:'Texto pegado',texto:u.texto}:u.F;if(!F)return;u.err='';recibe(u,asegura(P),F,O.sinIA(P,F),false);return ok()}
  case 'nueva':{const r=asegura(P),[x]=O.agrega(r,[{tipo:'OT',texto:'',res:'ia'}]);u.ab[x.uid]='cl';u.filtro='todas';u.mas=false;ok();const n=el('og-'+x.uid+'-x');if(n){n.focus({preventScroll:true});n.scrollIntoView({block:'center'})}return}
  case 'ronda':{const r=O.nuevaRonda(P);touch();location.hash=`#p/${cur}/o/${r.n}`;return}
  case 'todas':return void todas();
  case 'proponer':case 'reint':return void proponer(id,P,o).catch(()=>{});
  case 'conNota':o.res='ia';if(!o.campos.length){const c=O.clasifica(P,o.texto+' '+o.nota),k=PerfilaAg.clasificarObs(P,{t:o.texto,tipo:'auto_ia'}).campo;o.campos=c.campos.length?c.campos:k?[k]:[]}return void proponer(id,P,o).catch(()=>{});
  case 'clas':u.ab[o.uid]='cl';return pinta();
  case 'clok':delete u.ab[o.uid];if(o.estado!=='propuesta')o.estado=O.estadoBase(o);return ok();
  case 'elim':if(u.elim!==o.uid){u.elim=o.uid;return pinta()}u.elim='';R.obs=R.obs.filter(x=>x!==o);return ok();
  case 'docok':docSet(P,t.dataset.dk,'ok');return ok();
  case 'aman':u.ab[o.uid]=u.ab[o.uid]==='man'?'':'man';return pinta();
  case 'editar':u.edit[o.uid]=!u.edit[o.uid];return pinta();
  case 'descartar':O.descartar(o);delete u.edit[o.uid];delete u.oerr[o.uid];return ok();
  case 'aprobar':{useP(P);const r=O.aprobar(P,o);if(r.ok){delete u.oerr[o.uid];delete u.edit[o.uid]}else u.oerr[o.uid]=r.error;ok();return foco(o)}
  case 'manual':{const r=O.resolverManual(o,o.borr);if(r.ok){delete u.oerr[o.uid];delete u.ab[o.uid]}else u.oerr[o.uid]=r.error;ok();return foco(o)}
  case 'reabrir':{const r=O.reabrir(P,o);if(r.revertido===false)u.oerr[o.uid]='La reabrí, pero el texto del estudio se editó después de aprobarla y no lo cambié. Revísalo en su sección.';return ok()}
  case 'xest':return void exportar(t,'est');case 'xmin':return void exportar(t,'min')}});
document.addEventListener('input',e=>{const t=e.target,D=t.dataset||{},P=P_();if(!P)return;if(t.matches&&t.matches('.og textarea.auto')){t.style.height='auto';t.style.height=t.scrollHeight+2+'px'}
 if(D.ogt){const u=ui(),a=u.texto.trim().length>20;u.texto=t.value;if(a!==(t.value.trim().length>20))pinta();return}
 if(D.ogr){if(D.ogr==='oficio'&&t.value&&!/^20\d\d-/.test(t.value))return;const R=asegura(P);if(D.ogr==='plazo'){const n=parseInt(t.value,10);if(!(n>0&&n<1000))return;R.plazo=n}else R.oficio=t.value;touch();return}
 if(D.ogo){const [k,u]=D.ogo.split('|'),[,o]=busca(P,u);if(!o)return;
  if(k==='refurl')o.ref=Object.assign({},o.ref,{url:t.value.trim()});else if(k==='presp'){o.prop.respuesta=t.value;o.prop.editada=true}else if(/^cam\d+$/.test(k)){o.prop.cambios[+k.slice(3)].reemplazo=t.value;o.prop.editada=true}else if(k==='tipo'||k==='res')return;else{o[k]=t.value;if(k==='texto')delete o.revisar}
  touch()}});
document.addEventListener('change',e=>{const t=e.target,D=t.dataset||{},P=P_();if(!P)return;
 if(t.id==='og-file'){toma(t.files&&t.files[0]);t.value='';return}
 if(D.ogref){const [,o]=busca(P,D.ogref),f=t.files&&t.files[0];if(o&&f){o.ref=Object.assign({},o.ref,{nombre:f.name});touch();pinta()}return}
 if(D.ogc){const i=D.ogc.indexOf('|'),[,o]=busca(P,D.ogc.slice(0,i)),k=D.ogc.slice(i+1);if(!o)return;o.campos=t.checked?o.campos.concat(k):o.campos.filter(x=>x!==k);touch();return}
 if(D.ogo){const [k,u]=D.ogo.split('|'),[,o]=busca(P,u);if(!o)return;if(k==='tipo')o.tipo=t.value;else if(k==='res'){o.res=t.value;if(o.estado!=='aprobada'){delete o.prop;o.estado=O.estadoBase(o)}}else{if(k==='nota'&&o.res==='insumo')setTimeout(pinta,0);return}touch();pinta()}});
document.addEventListener('toggle',e=>{if(e.target.matches&&e.target.matches('[data-ogmas]')&&cur)ui().mas=e.target.open},true);
// Arrastrar y soltar: fuera de la zona, el navegador no debe abrir el archivo y perder la página.
['dragover','drop'].forEach(n=>document.addEventListener(n,e=>{if(VISTA!=='o'||!P_()||!(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')))return;e.preventDefault();const d=e.target.closest&&e.target.closest('#og-drop');if(n==='dragover'){e.dataTransfer.dropEffect=d?'copy':'none';const z=el('og-drop');if(z)z.classList.toggle('sobre',!!d)}else{const z=el('og-drop');if(z)z.classList.remove('sobre');if(d)toma(e.dataTransfer.files[0])}}));
document.addEventListener('dragleave',e=>{const z=el('og-drop');if(z&&e.target===z)z.classList.remove('sobre')});
return {encabezado,vista,panel,pie,pieFirma,altos}})();
