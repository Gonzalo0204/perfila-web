/* Perfila · Tablas de respaldo (núcleo compartido). Todo total del estudio sale de una tabla que el código suma.
   Este archivo sabe armar, sumar, marcar e imprimir las tablas. No decide cuáles pide cada vía: eso lo declara el archivo de la vía
   (respaldo(P) en gen.js para el SAR, aps.js, gen2.js, s31.js y viascfg.js).
   Datos: P.resp = {exist, pma, dot, eq, obra, cons, mant, hon, sitio, norma, epi}, cada uno una lista de filas.
   Celda vacía = dato que falta ('' o null). Un cero escrito por el usuario se guarda como '0' y es un dato.
   Navegador (window.PerfilaResp) y Node (globalThis.PerfilaResp). */
(function(root){
const MK_P='[PENDIENTE DATO LOCAL / COTIZACIÓN]',MK_R='[REFERENCIAL PARAMÉTRICO - VALIDAR]',MK_M='[PENDIENTE DATO LOCAL / MEDIR EN TERRENO]';
const vacia=v=>v===''||v==null||(typeof v==='number'&&!isFinite(v))||(typeof v==='string'&&!v.trim());
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;let s=String(v==null?'':v).replace(/[$\s]/g,'');if(!s)return 0;
 if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d+,\d+$/.test(s))s=s.replace(',','.');const n=parseFloat(s);return isFinite(n)?n:0};
const fmt=n=>Math.round(num(n)).toLocaleString('de-DE');
const dec=n=>(Math.round(num(n)*100)/100).toLocaleString('de-DE',{maximumFractionDigits:2});
const SEM=52; // semanas del año: costo anual = personas × horas semanales × 52 × valor hora
const TURNOS=[['','Elige'],['Diurno','Diurno'],['Nocturno','Nocturno'],['Festivos y fines de semana','Festivos y fines de semana']];
const ESTADOS=[['','Elige'],['Bueno','Bueno'],['Regular','Regular'],['Malo','Malo'],['No existe','No existe']];
const CUMPLE=[['','Elige'],['Cumple','Cumple'],['No cumple','No cumple'],['En revisión','En revisión'],['No aplica','No aplica']];
const CLASES=[['eq','Equipo'],['eqm','Equipamiento'],['veh','Vehículo']];
const nomClase=c=>(CLASES.find(x=>x[0]===c)||CLASES[0])[1];

