/* Avra · Base de datos de salud por Servicio de Salud (window.PerfilaSaludBD).
   La base está en app/salud_bd/<región>/<código>-<nombre>.json y la arma tools/salud/nacional.py con datos oficiales. Se carga solo la ficha del Servicio de la comuna del proyecto.
   Una ficha nunca se usa en otro Servicio: aplicar() la guarda bajo su propio código. El Sur Oriente conserva su ficha propia (Cuenta Pública y planillas del Servicio) y de aquí recibe solo lo que ella no trae.
   Lo que un Servicio no publica está en `falta` y no se escribe en el Word. */
(function(root){
'use strict';
const fmt=n=>n==null||isNaN(n)?'–':Math.round(n).toLocaleString('de-DE');
const f1=n=>n==null||isNaN(n)?'–':(+n).toFixed(1).replace('.',',');
const pc=(a,b)=>b?f1(a/b*100)+'%':'–';
const yl=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+(/^(i|hi)(?!e)/i.test(a[a.length-1])?' e ':' y ')+a[a.length-1];
const lo=s=>/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(s)?s[0].toLowerCase()+s.slice(1):s;
const T=E=>(h,r,w,o)=>E.T(h,r.map(x=>/^Total/.test(x[0])&&E.bold?E.bold(x):x),w,o);
/** Fuente de un dato de la ficha: la suya si está declarada; si no, la general del Servicio. */
const fu=(s,k)=>(s.f&&s.f[k])||s.fuente;
const cn=(X,c)=>{const r=((X.sal&&X.sal.ssIns)||[]).find(r=>r[3]===c);return r?r[0]:''};

// ---------- carga ----------
let IDX=null;const PED={};
const trae=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});
/** Suma la ficha a la base comunal, bajo el código de su Servicio. */
function aplicar(DC,F){if(!DC||!F||!F.cod)return null;DC.ssi=DC.ssi||{};const a=DC.ssi[F.cod];if(a&&a.bd)return a;
 if(!a)return DC.ssi[F.cod]=Object.assign({bd:1},F);
 const f={};for(const k in F.f)if(!(k in a)&&!(k==='urg'&&a.urgSerie))f[k]=F.f[k];const o={};for(const k in F)if(!(k in a)&&k!=='nac')o[k]=F[k];
 return DC.ssi[F.cod]=Object.assign(o,a,{bd:1,f})}
/** Carga la ficha del Servicio indicado. Devuelve null si no hay o si falla la conexión (se vuelve a intentar la próxima vez). */
function cargar(DC,ssc){if(!DC||!ssc||typeof fetch==='undefined'||typeof document==='undefined')return Promise.resolve(null);const a=(DC.ssi||{})[ssc];if(a&&a.bd)return Promise.resolve(a);
 if(!PED[ssc])PED[ssc]=(IDX=IDX||trae('salud_bd/indice.json').catch(e=>{IDX=null;throw e})).then(I=>{const x=I.servicios.find(s=>s.cod===ssc);return x?trae('salud_bd/'+x.arch):null}).then(F=>F&&F.cod===ssc?aplicar(DC,F):null).catch(e=>{console.warn('salud_bd',e);delete PED[ssc];return null});
 return PED[ssc]}

// ---------- secciones del Word ----------
/** Texto y condiciones socioeconómicas con que se presenta un Servicio sin ficha propia. */
function presenta(E,X,com){const s=X.sal.ssi,o=[],{P_,CAP}=E;
 o.push(P_(`El ${s.n} abarca ${fmt(s.km2)} km² y ${s.comunas.length} comunas, donde viven ${fmt(s.hab)} personas según el Censo 2024. Sus establecimientos de atención primaria registran ${fmt(s.insVal)} inscritos validados por FONASA a diciembre de 2025. El ${f1(s.edad[2][1])}% de la población tiene 60 años y más, el ${f1(s.edad[0][1])}% es menor de 15 años y el ${f1(s.sexo[1])}% son mujeres.`));
 return o}
function sociales(E,X,com){const s=X.sal.ssi,{CAP}=E;let L=s.social.map(r=>[cn(X,r[0])].concat(r.slice(1)));const yo=L.find(r=>r[0]===com),pob=n=>((X.sal.ssIns||[]).find(r=>r[0]===n)||[])[2]||0;
 if(L.length>16)L=[yo].filter(Boolean).concat(L.filter(r=>r!==yo).sort((a,b)=>pob(b[0])-pob(a[0])).slice(0,15)).sort((a,b)=>a[0].localeCompare(b[0],'es'));
 return [T(E)(['Comuna','Pobreza por ingresos (%)','Pobreza multidimensional (%)','Escolaridad (años)','Pueblos originarios (%)','Población rural (%)'],L.map(r=>[r[0]].concat(r.slice(1).map(f1))),[2038,1200,1800,1300,1300,1200]),
  CAP(`Condiciones socioeconómicas de las comunas del Servicio de Salud${s.social.length>L.length?', comuna del proyecto y las más pobladas':''}`,fu(s,'social'))]}
