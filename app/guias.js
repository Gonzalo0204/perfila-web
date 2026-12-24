/* Perfila · Guías expertas por tipología para los agentes (PerfilaGuia).
   Cada punto: [tema, criterio, fuente + página, origen].
   Temas: arbol, oferta, dem, base, sol, terr, alt, oper, pol, dif (sección que lo usa), doc (antecedente que muestra el Normativo) y err (error típico que busca el Auditor).
   Origen: '' = está en la norma o metodología citada; 'real' = observación hecha por un analista en una revisión real; 'inf' = conclusión de Perfila a partir de la norma citada, no una observación recibida.
   A cada agente le llega solo lo de su sección y de la tipología del proyecto (tope MAX por sección), para no encarecer la IA. */
(function(root){
'use strict';
const FTE={
 MG:'Metodología General de Preparación y Evaluación de Proyectos, MDSF 2025',
 DEP:'Metodología de Infraestructura Deportiva, MDSF 2016',RDEP:'RIS Proyectos de Deportes 2026',
 REP:'RIS Espacios Públicos 2026',RPC:'RIS Construcción de Parques Urbanos 2026',RPM:'RIS Mejoramiento de Parques Urbanos 2026',
 ROC:'RIS Organizaciones Comunitarias 2026',VL:'Metodología de Vialidad Local, MDSF',RVL:'RIS Vialidad Local 2026',RRP:'RIS Rutas Peatonales',
 AP:'Metodología de Reemplazo de Alumbrado Público, MDSF 2014',RAP:'RIS Alumbrado Público 2026',
 ED:'Metodología de Infraestructura Educacional, MDSF 2016',RED:'RIS Educación Básica y Media 2026',PV:'Metodología de Educación Parvularia, MDSF 2024',
 APS:'Metodología de Atención Primaria de Salud, MDSF 2025',RAPS:'RIS Atención Primaria de Salud 2026',RPSR:'RIS Posta de Salud Rural 2026',
 RCU:'RIS Cultura 2026',RAM:'RIS Centros para Adultos Mayores 2026',APR:'Metodología de Agua Potable Rural, MDSF 2015',
 EP:'Metodología de Edificación Pública, MDSF 2024',RCS:'RIS Casetas Sanitarias 2026',RSP:'RIS Saneamiento de Poblaciones 2026',
 RCM:'RIS Cementerios Municipales 2026',RRS:'RIS Residuos Sólidos Domiciliarios 2026',RMM:'RIS Mercados Municipales 2026',RVS:'RIS Viviendas Sociales 2026',
 S31:'Instructivo de proyectos menores a 5.000 UTM, Gobierno de Santiago (Res. Ex. 453/2026)',FRIL:'Instructivo FRIL 2026, Gobierno de Santiago (Res. Ex. 694/2026)',
 C33:'Circular N° 33 del Ministerio de Hacienda',F8:'Bases del FNDR 8% (varían por región y año)',
 OBS1:'Observaciones de un analista del MDSF a proyectos deportivos (RATE FI, 2026)',OBS2:'Observaciones de un Gobierno Regional a un proyecto de alumbrado menor a 5.000 UTM',
 EJ:'Estudios preinversionales municipales revisados por Perfila'};

/* Guía base: sirve a las 74 tipologías y a todas las vías. */
const BASE=[
 ['arbol','El problema es un estado negativo que vive una población determinada, no la ausencia de una obra. Define a quién afecta, dónde y con qué indicador se mide.','MG 18-20'],
 ['arbol','Aclara si el problema es de cobertura insuficiente, de calidad deficiente o de ambas: las causas deben corresponder a ese tipo.','MG 18-19'],
 ['arbol','Cada efecto se respalda con evidencia y cada causa se verifica; se descartan las que ningún proyecto podría modificar o se dejan como contexto.','MG 19'],
 ['arbol','Árbol sin cuadros vacíos ni frases incompletas.','OBS1','real'],
 ['oferta','Describe la oferta como la capacidad de toda la red del área de influencia, pública y privada: ubicación, horario, capacidad y condiciones de acceso.','MG 27-28'],
 ['oferta','Si el problema es de calidad, el servicio existe: su oferta no es cero. Explica qué estándar no cumple y qué informe técnico lo respalda.','MG 28'],
 ['oferta','Explica por cada recinto su conservación, programación, uso y oferta efectiva.','OBS1','real'],
 ['oferta','Nombra uno a uno los recintos del catastro con su ubicación, tamaño y estado, explica por qué lo obsoleto no cuenta como capacidad útil y cierra con lo que falta.','EJ','inf'],
 ['dem','Delimita el área de influencia según dónde vive la población afectada y sus accesos, no solo por el límite comunal.','MG 22-23'],
 ['dem','Avanza de la población de referencia a la afectada y a la objetivo, y explica qué población queda postergada y por qué.','MG 24-25'],
 ['dem','La demanda y la oferta van en la misma unidad y período; explica el supuesto de proyección con criterio conservador.','MG 26, 29-30'],
 ['dem','La población objetivo corresponde a los usuarios de la obra elegida; no sobredimensiones el área.','OBS1','real'],
 ['base','Optimiza siempre la situación actual con medidas de gestión y de bajo costo, y di qué parte del problema resuelven. Si no se puede optimizar, explica por qué.','MG 28-29'],
 ['base','Muestra el déficit que queda después de optimizar: ese es el que justifica el proyecto.','MG 29-30'],
 ['sol','Describe la solución en lo físico y en lo operativo, y relaciona cada componente con una causa del problema.','MG 35'],
 ['sol','Traduce el déficit en la solución: el tamaño elegido se explica por la brecha, no por el terreno disponible.','EJ','inf'],
 ['terr','La localización se fundamenta por accesibilidad, servicios, uso de suelo permitido y amenazas naturales del lugar.','MG 33-34'],
 ['alt','Las alternativas resuelven el mismo problema con beneficios equivalentes y se diferencian de verdad en tamaño, localización o tecnología.','MG 32-33'],
 ['alt','No plantees una segunda alternativa evidentemente peor o forzada.','MG 34'],
 ['alt','El VAC y el CAE son costos: gana el menor. Nunca los describas como ganancia ni como VAN.','EJ','inf'],
 ['oper','Define quién administra, con qué recursos y cómo se financia cada año la operación y la mantención.','MG 35'],
 ['oper','Los costos de operación y mantención son solo los que agrega el proyecto respecto de la situación base.','OBS1','real'],
 ['oper','Detalla en qué consiste la mantención por partida, con su frecuencia si está en los datos.','EJ','inf'],
 ['pol','Cita el lineamiento de la Estrategia Regional y del PLADECO con su nombre exacto y explica en qué aporta la iniciativa a cada uno.','OBS1','real'],
 ['doc','Certificado de operación y mantención aprobado por el Concejo, con el monto anual.','OBS1','real'],
 ['doc','Documentos del terreno vigentes y con roles coherentes entre sí (dominio, hipotecas y gravámenes, informes previos, factibilidades).','OBS1','real'],
 ['doc','Comodato o concesión por todo el horizonte de evaluación, si el terreno no es propio.','OBS1','real'],
 ['err','El problema está escrito como falta de la obra.','MG 18'],
 ['err','La segunda alternativa no resuelve el mismo problema o no es factible.','MG 32-34'],
 ['err','Se dice que no hay oferta, pero el problema es la mala calidad de un servicio que sí existe.','MG 28']];

/* Guías por familia de tipologías. ids: tipologías SNI (catálogo) y de las vías regionales (gen3.js). */
const FAM=[
{id:'deporte',n:'Recintos deportivos',ids:['deporte','fril-cancha'],p:[
 ['arbol','Lo que se ve afectado es la práctica deportiva o la actividad física de la población. Distingue si es territorial (no hay o quedan lejos) o funcional (mal estado o mala gestión).','DEP 22'],
 ['arbol','Respáldalo con clubes y organizaciones, disciplinas preferidas, uso efectivo y distancia a los recintos más cercanos.','DEP 22, 32'],
 ['oferta','Por cada recinto: tipo de instalación, quién lo administra, si cobra, restricciones de acceso y horas disponibles a la semana.','DEP 24, 38-39'],
 ['oferta','Un recinto escolar cuenta como oferta solo si tiene acceso propio y está abierto a la comunidad.','RDEP 2'],
 ['dem','Distingue a quienes hoy practican y a los deportistas potenciales; expresa la demanda por actividad y por semana.','DEP 23, 36-37'],
 ['dem','Presenta las preferencias deportivas de la comuna por tramo de edad, si el dato está disponible.','OBS1','real'],
 ['base','Medidas típicas: reasignar horarios y espacios entre clubes, reparaciones menores y recuperar equipamiento subutilizado.','DEP 25, 40'],
 ['sol','Indica la modalidad deportiva (formativa, recreativa, competitiva o de alto rendimiento): define el estándar.','RDEP 2'],
 ['sol','Las luminarias y los camarines mejoran el servicio; no aumentan por sí solos la oferta deportiva.','RDEP 2'],
 ['alt','Compara ampliar o adecuar lo existente frente a una instalación nueva, o carpetas y estándares distintos para la misma demanda.','DEP 40'],
 ['alt','Si hay varias instalaciones con demandas distintas, cada una se justifica por separado.','DEP 20'],
 ['oper','El modelo de gestión explica quién asigna las horas, cómo acceden los clubes y el uso libre, y cómo se financia.','DEP 25'],
 ['doc','Plan o modelo de gestión del recinto, con horarios y responsables.','RDEP 6-7'],
 ['doc','Visación del Instituto Nacional de Deportes y encuesta de preferencias deportivas.','OBS1','real'],
 ['err','Se afirma que la iluminación o los camarines aumentan la oferta deportiva.','RDEP 2'],
 ['err','La demanda es solo la población total, sin explicar quién practica deporte.','DEP 23, 36','inf']]},
{id:'plaza',n:'Plazas y espacios públicos',ids:['espacio-publico','fril-plaza'],p:[
 ['arbol','Precisa el origen del deterioro del espacio (antigüedad, uso, diseño, falta de mantención) y cómo limita su uso por la comunidad.','REP 2-3'],
 ['oferta','Describe la red de espacios públicos del barrio: tamaño, distancia, servicios, calidad, usos actuales y costo de mantención.','REP 8-9'],
 ['oferta','Si el plan regulador tiene un área verde declarada y no materializada en el sector, menciónala.','REP 8'],
 ['dem','Caracteriza el barrio y a los usuarios por edad y sexo: niñez, personas mayores y personas con movilidad reducida usan el espacio de forma distinta.','REP 8-9'],
 ['sol','Relaciona cada zona (juegos, estar, circulación, arborización, iluminación) con un uso detectado en el diagnóstico.','REP 3, 8-9'],
 ['sol','Explica cómo se resuelven el recorrido accesible, los cruces seguros y la legibilidad del espacio.','REP 3-4'],
 ['terr','Aclara si el terreno es bien nacional de uso público, municipal o del SERVIU, y si es zona patrimonial.','REP 10, 12-13'],
 ['oper','Separa la mantención por partida: áreas verdes y riego, aseo, mobiliario, juegos, iluminación.','REP 12'],
 ['base','La sola mantención no es un proyecto: explica qué parte del deterioro ya no se resuelve manteniendo.','REP 2'],
 ['doc','Certificado de compromiso de mantención con montos.','REP 12, 14'],
 ['doc','Plano y expediente de accesibilidad universal (OGUC, art. 2.2.8).','REP 4'],
 ['doc','Presupuesto por unidad, sin partidas globales, con las especies vegetales por unidad.','REP 14'],
 ['err','Se describen obras de mantención como si fueran el proyecto.','REP 2'],
 ['err','La descripción promete componentes que no están en el presupuesto.','REP 14','inf']]},
{id:'parque',n:'Parques urbanos',ids:['parque-nuevo','parque-mejora'],p:[
 ['arbol','En un mejoramiento, el problema es la obsolescencia funcional, el incumplimiento de normas o el servicio inadecuado del parque que hoy se usa.','RPM 2'],
 ['oferta','Describe estado de los servicios, accesos, transporte público, flora y uso actual del parque o de los más cercanos.','RPM 3'],
 ['dem','El alcance de un parque es mayor que el de una plaza: fundamenta el área de influencia con accesos y transporte público.','RPC 5-6'],
 ['sol','Justifica cada actividad propuesta; si hay etapas, cada una debe funcionar por sí sola.','RPC 3-4'],
 ['sol','Piscinas, canchas reglamentarias y concesiones se fundamentan aparte, con su propia demanda.','RPC 5-6'],
 ['pol','Vincula la propuesta con los ámbitos de la Política Nacional de Parques Urbanos.','RPM 2-3'],
 ['terr','El predio debe ser bien nacional de uso público, del SERVIU, fiscal o municipal.','RPM 5'],
 ['oper','El modelo de gestión define programas, normas de uso, horarios, cuidado de especies y financiamiento de la mantención.','RPM 5'],
 ['doc','Parque de 2 hectáreas o más y, en mejoramientos, mantención vigente acreditada.','RPM 2'],
 ['doc','Costos de mantención, operación y administración por partida.','RPM 5'],
 ['err','Se incluyen componentes de otros sectores sin demanda propia.','RPC 5']]},
{id:'sede',n:'Sedes sociales y centros comunitarios',ids:['sede-social','fril-sede'],p:[
 ['arbol','Lo afectado es la vida organizada del barrio: dónde se reúnen hoy las organizaciones y qué actividades no pueden realizar.','ROC 3','inf'],
 ['oferta','Incluye los recintos propios de las organizaciones y los municipales que se facilitan para sus reuniones, con su capacidad y servicios.','ROC 3'],
 ['oferta','Revisa si hay otras iniciativas coincidentes en el sector e incorpóralas.','ROC 3'],
 ['dem','Dimensiona con el número de juntas de vecinos y organizaciones comunitarias que existen y sus socios.','ROC 3'],
 ['sol','El programa de recintos debe calzar con las actividades del modelo de gestión.','ROC 4'],
 ['terr','Describe deslindes, normativa y cabida del predio.','ROC 4'],
 ['oper','Explica actividades, horarios, normas de uso y quién administra.','ROC 4'],
 ['doc','Modelo de gestión con programa de actividades, horarios y responsables.','ROC 4'],
 ['doc','Certificado de operación y mantención concordante con el modelo de gestión.','ROC 6'],
 ['err','El programa de recintos incluye espacios que ninguna actividad usa.','ROC 4','inf']]},
{id:'vial',n:'Vialidad local y pavimentos',ids:['vial-local'],p:[
 ['arbol','El problema es el costo de circulación, la mala accesibilidad o las molestias a los vecinos (polvo, barro, anegamiento). La falta de pavimento no es el problema.','VL 10'],
 ['oferta','Describe por tramo la carpeta y su estado, el ancho, las redes, las aceras y qué ocurre en días de lluvia.','VL 8-9'],
 ['dem','La población corresponde a las viviendas que dan a los tramos y a los equipamientos que se sirven de ellos.','VL 8, 10'],
 ['sol','Identifica cada tramo (nombre, desde y hasta), su clasificación y su ancho.','VL 5-6, 8'],
 ['terr','Aclara que la faja es bien nacional de uso público y que no requiere expropiación.','VL 8-9'],
 ['alt','Compara materiales, anchos o soluciones de acera para el mismo tramo, según su vida útil.','VL 11, 14'],
 ['doc','Plano del área de influencia con redes e interferencias.','RVL 3'],
 ['doc','Para ejecución, diseño aprobado por el SERVIU.','RVL 4'],
 ['err','El problema dice "falta de pavimento".','VL 10']]},
{id:'veredas',n:'Veredas y rutas peatonales',ids:['rutas-peatonales','fril-veredas'],p:[
 ['arbol','Lo afectado es el desplazamiento a pie seguro y sin barreras, en especial de personas con movilidad reducida, mayores y con coches.','RRP 2'],
 ['oferta','Describe por tramo el ancho, el estado, los rebajes y los obstáculos de las veredas actuales.','RRP 2','inf'],
 ['dem','Identifica los servicios que conecta la ruta (escuelas, salud, paraderos, comercio) y a quienes viven junto a ella.','RRP 3','inf'],
 ['sol','La ruta debe quedar continua y accesible de extremo a extremo: explica cómo se resuelven cruces y rebajes.','RRP 2'],
 ['doc','Plano de la red a intervenir y compromiso municipal de mantención.','RRP 3-4'],
 ['err','La ruta queda cortada: hay tramos o cruces sin resolver.','RRP 2','inf']]},
{id:'alumbrado',n:'Alumbrado público',ids:['alumbrado','fril-luminarias'],p:[
 ['arbol','Distingue el origen: equipos que cumplieron su vida útil y ya no dan la iluminación exigida, o una oportunidad de ahorrar energía antes de tiempo. No lo escribas como falta de tecnología LED.','AP 6-7'],
 ['oferta','Catastra por tramo: postes, número y tipo de luminarias, potencia, antigüedad y nivel de iluminación.','AP 8-9; RAP 7-10'],
 ['dem','La demanda es el nivel de iluminación que la norma exige según la clase de cada vía.','AP 9'],
 ['base','Medidas típicas: cambiar la tarifa contratada, ajustar horas de encendido y reemplazar componentes menores.','AP 10'],
 ['sol','Indica cantidad, potencia, tipo de luminaria, postación y sistema de control del encendido.','AP 5, 12'],
 ['alt','Compara tecnologías que entreguen el mismo nivel de iluminación, con su consumo, mantención y reposición de componentes.','AP 10-11, 15'],
 ['oper','Separa el consumo de energía de la mantención, sin proyecto y con proyecto.','AP 16-17; RAP 7-10'],
 ['doc','Certificado del Concejo con el costo de consumo y mantención.','RAP 3, 5'],
 ['doc','Plano con la ubicación de las luminarias y la clase de cada vía.','RAP 5'],
 ['doc','Cantidades por partida, descriptor correcto en la ficha, y cronograma y flujo firmados.','OBS2','real'],
 ['err','Se cita un nivel de iluminación o un ahorro sin catastro que lo respalde.','RAP 7-10','inf']]},
{id:'educacion',n:'Escuelas y liceos',ids:['edu-basica','edu-tp'],p:[
 ['arbol','Indica el nivel de enseñanza afectado y si es déficit de cobertura o de calidad del servicio educativo, con indicadores.','ED 11-12'],
 ['arbol','Las causas de gestión o pedagógicas no justifican infraestructura: sepáralas.','ED 30'],
 ['oferta','Incluye todos los establecimientos del área, de cualquier administración, con la capacidad que fijan aulas, servicios higiénicos y patios.','ED 27'],
 ['oferta','Clasifica el estado de cada recinto en bueno, regular o malo, con respaldo técnico.','ED 29, 32'],
 ['dem','Parte de la población en edad escolar del nivel y contrástala con la matrícula de al menos cinco años.','ED 21-25'],
 ['base','Medidas típicas: cambiar el destino de recintos, habilitar los existentes o usar cupos de otros establecimientos del área.','ED 37'],
 ['sol','Traduce el déficit en un listado de recintos requeridos.','ED 33'],
 ['alt','Considera también trasladar estudiantes o cambiar la localización, no solo reconstruir en el mismo lugar.','ED 36'],
 ['oper','Vincula la operación con el proyecto educativo y considera la continuidad de clases durante las obras.','RED 4, 8'],
 ['doc','Programa arquitectónico aprobado por la autoridad regional de Educación y opinión de la comunidad educativa.','RED 3-4'],
 ['doc','Plan de contingencia costeado, si la escuela funciona durante las obras.','RED 4, 8'],
 ['err','Se atribuye a la infraestructura un problema de gestión o de resultados académicos.','ED 30']]},
{id:'parvularia',n:'Jardines infantiles y salas cuna',ids:['edu-parvularia'],p:[
 ['arbol','Lo afectado es el acceso o la calidad de la educación parvularia para un nivel determinado; no la ausencia de un jardín infantil.','PV 10'],
 ['arbol','Una lista de espera es un efecto: identifica qué la origina (tamaño, distancia, cupos desconocidos en el sector).','PV 11'],
 ['oferta','Informa cupos y ocupación por nivel (sala cuna, medio, transición) de todos los establecimientos del área.','ED 33-34'],
 ['dem','Asistir no es obligatorio en estos niveles: apoya la demanda en la ocupación de varios años y en las nuevas viviendas del sector.','ED 33'],
 ['sol','Indica el proceso correcto (ampliación, reposición, normalización u otro) y qué cambia en la capacidad.','PV 8-9'],
 ['err','Se toma a toda la población del tramo de edad como demanda, sin mirar la ocupación.','ED 33','inf']]},
{id:'aps',n:'Atención primaria de salud (CESFAM y CECOSF)',ids:['cesfam','cecosf'],p:[
 ['arbol','La aglomeración es un efecto: busca la causa de fondo (horas profesionales, traslado de pacientes desde otro centro o crecimiento de la población).','APS 10-11'],
 ['oferta','Analiza la red completa: Servicio de Salud, comuna y área directa del establecimiento.','APS 11'],
 ['dem','La población es la inscrita y validada por FONASA; no la reemplaces por la población comunal.','RAPS 3, 8'],
 ['sol','El tamaño se define por la población inscrita que atenderá el centro y su programa médico arquitectónico.','RAPS 4, 6-7'],
 ['oper','La operación incluye la dotación de personal y se compromete por todo el horizonte de evaluación.','RAPS 6-8'],
 ['doc','Visación del Servicio de Salud o del Ministerio de Salud, según el establecimiento.','RAPS 6-7, 12-13'],
 ['doc','Carta de compromiso de operación y mantención con montos anuales.','RAPS 8'],
 ['doc','Plan de contingencia valorizado, si se interviene un centro en funcionamiento.','RAPS 6-7'],
 ['err','Se usa la población comunal como si fuera la población inscrita.','RAPS 3']]},
{id:'sar',n:'Servicio de urgencia de alta resolución (SAR)',ids:['sar'],p:[
 ['arbol','La espera y la aglomeración en urgencia son efectos: busca la causa de fondo en la red, no en la ausencia del SAR.','APS 10-11'],
 ['oferta','Describe la red de urgencia de la comuna y a dónde se derivan hoy los casos.','APS 11','inf'],
 ['dem','El SAR atiende urgencias de menor gravedad (categorías C3, C4 y C5), en horario vespertino, nocturno y días no hábiles: la demanda debe corresponder a eso.','RAPS 4'],
 ['sol','Nombra el CESFAM u hospital del que depende y ajusta los recintos al programa de referencia del SAR.','RAPS 3, 15-16'],
 ['oper','El compromiso de operación indica montos anuales para todo el horizonte de evaluación.','RAPS 16-17'],
 ['doc','Oficio de visación del Ministerio de Salud sobre la pertinencia de la iniciativa.','RAPS 15'],
 ['doc','Informe que avale que el terreno es apto, visado por la unidad técnica.','RAPS 15'],
 ['err','Se atribuyen al SAR atenciones de alta gravedad que corresponden al hospital.','RAPS 4','inf']]},
{id:'posta',n:'Postas de salud rural',ids:['posta'],p:[
 ['arbol','Lo afectado es el acceso a la atención de una población rural concentrada o dispersa: explica distancia, tiempo y medio de traslado.','RPSR 2'],
 ['oferta','Indica el centro de referencia al que se deriva y la frecuencia de las rondas del equipo de salud.','APS 12-13'],
 ['dem','La posta atiende a un máximo de 2.000 habitantes de su sector rural; fundamenta los límites con la accesibilidad.','RPSR 2; APS 12'],
 ['oper','Considera el técnico paramédico residente y el sistema de comunicación con el centro de referencia.','APS 12'],
 ['doc','Informe que avale que el terreno es apto y, si se repone, plan de contingencia valorizado.','RPSR 5'],
 ['err','Se propone una posta para una población urbana o superior a su máximo.','RPSR 2']]},
{id:'cultura',n:'Infraestructura cultural',ids:['cultura'],p:[
 ['arbol','Lo afectado es el acceso de la población a las artes y la cultura, en especial de sectores vulnerables.','RCU 2'],
 ['oferta','Describe los servicios culturales que hoy se entregan y dónde, no solo los edificios.','RCU 3'],
 ['dem','Separa la demanda por servicio: los que se prestan hoy y los que se espera entregar.','RCU 3'],
 ['sol','Relaciona cada recinto con un servicio cultural identificado en el diagnóstico.','RCU 3'],
 ['pol','El diagnóstico debe decir a qué política cultural nacional, regional o comunal responde.','RCU 2'],
 ['oper','Explica la modalidad de funcionamiento y administración, con su costo.','RCU 3-4'],
 ['doc','Compromiso certificado de los costos de operación y mantención.','RCU 4'],
 ['doc','Cotizaciones de los equipos y su ubicación en planos.','RCU 6'],
 ['err','Se proponen recintos sin un servicio que los use.','RCU 3','inf']]},
{id:'mayores',n:'Centros para personas mayores',ids:['adulto-mayor'],p:[
 ['arbol','El centro de día apunta a personas mayores con dependencia leve o moderada: describe cómo afecta su autonomía y a quienes las cuidan.','RAM 2','inf'],
 ['oferta','Usa el registro de establecimientos y programas de SENAMA.','RAM 3'],
 ['dem','Focaliza con el Registro Social de Hogares y datos de SENAMA o del Servicio de Salud; no uses a todas las personas mayores.','RAM 3'],
 ['terr','Explica la cercanía a centros de salud y al transporte público, y que el terreno es urbano y sin pendientes.','RAM 4'],
 ['sol','Los recintos siguen el programa de referencia de SENAMA.','RAM 5'],
 ['doc','Terreno y diseño aprobados por SENAMA.','RAM 4, 8'],
 ['err','La población objetivo son todas las personas mayores de la comuna.','RAM 2-3']]},
{id:'apr',n:'Agua potable rural',ids:['apr'],p:[
 ['arbol','Describe cómo se abastece hoy la población, en cantidad, calidad y acceso, y sus efectos en el bienestar; no la falta de red.','APR 11'],
 ['oferta','En instalación, caracteriza la fuente actual y su costo. En ampliación o mejoramiento, diagnostica cada componente: captación, tratamiento, regulación, red y pérdidas.','APR 11-12'],
 ['dem','Separa residentes permanentes y temporales, y el consumo doméstico de otros usos.','APR 11-12'],
 ['base','En instalación no corresponde optimizar, porque la forma actual se reemplaza. En ampliación o mejoramiento, sí: inversiones menores y tarifas.','APR 12'],
 ['alt','Compara fuentes, estanques o la conexión a una red existente; si el sistema colectivo supera el costo de referencia, estudia soluciones individuales o semicolectivas.','APR 13'],
 ['oper','Explica el rol del comité o cooperativa y los costos de energía, tratamiento, operador y reposición de bombas y filtros.','APR 6, 15'],
 ['doc','Informe hidrogeológico y derechos de agua, si la fuente es nueva.','APR 13'],
 ['doc','Terrenos y servidumbres para captación, estanque y redes.','APR 9, 13'],
 ['err','El problema dice que falta infraestructura de agua.','APR 11']]},
{id:'edificio',n:'Edificios públicos municipales',ids:['edif-publica'],p:[
 ['arbol','Lo afectado es la atención de público y el funcionamiento del servicio: tiempos, trámites y dependencias dispersas.','EP 8'],
 ['oferta','Analiza la infraestructura actual en lo arquitectónico, lo funcional y lo organizacional, con la superficie por persona.','EP 9, 28-29'],
 ['dem','La demanda se expresa en trámites, público que asiste y personal que requiere puesto de trabajo.','EP 8, 18'],
 ['base','Medidas típicas: centralizar trámites, redistribuir oficinas y flexibilizar horarios de atención.','EP 9'],
 ['alt','Compara arrendar, comprar, remodelar y construir.','EP 9'],
 ['sol','El programa detalla cada recinto con su superficie según los estándares de la metodología.','EP 10'],
 ['doc','Programa arquitectónico por recinto, con superficies según el anexo 6.1.','EP 10'],
 ['err','No se estudia arrendar o remodelar antes de construir.','EP 9','inf']]},
{id:'casetas',n:'Casetas sanitarias',ids:['casetas'],p:[
 ['arbol','Dimensiona el problema por vivienda: qué hogares no tienen recinto adecuado para higiene o para cocinar.','RCS 3'],
 ['oferta','Describe la solución actual de cada vivienda y las redes de agua y alcantarillado del sector.','RCS 3'],
 ['dem','La demanda es la nómina de beneficiarios: propietario, integrantes y personas con discapacidad.','RCS 3'],
 ['sol','Aclara si la caseta es completa (baño, cocina y conexión para lavadero) o intermedia, según lo que ya tiene cada vivienda.','RCS 2'],
 ['alt','Compara solución completa o intermedia, materiales o tipos estandarizados.','RCS 3'],
 ['doc','Nómina de beneficiarios y plano de cada caseta en su terreno.','RCS 3-4'],
 ['err','El proyecto incluye redes nuevas de agua o alcantarillado: eso se formula en otro sector.','RCS 2']]},
{id:'saneamiento',n:'Saneamiento de poblaciones',ids:['saneamiento-pob'],p:[
 ['arbol','Lo afectado es la seguridad o la salud de una población existente: precisa la deficiencia sanitaria, el derrumbe o la inundación.','RSP 2'],
 ['oferta','Identifica las viviendas afectadas y su año de construcción.','RSP 3'],
 ['sol','El alcance son muros de contención, mejoramiento de terrenos, obras de arte o redes; nunca reparar ni construir viviendas.','RSP 2'],
 ['doc','Plano y memoria de loteo aprobados, deslindes y certificado de expropiaciones.','RSP 3'],
 ['err','Se incluyen reparaciones de viviendas.','RSP 2']]},
{id:'cementerio',n:'Cementerios municipales',ids:['cementerio'],p:[
 ['arbol','Lo afectado es la posibilidad de sepultar dignamente en la comuna: respáldalo con sepulturas disponibles y defunciones.','RCM 2','inf'],
 ['dem','Cuantifica la población de la localidad o colectividad a la que servirá el cementerio.','RCM 2'],
 ['sol','La obra debe ajustarse al Reglamento General de Cementerios.','RCM 2'],
 ['oper','El modelo de gestión incluye el reglamento interno, los aranceles y la administración.','RCM 2, 5'],
 ['doc','Aprobación de la autoridad sanitaria y pertinencia ambiental, si corresponde.','RCM 2, 4'],
 ['doc','Topografía, calicatas y mecánica de suelos del terreno.','RCM 2, 5'],
 ['err','No se menciona la autorización sanitaria que exige toda ampliación o cementerio nuevo.','RCM 2']]},
{id:'residuos',n:'Residuos sólidos domiciliarios',ids:['residuos'],p:[
 ['arbol','Describe el manejo actual de los residuos y sus efectos sanitarios y ambientales, no la falta de un relleno o de camiones.','RRS 2-3','inf'],
 ['oferta','Describe la cadena completa: recolección, transporte, tratamiento, transferencia y disposición final, y quién presta cada parte.','RRS 2'],
 ['dem','La demanda es la generación de residuos, con su composición; incluye ferias, podas y su variación en el año.','RRS 2'],
 ['pol','Relaciona la propuesta con la Ley 20.920 (reciclaje y responsabilidad del productor) y con la planificación regional.','RRS 3'],
 ['terr','Verifica zonificación, áreas de riesgo y distancia a la población.','RRS 6','inf'],
 ['doc','Modelo de gestión sancionado por el Concejo y compromiso de los costos de operación.','RRS 7'],
 ['doc','Aprobaciones ambiental y sanitaria, cuando procedan.','RRS 3, 8'],
 ['err','No se dice si el proyecto debe ingresar a evaluación ambiental.','RRS 3']]},
{id:'mercado',n:'Mercados y ferias',ids:['mercado'],p:[
 ['arbol','Lo afectado es el abastecimiento de alimentos en condiciones sanitarias y seguras para la población.','RMM 2-3'],
 ['oferta','Incluye la oferta privada: el proyecto la complementa, no la reemplaza sin fundamento.','RMM 2-3','inf'],
 ['sol','Distingue mercado (cerrado y permanente) de feria libre (abierta y periódica): cambian la obra y la gestión.','RMM 3-4'],
 ['sol','Cada dependencia que no sea esencial para la venta se justifica por separado.','RMM 4'],
 ['oper','El modelo de gestión define roles, tarifas, reglamento y costos por partida.','RMM 7, 9'],
 ['doc','Acuerdo del Concejo que compromete la operación y la mantención.','RMM 7, 9'],
 ['err','Se suman recintos no esenciales sin demanda propia.','RMM 4']]},
{id:'vivienda',n:'Viviendas sociales',ids:['vivienda-social'],p:[
 ['arbol','Explica el déficit habitacional y por qué no hay interés privado en resolverlo en ese lugar.','RVS 2'],
 ['oferta','Incluye las soluciones habitacionales en ejecución que sean una opción real para las familias.','RVS 4'],
 ['dem','La demanda es la inscrita en el registro de postulantes del MINVU para ese programa.','RVS 3-4'],
 ['terr','Localización dentro del área urbana consolidada, con acceso a escuelas, salud, transporte y vía pública.','RVS 4'],
 ['alt','Compara localización y distribución del loteo, con los costos que genera en su entorno.','RVS 2-4'],
 ['doc','Respaldo del registro de postulantes al programa habitacional.','RVS 4'],
 ['err','La demanda es una estimación general y no el registro de postulantes.','RVS 3']]},
{id:'conserva',n:'Conservación de infraestructura existente',ids:['c33-cons','c33-vial','fril-conserva'],p:[
 ['arbol','El deterioro reduce un servicio que existe y se usa: explica qué función se pierde y a quién afecta.','MG 18-19','inf'],
 ['oferta','Describe por recinto, sector o tramo el daño, su causa y su magnitud, con las fotografías o el informe que lo respaldan.','EJ','inf'],
 ['sol','Describe las partidas que restituyen la capacidad original.','C33','inf'],
 ['doc','Si postula por la Circular 33, respaldo de que el costo no supera el 30% de reponer el activo.','C33'],
 ['err','El texto habla de ampliar o construir algo nuevo en una intervención sobre lo existente.','C33','inf']]},
{id:'activos',n:'Compra de vehículos, maquinaria y equipos',ids:['c33-veh','c33-maq','c33-mob','c33-alarmas'],omite:/terreno/i,p:[
 ['arbol','Lo afectado es el servicio que presta la institución (recorridos, atenciones, horas perdidas), no la falta del bien.','MG 18','inf'],
 ['oferta','Describe la flota o el equipamiento actual: cantidad, año, estado, días fuera de servicio y costo de reparación, si están en los datos.','EJ','inf'],
 ['sol','Explica cantidad y especificación según el uso previsto, sin citar una marca.','C33','inf'],
 ['alt','Compara comprar, reparar o contratar el servicio, según lo que indiquen los datos.','C33','inf'],
 ['oper','Indica quién operará el bien, su combustible, seguros, mantenciones y permisos.','C33','inf'],
 ['doc','Tres cotizaciones comparables o la acreditación de proveedor único.','C33'],
 ['err','La cantidad pedida no se explica con el servicio que se presta.','C33','inf']]},
{id:'emergencia',n:'Reconstrucción por emergencia',ids:['c33-emerg'],p:[
 ['arbol','Conecta el evento con el daño y con el servicio que dejó de prestarse, con fecha y fuente.','C33','inf'],
 ['oferta','Separa el daño causado por la emergencia del deterioro anterior.','C33','inf'],
 ['doc','Decreto de emergencia o de zona de catástrofe.','C33'],
 ['err','Se incluyen obras que no provienen del daño de la emergencia.','C33','inf']]},
{id:'estudio',n:'Estudios propios del giro',ids:['c33-est'],omite:/terreno|mantención/i,p:[
 ['arbol','Lo afectado es la decisión que la institución no puede tomar bien por falta de información: di cuál es.','C33','inf'],
 ['oferta','Resume los estudios existentes y qué vacío dejan.','C33','inf'],
 ['sol','Detalla objetivos, productos, etapas y equipo profesional.','C33','inf'],
 ['doc','Términos de referencia con objetivos, productos, etapas, plazos y perfil del equipo.','C33','inf'],
 ['oper','Un estudio no deja obra que mantener: explica quién recibe los productos, cómo los usará y quién los actualiza.','C33','inf'],
 ['err','El estudio repite información que ya existe.','C33','inf']]}];

/* Capas por vía de financiamiento: se suman a la guía de la tipología. */
const VIA={
 s31:[['alt','Compara al menos dos tecnologías o soluciones por su costo anual equivalente, con el mismo horizonte para ambas.','OBS2','real'],
  ['sol','Aclara que la obra funciona completa por sí sola: no es un tramo ni una etapa de otra.','S31 17'],
  ['dem','Presenta los beneficiarios separados por hombres y mujeres.','OBS2','real'],
  ['terr','El terreno debe estar disponible, sin fusiones, gravámenes ni cambios de uso pendientes.','S31 17'],
  ['doc','Descriptor "Proyecto menor a 5.000 UTM" en la ficha.','S31 14'],
  ['doc','Lineamiento de la Estrategia Regional, cantidades de las partidas, y cronograma y flujo firmados.','OBS2','real'],
  ['err','El texto presenta la obra como primera etapa o tramo de un proyecto mayor.','S31 17']],
 fril:[['sol','Obra completa y de escala comunal: no la presentes como etapa o tramo de otra ni como simple mantención.','FRIL'],
  ['terr','Acredita que el terreno está disponible (municipal o bien nacional de uso público).','FRIL'],
  ['doc','Certificado de participación ciudadana y certificado de no postular a otros fondos.','FRIL'],
  ['err','El texto presenta la obra como mantención o como etapa de una mayor.','FRIL']],
 c33:[['base','Explica qué costo o pérdida de servicio se evita al actuar ahora.','C33','inf']],
 f8:[['arbol','El problema debe vivirlo el grupo de participantes: descríbelo con sus edades, barrio y barreras.','F8','inf'],
  ['oferta','Resume qué actividades similares existen en el sector y por qué no bastan.','F8','inf'],
  ['dem','Explica cómo se convoca y selecciona a los participantes.','F8','inf'],
  ['base','Relaciona cada actividad con un resultado concreto para los participantes.','F8','inf'],
  ['sol','Ordena las actividades por mes, con responsable, lugar y participantes.','F8','inf'],
  ['oper','Explica qué queda funcionando al terminar y quién lo sostiene.','F8','inf'],
  ['terr','Indica el recinto donde se harán las actividades, cómo se llega y quién autoriza su uso.','F8','inf'],
  ['dif','Indica piezas, medios, fechas y la mención al financiamiento del Gobierno Regional.','F8'],
  ['doc','Antigüedad y directiva vigente de la organización, según las bases de tu región.','F8'],
  ['err','Hay gastos en el presupuesto que ninguna actividad usa.','F8','inf']]};

const SECC=[['alt',/altJust|(^|\.)alts?\.?\d+\.desc$/],['arbol',/^problema/],['oferta',/situacion$|ofertaDesc|textos\.oferta/],['dem',/benefJust|demandaDesc|textos\.alcance/],['base',/v\.justificacion|alternativaBase|situacionBase/],['sol',/v\.descripcion/],['terr',/terreno|localizacion/i],['oper',/mantTxt|gestion|finOp/],['pol',/politica/],['dif',/difusionTxt/]];
const MAX=6,RX_MDSF=/IDI|\bRS\b|RATE|SEREMI|MDSF|\bSNI\b/;
const temaDe=k=>(SECC.find(([,re])=>re.test(String(k||'')))||[])[0]||'';
const esS31=P=>{try{return typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P)}catch(e){return false}};
const viaDe=P=>P&&P.v&&P.v.via?P.v.via:esS31(P)?'s31':'';
const idDe=P=>!P?'':P.v&&P.v.via?String(P.v.tip||''):P.g&&P.tipologia&&P.tipologia!=='sar'?String(P.g.tip||P.tipologia||''):'sar';
const famDe=id=>FAM.find(f=>f.ids.includes(id))||null;
const punto=(a,de)=>({tema:a[0],t:a[1],f:a[2],o:a[3]||'norma',de});
/** Puntos de un tema: primero los de la tipología, luego los de la vía y al final los generales (menos los que la familia omite: una compra no tiene terreno). */
function puntos(P,tema){const via=viaDe(P),F=famDe(idDe(P)),de=(L,d)=>(L||[]).filter(a=>a[0]===tema).map(a=>punto(a,d));
 // En las vías regionales los antecedentes del sector no son exigencia: solo cuentan los de la vía (o los de familias propias de una vía).
 const propia=!(tema==='doc'&&via&&!F?.ids.every(i=>/^(fril|c33|f8)-/.test(i)));
 let L=(propia?de(F&&F.p,'tipologia'):[]).concat(de(VIA[via],'via'),via==='f8'?[]:de(BASE,'general').filter(x=>!(F&&F.omite&&F.omite.test(x.t))));
 if(via)L=L.filter(x=>!RX_MDSF.test(x.t));
 return L}
const lista=L=>L.slice(0,MAX).map(x=>'- '+x.t).join('\n');
/** Bloque para el redactor: solo los criterios de la sección k. Son criterios, no datos del proyecto. */
function paraCampo(P,k){const t=temaDe(k);if(!t)return '';const L=puntos(P,t);return L.length?`GUÍA EXPERTA DE ESTA SECCIÓN (cómo se fundamenta bien en esta tipología; son criterios, no datos del proyecto: aplícalos solo con lo que está en los DATOS, no cites sus cifras ni menciones esta guía, y si falta el dato, omite el punto):\n${lista(L)}\n`:''}
/** Bloque para el auditor: errores típicos que debe buscar en los textos. */
function paraAuditor(P){const L=puntos(P,'err');return L.length?`(3) ERRORES TÍPICOS DE ESTA TIPOLOGÍA: obsérvalos solo si un texto los comete de forma clara, y cita la frase. Si no aparecen, no los menciones: ${L.slice(0,MAX).map(x=>x.t).join(' | ')}\n`:''}
/** Criterios para responder una observación, según las secciones que cambia (máximo dos temas). */
function paraObs(P,ks){const T=[...new Set((ks||[]).map(temaDe).filter(Boolean))].slice(0,2);const L=T.flatMap(t=>puntos(P,t).slice(0,3));return L.length?`CRITERIOS DE LA METODOLOGÍA (orientan la corrección; no son datos del proyecto ni se citan sus cifras):\n${L.map(x=>'- '+x.t).join('\n')}\n`:''}
const PAG=/^([A-Z0-9]+)(?:\s+(.*))?$/;
/** Fuente legible: "Metodología General… , pág. 18-20". */
function fuente(f){return String(f||'').split(/;\s*/).map(x=>{const m=x.match(PAG);return m&&FTE[m[1]]?FTE[m[1]]+(m[2]?', pág. '+m[2]:''):x}).join('; ')}
const ORIGEN={norma:'Lo pide la norma',real:'Observación real de un analista',inf:'Recomendación de Perfila'};
/** Antecedentes de la tipología para el Normativo (sin IA). */
function requisitos(P){return puntos(P,'doc').slice(0,MAX).map(x=>({t:x.t,fuente:fuente(x.f),origen:ORIGEN[x.o],o:x.o}))}
/** Qué guía usa el proyecto: nombre de la familia, o null si solo tiene la general. */
function deProyecto(P){const F=famDe(idDe(P));return F?{id:F.id,nombre:F.n}:null}
const conGuia=()=>FAM.flatMap(f=>f.ids);
const API={FTE,BASE,FAM,VIA,MAX,ORIGEN,temaDe,idDe,viaDe,famDe,puntos,paraCampo,paraAuditor,paraObs,requisitos,fuente,deProyecto,conGuia};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaGuia=API;
})(typeof window!=='undefined'?window:globalThis);