// Columnas: t título, n numérica, sel opciones, op opcional (no cuenta como dato faltante), w ancho en pantalla, x ancho en el Word.
// m: el dato que falta se mide en terreno y lleva esa marca.
const BLOQUES={
 tras:{t:'Distancia y tiempo de traslado en la red',cols:[{t:'Destino',w:230,x:2238},{t:'Relación con el proyecto',w:200,x:1700},{t:'Línea recta (km)',n:1,x:900},{t:'Por calles (km)',n:1,m:1,x:1100},{t:'Minutos en hora valle',n:1,m:1,x:1150},{t:'Minutos en hora punta',n:1,m:1,x:1150},{t:'Cómo se midió',w:170,op:1,x:600}],
  ayuda:'Perfila calcula la línea recta. Mide la ruta y los minutos en ambulancia o con un navegador, un día hábil a las 8:00 y otro a las 11:00.',fuente:'coordenadas del DEIS para la línea recta; medición en terreno para la ruta y los minutos'},
 foco:{t:'Focos de demanda en el entorno del proyecto',cols:[{t:'Foco',w:260,x:4038},{t:'Hasta 500 m',n:1,m:1,x:1500},{t:'Hasta 1 km',n:1,m:1,x:1500},{t:'Hasta 2 km',n:1,m:1,x:1800}],
  ayuda:'Cantidad acumulada a cada distancia. Perfila cuenta los colegios y los centros de salud; el resto se levanta en la visita.',fuente:'MINEDUC y DEIS, directorios oficiales, distancia en línea recta; visita a terreno para los demás focos'},
 epi:{t:'Perfil epidemiológico por tramo de edad y servicio que lo atiende',cols:[{t:'Indicador',w:220,x:1900},{t:'Tramo de edad',w:170,x:1500},{t:'Hombres',n:1,x:1000},{t:'Mujeres',n:1,x:1000},{t:'Causa principal',w:200,x:1638},{t:'Recinto o servicio del proyecto que lo atiende',w:220,x:1800}],
  ayuda:'Perfila llena las defunciones por edad y sexo con datos del DEIS. Falta el PSCV, que informa el establecimiento (REM P4). Cada dato se une al recinto que lo atiende: si no justifica nada del proyecto, no lo agregues.',fuente:'MINSAL-DEIS, defunciones 2024 y 2025; PSCV, registros del establecimiento (REM P4)'},
 exist:{t:'Situación actual recinto por recinto',cols:[{t:'Recinto',w:220,x:2338},{t:'Cantidad',n:1,x:900},{t:'m² por recinto',n:1,x:1100},{t:'Estado',w:120,sel:ESTADOS,x:1300},{t:'Brecha frente a la norma',w:240,x:2200}],calc:[[3,'m² totales',1000]],
  ayuda:'Una fila por recinto que existe hoy, con su superficie, su estado y qué le falta para cumplir la norma.',fuente:'levantamiento del establecimiento'},
 pma:{t:'Programa arquitectónico recinto por recinto',cols:[{t:'Área',w:170,x:2000},{t:'Recinto',w:240,x:3338},{t:'Cantidad',n:1,x:1000},{t:'m² por recinto',n:1,x:1250}],calc:[[4,'m² totales',1250]],
  ayuda:'Incluye las circulaciones y los muros: la suma debe ser la superficie total del proyecto de arquitectura.',fuente:'proyecto de arquitectura'},
 dot:{t:'Grilla de dotación y turnos',cols:[{t:'Estamento',w:200,x:1738},{t:'Turno',w:130,sel:TURNOS,x:1100},{t:'N° actual',n:1,x:750},{t:'N° con proyecto',n:1,x:900},{t:'Horas por semana',n:1,x:850},{t:'Valor hora $',n:1,x:1050}],calc:[[6,'Costo mensual $',1150],[7,'Costo anual $',1300]],
  ayuda:'Una fila por estamento y turno. El valor hora incluye los costos del empleador. Costo anual = personas con proyecto × horas por semana × 52 × valor hora.',fuente:'dotación informada por la institución'},
 eq:{t:'Equipos y equipamiento por recinto',cols:[{t:'Recinto o unidad',w:190,x:1450},{t:'Ítem',w:200,x:1400},{t:'Clase',w:130,sel:CLASES,x:1360},{t:'Cantidad',n:1,x:1000},{t:'Descripción técnica',w:240,x:1278},{t:'Valor unitario con IVA $',n:1,x:1100}],calc:[[6,'Subtotal $',1250]],
  ayuda:'Una fila por ítem, con el valor de la cotización.',fuente:'cotizaciones y listado de la institución'},
 obra:{t:'Obras civiles por capítulo y partida',cols:[{t:'Capítulo',w:200,x:1900},{t:'Partida',w:240,x:2438},{t:'Unidad',w:80,x:800},{t:'Cantidad',n:1,x:900},{t:'Precio unitario con IVA $',n:1,x:1300}],calc:[[5,'Total $',1500]],
  ayuda:'Agrega los gastos generales y las utilidades como una fila más. Los valores van con IVA.',fuente:'presupuesto oficial del proyecto'},
 cons:{t:'Consultorías por especialidad',cols:[{t:'Especialidad o servicio',w:260,x:4638},{t:'Meses',n:1,x:1400},{t:'Monto total con IVA $',n:1,x:2800}],calc:[],
  ayuda:'Una fila por especialidad y una por la inspección técnica de obras (ITO), con sus meses.',fuente:'cotizaciones o términos de referencia'},
 mant:{t:'Costo anual de mantención por tarea',cols:[{t:'Tarea',w:260,x:3538},{t:'Veces al año',n:1,x:1100},{t:'Cantidad',n:1,x:1100},{t:'Valor unitario $',n:1,x:1500}],calc:[[4,'Costo anual $',1600]],
  ayuda:'Costo anual = veces al año × cantidad × valor unitario.',fuente:'información de la entidad que mantiene'},
 hon:{t:'Honorarios por persona',cols:[{t:'Persona o función',w:220,x:2538},{t:'Actividad que realiza',w:240,x:2600},{t:'Horas totales',n:1,x:1000},{t:'Valor hora $',n:1,x:1200}],calc:[[4,'Total $',1500]],
  ayuda:'Una fila por persona o función. La suma debe ser igual a los honorarios del presupuesto.',fuente:'elaboración propia'},
 sitio:{t:'Cumplimiento de las normas del terreno',cols:[{t:'Norma urbanística',w:220,x:2438},{t:'Exige o permite (CIP)',w:200,x:2200},{t:'Proyecto',w:200,x:2200},{t:'Resultado',w:130,sel:CUMPLE,x:2000}],calc:[],
  ayuda:'Copia los valores del Certificado de Informaciones Previas y compáralos con el proyecto.',fuente:'Certificado de Informaciones Previas y proyecto de arquitectura'},
 norma:{t:'Verificación de la normativa del sector',cols:[{t:'Exigencia',w:300,x:3438},{t:'Norma',w:200,x:2000},{t:'Resultado',w:130,sel:CUMPLE,x:1600},{t:'Plano o documento que lo acredita',w:220,x:1800}],calc:[],
  ayuda:'Marca el resultado de cada exigencia y el plano o documento que lo demuestra.',fuente:'normativa indicada en la tabla y proyecto de arquitectura'}};
