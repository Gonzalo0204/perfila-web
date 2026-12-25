/* Formulador SNI · generador del estudio preinversional (tipología SAR, Metodología APS 2025).
   Funciona en el navegador (window.PreinvGen) y en Node (module.exports). */
(function(){
'use strict';
// Factores de recuperación del capital sin redondear, como los calculan las planillas (0,06881; 0,09963; 0,13267).
const frcN=n=>0.055/(1-Math.pow(1.055,-n)),FRC={obra:frcN(30),eqm:frcN(15),eq:frcN(10),ter:0.055};
const CLASES={obra:'Obra, diseño o ITO (30 años)',eqm:'Equipamiento (15 años)',eq:'Equipos o vehículos (10 años)'};
const FSOC={obra:0.8214,eqm:0.8298,eq:0.8335}; // factor social por defecto si no se informa el valor social
const fmt=n=>(n===null||n===undefined||isNaN(n))?'–':Math.round(n).toLocaleString('de-DE');
const pct=(n,d=1)=>(n*100).toFixed(d).replace('.',',')+'%';
const num=v=>{const x=typeof v==='string'?parseFloat(v.replace(/\./g,'').replace(',','.')):v;return isFinite(x)?x:0};
const LIMP=()=>(typeof PerfilaLimpio!=='undefined'?PerfilaLimpio:(typeof globalThis!=='undefined'&&globalThis.PerfilaLimpio)||null);
// Una línea que es nota editorial o del auditor ("Se depuran del árbol…") nunca llega a listas, árboles ni al Word.
const lines=t=>String(t||'').split(/\n+/).map(s=>s.trim()).filter(Boolean).filter(s=>!(LIMP()&&LIMP().esMeta(s)));

function nuevo(){return {
 v:1,tipologia:'sar',claves:null,costosReferencia:false,
 meta:{nombre:'',idi:'',etapa:'Ejecución',comuna:'',region:'',institucion:'',servicio:'',unidadTecnica:'',fuente:'FNDR, Subtítulo 31.02',fecha:''},
 textos:{politica:'',alcance:'',oferta:'',localizacion:'',alternativaBase:'',altJust:''},
 objetivos:{general:'',especificos:''},
 diag:{pob65:0,pob014:0,fuentePobreza:'',fuenteHacin:'',superficie:0,distritos:0,viviendas:0,pobComuna:0,pobRegion:0,pobreza:0,pobrezaPers:0,extrema:0,extremaPers:0,hacin:0,hacinViv:0,red:[],supActual:0,influencia:''},
 problema:{central:'',causas:'',efectos:''},
 demanda:{pobObj:0,respaldo:'',sectores:'',pobSectores:0,coef:1.3,crec:0.74,base:2024,produccion:0,alcance:'inscrita',zona:[],pctPublico:100,pobArea:0,fuenteCrec:''},
 alts:[{nombre:'A1',desc:'',terreno:'',valorTerreno:0,cambiaLocalizacion:false},{nombre:'A2',desc:'',terreno:'',valorTerreno:0,cambiaLocalizacion:true}],
 proyecto:{pma:[],rrhh:'',rrhhCosto:''},
 inv:[{item:'Obras civiles',mercado:0,social:0,clase:'obra'},{item:'Diseño y especialidades',mercado:0,social:0,clase:'obra'},{item:'ITO',mercado:0,social:0,clase:'obra'},{item:'Equipos',mercado:0,social:0,clase:'eq'},{item:'Equipamiento',mercado:0,social:0,clase:'eqm'},{item:'Vehículos',mercado:0,social:0,clase:'eq'}],
 invOtros:0,
 gantt:[['Licitación y adjudicación',1,4],['Obras civiles e ITO',5,16],['Adquisición de equipos y equipamiento',11,16],['Autorización sanitaria y puesta en marcha',16,18]],ganttConfirmado:false,
 op:{pers:0,bys:0,fPers:0.97,ivaBys:true},
 mant:{obra:0.5,eq:5,eqm:1},
 fin:{minsalPers:0,minsalMant:0,minsalBys:0,respaldoMinsal:''},
 ris:[['Oficio de visación MINSAL (pertinencia)','Por adjuntar'],['Estudio preinversional según Guía SAR','Este documento'],['Terreno: requisitos genéricos y ficha de validación','Por adjuntar'],['Antecedentes técnicos de edificación','Por adjuntar'],['Diagnóstico estructural (si hay readecuación)','No aplica'],['PMA según prototipo SAR','Capítulo 7'],['Términos de referencia','Por adjuntar'],['Listado final de equipos (listado MINSAL)','Por adjuntar'],['Presupuesto oficial por asignación y plan de contingencia financiado','Por adjuntar'],['Cronograma y flujo de caja','Capítulo 9'],['Croquis de emplazamiento','Por adjuntar'],['Carta de operación y mantención (O&M)','Por adjuntar'],['Certificados de pertinencia y marco presupuestario de Redes Asistenciales','Por adjuntar'],['Vinculación con políticas públicas','Capítulo 1'],['Ficha IDI','Ficha resumen']]
};}

function ejemplo(){const P=nuevo();Object.assign(P.meta,{region:'Metropolitana de Santiago',nombre:'Construcción Servicio de Atención Primaria de Urgencia de Alta Resolutividad (SAR) Alejandro del Río, Puente Alto',idi:'30469955',comuna:'Puente Alto',institucion:'Municipalidad de Puente Alto',servicio:'Metropolitano Sur Oriente',unidadTecnica:'SECPLA, Municipalidad de Puente Alto',fecha:'Diciembre 2026'});
 P.textos.politica='La visión del Ministerio de Salud es que las personas, familias y comunidades tengan una vida más saludable. En coherencia con ella, la Subsecretaría de Redes Asistenciales busca posicionar la Atención Primaria de Salud (APS) como eje estratégico del sistema público, fortaleciendo su capacidad resolutiva y la integralidad de la atención bajo el modelo de Salud Familiar y Comunitaria.\n\nPese a los avances de la reforma de salud, persisten brechas: dotación insuficiente, falta de equipamiento de apoyo diagnóstico e infraestructura deficiente. Para acercar la atención de urgencia a las personas se definió la estrategia de Servicios de Atención Primaria de Urgencia de Alta Resolutividad (SAR), que continúan la atención de los SAPU, amplían horarios e incorporan apoyo diagnóstico.\n\nPara el Servicio de Salud Metropolitano Sur Oriente (1.700.000 usuarios) se definieron 10 dispositivos SAR, tres de ellos en Puente Alto. Este documento presenta el estudio preinversional del SAR Alejandro del Río para postular a la etapa de ejecución.';
 P.textos.alcance='El SAR forma parte de la red de urgencia comunal, funciona en horario no hábil y atiende la demanda categorizada C4 y C5 y una parte de C3. Incorpora procedimientos diagnósticos y terapéuticos, radiografía osteopulmonar, exámenes de laboratorio y telemedicina.';
 P.textos.oferta='El CES Alejandro del Río es uno de los ocho centros dependientes de la Corporación Municipal de Puente Alto y el más antiguo de la comuna (inaugurado en 1939 como Casa de Socorros). Su SAPU funciona en 486 m² que no cumplen los estándares de superficie para recintos sanitarios ni son funcionales en conjunto, no cuenta con imagenología ni laboratorio y su equipamiento médico está obsoleto.';
 P.textos.localizacion='El gestor de red eligió emplazar el SAR contiguo al CES, lo que permite optimizar recintos, equipos y equipamiento existentes, y la población ya está habituada a concurrir a este establecimiento. El terreno tiene rol 331-2 y 3.625 m², y está ubicado en calle Gandarillas 115. Se aplicó la normativa del Certificado de Informaciones Previas N° 0885/26.\n\nLa obra exige reubicar la Bodega Comunal de Farmacia; el municipio se comprometió por carta a ejecutar esas obras y a entregar el terreno apto. El proyecto incluye además la remodelación de 114,4 m² y la construcción de 75,9 m² para reubicar el almacenamiento y la entrega de alimentos del PNAC.';
 P.textos.alternativaBase='La situación base optimizada, que mejora la gestión del dispositivo actual sin invertir en infraestructura, se descarta como solución, porque la superficie y la configuración del SAPU actual no permiten incorporar imagenología, laboratorio ni los recintos exigidos por el prototipo SAR. Las medidas de gestión (reforzar turnos) no resuelven la brecha de infraestructura ni de apoyo diagnóstico.';
 P.objetivos.general='Mejorar la accesibilidad, resolutividad y calidad de la atención de la red de urgencia en la comuna de Puente Alto.';
 P.objetivos.especificos='Otorgar atención médica inmediata a la población del área de influencia en horarios alternos a los de la APS.\nGestionar la demanda de urgencia que requiere referencia desde y hacia los hospitales La Florida y Sótero del Río.\nAplicar tratamientos y procedimientos que estabilicen o eviten el agravamiento de pacientes.\nDerivar y trasladar oportunamente y con seguridad los casos de mayor complejidad.\nCoordinar la continuidad de la atención, refiriendo a los policonsultantes a su CESFAM de origen.\nReferir los casos de víctimas de maltrato u otras patologías psicosociales detectadas.\nDisponer apoyo diagnóstico (imagenología y laboratorio) para la red comunal.\nHabilitar el dispositivo según la normativa de la autoridad sanitaria.';
 Object.assign(P.diag,{superficie:86.74,distritos:20,viviendas:190304,pobComuna:568086,pobRegion:7400741,pobreza:26.31,pobrezaPers:149463,extrema:5.01,extremaPers:28044,hacin:5.3,hacinViv:9493,supActual:486,influencia:'El área de influencia directa es el sector 8, donde se ubica el CES Alejandro del Río, más los sectores colindantes 4, 5, 6, 12, 13 y 14.',
  red:[['Alejandro del Río',52513],['Bernardo Leighton',54276],['San Gerónimo',49469],['Cardenal Raúl Silva Henríquez',49497],['Padre Manuel Villaseca',66525],['Karol Wojtyla',47689]]});
 P.problema={central:'Alta demanda de consultas de urgencia (C3, C4 y C5) y baja resolutividad de la infraestructura de urgencia actual, lo que impide a los usuarios acceder a una atención de calidad y oportuna.',
  causas:'Alta demanda asistencial.\nAusencia de apoyo diagnóstico de imagenología y laboratorio.\nInsuficiente capacidad resolutiva del SAPU.\nInsuficiente personal de atención.\nBaja cobertura de vehículos para traslados, crítica en otoño e invierno.\nInfraestructura inadecuada, con espacios pequeños y disfuncionales.\nEquipamiento médico obsoleto.',
  efectos:'Atenciones que no cumplen estándares de oportunidad o calidad.\nTraslados por medios propios a hospitales de alta complejidad, con mayor costo en tiempo y movilización.\nDerivación de patologías de baja complejidad a centros de mayor complejidad por falta de diagnóstico.\nCongestión de las urgencias hospitalarias.\nInsatisfacción usuaria.'};
 Object.assign(P.demanda,{pobObj:66599,respaldo:'',sectores:'8, 4, 5, 6, 12, 13 y 14',pobSectores:226070,produccion:52513});
 P.alts=[{nombre:'A1',desc:'Construcción del SAR contiguo al CES Alejandro del Río, en Gandarillas 115 (3.625 m², rol 331-2)',terreno:'Concesionado al municipio por 30 años desde 2022',valorTerreno:0,cambiaLocalizacion:false},{nombre:'A2',desc:'Construcción en un terreno a adquirir en el sector céntrico de la comuna',terreno:'Compra',valorTerreno:1687498702,cambiaLocalizacion:true}];
 P.proyecto={pma:[['Subtotal PMA modelo SAR',527.7],['Sala de acopio de basura',17.2],['Sala de grupo electrógeno',21.0],['Estanque de agua potable',23.2]],
  rrhh:'Enfermera o enfermero por turno.\nTecnólogo médico, 33 horas.\nTENS de imagenología por turno, más 44 horas.\nKinesiólogo, 11 horas.\nAdministrativo.\nMédico adicional en horario nocturno.',
  rrhhCosto:'Valores hora de referencia (2024): médico $28.494 diurno y $31.122 nocturno; TENS $6.674 diurno y $7.015 nocturno. El costo mensual de RRHH es de $42.556.419, más $1.379.721 de ambulancia.'};
 P.inv=[{item:'Obras civiles',mercado:2962799377,social:2433624302,clase:'obra'},{item:'Diseño y especialidades',mercado:91041357,social:74210182,clase:'obra'},{item:'ITO (12 meses)',mercado:74500000,social:60726891,clase:'obra'},{item:'Equipos',mercado:271023000,social:225906328,clase:'eq'},{item:'Equipamiento',mercado:42231000,social:35043621,clase:'eqm'},{item:'Vehículos (ambulancia)',mercado:107000000,social:89282064,clase:'eq'}];
 P.invOtros=20000000;P.invAdm=2000000;P.claves=Object.assign(clavesVacias(),{establecimiento:'CES Alejandro del Río',servicioSalud:'Metropolitano Sur Oriente',hospitales:'los hospitales La Florida y Sótero del Río',direccion:'Gandarillas 115',rol:'331-2',supTerreno:3625,comuna:'Puente Alto',generado:true,fondo:'FNDR, Subtítulo 31.02',tipo:'sar'});
 P.gantt=[['Licitación y adjudicación',1,4],['Reubicación de bodega de farmacia y PNAC',1,4],['Obras civiles e ITO',5,16],['Adquisición de equipos y equipamiento',11,16],['Adquisición de ambulancia',13,16],['Autorización sanitaria y puesta en marcha',16,18]];
 P.op={pers:861024804,bys:391719630,fPers:0.97,ivaBys:true};
 P.fin={minsalPers:370008000,minsalMant:16800000,minsalBys:234962436,respaldoMinsal:''};
 P.ris[2][1]='Por adjuntar (rol 331-2, concesión, CIP 0885/26)';P.ris[4][1]='Aplica a remodelación de 114,4 m²';
 return P;}

// Guía SAR (MDS, 10-02-2015): el CEA usa el menor valor entre las atenciones del año 10 y la capacidad máxima del dispositivo. Igual que core/modalidades/sni.json → sar.
const SAR={capMax:65676,pobMin:30000,fuente:'Guía SAR del MDS, 2015'};
// Referencias públicas con que Avra estima un costo que falta o que es de otro proyecto. Igual que core/modalidades/sni.json → sar.referencias_costos.
const REFC={rrhh:623545056,insumos:265526676,otros:75461148,m2:[[3200e6,751],[2586e6,700]],
 convenio:'convenio SAR 2026 del SAR El Belloto, Quilpué (Servicio de Salud Viña del Mar-Quillota-Petorca; programa aprobado por Res. Ex. MINSAL N° 958 de 2025 y recursos por Res. Ex. N° 150 de 2026)',
 obras:'promedio por m² del SAR Placilla ($3.200 millones, 751 m²) y del SAR Quebrada Verde ($2.586 millones, 700 m²), Valparaíso, informados en 2026'};
const nomAlt=(a,i)=>{const n=String((a||{}).nombre||'').trim();return /^A\d$/i.test(n)?n.toUpperCase():n||'A'+(i+1)};
// ---------- Tablas de respaldo que pide un SAR (las arma y suma respaldo.js) ----------
const RSP=()=>(typeof PerfilaResp!=='undefined'?PerfilaResp:(typeof require!=='undefined'?require('./respaldo.js'):null));
const RE_CONS=/dise|consult|ito|inspec/i,RE_VEH=/veh|ambul/i;
let EJ=null;const ejem=()=>EJ||(EJ=ejemplo());
const invDe=(P,f)=>(P.inv||[]).filter(f).reduce((a,r)=>a+num(r.mercado),0);
const esObra=r=>r.clase==='obra'&&!RE_CONS.test(r.item),esCons=r=>RE_CONS.test(r.item),esEq=r=>r.clase==='eq'&&!RE_VEH.test(r.item)&&!esCons(r),esEqm=r=>r.clase==='eqm',esVeh=r=>RE_VEH.test(r.item);
// Valor copiado del caso Alejandro del Río: sirve para partir, pero no es del proyecto y así se imprime.
const refSAR=(P,f)=>{if(!P.costosReferencia)return false;const a=num(f(P));return a>0&&Math.abs(a-num(f(ejem())))<1};
const REFS={obra:P=>invDe(P,esObra),cons:P=>invDe(P,esCons),eq:P=>invDe(P,esEq),eqm:P=>invDe(P,esEqm),veh:P=>invDe(P,esVeh),pers:P=>(P.op||{}).pers,bys:P=>(P.op||{}).bys,pma:P=>((P.proyecto||{}).pma||[]).reduce((a,r)=>a+num(r[1]),0),aporte:P=>(P.fin||{}).minsalPers};
const refs=P=>{const o={};Object.keys(REFS).forEach(k=>o[k]=refSAR(P,REFS[k]));o.inv=['obra','cons','eq','eqm','veh'].some(k=>o[k]);o.alguno=Object.keys(REFS).some(k=>o[k]);return o};
// ---------- Lo que los agentes estiman solos cuando un costo falta o es de otro proyecto ----------
// Queda en P.estAuto el valor puesto: mientras no cambie es una estimación (el Word lo marca y la revisión lo avisa); si el formulador lo cambia, manda lo suyo.
const EST={'op.pers':['Gastos en personal',10],'op.bys':['Bienes y servicios de consumo',10],'fin.minsalPers':['Aporte MINSAL al personal',12],'fin.minsalBys':['Aporte MINSAL a bienes y servicios',12],'fin.minsalMant':['Aporte MINSAL a mantención',12],obra:['Obras civiles',8],cons:['Diseño e ITO',8]};
const leeE=(P,k)=>k==='obra'?invDe(P,esObra):k==='cons'?invDe(P,esCons):num(k.split('.').reduce((a,x)=>(a||{})[x],P));
const esEst=(P,k)=>{const e=(P.estAuto||{})[k];return e!=null&&Math.abs(num(e)-leeE(P,k))<1&&(num(e)>0||k==='fin.minsalMant')};
const listaE=P=>Object.keys(EST).filter(k=>esEst(P,k)&&leeE(P,k)>0);
const low=t=>/^.[A-ZÁÉÍÓÚÑ]/.test(t)?t:t.charAt(0).toLowerCase()+t.slice(1);
function estimar(P){const E=ejem(),out=[],$=v=>'$'+fmt(v),tabla=k=>{const R=RSP(),t=R&&R.estado(P).find(x=>x.k===k);return !!(t&&t.completo)};
 P.op=P.op||{};P.fin=P.fin||{};
 const deOtro=k=>!!P.costosReferencia&&leeE(P,k)>0&&Math.abs(leeE(P,k)-leeE(E,k))<1;
 const pon=(k,v,como)=>{v=Math.round(v);const a=leeE(P,k),otro=deOtro(k);if(a===v&&esEst(P,k))return;(P.estAuto=P.estAuto||{})[k]=v;
  if(k==='obra')ponInv(P,esObra,'Obras civiles','obra',v);else if(k==='cons'){const T=invDe(P,esCons),L=P.inv.filter(esCons);let q=v;P.inv=P.inv.map(r=>{if(!esCons(r))return r;const m=r===L[L.length-1]?q:Math.round(num(r.mercado)/T*v);q-=m;return Object.assign({},r,{mercado:m,social:0})})}else{const [x,y]=k.split('.');P[x][y]=v}
  out.push({campo:k==='obra'||k==='cons'?'inv':k,titulo:EST[k][0],t:`Estimó ${low(EST[k][0])}: ${$(v)}${k==='obra'||k==='cons'?'':' al año'}${otro?' (antes tenía el valor de otro proyecto)':a?'':' (faltaba)'}. ${como}`})};
 const falta=k=>!leeE(P,k)||deOtro(k)||esEst(P,k);
 // Operación: el convenio es por horario de atención y no por habitante; por eso no se escala por población.
 if(falta('op.pers')&&!tabla('dot'))pon('op.pers',REFC.rrhh,'Fuente: recursos humanos del '+REFC.convenio+'.');
 if(falta('op.bys')){if(!leeE(P,'op.bys'))P.op.ivaBys=true;pon('op.bys',REFC.insumos+REFC.otros,'Fuente: insumos, medicamentos y otros gastos de operación del '+REFC.convenio+'.')}
 // El aporte no puede superar el costo que financia.
 const sinAp=!leeE(P,'fin.minsalPers')&&!leeE(P,'fin.minsalBys');
 [['fin.minsalPers',Math.min(REFC.rrhh,leeE(P,'op.pers'))],['fin.minsalBys',Math.min(REFC.insumos+REFC.otros,leeE(P,'op.bys'))]].forEach(([k,v])=>{if(sinAp||deOtro(k)||esEst(P,k))pon(k,v,'Fuente: '+REFC.convenio+'.')});
 if(deOtro('fin.minsalMant'))pon('fin.minsalMant',0,'Ese convenio no trae un monto separado para mantención.');
 if(['fin.minsalPers','fin.minsalBys'].some(k=>esEst(P,k))&&!String(P.fin.respaldoMinsal||'').trim())P.fin.respaldoMinsal='Estimación de Avra según el '+REFC.convenio+'. Reemplazar por el convenio o la carta del Servicio de Salud de la comuna.';
 // Obras: costo por m² de obras públicas recientes por los m² del programa. Los equipos y la ambulancia dependen de cotizaciones: no se estiman.
 const m2=REFS.pma(P)||REFS.pma(E),um=REFC.m2.reduce((a,x)=>a+x[0]/x[1],0)/REFC.m2.length;
 if((deOtro('obra')||esEst(P,'obra'))&&!tabla('obra'))pon('obra',um*m2,`${fmt1(m2)} m² del programa por ${$(um)} por m². Fuente: ${REFC.obras}.`);
 if((deOtro('cons')||esEst(P,'cons'))&&!tabla('cons')){const f=leeE(E,'cons')/leeE(E,'obra');pon('cons',leeE(P,'obra')*f,`${pct(f)} de las obras civiles, la proporción del caso de referencia (IDI ${E.meta.idi}).`)}
 return out}
// En el Word también van como referenciales los montos que el formulador llenó como estimados. La revisión los trata aparte: no son de otro proyecto.
const refsWord=P=>{const o=refs(P),R=RSP(),e=k=>!!(R&&R.estimada(P,k));listaE(P).forEach(k=>{const x={'op.pers':'pers','op.bys':'bys','fin.minsalPers':'aporte','fin.minsalBys':'aporteBys'}[k]||k;o[x]=true;o.alguno=true;if(k==='obra'||k==='cons')o.inv=true});if(!R)return o;[['obra',['obra']],['cons',['cons']],['eq',['eq','eqm','veh']],['dot',['pers']],['pma',['pma']]].forEach(([k,L])=>{if(e(k)){L.forEach(x=>o[x]=true);o.alguno=true;if(k!=='dot'&&k!=='pma')o.inv=true}});return o};
// Un total de tabla reemplaza a los ítems de su grupo. El precio social se vuelve a estimar si el monto cambió.
function ponInv(P,es,item,clase,total){const L=P.inv,i=L.findIndex(es),v=Math.round(total);if(i<0){if(v)L.push({item,mercado:v,social:0,clase});return}
 const otros=L.filter((r,j)=>j!==i&&es(r));if(!otros.length&&Math.round(num(L[i].mercado))===v)return;if(!otros.length||num(L[i].mercado)!==v){L[i]=Object.assign({},L[i],{mercado:v,social:0})}P.inv=L.filter((r,j)=>j===i||!es(r))}
// Anexos, unidad responsable e impacto propios del SAR para el cierre del Word (cierre.js).
function cierre(P){const SAL='Departamento de Salud o Corporación Municipal',SS='Unidad de Calidad del Servicio de Salud',R=RSP(),u=k=>REFS[k]&&refSAR(P,REFS[k])||esEst(P,{pers:'op.pers',bys:'op.bys',aporte:'fin.minsalPers'}[k]||k),x=(k,o)=>u(k)?[o]:[];return {
 anexos:[['Terreno y antecedentes legales','Ficha de visita a terreno con fotografías y tiempos de traslado medidos, certificados de dominio vigente y de gravámenes, y Certificado de Informaciones Previas',['tras','foco','exist','sitio']],
  ['Equipos y equipamiento','Listado completo por recinto, con especificación técnica y cotizaciones o convenios marco',['eq']],
  ['Autorización Sanitaria','Matriz de verificación de los Decretos N° 58/2008, N° 133/1984 y N° 6/2009, con el plano o la especificación que acredita cada exigencia',['norma','pma']],
  ['Memoria de cálculo','Planilla con la demanda, los precios sociales, el flujo anual y los indicadores VAC, CAE y CEA',[/^(Costos de las alternativas|Estructura de costos y cálculo|Producción y costos|Flujo|Cálculo del CEA)/]]],
 unidad:{exist:SAL+', con la Dirección de Obras Municipales',dot:SAL,eq:'Unidad de compras del '+SAL,mant:SAL,norma:SS,epi:'Dirección del establecimiento (registros REM)',tras:SAL+', con el SAMU',docs:'Secretaría Comunal de Planificación (SECPLA) y '+SAL},
 impacto:{dot:'Recalcula el costo de operación y el CEA',eq:'Recalcula la inversión, la mantención y el CEA',obra:'Recalcula la inversión y el CEA',norma:'Acredita el cumplimiento normativo que exigen los RIS',epi:'Justifica los recintos de observación y reanimación'},
 extra:[].concat(x('pers',{bloque:'dot',dato:'Remuneraciones vigentes de la dotación',tabla:/^Costos de operación/,unidad:SAL,impacto:'Recalcula el costo de operación y el CEA'}),
  x('bys',{dato:'Gasto anual en bienes y servicios de consumo',tabla:/^Costos de operación/,unidad:SAL,impacto:'Recalcula el costo de operación y el CEA'}),
  x('aporte',{dato:'Convenio o carta del Servicio de Salud con el aporte a la operación',tabla:/^Financiamiento de la operación/,unidad:'Servicio de Salud',impacto:'Define el gasto que asume la entidad administradora'}))}}
function respaldo(P){const m=k=>refSAR(P,REFS[k]),areas=['Clínicos','Apoyo clínico','Administración','Servicios','Circulaciones y muros'],K=P.claves||{},propia=((P.proyecto||{}).pma||[]).length&&!m('pma');
 return {
  tras:{cap:3,base:(P,X)=>SAL()?SAL().baseTras(P,X):[]},foco:{cap:3,base:(P,X)=>SAL()?SAL().baseFoco(P,X):[]},
  epi:{cap:3,base:(P,X)=>SAL()?SAL().baseEpi(P,X,'sar'):[]},
  ...(K.reemplazaSapu===false?{}:{exist:{cap:3,total:P=>P.diag.supActual,manda:(P,T)=>{P.diag.supActual=T.exist.total},base:['Recintos clínicos','Recintos de apoyo clínico','Recintos administrativos','Recintos de servicio','Circulaciones'].map(x=>[x])}}),
  pma:{cap:7,titulo:'Programa médico-arquitectónico recinto por recinto',areas,total:REFS.pma,ref:()=>m('pma'),fuente:'programa del proyecto sobre el prototipo SAR del MINSAL',
   manda:(P,T)=>{P.proyecto.pma=RSP().filas(P,'pma').map(r=>[String(r[1]||r[0]||'Recinto')+(num(r[2])>1?' ('+fmt(num(r[2]))+')':''),Math.round(num(r[2])*num(r[3])*100)/100])},
   base:propia?P.proyecto.pma.map(r=>['',r[0],1,num(r[1])||'']):[['Clínicos','Box de atención y de procedimientos'],['Clínicos','Sala de reanimación'],['Clínicos','Sala de observación'],['Apoyo clínico','Sala de radiología'],['Apoyo clínico','Laboratorio o toma de muestras'],['Administración','Sala de espera y admisión'],['Servicios','Recintos de apoyo, aseo y residuos'],['Servicios','Grupo electrógeno y estanque de agua potable'],['Circulaciones y muros','Circulaciones y muros']]},
  dot:{cap:10,total:P=>P.op.pers,ref:()=>m('pers'),manda:(P,T)=>{P.op.pers=T.dot.total},base:['Médico','Enfermera o enfermero','Técnico en enfermería (TENS)','Tecnólogo médico','Conductor de ambulancia','Administrativo','Auxiliar de servicio'].map(x=>[x])},
  eq:{cap:8,total:P=>invDe(P,r=>esEq(r)||esEqm(r)||esVeh(r)),ref:()=>m('eq')||m('eqm')||m('veh'),
   manda:(P,T)=>{if(T.eq.completo)ponInv(P,esEq,'Equipos','eq',T.eq.total);if(T.eqm.completo)ponInv(P,esEqm,'Equipamiento','eqm',T.eqm.total);if(T.veh.completo)ponInv(P,esVeh,'Vehículos','eq',T.veh.total)},
   base:[['Box de atención y de procedimientos','','eq'],['Sala de reanimación','','eq'],['Sala de observación','','eqm'],['Sala de radiología','','eq'],['Laboratorio o toma de muestras','','eq'],['Sala de espera y admisión','','eqm'],['Traslado de pacientes','Ambulancia','veh']]},
  obra:{cap:8,total:REFS.obra,ref:()=>m('obra'),manda:(P,T)=>ponInv(P,esObra,'Obras civiles','obra',T.obra.total),base:['Obras preliminares','Obra gruesa','Terminaciones','Instalaciones','Obras exteriores','Gastos generales y utilidades'].map(x=>[x])},
  cons:{cap:8,total:REFS.cons,ref:()=>m('cons'),manda:(P,T)=>{const esI=r=>esCons(r)&&/ito|inspec/i.test(r.item),esD=r=>esCons(r)&&!esI(r);if(T.dis.n)ponInv(P,esD,'Diseño y especialidades','obra',T.dis.total);if(T.ito.n)ponInv(P,esI,'ITO'+(T.itoMeses?' ('+T.itoMeses+' meses)':''),'obra',T.ito.total)},
   base:['Arquitectura','Cálculo estructural','Especialidades de instalaciones','Inspección técnica de obras (ITO)'].map(x=>[x])},
  sitio:{cap:7,base:['Uso de suelo','Coeficiente de constructibilidad','Coeficiente de ocupación de suelo','Altura máxima','Rasantes y distanciamientos','Antejardín','Estacionamientos'].map(x=>[x])},
  // Decreto N° 58/2008 del MINSAL: solo salud.
  norma:{cap:7,titulo:'Verificación de las Normas Técnicas Básicas',fuente:'Decretos indicados en la tabla y proyecto de arquitectura',base:NTB}}}
const D58='Decreto N° 58/2008, MINSAL',NTB=[
 ['Box de atención y de procedimientos: espacio para la camilla y el equipo clínico, lavamanos clínico, superficies lavables y energía de respaldo',D58],
 ['Sala de reanimación: acceso directo desde las ambulancias, oxígeno y aspiración, monitor desfibrilador, carro de paro y energía de respaldo',D58],
 ['Sala de observación: separación entre puestos, visión desde la estación de enfermería, oxígeno, aspiración y lavamanos clínico',D58],
 ['Sala de radiología: blindaje según cálculo, señalética, sala de comando y autorización de instalación radiactiva','Decreto Supremo N° 133/1984, MINSAL'],
 ['Laboratorio o toma de muestras: mesón lavable, lavamanos, refrigeración de muestras y manejo de residuos',D58],
 ['Espera y admisión: tamaño según la hora de mayor demanda, accesibilidad universal y servicios higiénicos para público',D58],
 ['Recintos de apoyo: aseo, material sucio y limpio, bodega de fármacos e insumos y estar del personal de turno',D58],
 ['Sala de residuos de establecimientos de salud (REAS)','Decreto N° 6/2009, MINSAL'],
 ['Instalaciones generales: grupo electrógeno, reserva de agua potable, gases clínicos, climatización y seguridad contra incendios',D58]];
function calc(P){
 if(RSP())RSP().aplica(P); // las tablas de respaldo completas mandan sobre los totales
 const inv=P.inv.map(r=>{const m=num(r.mercado);let s=num(r.social);const est=!s&&m>0;if(est)s=m*(FSOC[r.clase]||0.84);return {...r,mercado:m,social:s,estimado:est,frc:FRC[r.clase],anual:s*FRC[r.clase]}});
 const invM=inv.reduce((a,r)=>a+r.mercado,0),invS=inv.reduce((a,r)=>a+r.social,0);
 const sum=c=>inv.filter(r=>r.clase===c).reduce((a,r)=>a+r.social,0);
 const CC=sum('obra'),CE=sum('eqm'),Ceq=sum('eq');
 const mM={obra:inv.filter(r=>r.clase==='obra'&&/obra/i.test(r.item)).reduce((a,r)=>a+r.mercado,0)*num(P.mant.obra)/100,eq:inv.filter(r=>r.clase==='eq'&&!/veh|ambul/i.test(r.item)).reduce((a,r)=>a+r.mercado,0)*num(P.mant.eq)/100,eqm:inv.filter(r=>r.clase==='eqm').reduce((a,r)=>a+r.mercado,0)*num(P.mant.eqm)/100};
 const CMm=mM.obra+mM.eq+mM.eqm,CMs=CMm/1.19;
 const COm={pers:num(P.op.pers),bys:num(P.op.bys)},COs={pers:COm.pers*num(P.op.fPers),bys:P.op.ivaBys?COm.bys/1.19:COm.bys};
 const D=P.demanda,at1=num(D.pobObj)*num(D.coef),at10=at1*Math.pow(1+num(D.crec)/100,9),den=Math.min(at10,SAR.capMax),topada=at10>SAR.capMax;
 const one=(a,o={})=>{const fi=o.fi||1,fo=o.fo||1,dd=o.den||den;const ct=num(a.valorTerreno);
  const comp={ter:ct*FRC.ter,cc:CC*fi*FRC.obra,ce:CE*fi*FRC.eqm,ceq:Ceq*fi*FRC.eq,co:(COs.pers+COs.bys)*fo,cm:CMs};
  const anual=Object.values(comp).reduce((x,y)=>x+y,0);return {comp,anual,cea:dd?anual/dd:0};};
 const alts=P.alts.map(a=>one(a));
 let best=0;alts.forEach((r,i)=>{if(r.cea<alts[best].cea)best=i});
 const sens=[['Caso base',one(P.alts[best])],['Inversión +20%',one(P.alts[best],{fi:1.2})],['Operación +10%',one(P.alts[best],{fo:1.1})],['Atenciones −10%',one(P.alts[best],{den:den*0.9})],['Solo atenciones del año 1',one(P.alts[best],{den:Math.min(at1,SAR.capMax)})]];
 const proy=[];for(let y=0;y<=12;y++){const p=num(D.pobObj)*Math.pow(1+num(D.crec)/100,y);proy.push([num(D.base)+y,p,p*num(D.coef)])}
 const finRows=[['Recursos humanos',COm.pers,num(P.fin.minsalPers)],['Mantención',CMm,num(P.fin.minsalMant)],['Bienes y servicios de consumo',COm.bys,num(P.fin.minsalBys)]];
 const finTot=finRows.reduce((a,r)=>[a[0]+r[1],a[1]+r[2]],[0,0]);
 return {inv,invM,invS,invTotal:invM+num(P.invOtros)+num(P.invAdm),CC,CE,Ceq,mM,CMm,CMs,COm,COs,at1,at10,den,topada,alts,best,sens,proy,finRows,finTot,opShare:alts[best].anual?(alts[best].comp.co/alts[best].anual):0};
}

/* Flujo anual de la alternativa seleccionada (10 años). El valor residual es el valor presente de las anualidades que restan de cada
   activo, igual que en el SNI general: por eso el VAC llevado a costo anual es el mismo costo del CEA y se puede recalcular paso a paso. */
function flujoDatos(P,C){const H=10,r=0.055,A=C.alts[C.best],a=P.alts[C.best];if(!A||!C.invM)return null;const an=n=>n<=0?0:(1-Math.pow(1+r,-n))/r,ter=num(a.valorTerreno),i0=ter+C.CC+C.CE+C.Ceq;
 const vr=ter+C.CC*FRC.obra*an(20)+C.CE*FRC.eqm*an(5),co=C.COs.pers+C.COs.bys,cm=C.CMs,F=[[0,0,i0,0,0,0,i0,1]];
 for(let t=1;t<=H;t++){const v=t===H?vr:0;F.push([t,Math.min(C.proy[t-1][2],SAR.capMax),0,co,cm,v,co+cm-v,Math.pow(1+r,-t)])}
 const vac=F.reduce((x,f)=>x+f[6]*f[7],0),cae=vac*FRC.eq;return {H,F,vac,cae,cea:C.den?cae/C.den:0,vr}}
function flujoSAR(P,C,E){const D=flujoDatos(P,C);if(!D)return [];const {H2,P_,T,CAP,bold}=E,n=nomAlt(P.alts[C.best],C.best),o=[H2('Flujo anual y verificación del CEA')];
 o.push(T(['Año','Atenciones','Inversión $','Operación $','Mantención $','Valor residual $'],D.F.map(f=>[String(f[0]),f[0]?fmt(f[1]):'–',fmt(f[2]),fmt(f[3]),fmt(f[4]),fmt(f[5])]),[838,1300,1800,1700,1500,1700]));
 o.push(CAP('Producción y costos anuales a precios sociales de la alternativa '+n,'elaboración propia'));
 o.push(T(['Año','Costo neto $','Factor de descuento','Valor actual $'],D.F.map(f=>[String(f[0]),fmt(f[6]),f[7].toFixed(5).replace('.',','),fmt(f[6]*f[7])]).concat([bold(['VAC','','',fmt(D.vac)])]),[1338,2700,2100,2700]));
 o.push(CAP('Flujo descontado de la alternativa '+n,'elaboración propia. Costo neto = inversión + operación + mantención − valor residual. Tasa social de descuento de 5,5%'));
 o.push(T(['Paso','Cálculo','Resultado $'],[['1. Valor actual de costos (VAC)','Suma de los valores actuales del flujo',fmt(D.vac)],['2. Costo anual equivalente (CAE)','VAC × '+FRC.eq.toFixed(5).replace('.',',')+' (recuperación del capital a 10 años)',fmt(D.cae)],bold(['3. Costo equivalente por atención (CEA)','CAE ÷ '+fmt(C.den)+' atenciones',fmt(D.cea)])],[3338,3700,1800],{izq:[1]}));
 o.push(CAP('Cálculo del CEA a partir del flujo','elaboración propia'));
 o.push(P_('El valor residual del año 10 es el valor presente de los años de vida útil que le quedan a cada activo, más el terreno. Con ese criterio el flujo entrega el mismo costo equivalente por atención que la fórmula de la metodología.'));return o}

function observaciones(P,C){
 const o=[],D=P.demanda,add=(cap,nivel,t)=>o.push({cap,nivel,t});
 if(!P.meta.nombre)add(0,'error','Falta el nombre de la iniciativa.');
 if(!P.meta.comuna)add(3,'error','Falta la comuna.');
 if(!num(D.pobObj))add(5,'error','Falta la población objetivo.');
 if(num(D.pobObj)&&num(P.diag.pobComuna)&&(!D.alcance||D.alcance==='inscrita'||D.alcance==='comunal')&&num(D.pobObj)>num(P.diag.pobComuna))add(5,'error','La población objetivo supera la población comunal del Censo 2024.');
 if(num(D.pobObj)&&num(D.pobSectores)&&Math.abs(num(D.pobSectores)-num(D.pobObj))/num(D.pobObj)>0.15&&!String(D.respaldo).trim())add(5,'aviso',`Los sectores del área de influencia suman ${fmt(num(D.pobSectores))} habitantes según el Censo, distinto de la población objetivo de ${fmt(num(D.pobObj))}. Respáldala con la población inscrita validada (FONASA) o con el criterio de asignación usado.`);
 if(num(D.pobObj)&&C.proy[10]&&C.proy[10][1]<SAR.pobMin)add(5,'aviso',`La población objetivo llega a ${fmt(C.proy[10][1])} personas en 10 años. La ${SAR.fuente} pide en general 30.000 habitantes: con menos, el Servicio de Salud debe fundar el proyecto por acceso o vulnerabilidad.`);
 if(C.topada)add(5,'aviso',`La demanda del año 10 (${fmt(C.at10)} atenciones) supera la capacidad máxima de un SAR (${fmt(SAR.capMax)} al año, según la ${SAR.fuente}). El costo por atención se calcula con esa capacidad. Revisa la población objetivo o explica cómo se cubre la demanda restante.`);
 {const a=D.fuenteCrec||num(D.pobObj)?PerfilaCrec.aviso(P,D.crec):'';if(a)add(5,'aviso',a)}
 if(num(D.crec)>2.5)add(5,'aviso',`La tasa de crecimiento de ${String(D.crec).replace('.',',')}% anual es alta: ninguna región creció más de 2% al año entre los censos 2017 y 2024.`);
 if(!String(P.textos.politica).trim()||!String(P.textos.alcance).trim())add(1,'error','Faltan los textos de política sectorial o alcance (responde las preguntas clave para generarlos).');
 if(!lines(P.objetivos.especificos).length)add(2,'error','Faltan los objetivos específicos.');
 if(!P.alts.some(a=>String(a.desc||'').trim()))add(6,'error','Faltan las alternativas de solución.');
 if(!String(P.textos.localizacion).trim()||!P.proyecto.pma.length)add(7,'error','Faltan la localización o el programa médico-arquitectónico.');
 if(!num(P.fin.minsalPers)&&!num(P.fin.minsalBys))add(12,'error','Falta el aporte MINSAL a la operación.');
 if(!lines(P.problema.causas).length||!P.problema.central)add(4,'error','Falta el problema central o sus causas.');
 if(!P.objetivos.general)add(2,'error','Falta el objetivo general.');
 if(!C.invM)add(8,'error','Falta el presupuesto de inversión.');
 if(C.inv.some(r=>r.estimado))add(11,'aviso','Algunos ítems no tienen valor social; se estimó con factores promedio. Usa la planilla PCPS 2026 para el valor exacto.');
 if(num(P.invOtros))add(8,'aviso',`Hay $${fmt(num(P.invOtros))} en otros gastos (permisos, gastos administrativos) que deben incorporarse al presupuesto por asignación y a la evaluación.`);
 if(!P.ganttConfirmado)add(9,'aviso','La carta Gantt es referencial. Ajústala al cronograma y flujo de caja que exige la RIS.');
 if(!num(P.op.pers))add(10,'error','Faltan los costos de operación (personal).');
 if(P.alts.some(x=>/compra/i.test(x.terreno||'')&&!num(x.valorTerreno)))add(6,'aviso','Una alternativa considera compra de terreno pero no tiene valor: ingrésalo (tasación o avalúo comercial). Sin ese valor las dos alternativas cuestan lo mismo y no se puede demostrar cuál conviene.');
 if(!num(P.diag.pobComuna))add(3,'error','Faltan los datos del Censo 2024 de la comuna: elige la comuna para completarlos.');
 if(!num(P.diag.pobreza))add(3,'aviso','Falta la tasa de pobreza comunal (estimación MDSF).');
 if(!P.diag.red.length)add(3,'aviso','Falta la producción de la red de urgencia comunal por establecimiento.');
 // Cada valor copiado del caso de referencia se avisa en el paso donde se corrige. No impide seguir (sigue): el Word lo imprime como referencial.
 {const f=refs(P),OP='son los de otro proyecto (SAR Alejandro del Río). En el Word salen marcados como referenciales.',av=(cap,L,como)=>{const x=L.filter(a=>f[a[0]]).map(a=>a[1]);if(x.length)o.push({cap,nivel:'error',sigue:true,t:`Estos valores ${OP} ${como}: ${x.join(', ')}.`})};
  av(8,[['obra','obras civiles'],['cons','consultorías'],['eq','equipos'],['eqm','equipamiento'],['veh','vehículos']],'Llena sus tablas de respaldo o escribe el monto de tu proyecto');
  av(10,[['pers','gastos en personal'],['bys','bienes y servicios de consumo']],'Escribe el costo anual de tu proyecto');av(12,[['aporte','aporte del MINSAL al personal']],'Escribe el aporte que confirme el Servicio de Salud');
  // Lo que ya estimaron los agentes: se dice con su fuente y qué documento lo reemplaza.
  const L=listaE(P),de=c=>L.filter(k=>EST[k][1]===c).map(k=>`${low(EST[k][0])} ($${fmt(leeE(P,k))})`);
  [[8,'costo por m² y proporciones: '+REFC.obras,'el presupuesto por partidas del proyecto'],[10,REFC.convenio,'los costos anuales de la entidad administradora'],[12,REFC.convenio,'el convenio o la carta del Servicio de Salud de la comuna']].forEach(([c,f,r])=>{const x=de(c);if(x.length)add(c,'aviso',`Avra estimó ${x.join(', ')}. Fuente: ${f}. En el Word van marcados como referenciales. Antes de postular, reemplázalos por ${r}.`)})}
 if(RSP())o.push(...RSP().avisos(P));
 {const z=typeof PerfilaPRC!=='undefined'?PerfilaPRC.aviso(P):'';if(z)add(7,'aviso',z)}
 if(/\[(completar|establecimiento|comuna|hospitales|superficie|número)/i.test(JSON.stringify([P.textos,P.objetivos,P.problema])))add(1,'aviso','Hay textos con marcas [completar] por reemplazar.');
 if(P.meta.fuente&&!/31\.02/.test(P.meta.fuente))add(0,'error','La fuente elegida no corresponde a un SAR: la construcción de un SAR va por el SNI (Subtítulo 31.02) con RS del MDSF.');
 if(P.alts.some((a,i)=>i!==C.best&&a.cambiaLocalizacion))add(11,'aviso','Una alternativa cambia la localización: según el Apéndice 3 debería sumar costo usuario, lo que aumenta su CEA.');
 if(!num(P.alts[C.best]?.valorTerreno))add(11,'aviso','La alternativa seleccionada no valora el terreno. La metodología pide valorarlo si tiene uso alternativo; confirma el criterio con la SEREMI.');
 if(!String(P.fin.respaldoMinsal).trim()&&C.finTot[1])add(12,'aviso','El aporte MINSAL debe respaldarse con el convenio o el marco presupuestario de la Subsecretaría de Redes Asistenciales.');
 if(P.ris.some(r=>/visaci[oó]n MINSAL/i.test(r[0])&&/adjuntar/i.test(r[1])))add(13,'aviso','Falta el oficio de visación del Ministerio de Salud (pertinencia). Pídelo primero: es un antecedente obligatorio del SAR (RIS Atención Primaria 2026).');
 {const x=typeof PerfilaG2!=='undefined'&&PerfilaG2.avisoExento?PerfilaG2.avisoExento(C.invTotal):'';if(x)add(0,'aviso',x)}
 const pend=P.ris.filter(r=>/adjuntar/i.test(r[1]));if(pend.length)add(13,'aviso',`Faltan ${pend.length} antecedentes de la RIS por adjuntar.`);
 if(typeof PerfilaCoh!=='undefined')o.push(...PerfilaCoh.avisos(P,{terreno:7}));
 return o;
}

const CAPS=['Antecedentes generales','Objetivos','Diagnóstico de la situación actual','Identificación del problema','Población objetivo y demanda','Alternativas de solución','Proyecto definitivo','Presupuesto de inversión','Cronograma de ejecución','Costos de operación y mantención','Evaluación social','Sustentabilidad financiera','Antecedentes exigidos por la RIS (etapa de ejecución)'];

const nrm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const yList=x=>x.length>1?x.slice(0,-1).join(', ')+' y '+x.at(-1):(x[0]||'');
function aggDC(list){const a={pir:Array(36).fill(0),rur:0,ext:0,pue:0,dis:0,viv:0,hog:0,escP:0};
 list.forEach(c=>{c.pir.forEach((v,i)=>a.pir[i]+=v);['rur','ext','pue','dis','viv','hog'].forEach(k=>a[k]+=c[k]||0);a.escP+=(c.esc||0)*c.pir.reduce((x,y)=>x+y,0)});
 a.h=a.pir.slice(0,18).reduce((x,y)=>x+y,0);a.m=a.pir.slice(18).reduce((x,y)=>x+y,0);a.pob=a.h+a.m;a.esc=a.pob?a.escP/a.pob:0;
 const g=(i,j)=>a.pir.slice(i,j).reduce((x,y)=>x+y,0)+a.pir.slice(18+i,18+j).reduce((x,y)=>x+y,0);const p014=g(0,3),p65=g(13,18),pact=a.pob-p014-p65;
 a.p014=p014;a.p65=p65;a.imasc=a.m?a.h/a.m*100:0;a.idep=pact?(p014+p65)/pact*100:0;a.ivej=p014?p65/p014*100:0;return a}
function contexto(P,DC){if(!DC||!DC.com)return null;const K=P.claves||{},D=P.demanda||{};
 const all=Object.values(DC.com),find=n=>all.find(c=>nrm(c.n)===nrm(n));const c0=find(K.comuna||P.meta.comuna);if(!c0)return null;
 const reg=aggDC(all.filter(c=>c.r===c0.r)),pais=aggDC(all),com=aggDC([c0]);
 const ssC=all.filter(c=>c.ss&&c.ss===c0.ss).sort((a,b)=>a.n.localeCompare(b.n,'es'));
 const ssTabla=ssC.map(c=>[c.n,c.pir.reduce((x,y)=>x+y,0),(c.est||[]).length]);
 const urgSS=ssC.flatMap(c=>(c.est||[]).filter(e=>e[3]).map(e=>[c.n,e[0],e[3]]));
 const zn=(D.alcance==='intercomunal'&&D.zonaPob&&D.zonaPob.length?D.zonaPob.map(r=>r[0]):D.alcance==='regional'?[c0.n]:[c0.n]);
 const zona=zn.map(find).filter(Boolean).map(c=>({n:c.n,est:c.est||[]}));
 const vit=Object.entries(c0.vit||{}).map(([y,v])=>[+y,v[0],v[1]]).sort((a,b)=>a[0]-b[0]);
 const hosp=(DC.hosp&&DC.hosp[c0.ssc])||[];
 const regL=all.filter(c=>c.r===c0.r),ext=multi(c0,regL,all,DC);
 return Object.assign({pNom:[(P.meta||{}).nombre,(P.g||{}).lugar,(P.claves||{}).lugar].filter(Boolean).join(' '),ss:c0.ss||'',ssComunas:ssC.map(c=>c.n),ssCut:ssC.map(c=>cutOf(DC,c)),cut:cutOf(DC,c0),regCut:regL.map(c=>cutOf(DC,c)),ssPob:ssTabla.reduce((a,r)=>a+r[1],0),ssTabla,urgSS,zona,vit,com,reg,pais,provincia:c0.pv||'',hospitales:hosp.map(h=>h[0]),hospSS:hosp,c0,dfnCap:DC.dfnCap||[],redGeo:ssC.flatMap(c=>(c.est||[]).map(e=>({n:e[0],t:e[1],u:e[3]||'',c:c.n,p:e[5]!=null&&e[6]!=null?[e[5],e[6]]:null}))),edGeo:(c0.edu||[]).filter(e=>e[2]!=null&&e[3]!=null).map(e=>[e[2],e[3]]),fuentes:DC.fuentes||{},siedu:DC.siedu||{},sal:SAL()?SAL().ctx(DC,c0,ssC):null},ext)}
const SAL=()=>(typeof PerfilaSalud!=='undefined'?PerfilaSalud:(typeof require!=='undefined'?require('./salud.js'):null));
const cutOf=(DC,c)=>{for(const k in DC.com)if(DC.com[k]===c)return k;return ''};
const popOf=c=>c.pir?c.pir.reduce((x,y)=>x+y,0):0;
function multi(c0,regL,all,DC){
 // agregados multisectoriales: comuna, región y país
 const wavg=(L,f)=>{let s=0,w=0;L.forEach(c=>{const v=f(c);if(v!=null&&!isNaN(v)){const p=popOf(c);s+=v*p;w+=p}});return w?s/w:null};
 const sum=(L,f)=>L.reduce((a,c)=>a+(f(c)||0),0);
 const pz=(L,k)=>wavg(L,c=>c.pobz&&c.pobz[k]?c.pobz[k][1]:null);
 const km=L=>sum(L,c=>c.km2);
 const eduCnt=L=>{const o={M:0,SLEP:0,PS:0,PP:0,AD:0};L.forEach(c=>(c.edu||[]).forEach(e=>o[e[1]]=(o[e[1]]||0)+1));return o};
 const edr=L=>{const m=sum(L,c=>c.edr&&c.edr[1]);const w=f=>m?L.reduce((a,c)=>a+(c.edr?c.edr[f]*c.edr[1]:0),0)/m:null;return {mat:m,asis:w(2),apr:w(3),rep:w(4),ret:w(5)}};
 const fin=L=>{const t=i=>sum(L,c=>c.fin&&c.fin[i]);return {anio:(c0.fin||[])[0],ing:t(1),gas:t(2),ipp:t(3),fcm:t(4),per:t(5),inv:t(6),pob:sum(L.filter(c=>c.fin),popOf)}};
 const lvl=L=>({pob:sum(L,popOf),km2:km(L),pobIng:pz(L,'ing'),pobMul:pz(L,'mul'),edu:eduCnt(L),edr:edr(L),fin:fin(L),viv:sum(L,c=>c.viv)});
 const C=lvl([c0]),R=lvl(regL),N=lvl(all);
 const perm=Object.entries(c0.perm||{}).map(([y,v])=>[+y,v[0],v[1]]).sort((a,b)=>a[0]-b[0]);
 const si=c0.si||{};
 const sumP=L=>{const o=Array(34).fill(0);L.forEach(c=>(c.proy||[]).forEach((v,i)=>o[i]+=v));return o};
 return {proyC:c0.proy||null,proyR:sumP(regL),proyN:sumP(all),km2:c0.km2||0,dens:c0.km2?popOf(c0)/c0.km2:0,pobz:c0.pobz||{},nivel:{com:C,reg:R,pais:N},perm,si,edu:c0.edu||[],vivd:c0.vivd||null,lim:c0.lim||null}}
/* Hoja de Revisión Interna (no se ingresa al GORE): pendientes [P-XX], observaciones del auditor y avisos de la herramienta. */
function hojaRevision(P,D,o){const {Document,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,BorderStyle}=D;o=o||{};
 const SZ=19,R=(t,x={})=>new TextRun({text:String(t),size:x.size||SZ,bold:x.bold,color:x.color,italics:x.it}),Pp=(t,x={})=>new Paragraph({spacing:{after:120},children:[R(t,x)]}),brd={style:BorderStyle.SINGLE,size:4,color:'999999'};
 const TB=(head,rows,w)=>new Table({width:{size:w.reduce((a,b)=>a+b,0),type:WidthType.DXA},columnWidths:w,rows:[new TableRow({tableHeader:true,children:head.map((h,i)=>new TableCell({width:{size:w[i],type:WidthType.DXA},shading:{type:ShadingType.CLEAR,fill:'1F4E79',color:'auto'},borders:{top:brd,bottom:brd,left:brd,right:brd},children:[new Paragraph({children:[R(h,{bold:true,color:'FFFFFF'})]})]}))})].concat(rows.map(r=>new TableRow({children:r.map((c,i)=>new TableCell({width:{size:w[i],type:WidthType.DXA},borders:{top:brd,bottom:brd,left:brd,right:brd},children:[new Paragraph({children:[R(c,{bold:i===0&&/^P-|CRÍTICA/.test(String(c))})]})]}))})))});
 const H=t=>new Paragraph({spacing:{before:240,after:120},children:[R(t,{bold:true,size:24,color:'1F4E79'})]}),X=[];
 const acc=f=>/certificad|dominio|comodato|plano|presupuesto firmado|cotizaci|encuesta|conteo|catastro|adjunt|factib/i.test(f)?'Conseguir y adjuntar el respaldo; luego registrarlo en Avra':'Completar el dato en Avra y volver a descargar el Word';
 X.push(new Paragraph({spacing:{after:80},children:[R('HOJA DE REVISIÓN INTERNA',{bold:true,size:28,color:'B91C1C'})]}));
 X.push(Pp('No ingresar al Gobierno Regional. Uso interno del equipo formulador.',{bold:true}));
 X.push(Pp((P.meta&&P.meta.nombre||'Iniciativa sin nombre')+' · '+new Date().toLocaleDateString('es-CL')));
 const crit=(o.aud&&o.aud.items||[]).filter(x=>x.ok===false&&x.nivel==='error'),av=(o.aud&&o.aud.items||[]).filter(x=>x.ok===false&&x.nivel!=='error');
 X.push(Pp(crit.length?`Hay ${crit.length} observación${crit.length>1?'es':''} CRÍTICA${crit.length>1?'S':''} que el analista del GORE o del MDSF devolvería. Resuélvelas antes de ingresar la postulación.`:'No hay observaciones críticas abiertas del auditor.',{bold:true,color:crit.length?'B91C1C':'15803D'}));
 X.push(H('1. Datos y respaldos pendientes del documento'));
 const pend=o.pend||[];
 X.push(pend.length?TB(['ID','Capítulo','Dato o respaldo faltante','Acción requerida'],pend.map(e=>[e.id,e.cap,e.falta.charAt(0).toUpperCase()+e.falta.slice(1),acc(e.falta)]),[900,2400,3300,2638]):Pp('El documento no tiene datos pendientes.'));
 X.push(Pp('En los textos del Word, la oración que dependía de un dato faltante se omitió. En las tablas de respaldo, cada celda sin dato sale marcada. Completa los pendientes en la app y vuelve a descargar.',{it:true}));
 X.push(H('2. Observaciones del auditor'));
 const au=crit.concat(av);
 X.push(au.length?TB(['Severidad','Grupo','Criterio','Qué hacer'],au.map(x=>[x.nivel==='error'?'CRÍTICA':'Aviso',x.grupo||'',x.t||'',x.det||'']),[1200,1600,3200,3238]):Pp('Sin observaciones abiertas.'));
 const dc=(o.docs||[]);if(dc.length){X.push(H('Antecedentes y certificados que se adjuntan a la postulación'));X.push(Pp('No van en el preinversional: se entregan como anexos aparte, firmados. Marca cada uno como adjunto en Avra cuando lo tengas.'));X.push(TB(['Antecedente','Estado'],dc.map(d=>[d[0],d[1]]),[7238,2000]))}
 const ob=(o.obs||[]);
 if(ob.length){X.push(H('3. Validaciones de la herramienta'));X.push(TB(['Severidad','Observación'],ob.map(x=>[x.nivel==='error'?'CRÍTICA':'Aviso',x.t]),[1400,7838]))}
 const ia=(o.ia&&o.ia.ia)||[];
 if(Array.isArray(ia)&&ia.length){X.push(H('4. Observaciones del analista IA'));X.push(TB(['Gravedad','Observación','Sugerencia'],ia.slice(0,40).map(x=>[x.nivel==='error'||x.gravedad==='error'?'CRÍTICA':'Aviso',x.t||'',x.sug||'']),[1200,4000,4038]))}
 const nt=o.notas||{},nk=Object.keys(nt).filter(k=>nt[k]&&(Array.isArray(nt[k])?nt[k].length:1));
 if(nk.length){X.push(H('5. Alertas del redactor (texto retirado del Word)'));X.push(Pp('Estas frases las escribió el redactor como advertencia. Se retiraron del preinversional para que quede firme; revisa si apuntan a un dato que debas corregir.'));X.push(TB(['Sección','Alerta'],[].concat(...nk.map(k=>(Array.isArray(nt[k])?nt[k]:[nt[k]]).map(f=>[k,String(f)]))).slice(0,60),[2400,6838]))}
 return new Document({creator:'Avra Projects',title:'Hoja de Revisión Interna',styles:{default:{document:{run:{font:'Arial',size:SZ}}}},sections:[{properties:{page:{size:{width:12240,height:15840},margin:{top:1134,bottom:1134,left:1134,right:1134}}},children:X}]})}
// Dos pasadas: la primera arma el índice; la segunda lo usa para escribir las remisiones con el título exacto ("7.1. Oferta actual").
function buildDoc(P,D,ctx){const c0=Object.assign({},ctx||{});delete c0._toc;delete c0._sinCont;let toc=null,sc=null;try{const r=buildDoc0(P,D,c0);sc=r.sinCont;toc=renumera(r.toc,sc)}catch(e){toc=null}return buildDoc0(P,D,Object.assign(c0,{_toc:toc||[],_sinCont:sc}))}
// Títulos sin ningún contenido hasta el siguiente título de igual o mayor nivel.
function titulosVacios(X){const S=new Set(),v=X.filter(x=>x&&!x.__vacio);const hay=(i,l)=>{for(let j=i+1;j<v.length;j++){const x=v[j];if(!x.__h)return true;if(x.__h<=l)return false;if(l===1&&hay(j,x.__h))return true}return false};
 v.forEach((x,i)=>{if(x.__h&&!hay(i,x.__h))S.add(x.__k)});return S}
// Índice de la segunda pasada. Una remisión a una sección que se omitió por falta de contenido apunta a su capítulo (al: título omitido).
function renumera(toc,sc){if(!sc||!sc.size)return toc;let a=0,b=0,cap='';const out=[],al=[];toc.forEach(e=>{const fuera=sc.has(e.level+'|'+e.t);if(e.level===1){if(fuera){cap='';return}a++;b=0;cap=a+'.  '+e.t;out.push(Object.assign({},e,{title:cap}));return}
 if(fuera){if(cap)al.push({title:cap,level:2,al:e.t});return}b++;out.push(Object.assign({},e,{title:a+'.'+b+'.  '+e.t}))});return out.concat(al)}
function buildDoc0(P,D,ctx){
 // Formato calcado del preinversional SAR Alejandro del Río (SSMSO, julio 2026):
 // carta, márgenes 2,5/3 cm, Arial 10,5, títulos numerados 1. / 1.1., capítulos continuos, portada institucional e índice.
 const C=calc(P),O=observaciones(P,C);
 const {Document,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,HeadingLevel,BorderStyle,LevelFormat,TableOfContents,Footer,PageNumber,VerticalAlign,ImageRun}=D;
 const AZ='1F4E79',GRH='D9D9D9',W=8838,SZ=21,brd={style:BorderStyle.SINGLE,size:4,color:'000000'};
 const M=P.meta,K=P.claves||{},d=P.diag,De=P.demanda,A=C.alts[C.best],an=P.alts[C.best];
 const com=M.comuna||'[comuna]';
 const servicio=(M.servicio||K.servicioSalud||'').replace(/^servicio de salud\s*/i,'').trim();
 const estab=(K.establecimiento||'').trim();
 const nomSAR=(()=>{const m=(M.nombre||'').match(/\(SAR\)\s*(.*?)(,|$)/);return (m&&m[1]?m[1].trim():estab).replace(/^(sapu|sar|cesfam|cecosf|ces)\s+/i,'')})();
 // Limpieza común de todo texto del Word: sin tablas Markdown, sin notas editoriales, remisiones con el título del índice.
 const CH0=typeof PerfilaCoh!=='undefined'?PerfilaCoh:null,L0=LIMP(),IDX=L0&&ctx&&ctx._toc?L0.indiceDe(ctx._toc):[],LREV=[];
 // Conteo único de recintos del catastro (total del entorno y dentro de la UV): corrige cualquier otra cifra en el texto.
 const CC=(()=>{try{const G=typeof PerfilaG2!=='undefined'?PerfilaG2:null,TRc=typeof PerfilaTerr!=='undefined'?PerfilaTerr:null;return G&&TRc&&TRc.catConteo&&((P.ev||{}).cat||[]).length?TRc.catConteo(G.recintosCat(P),P.claves):null}catch(e){return null}})();
 // Uso de suelo del proyecto y zona del plan regulador donde está el terreno (para la sección del PRC y para corregir los textos).
 const KW_USO=typeof PerfilaPRC!=='undefined'?PerfilaPRC.usoDe(P):null;
 const ZUSO=(()=>{try{const q=ctx&&ctx.prc&&ctx.prc.q,PR=typeof PerfilaPRC!=='undefined'?PerfilaPRC:null,z=q&&q.zona&&PR&&!q.dist&&PR.propZona(q.zona);return z?{cod:z.cod,uso:KW_USO?KW_USO[1]:'',ok:!!(KW_USO&&z.uperm&&KW_USO[0].test(z.uperm))}:null}catch(e){return null}})();
 // Proyección de demanda de las tablas: un texto escrito con otro año base cita el año que corresponde a cada cifra.
 const PROY=(()=>{try{const G=typeof PerfilaG2!=='undefined'?PerfilaG2:null,x=G&&G.esGen(P)?G.cifrasDemanda(P,G.calc(P)):null;return x&&x.proyeccion}catch(e){return null}})();
 const limpiaR=t=>{let s=String(t);if(!L0||!s)return s;if(s.indexOf('|')>=0)s=L0.sinTablaMd(s).replace(/\n+/g,' ');if(L0.esMeta(s)){const r=L0.sinMeta(s);r.quitadas.forEach(q=>LREV.push('Nota editorial retirada del Word: '+q));s=r.texto}s=cortadas(s);if(CC&&CC.total&&s.length>120)s=L0.corregirConteoRecintos(s,CC).texto;if(CH0){s=CH0.pulirDoc(CH0.textoProceso(s,P),P);if(PROY)s=CH0.aniosCifras(s,PROY);if(ZUSO)s=CH0.usoSuelo(s,ZUSO)}if(IDX.length){if(CH0)s=CH0.refsTema(s,IDX);s=L0.refsIndice(s,IDX)}return L0.puntuacion(L0.siglas(s))};
 // Último seguro: oración cortada por un dato faltante ("… se requiere y.") fuera del Word y anotada en la hoja de revisión.
 const cortadas=s=>{if(!L0)return s;const r=L0.sinCortadas(s);r.quitadas.forEach(q=>LREV.push('Oración sin su dato, retirada del Word: '+q));return r.texto};
 const R=(t,o={})=>{const s=limpiaR(MARCA.test(String(t))?sinMarcas(t):String(t)),r=new TextRun({text:s, /* ningún [DATO PENDIENTE] llega al Word: va a la hoja de revisión */size:o.size||SZ,bold:o.bold,italics:o.it,color:o.color,highlight:o.hl,allCaps:o.caps});if(!s.trim())r.__v=1;return r};
 // Pendientes: en el texto solo un código corto [P-NN]; el detalle va a la Hoja de Revisión Interna.
 const PENDS=[];let capAct='Portada';
 const pcode=t=>{t=String(t||'').trim().replace(/\.$/,'');let e=PENDS.find(x=>x.falta.toLowerCase()===t.toLowerCase()&&x.cap===capAct);if(!e){e={id:'P-'+String(PENDS.length+1).padStart(2,'0'),cap:capAct,falta:t};PENDS.push(e)}return e.id};
 // Documento para ingreso oficial: nunca lleva marcas [P-NN]. El pendiente queda registrado solo en la Hoja de Revisión Interna.
 const PRUN=t=>{pcode(t);const r=new TextRun({text:''});r.__v=1;return r};
 // Ajustes de redacción en todo el documento: contracciones y artículo ante "Municipalidad".
 const redac=s=>s.replace(/\bResolver el déficit de capacidad estimado en el diagnóstico para los ([^.]+)\./g,'Reducir el déficit de $1 estimado en el diagnóstico.').replace(/\(\s*(?:a\s+)?([\d.,]+)\s*(m|km)\s*\)\s*\(\s*a\s+\1\s*\2\s*\)/gi,'(a $1 $2)').replace(/,?\s*rol de aval[uú]o\s+0+(?:-0+)?(?=[\s,.;)]|$)/gi,'').replace(/\b([Ll]a )?alternativa (\d+) \((?:la )?alternativa \2\)/g,(m,la,n)=>(la||'')+'alternativa '+n).replace(/(?<!\p{L})de el\b/gu,'del').replace(/(?<!\p{L})a el\b/gu,'al').replace(/(?<!\.)\.\.(?!\.)/g,'.').replace(/(^|[.:;]\s+)Municipalidad de /g,'$1La Municipalidad de ').replace(/(?<!\p{L})(a cargo de|por|de|con|a|y|que|financiada por|responsable:?) Municipalidad de /gu,(m,a)=>a==='de'?'de la Municipalidad de ':a==='a'?'a la Municipalidad de ':a+' la Municipalidad de ');
 const MARCA=/\[(?:DATO PENDIENTE|Completar|PENDIENTE)\s*:?\s*([^\]]*)\]/i;
 // Una oración con un dato faltante se omite completa (no queda texto cortado); el faltante va a la hoja de revisión.
 const TRUNCA=/\b(se\s+)?(acreditar|respaldar|documentar|verificar|complementar|precisar|medir|evaluar|comprobar)(á|án)\s+(con|mediante|en|por)(\s+y\s+con)?\s*[.;]?\s*$/i;
 const sinTruncas=s=>String(s).split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/).filter(o=>{if(TRUNCA.test(o.trim())){pcode('respaldo de: '+o.trim().slice(0,80));return false}return true}).join(' ');
 const COLA=/,?\s*(lo que|esto|lo cual|como|y)?\s*(se\s+)?\p{L}+(á|án)\s+(con|mediante|en|por)\s*(\[[^\]]*\]\s*(,|y|e)?\s*(con\s*)?)+\s*(?=[.;]?\s*$)/iu;
 const sinMarcas=s=>String(s).split(/(?<=[.!?])\s+|\n/).map(o=>{const m=o.match(MARCA);if(!m)return o;let mm,re=new RegExp(MARCA.source,'gi');while((mm=re.exec(o)))pcode(mm[1]||'dato faltante');const c=o.replace(COLA,'');return c!==o&&!MARCA.test(c)&&c.replace(/[.;\s]/g,'').length>25?c.replace(/\s*([.;])?\s*$/,'.'):''}).filter(Boolean).join(' ');
 // Markdown mínimo a estilos Word: **negrita**, *cursiva*; marcadores [DATO PENDIENTE: x] o [Completar: x] a [P-NN]. Nunca deja asteriscos.
 const md=(s,o={})=>{const out=[];const re=/\[(?:DATO PENDIENTE|Completar|PENDIENTE)\s*:?\s*([^\]]*)\]|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*/gi;let i=0,m;s=String(s);if(L0&&CC&&CC.total){const r=L0.corregirConteoRecintos(s,CC);if(r.cambios.length){s=r.texto;r.cambios.forEach(c=>LREV.push('Conteo de recintos: '+c))}const q=L0.sinNegacionCatastro(s,CC.total);if(q.quitadas.length){s=q.texto;q.quitadas.forEach(c=>LREV.push('Se quitó porque el catastro sí registra recintos: '+c))}}if(L0&&L0.esMeta(s)){const r=L0.sinMeta(s);r.quitadas.forEach(q=>LREV.push('Nota editorial retirada del Word: '+q));s=r.texto}if(MARCA.test(s))s=sinMarcas(s);if(/(á|án)\s+(con|mediante|en|por)(\s+y\s+con)?\s*[.;]/.test(s))s=sinTruncas(s);s=redac(cortadas(s));
  while((m=re.exec(s))){if(m.index>i)out.push(R(s.slice(i,m.index),o));if(m[1]!==undefined)out.push(PRUN(m[1]||'dato faltante'));else if(m[2]!==undefined)out.push(R(m[2],Object.assign({},o,{bold:true})));else out.push(R(m[3],Object.assign({},o,{it:true})));i=re.lastIndex}
  if(i<s.length)out.push(R(s.slice(i).replace(/\*\*|(^|\s)\*(?=\s)/g,'$1'),o));return out.length?out:[R('',o)]};
 const P_=(t,o={})=>{const t0=t;const ch=[].concat(...(Array.isArray(t)?t:[t]).map(x=>typeof x==='string'?md(x):[x])),p=new Paragraph({spacing:{after:160,line:264},alignment:o.al||AlignmentType.JUSTIFIED,children:ch});if(ch.every(x=>x&&x.__v))p.__vacio=1;else{const t=[].concat(t0).filter(x=>typeof x==='string').join(' ');p.__w=t.split(/\s+/).filter(Boolean).length;if(typeof t0==='string'&&!Object.keys(o).length)p.__s=t0;if(/:\s*$/.test(t))p.__lead=1}return p};
 const PPs=t=>(L0&&L0.sinListas?L0.sinListas(t):String(t||'')).split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean).map(s=>P_(s.replace(/\n/g,' ')));
 // Una tabla Markdown dentro de un texto se vuelve tabla nativa de Word (con su título); nunca se imprimen las barras.
 const PP=t=>{const s=String(t||'');if(!L0||s.indexOf('|')<0)return PPs(s);const out=[];L0.partirTablas(s).forEach((x,i,a)=>{if(x.t==='txt'){let v=x.s;if(a[i+1]&&a[i+1].t==='tabla')v=v.replace(/(^|[.!?]\s+)[^.!?\n]*:\s*$/,'$1');out.push(...PPs(v))}else if(x.head.length&&x.rows.length){const n=x.head.length,w0=Math.floor(W/n);out.push(T(x.head,x.rows,Array(n).fill(w0).map((v,k)=>k===0?W-w0*(n-1):v),{num:false}));out.push(CAP(x.head.length>1?x.head[0]+' por '+x.head.slice(1).join(', ').toLowerCase():x.head[0],'elaboración propia'))}});return out};
 const FALTA=t=>PRUN(t);
 const PEND=t=>{pcode(t);const p=new Paragraph({children:[]});p.__vacio=1;return p};
 const txt=(v,t)=>v&&String(v).trim()?PP(v):[PEND(t)];
 let n1=0,n2=0;
 const TOC=[];
  // Un título que quedó sin contenido (faltaba el dato) no se imprime: la primera pasada los detecta y la segunda los omite y renumera.
 const SINC=(ctx&&ctx._sinCont)||new Set(),marcaH=(p,l,t)=>{p.__h=l;p.__k=l+'|'+t;return p},omite=t=>{const p=new Paragraph({children:[]});p.__vacio=1;return p};
 const H1=t=>{if(SINC.has('1|'+t)){capAct=t;return omite(t)}n1++;n2=0;capAct=n1+'. '+t;TOC.push({title:n1+'.  '+t,level:1,t});return marcaH(new Paragraph({heading:HeadingLevel.HEADING_1,children:[R(n1+'.  '+t,{bold:true,size:22})]}),1,t)};
 const H2=t=>{if(SINC.has('2|'+t))return omite(t);n2++;TOC.push({title:n1+'.'+n2+'.  '+t,level:2,t});return marcaH(new Paragraph({heading:HeadingLevel.HEADING_2,children:[R(n1+'.'+n2+'.  '+t,{bold:true})]}),2,t)};
 const LI=t=>new Paragraph({numbering:{reference:'bul',level:0},spacing:{after:60,line:264},alignment:AlignmentType.JUSTIFIED,children:md(String(t))});
 const LIS=(t,falta)=>{const l=lines(t);return l.length?l.map(LI):[PEND(falta)]};
 const CEdet=(P,campo,tc,falta)=>{const DT=(P.problema.det||{})[tc]||[],l=lines(P.problema[campo]);if(!l.length||!l.some(x=>DT.some(d=>PerfilaLimpio.mismaLinea(d.t,x))))return LIS(P.problema[campo],falta);return l.map(x=>{const d=DT.find(d=>PerfilaLimpio.mismaLinea(d.t,x));return d?P_([R(x.trim().replace(/[.\s]+$/,'')+'. ',{bold:true}),R(d.d)]):P_([R(x.trim(),{bold:true})])})};
 let nT=0;const CAP=(t,f)=>{nT++;return Object.assign(new Paragraph({spacing:{before:60,after:220},alignment:AlignmentType.CENTER,children:[R('Tabla N° '+nT+' '+t+(f?' / Fuente: '+f:''),{size:17,it:true})]}),{__c:t,__n:nT})};
 function T(head,rows,widths,o={}){
  const cell=(x,w,h,i,b,kn)=>new TableCell({width:{size:w,type:WidthType.DXA},verticalAlign:VerticalAlign.CENTER,borders:{top:brd,bottom:brd,left:brd,right:brd},shading:x&&x.__mk?{type:ShadingType.CLEAR,fill:'FFF2CC',color:'auto'}:(h||b)?{type:ShadingType.CLEAR,fill:GRH,color:'auto'}:undefined,margins:{top:40,bottom:40,left:80,right:80},
   children:[new Paragraph({keepNext:!!kn,alignment:h?AlignmentType.CENTER:(i>0&&o.num!==false&&!(o.izq||[]).includes(i))?AlignmentType.RIGHT:AlignmentType.LEFT,children:x&&x.__mk?[...(x.v?[new TextRun({text:x.v+' ',size:18,bold:b})]:[]),new TextRun({text:x.__mk,size:w<1300?10:14,bold:true,color:'9C5700'})]:[R(x,{size:18,bold:h||b})]})]});
  const tr=[new TableRow({tableHeader:true,children:head.map((x,i)=>cell(x,widths[i],true,i,false,true))})];
  // Las filas finales van con el título de la tabla y una tabla corta no se parte entre dos páginas.
  const nR=rows.length,lar=rows.reduce((a,r)=>a+Math.max(...r.map((x,i)=>String(x).length/Math.max(1,widths[i]/95))),0),junta=nR<=14&&lar<=22;
  rows.forEach((r,ri)=>tr.push(new TableRow({cantSplit:true,children:r.map((x,i)=>cell(x,widths[i],false,i,r._b,junta||ri>=nR-2))})));
  return Object.assign(new Table({width:{size:widths.reduce((a,b)=>a+b,0),type:WidthType.DXA},columnWidths:widths,alignment:AlignmentType.CENTER,rows:tr}),{__t:{h:head,r:rows}});
 }
 const bold=r=>{r._b=true;return r};
 const ES={H2,P_,T,CAP,LI,bold,PEND,ZUSO};
 // Tablas de respaldo del SAR. RF dice qué valores vienen de otro proyecto: se imprimen con su marca y los textos no los citan como propios.
 const RS=RSP(),TR_=(ks,o)=>RS?RS.word(ES,P,ks,o):[],RF=refsWord(P),mR=(si,v)=>si&&RS?RS.marca('R',v):v;
 const FUND=(typeof PerfilaFund!=='undefined'?PerfilaFund:(typeof require!=='undefined'?require('./fund.js'):null));
 const FD=FUND?FUND(P,C,ctx&&ctx.com?ctx:null,{fmt,fmt1,pct,num}):{};
 const FU=k=>(FD[k]||[]).filter(x=>!(typeof x==='string'&&RF.alguno&&/^(ubic|pres|cons|obras|eqs|veh|presres|rrhhcosto|bys|fin|mant)$/.test(k)&&/\$\s?\d|\d m² del programa|concentran el \d/.test(x))).flatMap(x=>typeof x==='string'?[P_(x)]:x&&x.li?x.li.map(LI):x&&x.tbl?[T(x.tbl.head,x.tbl.rows,x.tbl.w,{num:x.tbl.num}),CAP(x.tbl.cap,x.tbl.src)]:[]);
 let nF=0;const FG=(ctx&&ctx.figs)||{};
 const FIG=(k,w=580)=>{const f=FG[k];if(!f||!f.png)return [];nF++;const h=Math.round(w*f.h/f.w);
  return [Object.assign(new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:120},keepNext:true,children:[new ImageRun({type:'png',data:f.png,transformation:{width:w,height:h},altText:{title:f.titulo,description:f.titulo,name:'fig'+nF}})]}),{__fi:1}),
   Object.assign(new Paragraph({spacing:{before:60,after:220},alignment:AlignmentType.CENTER,children:[R('Figura '+nF+': '+f.titulo+' / Fuente: '+f.fuente,{size:17,it:true})]}),{__f:k})]};
 const $=v=>'$'+fmt(v);
 const X=[];
 const X3=ctx&&ctx.com?ctx:null;ES.X3=X3;
 const cap4=(FU,op)=>{
 X.push(H2('Localización'));
 const supK=num(d.superficie)||(X3&&X3.km2)||0,pobK=num(d.pobComuna)||(X3&&X3.com.pob)||0;
 X.push(P_([R(`La comuna de ${com} se ubica en la Región ${(M.region||'[región]').replace(/^Región\s+(de\s+)?/i,'')}`+(X3&&X3.provincia?`, Provincia de ${X3.provincia}`:'')+(supK?`, y cuenta con una superficie de ${fmt1(supK)} km²`+(pobK?` y una densidad de ${fmt1(pobK/supK)} habitantes por km²`:'')+'.':'. '))].concat(supK?[]:[FALTA('superficie comunal, límites y conectividad')])));
 X.push(...FU('loc'));X.push(...FIG('loc'));
 if(X3&&X3.lim&&X3.lim.lim){const Lm=X3.lim,gm=v=>{const a=Math.abs(v),d=Math.floor(a),m=Math.round((a-d)*60);return d+'° '+String(m).padStart(2,'0')+'′'},lst=a=>a.length>1?a.slice(0,-1).join(', ')+' y '+a[a.length-1]:a[0];
  const par=Object.entries(Lm.lim).filter(([k,v])=>v.length).map(([k,v])=>`al ${k} con ${v.length>1?'las comunas de ':'la comuna de '}${lst(v)}`);
  X.push(P_(`Geográficamente, ${com} se localiza entre los ${gm(Lm.lat[1])} y ${gm(Lm.lat[0])} de latitud sur y entre los ${gm(Lm.lon[1])} y ${gm(Lm.lon[0])} de longitud oeste.`+(par.length?` Limita ${par.join('; ')}.`:'')));
  X.push(P_([R('Fuente: ',{it:true}),R('elaboración propia sobre los límites comunales de la Biblioteca del Congreso Nacional (BCN).',{it:true})]));
  X.push(PEND('historia de la comuna y principales ejes de conectividad'));}
 else if(X3)X.push(PEND('límites comunales, historia y principales ejes de conectividad'));
 if(X3&&X3.prc){const PX=X3.prc,Dp=PX.D||{},fi=Dp.ficha,q=PX.q,PR=(typeof PerfilaPRC!=='undefined')?PerfilaPRC:null,PMP=typeof PerfilaPuntos!=='undefined'&&PerfilaPuntos.multi(P)?PerfilaPuntos:null;
  X.push(H2('Instrumentos de planificación territorial'));
  const fTx=d=>PR?PR.fechaTxt(d):(d||'fecha no informada');
  if(fi&&fi.prc){X.push(P_(`La comuna de ${com} se rige por el ${fi.prc.nombre}, vigente desde ${fTx(fi.prc.fecha_vigencia)}`+(fi.mods?`, con ${fi.mods} modificaciones vigentes`:'')+'.'+(fi.intercomunal?` En el nivel intercomunal aplica el ${fi.intercomunal}, cuyas normas priman sobre las comunales en las materias de su competencia.`:'')+(fi.desarrollo?` Actualmente se encuentra en desarrollo una actualización del instrumento${(n=>n?` (${n})`:'')((L=>[...new Set(L)].filter((x,i,a)=>!/^PRC\b/i.test(x)||a.length===1).join('; '))(String(fi.desarrollo_nombre||'').split(';').map(x=>x.trim()).filter(Boolean)))}, por lo que el proyecto deberá verificar su compatibilidad con la nueva zonificación cuando entre en vigencia.`:'')));
   const rows=[[fi.prc.nombre,fi.prc.tipo||'PRC',fTx(fi.prc.fecha_vigencia).replace(/^el /,''),fi.prc.estado||'Vigente']].concat((fi.prc_otros||[]).map(o=>[o.nombre,o.tipo||'',fTx(o.fecha_vigencia).replace(/^el /,''),o.estado||'Vigente']));if(fi.intercomunal)rows.push([fi.intercomunal,'Intercomunal','–','Vigente']);
   X.push(T(['Instrumento','Tipo','Vigencia','Estado'],rows,[4038,1400,2000,1400],{num:false}));X.push(CAP('Instrumentos de planificación territorial vigentes en '+com,'MINVU, Portal de Instrumentos de Planificación Territorial (2026)'));}
  else if(fi)X.push(P_(`La comuna de ${com} no cuenta con un Plan Regulador Comunal vigente según el Portal IPT de MINVU`+(fi.intercomunal?`; en su territorio aplica el ${fi.intercomunal}.`:'.')+` En las áreas sin planificación urbana rigen el artículo 55 de la Ley General de Urbanismo y Construcciones y las normas de la OGUC.`));
  const zM=String(PX.manual||'').trim();
  if(q&&q.zona&&PR){const z=PR.propZona(q.zona);
   X.push(P_(`${PMP?'El recinto P1':'El terreno del proyecto'}${M.direccion||(P.claves&&P.claves.direccion)?' ('+(M.direccion||P.claves.direccion)+')':''} se emplaza en la zona ${z.cod}${z.nom&&z.nom!==z.cod?' ('+z.nom.replace(z.cod,'').trim()+')':''} del plan regulador${q.dist?`, que corresponde a la zona más cercana al punto indicado (${q.dist} m), por ubicarse este sobre la vialidad`:''}.`));
   const rz=[];if(z.uperm)rz.push(['Usos permitidos',z.uperm]);if(z.uproh)rz.push(['Usos prohibidos',z.uproh]);
   if(rz.length){X.push(T(['Norma','Zona '+z.cod],rz,[2238,6600],{num:false}));X.push(CAP('Usos de suelo de la zona '+z.cod,'MINVU, zonificación PRC en GeoIDE (2026), según ordenanza local'))}
   const kw=KW_USO;
   if(kw&&z.uperm){const ok=kw[0].test(z.uperm),no=z.uproh&&kw[0].test(z.uproh)&&!ok;X.push(P_(ok?`El uso de ${kw[1]} está entre los usos permitidos de la zona, por lo que el proyecto es compatible con el instrumento de planificación vigente. Esta compatibilidad se acreditará con el Certificado de Informaciones Previas (CIP) de la Dirección de Obras Municipales.`:no?`El uso de ${kw[1]} figura entre los usos prohibidos de la zona. El proyecto debe acreditar su compatibilidad mediante el Certificado de Informaciones Previas o evaluar otra localización.`:`El uso de ${kw[1]} no aparece en forma explícita en el resumen de usos de la zona; su compatibilidad se verificará con la ordenanza local y el Certificado de Informaciones Previas (CIP) de la Dirección de Obras Municipales.`))}}
  else if(zM)X.push(P_(`Según la información entregada por la institución, el terreno se emplaza en la zona ${zM} del plan regulador, compatibilidad que se acreditará con el Certificado de Informaciones Previas (CIP) de la Dirección de Obras Municipales.`));
  else X.push(PEND('zona del PRC donde se emplaza el terreno y sus usos permitidos (marcar el terreno en el mapa del paso de terreno o adjuntar el CIP)'));
  if(q&&q.lu===false)X.push(P_('El punto se ubica fuera del límite urbano, por lo que la construcción requiere el informe favorable del artículo 55 de la Ley General de Urbanismo y Construcciones (SEREMI MINVU y SAG).'));
  if(q&&q.riesgo&&q.riesgo.length&&PR){const rr=q.riesgo.map(r=>PR.propRiesgo(r));X.push(P_(`El terreno se encuentra dentro de ${rr.length>1?'las áreas':'el área'} ${rr.map(r=>(r.cod?r.cod+' ':'')+(r.nom||'')).join('; ')} definida${rr.length>1?'s':''} por el instrumento. Conforme al artículo 2.1.17 de la OGUC, la edificación requiere un estudio fundado de riesgo, elaborado por un profesional especialista y aprobado por el organismo competente, que determine las obras de mitigación; su costo se incorpora al presupuesto de la iniciativa.`))}
  else if(q&&PR)X.push(P_('El punto no se ubica en áreas de riesgo definidas por el instrumento de planificación vigente.'));
  if(PMP&&PR&&PX.D){const o=PMP.lista(P).slice(1).filter(p=>p.ubic).map(p=>{const w=PR.consultar(PX.D,p.ubic[0],p.ubic[1]),z=w&&w.zona&&PR.propZona(w.zona);if(!z)return '';const r=(w.riesgo||[]).map(x=>PR.propRiesgo(x)).map(x=>[x.cod,x.nom].filter(Boolean).join(' '));return `El recinto ${p.cod}${p.nom?' ('+p.nom+')':''} se emplaza en la zona ${z.cod}${r.length?`, dentro de área de riesgo (${r.join('; ')}), por lo que requiere el estudio fundado del artículo 2.1.17 de la OGUC`:''}.`}).filter(Boolean);if(o.length)X.push(P_(o.join(' ')+' La compatibilidad de uso de cada recinto se acredita con su propio Certificado de Informaciones Previas.'))}
  X.push(...FIG('prc'));
  if(fi&&fi.prc&&fi.prc.url_ordenanza)X.push(P_([R('Ordenanza local disponible en: ',{it:true}),R(fi.prc.url_ordenanza,{it:true,size:17})],{al:AlignmentType.LEFT}));}
 X.push(H2('Población'));
 if(X3){const C3=X3.com,Rg=X3.reg,Pa=X3.pais;
  X.push(P_(`Según el Censo de Población y Vivienda 2024 del INE, ${com} cuenta con ${fmt(C3.pob)} habitantes (${fmt(C3.h)} hombres y ${fmt(C3.m)} mujeres), que representan el ${pct(C3.pob/Rg.pob)} del total regional (${fmt(Rg.pob)} habitantes).`));
  X.push(T(['Censo 2024','País','Región','Comuna de '+com],[['Población censada',fmt(Pa.pob),fmt(Rg.pob),fmt(C3.pob)],['Hombres',fmt(Pa.h),fmt(Rg.h),fmt(C3.h)],['Mujeres',fmt(Pa.m),fmt(Rg.m),fmt(C3.m)],['Viviendas',fmt(Pa.viv),fmt(Rg.viv),fmt(C3.viv)],['Hogares',fmt(Pa.hog),fmt(Rg.hog),fmt(C3.hog)]],[2838,2000,2000,2000]));X.push(CAP('Población, viviendas y hogares','INE, Censo 2024'));
  if(FG.pir)X.push(...FIG('pir'));else if(ctx.pirPng){X.push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:120},children:[new ImageRun({type:'png',data:ctx.pirPng,transformation:{width:520,height:390},altText:{title:'Pirámide poblacional',description:'Pirámide poblacional de '+com+', Censo 2024',name:'piramide'}})]}));X.push(CAP('Pirámide poblacional de '+com,'INE, Censo 2024'));}
  const G5=['0 a 14 años','15 a 29 años','30 a 44 años','45 a 64 años','65 años y más'],gi=[[0,3],[3,6],[6,9],[9,13],[13,18]];
  X.push(T(['Grupo de edad','Hombres','Mujeres','Total','%'],gi.map(([a,b],i)=>{const h=C3.pir.slice(a,b).reduce((x,y)=>x+y,0),m=C3.pir.slice(18+a,18+b).reduce((x,y)=>x+y,0);return [G5[i],fmt(h),fmt(m),fmt(h+m),pct((h+m)/C3.pob)]}).concat([bold(['Total',fmt(C3.h),fmt(C3.m),fmt(C3.pob),'100,0%'])]),[2638,1600,1600,1600,1400]));X.push(CAP('Población por grupo de edad y sexo','INE, Censo 2024'));X.push(...FU('pob'));}
 else if(num(d.pobComuna)){X.push(P_(`Según el Censo de Población y Vivienda 2024 del INE, ${com} cuenta con ${fmt(num(d.pobComuna))} habitantes`+(num(d.pobRegion)?`, que representan el ${pct(num(d.pobComuna)/num(d.pobRegion))} del total regional (${fmt(num(d.pobRegion))} habitantes).`:'.')));}
 else X.push(PEND('población comunal según Censo 2024'));
 X.push(H2('Características socioeconómicas'));
 if(X3){const C3=X3.com,Rg=X3.reg,Pa=X3.pais,pp=(a,k)=>pct(a[k]/a.pob);
  X.push(P_(`En ${com}, el ${pp(C3,'rur')} de la población vive en zonas rurales, el ${pp(C3,'ext')} es de nacionalidad extranjera, el ${pp(C3,'pue')} se considera perteneciente a un pueblo indígena u originario y el ${pp(C3,'dis')} presenta alguna discapacidad. La escolaridad promedio de las personas de 25 años y más es de ${fmt1(C3.esc)} años.`+(num(d.hacin)?` El ${fmt1(num(d.hacin))}% de las viviendas presenta hacinamiento (${fmt(num(d.hacinViv))} viviendas).`:'')));
  X.push(T(['Indicador (Censo 2024)','País','Región','Comuna'],[['Población rural',pp(Pa,'rur'),pp(Rg,'rur'),pp(C3,'rur')],['Población extranjera',pp(Pa,'ext'),pp(Rg,'ext'),pp(C3,'ext')],['Pueblos indígenas u originarios',pp(Pa,'pue'),pp(Rg,'pue'),pp(C3,'pue')],['Población con discapacidad',pp(Pa,'dis'),pp(Rg,'dis'),pp(C3,'dis')],['Escolaridad promedio (25 años y más)',fmt1(Pa.esc),fmt1(Rg.esc),fmt1(C3.esc)]].concat(num(d.hacin)?[['Viviendas con hacinamiento','5,7%','s/d',fmt1(num(d.hacin))+'%']]:[]),[3238,1800,1800,2000]));X.push(CAP('Características socioeconómicas','INE, Censo 2024'));X.push(...FU('socio'));X.push(...FIG('socio'));}
 else X.push(num(d.hacin)?P_(`El ${fmt1(num(d.hacin))}% de las viviendas de la comuna presenta hacinamiento (${fmt(num(d.hacinViv))} viviendas), según el Censo 2024.`):PEND('características socioeconómicas (hacinamiento, escolaridad, actividad económica)'));
 X.push(H2('Índice de Pobreza Comunal'));
 if(num(d.pobreza)&&!(X3&&X3.pobz&&X3.pobz.ing&&!(P.edit||{})['diag.pobreza'])){X.push(P_(`La tasa de pobreza por ingresos de la comuna es de ${fmt1(num(d.pobreza))}%, equivalente a ${fmt(num(d.pobrezaPers))} personas`+(num(d.extrema)?`, y la pobreza extrema alcanza el ${fmt1(num(d.extrema))}% (${fmt(num(d.extremaPers))} personas).`:'.')));
  const rows=[['Pobreza por ingresos',fmt1(num(d.pobreza))+'%',fmt(num(d.pobrezaPers))]];if(num(d.extrema))rows.push(['Pobreza extrema',fmt1(num(d.extrema))+'%',fmt(num(d.extremaPers))]);
  X.push(T(['Indicador','Porcentaje','Personas'],rows,[4238,2300,2300]));X.push(CAP('Índice de pobreza comunal',d.fuentePobreza||'Estimación comunal MDSF (SAE 2024)'));}
 else if(X3&&X3.pobz&&X3.pobz.ing){const z=X3.pobz,N=X3.nivel,pp=v=>v==null?'–':fmt1(v)+'%';
  X.push(P_(`Según las estimaciones comunales de pobreza del Ministerio de Desarrollo Social y Familia (metodología de estimación para áreas pequeñas, SAE), la tasa de pobreza por ingresos ${z.ing[0]} de ${com} es de ${fmt1(z.ing[1])}% (intervalo ${fmt1(z.ing[2])}% a ${fmt1(z.ing[3])}%)`+(z.mul?` y la pobreza multidimensional${z.mul[0]&&z.mul[0]!==z.ing[0]?' (última estimación publicada, '+z.mul[0]+')':''} alcanza el ${fmt1(z.mul[1])}% (intervalo ${fmt1(z.mul[2])}% a ${fmt1(z.mul[3])}%)`:'')+`. A nivel regional, estas tasas son ${pp(N.reg.pobIng)} y ${pp(N.reg.pobMul)}, respectivamente.`));
  X.push(T(['Indicador (estimación SAE)','Comuna','Región','País'],[['Pobreza por ingresos ('+z.ing[0]+')',pp(z.ing[1]),pp(N.reg.pobIng),pp(N.pais.pobIng)],['Pobreza multidimensional'+(z.mul&&z.mul[0]?' ('+z.mul[0]+')':''),pp(z.mul&&z.mul[1]),pp(N.reg.pobMul),pp(N.pais.pobMul)]],[3838,1666,1666,1668]));X.push(CAP('Índice de pobreza comunal','MDSF, estimaciones comunales SAE; promedios regional y nacional ponderados por población'));}
 else X.push(PEND('índice de pobreza comunal'));
 X.push(...FU('pobreza'));
 X.push(H2('Desarrollo Urbano'));
 if(X3&&(X3.perm.length||Object.keys(X3.si).length)){
  if(X3.perm.length){const t=X3.perm.reduce((a,r)=>a+r[1],0),y0=X3.perm[0][0],y1=X3.perm.at(-1)[0];
   X.push(P_(`Entre ${y0} y ${y1} se autorizaron en ${com} ${fmt(t)} viviendas mediante permisos de edificación, con un promedio de ${fmt(t/X3.perm.length)} viviendas al año`+(X3.vivd?`. Según el Censo 2024, la comuna cuenta con ${fmt(X3.vivd[0])} viviendas particulares ocupadas y ${fmt(X3.vivd[1])} desocupadas.`:'.')));
   X.push(T(['Año','Viviendas autorizadas','Superficie autorizada (m²)'],X3.perm.map(r=>[String(r[0]),fmt(r[1]),fmt(r[2])]),[2838,3000,3000]));X.push(CAP('Permisos de edificación de viviendas','MINVU-INE, Permisos de edificación'));X.push(...FIG('perm'));}
  X.push(...FU('urbano'));
  const SI=[['BPU_7','Distancia a centros de salud primaria','m'],['BPU_8','Jornadas médicas diarias en APS por 10.000 hab.',''],['BPU_3','Distancia a establecimientos de educación básica','m'],['BPU_1','Distancia a establecimientos de educación inicial','m'],['BPU_20','Distancia a plazas públicas','m'],['BPU_22','Distancia a parques públicos','m'],['BPU_29','Áreas verdes públicas por habitante','m²/hab'],['BPU_25','Distancia a paraderos de transporte público mayor','m'],['IS_40','Manzanas con veredas en buen estado','%'],['IS_31','Viviendas que requieren mejoras de materialidad o servicios','%'],['IS_32','Requerimiento de viviendas nuevas urbanas','viv.'],['EA_93','Cobertura de ciclovías sobre la red vial','%'],['DE_28','Víctimas mortales en siniestros de tránsito por 100.000 hab.',''],['IS_58a','Víctimas de delitos violentos por 10.000 hab.','']].filter(r=>X3.si[r[0]]);
  if(SI.length){X.push(P_(`El Sistema de Indicadores y Estándares de Desarrollo Urbano (SIEDU) del INE entrega para el área urbana de ${com} los siguientes indicadores de acceso a bienes públicos, vivienda y movilidad:`));
   X.push(T(['Indicador SIEDU','Valor','Año'],SI.map(r=>{const v=X3.si[r[0]];return [r[1],(r[2]==='m'||r[2]==='viv.'?fmt(v[0]):fmt1(v[0]))+(r[2]?' '+r[2]:''),String(v[1])]}),[5638,1900,1300],{}));X.push(CAP('Indicadores de desarrollo urbano','INE, SIEDU'));}
  X.push(PEND('instrumentos de planificación territorial vigentes (PRC, PLADECO) y su relación con el proyecto'));}
 else X.push(PEND('desarrollo urbano de la comuna (instrumentos de planificación, crecimiento habitacional)'));
 if(X3){const N=X3.nivel,e=N.com.edu,er=N.com.edr,ne=Object.values(e).reduce((a,b)=>a+b,0),est=X3.zona.length?X3.c0.est||[]:[];
  X.push(H2('Equipamiento y Servicios Comunales'));
  X.push(P_(`La comuna de ${com} cuenta con ${fmt(est.length)} establecimientos públicos de salud y ${fmt(ne)} establecimientos educacionales vigentes`+(ne?` (${fmt(e.M+e.SLEP)} municipales o de Servicio Local de Educación, ${fmt(e.PS)} particulares subvencionados y ${fmt(e.PP)} particulares pagados)`:'')+(er.mat?`, con una matrícula total de ${fmt(er.mat)} estudiantes, asistencia promedio de ${fmt1(er.asis)}% y tasa de aprobación de ${fmt1(er.apr)}%.`:'.')));
  X.push(...FIG('oferta'));
  if(ne){X.push(T(['Educación (MINEDUC)','Comuna','Región','País'],[['Establecimientos municipales y SLEP',fmt(e.M+e.SLEP),fmt(N.reg.edu.M+N.reg.edu.SLEP),fmt(N.pais.edu.M+N.pais.edu.SLEP)],['Particulares subvencionados',fmt(e.PS),fmt(N.reg.edu.PS),fmt(N.pais.edu.PS)],['Particulares pagados',fmt(e.PP),fmt(N.reg.edu.PP),fmt(N.pais.edu.PP)],['Matrícula total',fmt(er.mat),fmt(N.reg.edr.mat),fmt(N.pais.edr.mat)],['Asistencia promedio',fmt1(er.asis)+'%',fmt1(N.reg.edr.asis)+'%',fmt1(N.pais.edr.asis)+'%'],['Tasa de aprobación',fmt1(er.apr)+'%',fmt1(N.reg.edr.apr)+'%',fmt1(N.pais.edr.apr)+'%'],['Tasa de retiro',fmt1(er.ret)+'%',fmt1(N.reg.edr.ret)+'%',fmt1(N.pais.edr.ret)+'%']],[3838,1666,1666,1668]));X.push(CAP('Oferta y resultados educacionales','MINEDUC, directorio de establecimientos y rendimiento '+(X3.c0.edr?X3.c0.edr[0]:'')));X.push(...FIG('edu'));}
  X.push(...FU('edu'));
  const F=N.com.fin,FR=N.reg.fin,FP=N.pais.fin;
  if(F.ing&&!(op&&op.sinGestion)){X.push(H2('Gestión Municipal')); // en un concurso para organizaciones, las finanzas municipales no respaldan la operación
  const pc=(a,b)=>b?fmt(a*1e6/b):'–',sh=(a,b)=>b?fmt1(a/b*100)+'%':'–';
   X.push(P_(`En ${F.anio}, la Municipalidad de ${com} registró ingresos totales por $${fmt(F.ing)} millones, de los cuales el ${sh(F.ipp,F.ing)} corresponde a ingresos propios permanentes y el ${sh(F.fcm,F.ing)} al Fondo Común Municipal. El gasto en inversión alcanzó $${fmt(F.inv)} millones (${sh(F.inv,F.gas)} del gasto total). Estos antecedentes permiten dimensionar la capacidad municipal para asumir los costos de operación y mantención del proyecto.`));
   X.push(T(['Finanzas municipales '+F.anio,'Comuna','Región','País'],[['Ingresos totales (MM$)',fmt(F.ing),fmt(FR.ing),fmt(FP.ing)],['Ingreso total por habitante ($)',pc(F.ing,F.pob),pc(FR.ing,FR.pob),pc(FP.ing,FP.pob)],['Ingresos propios permanentes / ingresos',sh(F.ipp,F.ing),sh(FR.ipp,FR.ing),sh(FP.ipp,FP.ing)],['Fondo Común Municipal / ingresos',sh(F.fcm,F.ing),sh(FR.fcm,FR.ing),sh(FP.fcm,FP.ing)],['Gasto en personal / gasto total',sh(F.per,F.gas),sh(FR.per,FR.gas),sh(FP.per,FP.gas)],['Gasto en inversión / gasto total',sh(F.inv,F.gas),sh(FR.inv,FR.gas),sh(FP.inv,FP.gas)]],[3838,1666,1666,1668]));X.push(CAP('Indicadores de finanzas municipales','SUBDERE, SINIM'));X.push(...FU('municipio'));}}
 };
 const ganttT=(total)=>{
 // El motor (core/calc_engine.js) ajusta la carta Gantt al plazo en días: la tabla, el calendario y los estados de pago usan las mismas actividades.
 const PC0=typeof PerfilaCore!=='undefined'?PerfilaCore:null,cr0=P.crono||{};let RcG=null;
 if(PC0&&PC0.calcularCronograma&&num(cr0.dias)){try{RcG=PC0.calcularCronograma({inicio:cr0.inicio||null,plazo_dias:num(cr0.dias),actividades:P.gantt.map(g=>({actividad:String(g[0]||''),mes_inicio:num(g[1]),mes_termino:num(g[2])}))},num(total)||1)}catch(e){}}
 const GT=RcG&&RcG.actividades.length?RcG.actividades.map(a=>[a.actividad,a.mes_inicio,a.mes_termino]):P.gantt;
 {const nm=Math.max(12,...GT.map(g=>num(g[2])));const cw=Math.floor(5400/nm),gw=[W-cw*nm].concat(Array(nm).fill(cw));
 const gc=(w,fill,t,center,b)=>new TableCell({width:{size:w,type:WidthType.DXA},margins:{left:center?0:80,right:0},borders:{top:brd,bottom:brd,left:brd,right:brd},shading:fill?{type:ShadingType.SOLID,fill,color:fill}:undefined,children:[new Paragraph({alignment:center?AlignmentType.CENTER:AlignmentType.LEFT,children:t?[R(t,{size:center?14:17,bold:b,color:fill==='1F4E79'?'FFFFFF':undefined})]:[]})]});
 X.push(Object.assign(new Table({width:{size:gw.reduce((a,b)=>a+b,0),type:WidthType.DXA},columnWidths:gw,rows:[new TableRow({tableHeader:true,children:[gc(gw[0],GRH,'Actividad / Mes',false,true)].concat(Array.from({length:nm},(_,i)=>gc(cw,GRH,String(i+1),true,true)))}),...GT.map(([n,a,b])=>new TableRow({cantSplit:true,children:[gc(gw[0],null,n)].concat(Array.from({length:nm},(_,i)=>gc(cw,(i+1>=num(a)&&i+1<=num(b))?'1F4E79':null,(i+1>=num(a)&&i+1<=num(b))?'■':'',true)))}))]}),{__t:{h:['Actividad / Mes'].concat(Array.from({length:nm},(_,i)=>String(i+1))),r:GT.map(([n,a,b])=>[n].concat(Array.from({length:nm},(_,i)=>i+1>=num(a)&&i+1<=num(b)?'■':'')))}}));
 X.push(CAP('Carta Gantt','elaboración propia'));}
 // Plazo con fechas y estados de pago: los calcula el motor (core/calc_engine.js), sin IA.
 {const PC=typeof PerfilaCore!=='undefined'?PerfilaCore:null,cr=P.crono||{};
  if(PC&&PC.calcularCronograma&&num(total)>0&&(num(cr.dias)||String(cr.ep||'').trim()||cr.inicio)){try{
   const Rc=PC.calcularCronograma({inicio:cr.inicio||null,plazo_dias:num(cr.dias)||null,actividades:P.gantt.map(g=>({actividad:String(g[0]||''),mes_inicio:num(g[1]),mes_termino:num(g[2])})),avance_pct:String(cr.ep||'').split(/[;\s]+/).filter(Boolean).map(num)},num(total));
   if(Rc.plazo_dias||Rc.inicio_txt)X.push(P_(`Las obras se ejecutan en ${Rc.plazo_dias?fmt(Rc.plazo_dias)+' días corridos':fmt(Rc.meses_obra)+' meses'}${Rc.inicio_txt?`, a partir de ${Rc.inicio_txt}`:''}${Rc.termino_obras_txt?`, con término estimado el ${Rc.termino_obras_txt}`:''}.`));
   if(Rc.inicio&&Rc.actividades.length){X.push(T(['Actividad','Desde','Hasta','Meses'],Rc.actividades.map(a=>[a.actividad,a.desde||'–',a.hasta||'–',String(a.meses)]),[4238,1700,1700,1200],{num:false}));X.push(CAP('Calendario de actividades','elaboración propia'))}
   if(Rc.estados_pago.length){X.push(P_(`Los estados de pago siguen el avance físico de la obra${Rc.avance_supuesto?' (avance mensual parejo)':''} y suman el total de la inversión:`));
    X.push(T(['Estado de pago','Mes','Avance del mes','Avance acumulado','Monto $','Acumulado $'],Rc.estados_pago.map(e=>['N° '+e.n,e.periodo||('Mes '+e.mes),fmt1(e.avance_pct)+'%',fmt1(e.acumulado_pct)+'%',fmt(e.monto_clp),fmt(e.acumulado_clp)]).concat([bold(['Total','','100%','',fmt(num(total)),''])]),[1300,1700,1300,1400,1569,1569]));
    X.push(CAP('Programación financiera por estado de pago','elaboración propia'))}}catch(e){console.warn('crono',e)}}}
 };
 // Pie del presupuesto como el Excel del arquitecto (a partir del total con IVA).
 const RESUMEN=(total,ggPct)=>{total=Math.round(num(total));const sub=Math.round(total/1.19),gg=num(ggPct),neto=gg?Math.round(sub/(1+gg/100)):sub;
  return [bold(['Costo neto',fmt(neto)])].concat(gg?[['Gastos generales y utilidades '+fmt1(gg)+'%',fmt(sub-neto)],bold(['Subtotal',fmt(sub)])]:[]).concat([['IVA 19%',fmt(total-sub)],bold(['Valor total',fmt(total)])])};
 // Planos y fotografías que sube el usuario (paso de localización).
 const FOTOS=()=>(P.imgs||[]).filter(f=>f&&/^data:image\/(jpeg|png);base64,/.test(f.src||'')).flatMap(f=>{const b64=f.src.split(',')[1];let data;try{data=typeof atob==='function'?Uint8Array.from(atob(b64),c=>c.charCodeAt(0)):Buffer.from(b64,'base64')}catch(e){return []}
  nF++;const w=560,h=Math.round(w*(num(f.h)||3)/(num(f.w)||4));return [new Paragraph({alignment:AlignmentType.CENTER,spacing:{before:120},keepNext:true,children:[new ImageRun({type:/png/.test(f.src.slice(0,20))?'png':'jpg',data,transformation:{width:w,height:h},altText:{title:f.t||'Imagen',description:f.t||'Imagen',name:'img'+nF}})]}),
   new Paragraph({spacing:{before:60,after:220},alignment:AlignmentType.CENTER,children:[R('Figura '+nF+': '+(f.t||'Imagen del proyecto')+' / Fuente: '+(f.fuente||M.institucion||'elaboración propia'),{size:17,it:true})]})]});
 const G2=(typeof PerfilaG2!=='undefined'?PerfilaG2:(typeof require!=='undefined'?require('./gen2.js'):null));
 const G3=(typeof PerfilaV!=='undefined'?PerfilaV:(typeof require!=='undefined'?require('./gen3.js'):null));
 if(G3&&G3.esVia(P)){G3.doc({D,X,H1,H2,P_,R,T,CAP,FIG,FG,FU,PEND,FALTA,LI,LIS,txt,PP,bold,ZUSO,fmt,fmt1,fmt2,pct,num,lines,cap4,ganttT,RESUMEN,FOTOS,W,AZ,X3,P,M,K,com,ctx});}
 else if(G2&&G2.esGen(P)){G2.doc({D,X,H1,H2,P_,R,T,CAP,FIG,FG,FU,PEND,FALTA,LI,LIS,txt,PP,bold,ZUSO,fmt,fmt1,fmt2,pct,num,lines,cap4,ganttT,RESUMEN,FOTOS,W,AZ,X3,P,M,K,com,ctx});}
 else{
 // ---------- Portada ----------
 const instLines=['MINISTERIO DE SALUD',servicio?'SERVICIO DE SALUD '+servicio.toUpperCase():'SERVICIO DE SALUD [COMPLETAR]',M.region?'REGIÓN '+M.region.toUpperCase().replace(/^REGIÓN\s+(DE\s+)?/,''):'REGIÓN [COMPLETAR]',(M.institucion||'').toUpperCase()].filter(Boolean);
 instLines.forEach((t,i)=>X.push(new Paragraph({spacing:{before:i?0:200,after:0},children:[R(t,{size:15,bold:true,color:'808080'})]})));
 const tit=(M.nombre||'Construcción Servicio de Atención Primaria de Urgencia de Alta Resolución').replace(/^copia de( ejemplo)?:?\s*/i,'').replace(/,\s*[^,]*$/,'').replace(/\s*\(SAR\)\s*.*$/,'').replace(/Resolutividad/i,'Resolución');
 X.push(new Paragraph({spacing:{before:3600,after:0},alignment:AlignmentType.CENTER,children:[R(tit.toUpperCase(),{bold:true,size:24,color:AZ})]}));
 X.push(new Paragraph({alignment:AlignmentType.CENTER,children:[R(('SAR '+(nomSAR||'[ESTABLECIMIENTO]')).toUpperCase(),{bold:true,size:24,color:AZ})]}));
 X.push(new Paragraph({spacing:{before:300},alignment:AlignmentType.CENTER,children:[R('COMUNA DE '+com.toUpperCase(),{bold:true,size:22,color:AZ})]}));
 X.push(new Paragraph({spacing:{before:240},alignment:AlignmentType.CENTER,children:[R('CÓDIGO BIP '+((typeof PerfilaCoh!=='undefined'?PerfilaCoh.bip(M.idi):M.idi)||'[POR ASIGNAR]'),{bold:true,size:22,color:AZ})]}));
 X.push(new Paragraph({spacing:{before:2600},alignment:AlignmentType.CENTER,children:[R(com+', '+(M.fecha||'[mes y año]'))]}));
 // ---------- Índice ----------
 X.push(new Paragraph({pageBreakBefore:true,spacing:{after:240},border:{bottom:{style:BorderStyle.SINGLE,size:8,color:AZ,space:4}},children:[R('ÍNDICE',{bold:true})]}));
 X.push(new TableOfContents('Índice',{hyperlink:true,headingStyleRange:'1-2'}));
 X.push(new Paragraph({pageBreakBefore:true,children:[]}));
 // ---------- 1. Presentación ----------
 X.push(H1('Presentación'));X.push(H2('Política Sectorial'));X.push(...txt(P.textos.politica,'política sectorial'));X.push(...FU('politica'));
 X.push(H2('Alcance Dispositivos SAR'));X.push(...txt(P.textos.alcance,'alcance del dispositivo SAR'));X.push(...FU('alcance'));
 // ---------- 2. Objetivos ----------
 X.push(H1('Objetivos'));X.push(H2('Objetivo general'));X.push(...txt(P.objetivos.general,'objetivo general'));
 X.push(H2('Objetivos Específicos'));X.push(...LIS(P.objetivos.especificos,'objetivos específicos'));X.push(...FU('objetivos'));X.push(...FIG('objetivos'));
 // ---------- 3. Caracterización del área de estudio ----------
 const NIVN=['Sin nivel','Primario','Secundario','Terciario'];
 X.push(H1('Caracterización del área de estudio'));
 X.push(H2('Definición territorial de la Red '+(servicio?'del Servicio de Salud '+servicio:'del Servicio de Salud')));
 if(X3&&X3.ssComunas.length){X.push(P_(`La comuna de ${com} forma parte de la red asistencial del Servicio de Salud ${X3.ss}, que comprende ${X3.ssComunas.length===1?'la comuna de '+X3.ssComunas[0]:'las comunas de '+yList(X3.ssComunas)}, con una población total de ${fmt(X3.ssPob)} habitantes según el Censo 2024.`));
  X.push(T(['Comuna','Población Censo 2024','Establecimientos públicos'],X3.ssTabla.map(r=>[r[0],fmt(r[1]),fmt(r[2])]).concat([bold(['Total',fmt(X3.ssPob),fmt(X3.ssTabla.reduce((a,r)=>a+r[2],0))])]),[3838,2500,2500]));X.push(CAP('Comunas de la red del Servicio de Salud '+X3.ss,'INE, Censo 2024; DEIS, establecimientos de salud'));X.push(...FU('ss'));X.push(...FIG('ss'));}
 else X.push(PEND('subredes y comunas que componen la red del Servicio de Salud'+(servicio?' '+servicio:'')));
 X.push(H2('Red de Atención de Urgencia de la Red'));
 if(X3&&X3.urgSS.length){const cnt=t=>X3.urgSS.filter(r=>r[2]===t).length;
  X.push(P_(`La red de urgencia del Servicio de Salud ${X3.ss} cuenta con `+[['UEH','unidades de emergencia hospitalaria'],['SAR','SAR'],['SAPU','SAPU'],['SUR','servicios de urgencia rural (SUR)']].filter(([t])=>cnt(t)).map(([t,n])=>`${cnt(t)} ${n}`).join(', ').replace(/, ([^,]*)$/,' y $1')+'.'+(K.hospitales?` La red de urgencia de la comuna deriva los casos de mayor complejidad a ${K.hospitales}.`:'')));
  X.push(T(['Comuna','Dispositivo de urgencia','Tipo'],X3.urgSS.map(r=>[r[0],r[1],r[2]]),[2300,5138,1400],{num:false}));X.push(CAP('Dispositivos de urgencia de la red','DEIS, establecimientos de salud vigentes'));X.push(...FU('urg'));if(SAL())X.push(...SAL().equidad(ES,X3,com));}
 else X.push(K.hospitales?P_(`La red de urgencia de la comuna deriva los casos de mayor complejidad a ${K.hospitales}.`):PEND('dispositivos de urgencia de la red (APS, SAPU, SAR y hospitales)'));
 if(SAL())X.push(...SAL().servicio(ES,X3,com));
 if(SAL())X.push(...SAL().conectividad(ES,P,X3,com));
 X.push(H2('Subred'));
 if(X3&&X3.zona.length){X.push(P_(`A continuación se presentan los establecimientos públicos de salud ${X3.zona.length>1?'de las comunas del área de influencia':'de la comuna'}, según su nivel de atención.`));
  const rows=[];X3.zona.forEach(z=>{const by=[1,2,3].map(n=>z.est.filter(e=>e[2]===n).map(e=>e[0]));const nr=Math.max(1,...by.map(b=>b.length));for(let i=0;i<nr;i++)rows.push([i===0?z.n:'',by[0][i]||'',by[1][i]||'',by[2][i]||''])});
  X.push(T(['Comuna','Nivel primario','Nivel secundario','Nivel terciario'],rows,[1600,3238,2000,2000],{num:false}));X.push(CAP('Red de establecimientos por nivel de atención','DEIS, establecimientos de salud vigentes'));X.push(...FU('subred'));X.push(...FIG('red'));}
 else X.push(PEND('establecimientos de la subred por nivel de atención (primario, secundario y terciario)'));
 if(SAL()&&SAL().produccion){const pa=SAL().produccion(ES,X3,com);if(pa.length){X.push(H2('Producción de la atención primaria'));X.push(...pa)}X.push(...SAL().redComunal(ES,X3,com))}
 // ---------- 4. Antecedentes Comunales ----------
 X.push(H1('Antecedentes Comunales'));cap4(FU);
 // ---------- 5. Salud Pública ----------
 X.push(H1('Salud Pública Humanizada y Eficiente'));
 X.push(H2('Índice Dependencia demográfica'));
 if(X3){const C3=X3.com,Rg=X3.reg,Pa=X3.pais,f=v=>fmt1(v);
  X.push(P_(`El índice de dependencia demográfica de ${com} es de ${f(C3.idep)} personas menores de 15 y mayores de 64 años por cada 100 personas de 15 a 64 años (región ${f(Rg.idep)}; país ${f(Pa.idep)}). El índice de vejez alcanza ${f(C3.ivej)} personas de 65 años y más por cada 100 menores de 15 años y el índice de masculinidad es de ${f(C3.imasc)} hombres por cada 100 mujeres.`));
  X.push(T(['Índice','Comuna','Región','País'],[['Índice de masculinidad',f(C3.imasc),f(Rg.imasc),f(Pa.imasc)],['Índice de dependencia',f(C3.idep),f(Rg.idep),f(Pa.idep)],['Índice de vejez',f(C3.ivej),f(Rg.ivej),f(Pa.ivej)]],[3838,1666,1666,1668]));X.push(CAP('Índices de masculinidad, dependencia y vejez','INE, Censo 2024'));X.push(...FU('dep'));
  X.push(P_('Estas medidas permiten evaluar la carga que sustenta la población potencialmente activa. Al aumentar el índice de dependencia, una mayor proporción de menores de 15 años y adultos mayores depende de la población en edad activa, lo que incide en la demanda de atención de salud.'));}
 else if(num(d.pob014)&&num(d.pob65)&&num(d.pobComuna)){const act=num(d.pobComuna)-num(d.pob014)-num(d.pob65);X.push(P_(`El índice de dependencia demográfica de la comuna es de ${fmt1((num(d.pob014)+num(d.pob65))/act*100)} personas menores de 15 y mayores de 64 años por cada 100 personas de 15 a 64 años (Censo 2024).`));}
 else X.push(PEND('índice de dependencia demográfica'));
 X.push(H2('Situación Previsional'));X.push(...FU('prev'));{const sp=SAL()?SAL().previsional(ES,X3,com):[];if(sp.length)X.push(...sp);else X.push(PEND('población según previsión de salud (FONASA por tramo, ISAPRE) y población inscrita validada'))}
 X.push(H2('Principales Indicadores Epidemiológicos de la Población'));
 if(X3&&X3.vit.length){const ult=X3.vit.at(-1);
  X.push(P_(`En ${ult[0]} se registraron en ${com} ${fmt(ult[1])} nacimientos y ${fmt(ult[2])} defunciones, lo que equivale a una tasa de natalidad de ${fmt1(ult[1]/X3.com.pob*1000)} y una tasa de mortalidad general de ${fmt1(ult[2]/X3.com.pob*1000)} por cada 1.000 habitantes.`));
  X.push(T(['Año','Nacimientos','Tasa de natalidad (‰)','Defunciones','Tasa de mortalidad (‰)'],X3.vit.map(r=>[String(r[0]),fmt(r[1]),fmt1(r[1]/X3.com.pob*1000),fmt(r[2]),fmt1(r[2]/X3.com.pob*1000)]),[1238,1800,2000,1800,2000]));X.push(CAP('Natalidad y mortalidad general','INE, Estadísticas Vitales; tasas sobre población Censo 2024'));X.push(...FIG('vit'));X.push(...FU('vit'));
  {const ep=SAL()?SAL().epidemiologia(ES,X3,com):[];if(ep.length)X.push(...ep);else X.push(PEND('mortalidad infantil y mortalidad por grupos de edad (DEIS)'))}}
 else X.push(PEND('natalidad, mortalidad general, mortalidad infantil y mortalidad por grupos de edad (DEIS)'));
 X.push(H2('Morbilidad'));X.push(...FU('morb'));{const mb=SAL()?SAL().morbilidad(ES,X3,com):[];if(mb.length)X.push(...mb);else X.push(PEND('principales causas de morbilidad de la población (REM y DEIS)'))}X.push(...TR_('epi'));
 // ---------- 6. Red de Urgencia de la Comuna ----------
 X.push(H1('Red de Urgencia de la Comuna'));
 if(X3){const u=X3.zona.flatMap(z=>z.est.filter(e=>e[3]).map(e=>[z.n,e[0],e[3]]));
  X.push(u.length?P_(`La red de urgencia ${X3.zona.length>1?'del área de influencia':'de la comuna'} está compuesta por ${u.length===1?'un dispositivo':u.length+' dispositivos'}: `+u.map(r=>`${r[1]} (${r[2]})`).join('; ')+'.'):PEND('dispositivos de urgencia de la comuna'));}
 const tot=d.red.reduce((a,r)=>a+num(r[1]),0);
 {const ru=SAL()?SAL().redUrgencia(ES,X3,com):[];if(ru.length){X.push(H2('Producción de la red de urgencia'));X.push(...ru)}}
 if(d.red.length&&tot||!(X3&&X3.sal&&X3.sal.urg&&X3.sal.urg.length))X.push(H2('Morbilidad Consultas de urgencia'));
 if(d.red.length&&tot){X.push(P_(`La red de urgencia de atención primaria de la comuna registró ${fmt(tot)} atenciones en el último año, ${d.red.length===1?'todas en un mismo dispositivo':`distribuidas en ${d.red.length} dispositivos`}.`));X.push(T(['Establecimiento','Atenciones','%'],d.red.map(r=>[r[0],fmt(num(r[1])),pct(num(r[1])/tot)]).concat([bold(['Total',fmt(tot),'100,0%'])]),[4838,2200,1800]));X.push(CAP('Atenciones de urgencia',d.redDeis?'MINSAL-DEIS, Atenciones de Urgencia '+d.redDeis:'Informe de producción del Servicio de Salud'));X.push(...FIG('aten'));X.push(...FU('aten'));}
 else if(!(X3&&X3.sal&&X3.sal.urg&&X3.sal.urg.length))X.push(PEND('consultas de urgencia por establecimiento de la red comunal'));
 // ---------- 7. Identificación del Problema ----------
 X.push(H1('Identificación del Problema'));X.push(...FU('problema'));
 X.push(H2('Problemática de Salud (Árbol de Problemas)'));
 X.push(P.problema.central?P_([R('Problema central: ',{bold:true}),R(P.problema.central)]):PEND('problema central'));
 X.push(P_([R('Causas',{bold:true})]));X.push(...CEdet(P,'causas','c','causas'));
 X.push(P_([R('Efectos',{bold:true})]));X.push(...CEdet(P,'efectos','e','efectos'));X.push(...FIG('arbol'));X.push(...FU('arbol'));
 const alc=De.alcance||'inscrita',zon=(De.zonaPob&&De.zonaPob.length?De.zonaPob.map(r=>r[0]):[com].concat(De.zona||[])).filter(Boolean),pA=num(De.pobArea),pct_=num(De.pctPublico)||100,yb=(x=>x.length>1?x.slice(0,-1).join(', ')+' y '+x.at(-1):x[0]||'')(zon);
 X.push(H2('Área de Estudio e Influencia'));
 X.push(P_(`El área de estudio corresponde a la comuna de ${com}.`+(alc==='comunal'?' El área de influencia del proyecto es de carácter comunal: el SAR atenderá a la población de toda la comuna.':alc==='intercomunal'?` El área de influencia del proyecto es de carácter intercomunal y comprende las comunas de ${yb||'[comunas]'}.`:alc==='regional'?` El área de influencia del proyecto es de carácter regional y comprende la Región ${(M.region||'[región]').replace(/^Región\s+(de\s+)?/i,'')}.`:'')+(d.influencia?' '+d.influencia:'')));
 X.push(H2('Determinación del Área de Influencia'));X.push(...FU('influencia'));
 if(alc==='inscrita')X.push(De.sectores?P_(`El área de influencia del proyecto corresponde a ${/^(el |la |los |las |tod[oa]s? |sector|barrio|villa|poblaci|comuna)/i.test(String(De.sectores).trim())?String(De.sectores).trim().replace(/^(El|La|Los|Las|Sector|Sectores)\b/,m=>m.toLowerCase()).replace(/^sectores/,'los sectores').replace(/^sector /,'el sector '):'los sectores '+De.sectores}`+(num(De.pobSectores)?`, con una población de ${fmt(num(De.pobSectores))} habitantes según el Censo.`:'.')):PEND('sectores o unidades vecinales del área de influencia'));
 else{X.push(P_(`La población del área de influencia se determina con el Censo de Población y Vivienda 2024 del INE y alcanza ${fmt(pA)} habitantes.`));
  if(alc==='intercomunal'&&De.zonaPob&&De.zonaPob.length){X.push(T(['Comuna','Población Censo 2024'],De.zonaPob.map(r=>[r[0],fmt(r[1])]).concat([bold(['Total',fmt(pA)])]),[5338,3500]));X.push(CAP('Población del área de influencia','INE, Censo 2024'));X.push(...FIG('zona'));}}
 X.push(H2('Análisis e Identificación de la Población Objetivo'));X.push(...FU('pobobj'));
 if(!num(De.pobObj))X.push(PEND('población objetivo'));
 else if(alc==='inscrita')X.push(P_(`La población objetivo del proyecto es de ${fmt(num(De.pobObj))} personas en el año ${De.base}.`+(De.respaldo?' '+De.respaldo:'')));
 else X.push(P_(pct_<100?`La población objetivo corresponde a la población beneficiaria del sistema público de salud dentro del área de influencia, estimada en el ${fmt1(pct_)}% de sus habitantes, lo que equivale a ${fmt(num(De.pobObj))} personas en el año ${De.base}.`+(De.respaldo?' '+De.respaldo:''):`La población objetivo corresponde a la totalidad de la población del área de influencia, ${fmt(num(De.pobObj))} personas en el año ${De.base}.`+(De.respaldo?' '+De.respaldo:'')));
 X.push(H2('Proyección Población Objetivo'));
 X.push(P_(`La población objetivo se proyecta con una tasa de crecimiento anual de ${fmt2(num(De.crec))}%`+(De.fuenteCrec?`, ${De.fuenteCrec}.`:'.')));
 X.push(T(['Año','Población objetivo'],C.proy.slice(0,11).map(r=>[String(r[0]),fmt(r[1])]),[4419,4419]));X.push(CAP('Proyección población objetivo',(P.demanda||{}).alcance==='inscrita'?'elaboración propia con la población inscrita validada del establecimiento y la tasa de crecimiento indicada':'elaboración propia en base a Censo 2024'));X.push(...FU('proy'));
 // ---------- 8. Oferta actual y proyectada ----------
 X.push(H1('Oferta actual y proyectada'));
 X.push(H2(/^(CESFAM|CECOSF|CES|SAPU|SAR|SUR|Centro|Hospital|Posta|Consultorio)\b/i.test(estab)?estab:(P.claves&&P.claves.reemplazaSapu?'SAPU ':'Establecimiento ')+(estab||'actual')));X.push(...txt(String(P.textos.oferta||'').replace(/ funciona en \[superficie\] m² y/,'').replace(/( y|, que) registró \[número\] atenciones en el último año/,''),'descripción del establecimiento'));
 X.push(H2('Administración actual'));X.push(M.institucion?P_(`El establecimiento es administrado por ${M.institucion}.`):PEND('entidad administradora'));X.push(...FU('admin'));
 X.push(H2('Ubicación Geográfica'));X.push(K.direccion?P_(`El establecimiento se ubica en ${K.direccion}, comuna de ${com}.`):PEND('dirección y ubicación del establecimiento'));
 X.push(H2('Descripción Física'));{const e=TR_('exist',{h2:false});if(e.length)X.push(...e);else if(num(d.supActual))X.push(P_(`El establecimiento funciona actualmente en una superficie de ${fmt1(num(d.supActual))} m².`));else X.push(PEND('superficie y recintos actuales'))}X.push(...FU('fisica'));
 X.push(H2('Oferta Actual'));X.push(num(De.produccion)?P_(`En el último año el SAPU realizó ${fmt(num(De.produccion))} atenciones de urgencia.`):PEND('producción actual de atenciones de urgencia'));X.push(...FU('oferta'));
 {const TR=(typeof PerfilaTerr!=='undefined'?PerfilaTerr:null);const ev=P.ev||{};if(TR&&TR.evSeccion&&((ev.cat||[]).length||(ev.enc||[]).length||(ev.conteo||[]).length)){X.push(...TR.evSeccion({H2,P_,T,CAP,PEND,FIG},{ev,tema:'salud'}))}}
 // ---------- 9. Estimación de la Demanda ----------
 X.push(H1('Estimación de la Demanda'));
 X.push(H2('Atenciones Esperadas'));
 X.push(P_(`Se entenderá por atenciones esperadas el número de atenciones de urgencia que se espera requiera la población en un año calendario determinado. Se estiman con un coeficiente de ${fmt2(num(De.coef))} consultas de urgencia por habitante al año.`));
 X.push(T(['Año','Población objetivo','Atenciones esperadas'],C.proy.slice(0,11).map(r=>[String(r[0]),fmt(r[1]),fmt(r[2])]),[2238,3300,3300]));X.push(CAP('Proyección atenciones de urgencia','elaboración propia'));X.push(...FU('demanda'));
 X.push(H2('Estimación de Demanda y de Brechas'));const sup=P.proyecto.pma.reduce((a,r)=>a+num(r[1]),0);
 X.push(P_(`Las atenciones esperadas alcanzan ${fmt(C.at1)} en el año base, frente a una producción actual de ${fmt(num(De.produccion))} atenciones, lo que representa una brecha de ${fmt(C.at1-num(De.produccion))} atenciones al año.`));
 X.push(T(['Indicador','Situación actual','Con proyecto','Brecha'],[['Superficie (m²)',num(d.supActual)||!RS?fmt1(num(d.supActual)):RS.marca('P'),mR(RF.pma,fmt1(sup)),num(d.supActual)||!RS?mR(RF.pma,fmt1(sup-num(d.supActual))):RS.marca('P')],['Atenciones al año',fmt(num(De.produccion)),fmt(C.at1),fmt(C.at1-num(De.produccion))]],[2838,2000,2000,2000]));X.push(CAP('Estimación de demanda y brechas','elaboración propia'));X.push(...FU('brecha'));
 X.push(H2('Recursos Humanos'));X.push(...FU('rrhh'));if(P.costosReferencia&&String(P.proyecto.rrhh||'').trim()===ejem().proyecto.rrhh)X.push(PEND('recursos humanos adicionales del proyecto'));else X.push(...LIS(P.proyecto.rrhh,'recursos humanos adicionales'));X.push(P_('La dotación por estamento y turno, con sus horas y su costo, se presenta en "Costos Operacionales y de Mantención".'));if(P.proyecto.rrhhCosto)X.push(...PP(P.proyecto.rrhhCosto));
 // ---------- 10. Infraestructura ----------
 X.push(H1('Infraestructura'));
 X.push(P_('Se incorpora el modelo prototipo propuesto por el MINSAL en el terreno en donde se emplazará el SAR.'));X.push(...FU('infra'));
 X.push(...TR_('pma',{h2:false}));
 X.push(H2('Demanda de Equipos y Equipamiento'));X.push(...FU('equipos'));
 X.push(...TR_('eq',{h2:false}));
 // ---------- 11. Proyecto Definitivo ----------
 X.push(H1('Proyecto Definitivo'));
 X.push(...txt(P.textos.alternativaBase,'situación base optimizada'));
 X.push(P_('Se analizaron las siguientes alternativas de solución:'));
 X.push(T(['Alternativa','Descripción','Terreno'],P.alts.map(a=>[a.nombre,a.desc||'–',(a.terreno||'–')+(num(a.valorTerreno)?' ('+$(num(a.valorTerreno))+')':'')]),[1500,4638,2700],{num:false}));X.push(CAP('Alternativas de solución','elaboración propia'));X.push(...FU('alts'));
 X.push(H2('Estado y condiciones del terreno'));X.push(...txt(P.textos.localizacion,'estado y condiciones del terreno'));X.push(...FU('terreno'));
 X.push(H2('Ubicación del proyecto'));const rolV=/[1-9]/.test(String(K.rol||''))&&/^\d{1,6}(\s*-\s*\d{1,5})?$/.test(String(K.rol||'').trim())?K.rol:'';X.push(K.direccion||rolV?P_(`El proyecto se emplaza en ${K.direccion||'[dirección]'}`+(rolV?`, rol de avalúo ${rolV}`:'')+(num(K.supTerreno)?`, en un terreno de ${fmt(num(K.supTerreno))} m²`:'')+'.'):PEND('dirección, rol y superficie del terreno'));X.push(...FU('ubic'));X.push(...TR_('sitio'));
 X.push(H2('Autorización Sanitaria'));X.push(...FU('autsan'));X.push(...TR_('norma',{h2:false}));
 // ---------- 12. Presupuesto ----------
 X.push(H1('Presupuesto'));X.push(...FU('pres'));
 const by=re=>C.inv.filter(r=>re.test(r.item));const sumM=a=>a.reduce((x,r)=>x+r.mercado,0);
 const cons=by(/dise|consult|ito|inspec/i),obras=C.inv.filter(r=>r.clase==='obra'&&!cons.includes(r)),eqs=C.inv.filter(r=>(r.clase==='eq'||r.clase==='eqm')&&!/veh|ambul/i.test(r.item)),veh=by(/veh|ambul/i);
 // Cada total se imprime después de la tabla que lo origina.
 X.push(H2('Consultorías'));X.push(...FU('cons'));X.push(...TR_('cons',{h2:false}));
 X.push(H2('Obras civiles'));X.push(P_('Considera la ejecución de la totalidad de las obras definidas en los proyectos de arquitectura, cálculo estructural y especialidades.'));X.push(...TR_('obra',{h2:false}));X.push(...FU('obras'));
 X.push(H2('Equipos y equipamientos'));X.push(P_('El detalle por recinto se presenta en "Demanda de Equipos y Equipamiento". Los totales por clase de bien son los siguientes:'));if(sumM(eqs))X.push(T(['Ítem','Costo total $'],eqs.map(r=>[mR(esEq(r)?RF.eq:RF.eqm,r.item),fmt(r.mercado)]).concat([bold(['Total equipos y equipamiento',fmt(sumM(eqs))])]),[5838,3000]),CAP('Totales de equipos y equipamiento','elaboración propia, valores con IVA'));else X.push(PEND('equipos y equipamientos'));X.push(...FU('eqs'));
 X.push(H2('Vehículos'));X.push(sumM(veh)?P_(`Para la implementación del modelo SAR se incorpora un vehículo equipado como ambulancia básica${RF.veh?'':`, cuyo valor es de ${$(sumM(veh))}`}.`):PEND('vehículos'));X.push(...FU('veh'));
 X.push(H2('Gastos administrativos'));X.push(num(P.invAdm)?P_(`Contempla los gastos asociados a impresiones y publicaciones necesarias para la gestión del proyecto, por ${$(num(P.invAdm))}.`):PEND('gastos administrativos'));X.push(...FU('adm'));
 X.push(H2('Otros Gastos'));X.push(num(P.invOtros)?P_(`Incluye los permisos requeridos para la ejecución de la obra, los aportes financieros reembolsables y otros gastos asociados, por ${$(num(P.invOtros))}.`):PEND('otros gastos (permisos y aportes reembolsables)'));X.push(...FU('otros'));
 X.push(T(['Ítem','Monto $'],[[mR(RF.cons,'Consultorías'),fmt(sumM(cons))],[mR(RF.obra,'Obras civiles'),fmt(sumM(obras))],[mR(RF.eq||RF.eqm,'Equipos y equipamientos'),fmt(sumM(eqs))],[mR(RF.veh,'Vehículos'),fmt(sumM(veh))],['Gastos administrativos',fmt(num(P.invAdm))],['Otros gastos',fmt(num(P.invOtros))],bold(['Total',fmt(C.invTotal)])],[5838,3000]));X.push(CAP('Resumen del presupuesto','elaboración propia, valores con IVA'));X.push(...FU('presres'));
 // ---------- 13. Carta Gantt ----------
 X.push(H1('Carta Gantt'));X.push(...FU('gantt'));ganttT();
 // ---------- 14. Costos ----------
 X.push(H1('Costos'));X.push(...FU('costos'));
 X.push(H2('Costos de Inversión'));X.push(P_(`Los costos de inversión representan el valor de los recursos empleados en la etapa de ejecución para la adquisición del activo fijo. Para el SAR ${nomSAR||''} el costo total de inversión ${RF.inv?'se presenta en el resumen del presupuesto, con sus montos referenciales por validar':`es el total del resumen del presupuesto`}.`.replace('SAR  ','SAR ')));
 X.push(H2('Costos Operacionales y de Mantención'));X.push(P_('En este acápite se valorizan el recurso humano y los bienes y servicios de consumo para operar el SAR. Estos costos son solventados en parte por el Ministerio de Salud y la diferencia por la entidad administradora.'));
 X.push(...TR_('dot',{h2:false}));X.push(...FU('rrhhcosto'));
 X.push(H2('Costos de Bienes y Servicios de Consumo'));X.push(num(C.COm.bys)?P_(`Corresponden a la compra de bienes de consumo y servicios necesarios para el funcionamiento del SAR${RF.bys?'':`, por ${$(C.COm.bys)} al año`}.`):PEND('bienes y servicios de consumo'));X.push(...FU('bys'));
 X.push(H2('Costos de Operación'));
 X.push(T(['Ítem','Costo anual $'],[[mR(RF.pers,'Recursos humanos'),fmt(C.COm.pers)],[mR(RF.bys,'Bienes y servicios de consumo'),fmt(C.COm.bys)],bold(['Total costo de operación',fmt(C.COm.pers+C.COm.bys)])],[5838,3000]));X.push(CAP('Costos de operación',listaE(P).some(k=>/^op/.test(k))?'elaboración propia; '+[esEst(P,'op.pers')?'personal':'',esEst(P,'op.bys')?'bienes y servicios':''].filter(Boolean).join(' y ')+' según el '+REFC.convenio:'elaboración propia'));
 X.push(H2('Costos de Mantención'));X.push(P_('Se refiere a los recursos destinados a preservar la óptima operación de la infraestructura física, de los equipos y del equipamiento.'));
 X.push(T(['Ítem','% de la inversión','Costo anual $'],[['Obras civiles',fmt2(num(P.mant.obra))+'%',fmt(C.mM.obra)],['Equipos',fmt2(num(P.mant.eq))+'%',fmt(C.mM.eq)],['Equipamiento',fmt2(num(P.mant.eqm))+'%',fmt(C.mM.eqm)],bold(['Total mantención','',fmt(C.CMm)])],[4238,2300,2300]));X.push(CAP('Costos de mantención','Metodología APS 2025'));X.push(...FU('mant'));
 X.push(P_('Para efecto del financiamiento operacional de esta estrategia, la entidad administradora recibirá un aporte financiero vía convenio, que se redefine anualmente en el programa ministerial. La diferencia es financiada por la entidad administradora.'));
 X.push(T(['Ítem anual','Costo $','Aporte MINSAL $','Aporte local $'],C.finRows.map((r,i)=>[mR([RF.aporte||RF.pers,false,RF.aporteBys||RF.bys][i],r[0]),fmt(r[1]),fmt(r[2]),fmt(r[1]-r[2])]).concat([bold(['Total',fmt(C.finTot[0]),fmt(C.finTot[1]),fmt(C.finTot[0]-C.finTot[1])])]),[2838,2000,2000,2000]));X.push(CAP('Financiamiento de la operación',listaE(P).some(k=>/^fin/.test(k))?'elaboración propia; aporte estimado con el '+REFC.convenio:'elaboración propia'));X.push(...FU('fin'));
 // ---------- 15. Evaluación Social ----------
 X.push(H1('Evaluación Social'));X.push(...FU('eval'));
 X.push(P_('Una vez estimados los costos del proyecto, interesa conocer el costo unitario de la atención para el establecimiento SAR. Para ello se calcula el Costo Equivalente por Atención (CEA). Los costos estimados se corrigen por precios sociales para dar cuenta del verdadero costo que tiene para la sociedad el uso de esos recursos, y su suma anualizada se divide por el número de atenciones esperadas.'));
 X.push(P_([R('CEA = (CT×0,055 + CC×0,06881 + CE×0,09963 + Ceq×0,13267 + CO + CM) / atenciones esperadas',{bold:true})],{al:AlignmentType.CENTER}));
 X.push(P_('CEA: costo equivalente por atención; CT: costo del terreno; CC: costo de construcción; CE: costo de equipamiento; Ceq: costo de equipos; CO: costo de operación anual; CM: costo de mantención anual.'));
 X.push(P_('Los supuestos considerados son:'));['Tasa social de descuento de 5,5%','Valor de terreno recuperado en 100% al término de la vida útil del proyecto','Construcción con vida útil de 30 años','Vida útil de equipamiento de 15 años','Vida útil de equipos y vehículos de 10 años',(C.topada?'Atenciones esperadas: capacidad máxima de un SAR ('+fmt(C.den)+'), porque la demanda del año 10 la supera':'Atenciones esperadas: las del año 10 ('+fmt(C.den)+'), que no superan la capacidad máxima de un SAR')].forEach(t=>X.push(LI(t)));
 X.push(H2('Precios Sociales'));X.push(...FU('precios'));
 X.push(T(['Tasas y parámetros','Valor'],[['Tasa social de descuento','5,5%'],['Factor ajuste tasa de cambio','1,00'],['Tasa arancelaria promedio','0,71%'],['Impuesto al valor agregado','19%'],['Factor corrección MOC',fmt2(num(P.op.fPers))],['Factor corrección MOSC','0,95'],['Factor corrección MONC','0,91'],['Costo social carbono equivalente ($/ton)','71.801']],[5838,3000]));X.push(CAP('Precios sociales','MDSF, Precios Sociales 2026'));
 X.push(H2('Consolidado de Precios Sociales'));
 const f4=x=>x.toFixed(4).replace('.',',');X.push(T(['Ítem','Precio de mercado $','Factor','Precio social $'],C.inv.filter(r=>r.mercado).map(r=>[mR(esObra(r)?RF.obra:esCons(r)?RF.cons:esVeh(r)?RF.veh:esEqm(r)?RF.eqm:RF.eq,r.item),fmt(r.mercado),f4(r.social/r.mercado),fmt(r.social)]).concat([bold(['Total',fmt(C.invM),C.invM?f4(C.invS/C.invM):'–',fmt(C.invS)])]),[3438,2200,1000,2200]));X.push(CAP('Consolidado de precios sociales','elaboración propia. Factor = precio social dividido por precio de mercado'));
 X.push(T(['Costo anual','Precio de mercado $','Factor','Precio social $'],[[mR(RF.pers,'Recursos humanos'),C.COm.pers,C.COs.pers],[mR(RF.bys,'Bienes y servicios de consumo'),C.COm.bys,C.COs.bys],['Mantención',C.CMm,C.CMs]].filter(r=>r[1]).map(r=>[r[0],fmt(r[1]),f4(r[2]/r[1]),fmt(r[2])]).concat([bold(['Total anual',fmt(C.COm.pers+C.COm.bys+C.CMm),'',fmt(C.COs.pers+C.COs.bys+C.CMs)])]),[3438,2200,1000,2200]));X.push(CAP('Costos anuales a precios sociales','elaboración propia'));
 X.push(H2('Estructura de Costos y Cálculo de Indicadores'));
 {const rr=(n,k)=>[n].concat(C.alts.map(a=>fmt(a.comp[k])));const aw=Math.floor(4400/P.alts.length),cws=[W-aw*P.alts.length].concat(Array(P.alts.length).fill(aw));
 X.push(T(['Componente anual ($ sociales)'].concat(P.alts.map(a=>a.nombre)),[rr('Terreno (CT×0,055)','ter'),rr('Construcción (CC×0,06881)','cc'),rr('Equipamiento (CE×0,09963)','ce'),rr('Equipos (Ceq×0,13267)','ceq'),rr('Costo de operación (CO)','co'),rr('Costo de mantención (CM)','cm'),bold(['Costo anual equivalente'].concat(C.alts.map(a=>fmt(a.anual)))),['Atenciones esperadas'].concat(C.alts.map(()=>fmt(C.den))),bold(['CEA'].concat(C.alts.map(a=>$(a.cea))))],cws));X.push(CAP('Estructura de costos y cálculo del CEA','elaboración propia'));}
 if(RF.alguno)X.push(P_('El costo equivalente por atención se calculó con los valores marcados como referenciales en este documento. Es un resultado preliminar y se vuelve a calcular cuando esos valores se reemplazan por los del proyecto.'));
 X.push(...flujoSAR(P,C,{H2,P_,T,CAP,bold}));
 {const AG=(typeof PerfilaAg!=='undefined'?PerfilaAg:null);const aj=String((P.textos||{}).altJust||'').trim()||(AG&&AG.altJustSar?AG.altJustSar(P):'');if(aj){X.push(H2('Fundamento de la elección entre alternativas'));aj.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean).forEach(x=>X.push(P_(x)))}}
 X.push(...FU('estructura'));
 // ---------- Conclusiones ----------
 {const RI=(P.ris||[]).filter(r=>r&&String(r[0]||'').trim());if(RI.length){const est=e=>!e.trim()||/adjuntar|pendiente/i.test(e)?'Pendiente':/no aplica/i.test(e)?'No aplica':'Adjunto';X.push(H1('Antecedentes de la postulación'));X.push(P_('Los antecedentes que exigen los Requisitos de Información Sectorial (RIS) de Atención Primaria para esta etapa se encuentran en el siguiente estado a la fecha de este documento:'));X.push(T(['Antecedente','Estado'],RI.map(r=>[r[0],est(String(r[1]||''))]),[6838,2000],{num:false}));X.push(CAP('Antecedentes de la postulación y su estado','RIS de Atención Primaria'))}}
 X.push(H1('Conclusiones'));
 X.push(P_(`De acuerdo con los antecedentes presentados en el estudio preinversional, el proyecto busca reducir el déficit de atención de urgencia de la comuna de ${com}, cuya demanda esperada alcanza ${fmt(C.at1)} atenciones al año frente a una producción actual de ${fmt(num(De.produccion))}.`));
 X.push(P_(`Para la evaluación se analizaron ${P.alts.length} alternativas: `+P.alts.map((a,i)=>`${a.nombre}, ${(a.desc||'').replace(/\.$/,'')}, con un CEA de ${$(C.alts[i].cea)}`).join('; ')+'.'));
 const empA=C.alts.length>1&&C.alts.every(x=>Math.abs(x.cea-A.cea)/A.cea<0.001);X.push(P_(`${empA?'La alternativa seleccionada':'La alternativa de menor costo equivalente por atención'} es ${an.nombre}, con ${$(A.cea)} por atención y una inversión total de ${$(C.invTotal)}.${empA?' Las alternativas tienen un costo similar, por lo que la elección se apoya en las condiciones del terreno y la localización.':''} ${RF.alguno?'Estos valores son preliminares hasta validar los costos referenciales. ':''}Los resultados de la evaluación social respaldan la construcción del SAR${nomSAR?' '+nomSAR:''} en la comuna de ${com}.`));
 X.push(P_('En síntesis:'));X.push(...FU('concl'));
 }
 {const PD=P.pptoDet;if(PD&&(PD.items||[]).length&&((G3&&G3.esVia(P))||(G2&&G2.esGen(P)))){
  X.push(H1('Anexo: presupuesto detallado por partida'));
  X.push(P_(`Detalle del presupuesto oficial del proyecto${PD.archivo?` (archivo "${PD.archivo}")`:''}, con cantidades y precios unitarios netos. Los gastos generales y utilidades y el IVA se agregan al final.`));
  const rows=[];let cap=null,sub=0;const cierra=()=>{if(cap!=null&&cap!=='')rows.push(bold(['','Total '+cap.replace(/^\S+\s+/,'').toLowerCase(),'','','',fmt(Math.round(sub))]))};
  PD.items.forEach(r=>{const c=r[6]||'';if(c!==cap){cierra();cap=c;sub=0;if(c)rows.push(bold([c.split(' ')[0],c.replace(/^\S+\s+/,''),'','','','']))}sub+=num(r[5]);rows.push([String(r[0]||''),String(r[1]||''),String(r[2]||''),fmt2(num(r[3])),fmt(Math.round(num(r[4]))),fmt(Math.round(num(r[5])))])});cierra();
  X.push(T(['Cód.','Partida','Unidad','Cantidad','P. unitario $','Total $'],rows,[850,3150,800,1000,1400,1638],{izq:[1,2]}));X.push(CAP('Presupuesto detallado por partida','presupuesto oficial del proyecto'));
  if((G3&&G3.esVia(P))||((P.g||{}).partidas||[]).some(r=>num(r&&r[2])>0))X.push(P_('El resumen con gastos generales, utilidades e IVA se presenta en "Presupuesto".'));else{X.push(T(['Resumen','Monto $'],RESUMEN(PD.total,num(PD.gg)*100),[5838,3000]));X.push(CAP('Resumen del presupuesto','presupuesto oficial del proyecto'))}}}
 // Anexos y hoja de ruta (cierre.js) y, al final, el análisis después de cada tabla y gráfico (analisis.js y analistab.js). Los escribe el código, sin IA.
 if(typeof PerfilaCierre!=='undefined')PerfilaCierre.word({X,H1,P_,T,CAP},P);
 if(typeof PerfilaAnalisis!=='undefined')PerfilaAnalisis.inserta(X,P,G3&&G3.esVia(P)?G3.calc(P):G2&&G2.esGen(P)?G2.calc(P):C,X3,P_);
 {const ti=X.findIndex(x=>x instanceof TableOfContents);if(ti>=0&&TOC.length)X[ti]=new TableOfContents('Índice',{hyperlink:true,headingStyleRange:'1-2',cachedEntries:TOC.map(e=>({title:e.title,level:e.level,page:''}))})}
 const doc=new Document({creator:'Avra Projects',title:'Preinversional '+(M.nombre||''),
  styles:{default:{document:{run:{font:'Arial',size:SZ}}},paragraphStyles:[
   {id:'Heading1',name:'Heading 1',basedOn:'Normal',next:'Normal',quickFormat:true,run:{font:'Arial',size:22,bold:true,color:'000000'},paragraph:{spacing:{before:320,after:160},keepNext:true,outlineLevel:0}},
   {id:'Heading2',name:'Heading 2',basedOn:'Normal',next:'Normal',quickFormat:true,run:{font:'Arial',size:SZ,bold:true,color:'000000'},paragraph:{spacing:{before:240,after:120},keepNext:true,outlineLevel:1}}]},
  numbering:{config:[{reference:'bul',levels:[{level:0,format:LevelFormat.BULLET,text:'•',alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:720,hanging:360}}}}]}]},
  features:{updateFields:true},
  sections:[{properties:{page:{size:{width:12240,height:15840},margin:{top:1417,bottom:1417,left:1701,right:1701}},titlePage:true},
   footers:{default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({children:[PageNumber.CURRENT],size:18})]})]}),first:new Footer({children:[new Paragraph({children:[]})]})},
   children:X.filter(x=>x&&!x.__vacio)}]});
 if(LREV.length&&ctx&&ctx._toc){const u=Array.from(new Set(LREV));(P.revNotas=P.revNotas||{})['documento']=u.slice(0,40)}
 return {doc,calc:C,obs:O,pend:PENDS,toc:TOC,limpieza:LREV,sinCont:titulosVacios(X)};
}
function fmt1(n){return (Math.round(n*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})}
function fmt2(n){return String(Math.round(n*100)/100).replace('.',',')}
// ---- Asistente: preguntas clave -> borrador completo (SAR) ----
const PROBLEMAS={
 diag:{t:'No hay imagenología ni laboratorio de apoyo',c:'Ausencia de apoyo diagnóstico de imagenología y laboratorio.',e:'Derivación de patologías de baja complejidad a centros de mayor complejidad por falta de exámenes.'},
 infra:{t:'La infraestructura actual es pequeña o disfuncional',c:'Infraestructura inadecuada, con espacios pequeños y disfuncionales que no cumplen los estándares de recintos sanitarios.',e:'Atenciones que no cumplen estándares de oportunidad o calidad.'},
 equipos:{t:'El equipamiento médico está obsoleto',c:'Equipamiento médico obsoleto o insuficiente.',e:'Menor capacidad resolutiva y mayor riesgo en la atención.'},
 demanda:{t:'La demanda supera la capacidad del SAPU',c:'Alta demanda asistencial que supera la capacidad del SAPU.',e:'Largos tiempos de espera e insatisfacción usuaria.'},
 hospital:{t:'Pacientes de baja complejidad congestionan el hospital',c:'Unidades de emergencia hospitalaria orientadas a pacientes graves, que reciben consultas de baja complejidad.',e:'Congestión de las urgencias hospitalarias y uso de recursos caros para patologías de baja complejidad.'},
 personal:{t:'Falta personal clínico',c:'Insuficiente personal de atención para la demanda.',e:'Atenciones con tiempos de espera prolongados.'},
 traslados:{t:'Faltan vehículos para traslados',c:'Baja cobertura de vehículos para traslados, crítica en otoño e invierno.',e:'Traslados por medios propios a hospitales de alta complejidad, con mayor costo en tiempo y movilización para los usuarios.'}
};
function clavesVacias(){return {fondo:'',tipo:'',comuna:'',region:'',institucion:'',servicioSalud:'',establecimiento:'',reemplazaSapu:true,produccion:0,supActual:0,hospitales:'',pobObj:0,sectores:'',alcance:'inscrita',zona:[],pctPublico:100,pobArea:0,terreno:'propio',direccion:'',rol:'',supTerreno:0,valorTerreno:0,problemas:['diag','infra','demanda','hospital'],costosRef:true,erd:'',pladeco:'',pladecoAnio:'',catVial:'',anchoLO:'',calzada:'',acera:'',generado:false};}
// Atenciones del SAPU que se reemplaza, si está en la red de urgencia de la comuna (DEIS). El usuario puede corregirlas.
function prodRed(P){const K=P.claves||{},n=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^(sapu|sar|sur)\s+/,'').trim(),e=n(K.establecimiento);if(!K.reemplazaSapu||e.length<4)return 0;const r=((P.diag||{}).red||[]).filter(x=>n(x[0])===e);return r.length===1?num(r[0][1]):0}
function generar(P,soloVacios){
 const K=P.claves,PR0=prodRed(P);if(PR0&&!num(K.produccion))K.produccion=PR0;
 const estRaw=K.establecimiento||'[establecimiento]',est=estRaw.replace(/^(SAPU|SAR)\s+/i,''),com=K.comuna||'[comuna]',ss=K.servicioSalud?'Servicio de Salud '+K.servicioSalud.replace(/^servicio de salud\s*/i,''):'el Servicio de Salud correspondiente',hosp=K.hospitales||'[hospitales de referencia]';
 const put=(k,v)=>{const cur=k.split('.').reduce((o,x)=>o[x],P);if(soloVacios&&cur&&String(cur).trim()&&cur!==0)return;const ks=k.split('.');let o=P;ks.slice(0,-1).forEach(x=>o=o[x]);o[ks.at(-1)]=v};
 put('meta.nombre',`Construcción Servicio de Atención Primaria de Urgencia de Alta Resolutividad (SAR) ${est}, ${com}`);const est0=/\b(sapu|sar|sur|ces|cesfam|cecosf|cosam|hospital|posta|consultorio|centro|establecimiento)\b/i.test(estRaw)||/^\[/.test(estRaw)?estRaw:(K.reemplazaSapu?'SAPU ':'establecimiento ')+estRaw;
 put('meta.comuna',K.comuna);put('meta.region',K.region);put('meta.institucion',K.institucion);
 if(K.fondo)P.meta.fuente=K.fondo;
 put('textos.politica',`La visión del Ministerio de Salud es que las personas, familias y comunidades tengan una vida más saludable. En coherencia con ella, la Subsecretaría de Redes Asistenciales busca posicionar la Atención Primaria de Salud (APS) como eje estratégico del sistema público, fortaleciendo su capacidad resolutiva y la integralidad de la atención bajo el modelo de Salud Familiar y Comunitaria.\n\nPese a los avances de la reforma de salud, persisten brechas de dotación, de equipamiento de apoyo diagnóstico y de infraestructura. Para acercar la atención de urgencia a las personas, el Ministerio de Salud definió la estrategia de Servicios de Atención Primaria de Urgencia de Alta Resolutividad (SAR), que continúan la atención de los SAPU, amplían su horario e incorporan apoyo diagnóstico de imagenología, laboratorio y telemedicina.\n\nEn este marco, ${/^el /i.test(ss)?ss:'el '+ss} coordina la red de urgencia en la que se integrará el dispositivo SAR propuesto para la comuna de ${com}. Este documento presenta el estudio preinversional del SAR ${est} para postular a la etapa de ejecución.`);
 put('textos.alcance',`El SAR ${est} formará parte de la red de urgencia de la comuna de ${com}. Funcionará en horario no hábil y atenderá la demanda categorizada C4 y C5 y una parte de C3, derivando a ${hosp} los casos de mayor complejidad. Incorpora procedimientos diagnósticos y terapéuticos, radiografía osteopulmonar, exámenes de laboratorio y telemedicina.`);
 put('objetivos.general',`Mejorar la accesibilidad, resolutividad y calidad de la atención de urgencia de la red de atención primaria en la comuna de ${com}.`);
 put('objetivos.especificos',[`Otorgar atención médica de urgencia oportuna a la población del área de influencia del SAR ${est}, en horarios alternos a los de la APS.`,`Gestionar la demanda de urgencia que requiere referencia desde y hacia ${hosp}.`,'Aplicar tratamientos y procedimientos que estabilicen o eviten el agravamiento de los pacientes.','Derivar y trasladar oportunamente y con seguridad los casos de mayor complejidad.','Coordinar la continuidad de la atención, refiriendo a los policonsultantes a su centro de salud de origen.','Disponer apoyo diagnóstico de imagenología y laboratorio para la red comunal.','Habilitar el dispositivo según la normativa de la autoridad sanitaria.'].join('\n'));
 put('diag.influencia',K.sectores?`El área de influencia directa corresponde ${/^sector /i.test(K.sectores)?'al '+K.sectores.replace(/^S/,'s'):'a '+K.sectores.trim().replace(/\.$/,'')}. ${/^el /i.test(est0)?'E'+est0.slice(1):'El '+est0} se ubica dentro de ella.`:`El área de influencia directa corresponde al territorio que actualmente atiende el ${est0}.`);
 put('diag.supActual',K.supActual);
 put('textos.oferta',K.reemplazaSapu?`Actualmente la atención de urgencia de atención primaria del sector se entrega en el ${/^sapu/i.test(est0)?est0:'SAPU '+est0}${[K.supActual?`funciona en ${K.supActual.toLocaleString('de-DE')} m²`:'',K.produccion?`registró ${Math.round(K.produccion).toLocaleString('de-DE')} atenciones en el último año`:''].filter(Boolean).join(' y ').replace(/^(?=.)/,', que ')}. `+(K.problemas.includes('infra')?'Sus recintos no cumplen los estándares de superficie para recintos sanitarios ni son funcionales en conjunto. ':'')+(K.problemas.includes('diag')?'No cuenta con imagenología ni laboratorio. ':'')+(K.problemas.includes('equipos')?'Su equipamiento médico está obsoleto. ':''):`Actualmente el sector no cuenta con un dispositivo de urgencia de atención primaria; la población consulta en ${hosp}.`);
 const sel=(K.problemas||[]).map(k=>PROBLEMAS[k]).filter(Boolean);
 put('problema.central',`Insuficiente capacidad resolutiva de la atención de urgencia de atención primaria en el área de influencia del ${est0}, lo que impide a la población acceder a una atención de urgencia oportuna y de calidad.`);
 put('problema.causas',sel.map(x=>x.c).join('\n'));
 put('problema.efectos',[...new Set(sel.map(x=>x.e).concat(sel.some(x=>/insatisfacci/i.test(x.e))?[]:['Insatisfacción usuaria.']))].join('\n'));
 put('demanda.pobObj',K.pobObj);if(K.alcance){P.demanda.alcance=K.alcance;P.demanda.zona=(K.zona||[]).slice();P.demanda.pctPublico=K.pctPublico==null?100:K.pctPublico;P.demanda.pobArea=K.pobArea||0;P.demanda.zonaPob=(K.zonaPob||[]).slice();}put('demanda.sectores',K.sectores);put('demanda.produccion',K.produccion);
 put('textos.alternativaBase',`La situación base optimizada, que mejora la gestión del dispositivo actual sin invertir en infraestructura, se descarta como solución, porque la superficie y la configuración del ${K.reemplazaSapu?'SAPU actual':'establecimiento actual'} no permiten incorporar imagenología, laboratorio ni los recintos exigidos por el prototipo SAR del Ministerio de Salud. Las medidas de gestión, como reforzar turnos, no resuelven la brecha de infraestructura ni de apoyo diagnóstico.`);
 const ter={propio:'Terreno propio del establecimiento, sin costo de adquisición',concesion:'Terreno en concesión o comodato a la institución',compra:'Terreno a adquirir'}[K.terreno];
 P.alts[0]={nombre:'A1',desc:`Construcción del SAR ${K.terreno==='compra'?'en el terreno a adquirir':'contiguo al '+est0}${K.direccion?', en '+K.direccion:''}${K.supTerreno?' ('+K.supTerreno.toLocaleString('de-DE')+' m²'+(K.rol?', rol '+K.rol:'')+')':''}`,terreno:ter,valorTerreno:K.terreno==='compra'?num(K.valorTerreno):0,cambiaLocalizacion:K.terreno==='compra'};
 if(!P.alts[1]||!P.alts[1].desc)P.alts[1]={nombre:'A2',desc:'Construcción en un terreno alternativo a adquirir en la comuna',terreno:'Compra',valorTerreno:0,cambiaLocalizacion:true};
 put('textos.localizacion',`El SAR se emplazará ${K.terreno==='compra'?'en un terreno a adquirir':'contiguo al '+est0}${K.direccion?', en '+K.direccion:''}, comuna de ${com}.`+(K.supTerreno?` El terreno tiene ${K.supTerreno.toLocaleString('de-DE')} m²`+(K.rol?` y rol ${K.rol}.`:'.'):'')+(K.terreno!=='compra'?' Esta ubicación mantiene la atención de urgencia en el sector al que la población ya está habituada a concurrir.':'')+' [Completar: normativa urbanística según Certificado de Informaciones Previas y obras previas necesarias].');
 if(K.costosRef){const R=ejemplo();if(!P.inv.some(r=>num(r.mercado))||!soloVacios){P.inv=R.inv;P.invOtros=0}
  if(!P.proyecto.pma.length||!soloVacios)P.proyecto.pma=R.proyecto.pma;
  put('proyecto.rrhh',R.proyecto.rrhh);if(!soloVacios||P.gantt.length<=4)P.gantt=R.gantt.filter(g=>!/bodega/i.test(g[0]));
  P.costosReferencia=true;
  // Operación, aporte y obras parten de referencias públicas con su fuente, nunca de los montos de otro proyecto.
  if(!soloVacios){P.op=Object.assign(P.op||{},{pers:0,bys:0});P.fin={minsalPers:0,minsalMant:0,minsalBys:0,respaldoMinsal:''}}estimar(P)}
 K.generado=true;return P;
}

const API={respaldo,cierre,refs,estimar,estCampos:()=>[...Object.keys(EST).filter(k=>/\./.test(k)),'inv'],flujoDatos,SAR,contexto,aggDC,PROBLEMAS,clavesVacias,generar,nuevo,ejemplo,calc,observaciones,buildDoc,hojaRevision,CAPS,CLASES,fmt,fmt1,pct,num};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else window.PreinvGen=API;
})();