/** Actividad, hospitales y especialidades de la red. */
function actividad(E,X,com){const s=X.sal.ssi,o=[],{P_,CAP}=E,t=T(E);
 if(s.serie&&s.serie.r.length){const S=s.serie,n=S.anios.length;
  o.push(P_(`La actividad del ${s.n} entre ${S.anios[0]} y ${S.anios[n-1]} muestra la capacidad con que cuenta la red a la que se integra el proyecto:`));
  o.push(t(['Indicador'].concat(S.anios.map(String)),S.r.map(r=>[r[0]].concat(r[1].map(v=>/%|promedio/.test(r[0])?f1(v):fmt(v)))),[3338].concat(S.anios.map(()=>1100))));o.push(CAP(`Actividad asistencial del Servicio de Salud, ${S.anios[0]} a ${S.anios[n-1]}`,fu(s,'serie')))}
 if(s.hosp&&s.hosp.length){const v=s.hosp.filter(h=>h[6]);
  if(v.length){o.push(P_(`La red hospitalaria la forman ${v.length===1?'un establecimiento con camas':v.length+' establecimientos con camas'}. La ocupación y los días de estada muestran cuánta holgura queda para recibir las derivaciones de la atención primaria:`));
   o.push(t(['Hospital','Comuna','Camas','Egresos','Ocup. (%)','Días de estada'],v.map(h=>[h[0],cn(X,h[1])||'–',fmt(h[6]),fmt(h[7]),f1(h[8]),f1(h[9])]),[3338,1500,1050,1000,1000,950]));o.push(CAP('Camas, egresos y ocupación por hospital de la red (2025)',fu(s,'hosp')))}}
 if(s.esp&&s.esp.length>2){const L=s.esp.slice(0,12),t1=s.esp.reduce((a,r)=>a+(r[2]||0),0),nv=L.some(r=>r[1]==null);
  o.push(P_(`En 2025 el nivel de especialidad registró ${fmt(t1)} consultas médicas en ${s.esp.length} especialidades. Las de mayor volumen son las siguientes${nv?'; un guion en 2024 indica que el registro oficial cambió el código de la especialidad en 2025 y los dos años no se pueden comparar':''}:`));
  o.push(t(['Especialidad','Consultas 2024','Consultas 2025','% del total 2025'],L.map(r=>[r[0],fmt(r[1]),fmt(r[2]),pc(r[2],t1)]),[4138,1600,1600,1500]));o.push(CAP('Consultas médicas de especialidad de mayor volumen en la red',fu(s,'esp')))}
 return o}
/** Iniciativas de inversión con presupuesto, para el Servicio que no tiene cartera propia informada. */
function cartera(E,X,com){const s=X.sal.ssi,C=s.cartera;if(!C||!C.r.length||s.inv)return [];const {P_,CAP}=E,mia=C.r.filter(r=>r[2]===X.cut),L=mia.concat(C.r.filter(r=>r[2]!==X.cut)).slice(0,20);
 return [P_(`El Servicio registra ${C.r.length===1?'una iniciativa':C.r.length+' iniciativas'} de inversión con presupuesto en 2025 o 2026. Entre enero y octubre de 2026 ejecutó M$ ${fmt(C.t[1])}${C.t[0]?`, el ${pc(C.t[1],C.t[0])} de los M$ ${fmt(C.t[0])} identificados`:''}; en 2025 la ejecución fue de M$ ${fmt(C.t[2])}. ${mia.length?`${mia.length===1?'Una de ellas se ubica':mia.length+' de ellas se ubican'} en ${com}.`:`Ninguna figura en ${com}.`}`),
  T(E)(['Código BIP','Iniciativa','Comuna','Identificado 2026 M$','Ejecutado 2026 M$','Ejecutado 2025 M$'],L.map(r=>[r[0],r[1],cn(X,r[2])||'Varias o sin registro',fmt(r[3]),fmt(r[4]),fmt(r[5])]),[1150,3388,1300,1000,1000,1000]),
  CAP(`Cartera de inversiones del Servicio de Salud${C.r.length>L.length?`, ${L.length} de ${C.r.length} iniciativas`:''}`,fu(s,'cartera'))]}