const ORDEN=Object.keys(BLOQUES);

// ---------- qué pide cada vía ----------
/* cfg(P) = {bloque:{cap, base, areas, lineal, titulo, total(P), ref(P), manda, nota}} según el archivo de la vía.
   cap: capítulo de las observaciones, para que "Ir" lleve al paso. base: filas que se ofrecen e imprimen si no hay ninguna.
   total: monto o superficie que hoy usa el estudio. ref: true si ese valor viene de otro proyecto o de un porcentaje. */
function cfg(P){const W=root,f=x=>{try{return x&&x.respaldo?x.respaldo(P)||{}:{}}catch(e){return {}}};if(!P)return {};
 if(P.v&&P.v.via)return f(W.PerfilaVia);
 if(P.g){let c=f(W.PerfilaG2);if(W.PerfilaAPS&&W.PerfilaAPS.es(P))c=Object.assign({},c,f(W.PerfilaAPS));if(W.PerfilaS31&&W.PerfilaS31.es(P)&&W.PerfilaS31.respaldo)c=W.PerfilaS31.respaldo(P,c);return c}
 return f(W.PreinvGen)}
function asegura(P){if(!P)return {};const R=P.resp=P.resp&&typeof P.resp==='object'?P.resp:{};ORDEN.forEach(k=>{if(!Array.isArray(R[k]))R[k]=[]});return R}
/* Tabla llena con valores que el formulador estimó, sin plano ni cotización todavía (P.resp.est[tabla]). La tabla manda igual sobre el total,
   pero el Word la imprime como referencial y la revisión pide el respaldo. */
const ESTIMABLES=['exist','pma','dot','eq','obra','cons','mant','hon'];
const estimada=(P,k)=>ESTIMABLES.includes(k)&&!!((((P||{}).resp||{}).est||{})[k])&&filas(P,k).length>0;
const conDato=r=>Array.isArray(r)&&r.some(x=>!vacia(x));
const filas=(P,k)=>(((P||{}).resp||{})[k]||[]).filter(conDato);
const colsDe=(P,k,c)=>{const B=BLOQUES[k];c=c||cfg(P)[k]||{};let L=B.cols;
 if(k==='exist'&&c.lineal)L=[{t:c.col||'Elemento o tramo',w:220,x:2738},{t:'Cantidad',n:1,x:1100},{t:'Unidad',w:80,x:900},L[3],Object.assign({},L[4],{t:'Brecha o daño',x:2800})];
 if(k==='pma'&&c.areas){const o=c.areas.concat(filas(P,k).map(r=>r[0]).filter(a=>!vacia(a)&&!c.areas.includes(a)));L=[Object.assign({},L[0],{sel:[['','Elige']].concat([...new Set(o)].map(a=>[a,a]))})].concat(L.slice(1))}
 return L};
