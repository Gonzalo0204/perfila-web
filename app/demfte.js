/* Avra · demanda con fuente para las tipologías SNI y el proyecto menor a 5.000 UTM (window.PerfilaFte).
   Reemplaza los coeficientes por habitante del catálogo, que no tenían fuente, por un dato respaldado. Vive en P.g.dfu; g.coef pasa a ser un resultado (sync).
   modo 'dato': el usuario escribe la demanda anual y de dónde sale.
   modo 'com': se calcula con la comuna (Censo 2024, estadísticas vitales) y la metodología del sector, solo donde ese cálculo tiene respaldo.
   Sin P.g.dfu rige el coeficiente del proyecto, como antes. Deporte tiene su propio cálculo (demdep.js), y APS y SAR también. */
(function(root){
const num=x=>{if(typeof x==='number')return isFinite(x)?x:0;const n=parseFloat(String(x??'').replace(/\./g,'').replace(',','.'));return isFinite(n)?n:0};
const fmt=x=>Math.round(num(x)).toLocaleString('de-DE'),dec=(x,d=2)=>String(Math.round(num(x)*10**d)/10**d).replace('.',',');
const nrm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const FUERA=['sar','deporte','cesfam','cecosf','posta'];
// La unidad es la población cubierta: la demanda es la población objetivo y no hay tasa que respaldar.
const COBERTURA=['espacio-publico','parque-nuevo','parque-mejora','macro-urbana','pqmb','sendas','carabineros','pdi'];
const VIV='¿Cuántas viviendas necesitan el servicio?',VIVF='Catastro de viviendas o listado de familias';
const VEH='¿Cuántos vehículos pasan al día?',VEHF='Conteo de tránsito o censo de la Dirección de Vialidad';
// q: pregunta · f: dónde se consigue · com: cálculo comunal disponible · fijo: no crece con la población
const DATO={
 cosam:{q:'¿Cuántas personas necesitan atención de salud mental?',f:'Servicio de Salud: población mayor y menor de 20 años por la prevalencia y el porcentaje de atención que informa el MINSAL (Metodología COSAM 2023, pág. 17)'},
 samu:{q:'¿Cuántas atenciones de ambulancia se necesitan al año?',f:'Centro regulador del SAMU: atenciones de los últimos años'},
 hospital:{q:'¿Cuántos egresos hospitalarios se esperan al año?',f:'Servicio de Salud o DEIS: egresos por comuna de residencia'},
 'edu-basica':{q:'¿Cuántos alumnos necesitan cupo?',f:'Matrícula de los últimos 5 años, MINEDUC',com:'esc'},
 'edu-parvularia':{q:'¿Cuántos niños y niñas necesitan cupo?',f:'Matrícula y lista de espera de los jardines del sector (JUNJI, Integra o municipio)'},
 'edu-tp':{q:'¿Cuántos alumnos necesitan cupo?',f:'Matrícula de los últimos 5 años, MINEDUC'},
 'edu-diferencial':{q:'¿Cuántos alumnos necesitan cupo?',f:'Matrícula y lista de espera del establecimiento'},
 'edu-adultos':{q:'¿Cuántos alumnos necesitan cupo?',f:'Matrícula y lista de espera del establecimiento'},
 'edu-superior':{q:'¿Cuántos estudiantes usarán el edificio?',f:'Matrícula de la institución'},
 cultura:{q:'¿Cuántas personas usarían el recinto en un año?',f:'Asistencia a talleres y actividades culturales de la comuna, más las solicitudes sin atender'},
 patrimonio:{q:'¿Cuántas visitas tendría el inmueble en un año?',f:'Registro de visitas del inmueble o de uno parecido'},
 'adulto-mayor':{q:'¿Cuántas personas mayores necesitan el servicio?',f:'Registro municipal, lista de espera o SENAMA'},
 cementerio:{q:'¿Cuántas sepultaciones hay al año?',f:'Registro del cementerio',com:'def'},
 'sede-social':{q:'¿Cuántas personas usan o usarían la sede?',f:'Listado de socios de la junta de vecinos y organizaciones del sector'},
 'complejo-fronterizo':{q:'¿Cuántos pasajeros y vehículos pasan al año?',f:'Registros de Aduanas, PDI o la Unidad de Pasos Fronterizos'},
 'vivienda-social':{q:'¿Cuántas viviendas se necesitan?',f:'Familias inscritas en el Registro Nacional de Postulantes del MINVU',fijo:1},
 'vivienda-am':{q:'¿Cuántas viviendas tuteladas se necesitan?',f:'Lista de espera municipal o de SENAMA'},
 casetas:{q:VIV,f:VIVF,com:'viv'},campamentos:{q:VIV,f:'Catastro de campamentos del MINVU',com:'viv'},'saneamiento-pob':{q:VIV,f:VIVF,com:'viv'},
 apr:{q:'¿Cuántos arranques se necesitan?',f:'Padrón de socios del comité de agua potable rural',com:'viv'},
 'apr-fv':{q:'¿Cuántos kWh consume el sistema al año?',f:'Boletas de electricidad de los últimos 12 meses'},
 'as-rural':{q:'¿Cuántas viviendas se conectarían al alcantarillado?',f:VIVF,com:'viv'},'as-urbano':{q:'¿Cuántas viviendas se conectarían al alcantarillado?',f:VIVF,com:'viv'},
 'aguas-lluvias':{q:'¿Cuántas viviendas quedarían protegidas?',f:'Plano de la zona que se inunda',com:'viv'},
 defensas:{q:'¿Cuántas viviendas y hectáreas quedarían protegidas?',f:'Plano de la zona que se inunda',fijo:1},
 riego:{q:'¿Cuántas hectáreas se regarían?',f:'Comunidad de aguas, INDAP o Comisión Nacional de Riego',fijo:1},
 residuos:{q:'¿Cuántas toneladas de basura se recogen al año?',f:'Municipio o Sistema Nacional de Declaración de Residuos (SINADER)',com:'res'},
 matadero:{q:'¿Cuántos animales se faenarían al año?',f:'Registros del matadero, SAG o INE'},
 caleta:{q:'¿Cuántos pescadores usan la caleta?',f:'Registro Pesquero Artesanal de SERNAPESCA',fijo:1},
 bomberos:{q:'¿Cuántas viviendas cubriría el cuartel?',f:'Censo 2024 del área de cobertura',com:'viv'},
 justicia:{q:'¿Cuántas personas se atienden al año?',f:'Registro de atenciones de la institución'},
 'poder-judicial':{q:'¿Cuántas causas ingresan al año?',f:'Estadísticas del Poder Judicial'},
 'justicia-juvenil':{q:'¿Cuántas plazas se necesitan?',f:'Servicio Nacional de Reinserción Social Juvenil'},
 penitenciario:{q:'¿Cuántas plazas se necesitan?',f:'Estadística de población penal de Gendarmería'},
 alumbrado:{q:'¿Cuántas luminarias se necesitan?',f:'Catastro municipal de alumbrado público',fijo:1},
 'electrif-rural':{q:VIV,f:VIVF,com:'viv'},autogeneracion:{q:VIV,f:VIVF,com:'viv'},
 'energia-distrital':{q:'¿Cuántas viviendas se conectarían?',f:VIVF},
 'edif-publica':{q:'¿Cuántos funcionarios y usuarios tiene el edificio?',f:'Dotación de personal y registro de atenciones'},
 telecom:{q:'¿Cuántas personas se conectarían?',f:'Encuesta de conectividad o catastro de viviendas sin servicio'},
 turismo:{q:'¿Cuántos días-visitante hay al año?',f:'Visitas al año por los días que se queda cada una (SERNATUR o municipio)'},
 asp:{q:'¿Cuántas visitas recibe el área al año?',f:'Estadística de visitantes de CONAF o del Servicio de Biodiversidad'},
 'borde-costero':{q:'¿Cuántas visitas recibe el lugar al año?',f:'Conteo de personas en temporada alta y baja, SERNATUR o municipio'},
 mercado:{q:'¿Cuántos locatarios y compradores usan el mercado?',f:'Listado de locatarios y conteo de público'},
 'vial-interurbana':{q:VEH,f:VEHF},'caminos-rurales':{q:VEH,f:VEHF},puentes:{q:VEH,f:VEHF},'vial-intermedia':{q:VEH,f:'Conteo de tránsito del estudio'},
 'vial-estructurante':{q:'¿Cuántos viajes se hacen al día por la vía?',f:'Modelo de transporte de SECTRA o conteo de tránsito'},
 'vial-local':{q:'¿Cuántos metros de calzada hay que pavimentar?',f:'Levantamiento de las calles sin pavimento o en mal estado',fijo:1},
 'pav-participativa':{q:'¿Cuántos metros de calzada hay que pavimentar?',f:'Levantamiento de las calles sin pavimento o en mal estado',fijo:1},
 'rutas-peatonales':{q:'¿Cuántos peatones usan la ruta?',f:'Conteo de peatones'},
 ciclovias:{q:'¿Cuántos viajes en bicicleta se harían?',f:'Conteo de ciclistas o encuesta de viajes'},
 aerodromo:{q:'¿Cuántas operaciones aéreas hay al año?',f:'Dirección General de Aeronáutica Civil'},
 aeropuerto:{q:'¿Cuántos pasajeros hay al año?',f:'Junta de Aeronáutica Civil'},
 ferroviario:{q:'¿Cuántos pasajeros viajan al año?',f:'EFE o estudio de demanda'},
 'conexion-maritima':{q:'¿Cuántos pasajeros y carga se mueven al año?',f:'Registro del operador o Subsecretaría de Transportes'},
 portuaria:{q:'¿Cuántas toneladas se mueven al año?',f:'Estadística de la empresa portuaria'},
 'empresas-estado':{q:'¿Cuántos usuarios se atienden al año?',f:'Registros de la empresa'},
 mineria:{q:'¿Cuántas toneladas se procesan al año?',f:'ENAMI o registros de las faenas'}};
const GEN={q:'¿De cuánto es la demanda?',f:'Registros del servicio, encuesta o estudio'};
const tip=P=>(P&&P.g&&P.g.tip)||'',info=P=>DATO[tip(P)]||GEN;
const es=P=>!!(tip(P)&&!(P.v&&P.v.via)&&!FUERA.includes(tip(P)));
const cobertura=P=>es(P)&&COBERTURA.includes(tip(P));
const pide=P=>es(P)&&!cobertura(P);
const activa=P=>pide(P)&&!!P.g.dfu&&(P.g.dfu.modo==='dato'||P.g.dfu.modo==='com'&&!!info(P).com);
const unidad=P=>{const G=root.PerfilaG2,T=G&&G.tipo&&G.tipo(tip(P));return (T&&T.unidad)||'usuarios'};
/* ---------- cálculo comunal ---------- */
const comDe=P=>String((P.claves||{}).comuna||(P.meta||{}).comuna||'').trim();
function base(P){const DC=root.PERFILA_DC||(typeof DCDATA!=='undefined'?DCDATA:null);return DC&&DC.com?Object.values(DC.com).find(c=>nrm(c.n)===nrm(comDe(P)))||null:null}
// Tasa por habitante de la comuna y lo que se necesita para explicarla. null si la comuna no trae el dato.
function tasa(c,k){if(!c||!c.pir)return null;const pob=c.pir.reduce((a,x)=>a+x,0),g=i=>c.pir[i]+c.pir[18+i];if(!pob)return null;const o={com:c.n,pob};
 if(k==='viv')return c.hog?Object.assign(o,{t:c.hog/pob,pph:pob/c.hog}):null;
 // 6 a 17 años: 4/5 del grupo 5-9, el grupo 10-14 y 3/5 del grupo 15-19.
 if(k==='esc')return Object.assign(o,{t:(g(1)*.8+g(2)+g(3)*.6)/pob});
 if(k==='def'){const a=Object.keys(c.vit||{}).sort().pop(),d=a&&c.vit[a][1];return d?Object.assign(o,{t:d/pob,anio:a,def:d}):null}
 return k==='res'?Object.assign(o,{t:1}):null}
// Se guarda en el proyecto: el estudio no depende de que la base comunal esté cargada.
function dcom(P){const d=P.g.dfu,k=info(P).com,c=base(P);if(k==='res')return {t:1};if(c){const x=tasa(c,k);if(x)d.ref_com=x;else delete d.ref_com}
 const r=d.ref_com;return r&&nrm(r.com)===nrm(comDe(P))?r:null}
function coef(P){if(!activa(P))return null;const d=P.g.dfu,p=num(P.g.pobObj);if(d.modo==='dato')return num(d.v)>0&&p?num(d.v)/p:null;
 const r=dcom(P);if(!r)return null;return info(P).com==='res'?(num(d.kg)*365/1000||null):r.t}
const falta=P=>activa(P)&&coef(P)==null;
function sync(P){if(!activa(P))return null;const c=coef(P);P.g.coef=c==null?0:c;return c}
// Crecimiento anual de la demanda en %. Metros, luminarias o hectáreas no crecen con la población.
function crec(P){const cr=num(P.g.crec);if(!activa(P)||P.g.dfu.modo==='com')return cr;const x=P.g.dfu.crec;return x!==undefined&&x!==null&&String(x).trim()!==''?num(x):info(P).fijo?0:cr}
function activar(P,modo){if(!pide(P))return;if(modo==='com'&&!info(P).com)modo='dato';P.g.dfu=Object.assign({v:0,fte:'',crec:info(P).fijo?0:'',kg:1.1},P.g.dfu||{},{modo});sync(P)}
const porDefecto=P=>info(P).com?'com':'dato';
/* ---------- textos ---------- */
function frase(P){if(coef(P)==null)return '';const d=P.g.dfu,u=unidad(P),p=fmt(P.g.pobObj),r=d.modo==='com'?dcom(P):null,k=info(P).com;
 if(!r){const f=String(d.fte||'').trim().replace(/\.+$/,''),c=crec(P);
  return `La demanda del año base es de ${fmt(d.v)} ${u}, ${f?'según la siguiente fuente: '+f:'dato informado por la institución formuladora'}. ${c?`Se proyecta con un crecimiento de ${dec(c)}% anual${c===num(P.g.crec)?', el mismo de la población objetivo':''}.`:'Se mantiene constante en el horizonte, porque no depende del crecimiento de la población.'}`}
 if(k==='viv')return `La demanda se obtiene al dividir la población objetivo, ${p} personas, por ${dec(r.pph)} personas por hogar, promedio de la comuna de ${r.com} en el Censo 2024 (INE).`;
 if(k==='esc')return `La demanda corresponde a la población en edad escolar que reside en el área de influencia, como define la Metodología de Infraestructura Educacional del MDSF (2016). En la comuna de ${r.com}, el ${dec(r.t*100,1)}% de la población tiene entre 6 y 17 años, proporción calculada con los grupos quinquenales de edad del Censo 2024 (INE) y aplicada a la población objetivo de ${p} personas.`;
 if(k==='def')return `La demanda se estima con la mortalidad de la comuna de ${r.com}: ${fmt(r.def)} defunciones en ${r.anio} (INE, Estadísticas vitales), equivalentes a ${dec(r.t*1000,1)} por cada mil habitantes censados en 2024. Esa tasa se aplica a la población objetivo de ${p} personas.`;
 return `La demanda se obtiene al multiplicar la población objetivo, ${p} personas, por una generación de ${dec(d.kg)} kilos de residuos por persona al día durante 365 días${num(d.kg)===1.1?', valor que usa como ejemplo la Metodología de Gestión Integral de Residuos Sólidos Domiciliarios del MDSF (2022)':''}.`}
// Avisos en palabras simples.
function avisos(P){const out=[],a=(nivel,t)=>out.push({nivel,t});if(!pide(P))return out;const d=P.g.dfu||{},I=info(P),u=unidad(P);
 if(!activa(P)){a('aviso',`La demanda de este proyecto usa ${dec(P.g.coef,3)} ${u.replace(/ anuales?$/,'')} por habitante, un número de Avra sin fuente oficial. ${I.com?'Elige calcularla con los datos de tu comuna o escribe':'Escribe'} el dato real: ${low(I.q)}`);return out}
 if(falta(P)){if(num(P.g.pobObj)||d.modo==='com')a('error',d.modo==='com'?'Falta la demanda: no hay datos de la comuna para calcularla. Revisa la comuna del paso 1 o escribe el dato.':`Falta la demanda. ${I.q} Lo puedes conseguir en: ${I.f}.`);return out}
 if(d.modo==='dato'&&!String(d.fte||'').trim())a('aviso','La demanda no dice de dónde sale. Escribe la fuente (registro, conteo, estudio) y el año: el analista la va a pedir.');
 // Una lista de espera cuenta a quienes no tienen cupo: restarle la oferta los descuenta dos veces.
 if(d.modo==='dato'&&num(d.v)>0&&/lista[s]? de espera/i.test(d.fte||'')&&!/matr[ií]cula|atendid|asisten|ocupad/i.test(d.fte||'')){const of=num((root.PerfilaG2&&root.PerfilaG2.calc(P)||{}).of);
  if(of>0)a('error',`La demanda viene de una lista de espera (${fmt(d.v)}), pero también hay una oferta actual de ${fmt(of)} ${u}. Quienes esperan no tienen cupo, así que la demanda total es la suma: ${fmt(num(d.v)+of)}. Si es así, escribe ese número e indica en la fuente "matrícula y lista de espera".`)}
 return out}
const low=s=>String(s||'').replace(/^.(?![A-ZÁÉÍÓÚÑ])/,c=>c.toLowerCase()).replace(/^¿(.)/,(m,c)=>'¿'+c.toLowerCase());
const API={DATO,COBERTURA,es,pide,cobertura,activa,activar,porDefecto,coef,falta,sync,crec,frase,avisos,tasa,info,unidad};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaFte=API;

/* ---------- pantalla ---------- */
if(typeof document==='undefined'||typeof document.addEventListener!=='function')return;
const P_=()=>typeof cur!=='undefined'&&cur?projs[cur]:null,cifras=P=>PerfilaG2.cifrasDemanda(P,PerfilaG2.calc(P));
function resumen(P){if(coef(P)==null)return `<p class="st" style="margin:0">${num(P.g.pobObj)?P.g.dfu.modo==='com'?'Falta la comuna para hacer el cálculo.':'Escribe el dato para calcular la demanda. Avra no pone un número inventado.':'Falta la población objetivo.'}</p>`;
 const C=PerfilaG2.calc(P),D=C.proy[0][2],b=D-C.of,u=esc(unidad(P));return `<p style="margin:0">Demanda: <b>${fmt(D)} ${u}</b>. Oferta actual: <b>${fmt(C.of)}</b>. ${b>0?`Faltan <b>${fmt(b)}</b>.`:`Hoy sobran <b>${fmt(-b)}</b>: con estos datos no falta capacidad.`}</p>${P.g.dfu.modo==='com'?`<p class="st" style="margin:6px 0 0">${esc(frase(P))}</p>`:''}`}
const viejas=P=>{const r=(P.g.dfu||{}).ref,c=r&&cifras(P);return !!(c&&Math.round(r.demanda_anio_base)!==Math.round(c.demanda_anio_base))};
const pie=P=>`${resumen(P)}${viejas(P)?`<div class="row" style="margin-top:8px"><button type="button" class="btn sm" data-dfutxt="1">Actualizar los textos con esta demanda</button><span class="st">Sin IA. Cambia las cifras anteriores en todos los pasos.</span></div>`:''}`;
function tarjeta(P){if(!es(P))return '';const I=info(P),u=unidad(P);
 if(cobertura(P))return `<div class="f wide" id="dfu" tabindex="-1"><label>Demanda</label><p class="st" style="margin:4px 0">En esta tipología la demanda es la población objetivo: ${fmt(num(P.g.pobObj)*(num(P.g.coef)||1))} ${esc(u)}. No hay que calcular nada más.</p></div>`;
 const d=P.g.dfu||{},m=activa(P)?d.modo:'',b=(k,t)=>`<button type="button" data-dfumodo="${k}" aria-pressed="${m===k}">${t}</button>`;
 return `<div class="f wide" id="dfu" tabindex="-1"><label>${esc(I.q)}</label>${I.com||!m?`<div class="modo" role="group" aria-label="Cómo se calcula la demanda">${I.com?b('com','Calcular con los datos de la comuna'):''}${b('dato','Tengo el dato')}</div>`:''}
 ${!m?`<p class="st" style="margin:8px 0">Hoy el estudio usa ${dec(P.g.coef,3)} ${esc(u.replace(/ anuales?$/,''))} por habitante, un número sin fuente oficial. Elige una opción para respaldarlo.</p>`
 :m==='dato'?`<div class="grid" style="margin-top:10px">${F('g.dfu.v',u.replace(/^./,c=>c.toUpperCase()),{n:'',h:'Se consigue en: '+I.f})}${F('g.dfu.fte','¿De dónde sale el dato?',{ph:'Ej.: registro municipal, 2026',h:'Nombre del registro, conteo o estudio, y el año'})}${F('g.dfu.crec','¿Cuánto crece al año?',{n:'%',h:I.fijo?'0 si no cambia con los años':'En blanco crece igual que la población'})}</div>`
 :I.com==='res'?`<div class="grid" style="margin-top:10px">${F('g.dfu.kg','Kilos de basura por persona al día',{n:'kg',h:'1,1 es el ejemplo de la metodología del MDSF (2022, pág. 102). Cámbialo por el de tu municipio o el de SINADER'})}</div>`:''}
 ${m?`<div id="dfu-res" class="alert info" style="margin-top:10px" aria-live="polite">${pie(P)}</div>`:''}</div>`}
// El método de la demanda se vuelve a escribir con el dato vigente, salvo que lo haya escrito el usuario o el redactor.
function metodo(P,forzar){if(!forzar&&((P.edit||{})['g.demandaDesc']||(P.redactado||{})['g.demandaDesc']))return;P.g.demandaDesc='';if(coef(P)!=null)PerfilaG2.generar(P,true);
 const t=document.querySelector('[data-k="g.demandaDesc"]');if(t&&t!==document.activeElement){t.value=P.g.demandaDesc;if(typeof marcarFaltas==='function')marcarFaltas()}}
function pinta(P){const n=document.getElementById('dfu-res');if(n)n.innerHTML=pie(P)}
API.tarjeta=tarjeta;
document.addEventListener('click',e=>{const t=e.target.closest('[data-dfumodo],[data-dfutxt]'),P=P_();if(!t||!P||!pide(P))return;
 if(t.dataset.dfumodo){const a=(P.g.dfu||{}).ref||cifras(P);activar(P,t.dataset.dfumodo);if(a)P.g.dfu.ref=a;metodo(P)}
 else{const b=cifras(P),a=P.g.dfu.ref;PerfilaAg.campos(P).forEach(([k])=>{const v=get(P,k);if(typeof v!=='string')return;const w=PerfilaDep.reCifras(v,a,b);if(w!==v)set(P,k,w)});
  delete (P.edit||{})['g.demandaDesc'];metodo(P,true);fixCifras(P);P.g.dfu.ref=b}
 markEdit(P,'g.dfu');touch();rerenderSec()});
const RX=/^g\.(dfu\.|pobObj|crec)/;
document.addEventListener('input',e=>{const k=(e.target.dataset||{}).k||'',P=P_();if(!P||!RX.test(k)||!activa(P))return;setTimeout(()=>{sync(P);pinta(P);if(typeof liveGen==='function')liveGen(P)},0)});
document.addEventListener('change',e=>{const k=(e.target.dataset||{}).k||'',P=P_();if(!P||!RX.test(k)||!activa(P))return;setTimeout(()=>{sync(P);if(!P.g.dfu.ref&&coef(P)!=null)P.g.dfu.ref=cifras(P);metodo(P);pinta(P);touch()},0)});
})(typeof window!=='undefined'?window:globalThis);
