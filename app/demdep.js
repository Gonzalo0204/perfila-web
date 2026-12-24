/* Perfila · demanda deportiva con respaldo (window.PerfilaDep). Tipología 'deporte' en SNI y proyecto menor a 5.000 UTM.
   Reemplaza el coeficiente fijo por la estructura de la Metodología de Infraestructura Deportiva del MDSF (2016), punto 2.3.1:
   deportistas × duración × veces por semana. Los datos viven en P.g.dep; g.coef pasa a ser un resultado (sync).
   modo 'pot': población × % deportistas × % que usa canchas × veces × horas × semanas.
   modo 'org': suma de clubes, escuelas y talleres (g.dep.org = [[nombre, personas, veces, horas, respaldo]]).
   Sin P.g.dep rige el coeficiente escrito a mano, como antes. */
(function(root){
const num=x=>{if(typeof x==='number')return isFinite(x)?x:0;const n=parseFloat(String(x??'').replace(/\./g,'').replace(',','.'));return isFinite(n)?n:0};
const fmt=x=>Math.round(num(x)).toLocaleString('de-DE'),dec=x=>String(Math.round(num(x)*100)/100).replace('.',',');
// 23%: MDSF 2016, pág. 36 (practicantes 17,3% + mitad de los medianamente practicantes 12,1%). 17%: ENAFD 2024, Mindep, 5 años y más.
// Veces, horas y semanas son supuestos prudentes; 48 semanas equivalen a los 240 días al año con que oferta.js estima las canchas.
const BASE={pot:23,usa:17,vec:1,dur:1,sem:48};
const es=P=>!!(P&&P.g&&P.g.tip==='deporte'&&!(P.v&&P.v.via));
const activa=P=>es(P)&&!!P.g.dep&&(P.g.dep.modo==='pot'||P.g.dep.modo==='org');
const filas=P=>((P.g.dep||{}).org||[]).filter(r=>num(r[1])&&num(r[2])&&num(r[3]));
const anualOrg=P=>filas(P).reduce((a,r)=>a+num(r[1])*num(r[2])*num(r[3]),0)*num(P.g.dep.sem);
function activar(P,modo){if(!es(P))return;P.g.dep=Object.assign({},BASE,{org:[]},P.g.dep||{},{modo});sync(P)}
// Coeficiente resultante. null si no hay cálculo activo o le faltan datos.
function coef(P){if(!activa(P))return null;const d=P.g.dep;
 if(d.modo==='org'){const t=anualOrg(P),p=num(P.g.pobObj);return t&&p?t/p:null}
 return Math.round(num(d.pot)/100*num(d.usa)/100*num(d.vec)*num(d.dur)*num(d.sem)*100)/100||null}
function sync(P){const c=coef(P);if(c!=null)P.g.coef=c;return c}
const deportistas=P=>num(P.g.pobObj)*num(P.g.dep.pot)/100*num(P.g.dep.usa)/100;
// Explicación para el Word, la pantalla y los agentes. '' sin cálculo activo.
function frase(P){if(coef(P)==null)return '';const d=P.g.dep;
 if(d.modo==='org'){const F=filas(P),n=F.length;return `El cálculo reúne el uso declarado por ${n} ${n===1?'organización deportiva':'organizaciones deportivas'} del área de influencia, según la Metodología de Infraestructura Deportiva del MDSF (2016), que admite el número de socios y las solicitudes de uso como fuente: ${fmt(F.reduce((a,r)=>a+num(r[1]),0))} personas, con sus veces por semana y horas por sesión, durante ${dec(d.sem)} semanas al año.`}
 const p0=num(d.pot)===BASE.pot,u0=num(d.usa)===BASE.usa;
 return `El cálculo sigue la estructura de la Metodología de Infraestructura Deportiva del MDSF (2016): deportistas potenciales por duración y veces por semana. Se considera deportista potencial al ${dec(d.pot)}% de la población objetivo${p0?', proporción nacional que indica esa metodología':', supuesto de la unidad formuladora'}, y que el ${dec(d.usa)}% de ellos usa este tipo de recinto${u0?', proporción de la población de 5 años y más que declara usar canchas deportivas en la Encuesta Nacional de Actividad Física y Deporte 2024 del Ministerio del Deporte':', supuesto de la unidad formuladora'}. Son ${fmt(deportistas(P))} personas, con ${dec(d.vec)} ${num(d.vec)===1?'vez':'veces'} por semana, ${dec(d.dur)} ${num(d.dur)===1?'hora':'horas'} por sesión y ${dec(d.sem)} semanas al año, frecuencia y duración que son supuestos del estudio.`}
// Cambia en los textos las cifras de demanda y déficit anteriores por las vigentes. a y b: PerfilaG2.cifrasDemanda antes y después.
function reCifras(t,a,b){t=String(t||'');if(!t||!a||!b)return t;const M=new Map();
 const vig=new Set((b.validas||[]).map(v=>Math.abs(Math.round(v))));
 ['demanda_anio_base','demanda_anio_1','demanda_ultimo_anio','demanda_promedio','deficit_anio_base','deficit_anio_1','deficit_ultimo_anio'].forEach(k=>{const x=Math.round(a[k]),y=Math.round(b[k]);
  if(!x||isNaN(y)||vig.has(Math.abs(x))||x===y||x<0!==y<0||Math.abs(x)<1000||Math.abs(x)===Math.round(a.poblacion_objetivo_base)||Math.abs(x)===Math.round(a.oferta_actual))return;M.set(fmt(Math.abs(x)),fmt(Math.abs(y)))});
 if(!M.size)return t;
 return t.split(/(?<=[.!?])(?=\s+[A-ZÁÉÍÓÚÑ¿¡(])|(?=\n)/).map(o=>/demanda|d[ée]ficit|brecha|super[áa]vit|usuarios-hora/i.test(o)?o.replace(/(?<![\d.,$])\d{1,3}(?:\.\d{3})+(?![\d]|[.,]\d)/g,n=>M.get(n)||n):o).join('')}
const API={BASE,es,activa,activar,coef,sync,frase,filas,anualOrg,deportistas,reCifras,dec,fmt};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaDep=API;

/* ---------- pantalla ---------- */
if(typeof document==='undefined'||typeof document.addEventListener!=='function')return;
const P_=()=>typeof cur!=='undefined'&&cur?projs[cur]:null,cifras=P=>PerfilaG2.cifrasDemanda(P,PerfilaG2.calc(P));
function resumen(P){const d=P.g.dep||{};if(coef(P)==null)return `<p class="st" style="margin:0">${d.modo==='org'&&!num(P.g.pobObj)?'Falta la población objetivo.':'Completa los datos para ver el resultado.'}${d.modo==='org'?' Mientras tanto se usa el valor anterior.':''}</p>`;
 const C=PerfilaG2.calc(P),D=C.proy[0][2],b=D-C.of;
 return `<p style="margin:0">${d.modo==='org'?`<b>${fmt(filas(P).reduce((a,r)=>a+num(r[1]),0))} personas</b> en ${filas(P).length} ${filas(P).length===1?'organización':'organizaciones'}`:`<b>${fmt(deportistas(P))} personas</b> usarían las canchas`}: demanda de <b>${fmt(D)} usuarios-hora al año</b>. Oferta actual: <b>${fmt(C.of)}</b>. ${b>0?`Faltan <b>${fmt(b)}</b>.`:`Hoy sobran <b>${fmt(-b)}</b>: con estos datos no faltan horas de cancha.`}</p>`}
const viejas=P=>{const r=(P.g.dep||{}).ref,c=r&&cifras(P);return !!(c&&Math.round(r.demanda_anio_base)!==Math.round(c.demanda_anio_base))};
const pie=P=>`${resumen(P)}${viejas(P)?`<div class="row" style="margin-top:8px"><button type="button" class="btn sm" data-deptxt="1">Actualizar los textos con esta demanda</button><span class="st">Sin IA. Cambia las cifras anteriores en todos los pasos.</span></div>`:''}`;
function tarjeta(P){if(!es(P))return '';const d=P.g.dep||{},m=activa(P)?d.modo:'',b=(k,t)=>`<button type="button" data-depmodo="${k}" aria-pressed="${m===k}">${t}</button>`;
 return `<div class="f wide" id="dep" tabindex="-1"><label>¿Cuánta gente usaría la cancha?</label><div class="modo" role="group" aria-label="Cómo se calcula la demanda">${b('org','Con clubes y talleres del sector')}${b('pot','Con datos nacionales')}</div>
 ${!m?`<p class="st" style="margin:8px 0">Hoy el estudio usa ${dec(P.g.coef)} horas de deporte al año por habitante, un número sin fuente oficial. Elige una de las dos formas para respaldarlo.</p>`
 :m==='org'?`<p class="st" style="margin:8px 0">Es la forma más sólida ante el analista. Anota cada club, escuela o taller que usa o pide cancha. Pide a cada uno una carta o la nómina de socios.</p>${TB('g.dep.org',[{t:'Organización',w:200},{t:'Personas',n:1},{t:'Veces por semana',n:1},{t:'Horas por vez',n:1},{t:'Respaldo',w:160}])}<div class="grid" style="margin-top:10px">${F('g.dep.sem','Semanas de uso al año',{n:'sem.'})}</div>`
 :`<div class="grid" style="margin-top:10px">${F('g.dep.pot','Personas que hacen o harían deporte',{n:'%',h:'23% es el dato nacional de la metodología del MDSF (2016, pág. 36)'})}${F('g.dep.usa','De ellas, cuántas usan canchas',{n:'%',h:'17% según la Encuesta Nacional de Actividad Física y Deporte 2024. Cámbialo si es piscina o gimnasio'})}${F('g.dep.vec','Veces por semana',{n:'veces',h:'Supuesto prudente: cámbialo con datos del sector'})}${F('g.dep.dur','Horas por vez',{n:'h',h:'Supuesto prudente: cámbialo con datos del sector'})}${F('g.dep.sem','Semanas de uso al año',{n:'sem.',h:'48 semanas, igual que la oferta de las canchas'})}</div>`}
 ${m?`<div id="dep-res" class="alert info" style="margin-top:10px" aria-live="polite">${pie(P)}</div>`:''}</div>`}
function pinta(P){const n=document.getElementById('dep-res');if(n)n.innerHTML=pie(P)}
API.tarjeta=tarjeta;
document.addEventListener('click',e=>{const t=e.target.closest('[data-depmodo],[data-deptxt]'),P=P_();if(!t||!P||!es(P))return;
 if(t.dataset.depmodo){const a=(P.g.dep||{}).ref||cifras(P);activar(P,t.dataset.depmodo);P.g.dep.ref=a;if(t.dataset.depmodo==='org'&&!P.g.dep.org.length)P.g.dep.org.push(['',0,0,0,''])}
 else{const b=cifras(P),a=P.g.dep.ref;PerfilaAg.campos(P).forEach(([k])=>{const v=get(P,k);if(typeof v!=='string')return;const w=reCifras(v,a,b);if(w!==v)set(P,k,w)});
  // El método cambió: el texto de la demanda se vuelve a escribir con las cifras y la fuente vigentes.
  delete (P.edit||{})['g.demandaDesc'];P.g.demandaDesc='';PerfilaG2.generar(P,true);fixCifras(P);P.g.dep.ref=b}
 markEdit(P,'g.dep');touch();rerenderSec()});
document.addEventListener('input',e=>{const k=(e.target.dataset||{}).k||(e.target.dataset||{}).tk||'',P=P_();if(!P||!es(P)||!/^g\.(dep\.|pobObj)/.test(k))return;setTimeout(()=>{sync(P);pinta(P);if(typeof liveGen==='function')liveGen(P)},0)});
})(typeof window!=='undefined'?window:globalThis);