const calcDe=(k,c)=>k==='exist'&&c&&c.lineal?[]:BLOQUES[k].calc||[];

// ---------- cálculo: lo hace el código, nunca la IA ----------
const NUMS={exist:[1,2],pma:[2,3],dot:[3,4,5],eq:[3,5],obra:[3,4],cons:[2],mant:[1,2,3],hon:[2,3]};
const listo=(k,r)=>(NUMS[k]||[]).every(i=>!vacia(r[i]));
function subtotal(k,r){const n=i=>num(r[i]);if(!listo(k,r))return null;
 return {exist:()=>n(1)*n(2),pma:()=>n(2)*n(3),dot:()=>n(3)*n(4)*SEM*n(5),eq:()=>n(3)*n(5),obra:()=>n(3)*n(4),cons:()=>n(2),mant:()=>n(1)*n(2)*n(3),hon:()=>n(2)*n(3)}[k]()}
function suma(P,k,si){const L=filas(P,k).filter(r=>!si||si(r)),v=L.map(r=>subtotal(k,r));
 const R=k==='pma'||k==='exist'?x=>Math.round(x*100)/100:Math.round;return {n:L.length,total:R(v.reduce((a,x)=>a+(x||0),0)),completo:L.length>0&&v.every(x=>x!=null)}}
const esITO=r=>/\bITO\b|inspecci[oó]n t[eé]cnica/i.test(String(r[0]||''));
const claseEq=r=>['eqm','veh'].includes(r[2])?r[2]:'eq';
function totales(P){const o={};['exist','pma','dot','obra','cons','mant','hon'].forEach(k=>o[k]=suma(P,k));
 o.eq=suma(P,'eq',r=>claseEq(r)==='eq');o.eqm=suma(P,'eq',r=>claseEq(r)==='eqm');o.veh=suma(P,'eq',r=>claseEq(r)==='veh');
 o.ito=suma(P,'cons',esITO);o.dis=suma(P,'cons',r=>!esITO(r));o.itoMeses=filas(P,'cons').filter(esITO).reduce((a,r)=>Math.max(a,num(r[1])),0);
 const D=filas(P,'dot'),q=D.every(r=>!vacia(r[2])&&!vacia(r[4])&&!vacia(r[5]));o.dotAct=D.length&&q?Math.round(D.reduce((a,r)=>a+num(r[2])*num(r[4])*SEM*num(r[5]),0)):null;
 o.perAct=D.length&&D.every(r=>!vacia(r[2]))?D.reduce((a,r)=>a+num(r[2]),0):null;o.per=D.reduce((a,r)=>a+num(r[3]),0);return o}
/* Las tablas completas mandan sobre los totales del estudio. Se llama al empezar cada cálculo, así ningún capítulo usa otra cifra.
   Una tabla a medio llenar no cambia nada: el estudio sigue con el valor anterior y la revisión avisa. */
function aplica(P){if(!P||!P.resp)return;const T=totales(P),C=cfg(P),ok=(k,t)=>C[k]&&C[k].manda&&t.completo&&t.total>0;
 ORDEN.forEach(k=>{const c=C[k];if(!c||typeof c.manda!=='function')return;const t=k==='eq'?null:T[k];if(k==='eq'?(T.eq.completo||T.eqm.completo||T.veh.completo):ok(k,t))c.manda(P,T)})}

// ---------- celdas marcadas ----------
/** Celda del Word con marca. v: valor o texto que va antes de la marca. La función T de gen.js la imprime sin limpiarla. */
function marca(tipo,v){const t=tipo==='R'?MK_R:tipo==='M'?MK_M:MK_P,o=new String((vacia(v)?'':v+' ')+t);o.__mk=t;o.v=vacia(v)?'':String(v);return o}
const celda=(c,v)=>vacia(v)?(c.op?'–':marca(c.m?'M':'P')):c.n?dec(v):String(v);

