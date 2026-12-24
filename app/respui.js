/* Perfila · tarjetas de las tablas de respaldo en los pasos de la aplicación (window.PerfilaRespUI).
   Solo dibuja: qué tablas pide cada vía y sus sumas salen de respaldo.js. La llama sec() de appflow.js.
   Cada tabla aparece en el paso cuyo capítulo la usa, así el botón "Ir" de las observaciones llega a ella. */
window.PerfilaRespUI=(function(){
'use strict';
const R=window.PerfilaResp,abiertas=new Set();
const bloques=(P,i)=>{const caps=(SECS[i]||{}).caps||[],C=R.cfg(P);return R.ORDEN.filter(k=>C[k]&&(caps.includes(C[k].cap)||(i===0&&C[k].cap===0)))};
const uni=(k,v)=>k==='pma'||k==='exist'?v.toLocaleString('de-DE',{maximumFractionDigits:2})+' m²':'$'+fmt(v);
const SUMA=['pma','dot','eq','obra','cons','mant','hon'];
function pie(P,k){const e=R.estado(P).find(x=>x.k===k);if(!e)return '';const con=SUMA.includes(k)||(k==='exist'&&!e.c.lineal),t=[];
 if(!e.n)t.push(e.ref?`Hoy el estudio usa ${uni(k,e.usado)}, un valor de referencia que no es de tu proyecto.`:con&&e.usado?`Hoy el estudio usa ${uni(k,e.usado)}, sin desglose.`:'Todavía no tiene datos.');
 else{if(con)t.push(`Suma: ${uni(k,e.suma)}.`);if(e.faltan)t.push(e.faltan===1?'Falta 1 dato.':`Faltan ${e.faltan} datos.`);
  if(con&&e.completo)t.push(e.usado&&Math.abs(e.usado-e.suma)>2?`El estudio usa ${uni(k,e.usado)}: las dos cifras deben ser iguales.`:'El estudio usa esta suma.')}
 return t.join(' ')}
const est=(P,k)=>{const e=R.estado(P).find(x=>x.k===k);return !e||!e.n?['Pendiente','w']:e.faltan?[`Faltan ${e.faltan}`,'w']:e.est?['Estimada','w']:['Completa','ok']};
function una(P,k){const c=R.cfg(P)[k],B=R.BLOQUES[k],n=((P.resp||{})[k]||[]).length,[et,cl]=est(P,k),cols=R.colsDe(P,k,c);
 return `<details class="rpt" data-rpd="${k}"${abiertas.has(cur+k)?' open':''}><summary><b>${esc(c.titulo||B.t)}</b><span class="tag ${cl==='ok'?'ok':'n'}" data-rpe="${k}">${et}</span></summary>
 <p class="sub">${esc(B.ayuda)}</p>${n?TB('resp.'+k,cols):`<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn sec sm" data-rpbase="${k}">Empezar con las filas sugeridas</button><button type="button" class="btn ghost sm" data-add="resp.${k}">+ Agregar fila</button></div>`}
 <p class="sub num" data-rpp="${k}" style="margin:10px 0">${esc(pie(P,k))}</p>
 ${n&&R.ESTIMABLES.includes(k)?`<label class="ck" style="margin:0 0 10px"><input type="checkbox" data-rpest="${k}"${R.estimada(P,k)?' checked':''}> Son valores estimados: todavía no tengo el plano, la cotización o el dato oficial</label>`:''}
 <div class="f wide"><label for="rpx-${k}">Pegar desde Excel</label><textarea id="rpx-${k}" rows="2" placeholder="Copia las celdas en Excel y pégalas aquí. Orden de las columnas: ${esc(cols.map(x=>x.t).join(', '))}"></textarea></div>
 <button type="button" class="btn ghost sm" style="margin:8px 0" data-rppega="${k}">Agregar las filas pegadas</button></details>`}
function tarjetas(P,i){R.asegura(P);R.ORDEN.forEach(k=>{NEWROW['resp.'+k]=()=>R.nueva(projs[cur],k)});const L=bloques(P,i);if(!L.length)return '';
 return card('Tablas de respaldo',L.map(k=>una(P,k)).join(''),'Cada total del estudio sale de una de estas tablas y Perfila lo suma solo. La celda que quede vacía sale marcada como pendiente en el Word.')}
function vivo(P){document.querySelectorAll('[data-rpp]').forEach(e=>{e.textContent=pie(P,e.dataset.rpp)});document.querySelectorAll('[data-rpe]').forEach(e=>{const [t,c]=est(P,e.dataset.rpe);e.textContent=t;e.className='tag '+(c==='ok'?'ok':'n')})}
const pinta=()=>{touch();pintaSec(document.getElementById('sec'))};
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.rpd;if(!k||!cur)return;abiertas[e.target.open?'add':'delete'](cur+k)},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-rpbase],[data-rppega]');if(!b||!cur)return;const P=projs[cur],k=b.dataset.rpbase||b.dataset.rppega;R.asegura(P);abiertas.add(cur+k);
 if(b.dataset.rpbase){const c=R.cfg(P)[k]||{},w=R.nueva(P,k);let X=null;try{X=typeof DCDATA!=='undefined'&&DCDATA?PreinvGen.contexto(P,DCDATA):null}catch(e){}P.resp[k]=R.baseDe(P,k,X,c).map(r=>w.map((x,i)=>r[i]==null?x:r[i]));if(!P.resp[k].length)P.resp[k]=[w];pinta();return}
 const t=document.getElementById('rpx-'+k),L=R.pegar(P,k,t.value);if(!L.length){t.focus();return}
 P.resp[k]=R.filas(P,k).concat(L);pinta()});
// Casilla de valores estimados: el Word los imprime como referenciales.
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.rpest;if(!k||!cur)return;const P=projs[cur];R.asegura(P);P.resp.est=Object.assign({},P.resp.est,{[k]:e.target.checked?1:0});touch();vivo(P)});
// Al salir de una celda se repinta: si la tabla quedó completa, los demás campos del paso muestran la cifra nueva.
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.tk;if(!k||!k.startsWith('resp.')||!cur)return;
 if(e.target.tagName==='SELECT'){const [c,i,j]=k.split('|');get(projs[cur],c)[+i][+j]=e.target.value;touch()}
 const b=k.slice(5).split('|')[0],s=R.estado(projs[cur]).find(x=>x.k===b);if(s&&s.completo)setTimeout(()=>pintaSec(document.getElementById('sec')),0)});
return {tarjetas,vivo}})();