const PROG=[['pscv','Salud cardiovascular (PSCV)'],['hta','Hipertensión arterial'],['dm','Diabetes tipo 2'],['dis','Dislipidemia'],['sm','Salud mental'],['nin','Niños y niñas en control de salud'],['may','Personas mayores en control de salud'],['asma','Asma bronquial'],['epoc','Enfermedad pulmonar obstructiva crónica'],['dep','Dependencia severa'],['gest','Gestantes en control']];
/** Personas en control en la atención primaria de la comuna, a diciembre de 2025. */
function enControl(E,X,com){const s=X.sal&&X.sal.ssi,q=s&&s.pc&&s.pc.c[X.cut];if(!q||!q.pscv)return [];const {P_,CAP}=E,t=s.pc.t,g=(d,k)=>d[k]?d[k][0]:0,L=PROG.filter(([k])=>g(q,k)),i=X.sal.ins,iS=(X.sal.ssIns||[]).reduce((a,r)=>a+r[1],0);
 const cob=(a,b)=>b?a/b*1000:null;
 return [P_(`A ${s.pc.fecha}, los establecimientos de atención primaria de ${com} tenían ${fmt(q.pscv[0])} personas en el Programa de Salud Cardiovascular${i?`, ${f1(cob(q.pscv[0],i))} por cada 1.000 inscritos (${f1(cob(g(t,'pscv'),iS))} en el Servicio)`:''}. El ${pc(q.pscv[5]+q.pscv[6],q.pscv[0])} tiene 65 años y más.${g(q,'hta')?` Entre las personas con hipertensión, el ${pc(g(q,'htac'),g(q,'hta'))} tiene la presión compensada`+(g(q,'dm')?`, y entre las personas con diabetes tipo 2 el ${pc(g(q,'dmc'),g(q,'dm'))} cumple su meta de control`:'')+'.':''}`),
  T(E)(['Programa o condición','Personas en control','Por 1.000 inscritos en la comuna','Por 1.000 inscritos en el Servicio'],L.map(([k,n])=>[n,fmt(g(q,k)),f1(cob(g(q,k),i)),f1(cob(g(t,k),iS))]),[3638,1700,1750,1750]),CAP('Personas en control en la atención primaria de la comuna',s.pc.fuente)]}
/** Egresos hospitalarios de quienes viven en la comuna, por causa. */
function egresos(E,X,com){const s=X.sal&&X.sal.ssi,q=s&&s.egr&&s.egr.c[X.cut];if(!q||q[1]<50)return [];const {P_,CAP}=E,all=Object.values(s.egr.c),N=all.reduce((a,r)=>a+r[1],0),cS={};all.forEach(r=>r[6].forEach(([c,n])=>cS[c]=(cS[c]||0)+n));
 const pob=X.com&&X.com.pob,pS=(X.sal.ssIns||[]).reduce((a,r)=>a+r[2],0),L=q[6].filter(r=>r[0]!==21).slice(0,8);
 return [P_(`En 2025 los hospitales y clínicas del país registraron ${fmt(q[1])} egresos de personas que viven en ${com}${pob?`, ${f1(q[1]/pob*1000)} por cada 1.000 habitantes (${f1(N/pS*1000)} en el conjunto del Servicio)`:''}. La estada promedio fue de ${f1(q[2])} días, el ${f1(q[4])}% correspondió a beneficiarios de FONASA y el ${f1(q[5])}% se atendió en la red pública.`),
  T(E)(['Causa de egreso (2025)','Egresos','% comuna','% Servicio'],L.map(([c,n])=>[s.egr.cap[c],fmt(n),pc(n,q[1]),pc(cS[c],N)]),[4538,1500,1400,1400]),CAP('Egresos hospitalarios de los residentes de la comuna según causa',fu(s,'egr'))]}
/** Fila del perfil epidemiológico: hombres y mujeres en control cardiovascular por tramo de edad. */
function pscvFilas(X){const s=X&&X.sal&&X.sal.ssi,q=s&&s.pc&&s.pc.c[X.cut],v=q&&q.pscv;if(!v||!v[0])return null;const c=q.hta?`Hipertensión (${pc(q.hta[0],v[0])} del total en control)`:'';return [[v[3],v[4],c],[v[5],v[6],c]]}

root.PerfilaSaludBD={cargar,aplicar,fu,presenta,sociales,actividad,cartera,enControl,egresos,pscvFilas,PROG};
if(typeof module!=='undefined'&&module.exports)module.exports=root.PerfilaSaludBD;
})(typeof window!=='undefined'?window:globalThis);