// ---------- estado y avisos ----------
const total=(P,c)=>{try{return c&&c.total?num(c.total(P)):0}catch(e){return 0}};
const esRef=(P,c)=>{try{return !!(c&&c.ref&&c.ref(P))}catch(e){return false}};
/** Estado de cada tabla que pide la vía: n filas, faltan (celdas vacías), completo, total de la tabla y total que usa el estudio. */
function estado(P){const C=cfg(P),T=totales(P);return ORDEN.filter(k=>C[k]).map(k=>{const c=C[k],L=filas(P,k),cols=colsDe(P,k,c),f=L.reduce((a,r)=>a+cols.filter((x,i)=>!x.op&&vacia(r[i])).length,0);
  const s=k==='eq'?T.eq.total+T.eqm.total+T.veh.total:T[k]?T[k].total:0,u=total(P,c);
  return {k,c,t:c.titulo||BLOQUES[k].t,n:L.length,faltan:f,completo:L.length>0&&!f,suma:s,usado:u,ref:esRef(P,c),est:estimada(P,k)}})}
const igual=(a,b,tol)=>Math.abs(a-b)<=Math.max(tol||1,Math.abs(b)*0.0005);
const UNI=k=>k==='pma'||k==='exist'?v=>dec(v)+' m²':v=>'$'+fmt(v);
function avisos(P){const O=[],E=estado(P),add=(cap,nivel,t,k)=>O.push({cap,nivel,t,resp:k});
 E.forEach(e=>{const cap=e.c.cap||0,f=UNI(e.k),NUMK=NUMS[e.k]&&!(e.k==='exist'&&e.c.lineal);
  if(!e.n&&typeof e.c.base==='function')add(cap,'aviso',`La tabla "${e.t}" sale con los datos oficiales que Perfila tiene de la comuna. Lo que falta sale marcado: complétalo con ${BLOQUES[e.k].fuente.split('; ').pop()}.`,e.k);
  else if(!e.n)add(cap,'aviso',`Falta llenar la tabla "${e.t}".${e.ref?` Hoy el estudio usa ${f(e.usado)}, que es un valor de referencia y no del proyecto.`:e.usado&&NUMK?` Hoy el estudio usa ${f(e.usado)} sin su desglose.`:''} Mientras tanto sale en el Word con sus celdas marcadas como pendientes.`,e.k);
  else if(e.faltan)add(cap,'aviso',`A la tabla "${e.t}" ${e.faltan===1?'le falta 1 dato':`le faltan ${e.faltan} datos`}. ${e.faltan===1?'Sale marcado':'Salen marcados'} en el Word.`,e.k);
  if(e.est)add(cap,'aviso',`La tabla "${e.t}" tiene valores estimados por ti. Reemplázalos por los definitivos (${e.c.fuente||BLOQUES[e.k].fuente}) y desmarca la casilla.`,e.k);
  // La tabla está completa, pero el estudio usa otra cifra (por ejemplo, la del presupuesto que se subió).
  if(e.n&&e.k!=='obra'&&NUMK&&e.usado&&e.suma&&(e.completo||e.suma>e.usado*1.0005)&&!igual(e.suma,e.usado,e.k==='pma'||e.k==='exist'?0.05:2))add(cap,'error',`La tabla "${e.t}" suma ${f(e.suma)}, pero el estudio usa ${f(e.usado)}. Las dos cifras deben ser iguales.`,e.k)});
 // Superficie escrita en los textos frente a la suma del programa.
 const T=totales(P);if(cfg(P).pma&&T.pma.completo){const J=JSON.stringify([P.textos,(P.g||{}).alts,(P.g||{}).terreno,(P.alts||[]).map(a=>a.desc)]),re=/superficie (?:total |a )?(?:construida|construir|edificada|proyectada|del programa)[^.\d]{0,40}(\d[\d.]*(?:,\d+)?)\s*m(?:²|2)/gi;let m;
  while((m=re.exec(J)))if(!igual(num(m[1]),T.pma.total,1)){add(cfg(P).pma.cap||0,'error',`Un texto dice que la superficie del proyecto es ${m[1]} m², pero el programa arquitectónico suma ${dec(T.pma.total)} m².`,'pma');break}}
 return O}

