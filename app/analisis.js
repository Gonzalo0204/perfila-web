/* Perfila · Análisis técnico después de cada tabla y gráfico del Word (núcleo compartido, window.PerfilaAnalisis).
   Lee las celdas de la tabla que se imprimió y escribe de 2 a 3 párrafos: qué muestran los datos, contra qué se comparan
   y qué decisión del proyecto condicionan. Lo hace el código, sin IA: cada cifra sale de la tabla o de la base comunal.
   Si a la tabla le faltan datos, el análisis dice cuáles, quién los entrega y qué cálculo cambian.
   Los textos por tabla están en analistab.js. Lo que depende del sector va en SECTOR y lo que depende de la vía, en c.via. */
(function(root){
'use strict';
const S=x=>x&&x.__mk?String(x.v==null?'':x.v):String(x==null?'':x);
/** Número de una celda ("1.234", "12,5%", "$23.843", "1.011 m"); NaN si no es un número. */
const n=x=>{const m=S(x).replace(/\s|\$/g,'').replace(/−/g,'-').match(/^([+-]?\d[\d.]*(?:,\d+)?)(%|‰|m²|m2|km|m|UTM|años|meses)?$/);if(!m)return NaN;const s=m[1];
 return parseFloat(/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)||/,/.test(s)?s.replace(/\./g,'').replace(',','.'):s)};
const fm=x=>Math.round(x).toLocaleString('de-DE');
const f1=x=>(Math.round(x*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const f2=x=>(Math.round(x*100)/100).toLocaleString('de-DE',{maximumFractionDigits:2});
const pc=(a,b)=>b?f1(a/b*100)+'%':'–';
const yl=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+(/^(i|hi)(?!e)/i.test(L[L.length-1])?' e ':' y ')+L[L.length-1];
const lo=t=>{t=String(t||'').trim();return /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(t)?t[0].toLowerCase()+t.slice(1):t};
const up=t=>t?t[0].toUpperCase()+t.slice(1):t;
const veces=(a,b)=>b?f1(a/b):'–';
/** "12,3% mayor que", "similar a" */
const mas=(a,b)=>{const d=b?(a-b)/b:0;return Math.abs(d)<0.03?'similar a':d>0?f1(d*100)+'% mayor que':f1(-d*100)+'% menor que'};
const sg=d=>(d>=0?'+':'−')+f1(Math.abs(d)*100)+'%';
const H={S,n,fm,f1,f2,pc,yl,lo,up,veces,mas,sg};
const TOT=/^(total|subtotal|valor usado|vac\b|cea$|valor total|costo neto|costo anual equivalente|atenciones esperadas|monto solicitado)/i;

const CALC=/^(subtotal|total|m² totales|costo mensual|costo anual)( \$)?$/i; // columnas que calcula el código

// Aviso de valores referenciales: vale para todas las tablas, por lo que el Word lo dice una sola vez (la primera).
const REF='En esta y en las demás tablas, los valores marcados como referenciales deben confirmarse con los del proyecto; al reemplazarlos, las proporciones pueden cambiar.';

/** Lectura cómoda de una tabla impresa: f = filas de datos (sin totales), tot = fila de total. */
function lee(t,cap){const R=t.r.map(r=>Array.from(r)),f=R.filter(r=>!TOT.test(S(r[0]).trim())&&!r.every(x=>!S(x)&&!(x&&x.__mk))),cel=R.flat(),mk=re=>cel.filter(x=>x&&x.__mk&&re.test(x.__mk)).length;
 const M={cap:String(cap||''),h:t.h.map(S),r:R,f,P:mk(/PENDIENTE/),R:mk(/REFERENCIAL/),N:cel.length,tot:R.filter(r=>/^total/i.test(S(r[0]).trim())).pop()||null,
  de:re=>f.find(r=>re.test(S(r[0]))),
  col:re=>M.h.findIndex(h=>re.test(h)),
  sum:j=>f.reduce((a,r)=>a+(n(r[j])||0),0),
  /** Filas de mayor a menor según la columna j: [[nombre, valor]] */
  ord:j=>f.map(r=>[S(r[0]).trim(),n(r[j])]).filter(x=>x[0]&&isFinite(x[1])).sort((a,b)=>b[1]-a[1]),
  falta:()=>M.h.filter((h,j)=>!CALC.test(h)&&R.some(r=>r[j]&&r[j].__mk&&/PENDIENTE/.test(r[j].__mk))).map(h=>h.replace(/\s*\$$/,'')),
  /** Concentración por la columna j: a mayor, b segundo, z menor, T suma */
  con:j=>{const o=M.ord(j),T=o.reduce((a,x)=>a+x[1],0);return {o,T,a:o[0]||['',0],b:o[1],z:o[o.length-1]||['',0],p:x=>pc(x,T)}},
  /** Serie en el orden de la tabla: a primero, z último, mx, mn y variación d */
  serie:j=>{const L=f.map(r=>[S(r[0]).trim(),n(r[j])]).filter(x=>isFinite(x[1])),a=L[0],z=L[L.length-1];return {L,a,z,mx:L.reduce((p,x)=>x[1]>p[1]?x:p,a),mn:L.reduce((p,x)=>x[1]<p[1]?x:p,a),d:a&&a[1]?(z[1]-a[1])/Math.abs(a[1]):0}},
  ref:()=>M.R?' '+REF:''};return M}

/** A qué parte del diseño y de la operación lleva cada dato, según el sector del proyecto. */
const SECTOR={
 sar:{d:'los box, la sala de observación y la espera',n:'un box con condiciones pediátricas y oxígeno para cuadros respiratorios',m:'camillas de observación, accesos sin desniveles y más tiempo por consulta',o:'los turnos de noche, de fin de semana y de festivos'},
 aps:{d:'los box por programa, las salas de tratamiento y la espera',n:'box del programa infantil y vacunatorio',m:'box para control cardiovascular, sala de rehabilitación y accesos sin desniveles',o:'las horas de profesionales por programa'},
 salud:{d:'los recintos clínicos y de espera',n:'recintos para la población infantil',m:'recintos accesibles y con mayor tiempo por atención',o:'las horas de personal clínico'},
 dep:{d:'la superficie de juego, los camarines y las graderías',n:'horarios formativos después de la jornada escolar',m:'actividades de bajo impacto en la mañana y accesos sin desniveles',o:'la distribución de horas entre organizaciones, escuelas y uso libre'},
 edu:{d:'las salas, los patios y los servicios higiénicos',n:'capacidad por nivel y patios techados',m:'accesos sin desniveles para las familias',o:'la jornada y el personal por grupo de alumnos'},
 vial:{d:'el ancho de circulación, los cruces y la señalización',n:'cruces seguros en las rutas a los colegios',m:'pavimentos continuos, rebajes de solera y descansos',o:'la limpieza y la reparación periódica'},
 verde:{d:'los recorridos, las zonas de estadía, la sombra y la iluminación',n:'zonas de juego a la vista de los adultos',m:'recorridos sin desniveles, escaños y sombra',o:'el riego, el aseo y la reposición de elementos'},
 com:{d:'las salas multiuso, los servicios higiénicos y las bodegas',n:'actividades infantiles en la tarde',m:'actividades diurnas y recintos accesibles',o:'el horario de apertura y la administración del recinto'},
 anf:{d:'la cantidad, las características técnicas y la garantía de los bienes',n:'condiciones de seguridad para la población infantil',m:'accesos sin desniveles y señalización clara',o:'los operadores, los insumos y la mantención de cada año'},
 est:{d:'los objetivos, los productos y el plazo del estudio',n:'actividades de participación para niños y jóvenes',m:'actividades de participación en lugares accesibles',o:'el equipo profesional y la contraparte técnica'},
 f8:{d:'los cupos, el lugar y los horarios de las actividades',n:'horarios fuera de la jornada escolar y adultos responsables',m:'lugares accesibles y horarios de día',o:'las horas de los monitores y la coordinación'},
 otro:{d:'el tamaño, los accesos y el horario del servicio',n:'condiciones de seguridad para la población infantil',m:'accesos sin desniveles y señalización clara',o:'la dotación y los insumos de cada año'}};
const claseDe=P=>{const V=root.PerfilaV;const k=((P.v&&V&&V.tipo(P.v.tip))||{}).kind;return /^(anf|estudio|f8)$/.test(k)?k:'obra'}; // anf (bienes), estudio, f8 u obra (también conservación, vialidad y emergencia)
function sectorDe(P,via){if(via==='f8')return 'f8';if(via==='sar')return 'sar';const k=claseDe(P);if(k==='anf')return 'anf';if(k==='estudio')return 'est';const g=String((P.g||{}).tip||(P.v||{}).tip||''),t=(g+' '+((P.meta||{}).nombre||'')).toLowerCase();
 if(/cesfam|cecosf|posta/.test(t))return 'aps';if(/hospital|cosam|salud/.test(t))return 'salud';if(/^edu|jard[ií]n infantil|sala cuna|escuela|liceo|colegio/.test(t))return 'edu';
 if(/deport|cancha|gimnasio|piscina|skate/.test(t))return 'dep';if(/vial|vereda|calzada|paviment|ciclov|camino|puente\b|calle/.test(t))return 'vial';if(/plaza|parque|[aá]reas?[ -]?verde/.test(t))return 'verde';if(/sede|cultura|centro comunitario|biblioteca|patrimonio/.test(t))return 'com';return 'otro'}

function contexto(P,C,X){const s31=!!(root.PerfilaS31&&P.g&&root.PerfilaS31.es&&root.PerfilaS31.es(P)),via=(P.v||{}).via||(P.g&&P.g.tip?(s31?'s31':'gen'):'sar'),sec=sectorDe(P,via);
 return Object.assign({P,C:C||{},X:X||{},via,sec,kind:claseDe(P),V:SECTOR[sec],sni:via==='sar'||via==='gen',salud:/^(sar|aps|salud)$/.test(sec),com:(P.meta||{}).comuna||(P.claves||{}).comuna||'la comuna',ss:X&&X.ss?'Servicio de Salud '+X.ss:'Servicio de Salud',pr:via==='sar'?'el SAR':'el proyecto',
  rev:via==='sar'||via==='gen'?'el analista del Ministerio de Desarrollo Social y Familia':'el analista del Gobierno Regional'},H)}

/** Tabla con datos por completar: qué falta, quién lo entrega y qué cambia. */
function pendiente(c,M){const m=root.PerfilaAnalisisTablas.FALTA.find(x=>x[0].test(M.cap)),u=M.r.find(r=>/^(valor usado|total informado)/i.test(S(r[0]))),inf=u&&/informado/i.test(S(u[0])),h=M.falta().map(lo).map(x=>/^hasta/.test(x)?'conteo '+x:x),q=u?S(u.find((x,i)=>i&&S(x))||''):'',m2=/recinto por recinto/.test(M.cap);
 return [`Falta completar ${yl(h.slice(0,6))} en ${M.f.length===1?'la fila':`las ${M.f.length} filas`} que considera esta tabla. ${m?m[1](c,M):'El dato lo entrega la institución responsable y se respalda con el documento de origen.'}`,
  `${m?m[2](c,M):'Hasta contar con ese dato, los resultados que dependen de él se consideran preliminares.'}${q?` ${inf?'El total que hoy se conoce, sin su desglose,':'El valor que hoy usa la evaluación'} es ${m2?q.replace(/\s*m²$/,'')+' m²':'$'+q.replace(/^\$/,'')}. ${inf?'La suma de las filas debe explicarlo.':'Es una referencia y se reemplaza por la suma de esta tabla en cuanto esté completa.'}`:''}`]}

/** Tabla que todavía no tiene su propio análisis. */
function general(c,M){const nu=M.h.map((h,i)=>i).filter(i=>i&&M.f.filter(r=>isFinite(n(r[i]))).length>1);if(!nu.length)return [
  `La tabla ordena ${M.f.length===1?'un elemento':M.f.length+' elementos'} según ${yl(M.h.map(lo))}. Presentarlos por separado permite comprobar que cada uno tiene un respaldo y que ninguno queda sin tratar en el estudio.`,
  `Para ${c.pr}, esta información condiciona ${c.V.d}. Los elementos con mayor exigencia se resuelven primero, porque de ellos depende el alcance de los demás.`];
 // Filas que son indicadores distintos, cada uno con su unidad: no se suman ni se ordenan entre sí. Se compara cada fila entre sus columnas.
 if(/^(indicador|[ií]ndice|dato|par[aá]metro)/i.test(M.h[0])&&nu.length>1){const [a,b]=nu,L=M.f.map(r=>[S(r[0]).trim(),n(r[a]),n(r[b]),S(r[a]),S(r[b])]).filter(x=>x[1]>0&&x[2]>0).sort((x,y)=>Math.abs(Math.log(y[1]/y[2]))-Math.abs(Math.log(x[1]/x[2])));if(L.length)return [
  `Cada fila mide algo distinto, por lo que la comparación útil es entre columnas. La mayor diferencia está en ${lo(L[0][0])}: ${L[0][3]} (${lo(M.h[a])}) frente a ${L[0][4]} (${lo(M.h[b])}).${L.length>1?` La menor está en ${lo(L[L.length-1][0])}, con ${L[L.length-1][3]} y ${L[L.length-1][4]}.`:''}${M.ref()}`,
  `Las diferencias amplias señalan dónde ${c.pr} debe responder de manera específica, y las pequeñas indican que basta una solución común. Para el diseño, este resultado orienta ${c.V.d}.`]}
 const j=nu[nu.length-1],q=M.con(j),cel=x=>S(M.f.find(r=>S(r[0]).trim()===x)[j]);return [
  `En la columna "${M.h[j]}", el valor más alto es el de ${lo(q.a[0])} (${cel(q.a[0])}) y el más bajo el de ${lo(q.z[0])} (${cel(q.z[0])}). ${q.b&&q.T>0&&q.o.length>3?`Los dos primeros reúnen el ${q.p(q.a[1]+q.b[1])} de la suma.`:''}${M.ref()}`,
  q.o.length<4||!q.T?`Para ${c.pr}, esta información condiciona ${c.V.d}. Cada valor debe coincidir con el que se usa en los demás capítulos, porque una diferencia obliga a revisar los cálculos que dependen de él.`:`El promedio de las ${q.o.length} filas es ${f2(q.T/q.o.length)}, y ${q.o.filter(x=>x[1]>q.T/q.o.length).length} lo superan. Las que más se alejan de ese promedio condicionan ${c.V.d}, porque el proyecto debe responder a la situación más exigente y no al valor medio.`]}

const sucio=t=>/undefined|NaN|Infinity|\[object|–%/.test(t);
/** Párrafos de una tabla. */
function textos(c,M){const Q=root.PerfilaAnalisisTablas;if(!M.f.length)return [];let L=null;const vacia=M.P/Math.max(1,M.N)>0.3;
 if(!vacia||Q.PARCIAL.test(M.cap))for(const a of Q.A){if(!a[0].test(M.cap))continue;try{L=a[1](c,M)}catch(e){L=null}if(L&&L.length&&!L.some(sucio))break;L=null}
 if(!L){if(M.P)L=pendiente(c,M);else{try{L=general(c,M)}catch(e){L=[]}}}
 else if(M.P&&Q.PARCIAL.test(M.cap)){const z=Q.FALTA.find(x=>x[0].test(M.cap));if(z)L=L.concat([z[1](c,M)+' '+z[2](c,M)])}
 return L.filter(Boolean).map(t=>t.replace(/\s+/g,' ').replace(/ ([.,;:])/g,'$1').trim()).filter(t=>t&&!sucio(t))}

// Cifras que se comparan: porcentajes, decimales y miles. Los años y los números sueltos no cuentan.
const cifras=t=>(String(t).match(/\d[\d.]*(?:,\d+)?%?/g)||[]).map(x=>x.replace(/\.$/,'')).filter(x=>/[%,]|\d\.\d{3}/.test(x));
const ANAF=/^(Est[aeo]s?|Es[aeo]s?|Ambos|Ambas|Por (?:es[oa]|ello|lo)|Así|Además|En cambio|Sin embargo|Dich[oa]s?|También|Con ell[oa]s?)\b/;
/** Quita de un párrafo las oraciones cuyas cifras ya están todas en el análisis, salvo que la oración siguiente dependa de ellas. */
function sinRepetir(t,F){const O=t.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/),rep=O.map(o=>{const q=cifras(o);return q.length>0&&q.every(x=>F.has(x))});
 return O.filter((o,i)=>!(rep[i]&&!(O[i+1]&&!rep[i+1]&&ANAF.test(O[i+1])))).join(' ')}

/** Inserta el análisis después de cada tabla (y de las figuras que la acompañan) y de cada figura sin tabla.
    X: elementos del Word; crear: arma un párrafo. Si el capítulo ya explica la tabla con dos párrafos densos, no se repite. */
function inserta(X,P,C,ctx,crear){const c=contexto(P,C,ctx),out=[],ya=new Set();let ref=0;
 // j: primer párrafo que ya traía el capítulo después de la tabla. Si repite las cifras del análisis, se le quitan esas oraciones.
 const pon=(L,j)=>{const N=(L||[]).map(t=>!t.includes(REF)||!ref++?t:t.replace(' '+REF,'').trim()).filter(t=>t&&!ya.has(t));N.forEach(t=>{ya.add(t);out.push(crear(t))});if(!N.length)return;const F=new Set(cifras(N.join(' ')));
  for(;j<X.length;j++){const y=X[j];if(!y||y.__vacio)continue;if(y.__h||y.__t||y.__fi||y.__c||!y.__w)break;if(!y.__s||y.__lead)continue;const s=sinRepetir(y.__s,F);if(s===y.__s)continue;if(s)X[j]=crear(s);else{X.splice(j,1);j--}}};
 for(let i=0;i<X.length;i++){const x=X[i];out.push(x);if(!x||x.__vacio||!(x.__c||x.__f))continue;
  let tb=null;if(x.__c){for(let j=i-1;j>=0&&j>i-4&&!tb;j--)if(X[j]&&X[j].__t)tb=X[j].__t;if(!tb)continue}
  let j=i+1;while(j<X.length&&X[j]&&(X[j].__fi||X[j].__f||X[j].__vacio))out.push(X[j++]);
  let w=0,np=0;for(let k=j;k<X.length;k++){const y=X[k];if(!y||y.__vacio)continue;if(y.__h||y.__t||y.__fi||y.__c)break;if(y.__w&&!y.__lead){w+=y.__w;np++}}
  i=j-1;if(np>=2&&w>=150)continue;
  if(!tb){const f=root.PerfilaAnalisisTablas.FIGS[x.__f];if(f)pon((f(c)||[]).filter(t=>!sucio(t)),j);continue}
  pon(textos(c,lee(tb,x.__c)),j)}
 X.splice(0,X.length,...out);return X}

const API={REF,inserta,contexto,textos,lee,num:n,sectorDe,SECTOR};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaAnalisis=API;
})(typeof window!=='undefined'?window:globalThis);
