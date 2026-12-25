/* Perfila · contenido propio de cada vía que no es el SNI ni el menor a 5.000 UTM.
   Cada bloque vale solo para la vía o el tipo de iniciativa que lo nombra: conservación y estudios de la Circular 33, líneas del
   FNDR 8% y tope del FRIL. Los motores (gen3.js, prof.js) lo consultan; ninguna regla de aquí se usa en otra modalidad.
   Navegador (window.PerfilaVia) y Node. */
(function(root){
const esRM=r=>/metropolitana/i.test(String(r||''));

// ---------- textos por tema (mismo formato que TEMAS de prof.js) ----------
const N_LEY=['Ley de Presupuestos del Sector Público del año vigente, glosas de los gobiernos regionales','Financiamiento de actividades mediante concurso','El proyecto se ajusta a la línea, los montos y los ítems que fijan las bases del concurso.'];
const N_REC=['Ley N° 19.862','Registro de personas jurídicas receptoras de fondos públicos','La organización postula con su inscripción en el registro.'];
const N_CGR=['Resolución N° 30 de 2015 de la Contraloría General de la República','Rendición de cuentas de fondos públicos','Cada gasto se rinde con su respaldo, en los plazos que fijan las bases.'];
const F8N=(...x)=>[N_LEY,N_REC,N_CGR].concat(x);
const F8I='El fondo concursable del FNDR 8% financia actividades de organizaciones sin fines de lucro y municipios. No financia obras de infraestructura: el resultado se mide por las actividades realizadas y las personas que participan en ellas.';
const TEMAS={
 'f8-cultura':{nom:'participación cultural',intro:['Participar en la vida cultural es un derecho que reconoce la Declaración Universal de Derechos Humanos (artículo 27). Los talleres, las muestras y los encuentros que organizan las propias comunidades acercan las artes a personas que no llegan a la oferta de los centros culturales.',F8I],
  normas:F8N(['Ley N° 21.045 que crea el Ministerio de las Culturas, las Artes y el Patrimonio','Institucionalidad cultural','Las actividades son gratuitas y abiertas, en línea con el acceso y la participación cultural que promueve la ley.'],['Ley N° 17.336 de Propiedad Intelectual','Uso de obras protegidas','Las obras que se presenten contarán con la autorización de sus autores cuando corresponda.']),
  optim:[],benef:['Más personas participando en actividades artísticas y culturales del territorio.','Nuevos aprendizajes y habilidades de quienes asisten a los talleres.','Difusión de las tradiciones y los artistas locales.','Organización con más experiencia para gestionar proyectos culturales.']},
 'f8-deporte':{nom:'actividad física y deporte',intro:['La práctica regular de actividad física previene enfermedades crónicas y favorece la salud mental y la integración social. La Organización Mundial de la Salud recomienda al menos 150 minutos semanales de actividad moderada en adultos y 60 minutos diarios en niños, niñas y adolescentes.',F8I],
  normas:F8N(['Ley N° 19.712 del Deporte','Fomento de la actividad física y el deporte','El proyecto ofrece práctica deportiva regular y abierta, con monitores a cargo.']),
  optim:[],benef:['Personas que incorporan la actividad física a su rutina.','Uso de la implementación deportiva por la organización después del proyecto.','Integración de vecinos de distintas edades mediante el deporte.','Fortalecimiento del club u organización que ejecuta el proyecto.']},
 'f8-social':{nom:'participación e integración social',intro:['Las organizaciones comunitarias son el primer espacio de encuentro y apoyo entre vecinos. Sus actividades reducen el aislamiento y crean redes de cuidado, en especial entre las personas mayores, las personas con discapacidad y quienes cuidan a otros.',F8I],
  normas:F8N(['Ley N° 19.418 sobre juntas de vecinos y demás organizaciones comunitarias','Funcionamiento de las organizaciones territoriales y funcionales','La organización actúa dentro de sus fines estatutarios y con directorio vigente.']),
  optim:[],benef:['Más instancias de encuentro y apoyo entre los participantes.','Menor aislamiento de los grupos a los que se dirige el proyecto.','Nuevos aprendizajes y habilidades de quienes asisten a los talleres.','Organización con más capacidad para atender a sus socios y vecinos.']},
 'f8-ambiente':{nom:'cuidado del medio ambiente',intro:['La gestión de los residuos, la recuperación de espacios y la tenencia responsable de mascotas dependen en gran parte de las prácticas cotidianas de los vecinos. La educación ambiental y las acciones comunitarias permiten cambiarlas y mantenerlas en el tiempo.',F8I],
  normas:F8N(['Ley N° 19.300 sobre Bases Generales del Medio Ambiente','Educación y participación ambiental','El proyecto educa a la comunidad y promueve su participación en el cuidado del entorno.'],['Ley N° 20.920 de fomento al reciclaje','Gestión de residuos y reciclaje','Los residuos recuperados se entregan a gestores o puntos autorizados.']),
  optim:[],benef:['Vecinos capacitados en manejo de residuos y cuidado del entorno.','Reducción de residuos en los espacios que interviene la comunidad.','Equipamiento de reciclaje o compostaje de uso colectivo.','Organización vecinal activa en el cuidado de su barrio.']},
 'f8-seguridad':{nom:'seguridad y convivencia',intro:['La prevención comunitaria se apoya en vecinos organizados, que se avisan ante una emergencia y se coordinan con el municipio y las policías. El equipamiento de alerta funciona mejor cuando los vecinos están capacitados y comparten un protocolo de uso.',F8I],
  normas:F8N(['Ley N° 20.965 de 2016','Consejos y Planes Comunales de Seguridad Pública','El proyecto es coherente con las prioridades del Plan Comunal de Seguridad Pública.'],['Ley N° 21.719 de protección de datos personales','Datos de los vecinos inscritos','El registro de usuarios se usa solo con fines de seguridad y con su consentimiento.']),
  optim:[],benef:['Aviso inmediato entre vecinos ante un delito o una emergencia.','Vecinos capacitados en prevención y en el uso de los equipos.','Mayor confianza y coordinación entre vecinos, municipio y policías.','Menor percepción de temor en los espacios comunes.']},
 estudio:{nom:'información para la toma de decisiones',intro:['Las decisiones de inversión pública requieren información actualizada y verificable sobre el problema, la población afectada y las soluciones posibles. Un estudio permite reunir esos antecedentes antes de comprometer recursos en obras, equipos o programas.','La Circular N° 33 del Ministerio de Hacienda distingue los estudios propios del giro de la institución, que apoyan su gestión, de los estudios básicos y preinversionales, que se postulan al Sistema Nacional de Inversiones.'],
  normas:[],optim:[],benef:['Diagnóstico actualizado, con datos levantados y respaldados.','Alternativas de acción comparadas y priorizadas.','Respaldo técnico para decidir y formular inversiones futuras.','Información disponible para la institución y la comunidad.']},
 conserva:{nom:'infraestructura pública en mal estado',intro:['La infraestructura pública pierde su estándar con el uso, el clima y el paso del tiempo. Cuando la mantención rutinaria no alcanza a recuperarla, se requieren obras que repongan los elementos deteriorados antes de que el daño avance a la estructura y obligue a reemplazar el inmueble completo.','Intervenir a tiempo cuesta menos que reponer: protege la inversión que el Estado ya hizo, mantiene el servicio y evita riesgos para los usuarios y los funcionarios.'],
  normas:[],optim:[['Reparaciones de emergencia cada vez que aparece una falla','Atienden el efecto y no la causa: la falla reaparece y el gasto se repite.'],['Mantención rutinaria con personal propio','Cubre limpieza y arreglos menores, pero no repone cubiertas, terminaciones ni instalaciones que cumplieron su vida útil.'],['Cierre parcial de los sectores deteriorados','Reduce el riesgo, pero disminuye el servicio que recibe la comunidad.']],
  benef:['Recuperación del estándar original de la infraestructura.','Condiciones seguras para usuarios y funcionarios.','Continuidad del servicio que se presta en el lugar.','Menor gasto en reparaciones de emergencia.'],
  tec:'Los elementos deteriorados se reponen con materiales de calidad igual o superior a la original y compatibles con lo existente.'}};

// ---------- FNDR 8%: problema, causas y cierre por línea ----------
const F8={
 'f8-cultura':{central:'Baja participación en actividades artísticas y culturales',cierre:'Muestra artística abierta a la comunidad'},
 'f8-deporte':{central:'Poca práctica regular de actividad física y deporte',cierre:'Encuentro deportivo abierto a la comunidad'},
 'f8-social':{central:'Escasa integración y participación social',cierre:'Encuentro de cierre abierto a la comunidad'},
 'f8-ambiente':{central:'Prácticas que deterioran el medio ambiente del territorio',cierre:'Jornada comunitaria de cierre y entrega de resultados'},
 'f8-seguridad':{central:'Alta percepción de inseguridad entre los vecinos',cierre:'Reunión de cierre y entrega del protocolo de uso a los vecinos'}};
// El problema central no puede repetirse como su primera causa.
const CAUSA={
 sedentarismo:{f8:'Pocas alternativas cercanas y gratuitas para hacer actividad física con un monitor'},
 participacion:{f8:'Pocas instancias organizadas de encuentro entre vecinos'},
 vulnerables:{f8:'Actividades poco adaptadas a personas mayores, niños, niñas, adolescentes o personas con discapacidad'},
 acceso:{f8:'Oferta escasa o lejana de actividades gratuitas'},
 sinInfo:{estudio:'Antecedentes técnicos dispersos o desactualizados'},
 // Obra que ya existe: no puede decirse que falta lo que se va a mejorar.
 anegamiento:{existe:'Drenaje deficiente, que acumula agua y barro en los días de lluvia'},
 inseguridad:{existe:'Iluminación insuficiente y diseño que no favorece la seguridad del espacio'}};
const causa=(id,ctx,def)=>(CAUSA[id]&&CAUSA[id][ctx])||def;
// Efecto propio de la tipología: en una vereda, el barro no daña viviendas, impide usarla.
const EFECTO={anegamiento:{'fril-veredas':'Veredas con agua y barro que no se pueden usar los días de lluvia'}};
const efecto=(id,tip,def)=>(EFECTO[id]&&EFECTO[id][tip])||def;
// Complemento cuando hay menos de tres causas o efectos (antes se usaban frases de obras en cualquier vía).
const RELLENO={
 f8:{c:['Recursos propios insuficientes para financiar las actividades','Falta de equipos e insumos para realizar actividades de forma regular'],e:['Menos oportunidades de encuentro y aprendizaje para los participantes','Organización con menor capacidad de convocar y atender a sus vecinos']},
 anf:{c:['Recursos propios insuficientes para adquirir o renovar los activos','Aumento de la demanda por el servicio que se presta con estos activos'],e:['Menor oportunidad y continuidad del servicio a la comunidad','Mayor gasto en reparaciones o en contratar el servicio a terceros']},
 estudio:{c:['Falta de un levantamiento de datos con cobertura suficiente','Falta de capacidad especializada en la institución para elaborar el estudio'],e:['Proyectos formulados con diagnósticos incompletos','Mayores plazos para preparar y financiar las soluciones']}};

// ---------- topes y plazos con su fuente ----------
/* FNDR 8%: cada región tiene sus propias bases y ninguna hereda las de otra.
   - Región Metropolitana: Res. Ex. N° 138, de 23-01-2026 (plazo en el punto I.8), los mismos valores de core/modalidades/fndr_8.json.
   - Otras regiones: core/modalidades/fndr_8_regiones.json, el mismo archivo que lee el motor. Lo que una región no publica no se comprueba: se avisa.
   Si la región o la línea no está en el archivo, base8 devuelve null. */
const RM8='bases 2026 del FNDR 8% de la Región Metropolitana (Res. Ex. N° 138/2026)';
let REG8=null;
const setBases8=j=>{REG8=(j&&j.regiones)||null};
async function cargarBases8(v){if(!REG8)try{const r=await fetch('../core/modalidades/fndr_8_regiones.json'+(v?'?v='+v:''));if(r.ok)setBases8(await r.json())}catch(e){}return REG8}
const llano=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function bases8(reg){if(!reg||esRM(reg)||!REG8)return null;const n=llano(reg),k=Object.keys(REG8).find(x=>new RegExp(REG8[x].patron).test(n));if(!k)return null;const B=REG8[k];
 return Object.assign({region:k,cita:`bases ${B.anio} del FNDR 8% de la Región ${/^(Maule|Biob|Libertador)/.test(k)?'del':'de'} ${k} (${B.resolucion})`},B)}
function plazo8(reg){if(esRM(reg))return {max:12,fuente:RM8.replace(')',', punto I.8)')};const B=bases8(reg);return B?{max:B.plazo_max_meses||0,fuente:B.cita,txt:B.plazo_txt||''}:{max:0,fuente:'bases del concurso de tu región',txt:''}}
const ayudaPlazo8=reg=>{const z=plazo8(reg);return z.max?`Máximo ${z.max} meses${z.txt?`, ${z.txt}`:''}, según las ${z.fuente}`:z.txt?`Plazo: ${z.txt}, según las ${z.fuente}`:'El máximo lo fijan las bases de tu región'};
const LINEA8={'f8-cultura':50,'f8-deporte':50,'f8-social':50,'f8-ambiente':90,'f8-seguridad':95};
const NOM8={'f8-cultura':'cultura','f8-deporte':'deporte','f8-social':'social','f8-ambiente':'medio_ambiente','f8-seguridad':'seguridad'};
// En la Región Metropolitana el ámbito (una comuna o varias) se deduce del monto.
function base8(reg,tip,monto,muni){
 if(esRM(reg)){const mx=tip==='f8-seguridad'?15e6:10e6,regional=monto>mx;
  return {min:regional?10000001:1e6,max:regional?75e6:mx,ambito:regional?'regional':'comunal',dif:regional?[10,20]:[5,8],difLibre:2e6,equip:LINEA8[tip]||0,fuente:RM8}}
 const B=bases8(reg),L=B&&B.lineas[NOM8[tip]];if(!L)return null;const D=B.difusion||{},m=muni&&L.max_municipio;
 return {min:L.min||0,max:m||L.max,areas:m?[]:L.areas||[],nota:L.nota||'',ambito:'',dif:[D.min||0,D.max||100],difClp:[D.min_clp||D.fijo_clp||0,D.max_clp||D.fijo_clp||0],difSuperable:!!D.superable,difLibre:0,equip:(B.inversion_max_pct||{})[NOM8[tip]]||0,honor:B.honorarios_max_pct||0,fuente:B.cita}}
const pesos8=n=>'$'+Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const areas8=b=>b.areas.map(([n,m])=>`${n}, ${pesos8(m)}`).join('; ');
const esMuni8=v=>/^municipalidad/i.test(String(((v||{}).org||{}).tipo||''));
const ayudaMonto8=(reg,v,monto)=>{const b=base8(reg,v.tip,monto,esMuni8(v));return b?`Máximo ${pesos8(b.max)} según las ${b.fuente}${(b.areas||[]).length>1?`. Por área: ${areas8(b)}`:''}`:'Según las bases de tu región'};
/* Observaciones que dependen de la región: [paso, nivel, texto]. Los topes comunes (monto, difusión y equipamiento en porcentaje) los revisa gen3.js con base8. */
function revisar8(reg,v,C){const O=[],muni=esMuni8(v),a=n_((v.org||{}).antig),B=bases8(reg),rm=esRM(reg);
 const min=rm?2:B&&B.antiguedad_min_anios;if(min&&a&&a<min&&!muni)O.push([0,'error',`La organización tiene ${String(a).replace('.',',')} año${a===1?'':'s'} de antigüedad y se exigen ${min}, según las ${rm?RM8:B.cita}.`]);
 if(!B)return O;const nom=NOM8[v.tip],et={medio_ambiente:'medio ambiente'}[nom]||nom,b=base8(reg,v.tip,C.solicitado,muni);
 if(muni&&B.lineas_municipio&&!B.lineas_municipio.includes(nom))O.push([0,'error',`Un municipio no puede postular a la línea ${et}, según las ${B.cita}.`]);
 if(!b)O.push([3,'aviso',`Las ${B.cita} no informan el monto de la línea ${et}. Confírmalo con el Gobierno Regional antes de cerrar el presupuesto.`]);
 else{if(b.areas.length>1&&C.solicitado>Math.min(...b.areas.map(x=>x[1]))&&C.solicitado<=b.max)O.push([3,'aviso',`El monto máximo depende del área: ${areas8(b)}. Confirma que tu proyecto cabe en la suya.`]);
  if(b.nota)O.push([3,'aviso',b.nota]);
  const d=C.cats.difusion,[lo,hi]=b.difClp;if(d&&hi&&(d>hi||d<lo))O.push([3,'error',lo===hi?`La difusión es de ${pesos8(d)} y las ${B.cita} la fijan en ${pesos8(hi)}.`:`La difusión es de ${pesos8(d)} y debe estar entre ${pesos8(lo)} y ${pesos8(hi)}, según las ${B.cita}.`]);
  if(b.honor&&!n_(v.topeHonor)&&C.total&&C.cats.honor/C.total*100>b.honor+.05)O.push([3,'error',`Los honorarios superan el máximo de ${b.honor}% del total, según las ${B.cita}.`])}
 O.push([3,'aviso',`Perfila usa las ${B.cita}, ${B.concurso}. Antes de postular, revisa si ya hay bases nuevas.${(B.notas||[]).length?` Además: ${B.notas.join('. ')}.`:''}${(B.falta||[]).length?` Datos que no se encontraron en una fuente oficial: ${B.falta.join(', ')}.`:''}`]);
 return O}
// Reparto inicial de los ítems: la difusión y el equipamiento parten dentro de lo que admiten las bases y lo que sobra pasa a gestión.
function items8(items,B,base){const L=items.map(x=>x.slice());if(!B)return L;const d=L.find(x=>x[1]==='difusion'),g=L.find(x=>x[1]==='gestion'),clp=(B.difClp||[])[1];if(!g)return L;
 const hi=clp&&base?Math.min(B.dif[1],clp/base*100):B.dif[1];if(d&&d[2]>hi){g[2]+=d[2]-hi;d[2]=hi}
 const E=L.filter(x=>x[1]==='equip'),te=E.reduce((a,x)=>a+x[2],0);if(B.equip&&te>B.equip){E.forEach(x=>{x[2]=x[2]*B.equip/te});g[2]+=te-B.equip}
 return L}
// Tipo de organización según su nombre, para no dejar "Junta de vecinos" en un club o una fundación.
const ORG8=[[/junta de vecin/i,'Junta de vecinos'],[/club deportivo|deportiv/i,'Club deportivo'],[/fundaci[oó]n|corporaci[oó]n|\bong\b/i,'Corporación o fundación'],[/comunidad (ind[ií]gena|mapuche|aymara|diaguita)|asociaci[oó]n ind[ií]gena/i,'Comunidad indígena'],[/cultural|ballet|folcl|teatro|orquesta|conjunto|taller/i,'Agrupación cultural'],[/municipalidad/i,'Municipalidad'],[/adulto mayor|personas mayores|centro de (madres|padres)|comit[eé]|club|agrupaci[oó]n/i,'Organización comunitaria funcional']];
const orgTipo=n=>(ORG8.find(([r])=>r.test(String(n||'')))||[])[1]||'';
// Tope del FRIL: la valorización al 1 de enero la fija el instructivo 2026 de la Región Metropolitana (Res. Ex. N° 694/2026).
function topeFril(reg,utm,pesos,fmt){return esRM(reg)?`El máximo FRIL es de ${fmt(utm)} UTM valorizadas al 1 de enero del año presupuestario ($${fmt(pesos)}).`:`El máximo FRIL considerado para la región es de ${fmt(utm)} UTM ($${fmt(pesos)}).`}

// Cotizaciones de una compra. La Región Metropolitana pide 2 para mobiliario y equipamiento (Gobierno de Santiago, Requisitos mínimos para
// admisibilidad Circular 33, hoja Equipamiento); vehículos, maquinaria y computación, 3 (Oficio Circular N° 33/2009, punto 2).
const cotizMin=(tip,reg)=>esRM(reg)&&tip==='c33-mob'?2:3;

// ---------- textos que el Word de la vía no imprime ----------
// La IA no los redacta y las observaciones no los ofrecen: serían créditos gastados en un texto que nadie lee.
const SIN_WORD={f8:['v.terrenoTxt','v.mantTxt'],anf:['v.terrenoTxt'],estudio:['v.terrenoTxt','v.mantTxt']};
const sinWord=kind=>SIN_WORD[kind]||[];

// ---------- antecedentes que no corresponden al caso ----------
// La lista de la vía es la misma; el estado inicial pasa a "No aplica" cuando la respuesta del formulario lo descarta.
function docNA(P,key,x){const v=(P&&P.v)||{};x=x||{};
 if(x.kind==='anf'){if(key==='dotac')return v.tip!=='c33-veh';if(key==='cotalt')return !esRM((P.meta||{}).region||(P.claves||{}).region);if(/^(malest|cmarg|baja)$/.test(key))return !x.repo}
 if(key==='dominio')return v.terreno==='bnup';
 if(v.tip==='fril-luminarias'&&(key==='dom'))return true;
 return false}
// Tipologías que se emplazan en la vía o en el espacio público.
const BNUP=/^(fril-luminarias|fril-veredas|fril-paradero|c33-vial)$/;
// Obras cuya magnitud es física (metros o puntos que ya están definidos) y no crece con la población.
const MAG_FIJA=/^(fril-luminarias|fril-veredas|fril-paradero|fril-conserva|c33-cons|c33-vial|c33-emerg)$/;

// Lo que la IA debe saber de una vía y no vale para las demás.
const GUIA_IA={f8:'Es un concurso para financiar actividades de una organización, no una obra: no hables de situación base optimizada, alternativas, terreno, infraestructura ni operación y mantención. Sin el proyecto, la organización sigue con sus propios medios. No la llames territorial o funcional si DATOS no lo dice. El calendario y el responsable de cada actividad están en la sección "Actividades", y los costos en "Presupuesto": remite a esas y no a "Descripción del proyecto".\n'};
const guiaIA=via=>GUIA_IA[via]||'';
// ---------- tablas de respaldo por vía (respaldo.js las arma y las suma) ----------
/* FRIL y Circular 33 no exigen programa médico, epidemiología ni dotación por turno: piden el estado de lo que existe y el costo de mantenerlo.
   El FNDR 8% financia actividades: solo se abre el honorario por persona. Los estudios de la Circular 33 se detallan en su propio presupuesto. */
const n_=x=>{const n=parseFloat(x);return isFinite(n)?n:0};
const ELEM={vial:['Calzada','Aceras y soleras','Señalización y demarcación','Drenaje y evacuación de aguas'],
 obra:['Superficies y pavimentos','Elementos y equipamiento','Iluminación','Accesibilidad'],
 cons:['Techumbre y cubiertas','Muros y terminaciones','Instalaciones','Servicios higiénicos y accesibilidad'],
 emerg:['Elementos dañados por la emergencia','Instalaciones afectadas','Accesos y condiciones de seguridad'],
 anf:['Activos con que hoy se presta el servicio']};
function respaldo(P){const v=P.v||{},V=root.PerfilaV,T=V&&V.tipo(v.tip);if(!T)return {};const k=T.kind;
 if(v.via==='f8'){const h=(v.items||[]).filter(r=>r&&r[1]==='honor');return h.length||((P.resp||{}).hon||[]).length?{hon:{cap:3,total:()=>h.reduce((a,r)=>a+n_(r[2])*n_(r[3]),0),base:h.map(r=>[String(r[0]||'').replace(/^Honorarios de\s+/i,'').replace(/^./,x=>x.toUpperCase())]),fuente:'equipo del proyecto y presupuesto por ítem'}}:{}}
 if(k==='estudio')return {};
 const pb=v.problemas||[],o={},exi=k==='anf'?!pb.includes('sinEquipo'):V.existeDe(P);
 if(exi)o.exist={cap:1,lineal:true,titulo:k==='anf'?'Estado de los activos actuales':k==='emerg'?'Daños por elemento':'Estado actual por elemento o tramo',col:k==='anf'?'Activo':'Elemento o tramo',base:(ELEM[k]||ELEM.obra).map(x=>[x]),fuente:k==='anf'?'inventario de la institución':'visita a terreno e informe técnico'};
 // La operación de los activos se compara en las cotizaciones: aquí solo va la mantención de obras.
 if(k!=='anf'){const est=()=>!n_(v.mantCosto)||n_(v.mantRef)===n_(v.mantCosto);
  o.mant={cap:4,total:()=>n_(v.mantCosto)||Math.round((V.calc(P).total||0)*0.015),ref:est,manda:(P,T)=>{if(n_(v.mantCosto)!==T.mant.total||n_(v.mantRef)===T.mant.total){v.mantCosto=T.mant.total;v.mantRef=0}},
   base:(k==='vial'?['Limpieza de calzada y sumideros','Reparación de pavimentos','Reposición de demarcación y señales']:['Aseo e inspección','Reparaciones menores','Reposición de elementos','Pintura y protección']).map(x=>[x]),fuente:'información de la institución que mantiene la obra'}}
 return o}
/* Anexos y responsables de cada vía para el cierre del Word (cierre.js). */
function cierre(P){const v=P.v||{},V=root.PerfilaV,k=(V&&V.tipo(v.tip)||{}).kind,PRE=[/^Presupuesto|^Resumen/],MEM=['Memoria de cálculo','Planilla con el presupuesto, el costo anual de mantención y la comparación de alternativas',['mant',/^(Costos de las alternativas|Indicadores|Flujo)/]];
 if(v.via==='f8')return {anexos:[['Antecedentes de la organización','Personalidad jurídica vigente, estatutos, directorio y registro de receptores de fondos públicos',[/^Antecedentes de la postulación/]],
   ['Presupuesto y cotizaciones','Cotizaciones de cada bien y servicio del presupuesto',PRE],['Equipo del proyecto','Currículum y carta de compromiso de cada persona con honorarios',['hon']],['Verificación de las actividades','Formatos de lista de asistencia, encuesta y registro fotográfico',[/^(Actividades|Beneficiarios)/]]],
  unidad:{hon:'Organización postulante',docs:'Directiva de la organización postulante'},impacto:{hon:'Confirma los honorarios y el máximo de su categoría'}};
 if(k==='estudio')return {anexos:[['Términos de referencia','Alcance, productos, perfil del equipo y criterios de evaluación de la consultoría',[/^Contenidos|^Fuentes/]],['Presupuesto','Desglose del costo por etapa y por profesional',PRE]]};
 if(k==='anf')return {anexos:[['Estado de los activos','Inventario, fotografías e informe técnico de los bienes actuales',['exist']],['Cotizaciones','Cotizaciones comparables con la misma especificación técnica',PRE.concat([/cotizaciones/])],['Especificaciones técnicas','Prestaciones, garantía, servicio técnico y repuestos que se exigen',[/^Marco normativo/]],['Memoria de cálculo','Planilla con el costo de operación y la comparación de alternativas',[/^(Costos de las alternativas|Indicadores|Flujo)/]]],unidad:{exist:'Unidad a cargo de los bienes'},impacto:{exist:'Demuestra que los bienes actuales no permiten prestar el servicio'}};
 return {anexos:[['Terreno y estado actual','Fotografías fechadas, mediciones y certificado de dominio, comodato o bien nacional de uso público',['exist']],['Presupuesto','Presupuesto por partida con análisis de precios y cotizaciones, cuando corresponda',PRE],['Diseño','Planos y especificaciones técnicas',[/^Marco normativo/]],MEM],
  impacto:{exist:'Respalda las cantidades y el tipo de intervención',mant:'Define el monto del compromiso de mantención'}}}
const API={respaldo,cierre,sinWord,guiaIA,efecto,cotizMin,TEMAS,F8,causa,RELLENO,plazo8,base8,items8,setBases8,cargarBases8,bases8,ayudaPlazo8,ayudaMonto8,revisar8,esMuni8,orgTipo,topeFril,docNA,BNUP,MAG_FIJA,esRM};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaVia=API;
})(typeof window!=='undefined'?window:globalThis);
