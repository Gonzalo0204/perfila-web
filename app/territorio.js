/* Perfila · Agente Investigador territorial.
   Reúne los datos del territorio con su fuente y año, identifica la ERD vigente de la región
   y sugiere el lineamiento que corresponde a la iniciativa. Navegador (window.PerfilaTerr) y Node. */
(function(root){
'use strict';
let ERD=null,PLA=null;
const isNode=typeof module!=='undefined'&&module.exports;
function setERD(j){ERD=j}
let IDS=null;
async function load(base){if(!PLA)fetch((base||'')+'territorio/pladeco.json').then(r=>r.ok?r.json():null).then(j=>{PLA=j;if(typeof document!=='undefined'){const el=document.getElementById('invcard');if(el&&typeof onPLA==='function')onPLA()}}).catch(()=>{});if(!IDS)fetch((base||'')+'territorio/ids2026.json').then(r=>r.ok?r.json():null).then(j=>{IDS=j}).catch(()=>{});if(ERD)return ERD;try{const r=await fetch((base||'')+'territorio/erd_regiones.json');ERD=await r.json()}catch(e){ERD={regiones:{}}}return ERD}
if(isNode){try{ERD=require('./territorio/erd_regiones.json')}catch(e){}try{PLA=require('./territorio/pladeco.json')}catch(e){}try{IDS=require('./territorio/ids2026.json')}catch(e){}}
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/^region\s+(de\s+la\s+|de\s+los\s+|del\s+|de\s+)?/,'').replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
function erdDe(region){if(!ERD||!region)return null;const n=norm(region);const R=ERD.regiones||{};
 const k=Object.keys(R).find(x=>norm(x)===n)||Object.keys(R).find(x=>{const a=norm(x);return a.includes(n)||n.includes(a)})||(/metropolitana|santiago/.test(n)?'Metropolitana de Santiago':null)||(/higgins/.test(n)?"Libertador General Bernardo O'Higgins":null)||(/aysen/.test(n)?'Aysén del General Carlos Ibáñez del Campo':null)||(/magallanes/.test(n)?'Magallanes y de la Antártica Chilena':null);
 return k&&R[k]?Object.assign({region:k},R[k]):null}
const KW={seguridad:/segur|prevenc|convivencia/,alumbrado:/segur|espacio|habitab|calidad de vida|infraestructura/,deporte:/deport|vida saludable|recreac|espacio|calidad de vida/,espacio:/espacio|habitab|calidad de vida|integrad/,vial:/movilidad|conectividad|infraestructura|planificaci|territorio/,peatonal:/movilidad|espacio|habitab/,agua:/hidric|agua|servicios basicos|sustentab|medio ambiente|resilien/,salud:/salud|bienestar|calidad de vida|desarrollo social/,educacion:/educa|capital humano/,comunitario:/social|capital social|cohesi|participa|integrad|equidad/,cultura:/cultur|patrimon|identidad/,anf:/gobern|administraci|segur|calidad de vida/,general:/calidad de vida|social|desarrollo/};
// "temas" de una región manda sobre las palabras: "Seguridad hídrica" no es seguridad pública.
function sugerirEje(E,tema){if(!E||!E.ejes||!E.ejes.length)return null;const fijo=(E.temas||{})[tema]||(!KW[tema]&&(E.temas||{}).general);if(fijo){const e=E.ejes.find(x=>x[0]===fijo);if(e)return e}const re=KW[tema]||KW.general;let best=null,bs=0;
 E.ejes.forEach((e,i)=>{const t=norm(e[1]);const m=t.match(new RegExp(re.source,'g'));const s=(m?m.length:0)*10-i*0.01;if(s>bs){bs=s;best=e}});return bs>0?best:null}
const f0=v=>Math.round(+v||0).toLocaleString('es-CL'),p1=v=>((+v||0)*100).toFixed(1).replace('.',',')+'%';
/* Ficha con dato, valor, fuente y año, a partir del contexto comunal (G.contexto). */
function ficha(ctx,extra){const L=[];if(!ctx||!ctx.com)return L;const c=ctx.com,F=ctx.fuentes||{};
 const add=(dato,valor,fuente,anio)=>{if(valor!==''&&valor!=null)L.push({dato,valor,fuente,anio})};
 add('Población comunal',f0(c.pob),F.censo||'INE, Censo 2024','2024');
 if(c.h)add('Hombres / mujeres',f0(c.h)+' / '+f0(c.m),F.censo||'INE, Censo 2024','2024');
 if(c.p65)add('Personas de 65 años y más',f0(c.p65)+' ('+p1(c.p65/c.pob)+')',F.censo||'INE, Censo 2024','2024');
 if(c.p014)add('Personas de 0 a 14 años',f0(c.p014)+' ('+p1(c.p014/c.pob)+')',F.censo||'INE, Censo 2024','2024');
 if(c.viv)add('Viviendas',f0(c.viv),F.censo||'INE, Censo 2024','2024');
 if(c.esc)add('Escolaridad promedio (años)',String(c.esc).replace('.',','),F.censo||'INE, Censo 2024','2024');
 const pz=ctx.pobz||{};if(pz.ing)add('Pobreza por ingresos',String(pz.ing[1]).replace('.',',')+'%',F.pobz||'MDSF, SAE',String(pz.ing[0]));if(pz.mul)add('Pobreza multidimensional',String(pz.mul[1]).replace('.',',')+'%',F.pobz||'MDSF, SAE',String(pz.mul[0]));
 // Referente regional con el mismo método que la cifra comunal: sin él, los textos comparaban la SAE comunal con la Casen regional, que usa otra línea de pobreza.
 const nr=(ctx.nivel||{}).reg||{};if(pz.ing&&nr.pobIng!=null)add('Pobreza por ingresos regional, mismo método que la comunal (SAE)',(Math.round(nr.pobIng*10)/10).toFixed(1).replace('.',',')+'%',F.pobz||'MDSF, SAE',String(pz.ing[0]));if(pz.mul&&nr.pobMul!=null)add('Pobreza multidimensional regional, mismo método que la comunal (SAE)',(Math.round(nr.pobMul*10)/10).toFixed(1).replace('.',',')+'%',F.pobz||'MDSF, SAE',String(pz.mul[0]));
 {const enM=typeof PerfilaCoh!=='undefined'?PerfilaCoh.enMargen:null,nota='La diferencia con la región está dentro del margen de la estimación comunal: no es concluyente.';if(enM)[['Pobreza por ingresos',pz.ing,nr.pobIng],['Pobreza multidimensional',pz.mul,nr.pobMul]].forEach(([d,v,r])=>{const f=L.find(x=>x.dato===d);if(f&&v&&r!=null&&enM(v,r))f.nota=nota})}
 if(ctx.km2)add('Superficie comunal',f0(ctx.km2)+' km²',F.geo||'BCN','2023');
 if(ctx.dens)add('Densidad',f0(ctx.dens)+' hab/km²','Elaboración propia (Censo 2024 y BCN)','2024');
 // Con un Censo 2024 menor que la proyección de base 2017, la cifra de 2035 anuncia un crecimiento que ya no ocurrió: no se entrega.
 if(ctx.proyC&&ctx.proyC.length>=34&&!(c.pob<ctx.proyC[22]*.97))add('Población proyectada 2035',f0(ctx.proyC[33]),F.proy||'INE, proyecciones de población','2035');
 (extra||[]).forEach(x=>add(x.dato,x.valor,x.fuente,x.anio));
 // La pobreza Casen regional (línea nueva) solo va a la ficha si no hay referente SAE: juntas, los textos las mezclaban. La sección propia del Word la explica.
 try{idsFicha(ctx.c0&&ctx.c0.r,ctx.c0&&ctx.c0.n).forEach(r=>{if(pz.ing&&nr.pobIng!=null&&/^Pobreza/.test(r.dato))return;L.push(r)})}catch(e){}
 return L}
/* ---------- Secciones del Word ---------- */
function erdSeccion(E,S){const {H2,P_,T:TB,CAP,LI,PEND}=E,out=[],e=S.erdCat;if(!e)return out;
 const rq=e.requisitos||[];
 if(rq.length){out.push(H2('Requisitos transversales del Gobierno Regional'));
  out.push(P_(`${e.circular?'La '+e.circular.nombre+' del Gobierno Regional':'El Gobierno Regional'} establece como requisitos de entrada al proceso de inversión los siguientes ámbitos transversales, que la iniciativa aborda como se indica:`));
  const como={"Diagnóstico de género":`Los beneficiarios se desagregan por sexo y grupo de edad (capítulo de población), y el diseño considera las necesidades diferenciadas de mujeres, hombres y personas con cuidados a cargo en el uso de la infraestructura${S.lugar?' de '+S.lugar:''}.`,"Soluciones basadas en la naturaleza":`El diseño prioriza superficies permeables, arborización con especies de bajo consumo hídrico y manejo de aguas lluvias, cuando la tipología lo permite.`,"Gobernanza multinivel":`La iniciativa requiere la coordinación de ${/^municipalidad/i.test(S.inst||'')?'la '+S.inst:S.inst||'la institución postulante'} con el Gobierno Regional y los servicios sectoriales, y define responsables de operación y mantención.`,"Participación ciudadana":`Se realizará al menos una actividad informativa y consultiva con la comunidad de ${S.lugar||'el área de influencia'}, cuya acta y registro de asistencia se incorporan a los antecedentes de la postulación.`};
  out.push(TB(['Requisito','Exigencia','Cómo lo aborda la iniciativa'],rq.map(r=>[r[0],r[1],como[r[0]]||'[DATO PENDIENTE]']),[1900,3200,3738],{num:false}));
  out.push(CAP('Requisitos transversales de entrada al proceso de inversión',e.circular?e.circular.nombre:'Gobierno Regional'));
  out.push(PEND('evidencia de la actividad de participación ciudadana (acta, fotografías y lista de asistencia)'))}
 return out}
function fuentesSeccion(E,S){const {H2,P_,T:TB,CAP}=E,out=[],L=(S.fuentes||[]).filter(x=>x&&x.dato);if(!L.length)return out;
 out.push(H2('Fuentes de información del diagnóstico'));
 out.push(P_('Los datos del territorio utilizados en este estudio se obtuvieron de las siguientes fuentes oficiales. Cada cifra conserva su fuente y año de referencia, para su verificación por el analista:'));
 out.push(TB(['Dato','Valor','Fuente','Año'],L.map(x=>[x.dato,String(x.valor),x.fuente,String(x.anio||'')]),[2600,1700,3638,900],{num:false}));
 out.push(CAP('Fuentes de información del diagnóstico territorial','elaboración propia'));
 return out}


/* ---------- Unidades vecinales (MDSF, RSH junio 2026) ---------- */
const UVC={},UVR={};let UVI=null;
function uvReg(r){if(UVR[r])return UVR[r];UVR[r]=isNode?Promise.resolve((()=>{try{return require('./territorio/uvr/r'+r+'.json')}catch(e){return {}}})()):fetch('territorio/uvr/r'+r+'.json').then(x=>x.ok?x.json():{}).catch(()=>({}));return UVR[r]}
function uv(cut){cut=String(+cut);if(!UVC[cut])UVC[cut]=uvReg(Math.floor(+cut/1000)).then(d=>(d&&d[cut])||null);return UVC[cut]}
function uvIdx(){if(UVI)return UVI;UVI=isNode?Promise.resolve((()=>{try{return require('./territorio/uv_indice.json')}catch(e){return {}}})()):fetch('territorio/uv_indice.json').then(r=>r.ok?r.json():{}).catch(()=>({}));return UVI}
const UVF='MDSF, Registro Social de Hogares, cobertura de unidades vecinales (junio 2026)';
function uvSeccion(E,S){const {H2,P_,T:TB,CAP,FIG,PEND}=E,out=[],sel=(S.uvSel||[]).filter(x=>x&&x.c);
 if(!S.uvN&&!sel.length)return out;
 out.push(H2('Unidades vecinales del área de influencia'));
 const tot=sel.reduce((a,x)=>a+(+x.k||0),0);
 out.push(P_(`La comuna de ${S.com} se organiza en ${S.uvN?S.uvN+' unidades vecinales':'unidades vecinales'}, según la cobertura oficial del Ministerio de Desarrollo Social y Familia (Registro Social de Hogares, junio de 2026), que delimita los territorios de las juntas de vecinos definidos por decreto municipal.${sel.length?` El área de influencia directa de la iniciativa comprende ${sel.length===1?'la unidad vecinal '+sel[0].c:sel.length+' unidades vecinales ('+sel.map(x=>x.c).join(', ')+')'}, con una superficie de ${tot.toFixed(2).replace('.',',')} km².`:''}`));
 if(FIG){const f=FIG('uv');if(f&&f.length)out.push(...f)}
 const f=n=>Math.round(n).toLocaleString('de-DE'),conP=sel.some(x=>+x.p>0);
 // Con varios puntos de intervención, el emplazamiento es toda UV donde cae alguno (P1, P2…); con uno, la primera marcada, como siempre.
 const PM=E.P&&typeof PerfilaPuntos!=='undefined'&&PerfilaPuntos.multi(E.P)?PerfilaPuntos.lista(E.P):null,empl=(x,i,a,b)=>{if(!PM)return i===0?a:b;const c=PM.filter(p=>p.uv===String(x.c)).map(p=>p.cod);return c.length?a+' de '+PerfilaPuntos.enum_(c):b};
 if(sel.length&&!conP){out.push(TB(['Unidad vecinal','Superficie (km²)','Relación con el proyecto'],sel.map((x,i)=>[String(x.c),String(x.k).replace('.',','),empl(x,i,'Emplazamiento del proyecto','Área de influencia directa')]).concat([['Total',tot.toFixed(2).replace('.',','),'']]),[2600,2200,4038],{num:false}));
  out.push(CAP('Unidades vecinales del área de influencia',UVF))}
 if(sel.length&&conP){const sp=sel.reduce((a,x)=>a+(+x.p||0),0),sh=sel.reduce((a,x)=>a+(x.h?x.h[0]:0),0),sm=sel.reduce((a,x)=>a+(x.h?x.h[1]:0),0);
  out.push(TB(['Unidad vecinal','Superficie (km²)','Población','Hombres','Mujeres','Relación con el proyecto'],sel.map((x,i)=>[String(x.c)+(x.n?' '+x.n:''),(+x.k).toFixed(2).replace('.',','),f(+x.p||0),x.h?f(x.h[0]):'–',x.h?f(x.h[1]):'–',empl(x,i,'Emplazamiento','Influencia directa')]).concat([['Total',tot.toFixed(2).replace('.',','),f(sp),f(sh),f(sm),'']]),[2400,1200,1300,1200,1200,1538],{num:false}));
  out.push(CAP('Unidades vecinales y población del área de influencia',UVF+'; INE, Censo 2024 (base manzana-entidad)'));
  out.push(P_(`Según el Censo 2024, en el área de influencia directa viven ${f(sp)} personas, ${f(sh)} hombres y ${f(sm)} mujeres. La población se obtiene sumando las manzanas y entidades censales cuyo punto representativo cae dentro de cada unidad vecinal.`));
  const G=['0 a 5','6 a 13','14 a 17','18 a 24','25 a 44','45 a 59','60 y más'],ag=G.map((_,j)=>sel.reduce((a,x)=>a+(x.h?x.h[2+j]:0),0));
  if(ag.some(Boolean)){out.push(TB(['Tramo de edad (años)','Personas','%'],G.map((g,j)=>[g,f(ag[j]),sp?((ag[j]/sp)*100).toFixed(1).replace('.',',')+'%':'–']).concat([['Total',f(sp),'100%']]),[4000,2400,2438],{num:false}));out.push(CAP('Población del área de influencia por tramo de edad','INE, Censo 2024 (base manzana-entidad)'))}}
 if(sel.length){
  out.push(P_('La identificación por unidad vecinal permite contrastar la población objetivo con la registrada en el Registro Social de Hogares y coordinar la participación ciudadana con las juntas de vecinos respectivas.'))}
 else out.push(PEND('unidades vecinales del área de influencia (selecciónalas en el mapa del paso 1)'));
 out.push(...equipSeccion(E,S));
 return out}

/* Catastro automático de equipamiento por unidad vecinal (salud MINSAL-DEIS y educación MINEDUC, punto en polígono). */
const DEPE={M:'Municipal',PS:'Particular subvencionado',PP:'Particular pagado',SLEP:'Servicio Local de Educación',AD:'Administración delegada',S:'Servicio de Salud',P:'Privado'};
function pip(x,y,rings){let ins=false;for(const r of rings)for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))ins=!ins}return ins}
function km(a,b){const R=6371,r=Math.PI/180,dl=(b[1]-a[1])*r,dn=(b[0]-a[0])*r,h=Math.sin(dl/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function equipUV(c0,D,sel){if(!c0||!D||!D.u)return null;const S=new Set((sel||[]).map(String)),us=D.u.filter(u=>S.has(String(u.c)));if(!us.length)return null;
 const cen=[us.reduce((a,u)=>a+u.x[0],0)/us.length,us.reduce((a,u)=>a+u.x[1],0)/us.length];
 const loc=(lon,lat)=>{const u=us.find(u=>pip(lon,lat,u.p));return u?String(u.c):''};
 const sal=(c0.est||[]).filter(e=>e[5]!=null&&e[6]!=null).map(e=>({n:e[0],tipo:e[1],dep:DEPE[e[4]]||e[4]||'',uv:loc(e[6],e[5]),d:km(cen,[e[6],e[5]]),g:'Salud'}));
 const edu=(c0.edu||[]).filter(e=>e[2]!=null&&e[3]!=null).map(e=>({n:e[0],tipo:'Establecimiento educacional',dep:DEPE[e[1]]||e[1]||'',uv:loc(e[3],e[2]),d:km(cen,[e[3],e[2]]),g:'Educación'}));
 const by=a=>a.sort((x,y)=>x.d-y.d);by(sal);by(edu);
 return {uvs:us.map(u=>String(u.c)),cen,salud:sal,edu,dentro:{salud:sal.filter(x=>x.uv).length,edu:edu.filter(x=>x.uv).length},r2:{salud:sal.filter(x=>x.d<=2).length,edu:edu.filter(x=>x.d<=2).length},cerca:{salud:sal[0]||null,edu:edu[0]||null}}}
const kmf=d=>d.toFixed(1).replace('.',',');
// Distancias: una sola regla. Bajo 1 km en metros enteros; desde 1 km en km con un decimal.
const dist=d=>d<1?Math.round(d*1000)+' m':d.toFixed(1).replace('.',',')+' km';
function equipFicha(e){if(!e)return [];const r=[];const F1=FUE.salud,F2=FUE.edu;
 r.push({dato:'Establecimientos de salud dentro de las unidades vecinales del área de influencia',valor:String(e.dentro.salud),fuente:F1,anio:'2025'});
 r.push({dato:'Establecimientos de salud a menos de 2 km',valor:String(e.r2.salud),fuente:F1,anio:'2025'});
 if(e.cerca.salud)r.push({dato:'Establecimiento de salud más cercano',valor:`${e.cerca.salud.n} (${e.cerca.salud.tipo}, ${dist(e.cerca.salud.d)})`,fuente:F1,anio:'2025'});
 r.push({dato:'Establecimientos educacionales dentro de las unidades vecinales del área de influencia',valor:String(e.dentro.edu),fuente:F2,anio:'2025'});
 r.push({dato:'Establecimientos educacionales a menos de 2 km',valor:String(e.r2.edu),fuente:F2,anio:'2025'});
 if(e.cerca.edu)r.push({dato:'Establecimiento educacional más cercano',valor:`${e.cerca.edu.n} (${dist(e.cerca.edu.d)})`,fuente:F2,anio:'2025'});
 return r}
const FUE={salud:'MINSAL-DEIS, Listado de establecimientos de salud',edu:'MINEDUC, Directorio oficial de establecimientos educacionales'};
function equipSeccion(E,S){const {H2,P_,T:TB,CAP}=E,e=S.equip,out=[];if(!e)return out;
 out.push(H2('Equipamiento existente en el área de influencia'));
 const s=e.cerca.salud,d=e.cerca.edu;
 out.push(P_(`Para caracterizar la oferta de servicios del entorno se cruzó la ubicación georreferenciada de los establecimientos de salud (MINSAL-DEIS) y educacionales (MINEDUC) de ${S.com} con las unidades vecinales del área de influencia. Dentro de ${e.uvs.length===1?'la unidad vecinal '+e.uvs[0]:'las unidades vecinales '+e.uvs.join(', ')} se ubican ${e.dentro.salud===1?'un':e.dentro.salud} establecimiento${e.dentro.salud===1?'':'s'} de salud y ${e.dentro.edu===1?'un':e.dentro.edu} establecimiento${e.dentro.edu===1?'':'s'} educacional${e.dentro.edu===1?'':'es'}; en un radio de 2 km desde el centro del área se cuentan ${e.r2.salud} y ${e.r2.edu}, respectivamente.${s?` El establecimiento de salud más cercano es ${s.n} (${s.tipo}), a ${dist(s.d)}.`:''}${d?` El establecimiento educacional más cercano es ${d.n}, a ${dist(d.d)}.`:''}`));
 const rows=e.salud.filter(x=>x.uv||x.d<=2).slice(0,10).concat(e.edu.filter(x=>x.uv||x.d<=2).slice(0,10)).sort((a,b)=>a.d-b.d).slice(0,16);
 if(!rows.length&&s)rows.push(s);if(d&&!rows.includes(d)&&rows.length<16)rows.push(d);
 if(rows.length){out.push(TB(['Establecimiento','Área','Tipo / dependencia','Ubicación','Distancia'],rows.map(x=>[x.n,x.g,x.g==='Salud'?x.tipo+(x.dep?' · '+x.dep:''):x.dep,x.uv?'UV '+x.uv:'Fuera del área',dist(x.d)]),[3000,1100,2100,1400,1238],{num:false}));
  out.push(CAP('Equipamiento de salud y educación en el área de influencia',`${FUE.salud}; ${FUE.edu}. Distancia en línea recta desde el centro de las unidades vecinales seleccionadas`))}
 out.push(P_('Este catastro se basa en registros administrativos. Debe complementarse en terreno con el equipamiento comunitario, deportivo y de áreas verdes del sector, y con el estado de conservación de cada recinto.'));
 return out}

/* Evidencia de terreno ingresada por el formulador: catastro, encuesta y conteos. */
/* Catastro para el Word: quita duplicados (OpenStreetMap y Overture suelen traer el mismo recinto dos veces) y deja los 30 más cercanos. */
function catLimpio(cat){const L=(cat||[]).filter(r=>Array.isArray(r)&&r.some(x=>String(x||'').trim())),out=[];const d=r=>parseFloat(String(r[3]||'').replace(/\./g,'').replace(',','.'));
 const m=(a,b)=>{if(Array.isArray(a[5])&&Array.isArray(b[5])){const dx=(a[5][0]-b[5][0])*94000,dy=(a[5][1]-b[5][1])*111000;return Math.hypot(dx,dy)<35}return String(a[1]||'').toLowerCase()===String(b[1]||'').toLowerCase()&&isFinite(d(a))&&Math.abs(d(a)-d(b))<=3};
 L.forEach(r=>{if(!out.some(o=>String(o[1]||'').toLowerCase()===String(r[1]||'').toLowerCase()&&m(o,r)))out.push(r)});
 const tot=out.length;let res=out;if(out.length>30&&out.every(r=>isFinite(d(r)))){res=out.slice().sort((a,b)=>d(a)-d(b)).slice(0,30)}res.total=tot;res.todos=out;return res}
/* Lista única de recintos del catastro: la usan el texto de oferta, la tabla de evidencia del Word y los DATOS del auditor. */
function catOficial(cat,tema){const ok=r=>Array.isArray(r)&&r.some(x=>String(x||'').trim()),autoSal=r=>/Verificar estado en terreno|registro DEIS/.test(r[4]||'')&&!/educ/i.test(r[1]||'');
 return catLimpio((cat||[]).filter(ok).filter(r=>!(tema&&!/salud/.test(tema)&&autoSal(r))))}
/* Regla única del conteo de recintos (texto, tablas, prompts y auditor):
   - total: todos los recintos del catastro oficial en el entorno, sin excluir ninguno por distancia;
   - dentro: los que caen dentro de las unidades vecinales del área de influencia (la observación del catastro trae "UV <código>"), o null si el catastro no trae UV;
   - radio: distancia del recinto más lejano, redondeada hacia arriba (texto "hasta 1 km", "hasta 800 m"). */
function catConteo(rows,K){K=K||{};
 const it=(rows||[]).map(r=>Array.isArray(r)?{n:String(r[0]||'').trim(),d:r[3],uv:(String(r[4]||'').match(/\bUV\s+([\w-]+)/i)||[])[1]||''}:r&&typeof r==='object'?{n:String(r.nombre||'').trim(),d:r.distancia_m,uv:String(r.uv||'')}:null).filter(x=>x&&x.n);
 const set=new Set((K.uv||[]).map(String).concat((K.uvInfo||[]).map(u=>String((u&&u.c)||''))).filter(Boolean)),conUV=it.some(x=>x.uv);
 const dentro=set.size&&conUV?it.filter(x=>set.has(x.uv)).length:null;
 const ds=it.map(x=>parseFloat(String(x.d==null?'':x.d).replace(/\./g,'').replace(',','.'))).filter(x=>isFinite(x)&&x>0),mx=ds.length?Math.max(...ds):0;
 const radio=!mx?'':mx<=1000?(mx>900?'1 km':Math.ceil(mx/100)*100+' m'):(Math.ceil(mx/100)/10).toFixed(1).replace('.',',').replace(/,0$/,'')+' km';
 const uvs=Array.from(set),uvTxt=uvs.length?(uvs.length===1?'la unidad vecinal '+uvs[0]:'las unidades vecinales '+uvs.slice(0,-1).join(', ')+' y '+uvs[uvs.length-1]):'';
 return {total:it.length,dentro,fuera:dentro!=null?it.length-dentro:null,radio,uvTxt,uvs}}
/* Frase oficial del conteo: la misma en todas las secciones del Word y en los prompts. */
function catFrase(c){if(!c||!c.total)return '';const n=(k,s,p)=>k===1?'1 '+s:k+' '+p;
 let t=`el catastro registra ${n(c.total,'recinto','recintos')} en el entorno${c.radio?' de hasta '+c.radio:''} del emplazamiento`;
 if(c.dentro!=null&&c.uvTxt)t+=c.dentro&&!c.fuera?`, ${c.total===1?'ubicado':'todos'} dentro de ${c.uvTxt} (área de influencia directa)`:c.dentro?`, de los cuales ${c.dentro===1?'1 se ubica':c.dentro+' se ubican'} dentro de ${c.uvTxt} (área de influencia directa)${c.total-c.dentro>0?` y ${c.total-c.dentro===1?'1 fuera de ella':(c.total-c.dentro)+' fuera de ella'}`:''}`:`, ninguno dentro de ${c.uvTxt} (área de influencia directa)`;
 return t}
function evSeccion(E,S){const {H2,P_,T:TB,CAP,PEND,FIG}=E,ev=S.ev||{},out=[];const ok=r=>Array.isArray(r)&&r.some(x=>String(x||'').trim());
 const autoSal=r=>/Verificar estado en terreno|registro DEIS/.test(r[4]||'')&&!/educ/i.test(r[1]||'');
 const cat=catOficial(ev.cat,S.tema),tot=cat.total||cat.length,enc=(ev.enc||[]).filter(ok),con=(ev.conteo||[]).filter(ok);
 // Origen del estado: con ficha verificada es levantamiento en terreno; sin fichas es un catastro de escritorio y así se escribe.
 const O=S.ofe&&S.ofe.aplica?S.ofe:null,OFR=typeof PerfilaOferta!=='undefined'?PerfilaOferta:null,nFicha=cat.filter(r=>r[6]&&r[6].o==='ver').length,escr=!!(O&&OFR&&cat.length&&!nFicha),mixto=!!(O&&OFR&&nFicha&&nFicha<cat.length);
 out.push(H2(escr&&!enc.length&&!con.length?'Catastro del entorno del proyecto':'Evidencia levantada en terreno'));
 if(!cat.length&&!enc.length&&!con.length){out.push(PEND('evidencia de terreno: catastro del equipamiento del sector con su estado, resultados de una encuesta o consulta vecinal y conteos de uso o flujo (personas, vehículos), con fecha de levantamiento'));return out}
 const nf=x=>{const n=parseFloat(String(x).replace(/\./g,'').replace(',','.'));return isNaN(n)?String(x||''):n.toLocaleString('es-CL')};
 if(cat.length){const malo=cat.filter(r=>/malo/i.test(r[2]||'')).length,reg=cat.filter(r=>/regular/i.test(r[2]||'')).length;
  const sinVer=cat.every(r=>!String(r[2]||'').trim()||/verificar/i.test(r[2]));
  const fu=[cat.some(r=>/DEIS/.test(r[4]||''))?'el Ministerio de Salud (DEIS)':'',cat.some(r=>/MINEDUC/.test(r[4]||''))?'el Ministerio de Educación':'',cat.some(r=>/OpenStreetMap/.test(r[4]||''))?'OpenStreetMap':'',cat.some(r=>/Overture Maps/.test(r[4]||''))?'Overture Maps':''].filter(Boolean),fuT=fu.length>1?fu.slice(0,-1).join(', ')+' y '+fu[fu.length-1]:fu[0]||'';
  const cc=catConteo(cat.todos||cat,{uvInfo:S.uvInfo}),ccD=cc.dentro!=null&&cc.uvTxt?(cc.dentro&&!cc.fuera?`, ${cc.total===1?'ubicado':'todos'} dentro de ${cc.uvTxt} (área de influencia directa)`:cc.dentro?`, de los cuales ${cc.dentro===1?'1 se ubica':cc.dentro+' se ubican'} dentro de ${cc.uvTxt} (área de influencia directa)${cc.fuera>0?` y ${cc.fuera} fuera de ella`:''}`:`, ninguno dentro de ${cc.uvTxt} (área de influencia directa)`):'';
  if(sinVer)out.push(P_(`A partir de ${fuT?'los registros de '+fuT:'los registros disponibles'} se ${tot===1?'identificó 1 recinto':'identificaron '+tot+' recintos'} en el entorno${cc.radio?' de hasta '+cc.radio:''} del proyecto${ccD}${tot>cat.length?`; la tabla siguiente detalla los ${cat.length} más cercanos`:`, que se ${tot===1?'detalla':'detallan'} en la tabla siguiente`} con su distancia al emplazamiento. Su estado y su uso efectivo se registrarán en la visita a terreno.${escr&&OFR.fraseCero(O)?' '+OFR.fraseCero(O):''}`));else if(escr||mixto){
   const de=[malo?`${malo} figura${malo===1?'':'n'} en estado malo o muy malo`:'',reg?`${reg} ${malo?'':'figura'+(reg===1?'':'n')+' '}en estado regular`:''].filter(Boolean).join(' y ');
   out.push(P_(`El catastro ${escr?'de escritorio':'del entorno'}${ev.catFecha?' ('+ev.catFecha+')':''}${fuT?', elaborado con registros de '+fuT+',':''} identificó ${tot} recinto${tot===1?'':'s'} o elemento${tot===1?'':'s'} de equipamiento en el entorno${cc.radio?' de hasta '+cc.radio:''} del proyecto${ccD}.${mixto?` ${nFicha===1?'1 recinto cuenta':nFicha+' recintos cuentan'} con ficha verificada en terreno.`:''}${de?` Del total, ${de}.`:''} ${OFR.fraseCero(O)||(O.modo==='ref'&&O.estimada?`El estado de los recintos sin ficha es preliminar de escritorio y se usa para estimar en forma referencial su capacidad. ${OFR.frase(O)}`:O.modo==='man'?'':OFR.frase(O))}`.trim()))}else
  out.push(P_(`El catastro realizado en terreno${ev.catFecha?' ('+ev.catFecha+')':''} identificó ${tot} recinto${tot===1?'':'s'} o elemento${tot===1?'':'s'} de equipamiento en el entorno${cc.radio?' de hasta '+cc.radio:''} del proyecto${ccD}${malo||reg?`, de los cuales `+[malo?`${malo} se encuentra${malo===1?'':'n'} en mal estado`:'',reg?`${reg} ${malo?'':'se encuentra'+(reg===1?'':'n')+' '}en estado regular`:''].filter(Boolean).join(' y '):''}. Este levantamiento permite dimensionar la oferta existente y su condición, que limita el uso por parte de la población.`));
  // Recintos con coordenadas: van al mapa del catastro con el mismo número que en la tabla.
  let nG=0;const conG=cat.some(r=>Array.isArray(r[5]));const fg=conG&&FIG?FIG('catastro'):[];if(fg&&fg.length){out.push(P_('La figura siguiente ubica los recintos catastrados respecto del emplazamiento del proyecto; la numeración coincide con la tabla.'));out.push(...fg)}
  out.push(TB(['Equipamiento o recinto','Tipo','Estado','Distancia (m)','Observación'],cat.map(r=>[(fg&&fg.length&&Array.isArray(r[5])?(++nG)+'. ':'')+(r[0]||''),r[1]||'',r[2]||'Sin visita',r[3]!==''&&r[3]!=null?nf(r[3]):'',r[4]||'']),[2600,1500,1100,1300,2338],{num:false}));
  out.push(CAP('Catastro de equipamiento del sector',sinVer?[cat.some(r=>/MINEDUC/.test(r[4]||''))?'MINEDUC':'',cat.some(r=>/DEIS/.test(r[4]||''))?'DEIS':'',cat.some(r=>/OpenStreetMap/.test(r[4]||''))?'OpenStreetMap (colaboradores de OSM)':'',cat.some(r=>/Overture Maps/.test(r[4]||''))?'Overture Maps Foundation':''].filter(Boolean).join(', ')+(cat.some(r=>/MINEDUC|DEIS/.test(r[4]||''))?', registros oficiales (2026)':'')+', y elaboración propia':(escr||mixto?(mixto?'Fichas de terreno, ':'')+(fuT?'registros de '+fuT+' y ':'')+'elaboración propia; estado preliminar'+(mixto?' en los recintos sin ficha':', sin verificación en terreno'):'Levantamiento en terreno')+(ev.catFecha?', '+ev.catFecha:'')))}
 if(enc.length){out.push(P_(`Para conocer la percepción de la comunidad se aplicó una encuesta${ev.encN?' a '+nf(ev.encN)+' '+(ev.encU||'personas'):''} del área de influencia${ev.encFecha?' ('+ev.encFecha+')':''}. Los principales resultados se resumen en la tabla siguiente y respaldan la existencia del problema desde la experiencia de quienes lo viven.`));
  out.push(TB(['Pregunta o afirmación','Resultado'],enc.map(r=>[r[0]||'',(r[1]!==''&&r[1]!=null?nf(r[1])+(String(r[1]).includes('%')?'':'%'):'')]),[6838,2000],{num:false}));
  out.push(CAP('Resultados de la encuesta vecinal','Encuesta aplicada por la unidad formuladora'+(ev.encFecha?', '+ev.encFecha:'')))}
 if(con.length){out.push(P_(`${con.length===1?'Se realizó un conteo':'Se realizaron '+con.length+' conteos'} en terreno para medir el uso actual y la demanda del sector, cuyos resultados se presentan a continuación.`));
  out.push(TB(['Punto de conteo','Fecha y horario','Valor','Unidad'],con.map(r=>[r[0]||'',r[1]||'',r[2]!==''&&r[2]!=null?nf(r[2]):'',r[3]||'']),[3200,2600,1400,1638],{num:false}));
  out.push(CAP('Conteos en terreno','Levantamiento de la unidad formuladora'))}
 return out}

/* Pobreza Casen 2024 por grupo y vulnerabilidad socioterritorial (Informe de Desarrollo Social 2026, MDSF). */
function keyDe(obj,name){if(!obj||!name)return null;const n=norm(String(name).replace('’',"'"));const ks=Object.keys(obj);return ks.find(x=>norm(String(x).replace('’',"'"))===n)||ks.find(x=>{const a=norm(x);return a&&(a.includes(n)||n.includes(a))})||(/metropolitana|santiago/.test(n)?ks.find(x=>/Metropolitana/.test(x)):null)||(/higgins/.test(n)?ks.find(x=>/Higgins/.test(x)):null)||(/aysen/.test(n)?ks.find(x=>/Ays/.test(x)):null)||(/magallanes/.test(n)?ks.find(x=>/Magallanes/.test(x)):null)}
const IDSF='MDSF, Informe de Desarrollo Social 2026, con base en la Encuesta Casen 2024';
const SIVF='MDSF, Sistema de Indicadores de Vulnerabilidad Socioterritorial, SIVUST, mayo 2026';
const DIMS=['Ingresos','Trabajo','Salud','Educación','Vivienda','Accesibilidad','Seguridad'];
const GRUPOS=[['total','Población total'],['nna','Niños, niñas y adolescentes'],['jovenes','Jóvenes'],['mayores','Personas mayores'],['indigenas','Pueblos indígenas'],['cuidados','Personas con necesidades de cuidados']];
const pc=v=>v==null?'–':String((+v).toFixed(1)).replace('.',',')+'%';
function ids(reg,com){if(!IDS)return null;const kr=keyDe(IDS.reg,reg),kc=keyDe(IDS.com,com),ki=keyDe(IDS.igvs,reg),kg=keyDe(IDS.igvsCom,com);
 return {region:kr,R:kr?IDS.reg[kr]:null,P:IDS.reg['Total país']||null,C:kc?IDS.com[kc][1]:null,W:ki?IDS.igvs[ki]:null,G:kg&&(!kr||IDS.igvsCom[kg].reg===kr)?IDS.igvsCom[kg]:null}}
function idsFicha(reg,com){const d=ids(reg,com),L=[];if(!d)return L;
 if(d.R&&d.R.total){L.push({dato:'Pobreza por ingresos regional (Encuesta Casen, no comparable con la estimación comunal SAE)',valor:pc(d.R.total[1]),fuente:IDSF,anio:'2024'});L.push({dato:'Pobreza extrema regional',valor:pc(d.R.total[0]),fuente:IDSF,anio:'2024'});
  if(d.R.nna)L.push({dato:'Pobreza regional en niños, niñas y adolescentes',valor:pc(d.R.nna[1]),fuente:IDSF,anio:'2024'});if(d.R.mayores)L.push({dato:'Pobreza regional en personas mayores',valor:pc(d.R.mayores[1]),fuente:IDSF,anio:'2024'})}
 if(d.G)L.push({dato:'Población comunal en unidades vecinales de alta vulnerabilidad socioterritorial',valor:pc(d.G.d[0]+d.G.d[1]),fuente:SIVF,anio:'2026'});
 return L}
function vulnSeccion(E,S){const {H2,P_,T:TB,CAP}=E,out=[];const d=ids(S.reg,S.com);if(!d||!d.R||!d.R.total)return out;const R=d.R,P=d.P||{},rn=(d.region||'').replace(/^Región (de |del )?/,'');
 out.push(H2('Pobreza por ingresos y vulnerabilidad socioterritorial'));
 out.push(P_(`Según la Encuesta Casen 2024, ${pc(R.total[1])} de la población de la ${d.region} se encuentra en situación de pobreza por ingresos y ${pc(R.total[0])} en pobreza extrema${P.total?`, frente a ${pc(P.total[1])} y ${pc(P.total[0])} en el total del país`:''}.${d.C!=null?` Estas cifras usan la línea de pobreza actualizada de la Casen 2024, por lo que no se comparan directamente con la estimación comunal para áreas pequeñas (SAE) de ${S.com}, que se presenta junto a su referente regional en la sección de índice de pobreza comunal.`:''}${(()=>{const L=GRUPOS.filter(([k])=>k!=='total'&&R[k]&&R[k][1]>R.total[1]+0.05).map(([,n])=>n.charAt(0).toLowerCase()+n.slice(1));return L.length?` En la región, la pobreza por ingresos supera el promedio en ${L.length>1?L.slice(0,-1).join(', ')+' y '+L[L.length-1]:L[0]}, como muestra la tabla siguiente.`:' La tabla siguiente muestra el detalle por grupo.'})()}`));
 const rows=GRUPOS.filter(([k])=>R[k]).map(([k,t])=>[t,pc(R[k][1]),pc(R[k][0]),P[k]?pc(P[k][1]):'–']);
 out.push(TB(['Grupo','Pobreza por ingresos (región)','Pobreza extrema (región)','Pobreza por ingresos (país)'],rows,[3300,1900,1900,1738],{num:false}));
 out.push(CAP('Pobreza por ingresos por grupo de población, 2024',IDSF));
 if(d.W){const ord=d.W.map((v,i)=>[DIMS[i],v]).sort((a,b)=>b[1]-a[1]);out.push(P_(`El Índice Global de Vulnerabilidad Socioterritorial del Ministerio de Desarrollo Social y Familia mide siete dimensiones en cada unidad vecinal. En la región, las dimensiones que más explican la vulnerabilidad son ${ord[0][0].toLowerCase()} (${pc(ord[0][1])}), ${ord[1][0].toLowerCase()} (${pc(ord[1][1])}) y ${ord[2][0].toLowerCase()} (${pc(ord[2][1])}) (${SIVF}).`))}
 if(d.G){const g=d.G;out.push(P_(!(g.d[0]+g.d[1])?`En ${S.com} ninguna unidad vecinal está en las categorías de alta vulnerabilidad del índice: ${pc(g.d[2])} de la población reside en unidades de baja vulnerabilidad y alta población, y ${pc(g.d[3])} en unidades de baja vulnerabilidad y baja población. La necesidad del proyecto se funda en la brecha del servicio que describe el diagnóstico.`:`En ${S.com}, ${pc(g.d[0])} de la población reside en unidades vecinales de alta vulnerabilidad y alta población, y ${pc(g.d[1])} en unidades de alta vulnerabilidad y baja población. Entre los grupos prioritarios, residen en unidades vecinales de alta vulnerabilidad y alta población ${pc(g.g[3])} de los niños, niñas y adolescentes, ${pc(g.g[5])} de las personas mayores, ${pc(g.g[6])} de las mujeres y ${pc(g.g[2])} de la población perteneciente a pueblos indígenas de la comuna.`));
  out.push(TB(['Categoría de unidad vecinal','% población comunal'],[['Alta vulnerabilidad, alta población',pc(g.d[0])],['Alta vulnerabilidad, baja población',pc(g.d[1])],['Baja vulnerabilidad, alta población',pc(g.d[2])],['Baja vulnerabilidad, baja población',pc(g.d[3])]],[6000,2838],{num:false}));
  out.push(CAP('Población comunal según vulnerabilidad socioterritorial de su unidad vecinal',SIVF))}
 return out}

const PLA_OK=['vigente','vigente_segun_documento','probablemente_vigente'],PLA_MAL=['probablemente_vencido','vencido_segun_documento','en_actualizacion','vigente_segun_gore_fin_2025','sin_pladeco_declarado'];
function pladecoDe(cut){if(!PLA||!cut)return null;const c=PLA.c[String(+cut)];if(!c)return null;return Object.assign({cut:String(+cut),estadoTxt:(PLA.estados||{})[c.e]||'',ok:PLA_OK.includes(c.e),mal:PLA_MAL.includes(c.e),periodo:c.i?(c.i+(c.f?'-'+c.f:'')):'',fuente:PLA.fuente},c)}
function pladecoSug(lin,tema){const re=KW[tema]||KW.general;return (lin||[]).map((l,i)=>{const m=norm(l[1]+' '+(l[0]||'')).match(new RegExp(re.source,'g'));return {l,i,s:m?m.length:0}}).filter(x=>x.s>0).sort((a,b)=>b.s-a.s||a.i-b.i).slice(0,4).map(x=>x.l[1])}
const API={catLimpio,catOficial,catConteo,catFrase,pladecoSug,pladecoDe,ids,idsFicha,vulnSeccion,evSeccion,equipUV,equipFicha,equipSeccion,uv,uvIdx,uvSeccion,UVF,setERD,load,erdDe,sugerirEje,ficha,erdSeccion,fuentesSeccion,norm};
if(isNode)module.exports=API;else root.PerfilaTerr=API;
})(typeof window!=='undefined'?window:globalThis);