/** Filas de partida de una tabla. X: datos de la comuna (contexto), para las que se llenan con datos oficiales. */
function baseDe(P,k,X,c){c=c||cfg(P)[k]||{};let L=[];try{L=typeof c.base==='function'?c.base(P,X||null):c.base||[]}catch(e){L=[]}return L.map(r=>r.slice())}

// ---------- Word ----------
/** Filas para imprimir: las del usuario o, si no hay, las de partida de la vía con sus celdas marcadas. */
function filasWord(P,k,c,cols,E){let L=filas(P,k);const base=!L.length,X=E&&E.X3,B0=()=>baseDe(P,k,X,c);if(base)L=B0();
 // La línea recta y el conteo de establecimientos los completa el código aunque el formulador haya llenado solo el resto.
 else if((k==='tras'||k==='foco')&&X){const b=B0();L=L.map(r=>{const q=b.find(z=>norm(z[0])===norm(r[0]));return q?r.map((v,i)=>vacia(v)&&q[i]!=null?q[i]:v):r})}
 // Las defunciones del DEIS se imprimen siempre: si el formulador agregó otros indicadores, van después.
 if(k==='epi'&&!base&&X&&!L.some(r=>/defunciones/i.test(String(r[0]||''))))L=B0().filter(r=>/defunciones/i.test(r[0])&&isFinite(num(r[2]))&&r[2]).concat(L);
 if(k==='sitio'&&E&&E.ZUSO&&E.ZUSO.uso){const u=L.find(r=>/uso de suelo/i.test(String(r[0]||'')));if(u){if(vacia(u[1])){L[L.indexOf(u)]=[u[0],'Zona '+E.ZUSO.cod,vacia(u[2])?E.ZUSO.uso.replace(/^./,x=>x.toUpperCase()):u[2],vacia(u[3])&&E.ZUSO.ok?'Cumple':u[3]]}}}
 return {L:L.map(r=>cols.map((x,i)=>r[i]==null?'':r[i])),base}}
