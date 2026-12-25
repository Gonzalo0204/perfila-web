/* Avra · vías GORE sin evaluación del MDSF: FRIL (Subt. 33), Circular 33 (conservación, ANF, estudios propios del giro, emergencia)
   y FNDR 8% (Subt. 24, concursos para organizaciones sin fines de lucro y municipios).
   Formulación más básica que el preinversional SNI, pero completa: diagnóstico, descripción, presupuesto, cronograma, operación y antecedentes.
   Fuentes de referencia: instructivos FRIL regionales (umbral típico 3.000 a 5.000 UTM, sin RS), Guía Operativa Circular 33 GORE Ñuble 2024
   (conservación ≤ 30% del costo de reposición; equipamiento ≤ 20%; gastos administrativos ≤ 5%; ANF con tres cotizaciones y VAC/CAE)
   e Instructivo General Fondos Concursables 8% GORE Los Lagos 2026 (ítems equipamiento, gestión y producción, honorarios y difusión).
   Cada región fija sus propios montos y topes: la app los deja editables. Funciona en el navegador (window.PerfilaV) y en Node. */
(function(root){
const TSD=0.055;
const num=v=>{const x=typeof v==='string'?parseFloat(v.replace(/\./g,'').replace(',','.')):v;return isFinite(x)?x:0};
const LIMP=()=>(typeof PerfilaLimpio!=='undefined'?PerfilaLimpio:(typeof globalThis!=='undefined'&&globalThis.PerfilaLimpio)||null);
// Una línea que es nota editorial o del auditor ("Se depuran del árbol…") nunca llega a listas, árboles ni al Word.
const lines=t=>String(t||'').split(/\n+/).map(s=>s.trim()).filter(Boolean).filter(s=>!(LIMP()&&LIMP().esMeta(s)));
const fmt=n=>(n===null||n===undefined||isNaN(n))?'–':Math.round(n).toLocaleString('de-DE');
const fmt1=n=>(Math.round(n*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const pct=(n,d=1)=>(n*100).toFixed(d).replace('.',',')+'%';
const frc=(r,n)=>n>0?r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1):0;
const low=s=>String(s||'').replace(/^.(?![A-ZÁÉÍÓÚÑ])/,c=>c.toLowerCase());
const cap1=s=>String(s||'').replace(/^./,c=>c.toUpperCase());

const VIAS={
 fril:{id:'fril',nombre:'FRIL',largo:'Fondo Regional de Iniciativa Local (FNDR, Subtítulo 33)',color:'#16a34a',doc:'FICHA DE POSTULACIÓN FRIL',
  resumen:'Obras menores que postulan los municipios. No requieren recomendación del MDSF (RS): las revisa y aprueba el Gobierno Regional según su instructivo FRIL.'},
 c33:{id:'c33',nombre:'Circular 33',largo:'FNDR, Circular N° 33 del Ministerio de Hacienda',color:'#d97706',doc:'PERFIL DE INICIATIVA CIRCULAR 33',
  resumen:'Conservación de infraestructura, adquisición de activos no financieros, estudios propios del giro y conservación de emergencia. La evalúa el Gobierno Regional.'},
 f8:{id:'f8',nombre:'FNDR 8%',largo:'FNDR 8%, Subtítulo 24 (fondos concursables)',color:'#7c3aed',doc:'FORMULARIO DE POSTULACIÓN FONDO 8% FNDR',
  resumen:'Concursos para organizaciones sin fines de lucro y municipios: cultura, deporte, social, medio ambiente y seguridad ciudadana. Se evalúa según las bases regionales.'}};
// Contenido propio de cada vía (viascfg.js): textos por tema, líneas del 8%, topes con su fuente y antecedentes que no corresponden.
const VC=()=>typeof PerfilaVia!=='undefined'?PerfilaVia:(typeof require!=='undefined'?require('./viascfg.js'):null);
const viaDeFondo=f=>/FRIL/i.test(f||'')?'fril':/Circular 33/i.test(f||'')?'c33':/8%/.test(f||'')?'f8':'sni';

// ---------- problemas ----------
const PROB={
 deterioro:{t:'La infraestructura está deteriorada',c:'Deterioro de la infraestructura existente por uso y antigüedad, sin conservación oportuna',e:'Riesgo para la seguridad de los usuarios y mayor costo de reparación futura'},
 inexistente:{t:'No existe el espacio o servicio en el sector',c:'Ausencia de infraestructura pública adecuada en el sector',e:'Los vecinos deben desplazarse a otros sectores o no acceden al servicio'},
 accesibilidad:{t:'No cumple accesibilidad universal',c:'Infraestructura que no cumple las exigencias de accesibilidad universal de la Ley 20.422 y la OGUC',e:'Exclusión de personas con discapacidad, adultos mayores y familias con coches'},
 inseguridad:{t:'Inseguridad o falta de iluminación',c:'Falta de iluminación y de diseño seguro del espacio público',e:'Percepción de inseguridad y abandono del espacio por parte de la comunidad'},
 capacidad:{t:'La capacidad no alcanza para la demanda',c:'Capacidad de la infraestructura actual menor que la demanda de la comunidad',e:'Uso restringido, listas de espera o hacinamiento en el espacio'},
 anegamiento:{t:'Barro, polvo o anegamientos',c:'Superficies sin pavimento o con drenaje deficiente',e:'Daños a viviendas, enfermedades respiratorias y dificultad para transitar'},
 normativa:{t:'No cumple la normativa vigente',c:'Instalaciones que no cumplen la normativa sanitaria, eléctrica o de seguridad vigente',e:'Riesgo de accidentes, sanciones o cierre de la instalación'},
 obsoleto:{t:'Equipo o vehículo con vida útil cumplida',c:'Activos que superaron su vida útil y presentan fallas frecuentes',e:'Interrupciones del servicio a la comunidad'},
 costoMant:{t:'Alto costo de mantención',c:'Costos de mantención y reparación crecientes del activo actual',e:'Gasto municipal o institucional ineficiente'},
 sinEquipo:{t:'La institución no cuenta con el activo',c:'La institución no dispone del activo necesario para prestar el servicio',e:'El servicio se presta en forma parcial o se externaliza a mayor costo'},
 cobertura:{t:'Cobertura insuficiente del servicio',c:'Cobertura territorial o de horarios insuficiente del servicio',e:'Sectores de la comuna sin atención oportuna'},
 sinInfo:{t:'Falta información técnica para decidir',c:'Ausencia de información técnica actualizada sobre el problema',e:'Decisiones de inversión sin respaldo técnico'},
 emergencia:{t:'Daños por una emergencia o catástrofe',c:'Daños a la infraestructura producto de un evento declarado zona de catástrofe o emergencia',e:'Pérdida del servicio para la población afectada'},
 participacion:{t:'Baja participación comunitaria',c:'Escasas instancias de encuentro y participación en el territorio',e:'Debilitamiento del tejido social y de la vida comunitaria'},
 acceso:{t:'Poco acceso a actividades culturales, deportivas o recreativas',c:'Oferta escasa o lejana de actividades culturales, deportivas y recreativas',e:'Menores oportunidades de desarrollo y uso del tiempo libre'},
 vulnerables:{t:'Grupos vulnerables sin oferta',c:'Falta de actividades dirigidas a adultos mayores, niños, niñas y adolescentes o personas con discapacidad',e:'Aislamiento social y deterioro de la calidad de vida de estos grupos'},
 inseguridad8:{t:'Inseguridad en el barrio',c:'Espacios sin vigilancia natural, sin iluminación y escasa organización vecinal en seguridad',e:'Temor, menor uso de los espacios públicos y victimización'},
 ambiente:{t:'Problemas ambientales en el territorio',c:'Microbasurales, manejo inadecuado de residuos y tenencia irresponsable de mascotas',e:'Riesgos sanitarios y deterioro del entorno'},
 sedentarismo:{t:'Sedentarismo y malos hábitos de vida',c:'Baja práctica de actividad física y deporte en la comunidad',e:'Mayor prevalencia de obesidad y enfermedades crónicas'},
 identidad:{t:'Pérdida de tradiciones e identidad local',c:'Escasa transmisión de tradiciones, oficios y patrimonio local',e:'Pérdida de la identidad cultural del territorio'}};

// ---------- tipologías por vía ----------
// partidas: [nombre, peso %]; kind: obra | cons | vial | anf | estudio | emerg | f8
const TIPOS=[
 {id:'fril-plaza',via:'fril',kind:'obra',nombre:'Plazas, áreas verdes y espacios públicos',accion:'Construcción',objeto:'plaza',unidad:'m²',mag:'Superficie a intervenir',prob:['inexistente','deterioro','inseguridad','accesibilidad'],
  partidas:[['Obras preliminares e instalación de faena',5],['Pavimentos y circulaciones peatonales',25],['Áreas verdes, arborización y riego',18],['Mobiliario urbano (escaños, basureros, bebederos)',12],['Juegos infantiles y máquinas de ejercicio',15],['Iluminación peatonal',15],['Señalética, accesibilidad universal y obras complementarias',10]]},
 {id:'fril-sede',via:'fril',kind:'obra',nombre:'Sedes sociales y equipamiento comunitario',accion:'Construcción',objeto:'sede social',unidad:'m²',mag:'Superficie construida',prob:['inexistente','deterioro','capacidad','accesibilidad','normativa'],
  partidas:[['Obras preliminares e instalación de faena',4],['Fundaciones y estructura',30],['Cubierta y techumbre',12],['Terminaciones interiores y exteriores',24],['Instalaciones sanitarias',10],['Instalaciones eléctricas',10],['Obras exteriores y accesibilidad universal',10]]},
 {id:'fril-veredas',via:'fril',kind:'obra',nombre:'Pavimentos, veredas y aceras',accion:'Construcción',objeto:'veredas',unidad:'m²',mag:'Superficie de pavimento',prob:['anegamiento','deterioro','accesibilidad','inseguridad'],
  partidas:[['Obras preliminares y señalización de faena',5],['Demoliciones y retiro de pavimento existente',10],['Movimiento de tierra y base estabilizada',20],['Pavimento de hormigón',45],['Soleras y solerillas',12],['Rebajes de accesibilidad universal',8]]},
 {id:'fril-cancha',via:'fril',kind:'obra',nombre:'Multicanchas y recintos deportivos menores',accion:'Construcción',objeto:'multicancha',unidad:'m²',mag:'Superficie de la cancha',prob:['inexistente','deterioro','inseguridad','capacidad'],
  partidas:[['Obras preliminares e instalación de faena',5],['Base y carpeta deportiva',35],['Cierre perimetral',15],['Iluminación deportiva',20],['Equipamiento deportivo (arcos, aros, redes)',10],['Graderías, camarines menores y obras complementarias',15]]},
 {id:'fril-luminarias',via:'fril',kind:'obra',nombre:'Alumbrado público y luminarias',accion:'Mejoramiento',objeto:'alumbrado público',unidad:'luminarias',mag:'Número de luminarias',prob:['inseguridad','deterioro','costoMant'],
  partidas:[['Suministro de luminarias LED',55],['Postación y obras civiles',20],['Canalización y cableado',15],['Empalmes, certificación SEC (TE1) y retiro de luminarias antiguas',10]]},
 {id:'fril-paradero',via:'fril',kind:'obra',nombre:'Refugios peatonales y paraderos',accion:'Construcción',objeto:'refugios peatonales',unidad:'refugios',mag:'Número de refugios',prob:['inexistente','deterioro','accesibilidad'],
  partidas:[['Obras preliminares',5],['Radier y fundaciones',25],['Estructura y cubierta del refugio',50],['Iluminación y señalética',10],['Accesibilidad universal y obras complementarias',10]]},
 {id:'fril-conserva',via:'fril',kind:'obra',nombre:'Mejoramiento de infraestructura comunal existente',accion:'Mejoramiento',objeto:'infraestructura comunal',unidad:'m²',mag:'Superficie a intervenir',prob:['deterioro','normativa','accesibilidad','capacidad'],
  partidas:[['Obras preliminares e instalación de faena',5],['Reparación de estructura',20],['Cubierta y techumbre',20],['Terminaciones',25],['Instalaciones sanitarias y eléctricas',20],['Accesibilidad universal, aseo y entrega',10]]},
 {id:'c33-cons',via:'c33',kind:'cons',nombre:'Conservación de infraestructura pública',accion:'Conservación',objeto:'infraestructura',unidad:'m²',mag:'Superficie a conservar',prob:['deterioro','normativa','accesibilidad'],
  partidas:[['Obras preliminares e instalación de faena',5],['Reparación de estructura y cubierta',30],['Terminaciones interiores y exteriores',30],['Instalaciones sanitarias, eléctricas y de gas',25],['Equipamiento',5],['Aseo y entrega',5]]},
 {id:'c33-vial',via:'c33',kind:'vial',nombre:'Conservación de calles, caminos y veredas',accion:'Conservación',objeto:'vías',unidad:'m²',mag:'Superficie de calzada o vereda',prob:['deterioro','anegamiento','accesibilidad'],
  partidas:[['Obras preliminares y señalización de faena',5],['Demolición y retiro de pavimento dañado',12],['Reparación de base',18],['Reposición de losas o carpeta',50],['Soleras, sumideros y demarcación',15]]},
 {id:'c33-veh',via:'c33',kind:'anf',nombre:'Adquisición o reposición de vehículos',accion:'Adquisición',objeto:'vehículo',unidad:'vehículos',mag:'Número de vehículos',vida:8,prob:['obsoleto','costoMant','sinEquipo','cobertura']},
 {id:'c33-maq',via:'c33',kind:'anf',nombre:'Adquisición de maquinaria y equipos',accion:'Adquisición',objeto:'maquinaria y equipos',unidad:'equipos',mag:'Número de equipos',vida:10,prob:['obsoleto','costoMant','sinEquipo','cobertura']},
 {id:'c33-mob',via:'c33',kind:'anf',nombre:'Adquisición de mobiliario, equipamiento y equipos informáticos',accion:'Adquisición',objeto:'mobiliario y equipamiento',unidad:'unidades',mag:'Número de unidades',vida:7,prob:['obsoleto','sinEquipo','normativa']},
 {id:'c33-alarmas',via:'c33',kind:'anf',nombre:'Adquisición de alarmas comunitarias y equipos de seguridad',accion:'Adquisición',objeto:'alarmas comunitarias',unidad:'centrales',mag:'Número de centrales de alarma',vida:5,prob:['sinEquipo','cobertura','obsoleto']},
 {id:'c33-est',via:'c33',kind:'estudio',nombre:'Estudio propio del giro',accion:'Estudio',objeto:'estudio',unidad:'meses',mag:'Plazo del estudio',prob:['sinInfo'],
  partidas:[['Profesional jefe de estudio',35],['Profesionales especialistas',40],['Trabajo de campo y levantamiento',15],['Edición de informes y difusión',5],['Gastos administrativos',5]]},
 {id:'c33-emerg',via:'c33',kind:'emerg',nombre:'Conservación de emergencia',accion:'Conservación',objeto:'infraestructura dañada',unidad:'m²',mag:'Superficie a reparar',prob:['emergencia','deterioro'],
  partidas:[['Obras preliminares y retiro de escombros',10],['Reparación de estructura',35],['Reparación de cubierta y terminaciones',30],['Instalaciones',20],['Aseo y entrega',5]]},
 {id:'f8-cultura',via:'f8',kind:'f8',nombre:'Cultura',accion:'Ejecución',objeto:'proyecto cultural',unidad:'participantes',mag:'Participantes directos',prob:['acceso','identidad','participacion','vulnerables'],
  items:[['Honorarios de monitores, artistas o talleristas','honor',30],['Arriendo de amplificación, escenario e iluminación','gestion',20],['Materiales e insumos para talleres','gestion',15],['Equipamiento (instrumentos, vestuario, equipos)','equip',15],['Movilización y colaciones de participantes','gestion',10],['Difusión (pendones, afiches, redes sociales)','difusion',10]]},
 {id:'f8-deporte',via:'f8',kind:'f8',nombre:'Deporte y vida sana',accion:'Ejecución',objeto:'proyecto deportivo',unidad:'participantes',mag:'Participantes directos',prob:['sedentarismo','acceso','vulnerables','participacion'],
  items:[['Honorarios de profesores, entrenadores o monitores','honor',35],['Implementación deportiva (balones, petos, colchonetas)','equip',25],['Arriendo de recintos y traslados','gestion',15],['Colaciones e hidratación','gestion',10],['Premiación y vestuario deportivo','gestion',5],['Difusión (pendones, afiches, redes sociales)','difusion',10]]},
 {id:'f8-social',via:'f8',kind:'f8',nombre:'Social y adulto mayor',accion:'Ejecución',objeto:'proyecto social',unidad:'participantes',mag:'Participantes directos',prob:['vulnerables','participacion','acceso'],
  items:[['Honorarios de talleristas o profesionales de apoyo','honor',30],['Materiales e insumos de talleres','gestion',20],['Equipamiento para la sede u organización','equip',20],['Salidas, traslados y colaciones','gestion',20],['Difusión (pendones, afiches, redes sociales)','difusion',10]]},
 {id:'f8-ambiente',via:'f8',kind:'f8',nombre:'Medio ambiente',accion:'Ejecución',objeto:'proyecto ambiental',unidad:'participantes',mag:'Participantes directos',prob:['ambiente','participacion'],
  items:[['Honorarios de educadores o monitores ambientales','honor',25],['Contenedores, composteras y equipamiento','equip',35],['Insumos, plantas y materiales','gestion',20],['Retiro de residuos y servicios','gestion',10],['Difusión y material educativo','difusion',10]]},
 {id:'f8-seguridad',via:'f8',kind:'f8',nombre:'Seguridad ciudadana',accion:'Ejecución',objeto:'proyecto de seguridad',unidad:'familias',mag:'Familias beneficiadas',prob:['inseguridad8','participacion'],
  items:[['Alarmas comunitarias y equipamiento de seguridad','equip',50],['Instalación y puesta en marcha','gestion',15],['Luminarias o iluminación peatonal','equip',15],['Capacitación a vecinos en prevención','honor',10],['Difusión (señalética, afiches, redes sociales)','difusion',10]]}
];
const tipo=id=>TIPOS.find(t=>t.id===id)||null;
const tiposDe=via=>TIPOS.filter(t=>t.via===via);
const esVia=P=>!!(P&&P.v&&VIAS[P.v.via]);

// ---------- antecedentes por vía ----------
const DOCS={
 fril:[['oficio','Oficio conductor firmado por el alcalde'],['ficha','Ficha de postulación FRIL según el formato regional'],['ppto','Presupuesto detallado firmado por el profesional responsable'],['eett','Especificaciones técnicas'],['planos','Planos de arquitectura y de detalle'],['dominio','Certificado de dominio vigente, comodato o concesión del terreno'],['oym','Certificado de compromiso municipal de operación y mantención'],['fotos','Fotografías de la situación actual y ubicación (KMZ)'],['gantt','Carta Gantt'],['factib','Factibilidad de servicios (agua, alcantarillado, electricidad), si aplica'],['partic','Acta de participación o validación de la comunidad, si aplica'],['dom','Permiso de edificación o pronunciamiento de la DOM, si aplica'],['vaccae','Planilla oficial de cálculo de indicadores VAC-CAE con dos alternativas']],
 c33:{
  cons:[['oficio','Oficio conductor'],['ficha','Ficha IDI'],['dominio','Certificado de dominio vigente o de bien nacional de uso público'],['form','Formulario de conservación (anexo regional)'],['c30','Certificado de que el costo no supera el 30% del costo de reposición del activo'],['ppto','Presupuesto detallado'],['eett','Especificaciones técnicas'],['planos','Planos, si procede'],['cotiz','Tres cotizaciones del equipamiento incluido, si procede'],['fotos','Fotografías, KMZ y presentación'],['vaccae','Planilla oficial de cálculo de indicadores VAC-CAE con dos alternativas']],
  vial:[['oficio','Oficio conductor'],['ficha','Ficha IDI'],['dominio','Certificado de bien nacional de uso público (DOM)'],['form','Formulario de conservación (anexo regional)'],['manvu','Informe MANVU SIMP (vialidad urbana)'],['cubic','Planilla de cubicaciones'],['planos','Planos'],['ppto','Presupuesto detallado'],['eett','Especificaciones técnicas'],['fotos','Fotografías, KMZ y presentación'],['vaccae','Planilla oficial de cálculo de indicadores VAC-CAE con dos alternativas']],
  anf:[['oficio','Oficio conductor'],['ficha','Ficha IDI'],['anexo1','Ficha resumen del Anexo N° 1 de la Circular N° 33'],['form','Formulario de proyecto ANF (anexo regional)'],['cotiz','Tres cotizaciones o informe de proveedor único firmado por el jefe de servicio o alcalde'],['cotalt','Una cotización de la alternativa descartada (Región Metropolitana)'],['eett','Especificaciones técnicas del bien'],['eval','Planilla de evaluación económica que compara las cotizaciones y la opción de arrendar (VAC o CAE)'],['dotac','Certificado de dotación de vehículos, si son vehículos'],['malest','Reposición: certificado técnico de mal estado'],['cmarg','Reposición: planilla de costo marginal'],['baja','Reposición: compromiso de baja del activo'],['fotos','Fotografías y presentación']],
  estudio:[['oficio','Oficio conductor'],['ficha','Ficha IDI'],['anexo1','Ficha resumen del Anexo N° 1 de la Circular N° 33'],['form','Formulario de estudios (anexo regional)'],['tdr','Términos de referencia'],['ppto','Presupuesto detallado'],['fotos','Presentación']],
  emerg:[['oficio','Oficio conductor'],['ficha','Ficha IDI'],['decreto','Decreto de zona afectada por catástrofe, o resolución de SENAPRED o del servicio competente'],['danos','Ficha técnica de daños y oferta de servicios (NIP 2026, Anexo N° 2)'],['c30','Certificado de que el costo es menor al 30% del costo de reposición'],['form','Formulario de conservación (anexo regional)'],['ppto','Presupuesto detallado'],['eett','Especificaciones técnicas'],['fotos','Fotografías de los daños, KMZ y presentación'],['vaccae','Planilla oficial de cálculo de indicadores VAC-CAE con dos alternativas']]},
 f8:[['rut','RUT de la organización'],['ci','Cédula de identidad del representante legal y del tesorero'],['vig','Certificado de vigencia de la personalidad jurídica y del directorio (no más de 60 días)'],['estat','Estatutos con un objeto social acorde a la línea'],['banco','Certificado o libreta de cuenta bancaria de la organización'],['19862','Inscripción en el Registro de Personas Jurídicas Receptoras de Fondos Públicos (Ley 19.862)'],['cotiz','Cotizaciones de los bienes y servicios'],['plan','Plan de trabajo valorizado de los honorarios, si aplica'],['cartas','Cartas de compromiso, permisos o comodatos, si aplica'],['rend','Declaración de no tener rendiciones pendientes con el Gobierno Regional']]};
function docsDe(P){const v=P.v,T=tipo(v.tip)||{};if(v.via==='c33')return DOCS.c33[T.kind==='obra'?'cons':T.kind]||DOCS.c33.cons;return DOCS[v.via]||[]}
// Estado de un antecedente: lo que marcó el usuario; si no ha marcado nada, "No aplica" cuando sus respuestas lo descartan, o pendiente.
/** Antecedentes de la vía con el estado real de cada uno: Adjunto, Pendiente o No aplica. */
function antecedentes({H1,P_,TB,CAP},P){const D=docsDe(P);if(!D.length)return [];const PM=typeof PerfilaPuntos!=='undefined'?PerfilaPuntos:null,ST={ok:'Adjunto',na:'No aplica'},via=P.v.via;
 return [H1('Antecedentes de la postulación'),P_(via==='f8'?'La postulación acompaña los siguientes antecedentes de la organización y del proyecto. El estado corresponde a la fecha de este documento.':'La carpeta de postulación reúne los siguientes antecedentes. El estado corresponde a la fecha de este documento.'),
  TB(['Antecedente','Estado'],D.map(([k,t])=>[t+(n=>n?'. '+n+'.':'')(PM?PM.notaDoc(P,t):''),ST[estadoDocV(P,k)]||'Pendiente']),[6838,2000],{num:false}),CAP('Antecedentes de la postulación',{fril:'requisitos de postulación FRIL',c33:'Oficio Circular N° 33 de 2009 del Ministerio de Hacienda y formularios regionales',f8:'requisitos generales del concurso'}[via]||'elaboración propia')]}
function estadoDocV(P,k){const v=P.v,T=tipo(v.tip)||{},m=(v.docs||{})[k];if(m)return m;return VC()&&VC().docNA(P,k,{kind:T.kind,repo:accDe(P)==='Reposición'})?'na':'pend'}

function nuevoV(tid){const T=tipo(tid)||{},via=T.via||'fril';
 return {via,tip:tid,lugar:'',sector:'',problemas:(T.prob||[]).slice(0,2),cant:0,benefDir:0,benefInd:0,montoEst:0,gg:T.kind==='anf'||T.kind==='estudio'||T.kind==='f8'?0:20,utm:70000,
  umbralUTM:via==='fril'?5000:7000,plazo:via==='fril'?4:via==='f8'?8:6,partidas:[],cotiz:[],provUnico:false,costoRepo:0,activoAnio:'',activoEstado:'',vida:T.vida||0,
  situacion:'',justificacion:'',descripcion:'',terrenoTxt:'',terreno:VC()&&VC().BNUP.test(tid)?'bnup':'propio',direccion:'',mantResp:'',mantCosto:0,mantTxt:'',
  org:{nombre:'',rut:'',tipo:'Junta de vecinos',antig:'',repLegal:''},actividades:[],items:[],aporte:0,montoMax:0,topeHonor:0,topeEquip:0,difusionTxt:'',tdrObjetivo:'',tdrProductos:'',docs:{},generado:false}}

// ---------- cálculo ----------
/* UTM mensual publicada por el SII (www.sii.cl/valores_y_fechas/utm/utm2026.htm, consultada el 14-12-2026).
   Si el usuario no la editó y no hay consulta en línea del mes, se usa la del mes en curso (o la última publicada). */
const UTM_SII={'2026-01':69751,'2026-02':69611,'2026-03':69889,'2026-04':69889,'2026-05':70588,'2026-06':71506,'2026-07':71649,'2026-08':71649,'2026-09':71721,'2026-10':72151,'2026-11':72440,'2026-12':72802};
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
// La iniciativa se valoriza con la UTM del 1 de enero del año presupuestario: lo fijan el instructivo FRIL (Res. Ex. N° 694/2026,
// "valorizado al 1 de enero del año presupuestario vigente", $348.755.000) y el de proyectos menores a 5.000 UTM (Res. Ex. N° 453/2026).
// Es la misma regla del motor Core (core/sni_master_params.json, utm_referencia). Agregar cada enero la UTM del año a UTM_SII.
const UTM_ENERO_FUENTE='SII, UTM al 1 de enero del año presupuestario';
function utmEneroMes(){const y=String(new Date().getFullYear());return UTM_SII[y+'-01']?y+'-01':Object.keys(UTM_SII).filter(k=>/-01$/.test(k)).sort().pop()}
function utmVig(P){const v=P.v;if(!v||(P.edit||{})['v.utm'])return;const m=utmEneroMes();
 if(v.utmMes===m&&num(v.utm)===UTM_SII[m]&&v.utmFuente===UTM_ENERO_FUENTE)return;
 v.utm=UTM_SII[m];v.utmMes=m;v.utmFecha=new Date().toISOString().slice(0,10);v.utmFuente=UTM_ENERO_FUENTE;v.utmErr=''}
const mesTxt=m=>{const [a,b]=String(m||'').split('-');return b?MESES[+b-1]+' de '+a:''};
// Compra de activos: precio social de la inversión, el mismo de la planilla oficial (vehículos sin IVA ni arancel; equipos con el factor de la planilla PCPS).
function factAnf(T){const G2=typeof PerfilaG2!=='undefined'?PerfilaG2:null;return /veh|ambul|cami/i.test((T.nombre||'')+' '+(T.objeto||''))?1/1.19/1.0071:((G2&&G2.FSOC)||{eq:0.8318}).eq}
const RSP=()=>(typeof PerfilaResp!=='undefined'?PerfilaResp:(typeof require!=='undefined'?require('./respaldo.js'):null));
// Presupuesto repartido por Avra a partir de un monto total: líneas globales sin cantidades. Es referencial hasta que se suba el detalle.
const pptoGlobal=P=>{const v=P.v||{},T=tipo(v.tip)||{};return ['obra','cons','vial','emerg'].includes(T.kind)&&(v.partidas||[]).some(r=>r&&num(r[3]))&&puedeCambiarAlts(P)};
function calc(P){
 if(RSP())RSP().aplica(P);
 utmVig(P);const v=P.v,T=tipo(v.tip)||{},k=T.kind,utm=num(v.utm)||1,out={T,via:v.via,kind:k};
 if(k==='anf'){
  const cant=Math.max(1,num(v.cant)||1),fi=factAnf(T);
  // VAC y CAE a precios sociales y por todas las unidades: las mismas cifras del Word, la pantalla y las dos planillas.
  const cot=(v.cotiz||[]).map(c=>{const precio=num(c[1]),vida=num(c[2])||num(v.vida)||1,op=num(c[3]);let vac=precio*cant*fi;for(let t=1;t<=vida;t++)vac+=op*cant/1.19/Math.pow(1+TSD,t);return {prov:c[0],precio,vida,op,vac,cae:vac*frc(TSD,vida)}}).filter(c=>c.precio>0);
  const igual=cot.length&&cot.every(c=>c.vida===cot[0].vida);let best=-1;cot.forEach((c,i)=>{if(best<0||(igual?c.vac<cot[best].vac:c.cae<cot[best].cae))best=i});
  const unit=best>=0?cot[best].precio:0;
  Object.assign(out,{cot,best,igual,unit,cant,total:unit*cant,neto:unit*cant/1.19,iva:unit*cant-unit*cant/1.19});
 }else if(k==='f8'){
  const it=(v.items||[]).map(r=>({item:r[0],cat:r[1],cant:num(r[2]),pu:num(r[3]),tot:num(r[2])*num(r[3])}));
  const cats={equip:0,gestion:0,honor:0,difusion:0};it.forEach(r=>{cats[r.cat]=(cats[r.cat]||0)+r.tot});
  const total=it.reduce((a,r)=>a+r.tot,0),aporte=num(v.aporte);Object.assign(out,{it,cats,total,aporte,solicitado:Math.max(0,total-aporte)});
 }else{
  const pa=(v.partidas||[]).map(r=>({item:r[0],unidad:r[1],cant:num(r[2]),pu:num(r[3]),tot:num(r[2])*num(r[3])}));
  const cd=pa.reduce((a,r)=>a+r.tot,0),gg=k==='estudio'?0:num(v.gg)/100,neto=cd*(1+gg),iva=k==='estudio'?0:neto*0.19;let total=Math.round(neto+iva);const me=num(v.montoEst);if(me&&Math.abs(total-me)<=Math.max(5,pa.length*2))total=me;
  const eqp=pa.filter(r=>/equipamiento/i.test(r.item)).reduce((a,r)=>a+r.tot,0),adm=pa.filter(r=>/administrativ/i.test(r.item)).reduce((a,r)=>a+r.tot,0);
  Object.assign(out,{pa,cd,ggM:cd*gg,neto,iva,total,eqp,adm,pctRepo:num(v.costoRepo)?total/num(v.costoRepo):0});
 }
 out.totUTM=(out.f8?0:(k==='f8'?out.solicitado:out.total))/utm;out.utm=utm;
 out.monto=k==='f8'?out.solicitado:out.total;
 return out}

// Justificación por calidad (calidad.js).
const CALV=()=>typeof PerfilaCal!=='undefined'?PerfilaCal:null;
// ---------- Oferta, demanda y déficit (FRIL y Circular 33) ----------
// Igual que el preinversional municipal de referencia: la población objetivo se proyecta 10 años con la tasa del INE para la comuna,
// la demanda es la magnitud de la obra (m², ml…) y crece con la población, y la oferta es lo que hoy está en buen estado (constante sin proyecto).
function ofertaDemanda(E,P,Tp,k){const {H2,P_,T:TB,CAP,PEND,X3}=E,v=P.v,K=P.claves||{},out=[],u=Tp.unidad||'unidades',H=10;
 const fmt=x=>Math.round(num(x)).toLocaleString('es-CL');
 const pob0=num(v.benefDir)||(K.uvInfo||[]).reduce((a,x)=>a+num(x&&(x.p||x.pob||x.poblacion)),0);const dem0=num(v.cant);
 const anio=new Date().getFullYear(),pc=X3&&X3.proyC||[],ix=y=>y-2002;
 const fac=y=>{const a=pc[ix(Math.min(anio,2035))],b=pc[ix(Math.min(y,2035))];let f=a&&b?b/a:Math.pow(1.006,y-anio);if(y>2035&&a&&pc[ix(2035)]&&pc[ix(2034)])f*=Math.pow(pc[ix(2035)]/pc[ix(2034)],y-2035);return f};
 const r=Math.pow(fac(anio+H),1/H)-1,fuente=pc.length?'la tasa de crecimiento que proyecta el INE para la comuna':'una tasa de crecimiento referencial de 0,6% anual';
 const nueva=/^(Construcci|Instalaci|Habilitaci)/i.test(accDe(P)),esSup=/m²|m2|^ml$|metros/i.test(u),las=/as$|centrales|unidades/.test(u.split(' ')[0]),lu=(las?'las ':'los '),exs=esSup?u+' existentes':u+' existentes',obj=low(Tp.objeto||'la obra');
 // Metros o puntos ya definidos en terreno (veredas, luminarias, conservación) y proyectos solo de calidad: la magnitud no crece con la población.
 const fisica=!!(VC()&&VC().MAG_FIJA.test(Tp.id||'')),soloCal=!fisica&&!!(CALV()&&CALV().solo&&CALV().solo(P)),fija=soloCal||fisica,fd=y=>fija?1:fac(y);
 // Con un modo de oferta activo en el catastro manda la suma por recinto (oferta.js); si no, lo escrito en «cuánto está en buen estado».
 const OF=typeof PerfilaOferta!=='undefined'?PerfilaOferta.calc(P):null,cat=!!(OF&&OF.aplica&&OF.modo!=='man'&&OF.definida),frO=cat?PerfilaOferta.frase(OF):'';
 const ofTxt=v.ofertaBuena;const of=cat?OF.v:num(ofTxt)||0,ofDato=cat||nueva||(ofTxt!==undefined&&ofTxt!==''&&ofTxt!==null);
 if(!pob0||!dem0){out.push(H2('Oferta, demanda y déficit'));out.push(PEND(!pob0?'población objetivo (beneficiarios directos)':'magnitud de la obra ('+u+')'));return out}
 const yrs=Array.from({length:H+1},(_,i)=>anio+i);
 out.push(H2('Proyección de la población objetivo'));
 out.push(P_(`La población objetivo del proyecto es de ${fmt(pob0)} habitantes (${anio}). Para proyectarla a ${H} años se aplica ${fuente} (${(r*100).toFixed(2).replace('.',',')}% anual promedio).`));
 out.push(TB(['Año','Población objetivo'],yrs.map(y=>[String(y),fmt(pob0*fac(y))]),[3000,3000]));out.push(CAP('Proyección a '+H+' años de la población objetivo',pc.length?'INE, Estimaciones y proyecciones de población, y elaboración propia':'elaboración propia'));
 out.push(H2('Oferta actual y proyectada'));
 const cte=' Sin proyecto no hay inversiones comprometidas que la aumenten, por lo que la oferta se mantiene constante.';
 out.push(P_(frO?`${frO}${cte}`:
  cat&&!nueva?`El catastro no tiene recintos con capacidad verificada en terreno en el área de influencia directa, por lo que la oferta actual se considera 0 ${u} para el balance. ${PerfilaOferta.fraseCero(OF)} Sin proyecto, la oferta se mantiene constante.`:
  nueva&&!of?`Hoy el área que atiende el proyecto no cuenta con ${obj} en condiciones de prestar el servicio, por lo que la oferta actual es de 0 ${u}. Sin proyecto, la oferta se mantiene en cero durante todo el horizonte.`:
  nueva?`La oferta actual corresponde a lo que hoy presta el servicio en buenas condiciones en el área de influencia: ${fmt(of)} ${u}.${cte}`:
  ofDato&&!of?`La oferta actual corresponde a ${esSup?'la superficie que hoy está':'la parte de '+lu+exs+' que hoy está'} en condiciones de uso adecuadas. El diagnóstico muestra que ${las?'ninguna':'ninguno'} de ${lu}${fmt(dem0)} ${exs} cumple esa condición, por lo que la oferta efectiva es de 0 ${u}.${cte}`:
  ofDato?`La oferta actual corresponde a ${esSup?'la superficie que hoy está':'la parte de '+lu+exs+' que hoy está'} en condiciones de uso adecuadas: ${fmt(of)} ${u} de un total de ${fmt(dem0)} (${dem0?Math.round(of/dem0*100):0}%). El resto no presta el servicio en condiciones aceptables por su estado.${cte}`:
  soloCal?`La oferta actual corresponde a ${lu}${fmt(dem0)} ${exs}, que siguen en uso, pero no alcanzan el nivel exigido. Por eso la iniciativa no aumenta la capacidad: corrige el déficit de calidad que se describe más adelante.`:
  `La oferta actual son ${lu}${fmt(dem0)} ${exs}, que siguen en uso. Su estado de conservación se describe en la situación actual.`));
 if(frO&&PerfilaG2.tablaOferta)out.push(...PerfilaG2.tablaOferta(E,OF,u));
 if(!ofDato&&!soloCal)out.push(PEND(`${u} que hoy están en buen estado (oferta actual)`));
 out.push(H2('Demanda actual y proyectada'));
 if(fija)out.push(P_(`La demanda corresponde a ${lu}${fmt(dem0)} ${u} que se deben tener en buenas condiciones de uso. ${soloCal||k==='cons'?'Como la iniciativa resuelve un problema de calidad y no de cantidad, esa magnitud es la del recinto que se interviene y se mantiene constante en el horizonte: lo que aumenta cada año es la población que lo usa.':'Es una magnitud física, definida por los tramos o puntos que se levantaron en el diagnóstico, por lo que se mantiene constante en el horizonte aunque aumente la población que los usa.'}`));
 else{out.push(P_(`La demanda actual corresponde a ${fmt(dem0)} ${u} en buenas condiciones de uso, que es la magnitud que requiere la población objetivo. La demanda proyectada crece en proporción a la población, como muestra la tabla siguiente.`));
 out.push(TB(['Año','Población','Demanda ('+u+')'],yrs.map(y=>[String(y),fmt(pob0*fac(y)),fmt(dem0*fac(y))]),[2200,3000,3000]));out.push(CAP('Demanda actual y proyectada','elaboración propia'))}
 out.push(H2('Déficit actual y proyectado'));
 const sinDef=dem0-of<=0,defT=x=>x>0||!of?'-'+fmt(x):'+'+fmt(-x),dF=dem0*fd(anio+H)-of,cubre=nueva?dem0:Math.max(0,dem0-of);
 if(ofDato){out.push(P_(sinDef&&of?`El déficit es la diferencia entre la oferta y la demanda. En ${anio} la oferta cuantificada (${fmt(of)} ${u}) cubre la demanda (${fmt(dem0)} ${u}), por lo que no hay déficit de cantidad.${CALV()&&CALV().frase(P)?' La iniciativa se sustenta en el déficit de calidad que se describe más adelante.':''}`:`El déficit es la diferencia entre la oferta en buen estado y la demanda. En ${anio} alcanza ${fmt(dem0-of)} ${u}, y sin proyecto ${fija?'se mantiene durante todo el horizonte, mientras el deterioro avanza':r>0.001?'crece cada año, porque la oferta se mantiene y la demanda aumenta con la población':'se mantiene, porque la oferta no aumenta y la demanda sigue a la población'}.`));
  out.push(TB(['Año','Oferta ('+u+')','Demanda ('+u+')','Déficit ('+u+')'],yrs.map(y=>[String(y),fmt(of),fmt(dem0*fd(y)),defT(dem0*fd(y)-of)]),[1800,2300,2300,2300]));out.push(CAP('Déficit actual y proyectado','elaboración propia'));
  if(dF>0){const pcub=Math.min(1,cubre/dF);out.push(P_(fija||pcub>=0.9995?`El proyecto cubre todo ese déficit al dejar ${lu}${fmt(dem0)} ${u} en buenas condiciones de uso.`:`El proyecto cubre todo el déficit actual y, al final del horizonte (${anio+H}), ${pct(pcub)} de un déficit que llega a ${fmt(dF)} ${u}.`))}}
 else if(soloCal)out.push(P_(`No hay déficit de cantidad, porque ${lu}${fmt(dem0)} ${exs} se mantienen en servicio. El déficit es de calidad y no se reduce sin una intervención: el deterioro avanza con el uso y el clima.`));
 else out.push(PEND('déficit actual y proyectado (falta la oferta en buen estado)'));
 if(CALV())out.push(...CALV().word(E,P));
 return out}

// ---------- dos alternativas (obras, conservación, vial y emergencia) ----------
// Se comparan por costo-eficiencia (VAC y CAE a precios sociales, horizonte 10 años, TSD 5,5%), igual que la planilla oficial
// "Cálculo de Indicadores VAC-CAE": inversión año 0, reinversión al fin de la vida útil, mantención sin IVA y valor residual MDSF en el año H.
const ALT={
 'fril-cancha':[{n:'Multicancha con carpeta de hormigón, pintura de poliuretano, cierre de malla galvanizada e iluminación LED',vida:30},{n:'Multicancha con carpeta asfáltica, pintura acrílica, cierre de malla e iluminación LED',f:0.85,m:1.5,vida:20}],
 'fril-plaza':[{n:'Plaza con pavimentos de hormigón, riego tecnificado, mobiliario de acero galvanizado e iluminación LED',vida:30},{n:'Plaza con senderos de maicillo, riego manual, mobiliario de madera e iluminación de sodio',f:0.82,m:1.6,vida:20}],
 'fril-sede':[{n:'Sede social de albañilería armada con cubierta de zinc y aislación térmica',vida:30},{n:'Sede social de estructura metálica liviana con paneles SIP',f:0.9,m:1.3,vida:25}],
 'fril-veredas':[{n:'Veredas de hormigón con soleras y rebajes accesibles',vida:20},{n:'Veredas de adoquín sobre base estabilizada',f:1.15,m:0.8,vida:25}],
 'fril-luminarias':[{n:'Luminarias LED con sistema de telegestión',vida:15},{n:'Luminarias LED sin telegestión',f:0.85,m:1.25,vida:15}],
 'fril-paradero':[{n:'Refugios de acero galvanizado y policarbonato',vida:20},{n:'Refugios de hormigón prefabricado',f:0.9,m:0.8,vida:30}],
 'c33-vial':[{n:'Recapado asfáltico de la calzada',vida:15},{n:'Sello asfáltico y bacheo de las zonas dañadas',f:0.55,m:2,vida:7}]};
const ALTK={obra:[{n:'Solución con materiales de alta durabilidad',vida:30},{n:'Solución de menor costo inicial y mayor mantención',f:0.85,m:1.5,vida:20}],
 cons:[{n:'Conservación integral de los elementos deteriorados',vida:20},{n:'Reparación parcial de los elementos más deteriorados',f:0.65,m:1.8,vida:10}],
 emerg:[{n:'Reparación definitiva de los elementos dañados',vida:20},{n:'Reparación provisoria de los elementos dañados',f:0.6,m:1.8,vida:8}]};
ALTK.vial=ALT['c33-vial'];ALT['fril-conserva']=[{n:'Mejoramiento integral de los elementos deteriorados',vida:20},ALTK.cons[1]];
const altDef=T=>ALT[T.id]||ALTK[T.kind]||ALTK.obra;
// Argumentos técnicos por tipología para la justificación formal de la alternativa (tec: solución y tecnología; op: operación y mantención).
// Índice 0 = solución por defecto de la alternativa 1, índice 1 = de la alternativa 2 (ver ALT). Solo se usan si el formulador no cambió el nombre de la solución.
const ALTJ={
 'fril-cancha':[{tec:'La carpeta de hormigón con pintura de poliuretano es la solución recomendada para recintos deportivos de uso público intensivo y expuestos a la intemperie: no se deforma con las altas temperaturas, mantiene la planitud que exigen los reglamentos de las federaciones para el básquetbol, el vóleibol y el baby fútbol, y su demarcación resiste el uso sin borrarse. La iluminación LED permite extender la práctica a los horarios nocturnos de mayor demanda con un menor consumo eléctrico.',op:'Su operación se limita a limpieza, repintado de la demarcación cada cinco a siete años y revisión del cierre y de los proyectores, sin intervenciones estructurales durante su vida útil, de modo que el recinto permanece abierto a la comunidad.'},
  {tec:'La carpeta asfáltica tiene un menor costo inicial, pero se ablanda con el calor, presenta fisuras y desprendimiento de áridos con el uso intensivo y pierde la planitud que requiere la práctica deportiva segura.',op:'La carpeta asfáltica exige sellos y bacheos periódicos y un repintado más frecuente de la pintura acrílica, lo que obliga a cerrar el recinto durante las reparaciones y reduce las horas disponibles para la comunidad.'}],
 'fril-plaza':[{tec:'Los pavimentos de hormigón, el mobiliario de acero galvanizado y la iluminación LED resisten el uso intensivo, la intemperie y el vandalismo, y permiten rutas accesibles continuas conforme a la Ley N° 20.422 y la Ordenanza General de Urbanismo y Construcciones.',op:'El riego tecnificado reduce el consumo de agua y las horas de personal de mantención, y la iluminación LED disminuye el consumo eléctrico y mejora la seguridad nocturna del espacio público.'},
  {tec:'Los senderos de maicillo y el mobiliario de madera tienen un menor costo inicial, pero se erosionan con la lluvia y el uso, no aseguran rutas accesibles para sillas de ruedas y coches, y la madera se deteriora con la humedad y el vandalismo.',op:'El riego manual y la iluminación de sodio elevan el gasto en agua, energía y personal, y obligan a reponer el maicillo y el mobiliario con mayor frecuencia.'}],
 'fril-sede':[{tec:'La albañilería armada es el sistema constructivo de mayor durabilidad y comportamiento sísmico para edificaciones comunitarias de baja altura, con buen desempeño acústico y frente al fuego; la aislación térmica permite cumplir la reglamentación térmica de la Ordenanza General de Urbanismo y Construcciones (artículo 4.1.10) para la zona.',op:'Su mantención se limita a pintura y revisión de cubierta e instalaciones, y la aislación reduce el gasto en calefacción que asume la organización que opera la sede.'},
  {tec:'La estructura metálica liviana con paneles SIP permite una construcción más rápida, pero tiene menor vida útil, menor inercia térmica y mayor sensibilidad a la humedad y a los daños propios del uso intensivo de un recinto comunitario.',op:'La estructura metálica requiere revisiones más frecuentes de uniones, sellos y protección anticorrosiva, con un mayor costo de mantención para la organización.'}],
 'fril-veredas':[{tec:'Las veredas de hormigón con soleras y rebajes accesibles entregan una superficie continua, firme y antideslizante que cumple los requisitos de ruta accesible de la Ley N° 20.422 y del artículo 2.2.8 de la Ordenanza General de Urbanismo y Construcciones.',op:'Su mantención es baja y localizada (sellado de juntas y reparación puntual de paños) y se ejecuta sin interrumpir el tránsito peatonal.'},
  {tec:'Los adoquines sobre base estabilizada permiten reponer piezas, pero su costo inicial es mayor y las juntas generan desniveles con el tiempo que dificultan el tránsito de personas con movilidad reducida.',op:'El adoquín exige reacomodar piezas y controlar la vegetación en las juntas, aunque su gasto anual de mantención es menor.'}],
 'fril-luminarias':[{tec:'Las luminarias LED con telegestión permiten regular la intensidad por horario, detectar fallas en forma remota y cumplir la norma de emisión lumínica (DS N° 1 de 2022 del Ministerio del Medio Ambiente).',op:'La telegestión reduce el consumo eléctrico y las rondas de inspección nocturna, y permite reponer cada luminaria apenas falla, lo que da continuidad al servicio de alumbrado.'},
  {tec:'Las luminarias LED sin telegestión usan la misma fuente de luz, pero operan siempre a plena potencia y sus fallas solo se detectan por reclamos o rondas de inspección.',op:'Sin telegestión, el menor costo inicial se compensa con un mayor consumo de energía y mayores costos de inspección y reposición durante la operación.'}],
 'fril-paradero':[{tec:'Los refugios de acero galvanizado y policarbonato son livianos, dan visibilidad desde y hacia el refugio (vigilancia natural) y se fabrican en módulos que facilitan su reposición por partes.',op:'Su mantención consiste en limpieza, reposición de policarbonatos dañados y repintado, con piezas estándar disponibles en el mercado.'},
  {tec:'Los refugios de hormigón prefabricado son más resistentes al vandalismo y tienen mayor vida útil, pero restan visibilidad, son más pesados de instalar y ocupan más espacio de vereda.',op:'Los refugios de hormigón requieren menos mantención, aunque su reparación o traslado exige maquinaria.'}],
 'c33-vial':[{tec:'El recapado asfáltico restituye la capacidad estructural de la carpeta y la regularidad de la superficie de rodado, de acuerdo con el Manual de Carreteras (volumen 7, mantenimiento vial) y los estándares de pavimentación del SERVIU.',op:'Una vez recapada, la calzada requiere solo sello de grietas y limpieza de sumideros durante su vida útil, sin cortes de tránsito frecuentes.'},
  {tec:'El sello asfáltico y el bacheo tratan solo las zonas dañadas: no restituyen la capacidad estructural de la carpeta y el deterioro reaparece en el entorno de los parches.',op:'El sello y el bacheo obligan a repetir las intervenciones con alta frecuencia, con cortes de tránsito y un gasto de mantención que crece año a año.'}]};
const ALTJK={obra:[{tec:'La solución con materiales de alta durabilidad reduce la frecuencia de reposiciones y el riesgo de interrupción del servicio, y se ajusta a la normativa técnica vigente para este tipo de obra.',op:'Su operación requiere solo mantención rutinaria durante la vida útil.'},{tec:'La solución de menor costo inicial usa materiales de menor durabilidad, que se deterioran antes con el uso público y la intemperie.',op:'La solución de menor costo exige reparaciones más frecuentes, con interrupciones del servicio y mayor gasto de mantención.'}],
 cons:[{tec:'La conservación integral interviene todos los elementos deteriorados y restituye de una vez el estándar original del activo, conforme a la Circular N° 33.',op:'La conservación integral deja el activo en condiciones de operar con mantención rutinaria durante su vida útil.'},{tec:'La reparación parcial atiende solo los elementos más dañados y deja otros que seguirán deteriorándose.',op:'La reparación parcial obliga a nuevas intervenciones en pocos años, con interrupciones del servicio y un mayor gasto acumulado.'}]};
ALTJK.vial=ALTJ['c33-vial'];
ALTJ['fril-conserva']=[{tec:'El mejoramiento integral interviene todos los elementos deteriorados y eleva el estándar de la infraestructura de una sola vez, con materiales de mayor durabilidad.',op:'El mejoramiento integral deja la infraestructura en condiciones de operar con mantención rutinaria durante su vida útil.'},ALTJK.cons[1]];
ALTJK.emerg=[{tec:'La reparación definitiva restituye la seguridad y el uso de los elementos dañados por el evento, sin cambiar la capacidad ni el destino del inmueble.',op:'La reparación definitiva permite retomar el servicio con mantención rutinaria.'},{tec:'La reparación provisoria permite reabrir antes, pero usa soluciones de corta duración que deben reemplazarse por una reparación definitiva.',op:'La reparación provisoria exige controles y reemplazos frecuentes y repite la interrupción del servicio.'}];
const altTxt=T=>ALTJ[T.id]||ALTJK[T.kind]||ALTJK.obra;
// Argumento de una solución por su nombre, no por su posición: las alternativas pueden intercambiarse (la 2 pasa a ser la del presupuesto).
const altArg=(T,n)=>{const i=altDef(T).findIndex(d=>d.n===String(n||'').trim());return i<0?null:altTxt(T)[i]||null};
// ---------- tipo de intervención (proceso SNI) ----------
// La tipología trae una acción por defecto, pero el formulador puede elegirla (v.accion) o venir en el nombre ("Mejoramiento multicancha ...").
const ACCS=['Construcción','Ampliación','Mejoramiento','Reposición','Habilitación','Normalización','Conservación','Restauración','Reconstrucción','Adquisición'];
const accNombre=n=>{const s=String(n||'').trim().toLowerCase();return ACCS.find(a=>s.startsWith(a.toLowerCase()))||''};
function accDe(P){const v=P.v||{},T=tipo(v.tip)||{};if(v.accion&&ACCS.includes(v.accion))return v.accion;const n=accNombre((P.meta||{}).nombre);if(n)return n;
 // Circular 33, activos: si el que hay cumplió su vida útil o cuesta demasiado mantenerlo, lo que se pide es reponerlo.
 if(T.kind==='anf'){const p=v.problemas||[];if(!p.includes('sinEquipo')&&(p.includes('obsoleto')||p.includes('costoMant'))&&(v.activoAnio||v.activoEstado))return 'Reposición'}
 return T.accion||'Construcción'}
// true cuando la obra interviene algo que ya existe (todo salvo construcción nueva)
const existeDe=P=>{const T=tipo((P.v||{}).tip)||{};return ['obra','cons','vial','emerg'].includes(T.kind)&&accDe(P)!=='Construcción'};
// "una multicancha", "veredas", "un recinto"...
// "la multicancha", "las veredas", "el alumbrado público"
const laObj=o=>{o=low(o);const w=o.split(' ')[0];return (/s$/.test(w)?(/as$/.test(w)?'las ':'los '):(/a$|^sede$|^red$|^calle$/.test(w)?'la ':'el '))+o};
const deObj=o=>('de '+laObj(o)).replace(/^de el /,'del ');
const unObj=o=>{o=low(o);const w=o.split(' ')[0];if(/s$/.test(w)||/^(alumbrado|infraestructura|mobiliario|maquinaria)/.test(o))return o;return (/a$|^sede$|^red$|^calle$/.test(w)?'una ':'un ')+o};
// Nombre del activo según la cantidad: "1 vehículo", "2 vehículos".
const objN=(T,n)=>{const o=low(T.objeto||'');return num(n)===1?o:o.replace(/^vehículo$/,'vehículos')};
// "2 vehículos", "3 equipos", "1 unidad de mobiliario y equipamiento"
const SING={vehículos:'vehículo',equipos:'equipo',unidades:'unidad',centrales:'central'};
const cantA=(T,n)=>{n=num(n);if(!n)return objN(T,2);const u=T.unidad||'unidades',c=fmt(n)+' '+(n===1?SING[u]||u:u);return /^(vehículos|equipos)$/.test(u)?c:c+' de '+low(T.objeto)};
// "la Municipalidad de X", "el Servicio de Salud"; sin artículo si el nombre no lo pide.
const conArt=n=>{n=String(n||'').trim();return !n||/^(la|el|los|las)\s/i.test(n)?n:/^(municipalidad|corporaci[oó]n|universidad|delegaci[oó]n|seremi|secretar[ií]a|direcci[oó]n|junta|fundaci[oó]n|asociaci[oó]n|subsecretar[ií]a|agrupaci[oó]n|ilustre|comunidad|organizaci[oó]n|uni[oó]n)\b/i.test(n)?'la '+n:/^(servicio|hospital|gobierno|cuerpo|club|instituto|ministerio|centro|comit[eé]|consejo|taller)\b/i.test(n)?'el '+n:n};
const deInst=n=>('de '+conArt(n)).replace(/^de el /,'del ');
// Meses de ejecución: en un estudio es su propia magnitud ("6 meses").
const plazoDe=(v,k)=>k==='estudio'?num(v.cant)||num(v.plazo):num(v.plazo);
const conAlts=k=>k==='obra'||k==='cons'||k==='vial'||k==='emerg';
const EMPATE=0.05;
function evalAlts(P,C){const v=P.v;C=C||calc(P);const T=C.T||{},k=T.kind;if(!conAlts(k)||!C.total)return null;
 v.alt1=v.alt1||{};v.alt2=v.alt2||{};
 const G2=(typeof PerfilaG2!=='undefined'?PerfilaG2:(typeof require!=='undefined'?require('./gen2.js'):null));
 const FS=G2&&G2.FSOC?G2.FSOC:{obra:0.8225,eqm:0.8309},r=TSD,H=10,IVA=1.19,VUEQ=15;
 const vrA=(vu)=>vu>H?vu-H:(H%vu===0?0:vu-H%vu),vr=(x,vu)=>{const n=vrA(vu);return n&&x?x*frc(r,vu)*(1-Math.pow(1+r,-n))/r:0};
 const D=altDef(T),rem=C.cd?C.eqp/C.cd:0,mant0=num(v.mantCosto),base=mant0||C.total*0.015;
 const esNum=x=>/^\s*\$?\s*[\d.,]+\s*$/.test(String(x||''));[v.alt1,v.alt2].forEach((a,i)=>{if(esNum(a.nombre)){if(i&&!num(a.inv))a.inv=num(String(a.nombre).replace(/[$\s]/g,''));a.nombre=''}});
 const alts=[0,1].map(i=>{const a=i?v.alt2:v.alt1,d=D[i]||D[0];
  const inv=i?(num(a.inv)||Math.round(C.total*(d.f||1))):C.total,mant=i?(num(a.mant)||Math.round(base*(d.m||1))):base,vida=Math.max(1,Math.round(num(a.vida)||d.vida||30));
  const em=inv*rem,ob=inv-em,obS=ob*FS.obra,emS=em*FS.eqm,mtS=mant/IVA;
  const reinv={};for(let t=vida;t<H;t+=vida)reinv[t]=(reinv[t]||0)+obS;for(let t=VUEQ;t<H;t+=VUEQ)reinv[t]=(reinv[t]||0)+emS;
  const vrO=vr(obS,vida),vrE=vr(emS,VUEQ),VR=vrO+vrE,flujo=[];let vac=0;
  for(let t=0;t<=H;t++){const I=t===0?obS+emS:(reinv[t]||0),M=t>0?mtS:0,R=t===H?-VR:0,f=I+M+R,fd=1/Math.pow(1+r,t);flujo.push({t,I,M,R,f,fd,va:f*fd});vac+=f*fd}
  const cae=vac*frc(r,H),benef=num(v.benefDir);
  return {i,nombre:String(a.nombre||'').trim()||d.n,desc:String(a.desc||'').trim().replace(/\bmas\b/g,'más').replace(/^\w/,c=>c.toUpperCase()),inv,mant,mantEst:(!mant0||num(v.mantRef)===mant0)&&!(i&&num(a.mant)&&num(a.mant)!==num(v.mantRef2)),vida,ob,em,obS,emS,mtS,reinv,vrO,vrE,VR,flujo,vac,cae,caeB:benef?cae/benef:0,
   supuesto:i&&!num(a.inv)?`inversión estimada como ${Math.round((d.f||1)*100)}% de la alternativa 1`:''}});
 const dif=Math.abs(alts[0].cae-alts[1].cae)/Math.max(alts[0].cae,alts[1].cae);
 // El costo de la alternativa 2 puede ser una estimación (un porcentaje de la 1). Una ventaja menor de 5% no supera el margen de esa estimación:
 // se mantiene la alternativa 1, que tiene presupuesto, y el informe lo explica. Con el costo real de la 2 manda siempre el menor CAE.
 const empate=alts[1].cae<alts[0].cae&&!num(v.alt2.inv)&&dif<EMPATE,best=alts[1].cae<alts[0].cae&&!empate?1:0;
 return {H,r,alts,best,empate,benef:num(v.benefDir),rem,mantEst:!mant0||num(v.mantRef)===mant0,dif}}

// Explicación del empate técnico, con las cifras del cálculo (Word, justificación y conclusión).
function fraseEmpate(EA){const [a,b]=EA.alts,$=x=>'$'+fmt(x);return `El costo anual equivalente de ambas alternativas es prácticamente igual: ${$(a.cae)} la alternativa 1 (${low(a.nombre)}) y ${$(b.cae)} la alternativa 2 (${low(b.nombre)}), una diferencia de ${pct(EA.dif)}. Esa diferencia no es concluyente, porque la inversión de la alternativa 2 es una estimación de ${$(b.inv)} y no un presupuesto. Se selecciona la alternativa 1, cuyo costo está respaldado por el presupuesto detallado de esta postulación${b.inv>a.inv?` y que requiere ${$(b.inv-a.inv)} menos de inversión inicial`:''}.`}

/* La alternativa 2 resultó mejor que la del presupuesto: se intercambian. La que gana pasa a ser la 1 y el presupuesto se ajusta a su
   inversión, en la misma proporción para todas las partidas. No se ofrece si el presupuesto viene de una planilla del formulador. */
function puedeCambiarAlts(P){const v=P.v||{};return !P.pptoDet&&!(v.partidas||[]).some(r=>r&&r[1]&&!/^(gl|global)$/i.test(String(r[1]).trim()))}
function intercambiaAlts(P){const v=P.v,C=calc(P),EA=evalAlts(P,C);if(!EA||EA.best!==1||!puedeCambiarAlts(P))return false;const T=C.T,[a,b]=EA.alts,f=b.inv/a.inv,ed=P.edit||{};
 const est=EA.mantEst;v.alt1={nombre:b.nombre,desc:b.desc||'',vida:b.vida};v.alt2={nombre:a.nombre,desc:a.desc||'',vida:a.vida,inv:Math.round(a.inv),mant:Math.round(a.mant)};
 v.mantCosto=Math.round(b.mant);if(est){v.mantRef=v.mantCosto;v.mantRef2=v.alt2.mant}
 const mat=T.id==='fril-veredas'?[/adoqu[ií]n/i.test(b.nombre)?/hormig[oó]n/i:/adoqu[ií]n/i,/adoqu[ií]n/i.test(b.nombre)?'adoquín':'hormigón']:null;
 v.montoEst=Math.round(b.inv);v.partidas=(v.partidas||[]).map(r=>{r=r.slice();r[3]=Math.round(num(r[3])*f);if(mat)r[0]=String(r[0]).replace(mat[0],mat[1]);return r});
 {const cd=v.montoEst/1.19/(1+num(v.gg)/100),s=v.partidas.reduce((x,r)=>x+num(r[2])*num(r[3]),0),L=v.partidas[v.partidas.length-1];if(L&&num(L[2])===1&&Math.abs(cd-s)<1000)L[3]=Math.round(num(L[3])+cd-s)}
 if(!ed['v.descripcion'])v.descripcion='';if(!ed['v.mantTxt'])v.mantTxt='';generar(P,true);
 if(!ed['v.altJust']&&typeof PerfilaAg!=='undefined'&&PerfilaAg.altJustCalc)v.altJust=PerfilaAg.altJustCalc(P);
 return true}

// ---------- observaciones (cap: 0 identificación, 1 diagnóstico, 2 solución, 3 presupuesto, 4 cronograma y operación, 5 antecedentes) ----------
const CXO=['Recursos propios de la institución insuficientes para financiar la inversión requerida.','Aumento de la población y de la demanda sobre la infraestructura y los servicios existentes.','Falta de mantención preventiva sostenida en el tiempo por restricciones presupuestarias.'],EXO=['Menor calidad de vida y percepción de abandono del sector por parte de los vecinos.','Mayores tiempos y costos de traslado para acceder al servicio en otros sectores.','Mayor gasto en reparaciones de emergencia y deterioro acelerado de los activos.'];
function completarArbol(P){const kA=(tipo((P.v||{}).tip)||{}).kind,RL=VC()&&VC().RELLENO[kA],CX=RL?RL.c:CXO,EX=RL?RL.e:EXO;return completarA(P,CX,EX)}
function completarA(P,CX,EX){const ed=P.edit||{};const L=x=>String(x||'').split('\n').filter(Boolean);const c=L(P.problema.causas),e=L(P.problema.efectos);if(!ed['problema.causas']&&c.length&&c.length<3)P.problema.causas=c.concat(CX.filter(x=>!c.includes(x)).slice(0,3-c.length)).join('\n');if(!ed['problema.efectos']&&e.length&&e.length<3)P.problema.efectos=e.concat(EX.filter(x=>!e.includes(x)).slice(0,3-e.length)).join('\n')}
// Puntos de intervención (puntos.js): null con un solo punto.
const PTM=P=>typeof PerfilaPuntos!=='undefined'&&PerfilaPuntos.multi(P)?PerfilaPuntos:null;
function observaciones(P,C){const v=P.v,M=P.meta,T=C.T||{},k=T.kind,O=[],add=(cap,nivel,t,decide)=>O.push(decide?{cap,nivel,t,decide:1}:{cap,nivel,t});
 if(!M.nombre)add(0,'error','Falta el nombre de la iniciativa.');
 if(typeof PerfilaAdm!=='undefined')O.push(...PerfilaAdm.observaciones(P));
 if(RSP())O.push(...RSP().avisos(P));
 {const z=typeof PerfilaPRC!=='undefined'?PerfilaPRC.aviso(P):'';if(z)O.push({cap:1,nivel:'aviso',t:z})}
 if(pptoGlobal(P))add(3,'aviso','El presupuesto está repartido en líneas globales, sin cantidades. Sube el Excel del presupuesto o escribe cada partida con su unidad, cantidad y precio. Mientras tanto el Word marca el total como referencial.');
 if(!M.comuna)add(0,'error','Falta la comuna.');
 if(v.via==='f8'){if(!String(v.org.nombre||'').trim())add(0,'error','Falta el nombre de la organización que postula.');if(!String(v.org.rut||'').trim())add(0,'aviso','Falta el RUT de la organización.')}
 else if(!M.institucion)add(0,'error','Falta la institución que postula.');
 if(PTM(P))PTM(P).faltan(P).forEach(x=>add(0,'aviso',x.t));
 if(!String(P.problema.central||'').trim())add(1,'error','Falta el problema que resuelve la iniciativa.');
 if(!num(v.benefDir))add(1,'error','Faltan los beneficiarios directos.');
 if(!String(v.situacion||'').trim())add(1,'aviso','Describe la situación actual.');
 if(k==='anf'){const nC=VC()&&VC().cotizMin?VC().cotizMin(T.id,M.region||(P.claves||{}).region):3;if(C.cot.length<nC&&!v.provUnico)add(2,'error',`Se exigen ${nC===2?'dos':'tres'} cotizaciones (o el informe de proveedor único).`);if(!C.cot.length)add(2,'error','Ingresa al menos una cotización con precio.')}
 else if(k==='f8'){if(!(v.actividades||[]).length)add(2,'error','Agrega las actividades del proyecto.');if(!String(P.objetivos.general||'').trim())add(2,'error','Falta el objetivo general.')}
 else{if(!String(v.descripcion||'').trim())add(2,'error','Falta la descripción del proyecto.');if(!num(v.cant)&&k!=='estudio')add(2,'aviso',`Indica la magnitud (${T.mag||'cantidad'}).`)}
 // Oficio Circular N° 33/2009, punto 4 letra a: hasta 30% del costo de reposición. Emergencia: menos de 30% (NIP 2026, 2.4.2.5).
 // La reposición de pavimentos, veredas y soleras no tiene ese límite (punto 4 letra b), si no cambia la capacidad ni la materialidad.
 if(k==='cons'||k==='emerg'){if(!num(v.costoRepo))add(2,'error','Falta el costo de reposición del activo, necesario para verificar el límite del 30%.');else if(k==='emerg'?C.pctRepo>=0.3:C.pctRepo>0.3)add(2,'error',`El costo (${pct(C.pctRepo)} del costo de reposición) ${k==='emerg'?'llega al 30% o más: ya no es conservación de emergencia':'supera el 30%'} y debe postularse como proyecto al SNI con recomendación del MDSF.`)}
 // 20% de equipamiento sobre las obras civiles (Oficio Circular N° 33/2009, punto 4).
 if(k==='cons'&&VC()){const q=VC().equip20(C.pa);if(q.pct>0.2)add(3,'error',q.ob>0?`El equipamiento equivale al ${pct(q.pct)} de las obras civiles. La Circular N° 33 permite hasta 20%: lo que exceda se postula aparte, como compra de activos (Subtítulo 29).`:'El presupuesto solo tiene equipamiento, sin obras civiles. En una conservación el equipamiento llega hasta 20% de las obras civiles (Circular N° 33, punto 4): esta compra se postula como activos (Subtítulo 29).')}
 if(k==='emerg'&&(v.docs||{}).decreto!=='ok'){add(5,'error','Falta el decreto de zona afectada por catástrofe, o la resolución que califica la emergencia (NIP 2026, 2.4.2.4). Sin ese documento no se puede postular como conservación de emergencia.');O[O.length-1].sigue=true}
 if(v.via==='c33'&&(k==='cons'||k==='vial')&&(v.ofertaBuena===undefined||v.ofertaBuena===''||v.ofertaBuena===null)&&!(typeof PerfilaOferta!=='undefined'&&PerfilaOferta.calc(P).definida))add(1,'aviso',`Indica cuántos ${T.unidad||'m²'} de lo existente están hoy en buen estado (0 si todo está deteriorado). Con ese dato se calcula el déficit del diagnóstico.`);
 if(k==='anf'&&accNombre(M.nombre)==='Adquisición'&&!v.accion&&(v.problemas||[]).includes('obsoleto')&&!(v.problemas||[]).includes('sinEquipo')&&(v.activoAnio||v.activoEstado))add(0,'aviso','El nombre dice "Adquisición", pero tus respuestas indican que se reemplaza un activo que ya existe. Si es así, usa "Reposición" en el nombre: en ese caso se piden además el certificado de mal estado, los costos de mantención y el compromiso de dar de baja el activo antiguo.');
 if(k==='anf'&&!num(v.arrAnual))add(2,'aviso','La Circular N° 33 pide comparar comprar con arrendar. Ingresa cuánto costaría al año arrendar un bien equivalente.');
 if(k==='estudio'){if(!String(v.tdrObjetivo||'').trim())add(2,'aviso','Falta el objetivo del estudio según los términos de referencia.');if(!lines(v.tdrProductos).length)add(2,'aviso','Faltan los productos que entregará el estudio (informes, planos, bases de datos).')}
 if(!C.monto)add(3,'error','Falta el presupuesto.');
 if(v.via==='fril'&&C.totUTM>num(v.umbralUTM))add(3,'error',`El costo total (${fmt(C.totUTM)} UTM) supera el máximo FRIL de ${fmt(num(v.umbralUTM))} UTM de tu región.`);
 {const z=v.via==='fril'&&VC()?VC().plazoFril(M.region||(P.claves||{}).region):null;if(z){if(num(v.plazo)>z.max)add(4,'error',`El plazo de ejecución de ${fmt(num(v.plazo))} meses supera el máximo de ${z.max} meses del ${z.fuente}.`);
  if(new Date().toISOString().slice(0,10)>z.cierre)add(0,'aviso',`El ${z.fuente} recibió postulaciones hasta el ${z.cierre.split('-').reverse().join('-')}. Antes de postular, confirma las fechas y las reglas del próximo llamado.`)}}
 if(v.via==='c33'&&C.totUTM>7000)add(3,'aviso','Sobre 7.000 UTM la aprobación pasa por el Consejo Regional.');
 if(v.via==='f8'){if(num(v.montoMax)&&C.solicitado>num(v.montoMax))add(3,'error',`El monto solicitado supera el máximo de la línea ($${fmt(num(v.montoMax))}).`);
  if(num(v.topeHonor)&&C.total&&C.cats.honor/C.total*100>num(v.topeHonor))add(3,'error',`Los honorarios superan el tope de ${num(v.topeHonor)}% de las bases.`);
  if(num(v.topeEquip)&&C.total&&C.cats.equip/C.total*100>num(v.topeEquip))add(3,'error',`El equipamiento supera el tope de ${num(v.topeEquip)}% de las bases.`);
  if(VC())O.push(...VC().avisos8(P,C));
  if(!C.cats.difusion&&!O.some(o=>/^Falta el ítem de difusión/.test(o.t)))add(3,'aviso','Las bases suelen exigir un ítem de difusión con los logos del Gobierno Regional.');
  const B8=VC()?VC().base8(M.region||(P.claves||{}).region,v.tip,C.solicitado,v.comunas,VC().esMuni8(v)):null,amb=B8&&B8.ambito?` para un proyecto ${B8.ambito}`:'';
  if(!B8){if(!num(v.montoMax)&&!O.some(o=>/no informan el monto de la línea/.test(o.t)))add(3,'aviso','Ingresa el monto máximo de la línea según las bases de tu región.')}
  else if(C.total){const pD=C.cats.difusion/C.total*100,pE=C.cats.equip/C.total*100,p1=x=>fmt1(x)+'%';
   if(!num(v.montoMax)&&C.solicitado>B8.max)add(3,'error',`El monto solicitado supera el máximo de $${fmt(B8.max)} de las ${B8.fuente}.`);
   if(C.solicitado<B8.min)add(3,'error',`El monto solicitado es menor que el mínimo de $${fmt(B8.min)} de las ${B8.fuente}.`);
   if(pD>B8.dif[1]+.05&&C.total>B8.difLibre)add(3,B8.difSuperable?'aviso':'error',`La difusión es ${p1(pD)} del total y el máximo${amb} es ${B8.dif[1]}%, según las ${B8.fuente}.${B8.difSuperable?' Solo se supera con el visto bueno del Gobierno Regional.':''}`);
   if(C.cats.difusion&&pD<B8.dif[0]-.05)add(3,'error',`La difusión es ${p1(pD)} del total y el mínimo${amb} es ${B8.dif[0]}%, según las ${B8.fuente}.`);
   if(!num(v.topeEquip)&&B8.equip&&pE>B8.equip+.05)add(3,'error',`El equipamiento es ${p1(pE)} del total y el máximo de la línea es ${B8.equip}%, según las ${B8.fuente}.`)}
  {const pz=VC()?VC().plazo8(M.region||(P.claves||{}).region):null,pl=num(v.plazo);if(pz&&pz.max&&pl>pz.max)add(4,'error',`El plazo de ${pl} meses supera el máximo de ${pz.max} meses de las ${pz.fuente}.`);else if(pz&&!pz.max&&pl)add(4,'aviso',`Confirma que ${pl} meses no supera el plazo máximo de las ${pz.fuente}${pz.txt?`: ${pz.txt}`:''}.`)}}
 if(['obra','cons','vial'].includes(k)&&typeof PerfilaOferta!=='undefined'){const O2=PerfilaOferta.calc(P);if(O2.aplica&&O2.modo!=='man'&&O2.v){
  if(num(v.cant)&&O2.v>=num(v.cant)&&!(CALV()&&CALV().activa(P)))add(1,'aviso',`Con los datos de hoy, lo que ya existe en el sector (${fmt(O2.v)} ${T.unidad||''}) es igual o mayor que lo que propone el proyecto (${fmt(num(v.cant))}). No es un error del formulario, pero el analista preguntará por qué se necesita más. Corrige en el catastro los recintos cerrados, en mal estado o que no son de uso público. Si aun así alcanza y lo que existe está en mal estado, elige "Lo que existe está malo o no cumple" en la pregunta "¿Qué problema resuelve el proyecto?".`);
  if(O2.estimada)add(1,'aviso',PerfilaOferta.avisoEst(O2))}}
 if(CALV()&&CALV().activa(P)&&v.ofertaBuena!==undefined&&String(v.ofertaBuena).trim()!==''&&num(v.ofertaBuena)===0){const q=CALV().filas(P).map(r=>(String(r[1]||'').match(/(\d{1,2}(?:,\d+)?)\s?%\s+(?:de\s+)?(?:l[oa]s?|los|las)?/)||[])[1]).filter(Boolean).map(num).filter(x=>x>0&&x<95);if(q.length)add(1,'aviso',`Escribiste que está malo el ${fmt1(Math.max(...q))}%, pero también que hoy no hay ningún ${T.unidad||'recinto'} en buen estado. El analista preguntará por qué se interviene todo. Anota cuánto está en buen estado o explica por qué lo demás también se debe reponer.`,1)}
 if(CALV())CALV().avisos(P).forEach(x=>{add(1,x.nivel,x.t,x.decide);if(x.fix)Object.assign(O[O.length-1],{fix:x.fix,asp:x.asp})});
 if(!(P.gantt||[]).length)add(4,'error','Falta el cronograma.');
 if(k!=='f8'&&k!=='estudio'&&!String(v.mantResp||'').trim())add(4,'aviso','Indica quién se hace cargo de la operación y mantención.');
 if(conAlts(k)&&C.total){const EA=evalAlts(P,C);if(EA){if(EA.empate)add(3,'aviso',`La alternativa 2 (${low(EA.alts[1].nombre)}) sale ${pct(EA.dif)} más barata al año, pero su costo lo estimó Avra. Como la diferencia es muy pequeña, el informe mantiene la alternativa 1, que es la de tu presupuesto, y lo explica. Para confirmarlo, escribe el costo real de la alternativa 2.`);if(EA.best===1){const pc2=puedeCambiarAlts(P);add(3,'error',`El presupuesto es de la alternativa 1 (${low(EA.alts[0].nombre)}), pero la alternativa 2 (${low(EA.alts[1].nombre)}) cuesta ${pct(EA.dif)} menos al año para la sociedad, y el informe recomienda la de menor costo. El analista no aceptará un presupuesto distinto de la solución elegida. ${pc2?'Puedes cambiarlas de lugar con el botón: el presupuesto queda con la solución más conveniente.':'Como el presupuesto viene de tu planilla, revisa los costos y la vida útil de la alternativa 2, o sube el presupuesto de esa solución.'}`,1);if(pc2)O[O.length-1].fix='altswap'}if(EA.mantEst)add(4,'aviso','La mantención anual de las alternativas se estimó en 1,5% de la inversión: ingresa el costo real en el paso de operación.')}}
 const D=docsDe(P),pend=D.filter(([key])=>estadoDocV(P,key)==='pend').length;if(pend)add(5,'aviso',`${pend===1?'Queda 1 antecedente':`Quedan ${pend} antecedentes`} por adjuntar.`);
 if(typeof PerfilaCoh!=='undefined'&&['obra','cons','vial'].includes(k))O.push(...PerfilaCoh.avisos(P,{oferta:1,terreno:3}));
 if(typeof PerfilaPpto!=='undefined')O.push(...PerfilaPpto.avisos(P,3));
 return O}

// Costo anual de operación: el que ingresó el usuario; en una compra, el de la cotización elegida por la cantidad.
function opAnualDe(P,C){const v=P.v,T=tipo(v.tip)||{};if(num(v.mantCosto)||T.kind!=='anf')return num(v.mantCosto);try{C=C||calc(P);const b=(C.cot||[])[C.best];return b?b.op*(C.cant||1):0}catch(e){return 0}}

// ---------- redacción automática ----------
function generar(P,soloVacios){
 const v=P.v,T=tipo(v.tip)||{},K=P.claves||{},M=P.meta,k=T.kind,com=K.comuna||M.comuna||'[comuna]',lug=v.lugar||'',u=T.unidad||'';
 const acc=accDe(P),exi=existeDe(P),oU=unObj(T.objeto||''),pl_=/s$/.test(String(T.objeto||'').split(' ')[0]),exT=pl_?'existentes':'existente',nx=!exi&&(v.problemas||[]).includes('inexistente');
 const put=(o,key,val)=>{if(!soloVacios||!String(o[key]??'').trim()||o[key]===0)o[key]=val};
 const PRE={situacion:v.situacion,descripcion:v.descripcion,central:P.problema.central,causas:P.problema.causas,efectos:P.problema.efectos,general:P.objetivos.general,especificos:P.objetivos.especificos};
 if(K.comuna)M.comuna=K.comuna;if(K.region)M.region=K.region;if(K.institucion)M.institucion=K.institucion;if(K.fondo)M.fuente=K.fondo;
 if(v.via==='f8'&&v.org.nombre&&!(P.edit||{})['v.org.tipo']&&VC()){const ot=VC().orgTipo(v.org.nombre);if(ot)v.org.tipo=ot}
 if(v.via==='f8'&&v.org.nombre&&!M.institucion)M.institucion=v.org.nombre;
 put(M,'nombre',k==='estudio'?`Estudio ${/^(de(l)?|sobre|para|b[aá]sico|diagn[oó]stico)\s/i.test(lug)?low(lug):lug?'de '+low(lug):'[tema del estudio]'}, ${com}`:v.via==='f8'?`${cap1(T.objeto)} ${lug?'"'+lug+'"':''}${v.org.nombre?' de '+v.org.nombre:''}, ${com}`.replace(/\s+,/,','):`${acc} ${k==='anf'?objN(T,v.cant):T.objeto}${lug?' '+lug:''}, ${com}`);
 if(v.accion&&M.nombre){const a0=accNombre(M.nombre);if(a0&&a0!==v.accion)M.nombre=v.accion+M.nombre.slice(a0.length)}
 put(M,'unidadTecnica',v.via==='f8'?(v.org.nombre||''):(K.comuna?'SECPLA, Municipalidad de '+K.comuna:''));
 // El texto no puede contradecir el tipo de intervención: si se mejora, repone o amplía algo que existe, no se dice que "no existe"; si es construcción nueva, no se habla de deterioro de lo existente.
 const ps=(v.problemas||[]).filter(x=>!(exi&&x==='inexistente')&&!(nx&&x==='deterioro')).map(x=>PROB[x]?Object.assign({},PROB[x],{c:VC()?VC().causa(x,v.via==='f8'?'f8':k==='estudio'?'estudio':exi?'existe':'',PROB[x].c):PROB[x].c,e:VC()&&VC().efecto?VC().efecto(x,T.id,PROB[x].e):PROB[x].e}):null).filter(Boolean),F8=v.via==='f8'&&VC()?VC().F8[T.id]:null;
 const ob=low(T.nombre||'');
 const dir=num(v.benefDir),ind=num(v.benefInd);
 if(v.via==='f8'){
  put(v,'situacion',`${v.org.nombre||'La organización'} desarrolla su trabajo en la comuna de ${com}. `+(ps.length?'En el territorio se observan los siguientes problemas: '+ps.map(p=>low(p.c)).join('; ')+'.':'[Describe la situación actual del territorio y de la comunidad que participa].'));
  put(P.problema,'central',F8?`${F8.central} en la comuna de ${com}${dir?`, que afecta a ${fmt(dir)} ${u==='familias'?'familias':'personas'}`:''}.`:ps.length?cap1(ps[0].c)+` en la comuna de ${com}.`:'');
  put(P.problema,'causas',ps.map(p=>p.c).join('\n'));put(P.problema,'efectos',ps.map(p=>p.e).join('\n'));completarArbol(P);
  put(P.objetivos,'general',`Promover ${{'f8-cultura':'el acceso a la cultura y las artes','f8-deporte':'la práctica regular de actividad física y deporte','f8-social':'la integración social y el bienestar','f8-ambiente':'el cuidado del medio ambiente','f8-seguridad':'la seguridad y la convivencia'}[T.id]||'la participación'} de ${dir?fmt(dir)+' ':''}${u} de la comuna de ${com}.`);
  put(P.objetivos,'especificos',{'f8-cultura':['Realizar talleres y actividades artísticas abiertas a la comunidad.','Difundir y poner en valor el patrimonio y las tradiciones locales.','Fortalecer la organización mediante la gestión cultural.'],'f8-deporte':['Implementar talleres deportivos regulares con monitores calificados.','Equipar a la organización con implementación deportiva de uso colectivo.','Realizar una actividad deportiva de cierre abierta a la comunidad.'],'f8-social':['Desarrollar talleres de encuentro y desarrollo personal.','Generar espacios de vinculación vecinal e intergeneracional.','Equipar a la organización para sus actividades.'],'f8-ambiente':['Educar a la comunidad en manejo de residuos y cuidado del entorno.','Implementar puntos de reciclaje o compostaje comunitario.','Recuperar espacios afectados por microbasurales.'],'f8-seguridad':['Instalar equipamiento de seguridad comunitaria.','Capacitar a los vecinos en prevención y respuesta.','Fortalecer la organización vecinal en seguridad.']}[T.id]?.join('\n')||'');
  put(v,'justificacion',`El proyecto responde a una necesidad identificada por la propia comunidad y se alinea con la línea de ${low(T.nombre)} del concurso del 8% del FNDR. Beneficia directamente a ${dir?fmt(dir):'[N°]'} ${u}${ind?' e indirectamente a '+fmt(ind)+' personas':''}.`);
  put(v,'difusionTxt','La difusión se realizará mediante pendones, afiches y redes sociales de la organización, incluyendo la leyenda y los logos del Gobierno Regional y del Consejo Regional, según lo exigen las bases.');
  const pl=Math.max(2,num(v.plazo)||6);
  if(!soloVacios||!(v.actividades||[]).length)v.actividades=[['Lanzamiento y convocatoria',1,'Difusión del proyecto e inscripción de participantes'],['Ejecución de talleres o actividades',2,`Sesiones periódicas entre el mes 2 y el mes ${pl-1}`],[F8?F8.cierre:'Actividad de cierre',pl,'Cierre del proyecto con la presentación de sus resultados'],['Rendición de cuentas',pl,'Rendición técnica y financiera al Gobierno Regional']];
  if(num(v.montoEst)&&T.items&&(!soloVacios||!(v.items||[]).length)){let base=num(v.montoEst);if(num(v.montoMax)&&base-num(v.aporte)>num(v.montoMax))base=num(v.montoMax)+num(v.aporte);const B8=VC()?VC().base8(M.region||K.region,v.tip,base-num(v.aporte),v.comunas,VC().esMuni8(v)):null;v.items=(B8?VC().items8(T.items,B8,base):T.items).map(([n,c,w])=>[n,c,1,Math.floor(base*w/100)])}
  if(!soloVacios||!(P.gantt||[]).length)P.gantt=ganttDe(P);
 }else{
  const inst=conArt(M.institucion)||'la institución',tema=low(lug.replace(/^(de|del|sobre|para)\s+/i,''))||'[tema del estudio]',puntos=/^(luminarias|refugios)$/.test(u);
  const mag=num(v.cant)?`${fmt(num(v.cant))} ${u}`:'';
  put(v,'situacion',k==='anf'?`Actualmente ${inst} ${v.problemas.includes('sinEquipo')?'no cuenta con '+objN(T,2):'cuenta con '+objN(T,2)+(v.activoAnio?' del año '+v.activoAnio:'')+(v.activoEstado?', en estado '+low(v.activoEstado):'')}. `+(ps.length?ps.map(p=>cap1(p.c)).join('. ')+'.':''):
   k==='estudio'?`${cap1(inst)} requiere información técnica actualizada sobre ${tema}. `+(ps.length?ps.map(p=>cap1(p.c)).join('. ')+'.':''):
   `En ${lug||'el sector'} de la comuna de ${com} `+(exi?`existe${pl_?'n':''} ${oU} que hoy presta${pl_?'n':''} servicio a la comunidad, pero ${({Mejoramiento:'cuyo estado y estándar actual no permiten un uso adecuado y seguro, por lo que se requiere su mejoramiento',Reposición:'cuyo deterioro y el término de su vida útil impiden seguir prestando el servicio en condiciones adecuadas, por lo que se requiere su reposición',Ampliación:'cuya capacidad actual no alcanza a cubrir la demanda de la población, por lo que se requiere su ampliación',Habilitación:'que no cuenta con las condiciones necesarias para prestar el servicio que la comunidad requiere, por lo que se requiere su habilitación',Normalización:'que no cumple la normativa técnica y de seguridad vigente, por lo que se requiere su normalización',Conservación:'que presenta deterioros por uso y antigüedad que requieren obras de conservación para recuperar su estándar original',Restauración:'que requiere recuperar sus valores y su capacidad de uso mediante una restauración',Reconstrucción:'que sufrió daños por una emergencia y debe reconstruirse para recuperar el servicio'})[acc]||'cuyo estado actual hace necesaria su intervención'}`.replace(pl_?/\bque (no )?(cuenta|cumple|presenta|requiere|sufrió)\b/:/^$/,(m,n,w)=>'que '+(n||'')+({cuenta:'cuentan',cumple:'cumplen',presenta:'presentan',requiere:'requieren',sufrió:'sufrieron'})[w]).replace(pl_?/y debe /:/^$/,'y deben ')+`. `:nx?`no existe${pl_?'n':''} ${oU} que atienda${pl_?'n':''} a la comunidad. `:`existe${pl_?'n':''} ${oU} que presenta${pl_?'n':''} problemas. `)+(ps.length?ps.map(p=>cap1(p.c)).join('. ')+'.':''));
  put(P.problema,'central',k==='anf'?`Insuficiente capacidad ${deInst(M.institucion||'la institución')} para prestar el servicio por ${v.problemas.includes('sinEquipo')?'la falta de '+objN(T,2):'el mal estado de sus '+objN(T,2)}.`:k==='estudio'?`Decisiones de inversión sobre ${tema} en la comuna de ${com} sin respaldo técnico suficiente.`:(exi&&({Mejoramiento:1,Ampliación:1,Normalización:1,Habilitación:1,Reposición:1})[acc]?({Mejoramiento:`Deficiente estándar y estado ${deObj(T.objeto)} ${exT} en ${lug||'el sector'}, comuna de ${com}, que limita su uso seguro y afecta a ${dir?fmt(dir)+' personas':'la comunidad'}.`,Reposición:`Deterioro ${deObj(T.objeto)} ${exT} en ${lug||'el sector'}, comuna de ${com}, que ${pl_?'cumplieron':'cumplió'} su vida útil, lo que impide prestar el servicio en condiciones seguras a ${dir?fmt(dir)+' personas':'la comunidad'}.`,Ampliación:`Capacidad insuficiente ${deObj(T.objeto)} ${exT} en ${lug||'el sector'}, comuna de ${com}, para atender la demanda de ${dir?fmt(dir)+' personas':'la comunidad'}.`,Normalización:`${cap1(laObj(T.objeto))} ${exT} en ${lug||'el sector'}, comuna de ${com}, sin cumplir la normativa técnica y de seguridad vigente, con riesgo para ${dir?fmt(dir)+' personas':'la comunidad'}.`,Habilitación:`${cap1(laObj(T.objeto))} ${exT} en ${lug||'el sector'}, comuna de ${com}, sin las condiciones para prestar el servicio que requieren ${dir?fmt(dir)+' personas':'la comunidad'}.`})[acc]:nx?`Deficiente acceso de la población de ${lug||'el sector'}, comuna de ${com}, a ${oU} en condiciones adecuadas, lo que afecta a ${dir?fmt(dir)+' personas':'la comunidad'}.`:`Deterioro ${deObj(T.objeto)}${exi?' '+exT:''} en ${lug||'el sector'}, comuna de ${com}, que limita su uso seguro y afecta a ${dir?fmt(dir)+' personas':'la comunidad'}.`));
  put(P.problema,'causas',ps.map(p=>p.c).join('\n'));put(P.problema,'efectos',ps.map(p=>p.e).join('\n'));completarArbol(P);
  put(P.objetivos,'general',k==='anf'?`Mejorar la prestación de servicios ${deInst(M.institucion||'la institución')} a la comunidad de ${com} mediante la ${acc==='Reposición'?'reposición':'adquisición'} de ${objN(T,2)}.`:k==='estudio'?`Contar con información técnica para la toma de decisiones sobre ${tema}.`:`Disponer de ${low(T.objeto)} en buen estado, con un estándar seguro y accesible, en ${lug?conArt(lug):'el sector'}, comuna de ${com}.`);
  put(P.objetivos,'especificos',(k==='anf'?['Reponer o adquirir los activos con la mejor relación costo-eficiencia según la evaluación de cotizaciones.','Reducir los costos de mantención y las interrupciones del servicio.','Asegurar la operación y mantención de los activos durante su vida útil.']:k==='estudio'?['Levantar y sistematizar la información de base.','Elaborar un diagnóstico técnico.','Proponer alternativas de solución priorizadas.']:[`${puntos?'Instalar':acc==='Conservación'?'Conservar':'Ejecutar'} ${mag&&puntos?(low(T.objeto).startsWith(u)?fmt(num(v.cant))+' '+low(T.objeto):mag+' de '+low(T.objeto)):(mag||'las obras')+' de '+low(T.objeto)} cumpliendo la normativa vigente.`,acc==='Conservación'?'Recuperar las condiciones de seguridad y accesibilidad de la infraestructura.':'Incorporar estándares de accesibilidad universal y seguridad.','Asegurar la operación y mantención con compromiso de la institución.']).join('\n'));
  put(v,'descripcion',k==='anf'?`Se ${acc==='Reposición'?(num(v.cant)===1?'repondrá':'repondrán'):(num(v.cant)===1?'adquirirá':'adquirirán')} ${cantA(T,v.cant)} de acuerdo con las especificaciones técnicas adjuntas. La compra se realizará a través del sistema de compras públicas (Mercado Público), eligiendo la alternativa de menor costo durante su vida útil entre las cotizaciones evaluadas.`:
   k==='estudio'?`El estudio se ejecutará en ${num(v.cant)||'[N°]'} meses mediante una consultoría, con las etapas de diagnóstico, análisis de alternativas y propuesta final, según los términos de referencia.`:
   `El proyecto contempla ${/ión$/.test(acc)?'la':'el'} ${low(acc)} ${exi?deObj(T.objeto)+' '+exT:'de '+oU}${mag?(puntos?(low(T.objeto).startsWith(u)?` (${mag})`:', con '+mag):' en una superficie de '+mag)+(lug?',':''):''}${lug?' en '+lug:''}, comuna de ${com}. Incluye: ${(!P.pptoDet&&(v.partidas||[]).length&&v.partidas.length<=12?v.partidas:(T.partidas||[])).map(p=>low(String(p[0]||'').replace(/\s*\(.*\)$/,''))).filter(Boolean).join('; ')}.`+(k==='cons'||k==='vial'||k==='emerg'?' Las obras no modifican la capacidad, la materialidad principal ni la geometría del activo.':''));
  put(v,'justificacion',`La iniciativa resuelve el problema identificado y beneficia directamente a ${dir?fmt(dir):'[N°]'} personas${ind?' e indirectamente a '+fmt(ind):''}. `+(v.via==='fril'?'Corresponde a una obra de menor escala que no requiere recomendación del MDSF, de acuerdo con el instructivo FRIL regional.':k==='anf'?'Corresponde a la adquisición de activos no financieros que no forman parte de un proyecto de inversión, según la Circular N° 33.':k==='estudio'?'Corresponde a un estudio propio del giro de la institución, según la Circular N° 33.':k==='vial'?'Corresponde a la reposición de pavimentos existentes, que la Circular N° 33 (punto 4, letra b) considera conservación mientras no cambie la capacidad ni la materialidad de la vía.':k==='emerg'?'Corresponde a una conservación de emergencia: repara los daños de un evento sin reponer el inmueble completo, con un costo menor al 30% del costo de reposición (NIP 2026, 2.4.2.5).':'Corresponde a una conservación de infraestructura pública, cuyo costo no puede superar el 30% del costo de reposición del activo según la Circular N° 33.'));
  if(k!=='anf'&&k!=='estudio')put(v,'terrenoTxt',PTM(P)?PTM(P).textoTerreno(P):`${v.terreno==='comodato'?'El terreno está entregado en comodato o concesión a la institución':v.terreno==='bnup'?'Las obras se emplazan en un bien nacional de uso público':'El terreno es de propiedad de la institución'}${v.direccion?', ubicado en '+v.direccion:''}.`);
  put(v,'mantResp',k==='estudio'?'':(M.institucion||(K.comuna?'Municipalidad de '+K.comuna:'')));
  const opA=opAnualDe(P);
  put(v,'mantTxt',k==='estudio'?'':`${cap1(conArt(v.mantResp||M.institucion))||'La institución'} se compromete a financiar la operación y mantención${opA?', estimada en $'+fmt(opA)+' al año':''}, mediante certificado firmado.`);
  if(num(v.montoEst)&&T.partidas&&(!soloVacios||!(v.partidas||[]).length)){const gg=k==='estudio'?0:num(v.gg)/100,cd=k==='estudio'?num(v.montoEst):num(v.montoEst)/1.19/(1+gg);v.partidas=T.partidas.map(([n,w])=>[n,'gl',1,Math.round(cd*w/100)]);const sc=v.partidas.reduce((x,r)=>x+r[3],0),L=v.partidas[v.partidas.length-1];if(L)L[3]+=Math.round(cd)-sc}
  if(k==='anf'&&(!(v.cotiz||[]).length))v.cotiz=[['',0,num(v.vida)||T.vida||8,0],['',0,num(v.vida)||T.vida||8,0],['',0,num(v.vida)||T.vida||8,0]];
  const pl=Math.max(1,plazoDe(v,k)||4);
  if(!soloVacios||!(P.gantt||[]).length)P.gantt=ganttDe(P);
 }
 if(T.id==='c33-alarmas'){const pa=(o,key,val)=>{if(!soloVacios||!String(PRE[key]||'').trim())o[key]=val};const cen=num(v.cant),viv=cen*8,sec=lug||'los sectores beneficiados';
  pa(v,'situacion',`En ${sec}, comuna de ${com}, los vecinos no cuentan con un sistema de alerta comunitaria que les permita avisar en forma inmediata ante un delito o una emergencia. Las encuestas de seguridad muestran una alta percepción de aumento de la delincuencia y de exposición al delito, y los vecinos han solicitado la instalación de alarmas como una de las medidas prioritarias para mejorar la seguridad del barrio.`);
  pa(P.problema,'central',`Alta sensación de inseguridad en la población de ${sec}, comuna de ${com}, por la falta de medios de alerta y coordinación vecinal ante delitos e incivilidades.`);
  pa(P.problema,'causas',['Viviendas sin sistema de alarma comunitaria ni medio de alerta inmediata','Baja dotación policial y vigilancia discontinua en un territorio extenso','Espacios públicos con iluminación deficiente y poca vigilancia natural','Organización vecinal en seguridad débil o sin herramientas'].join('\n'));
  pa(P.problema,'efectos',['Mayor percepción de temor y menor uso del espacio público','Respuesta tardía ante delitos y emergencias','Desconfianza entre vecinos y hacia las instituciones','Disminución de la calidad de vida de las familias'].join('\n'));
  pa(P.objetivos,'general',`Disminuir la sensación de inseguridad de la población de ${sec}, comuna de ${com}, mediante un sistema de alarmas comunitarias que permita la alerta temprana y la coordinación entre vecinos.`);
  pa(P.objetivos,'especificos',[`Instalar ${cen?fmt(cen)+' ':''}centrales de alarma comunitaria con cobertura para ${viv?'hasta '+fmt(viv)+' ':''}viviendas.`,'Entregar a cada vivienda los medios de activación (control remoto y activación por celular).','Capacitar a los vecinos en el uso del sistema y en protocolos de prevención y coordinación con Seguridad Municipal y Carabineros.'].join('\n'));
  pa(v,'descripcion',`Se adquirirán e instalarán ${cen?fmt(cen)+' ':''}centrales de alarma comunitaria, cada una con gabinete antivandálico, sirena, baliza estroboscópica, receptor inalámbrico de 120 a 140 metros de alcance y módulo GSM con tarjeta SIM para el envío de mensajes de texto a los usuarios inscritos. Se considera una central cada 8 viviendas (la recomendación técnica es un máximo de 10), por lo que el sistema cubre ${viv?'hasta '+fmt(viv)+' viviendas':'las viviendas del catastro'}. Cada vivienda recibe controles remotos de activación y puede activar la alarma desde su teléfono celular. La compra se realizará mediante licitación en Mercado Público, eligiendo la alternativa de menor costo anual equivalente.`);
 }
 v.generado=true;return P}

// ---------- documento Word ----------
function doc(E){
 const {D,X,H1,H2,P_,R,T:TB,CAP,FIG,PEND,LI,LIS,txt,PP,bold,cap4,ganttT,FOTOS,W,AZ,X3,P,M,com}=E;
 const {Paragraph,AlignmentType,TableOfContents,BorderStyle}=D;
 const v=P.v,C=calc(P),Tp=C.T||{},k=Tp.kind,V=VIAS[v.via],$=x=>'$'+fmt(x);
 const reg=(M.region||'').replace(/^Región\s+(de\s+)?/i,'');
 const PF=(typeof PerfilaProf!=='undefined'?PerfilaProf:(typeof require!=='undefined'?require('./prof.js'):null)),K=P.claves||{};
 const TR=(typeof PerfilaTerr!=='undefined'?PerfilaTerr:(typeof require!=='undefined'?require('./territorio.js'):null));
 const BIP=typeof PerfilaCoh!=='undefined'?PerfilaCoh.bip(M.idi):M.idi;
 const SEC={'f8-cultura':'Cultura y patrimonio','f8-deporte':'Deporte','f8-seguridad':'Seguridad pública'};
 const cB=(C.cot||[])[C.best],cO=(C.cot||[]).filter((c,i)=>i!==C.best&&c.precio).sort((a,b)=>(C.igual?a.vac-b.vac:a.cae-b.cae))[0];
 const S={tema:PF?PF.temaDe(v.tip,Tp.nombre,SEC[v.tip]||''):'general',com,reg,nombre:M.nombre||Tp.nombre,lugar:v.lugar,direccion:v.direccion,terreno:v.terreno,erd:K.erd,pladeco:K.pladeco,pladecoAnio:K.pladecoAnio,pladecoImg:K.pladecoImg,pladecoDoc:K.pladecoDoc,tip:v.tip,erdCat:TR?TR.erdDe(reg||M.region):null,fuentes:TR?TR.ficha(X3,K.uvN?[{dato:'Unidades vecinales de la comuna',valor:String(K.uvN),fuente:TR.UVF,anio:'2026'}]:[]):[],ev:P.ev||{},ofe:typeof PerfilaOferta!=='undefined'?PerfilaOferta.calc(P):null,uvSel:K.uvInfo||[],uvN:K.uvN||0,equip:(TR&&X3&&X3.uv&&X3.uv.D&&TR.equipUV)?TR.equipUV(X3.c0,X3.uv.D,K.uv||[]):null,catVial:K.catVial,anchoLO:K.anchoLO,calzada:K.calzada,acera:K.acera,
  accion:accDe(P),existe:existeDe(P),objeto:low(Tp.objeto||''),unidad:Tp.unidad,unidadTxt:k==='anf'?cantA(Tp,v.cant).replace(/^[\d.]+\s/,''):'',via:v.via,kind:k,cant:num(v.cant),benefInd:num(v.benefInd),nadaExiste:!num(v.ofertaBuena)&&conAlts(k)&&accDe(P)==='Construcción',X3,pobComuna:X3&&X3.com?X3.com.pob:0,uvInfo:(P.claves&&P.claves.uvInfo)||[],pobAfect:((P.claves&&P.claves.uvInfo)||[]).reduce((x,u)=>x+(+u.p||0),0)||num(v.benefDir)||num(v.benefInd),pobObj:num(v.benefDir),benefDir:num(v.benefDir),
  inst:v.via==='f8'?(v.org.nombre||M.institucion):M.institucion,bip:BIP,sinBip:!BIP&&v.via!=='c33',fecha:M.fecha,mantResp:v.mantResp||M.institucion,opAnual:opAnualDe(P,C),fondo:V.largo,
  alt:k==='anf'&&cB?(cB.prov||'la cotización de menor costo'):'',difPct:k==='anf'&&cB&&cO?(C.igual?(cB.vac-cO.vac)/cO.vac:(cB.cae-cO.cae)/cO.cae):null,
  ea:(()=>{try{return conAlts(k)?evalAlts(P,C):null}catch(e){return null}})(),monto:C.total||C.monto,utmTot:C.totUTM,tope:num(v.umbralUTM),problema:P.problema&&P.problema.central,
  causa:k==='anf'?((v.problemas||[]).includes('sinEquipo')?'la falta de los activos necesarios para prestar el servicio':'el mal estado de los activos con que hoy se presta el servicio'):existeDe(P)?'el deterioro y el estándar insuficiente de la infraestructura existente':'la falta de infraestructura adecuada en el sector'};
 S.sinLuz=typeof PerfilaCoh!=='undefined'&&!PerfilaCoh.conLuz(P);S.deCal=!!(CALV()&&CALV().solo(P)&&CALV().filas(P).length);if(S.deCal)S.aspCal=CALV().aspectos(P);
 {const VT=VC()&&VC().TEMAS;if(VT){if(VT[v.tip])S.temaTxt=VT[v.tip];else if(k==='estudio')S.temaTxt=VT.estudio}}
 // El catastro automático (DEIS/MINEDUC) solo es la oferta del mismo servicio en salud y educación; en deporte, plazas, vialidad, etc. no aplica (pedido de Gonzalo, 15-dic).
 if(/^(general|comunitario)$/.test(S.tema)&&/\b(cesfam|cecosf|posta|postas|sapu|sar|cosam|consultorio|hospital|centro de salud)\b/i.test(String(M.nombre||'')))S.tema='salud';// conservación o equipamiento de un recinto de salud (C33/FRIL)
 if(VC()&&/^(general|comunitario)$/.test(S.tema)&&(k==='cons'||k==='emerg'||v.tip==='fril-conserva'))S.temaTxt=VC().TEMAS.conserva;
 if(!/^(salud|educacion)$/.test(S.tema||''))S.equip=null;
 if(S.equip&&TR&&TR.equipFicha)S.fuentes=(S.fuentes||[]).concat(TR.equipFicha(S.equip));
 if(S.tema==='salud'){const SA=typeof PerfilaSalud!=='undefined'?PerfilaSalud:(typeof require!=='undefined'?require('./salud.js'):null);if(SA)S.fuentes=(S.fuentes||[]).concat(SA.ficha(X3))}
 [(/metropolitana/i.test(reg||'')?'GOBIERNO REGIONAL METROPOLITANO DE SANTIAGO':'GOBIERNO REGIONAL'+(reg?' DE '+reg.toUpperCase():'')),(v.via==='f8'?(v.org.nombre||M.institucion||''):(M.institucion||'')).toUpperCase()].filter(Boolean).forEach((t,i)=>X.push(new Paragraph({spacing:{before:i?0:200,after:0},children:[R(t,{size:15,bold:true,color:'808080'})]})));
 X.push(new Paragraph({spacing:{before:3000},alignment:AlignmentType.CENTER,children:[R(V.doc,{bold:true,size:20,color:'808080'})]}));
 X.push(new Paragraph({spacing:{before:240},alignment:AlignmentType.CENTER,children:[R(String(M.nombre||Tp.nombre||'Iniciativa').toUpperCase(),{bold:true,size:24,color:AZ})]}));
 X.push(new Paragraph({spacing:{before:300},alignment:AlignmentType.CENTER,children:[R('COMUNA DE '+String(com).toUpperCase(),{bold:true,size:22,color:AZ})]}));
 X.push(new Paragraph({spacing:{before:240},alignment:AlignmentType.CENTER,children:[R(V.largo.toUpperCase(),{bold:true,size:18,color:AZ})]}));
 X.push(new Paragraph({spacing:{before:2400},alignment:AlignmentType.CENTER,children:[R(com+', '+(M.fecha||'[mes y año]'))]}));
 X.push(new Paragraph({pageBreakBefore:true,spacing:{after:240},border:{bottom:{style:BorderStyle.SINGLE,size:8,color:AZ,space:4}},children:[R('ÍNDICE',{bold:true})]}));
 X.push(new TableOfContents('Índice',{hyperlink:true,headingStyleRange:'1-2'}));
 X.push(new Paragraph({pageBreakBefore:true,children:[]}));
 // Tablas de respaldo de la vía (las declara viascfg.js)
 const RS=RSP(),TR_=(ks,o)=>RS?RS.word(Object.assign({},E,{T:TB,bold}),P,ks,o):[];
 // 1. Identificación
 X.push(H1('Identificación de la iniciativa'));
 const idRows=[['Nombre',M.nombre||'[por definir]'],['Fuente de financiamiento',V.largo],['Categoría',Tp.nombre||''],['Comuna y región',com+(reg?', Región '+reg:'')],
  v.via==='f8'?['Organización postulante',(v.org.nombre||'[completar]')+(v.org.rut?' · RUT '+v.org.rut:'')]:['Institución responsable',M.institucion||'[completar]'],
  v.via==='f8'?[v.org.antig?'Tipo de organización y antigüedad':'Tipo de organización',(v.org.tipo||'')+(v.org.antig?' · '+v.org.antig+' años':'')]:['Unidad técnica',M.unidadTecnica||'[completar]'],
  [k==='anf'?'Unidad que usará los activos':k==='estudio'?'Tema':v.via==='f8'?'Nombre o lugar':'Localización',PTM(P)?[v.lugar,PTM(P).lista(P).length+' recintos, detallados en la tabla siguiente'].filter(Boolean).join('. '):(k==='estudio'?cap1(String(v.lugar||'').replace(/^(de|del|sobre|para)\s+/i,'')):v.lugar||'')+(v.direccion?' · '+v.direccion:'')||'[completar]'],[v.via==='f8'?'Monto solicitado':'Costo total',$(C.monto)+(v.via!=='f8'?' ('+fmt1(C.totUTM)+' UTM)':'')],['Plazo de ejecución',(plazoDe(v,k)||'[N°]')+' meses']].concat(v.via==='f8'?[]:[['Código IDI',BIP||'Por asignar']]);
 X.push(TB(['Campo','Detalle'],idRows,[2838,6000],{num:false}));X.push(CAP('Identificación de la iniciativa','elaboración propia'));if(PTM(P))X.push(...PTM(P).tablaWord(E,P));
 X.push(P_(V.resumen));
 if(PF&&k!=='f8')X.push(...PF.proceso(E,S));
 // 2. Antecedentes del territorio
 X.push(H1('Antecedentes del territorio'));{const G2=(typeof PerfilaG2!=='undefined'?PerfilaG2:(typeof require!=='undefined'?require('./gen2.js'):null));const FUG=G2&&G2.mkFUG?G2.mkFUG(E):(()=>[]);cap4(k=>FUG(k),{sinGestion:k==='f8'});}
 if(S.tema==='salud'){const SA=typeof PerfilaSalud!=='undefined'?PerfilaSalud:(typeof require!=='undefined'?require('./salud.js'):null);if(SA&&X3&&X3.sal&&(X3.sal.ins||X3.sal.urg.length||X3.sal.ssi)){X.push(H1('Antecedentes sanitarios'));X.push(...SA.capitulo(E,X3,com,{breve:true}))}}
 // Fundamentación
 if(PF){X.push(H1('Fundamentación de la iniciativa'));X.push(...PF.marcoConceptual(E,S));X.push(...PF.coherencia(E,S));if(TR&&k!=='f8')X.push(...TR.erdSeccion(E,S));X.push(...PF.marcoNormativo(E,S));X.push(...PF.clasificacionVial(E,S))}
 // 3. Diagnóstico
 X.push(H1('Diagnóstico'));
 // Los textos que hablan de la oferta siguen el modo de cálculo activo y el origen del dato (oferta.js).
 const ofe=(t,aclara)=>S.ofe&&S.ofe.definida?PerfilaOferta.coherente(t,S.ofe,aclara):t;
 X.push(H2('Situación actual'));X.push(...txt(ofe(v.situacion),'situación actual'));X.push(...TR_('exist'));
 X.push(H2('Problema'));X.push(...txt(P.problema.central,'problema central'));
 {const DT=P.problema.det||{},Ls=x=>String(x||'').split('\n').map(z=>z.trim()).filter(Boolean),LC=campo=>Ls(P.problema[campo]).filter(l=>!(campo==='causas'?/^(efectos?|árbol|arbol|fines?|objetivos?)\b/i:/^(causas?|árbol|arbol|objetivos?)\b/i).test(l)).map(l=>{const z=l.replace(/^[-•*]\s*/,'').replace(/([^.])\.$/,'$1').replace(/^(efectos?|causas?)\s+(directos?|indirectos?|directas?|indirectas?)\s*:\s*/i,'');return z.charAt(0).toUpperCase()+z.slice(1)}),CE=(campo,tc,lbl)=>{const ls=LC(campo),hay=ls.some(l=>(DT[tc]||[]).some(x=>PerfilaLimpio.mismaLinea(x.t,l)));if(!hay)return LIS(ls.join('\n'),lbl);return ls.map(l=>{const dd=(DT[tc]||[]).find(x=>PerfilaLimpio.mismaLinea(x.t,l));return dd?P_([R(l.replace(/\.+$/,'')+'. ',{bold:true}),ofe(String(dd.d||''))]):P_([R(l,{bold:true})])})};
 X.push(P_(LC('causas').some(l=>(DT.c||[]).some(x=>PerfilaLimpio.mismaLinea(x.t,l)))?'El problema se origina en las siguientes causas, que se describen con los antecedentes que las respaldan:':'Sus principales causas son:'));X.push(...CE('causas','c','causas del problema'));
 X.push(P_(LC('efectos').some(l=>(DT.e||[]).some(x=>PerfilaLimpio.mismaLinea(x.t,l)))?'A su vez, el problema produce los siguientes efectos sobre la población:':'Sus principales efectos son:'));X.push(...CE('efectos','e','efectos del problema'));if(v.via!=='f8')X.push(...FIG('arbol'));}
 if(PF){X.push(...PF.poblacion(E,S));if(k!=='f8')X.push(...PF.evolucion(E,S));}if(TR){X.push(...TR.vulnSeccion(E,S));X.push(...TR.uvSeccion(E,S));X.push(...TR.evSeccion(E,S));X.push(...TR.fuentesSeccion(E,S))}
 else{X.push(H2('Beneficiarios'));
 X.push(TB(['Beneficiarios','Cantidad','Descripción'],[['Directos',fmt(num(v.benefDir)),Tp.unidad&&v.via==='f8'?Tp.unidad:'personas que usan directamente la obra o el servicio'],['Indirectos',fmt(num(v.benefInd)),'población del área de influencia']],[2400,1800,4638]));X.push(CAP('Beneficiarios de la iniciativa','elaboración propia'));}
 {const su=(K.uvInfo||[]).reduce((a,x)=>a+(+(x&&x.p)||0),0);if(k!=='f8')X.push(P_(`Los beneficiarios directos corresponden a ${su&&Math.abs(su-num(v.benefDir))<=su*0.005?'la población del área de influencia marcada en el mapa, según el Censo 2024 (INE)':k==='estudio'?'la población cuyo problema aborda el estudio':'la población que usará directamente la obra o el servicio'}${num(v.benefInd)?' y los indirectos a la población de la comuna (INE, Censo 2024)':''}.`))}
 if(String(v.benefJust||'').trim())X.push(H2('Fundamento del área de influencia y de los beneficiarios'),...txt(ofe(v.benefJust),'fundamento de los beneficiarios'));
 if(['obra','cons','vial'].includes(k))X.push(...ofertaDemanda(E,P,Tp,k));
 X.push(H2('Justificación'));X.push(...txt(ofe(v.justificacion,1),'justificación'));
 if(PF){X.push(...PF.beneficios(E,S));if(k!=='f8'&&k!=='estudio'&&k!=='emerg')X.push(...PF.optimizacion(E,S))}
 // 4. Objetivos y descripción
 X.push(H1('Objetivos y descripción'));
 X.push(H2('Objetivo general'));X.push(...txt(P.objetivos.general,'objetivo general'));
 X.push(H2('Objetivos específicos'));X.push(...LIS(P.objetivos.especificos,'objetivos específicos'));if(v.via!=='f8')X.push(...FIG('objetivos'));
 if(v.via==='f8'){if(String(v.descripcion||'').trim())X.push(H2('Descripción del proyecto'),...txt(v.descripcion,'descripción'));
  X.push(H2('Actividades'));
  X.push((v.actividades||[]).length?TB(['Actividad','Mes','Descripción'],v.actividades.map(a=>[String(a[0]||''),String(a[1]||''),String(a[2]||'')]),[3000,900,4938],{num:false}):PEND('actividades del proyecto'));if((v.actividades||[]).length)X.push(CAP('Actividades','elaboración propia'));
  X.push(H2('Difusión'));X.push(...txt(v.difusionTxt,'plan de difusión'))}
 else{X.push(H2(k==='anf'?'Descripción de la adquisición':k==='estudio'?'Descripción del estudio':'Descripción de las obras'));X.push(...txt(v.descripcion,'descripción'));
  if(num(v.cant)&&k!=='estudio')X.push(P_(`Magnitud: ${k==='anf'?cantA(Tp,v.cant):fmt(num(v.cant))+' '+(Tp.unidad||'')}.`));
  if(k==='estudio'){X.push(H2('Términos de referencia'));X.push(...txt(v.tdrObjetivo,'objetivo del estudio según los términos de referencia'));X.push(...LIS(v.tdrProductos,'productos esperados'))}
  if(k!=='anf'&&k!=='estudio'){X.push(H2('Localización y terreno'));X.push(...txt(v.terrenoTxt,'localización y situación del terreno'));if(PTM(P))X.push(...PTM(P).tablaWord(E,P,'Localización y situación de los terrenos'));X.push(...FIG('ubic'));if(FOTOS)X.push(...FOTOS())}}
 // 5. Evaluación
 if(k==='anf'){X.push(H1('Evaluación de alternativas de compra'));
  X.push(P_(`Se comparan las cotizaciones recibidas con el ${C.igual?'Valor Actual de Costos (VAC), porque todas tienen la misma vida útil':'Costo Anual Equivalente (CAE), porque las vidas útiles difieren'}, a la tasa social de descuento de ${pct(TSD)}, considerando el precio de compra y el costo anual de operación y mantención${C.cant>1?` de las ${fmt(C.cant)} unidades`:''}, a precios sociales. Se elige la alternativa de menor ${C.igual?'VAC':'CAE'}.`));
  if(PF)X.push(...PF.indicadores(E,false));
  if(C.cot.length){X.push(TB(['Proveedor','Precio unitario ($)','Vida útil (años)','O&M anual por unidad ($)','VAC social ($)','CAE social ($)'],C.cot.map((c,i)=>{const r=[(c.prov||'Proveedor '+(i+1))+(i===C.best?' (elegida)':''),fmt(c.precio),String(c.vida),fmt(c.op),fmt(c.vac),fmt(c.cae)];return i===C.best?bold(r):r}),[2238,1400,1100,1400,1350,1350]));X.push(CAP('Evaluación de cotizaciones','cotizaciones de los proveedores y elaboración propia'));
   const ar=num(v.arrAnual)*C.cant/1.19,cs=(C.cot[C.best]||{}).cae;
   if(ar&&cs)X.push(P_(`Además se comparó la compra con el arriendo, como pide la Circular N° 33. Arrendar ${C.cant>1?`${fmt(C.cant)} unidades equivalentes`:'un bien equivalente'} cuesta ${$(ar)} al año a precio social, frente a un CAE de ${$(cs)} de la alternativa de compra elegida, que incluye su operación y mantención. ${cs<=ar?`Comprar cuesta ${pct((ar-cs)/ar)} menos al año y deja el activo en el patrimonio de la institución, por lo que se opta por la compra.`:'El arriendo tiene un costo anual menor: la compra se justifica por la disponibilidad permanente del bien.'}`))}
  else X.push(PEND('cotizaciones de los proveedores'));
  if(v.provUnico)X.push(P_('Existe un único proveedor del bien, lo que se acredita con el informe firmado por el jefe de servicio o el alcalde.'))}
 if(k==='vial'){X.push(H1('Pertinencia de la conservación'));
  X.push(P_('De acuerdo con el Oficio Circular N° 33 de 2009 del Ministerio de Hacienda (punto 4, letra b), la reposición de pavimentos y de sus obras anexas, como veredas y soleras, es conservación mientras no cambie la capacidad ni la materialidad de la vía ni modifique en forma significativa su geometría. Este tipo de obra no está sujeta al límite del 30% del costo de reposición. El proyecto repone los pavimentos en el mismo trazado y con el mismo uso.'));
  if(v.activoAnio)X.push(P_(`El pavimento fue construido en ${v.activoAnio}${v.activoEstado?' y su estado actual es '+low(v.activoEstado):''}.`))}
 if(k==='cons'||k==='emerg'){X.push(H1('Pertinencia de la conservación'));
  X.push(P_(k==='emerg'?'De acuerdo con las Normas, Instrucciones y Procedimientos de Inversión Pública 2026 (2.4.2.5), los daños de una emergencia se reparan como conservación de emergencia cuando el costo es menor al 30% del costo de reposición del inmueble. Desde ese porcentaje, o si se repone la totalidad de la infraestructura, la iniciativa debe postularse como proyecto al Sistema Nacional de Inversiones.':'De acuerdo con el Oficio Circular N° 33 de 2009 del Ministerio de Hacienda (punto 4, letra a), el costo de la conservación no puede superar el 30% del costo total de reponer el activo. Si lo supera, la iniciativa debe postularse como proyecto al Sistema Nacional de Inversiones.'));
  X.push(TB(['Concepto','Valor'],[['Costo total de la conservación',$(C.total)],['Costo de reposición del activo',num(v.costoRepo)?$(num(v.costoRepo)):'[completar]'],['Porcentaje',C.pctRepo?pct(C.pctRepo):'–'],['Límite',k==='emerg'?'menos de 30%':'30%']],[5838,3000]));X.push(CAP('Verificación del límite de conservación','elaboración propia'));
  if(v.activoAnio)X.push(P_(`El inmueble fue construido en ${v.activoAnio}${v.activoEstado?' y su estado actual es '+low(v.activoEstado):''}.`))}
 if(conAlts(k)&&C.total){const EA=evalAlts(P,C);if(EA){const A=EA.alts,b=A[EA.best],o=A[1-EA.best],ben=EA.benef;
  X.push(H1('Análisis y evaluación de alternativas'));
  X.push(P_(`Se identificaron dos alternativas técnicas que resuelven el mismo problema y entregan el mismo servicio${ben?' a los '+fmt(ben)+' beneficiarios directos':''}. Como los beneficios son iguales, se comparan por costo-eficiencia, con el Valor Actual de Costos (VAC) y el Costo Anual Equivalente (CAE) a precios sociales, en un horizonte de ${EA.H} años y con la tasa social de descuento de ${pct(EA.r)}, según la metodología del Ministerio de Desarrollo Social y Familia. ${EA.empate?'Se elige la alternativa de menor CAE cuando la diferencia es concluyente.':'Se elige la alternativa de menor CAE.'}`));
  X.push(H2('Descripción de las alternativas'));
  A.forEach(a=>{X.push(P_(`Alternativa ${a.i+1}: ${a.nombre}.`+(a.desc?' '+a.desc.replace(/\.?$/,'.'):'')+` Inversión de ${$(a.inv)} (IVA incluido), vida útil de la obra de ${a.vida} años y mantención anual de ${$(a.mant)}.`+(a.i===0?' Corresponde al presupuesto de esta postulación.':'')+(a.supuesto?' Supuesto: '+a.supuesto+'.':'')))});
  X.push(H2('Conversión a precios sociales'));
  X.push(P_(`La inversión se lleva a precios sociales con los factores de la planilla de corrección a precios sociales del MDSF (obras civiles ${String(Math.round(A[0].obS/A[0].ob*10000)/10000).replace('.',',')}${A[0].em?'; equipamiento '+String(Math.round(A[0].emS/A[0].em*10000)/10000).replace('.',','):''}), que descuentan el IVA, el arancel y corrigen la mano de obra. La mantención se registra sin IVA. Las obras se reponen al término de su vida útil cuando esta es menor que el horizonte, y al año ${EA.H} se descuenta el valor residual calculado como el valor actual de los CAE de los años de vida que le quedan a cada activo.`));
  X.push(TB(['Concepto','Alternativa 1','Alternativa 2'],[['Inversión a precio de mercado ($)',fmt(A[0].inv),fmt(A[1].inv)],['Obras civiles a precio social ($)',fmt(A[0].obS),fmt(A[1].obS)],['Equipamiento a precio social ($)',fmt(A[0].emS),fmt(A[1].emS)],['Mantención anual a precio de mercado ($)',fmt(A[0].mant),fmt(A[1].mant)],['Mantención anual a precio social ($)',fmt(A[0].mtS),fmt(A[1].mtS)],['Vida útil de la obra (años)',String(A[0].vida),String(A[1].vida)],...(A[0].emS||A[1].emS?[['Vida útil del equipamiento (años)','15','15']]:[]),['Valor residual al año '+EA.H+' ($)',fmt(A[0].VR),fmt(A[1].VR)]],[4438,2200,2200]));
  X.push(CAP('Costos de las alternativas a precios sociales','planilla PCPS MDSF 2026, elaboración propia'));
  X.push(H2('Flujo de costos'));
  X.push(TB(['Año','Factor de descuento','Alt. 1 flujo ($)','Alt. 1 valor actual ($)','Alt. 2 flujo ($)','Alt. 2 valor actual ($)'],A[0].flujo.map((f,t)=>{const g=A[1].flujo[t];return [String(t),String(Math.round(f.fd*10000)/10000).replace('.',','),fmt(f.f),fmt(f.va),fmt(g.f),fmt(g.va)]}).concat([bold(['VAC','',  '',fmt(A[0].vac),'',fmt(A[1].vac)])]),[700,1300,1700,1700,1700,1738]));
  X.push(CAP('Flujo de costos a precios sociales por alternativa','elaboración propia. Año 0: inversión; años 1 a '+EA.H+': mantención y reposiciones; año '+EA.H+': se descuenta el valor residual'));
  X.push(H2('Indicadores y selección'));
  X.push(TB(['Indicador','Alternativa 1','Alternativa 2'],[['VAC ($)',fmt(A[0].vac),fmt(A[1].vac)],['CAE ($/año)',fmt(A[0].cae),fmt(A[1].cae)],['Beneficiarios directos',fmt(ben),fmt(ben)],['CAE por beneficiario ($/año)',ben?fmt(A[0].caeB):'–',ben?fmt(A[1].caeB):'–'],bold(['Seleccionada',EA.best===0?'Sí':'No',EA.best===1?'Sí':'No'])],[4438,2200,2200]));
  X.push(CAP('Indicadores de costo-eficiencia','planilla oficial Cálculo de Indicadores VAC-CAE, elaboración propia'));
  if(EA.empate)X.push(P_(fraseEmpate(EA)));else X.push(P_(`La alternativa ${b.i+1}${/^\s*alternativa\s*\d+\s*$/i.test(b.nombre||'')?'':' ('+low(b.nombre)+')'} tiene el menor costo anual equivalente: ${$(b.cae)} al año${ben?', equivalente a '+$(b.caeB)+' por beneficiario':''}, ${pct(EA.dif)} menos que la alternativa ${o.i+1}. `+(b.inv>o.inv?`Aunque su inversión inicial es mayor, lo compensan su menor mantención y su mayor vida útil.`:b.mant>o.mant?`Su menor inversión compensa su mayor costo de mantención.`:`Tiene menor inversión y menor mantención.`)+` Por lo tanto, se recomienda la alternativa ${b.i+1}.`));
  if(String(v.altJust||'').trim()){X.push(H2('Fundamento de la elección entre alternativas'));X.push(...txt(v.altJust,'justificación de la alternativa'))}
  if(EA.mantEst)X.push(P_('La mantención anual considerada corresponde al 1,5% de la inversión, valor de referencia para obras de este tipo [DATO PENDIENTE: costo anual de mantención municipal].'));
  X.push(P_('El detalle del cálculo se adjunta en la planilla oficial "Cálculo de Indicadores VAC-CAE", con una hoja por alternativa.'))}}
 if(PF&&(k==='anf'&&cB&&cB.precio||k==='obra'||k==='cons'||k==='vial'))X.push(...PF.justificacion(E,S));
 // 6. Presupuesto
 const utmTxt=(P.edit||{})['v.utm']?'$'+fmt(C.utm)+', valor indicado por el formulador':(v.utmMes?mesTxt(v.utmMes)+', ':'')+'$'+fmt(C.utm)+(v.utmFuente?', '+v.utmFuente.replace(/, vía.*/,''):'');
 X.push(H1('Presupuesto'));
 if(k==='f8'){const nom={equip:'Equipamiento',gestion:'Gestión y producción',honor:'Honorarios',difusion:'Difusión'};
  X.push(C.it.length?TB(['Ítem','Categoría','Cantidad','Precio unitario ($)','Total ($)'],C.it.map(r=>[r.item,nom[r.cat]||r.cat,fmt(r.cant),fmt(r.pu),fmt(r.tot)]).concat([bold(['Total','','','',fmt(C.total)])]),[3338,1700,900,1450,1450]):PEND('presupuesto por ítem'));X.push(CAP('Presupuesto detallado',(v.docs||{}).cotiz==='ok'?'cotizaciones adjuntas':'elaboración propia'));
  X.push(TB(['Categoría','Monto ($)','%'],Object.entries(C.cats).map(([c,m])=>[nom[c]||c,fmt(m),C.total?pct(m/C.total):'–']).concat([['Aporte propio',fmt(C.aporte),''],bold(['Monto solicitado al GORE',fmt(C.solicitado),''])]),[4838,2400,1600]));X.push(CAP('Resumen por categoría','elaboración propia'));X.push(...TR_('hon'))}
 else if(k==='anf'){X.push(TB(['Concepto','Valor'],[['Precio unitario de la alternativa elegida (IVA incluido)',$(C.unit)],['Cantidad',fmt(C.cant)],['Neto',$(C.neto)],['IVA',$(C.iva)],bold(['Total',$(C.total)]),['Total en UTM',fmt1(C.totUTM)+' UTM (UTM de '+utmTxt+')']],[5838,3000]));X.push(CAP('Presupuesto de la adquisición','elaboración propia'))}
 else{X.push(C.pa.length?TB(['Partida','Unidad','Cantidad','Precio unitario ($)','Total ($)'],C.pa.map(r=>[String(r.item||'').replace(/\s*\(hasta (el )?\d+ ?%[^)]*\)/i,''),r.unidad,fmt(r.cant),fmt(r.pu),fmt(r.tot)]).concat(k==='estudio'?[bold(['Total','','','',fmt(C.total)])]:[bold(['Costo neto','','','',fmt(C.cd)]),['Gastos generales y utilidades '+String(num(v.gg)).replace('.',',')+'%','','','',fmt(C.ggM)],bold(['Subtotal','','','',fmt(C.neto)]),['IVA 19%','','','',fmt(Math.round(C.total)-Math.round(C.neto))],bold([RS&&pptoGlobal(P)?RS.marca('R','Valor total'):'Valor total','','','',fmt(C.total)])]),[3638,800,1000,1700,1700]):PEND('presupuesto detallado por partida'));
  X.push(CAP('Presupuesto detallado','elaboración propia'));
  X.push(P_(`El costo total asciende a ${$(C.total)}, equivalente a ${fmt1(C.totUTM)} UTM (UTM de ${utmTxt}).`+(v.via==='fril'?' '+(VC()?VC().topeFril(M.region||K.region||reg,num(v.umbralUTM),num(v.umbralUTM)*C.utm,fmt):`El máximo FRIL es de ${fmt(num(v.umbralUTM))} UTM.`):'')))}
 // 7. Cronograma
 X.push(H1('Cronograma'));{const pt=Math.max(0,...(P.gantt||[]).map(g=>num(g[2])||0)),pl=plazoDe(v,k),lbl=k==='f8'?'de ejecución del proyecto':k==='estudio'?'de desarrollo del estudio':k==='anf'?'de la adquisición':'de ejecución física de las obras';X.push(P_(pl?`El plazo ${lbl} es de ${pl} meses.`+(pt>pl?` El plazo total de la iniciativa, que incluye ${k==='anf'?'la compra, la adjudicación y la entrega':k==='estudio'?'la licitación de la consultoría':'la licitación, la entrega de terreno y la recepción provisoria'}, es de ${pt} meses, como muestra la carta Gantt.`:''):`El plazo ${lbl} es de [DATO PENDIENTE: plazo en meses].`))}if((P.gantt||[]).length)ganttT(C.total);else X.push(PEND('carta Gantt'));
 // 8. Operación
 if(k!=='f8'&&k!=='estudio'){X.push(H1('Operación y mantención'));X.push(...TR_('mant',{h2:false}));X.push(...txt(v.mantTxt,'compromiso de operación y mantención'));const opW=opAnualDe(P,C);if(opW){const pm=C.total?opW/C.total:0,ya=/certificado/i.test(String(v.mantTxt||''));if(ya){if(pm)X.push(P_(`El costo anual estimado equivale al ${fmt1(pm*100)}% de la inversión${pm<=0.03?', un monto compatible con el presupuesto municipal corriente':''}.`))}else X.push(P_(`El costo anual de operación y mantención se estima en ${$(opW)}${pm?`, equivalente al ${fmt1(pm*100)}% de la inversión`:''}. Este monto ${pm&&pm<=0.03?'es acotado y compatible con el presupuesto municipal corriente':'debe quedar comprometido en el presupuesto municipal de cada año'}, y se respalda con el certificado de compromiso de operación y mantención firmado por la autoridad${v.via==='fril'?' y el acuerdo del Concejo Municipal':''}. Sin este financiamiento ${k==='anf'?'los activos perderían su estándar':'la obra perdería estándar'} antes del término de su vida útil, por lo que es condición para su sostenibilidad.`))}}
 // Los antecedentes por adjuntar y los certificados van a la hoja de revisión interna (pedido de Gonzalo, 15-dic): el Word es solo el preinversional.
 X.push(...antecedentes({H1,P_,TB,CAP},P));
 X.push(H1('Conclusión'));
 const O=observaciones(P,C).filter(o=>o.nivel==='error');
 {const ea=S.ea,b=ea&&ea.alts[ea.best],bd=num(v.benefDir),pc=String((P.problema&&P.problema.central)||'').trim().replace(/\.$/,'');
  const frase=LIMP()?LIMP().esOracion(pc):/^(las?|los?|el|\d)/i.test(pc)&&/\b(ven|tienen|carecen|presentan|sufren|no cuentan|enfrentan|deben)\b/i.test(pc);
  const c1=`La iniciativa ${M.nombre||''} responde ${pc?(frase||/,/.test(pc)||v.via==='f8'||k==='anf'||k==='estudio'?'al problema central identificado en el diagnóstico: '+(/^\d/.test(pc)?pc:low(pc)):'al problema de '+low(pc)):'al problema identificado en el diagnóstico'}${bd&&!/afecta|personas|habitantes/i.test(pc)?`, que afecta directamente a ${fmt(bd)} personas`:''}.`;
  const c2=b&&ea.empate?` La alternativa seleccionada, ${low(b.nombre)}, tiene un CAE de ${$(b.cae)}${b.caeB?`, ${$(b.caeB)} por beneficiario al año`:''}, evaluada a precios sociales con la tasa social de descuento de 5,5%. La diferencia de ${pct(ea.dif)} con la otra alternativa no es concluyente, y la seleccionada cuenta con presupuesto detallado.`:b?` La alternativa seleccionada, ${low(b.nombre)}, tiene el menor costo anual equivalente (CAE de ${$(b.cae)}${b.caeB?`, ${$(b.caeB)} por beneficiario al año`:''}) evaluada a precios sociales con la tasa social de descuento de 5,5%, por lo que es la solución más eficiente para la sociedad.`:'';
  const c3=k==='f8'?` El proyecto cuesta ${$(C.total)}${C.aporte?`: se solicitan ${$(C.solicitado)} al Gobierno Regional y la organización aporta ${$(C.aporte)}`:', monto que se solicita al Gobierno Regional'}. Se ejecuta en ${plazoDe(v,k)||'[N°]'} meses y sus resultados se verifican con las listas de asistencia, los registros de las actividades y la rendición de cuentas.`:k==='estudio'?` Su costo total es de ${$(C.monto)}${C.totUTM?` (${fmt1(C.totUTM)} UTM)`:''} y se desarrolla en ${plazoDe(v,k)||'[N°]'} meses. Sus productos quedan a disposición de la institución para decidir y formular inversiones.`:` Su costo total es de ${$(C.monto)}${C.totUTM?` (${fmt1(C.totUTM)} UTM)`:''}${v.via==='fril'&&num(v.umbralUTM)?`, dentro del máximo de ${fmt(num(v.umbralUTM))} UTM del FRIL`:''}, y su operación y mantención queda a cargo ${deInst(S.mantResp||'la institución responsable')}.`;
  const c4=(K.erd||K.pladeco)?` Es coherente con ${K.erd?'el lineamiento "'+K.erd+'" de la Estrategia Regional de Desarrollo':''}${K.erd&&K.pladeco?' y con ':''}${K.pladeco?'el lineamiento "'+K.pladeco+'" del PLADECO':''}.`:'';
  X.push(P_(c1+c2+c3+c4));
  X.push(P_(`Por lo anterior, se solicita al Gobierno Regional ${v.via==='f8'?'adjudicar el financiamiento del proyecto':'financiar la iniciativa'} con cargo ${'al '+V.largo}.`))}
}

// Cronograma de partida según el plazo del proyecto y el tipo de iniciativa.
function ganttDe(P){const v=P.v,k=(tipo(v.tip)||{}).kind;if(v.via==='f8'){const pl=Math.max(2,num(v.plazo)||6);return [['Difusión y convocatoria',1,1],['Ejecución de actividades',2,Math.max(2,pl-1)],['Actividad de cierre',pl,pl],['Rendición de cuentas',pl,pl]]}
 const pl=Math.max(1,plazoDe(v,k)||4);return k==='anf'?[['Licitación o compra en Mercado Público',1,2],['Adjudicación y orden de compra',2,2],['Entrega, inventario e inscripción',3,Math.max(3,pl)]]:
   k==='estudio'?[['Licitación de la consultoría',1,2],['Etapa 1: diagnóstico',3,2+Math.ceil(pl/3)],['Etapa 2: alternativas',3+Math.ceil(pl/3),2+Math.ceil(2*pl/3)],['Etapa 3: propuesta e informe final',3+Math.ceil(2*pl/3),2+pl]]:
   [['Licitación y adjudicación',1,2],['Entrega de terreno e instalación de faena',3,3],['Ejecución de obras',3,2+pl],['Recepción provisoria',2+pl,2+pl]]}
/* Lo que los agentes completan solos en FRIL, Circular 33 y FNDR 8 %: el cronograma, si falta. Cotizaciones, costo de reposición, presupuesto y topes
   salen de documentos del proyecto o son límites legales: no se estiman. */
function estimar(P){if(!P.v||(P.gantt||[]).length)return [];P.gantt=ganttDe(P);return [{campo:'gantt',titulo:'Cronograma',t:'Propuso el cronograma según el plazo del proyecto. Ajústalo a las fechas de la postulación.'}]}
const API={estimar,estCampos:()=>['gantt'],fraseEmpate,factAnf,estadoDocV,plazoDe,opAnualDe,puedeCambiarAlts,intercambiaAlts,altArg,conArt,deInst,VIAS,TIPOS,PROB,DOCS,tipo,tiposDe,esVia,viaDeFondo,docsDe,nuevoV,calc,evalAlts,altDef,altTxt,ACCS,accDe,existeDe,unObj,laObj,deObj,conAlts,observaciones,generar,doc,TSD,utmVig};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaV=API;
})(typeof window!=='undefined'?window:globalThis);
