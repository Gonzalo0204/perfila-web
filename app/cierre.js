/* Perfila · Cierre del Word: Índice de Anexos Técnicos y Hoja de Ruta de Cierre de Brechas (núcleo compartido, window.PerfilaCierre).
   Los anexos, la unidad responsable y el impacto propios de una vía los declara cierre(P) en su archivo
   (gen.js para el SAR, aps.js, gen2.js, s31.js y viascfg.js). Aquí solo se recorren las tablas ya impresas y se listan sus celdas marcadas.
   Si no hay celdas marcadas ni antecedentes pendientes, la hoja de ruta no se imprime. */
(function(root){
'use strict';
const S=x=>x&&x.__mk?String(x.v==null?'':x.v):String(x==null?'':x);
const low=t=>/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(t)?t[0].toLowerCase()+t.slice(1):t;
const yl=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+(/^(i|hi)(?!e)/i.test(L[L.length-1])?' e ':' y ')+L[L.length-1];
const DOM='Dirección de Obras Municipales (DOM)',SEC='Secretaría Comunal de Planificación (SECPLA)';
// Por tabla de respaldo: unidad que suele entregar el dato y qué cambia al completarlo. La vía puede reemplazar cualquiera.
const UNIDAD={exist:DOM,pma:SEC+', con el equipo de arquitectura',dot:'Unidad de personal de la institución que opera',eq:'Unidad de compras',obra:SEC,cons:SEC,mant:'Unidad municipal que mantiene el recinto',hon:'Institución formuladora',sitio:DOM,norma:SEC+', con el equipo de arquitectura',epi:'',tras:SEC,foco:SEC};
const IMPACTO={exist:'Demuestra el déficit de infraestructura y el alcance de las obras',pma:'Valida la superficie, el costo por m² y la mantención',dot:'Recalcula el costo de operación y el indicador de la evaluación',eq:'Recalcula la inversión y la mantención anual',obra:'Recalcula la inversión y el indicador de la evaluación',cons:'Recalcula la inversión y confirma los meses de inspección',mant:'Recalcula el costo anual que compromete la institución',hon:'Confirma los honorarios del presupuesto',sitio:'Confirma que el terreno admite el proyecto',norma:'Acredita el cumplimiento normativo del diseño',epi:'Completa el perfil que justifica los recintos',tras:'Confirma los tiempos de acceso y de traslado',foco:'Confirma los horarios y los grupos de mayor demanda'};

function cfg(P){const f=x=>{try{return x&&x.cierre?x.cierre(P)||{}:{}}catch(e){return {}}},j=(a,b)=>({anexos:b.anexos||a.anexos,unidad:Object.assign({},a.unidad,b.unidad),impacto:Object.assign({},a.impacto,b.impacto),extra:(a.extra||[]).concat(b.extra||[])});
 let c={anexos:[],unidad:{},impacto:{},extra:[]};if(P.v&&P.v.via)return j(c,f(root.PerfilaVia));
 if(P.g){c=j(c,f(root.PerfilaG2));if(root.PerfilaAPS&&root.PerfilaAPS.es(P))c=j(c,f(root.PerfilaAPS));if(root.PerfilaS31&&root.PerfilaS31.es(P))c=j(c,f(root.PerfilaS31));return c}
 return j(c,f(root.PreinvGen))}

/** Tablas impresas: [{k bloque, n número, t título, tb tabla}] */
function tablas(X){const o=[];X.forEach((x,i)=>{if(!x||!x.__c||x.__vacio)return;for(let j=i-1;j>=0&&j>i-4;j--)if(X[j]&&X[j].__t){o.push({k:X[j].__rk||'',n:x.__n,t:x.__c,tb:X[j].__t});break}});return o}

/** Filas de la hoja de ruta: [dato, sección o tabla, unidad, impacto] */
function brechas(P,X,C){C=C||cfg(P);const T=tablas(X),out=[],donde=t=>`Tabla N° ${t.n}, "${t.t}"`,un=k=>C.unidad[k]||UNIDAD[k]||'Institución formuladora',im=k=>C.impacto[k]||IMPACTO[k]||'Confirma las cifras de la tabla';
 T.filter(t=>t.k).forEach(t=>{const R=t.tb.r.map(r=>Array.from(r)),ps=x=>x&&x.__mk&&/PENDIENTE/.test(x.__mk),f=R.filter(r=>r.some(ps)&&!/^(total|subtotal|valor usado)/i.test(S(r[0]))),n=R.filter(r=>!/^(total|subtotal|valor usado)/i.test(S(r[0]))).length;
  const cols=t.tb.h.map(S).filter((h,j)=>f.some(r=>ps(r[j]))&&!/^(subtotal|costo (mensual|anual) \$|total \$|m² totales)/i.test(h)).map(h=>low(h.replace(/\s*\$$/,'')));
  if(f.length)out.push([`${cols.length?yl(cols).replace(/^./,x=>x.toUpperCase()):'Datos de la tabla'} (${f.length===n?(n===1?'su única fila':'todas las filas'):f.length+' de '+n+' filas'})`,donde(t),un(t.k),im(t.k)]);
  if(f.length<n&&R.some(r=>r.some(x=>x&&x.__mk&&/REFERENCIAL/.test(x.__mk))))out.push(['Respaldo que reemplace los valores referenciales',donde(t),un(t.k),im(t.k)])});
 const cab=T.map(t=>t.k);C.extra.forEach(e=>{if(e.bloque&&cab.includes(e.bloque)&&out.some(r=>r[1].includes(`Tabla N° ${T.find(t=>t.k===e.bloque).n},`)))return;const t=T.find(z=>e.tabla&&e.tabla.test(z.t));if(!t)return;out.push([e.dato,donde(t),e.unidad,e.impacto])});
 if(!out.length)return out; // sin celdas marcadas no hay brechas: los antecedentes ya tienen su tabla con el estado
 T.filter(t=>/Antecedentes (de la postulación|sectoriales)/.test(t.t)).forEach(t=>{const p=t.tb.r.map(r=>Array.from(r)).filter(r=>r.slice(1).some(x=>/^pendiente/i.test(S(x)))).length;if(p)out.push([p===1?'1 antecedente en estado pendiente':`${p} antecedentes en estado pendiente`,donde(t),C.unidad.docs||'Institución formuladora','Condiciona el ingreso de la postulación'])});
 return out}

function word(E,P){const {X,H1,P_,T,CAP}=E,C=cfg(P),L=tablas(X);
 // La hoja de ruta se arma antes de agregar los anexos: solo lista tablas del estudio.
 const B=brechas(P,X,C);
 if(C.anexos.length){const ref=a=>{const n=L.filter(t=>(a[2]||[]).some(k=>typeof k==='string'?t.k===k:k.test(t.t))).map(t=>t.n);return n.length?(n.length===1?'Tabla N° ':'Tablas N° ')+yl(n.map(String)):'Texto del estudio'};
  X.push(H1('Índice de Anexos Técnicos'));X.push(P_('Los anexos contienen los documentos que respaldan las cifras de este estudio. La última columna indica dónde se usa cada uno.'));
  X.push(T(['Anexo','Contenido','Respalda'],C.anexos.map((a,i)=>[`Anexo ${'ABCDEF'[i]}. ${a[0]}`,a[1],ref(a)]),[2700,4338,1800],{num:false}));X.push(CAP('Índice de anexos técnicos','elaboración propia'))}
 if(B.length){X.push(H1('Hoja de Ruta de Cierre de Brechas'));X.push(P_('La siguiente tabla reúne los datos marcados en el estudio, la tabla que actualiza cada uno, la unidad que debe entregarlo y el efecto que tiene en la formulación.'));
  X.push(T(['Antecedente / Dato faltante','Sección o tabla del informe que actualiza','Unidad responsable','Impacto en la evaluación'],B,[2438,2300,2000,2100],{num:false}));X.push(CAP('Hoja de ruta de cierre de brechas','elaboración propia'))}
 return B}

const API={word,brechas,cfg,tablas,UNIDAD,IMPACTO,DOM,SEC};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaCierre=API;
})(typeof window!=='undefined'?window:globalThis);