function word(E,P,ks,o){o=o||{};const C=cfg(P),out=[];(Array.isArray(ks)?ks:[ks]).forEach(k=>{const c=C[k];if(!c)return;out.push(...una(E,P,k,c,o))});return out}
function una(E,P,k,c,o){const B=BLOQUES[k],cols=colsDe(P,k,c),cal=calcDe(k,c),{L,base}=filasWord(P,k,c,cols,E),out=[],TT=totales(P);if(!L.length)return out;
 const tit=c.titulo||B.t,lin=k==='exist'&&c.lineal,heads=[],w=[],bold=E.bold,sumable=NUMS[k]&&!lin,eti=estimada(P,k),uso=total(P,c),ref=esRef(P,c);
 if(o.h2!==false)out.push(E.H2(tit));
 // Las columnas calculadas van donde corresponde; el resto conserva su orden.
 const plan=[];cols.forEach((x,i)=>{cal.filter(z=>z[0]===i).forEach(z=>plan.push({cal:z}));plan.push({i,x})});cal.filter(z=>z[0]>=cols.length).forEach(z=>plan.push({cal:z}));
 plan.forEach(p=>{heads.push(p.cal?p.cal[1]:p.x.t);w.push(p.cal?p.cal[2]:p.x.x)});const tw=w.reduce((a,b)=>a+b,0);w[0]+=8838-tw;
 // Ninguna columna más angosta que la palabra más larga de su título o de la marca: el ancho sale de la columna más ancha.
 w.forEach((x,i)=>{const f=1000-x;if(f>0){const m=w.indexOf(Math.max(...w));w[m]-=f;w[i]+=f}});
 const izq=plan.map((p,j)=>!p.cal&&!p.x.n?j:-1).filter(j=>j>0);
 const fila=r=>plan.map(p=>{if(p.cal){const s=subtotal(k,r);return s==null?marca('P'):k==='pma'||k==='exist'?dec(s):fmt(k==='dot'&&/mensual/.test(p.cal[1])?s/12:s)}
  const v=r[p.i];if(k==='eq'&&p.i===2)return nomClase(claseEq(r));if(!vacia(v)&&p.x.n&&/\$/.test(p.x.t))return fmt(v);return celda(p.x,v)});
 const cierra=(t,v,i)=>{const r=heads.map(()=>'');r[0]=t;const j=k==='exist'?plan.findIndex(p=>p.cal):r.length-1;r[j]=v;if(i)Object.entries(i).forEach(([a,b])=>r[a]=b);return bold(r)},fv=k==='pma'||k==='exist'?dec:fmt;
 const rows=[];
 if((k==='pma'||k==='obra')&&!base){const G=[];L.forEach(r=>{let g=G.find(x=>x.a===r[0]);if(!g)G.push(g={a:r[0],r:[]});g.r.push(r)});
  G.forEach(g=>{g.r.forEach(r=>rows.push(fila(r)));const s=g.r.map(r=>subtotal(k,r));if(G.length>1&&!vacia(g.a)&&g.r.length>1&&s.every(x=>x!=null))rows.push(cierra('Subtotal '+String(g.a).toLowerCase(),fv(s.reduce((a,x)=>a+x,0))))})}
 else if(k==='eq'&&!base){const G=['eq','eqm','veh'].map(z=>L.filter(r=>claseEq(r)===z)).filter(g=>g.length);G.forEach(g=>{g.forEach(r=>rows.push(fila(r)));const s=g.map(r=>subtotal(k,r));if(G.length>1&&s.every(x=>x!=null))rows.push(cierra('Subtotal '+({eq:'equipos',eqm:'equipamiento',veh:'vehículos'})[claseEq(g[0])],fmt(s.reduce((a,x)=>a+x,0))))})}
 else L.forEach(r=>rows.push(fila(r)));
 if(sumable){const s=suma(P,k),tt=k==='eq'?TT.eq.total+TT.eqm.total+TT.veh.total:s.total;
  // Fila de total: la suma de la tabla si está completa. Si no, el valor que usa el estudio, dicho como lo que es.
  if(s.completo){const ex=k==='dot'?{[plan.findIndex(p=>p.i===3)]:dec(TT.per),[plan.findIndex(p=>p.cal&&/mensual/.test(p.cal[1]))]:fmt(tt/12)}:null;if(ex&&TT.perAct!=null)ex[plan.findIndex(p=>p.i===2)]=dec(TT.perAct);rows.push(cierra(eti?marca('R','Total'):'Total',fv(tt),ex))}
  else if(uso)rows.push(cierra(ref?marca('R','Valor usado en la evaluación'):'Total informado, sin su desglose',fv(uso)));
  else rows.push(cierra('Total',marca('P')))}
 out.push(Object.assign(E.T(heads,rows,w,{izq}),{__rk:k}));out.push(E.CAP(tit,eti?'estimación del formulador, por validar con: '+(c.fuente||B.fuente):c.fuente||B.fuente));
 const f=rows.reduce((a,r)=>a+r.filter(x=>x&&(x.__mk===MK_P||x.__mk===MK_M)).length,0);if(f)E.PEND(`${f} ${f===1?'celda':'celdas'} de la tabla "${tit}"`);if(eti)E.PEND(`respaldo de los valores estimados de la tabla "${tit}"`);if(ref&&!suma(P,k).completo)E.PEND(`valor de referencia por validar en la tabla "${tit}"`);
 if(k==='dot'&&!base)out.push(...incremental(E,P,eti));
 return out}

/** Gasto actual, con proyecto e incremental por estamento: la misma grilla, separada como la pide la evaluación. */
function incremental(E,P,eti){const G=[];filas(P,'dot').forEach(r=>{let g=G.find(x=>x.a===r[0]);if(!g)G.push(g={a:r[0],r:[]});g.r.push(r)});if(!G.length)return [];
 const c=(r,i)=>vacia(r[i])||vacia(r[4])||vacia(r[5])?null:num(r[i])*num(r[4])*SEM*num(r[5]),s=(g,i)=>{const v=g.r.map(r=>c(r,i));return v.every(x=>x!=null)?v.reduce((a,x)=>a+x,0):null},f=x=>x==null?marca('P'):fmt(x);
 const L=G.map(g=>[g.a,s(g,2),s(g,3)]),t=i=>L.every(r=>r[i]!=null)?L.reduce((a,r)=>a+r[i],0):null,fila=r=>[r[0],f(r[1]),f(r[2]),f(r[1]==null||r[2]==null?null:r[2]-r[1])];
 return [E.T(['Estamento','Gasto actual $ al año','Con proyecto $ al año','Incremental $ al año'],L.map(fila).concat([E.bold(fila([eti?marca('R','Total'):'Total',t(1),t(2)]))]),[3138,1900,1900,1900]),E.CAP('Gasto en personal actual, con proyecto e incremental',eti?'estimación del formulador, por validar':'grilla de dotación y turnos')]}

