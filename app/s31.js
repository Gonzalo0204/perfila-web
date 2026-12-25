/* Perfila · Vía "Proyecto menor a 5.000 UTM" (FNDR, Subtítulo 31, exento del informe del MDSF).
   Base nacional: art. 19 bis D.L. 1.263, Ord. N° 2 (26-01-2024) y N° 40 (18-12-2024) de Hacienda y MDSF: proyectos en etapa de
   ejecución bajo 5.000 UTM (y diseños con preinversión aprobada) quedan exentos del RATE; los revisa el Gobierno Regional (FI, OT, RTF)
   y se registran en el BIP con el descriptor "Proyecto menor a 5.000 UTM".
   Reglas regionales (tipologías habilitadas, UTM de referencia, si financia diseño, horizonte, SbN, plazos): cambian por región y año,
   por eso se guardan en P.s31.reg y son editables. Preset RM: Res. Ex. N° 453 de 31-03-2026, Gobierno de Santiago.
   Se formula con el motor del SNI genérico (gen2.js): el proyecto es P.g + P.s31. */
(function(root){
const FONDO='FNDR, Subtítulo 31.02 menor a 5.000 UTM';
const es=P=>!!P&&/menor a 5\.000 UTM/i.test((P.claves&&P.claves.fondo)||(P.meta&&P.meta.fuente)||'');
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;const s=String(v==null?'':v).replace(/\$|\s/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.');const n=parseFloat(s);return isFinite(n)?n:0};
const fmt=n=>Math.round(num(n)).toLocaleString('es-CL');
const fmt1=n=>(Math.round(num(n)*10)/10).toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1});
const TOPE=5000;

// Categorías del instructivo regional (RM, punto 5.2.1) y la tipología SNI con que se formula cada una.
const V='vial-local',A='rutas-peatonales',D='deporte',E='espacio-publico';
const CATS_RM=[
 {t:'Calzadas',d:'Movilidad vehicular y seguridad vial',items:[['Ciclovías','ciclovias'],['Demarcación vial',V],['Luminarias viales',V],['Señalética',V],['Calzadas',V],['Elementos de seguridad vial',V],['Semaforización',V],['Bandejones',V],['Otros',V]]},
 {t:'Aceras',d:'Movilidad peatonal',items:[['Platabanda',A],['Veredas',A],['Luminarias peatonales',A],['Paraderos',A],['Otros',A]]},
 {t:'Deporte',d:'Recintos y espacios deportivos',items:[['Canchas',D],['Multicanchas',D],['Luminarias',D],['Polideportivos',D],['Espacios deportivos en plazas',D],['Otros',D]]},
 {t:'Áreas verdes',d:'Plazas y espacios públicos',items:[['Plazas',E],['Platabanda',E],['Bandejones',E],['Espacios públicos',E],['Otros',E]]}];

// Reglas por región. 'def' es lo nacional; un preset regional reemplaza lo que su instructivo fija.
const PRESETS={
 def:{nombre:'Regla nacional (Ord. N° 40/2024 de Hacienda y MDSF)',utm:69542,utmRef:'UTM de diciembre de 2025',diseno:true,horizonte:0,tipos:'',plazoObs:0,sbn:false,depPlaza:false,
  instructivo:'Revisa el instructivo de proyectos menores a 5.000 UTM de tu Gobierno Regional: fija las tipologías que financia, la UTM de referencia y los plazos.'},
 rm:{nombre:'Gobierno de Santiago, Res. Ex. N° 453 de 31-03-2026',utm:69751,utmRef:'UTM de enero de 2026',diseno:false,horizonte:10,plazoObs:120,sbn:true,depPlaza:true,
  tipos:'Calzadas (ciclovías, demarcación, luminarias viales, señalética, seguridad vial, semaforización, bandejones); Aceras (platabandas, veredas, luminarias peatonales, paraderos); Deporte (canchas, multicanchas, luminarias, polideportivos, espacios deportivos en plazas); Áreas verdes (plazas, espacios públicos)',
  cats:CATS_RM,
  instructivo:'Manual de iniciativas de inversión Subtítulo 31 menor a 5.000 UTM, Gobierno de Santiago 2026. Otras tipologías solo como iniciativa de interés regional validada por la Administración Regional y el Gobernador.'}};
const presetDe=reg=>/metropolitana|santiago/i.test(reg||'')?'rm':'def';
// Lo que el usuario edita en P.s31.reg reemplaza al preset; los campos vacíos no cuentan. 'si'/'no' de los selectores pasan a booleano.
function reglas(P){const s=P.s31||{},reg=(P.claves&&P.claves.region)||(P.meta&&P.meta.region)||'',k=s.preset||presetDe(reg),R=Object.assign({},PRESETS[k]||PRESETS.def,{preset:k});
 Object.entries(s.reg||{}).forEach(([a,v])=>{if(v===''||v==null)return;if(v==='si'||v==='no'){R[a]=v==='si';return}R[a]=['utm','horizonte','plazoObs'].includes(a)?num(v):v});return R}
function asegurar(P){P.s31=P.s31||{excl:{},docs:{},reg:{}};P.s31.excl=P.s31.excl||{};P.s31.docs=P.s31.docs||{};P.s31.reg=P.s31.reg||{};return P.s31}

// Exclusiones del Ord. N° 40 (Anexo) que obligan a pasar por el MDSF.
const EXCL=[
 ['tramos','¿Es un tramo o etapa de una obra mayor que en total supera las 5.000 UTM?','No se permite fraccionar: los proyectos de la misma naturaleza ejecutados por tramos o etapas van al MDSF aunque cada etapa sea menor a 5.000 UTM.'],
 ['seia','¿Requiere Estudio o Declaración de Impacto Ambiental (SEIA)?',''],
 ['cmn','¿Requiere aprobación del Consejo de Monumentos Nacionales (arqueología o patrimonio)?',''],
 ['seim','¿Requiere aprobación del Sistema de Evaluación de Impacto en la Movilidad (SEIM, Ley N° 20.958)?',''],
 ['terreno','¿El terreno requiere gestiones previas (fusión, alzamiento de gravámenes o prohibiciones, cambio de uso de suelo del art. 55 de la LGUC)?',''],
 ['empresa','¿Lo postula una empresa pública o sociedad del Estado?',''],
 ['subsidio','¿Es un subsidio a la inversión privada en extensión de redes eléctricas o de gas natural?','']];

function monto(P){try{const G2=root.PerfilaG2;if(G2&&P.g){const C=G2.calc(P),A=C.alts[C.best];if(A&&A.invM)return A.invM}}catch(e){}return num(P.g&&P.g.invEstimada)}
function calc(P){const R=reglas(P),utm=num(R.utm)||PRESETS.def.utm,m=monto(P),u=m/utm,s=P.s31||{},ex=s.excl||{};
 const si=EXCL.filter(([k])=>ex[k]==='si'),sinResp=EXCL.filter(([k])=>!ex[k]);const etapa=(P.g&&P.g.etapa)||'ejecucion';
 return {R,utm,tope:TOPE*utm,monto:m,utmMonto:u,supera:m>0&&u>=TOPE,si,sinResp,etapa,
  disenoMal:etapa==='diseno'&&(!R.diseno||s.preinv!=='si'),etapaMal:!['ejecucion','diseno'].includes(etapa),admisible:!(m>0&&u>=TOPE)&&!si.length&&!(etapa==='diseno'&&(!R.diseno||s.preinv!=='si'))&&['ejecucion','diseno'].includes(etapa)}}

// Observaciones para el motor genérico (cap = capítulo del Word; se muestran con "Ir").
function observaciones(P){if(!es(P))return [];const C=calc(P),O=[],add=(cap,nivel,t)=>O.push({cap,nivel,t,s31:1});
 if(C.supera)add(0,'error',`El costo (${fmt1(C.utmMonto)} UTM) llega o supera las 5.000 UTM: no puede ir como proyecto menor; requiere RATE RS del MDSF. Cambia el fondo a FNDR · SNI.`);
 C.si.forEach(([k,q])=>add(0,'error','Exclusión: '+q.replace(/^¿|\?$/g,'')+'. Con esto el proyecto debe pasar por el MDSF (FNDR · SNI).'));
 if(C.sinResp.length)add(0,'aviso',`Faltan ${C.sinResp.length} preguntas de exclusión por responder en el paso 1 (fraccionamiento, SEIA, CMN, SEIM, terreno…).`);
 if(C.etapaMal)add(0,'error','Esta modalidad solo financia las etapas de ejecución o diseño.');
 if(C.etapa==='diseno'&&!C.R.diseno)add(0,'error','Tu Gobierno Regional no financia la etapa de diseño en esta modalidad (regla regional). Postula la ejecución con diseño terminado.');
 else if(C.etapa==='diseno'&&(P.s31||{}).preinv!=='si')add(0,'error','Un diseño menor a 5.000 UTM solo es exento si tiene preinversión aprobada en el SNI (prefactibilidad o factibilidad) o un estudio básico de los últimos 5 años.');
 // Espacios deportivos en plazas: al menos la mitad del presupuesto con enfoque deportivo (regla regional, R.depPlaza).
 if(C.R.depPlaza&&(P.s31||{}).sub==='Espacios deportivos en plazas'){const D=((P.g||{}).partidas||[]).filter(r=>r&&num(r[2])>0),T=D.reduce((a,r)=>a+num(r[2]),0),dp=D.filter(r=>r[3]==='si'||r[3]===true).reduce((a,r)=>a+num(r[2]),0),F=`según ${C.R.nombre}`;
  if(!T)add(7,'aviso',`En un espacio deportivo en plaza, al menos el 50% del presupuesto debe tener enfoque deportivo, ${F}. Escribe el presupuesto por partida y marca cuáles son deportivas.`);
  else if(dp/T<.5)add(7,'error',`Las partidas con enfoque deportivo suman ${fmt1(dp/T*100)}% del presupuesto y deben llegar al menos a 50%, ${F}. Revisa cuáles marcaste como deportivas.`)}
 // Procesos que admite el instructivo de la Región Metropolitana (el proceso es la primera palabra del nombre).
 {const a=String((P.g||{}).accion||'').trim()||String((P.meta||{}).nombre||'').trim().split(/\s/)[0];
  if(C.R.preset==='rm'&&a&&!/^(ampliaci|construcci|mejoramiento|normalizaci|reposici)/i.test(a))add(0,'aviso',`El proceso "${a}" no está entre los que admite el Gobierno de Santiago en esta modalidad: Ampliación, Construcción, Mejoramiento, Normalización o Reposición (Res. Ex. N° 453/2026).`)}
 if(C.R.tipos&&!(P.s31||{}).cat&&!(P.s31||{}).interes&&(P.s31||{}).tipoOK==='no')add(0,'error','La tipología no está entre las que financia tu Gobierno Regional en esta modalidad. Solo puede postular si es de interés regional validada por el Gobernador.');
 return O}

// Antecedentes mínimos para la carpeta digital del BIP (Ord. N° 40 y requisitos de admisibilidad del GORE).
const PTM=P=>typeof PerfilaPuntos!=='undefined'&&PerfilaPuntos.multi(P)?PerfilaPuntos:null;
function docs(P){const R=reglas(P),ej=((P.g&&P.g.etapa)||'ejecucion')==='ejecucion',L=[
 ['idi','Ficha IDI con el descriptor "Proyecto menor a 5.000 UTM" y el lineamiento de la ERD al que se vincula'],
 ['oficio','Oficio de postulación firmado por la máxima autoridad de la institución, dirigido al Gobernador Regional'],
 ['concejo','Acuerdo del Concejo Municipal que compromete la operación y mantención'],
 ['estudio','Estudio preinversional con la metodología general (este documento)'],
 ['eval','Planilla de evaluación económica (CAE, tasa social 5,5%)'],
 ['presup','Presupuesto detallado'],
 ['eett','Especificaciones técnicas'],
 ['diseno',ej?'Diseño terminado y firmado (arquitectura, ingeniería y especialidades)':'Términos de referencia del diseño y certificado de la preinversión aprobada (prefactibilidad o factibilidad) o del estudio básico'],
 ['aprob','Aprobaciones técnicas que correspondan (SERVIU, MOP, DOM, UOCT o revisor independiente)'],
 ['crono','Cronograma de obras'],
 ['terreno','Certificados que acreditan la situación legal del terreno (dominio vigente, comodato o concesión)'],
 ['bnup','Certificado de bien nacional de uso público, si aplica'],
 ['secpla','Certificado de SECPLA de que la iniciativa no se presentó a otros fondos'],
 ['ito','Términos de referencia de la ITO con la remuneración profesional, si aplica'],
 ['cotiz','Dos cotizaciones para equipos y equipamiento, si aplica'],
 ['kmz','Archivo KMZ con la ubicación de los tramos o del recinto a intervenir'],
 ['factib','Factibilidades técnicas de servicios, según corresponda'],
 ['accesib','Planos de accesibilidad universal, si aplica'],
 ['vialidad','Ingreso a Vialidad (MOP) con compromiso del alcalde de no ejecutar hasta su aprobación, y certificado de vía no concesionada, si aplica']];
 // Con varios predios, los antecedentes de propiedad se piden por separado y por cada uno (la nota la pone PerfilaPuntos.notaDoc).
 if(PTM(P)){const i=L.findIndex(x=>x[0]==='bnup');L.splice(i,0,['hipotecas','Certificado de hipotecas, gravámenes y prohibiciones'],['cip','Certificado de Informaciones Previas (CIP)'])}
 if(R.sbn)L.push(['sbn','Certificado de aprobación de la Guía de Diseño con Soluciones basadas en la Naturaleza (SbN), si hay áreas verdes o paisajismo']);
 return L}

// Antecedentes condicionales ("si aplica"): ¿corresponden a este proyecto? Devuelve el motivo si no corresponden, '' si corresponden o no se sabe.
const VIAL=/^(vial-local|ciclovias|rutas-peatonales)$/,RX_VIAL=/calzada|vialidad|v[ií]a p[uú]blica|rotura de pavimento|ciclov[ií]a|sem[aá]foro|bandej[oó]n/i,RX_VERDE=/[aá]reas? verdes?|paisajis|arboriza|c[eé]sped|jard[ií]n|vegetaci|especies? (arb[oó]re|vegetal)|plantaci[oó]n|riego|alco[rq]+[a-z]*que|[aá]rboles/i;
function noAplica(P,k){const K=P.claves||{},g=P.g||{},cat=(P.s31||{}).cat||'',det=P.pptoDet||{};
 const obra=[(P.meta||{}).nombre].concat((g.partidas||[]).map(r=>r&&r[0]),(g.alts||[]).map(a=>a&&a.desc),(det.items||[]).flatMap(x=>x?[x[1],x[6]]:[])).filter(Boolean).join(' · ');
 if(k==='bnup'&&PTM(P)){const t=PTM(P).lista(P).map(p=>p.ten);return t.includes('bnup')||!t.every(x=>/^(municipal|fiscal)$/.test(x))?'':'todos los recintos están informados como propiedad municipal o fiscal'}
 if((k==='terreno'||k==='hipotecas')&&PTM(P)&&PTM(P).lista(P).every(p=>p.ten==='bnup'))return 'todos los recintos son bienes nacionales de uso público';
 if(k==='bnup')return /^(propio|fiscal|municipal)$/.test(K.terreno||'')&&!/bien(es)? nacional(es)? de uso p[uú]blico|\bBNUP\b/i.test(g.terreno||'')?'el terreno está informado como propiedad municipal o fiscal':'';
 if(k==='vialidad')return VIAL.test(g.tip||'')||/^(Calzadas|Aceras)$/.test(cat)||K.catVial||num(K.calzada)||RX_VIAL.test(obra)?'':'no hay obras en la vía pública indicadas en el proyecto';
 if(k==='sbn')return g.tip==='espacio-publico'||cat==='Áreas verdes'||RX_VERDE.test(obra)?'':'la tipología y las partidas no incluyen áreas verdes ni paisajismo';
 if(k==='cotiz'){const con=(g.alts||[]).some(a=>a&&(num(a.eqm)||num(a.eq)))||(g.partidas||[]).some(r=>r&&/^equip/.test(r[1]||'')&&num(r[2]));return con||!(g.alts||[]).some(a=>a&&num(a.obra))?'':'el presupuesto no incluye equipos ni equipamiento'}
 return ''}
// Estado vigente de un antecedente. Manda lo que el usuario marcó fila por fila (docsM); si no, un condicional que no corresponde queda "No aplica"
// aunque se haya usado "Marcar todos como adjuntos".
function estadoDoc(P,k){const s=P.s31||{},st=(s.docs||{})[k]||'pend';if((s.docsM||{})[k]||st==='na')return {st,motivo:''};const m=noAplica(P,k);return m?{st:'na',motivo:m}:{st,motivo:''}}
function marcarDoc(P,k,a,masivo){const s=asegurar(P);s.docsM=s.docsM||{};s.docs[k]=a;if(masivo)delete s.docsM[k];else s.docsM[k]=1}

// Ruta de tramitación (genérica; los nombres de las unidades cambian por región).
const RUTA=['Ficha IDI en el BIP con el descriptor y los antecedentes en la carpeta digital','Oficio de postulación por Oficina de Partes del Gobierno Regional','Revisión de pertinencia de la División de Planificación y Desarrollo Regional','Revisión técnica de la unidad de evaluación de inversiones: admisible, o con observaciones (FI, OT)','Respuesta a observaciones mediante nuevo oficio','Admisible (RTF) y priorización','Resolución del Gobernador que aprueba el financiamiento y convenio con la División de Presupuesto e Inversión Regional'];

// Sección del Word: admisibilidad y tramitación.
function word(E,P){const {H2,P_,T:TB,CAP}=E,out=[],C=calc(P),R=C.R,s=P.s31||{};
 out.push(H2('Admisibilidad como proyecto menor a 5.000 UTM'));
 out.push(P_(`La iniciativa postula al Subtítulo 31 del Fondo Nacional de Desarrollo Regional como proyecto menor a 5.000 UTM. Según el artículo 19 bis del D.L. N° 1.263 y los Oficios Ordinarios N° 2 y N° 40 de 2024 de los Ministerios de Hacienda y de Desarrollo Social y Familia, los proyectos de inversión de este monto ${C.etapa==='diseno'?'en etapa de diseño con preinversión aprobada':'en etapa de ejecución'} quedan exentos del informe del Ministerio de Desarrollo Social y Familia, y su revisión técnica la realiza el Gobierno Regional. La iniciativa se registra en el Banco Integrado de Proyectos con el descriptor "Proyecto menor a 5.000 UTM".`));
 const rows=[['Costo total de la iniciativa','$'+fmt(C.monto)],['UTM de referencia',`$${fmt(C.utm)} (${R.utmRef||'según el instructivo regional'})`],['Costo en UTM',fmt1(C.utmMonto)+' UTM'],['Límite de la modalidad','5.000 UTM ($'+fmt(C.tope)+')'],['Etapa',C.etapa==='diseno'?'Diseño':'Ejecución'],...(s.cat?[['Tipología del instructivo regional',s.cat+' · '+s.sub]]:s.interes?[['Tipología del instructivo regional','Fuera de la lista: iniciativa de interés regional validada por el Gobernador']]:[]),['Descriptor BIP','Proyecto menor a 5.000 UTM']];
 EXCL.forEach(([k,q])=>rows.push([q.replace(/^¿|\?$/g,''),(s.excl||{})[k]==='si'?'Sí':(s.excl||{})[k]==='no'?'No':'[POR CONFIRMAR]']));
 out.push(TB(['Criterio','Situación de la iniciativa'],rows,[5200,3638],{num:false}));out.push(CAP('Criterios de admisibilidad de la modalidad menor a 5.000 UTM','Ord. N° 40/2024 Hacienda y MDSF'+(R.preset==='rm'?'; '+R.nombre:'')));
 out.push(P_('Si al licitar, adjudicar o reevaluar el costo de la iniciativa alcanza o supera las 5.000 UTM, deberá someterse al Ministerio de Desarrollo Social y Familia para obtener el Resultado del Análisis Técnico Económico (RATE) antes de continuar su ejecución presupuestaria.'));
 out.push(H2('Tramitación ante el Gobierno Regional'));
 out.push(P_(`La postulación sigue la ruta del instructivo regional${R.plazoObs?`; las observaciones del Gobierno Regional se responden en un plazo de ${R.plazoObs} días corridos, o la iniciativa se devuelve a la unidad financiera`:''}:`));
 out.push(TB(['Paso','Descripción'],RUTA.map((t,i)=>[String(i+1),t]),[900,7938],{num:false}));out.push(CAP('Ruta de tramitación de la iniciativa',R.preset==='rm'?R.nombre:'instructivo regional de proyectos menores a 5.000 UTM'));
 return out}

/* Tablas de respaldo del menor a 5.000 UTM. Parte de las del SNI (gen2.js) y ajusta lo propio de la vía: la dotación solo se pide si el
   proyecto tiene personal, y la mantención se apoya en el compromiso que firma la institución (Res. Ex. N° 453/2026, GORE Metropolitano). */
// Anexos y responsables de la vía (cierre.js). No lleva ficha del MDSF: la revisión es del Gobierno Regional.
function cierre(){return {anexos:[['Terreno y visita','Fotografías y mediciones de la visita, y certificado de dominio, comodato o bien nacional de uso público',['exist','sitio']],
  ['Presupuesto y cotizaciones','Presupuesto por partida en pesos y en UTM, y cotizaciones de equipos y equipamiento',['eq','obra','cons',/^Presupuesto (de inversión|detallado)/]],
  ['Diseño','Planos y especificaciones técnicas del proyecto',[/^Marco normativo/,'norma','pma']],
  ['Memoria de cálculo','Planilla con la demanda, los costos anuales y el costo anual equivalente',[/^(Costos por alternativa|Costos de las alternativas|Indicadores|Flujo)/]]],
 impacto:{obra:'Recalcula la inversión, el CAE y el límite de 5.000 UTM',cons:'Recalcula la inversión y el límite de 5.000 UTM',eq:'Recalcula la inversión y el límite de 5.000 UTM',mant:'Recalcula el CAE y el monto del compromiso de mantención'}}}
function respaldo(P,c){const r=Object.assign({},c||{}),a=((P.g||{}).alts||[])[0]||{};if(!num(a.pers)&&!(((P.resp||{}).dot)||[]).length)delete r.dot;
 if(r.mant)r.mant=Object.assign({},r.mant,{fuente:'información de la institución que se compromete a mantener la obra'});return r}
const API={respaldo,cierre,FONDO,CATS_RM,TOPE,PRESETS,EXCL,RUTA,es,reglas,presetDe,asegurar,calc,observaciones,docs,noAplica,estadoDoc,marcarDoc,word,monto};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaS31=API;
})(typeof window!=='undefined'?window:this);
