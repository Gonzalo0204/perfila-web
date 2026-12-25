/* Perfila · Condiciones de admisibilidad (núcleo compartido, window.PerfilaAdm).
   Una sola pregunta en el paso 1, "¿Se cumple alguna de estas condiciones?", y las observaciones que salen de la respuesta.
   Aquí no hay reglas: cada vía declara las suyas en admis(P), en su propio archivo (viascfg.js para FRIL, Circular 33 y FNDR 8 %;
   gen2.js para el SNI y deporte; aps.js para CESFAM). El menor a 5.000 UTM conserva su lista en s31.js y el SAR no tiene preguntas.
   Condición: {k clave única con el prefijo de su vía, t texto de la casilla, q pregunta completa si es la única, h ayuda,
   n 'error' o 'aviso', m mensaje al marcarla, con su fuente}. Sin fuente que valga en la región, la condición solo avisa.
   La respuesta queda en P.adm = {clave:'si'|'no'}. */
(function(root){
'use strict';
const f=(M,P)=>{try{return M&&M.admis?M.admis(P)||[]:[]}catch(e){return []}};
function lista(P){if(!P)return [];
 if(P.v&&P.v.via)return f(root.PerfilaVia,P);
 if(!P.g||(root.PerfilaS31&&root.PerfilaS31.es(P)))return [];
 return f(root.PerfilaG2,P).concat(root.PerfilaAPS&&root.PerfilaAPS.es(P)?f(root.PerfilaAPS,P):[])}
const val=(P,k)=>((P&&P.adm)||{})[k]||'';
const si=(P,k)=>val(P,k)==='si';
/** 'si', 'no' o '' (sin responder, o con una condición nueva porque cambió la vía, la tipología o la región). */
function modo(P,L){L=L||lista(P);if(L.some(x=>si(P,x.k)))return 'si';if(L.length&&L.every(x=>val(P,x.k)==='no'))return P.admModo==='si'?'si':'no';return P.admModo==='si'?'si':''}
/** Contesta la pregunta: 'no' deja todas en no; 'si' abre la lista para marcar. */
function responder(P,m){const A=P.adm=P.adm||{},L=lista(P);P.admModo=m;L.forEach(({k})=>{if(m==='no'||!A[k])A[k]='no'});if(m==='si'&&L.length===1&&L[0].q)A[L[0].k]='si'}
function marcar(P,k,v){const A=P.adm=P.adm||{};lista(P).forEach(x=>{if(!A[x.k])A[x.k]='no'});A[k]=v?'si':'no';P.admModo='si'}
/** Observaciones del paso 1. Sin responder es un aviso: un proyecto antiguo no se bloquea. */
function observaciones(P){const L=lista(P);if(!L.length)return [];const M=L.filter(x=>si(P,x.k));
 if(M.length)return M.map(x=>({cap:0,nivel:x.n||'aviso',t:x.m,adm:x.k}));
 const m=modo(P,L);if(m==='no')return [];
 return [{cap:0,nivel:'aviso',t:m==='si'?'Condiciones de admisibilidad: respondiste que se cumple alguna, pero no marcaste cuál.':'Condiciones de admisibilidad: responde la pregunta del paso 1. Con ella Perfila revisa si el proyecto puede postular por esta vía.',adm:'*'}]}

// ---------- pantalla ----------
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function tarjeta(P){const L=lista(P);if(!L.length)return '';const m=modo(P,L),una=L.length===1&&L[0].q,on=v=>m===v?' on':'',ch=v=>m===v?' checked':'';
 const op=(v,t,s)=>`<label class="segop${on(v)}"><input type="radio" id="admm_${v}" name="admm" data-admm="${v}"${ch(v)}> ${t} <span>${s}</span></label>`;
 const seg=`<div class="seg" role="radiogroup" aria-label="Condiciones de admisibilidad">${una?op('no','No','Es lo habitual')+op('si','Sí',esc(L[0].h||'Se avisa qué corresponde hacer')):op('no','No, ninguna','Es lo habitual')+op('si','Sí, alguna','Marca cuáles')}</div>`;
 if(una)return `<div class="f wide" id="adm" tabindex="-1" style="margin-top:16px"><label>${esc(L[0].q)}</label>${seg}</div>`;
 const ul=`<ul class="excl31">${L.map(x=>`<li><label class="${m==='si'?'':'off'}"><input type="checkbox" id="admk_${x.k}" data-admk="${x.k}"${si(P,x.k)?' checked':''}${m==='si'?'':' disabled'}><span>${esc(x.t)}${x.h?`<small>${esc(x.h)}</small>`:''}</span></label></li>`).join('')}</ul>`;
 return `<div class="f wide" id="adm" tabindex="-1" style="margin-top:16px"><label>¿Se cumple alguna de estas condiciones?</label>${seg}${m==='no'?`<details class="excl31d"><summary class="st">Ninguna de las ${L.length} condiciones. Ver la lista</summary>${ul}</details>`:ul}</div>`}

const API={lista,modo,si,val,responder,marcar,observaciones,tarjeta};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaAdm=API;
if(typeof document==='undefined'||typeof document.addEventListener!=='function')return;
document.addEventListener('change',e=>{const el=e.target,P=typeof cur!=='undefined'&&cur?projs[cur]:null;if(!P||!el.dataset||!(el.dataset.admm||el.dataset.admk))return;
 if(el.dataset.admm)responder(P,el.dataset.admm);else marcar(P,el.dataset.admk,el.checked);
 touch();setTimeout(rerenderSec,0)},true);
})(typeof window!=='undefined'?window:globalThis);