// ---------- resumen para la IA ----------
/** Lo que el redactor puede citar: solo totales de tablas completas. */
function datos(P){const E=estado(P);if(!E.length)return null;return {regla:'Los totales de estas tablas los suma el código. Cita un monto, una superficie o una dotación solo si su tabla está completa, y siempre con el valor exacto de "total". Si la tabla está pendiente o es referencial, no cites la cifra ni la estimes: el documento ya imprime la tabla con sus celdas marcadas.',
 tablas:E.map(e=>({tabla:e.t,estado:e.completo?(e.est?'completa, con valores estimados por validar: si citas su total, dilo como estimación referencial':'completa'):e.n?`incompleta: faltan ${e.faltan} datos`:e.ref?'pendiente, hoy con un valor referencial de otro proyecto':'pendiente',...(e.completo&&NUMS[e.k]&&!(e.k==='exist'&&e.c.lineal)?{total:UNI(e.k)(e.suma)}:{})}))}}

// ---------- pegar desde Excel ----------
const norm=s=>String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9²]+/g,' ').trim();
/** Lee filas copiadas de Excel (columnas separadas por tabulador). Si la primera fila trae los títulos, ordena por ellos. */
function pegar(P,k,txt){const cols=colsDe(P,k),M=String(txt||'').replace(/\r/g,'').split('\n').filter(l=>l.trim()).map(l=>l.split('\t').map(x=>x.trim()));if(!M.length)return [];
 const pal=c=>norm(c.t).split(' ').filter(w=>w.length>2),pos=M[0].map(h=>{const n=norm(h);if(!n)return -1;let i=cols.findIndex(c=>norm(c.t)===n);if(i<0)i=cols.findIndex(c=>n.length>2&&(norm(c.t).startsWith(n)||pal(c)[0]===n.split(' ')[0]));return i});
 const cab=pos.filter(i=>i>=0).length>=2&&!M[0].some(x=>/^\$?\s*\d[\d.,]*$/.test(x)),map=cab?pos:cols.map((c,i)=>i);
 return (cab?M.slice(1):M).map(r=>{const f=cols.map(()=>'');map.forEach((i,j)=>{if(i<0||r[j]==null||f[i]!=='')return;const c=cols[i],v=r[j];if(!v)return;
   if(c.n){const s=v.replace(/[^\d.,-]/g,'');if(!/\d/.test(s))return;const n=num(s);f[i]=n===0?'0':n}
   else if(c.sel){const n=norm(v),o=c.sel.find(x=>norm(x[1])===n||norm(x[0])===n)||c.sel.find(x=>x[0]&&(norm(x[1]).startsWith(n.slice(0,5))||n.startsWith(norm(x[1]).slice(0,5))));f[i]=o?o[0]:k==='pma'?v:''}
   else f[i]=v});if(k==='eq'&&!f[2])f[2]='eq';return f}).filter(f=>conDato(f)&&!/^(sub)?total\b/i.test(String(f.find(x=>!vacia(x)))))}
const nueva=(P,k)=>colsDe(P,k).map((c,i)=>k==='eq'&&i===2?'eq':'');

const API={MK_P,MK_R,MK_M,baseDe,norm,SEM,BLOQUES,ORDEN,cfg,asegura,filas,ESTIMABLES,estimada,colsDe,calcDe,subtotal,suma,totales,aplica,marca,estado,avisos,word,datos,pegar,nueva,num,vacia,claseEq,nomClase};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaResp=API;
})(typeof window!=='undefined'?window:globalThis);
