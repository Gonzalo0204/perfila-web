/* Avra · fundamentación profesional del preinversional.
   Capítulos que en los preinversionales reales ocupan la mayor parte del documento y que el formulador suele
   redactar a mano: marco conceptual y normativo por tipología, proceso SNI, coherencia con ERD y PLADECO,
   población por sexo y edad, optimización de la situación actual, beneficios, justificación de la alternativa
   seleccionada, definición de indicadores y certificados de la unidad técnica.
   Se usa desde gen2.js (SNI genérico) y gen3.js (FRIL, Circular 33 y 8%). Navegador (window.PerfilaProf) y Node. */
(function(root){
const fmt=n=>(n===null||n===undefined||isNaN(n))?'–':Math.round(n).toLocaleString('de-DE');
const fmt1=n=>(Math.round(num(n)*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const pct=(n,d=1)=>(n*100).toFixed(d).replace('.',',')+'%';
const num=v=>{const x=typeof v==='string'?parseFloat(v.replace(/\./g,'').replace(',','.')):v;return isFinite(x)?x:0};
const low=s=>String(s||'').replace(/^.(?![A-ZÁÉÍÓÚÑ])/,c=>c.toLowerCase());
const regTxt=r=>{r=String(r||'').replace(/^Región\s+(de\s+)?/i,'').trim();return !r?'':/^metropolitana/i.test(r)?'Región Metropolitana de Santiago':/^(del|de)\s/i.test(r)?'Región '+r:/^(Los|Las|La|El)\s/.test(r)?'Región de '+r:'Región de '+r};
const LIMP=()=>(typeof PerfilaLimpio!=='undefined'?PerfilaLimpio:(typeof globalThis!=='undefined'&&globalThis.PerfilaLimpio)||null);
// Una línea que es nota editorial o del auditor ("Se depuran del árbol…") nunca llega a listas, árboles ni al Word.
const lines=t=>String(t||'').split(/\n+/).map(s=>s.trim()).filter(Boolean).filter(s=>!(LIMP()&&LIMP().esMeta(s)));

// ---------- normas transversales ----------
const N_OBRA=[
 ['DFL N° 458 de 1975 (MINVU), Ley General de Urbanismo y Construcciones, y DS N° 47 de 1992, Ordenanza General (OGUC)','Normas de diseño, permisos de edificación y recepción de obras','El proyecto se diseña conforme a la OGUC y contará con permiso y recepción de la Dirección de Obras Municipales cuando corresponda.'],
 ['Ley N° 20.422 y DS N° 50 de 2015 (MINVU), que adecúa la OGUC a la accesibilidad universal','Igualdad de oportunidades e inclusión de personas con discapacidad','Se incorporan rutas accesibles, rebajes, pavimentos táctiles y dimensiones según el artículo 4.1.7 de la OGUC.'],
 ['Ley N° 19.300 sobre Bases Generales del Medio Ambiente y DS N° 40 de 2012 (MMA), Reglamento del SEIA','Evaluación de impacto ambiental','Se revisó la pertinencia de ingreso al SEIA según el artículo 3 del Reglamento; por su escala, la iniciativa no corresponde a las tipologías que exigen evaluación, lo que se confirmará con el diseño definitivo.']];
const N_COMPRA=['Ley N° 19.886 de Compras Públicas, modificada por la Ley N° 21.634, y su reglamento','Contratación de obras, bienes y servicios por el Estado','La ejecución se contratará por licitación pública en el Sistema de Compras Públicas (Mercado Público).'];
const N_SNI=['Normas, Instrucciones y Procedimientos (NIP) del Sistema Nacional de Inversiones 2026','Formulación, evaluación y seguimiento de la inversión pública','El estudio se formula con las metodologías del Ministerio de Desarrollo Social y Familia y los precios sociales vigentes.'];
const N_C33=['Oficio Circular N° 33 de 2009 del Ministerio de Hacienda','Requisitos de información para activos no financieros, conservación y estudios propios del giro','La iniciativa se postula con los antecedentes que exige la circular y el instructivo del Gobierno Regional.'];

// ---------- biblioteca por tema ----------
const TEMAS={
 seguridad:{nom:'seguridad pública y prevención del delito',
  intro:['La seguridad pública es una condición básica para el desarrollo de las comunidades y uno de los ámbitos que la población declara como prioritario en las encuestas nacionales. Si bien la persecución del delito corresponde a las policías y al Ministerio Público, los municipios cumplen un rol clave en la prevención: articulan las políticas nacionales en el territorio, conocen los factores de riesgo de cada barrio y administran fondos específicos para intervenirlos, según la Ley N° 20.965 que creó los Consejos y Planes Comunales de Seguridad Pública.',
   'El enfoque de prevención situacional, que la Subsecretaría de Prevención del Delito promueve en sus orientaciones técnicas, sostiene que el diseño y la gestión del entorno influyen en la ocurrencia de delitos y en la percepción de temor. La iluminación, la vigilancia natural, el cuidado de los espacios y la organización vecinal reducen las oportunidades para delinquir y aumentan el control social del espacio público.',
   'Los sistemas de alerta comunitaria se inscriben en este enfoque: permiten a los vecinos avisar en forma inmediata ante una emergencia, disuaden la comisión de delitos y fortalecen la coordinación entre la comunidad, el municipio y las policías. Su efectividad depende de una cobertura adecuada por vivienda y de la capacitación y organización de los usuarios.'],
  normas:[['Ley N° 20.965 de 2016','Consejos y Planes Comunales de Seguridad Pública','La iniciativa responde a las prioridades del Plan Comunal de Seguridad Pública y será informada al Consejo Comunal.'],
   ['Orientaciones técnicas de prevención situacional, Subsecretaría de Prevención del Delito','Criterios de diseño y focalización de medidas de prevención situacional','La localización y la tecnología se definieron según los criterios de focalización y cobertura de estas orientaciones.'],
   ['Ley N° 18.168 General de Telecomunicaciones y normas técnicas de SUBTEL','Uso de equipos radioeléctricos y servicios de telefonía móvil','Los equipos de activación y transmisión deberán contar con la homologación vigente.'],
   ['Ley N° 21.719 de protección de datos personales','Tratamiento de datos de los usuarios inscritos en el sistema','El registro de usuarios se administrará con fines exclusivamente de seguridad y con consentimiento de los titulares.']],
  optim:[['Patrullajes preventivos de Seguridad Municipal y Carabineros en los sectores críticos','Es una medida reactiva y discontinua: cubre solo los horarios y lugares del recorrido y depende de la disponibilidad de personal y vehículos.'],
   ['Coordinación vecinal mediante grupos de mensajería y comités de seguridad','Ayuda a la comunicación, pero no genera una alerta audible inmediata en el lugar ni disuade al infractor en el momento del hecho.'],
   ['Mantención de luminarias, poda y limpieza de sitios eriazos','Reduce factores de riesgo físicos, pero no entrega a los hogares un medio de alerta ni de coordinación inmediata.'],
   ['Reforzamiento de la dotación policial','No depende del municipio: la dotación de Carabineros la define la institución y no existe compromiso de aumentarla en el área de influencia.']],
  benef:['Disminución de las oportunidades para cometer delitos en el área intervenida, por el efecto disuasivo de la alerta inmediata.','Reducción de la percepción de temor y mayor uso del espacio público por parte de los vecinos.','Respuesta más oportuna de vecinos, Seguridad Municipal y policías ante emergencias.','Fortalecimiento de la organización vecinal y de la confianza entre vecinos y con las instituciones.','Mejor información para el municipio sobre la ocurrencia de incidentes en cada sector.'],
  tec:'La tecnología se seleccionó según las características de la población objetivo, el número de viviendas por central y el alcance de los equipos, privilegiando sistemas con activación desde el teléfono celular y controles remotos, alerta audiovisual (sirena y baliza) y aviso por mensaje a los usuarios inscritos.'},
 alumbrado:{nom:'alumbrado público',
  intro:['El alumbrado público es un servicio básico de urbanización que condiciona la seguridad vial, la prevención del delito y el uso del espacio público durante las horas de oscuridad. En sectores sin iluminación, peatones, ciclistas y conductores circulan con baja visibilidad, y el control visual que ejercen los vecinos sobre su entorno se pierde al anochecer.',
   'La normativa chilena fija los niveles de iluminancia y uniformidad que debe cumplir el alumbrado de vías vehiculares y peatonales, y la norma de emisión lumínica obliga a controlar la luz emitida hacia el cielo para proteger la observación astronómica y la biodiversidad. Por eso un sistema de alumbrado se evalúa por los lux que efectivamente llegan a la calzada y a la vereda, no por el número de luminarias.',
   'La tecnología LED permite cumplir estos estándares con menor consumo de energía, mayor vida útil y mejor reproducción cromática que las tecnologías de descarga, lo que reduce los costos de operación y mantención del municipio y mejora la identificación de personas y obstáculos.'],
  normas:[['DS N° 2 de 2014 (Ministerio de Energía)','Reglamento de alumbrado público de vías de tránsito vehicular','Los niveles de iluminancia y uniformidad del proyecto se calculan según la clase de vía.'],
   ['DS N° 51 de 2015 (Ministerio de Energía)','Reglamento de alumbrado público de bienes nacionales de uso público destinados al tránsito peatonal','Las veredas y espacios peatonales cumplen los niveles mínimos de iluminancia horizontal y semicilíndrica.'],
   ['DS N° 1 de 2022 (Ministerio del Medio Ambiente)','Norma de emisión para la regulación de la contaminación lumínica','Las luminarias no emiten luz sobre el plano horizontal y cumplen los límites de temperatura de color de la zona.'],
   ['DS N° 8 de 2019 (Ministerio de Energía) y pliegos técnicos (RIC)','Seguridad de las instalaciones de consumo de energía eléctrica','Las instalaciones se ejecutan por instalador autorizado y se declaran ante la SEC (TE1), con caídas de tensión bajo el 3%.']],
  optim:[['Reparación y reposición de luminarias existentes en los tramos con postación','Solo es aplicable donde hay luminarias; en los tramos sin equipamiento la iluminancia es cero y la medida no la modifica.'],
   ['Despeje de vegetación y limpieza de bermas','Mejora la visibilidad pasiva, pero no aporta iluminación artificial ni permite cumplir los niveles de la norma.'],
   ['Refuerzo de señalización reflectante','Depende de las luces de los vehículos, por lo que no protege a peatones ni ciclistas.'],
   ['Patrullajes preventivos nocturnos','Son discontinuos y no resuelven la falta de visibilidad, que es el origen del problema.']],
  benef:['Cumplimiento de los niveles de iluminancia y uniformidad exigidos por la normativa en todos los tramos intervenidos.','Disminución del riesgo de atropellos y colisiones nocturnas por la mejor visibilidad de peatones y obstáculos.','Reducción de la percepción de inseguridad y de los espacios que facilitan el ocultamiento.','Extensión del uso del espacio público después del atardecer, con mayor autonomía de niños, mujeres y personas mayores.','Menor consumo de energía y menores costos de mantención por el uso de tecnología LED.'],
  tec:'Se seleccionan luminarias LED con óptica de corte total, control fotoeléctrico y protección individual, certificadas por la SEC, que cumplen la norma lumínica y permiten estandarizar repuestos y mantención.'},
 deporte:{nom:'actividad física y deporte',
  intro:['La práctica regular de actividad física tiene efectos comprobados en la prevención de enfermedades crónicas, la salud mental y la integración social. La Organización Mundial de la Salud recomienda al menos 150 minutos semanales de actividad física moderada en adultos, y las encuestas nacionales de hábitos de actividad física del Ministerio del Deporte muestran que una parte importante de la población no alcanza ese nivel.',
   'La Política Nacional de Actividad Física y Deporte y la Ley N° 19.712 del Deporte orientan la inversión hacia recintos de acceso público, cercanos a la población y con estándares que permitan la práctica de distintas disciplinas durante todo el año, especialmente en barrios con menor oferta.',
   'La disponibilidad de infraestructura deportiva adecuada es una condición necesaria para esa práctica: sin recintos en buen estado, iluminados y accesibles, la demanda se desplaza a otros sectores o simplemente no se satisface.'],
  normas:[['Ley N° 19.712 del Deporte','Fomento de la actividad física y el deporte','La iniciativa amplía la oferta de recintos de uso público, en línea con la política del sector.'],
   ['Reglamentos técnicos de las federaciones deportivas','Dimensiones y estándares de las superficies de juego','Las medidas de las canchas y sus zonas de seguridad se ajustan a los reglamentos oficiales.'],
   ['DS N° 1 de 2022 (Ministerio del Medio Ambiente)','Norma de emisión lumínica','La iluminación deportiva se diseña con proyectores de haz controlado.']],
  optim:[['Redistribución de horarios en los recintos existentes','Reordena el uso de los recintos existentes, pero no agrega capacidad ni mejora su estándar.'],
   ['Convenios de uso con establecimientos educacionales','El acceso es restringido a horarios fuera de la jornada escolar y no asegura continuidad.'],
   ['Mantención menor de la infraestructura existente','No modifica la superficie, los estándares ni la iluminación, que son las causas del déficit.']],
  benef:['Aumento de las horas disponibles para la práctica deportiva de la población objetivo.','Práctica de disciplinas que hoy no tienen recinto adecuado en el área de influencia.','Mejores condiciones de seguridad para los usuarios.','Fortalecimiento de clubes y organizaciones deportivas locales.','Beneficios en salud física y mental asociados a la actividad regular.'],
  tec:'Se definen pavimentos deportivos, cierres e iluminación de uso intensivo, con materiales de baja mantención y resistentes al uso público.'},
 espacio:{nom:'espacio público y áreas verdes',
  intro:['Los espacios públicos y las áreas verdes son bienes urbanos de uso común que inciden en la calidad de vida, la salud y la cohesión social. La Política Nacional de Desarrollo Urbano y la Política Nacional de Parques Urbanos promueven que todos los habitantes tengan acceso cercano a plazas y parques de calidad, con equipamiento, iluminación y mantención adecuados.',
   'El Sistema de Indicadores y Estándares de Desarrollo Urbano (SIEDU) mide la distancia de las viviendas a plazas y parques y la superficie de áreas verdes por habitante. Estos indicadores muestran brechas importantes entre barrios, que se concentran en los sectores de vivienda social y en las zonas de crecimiento reciente.',
   'Un espacio público deteriorado o sin equipamiento se subutiliza, se asocia a mayor percepción de inseguridad y pierde su función como lugar de encuentro. Su recuperación es una de las intervenciones urbanas con mayor efecto directo sobre los vecinos.'],
  normas:[['Política Nacional de Desarrollo Urbano (DS N° 78 de 2013, MINVU) y Política Nacional de Parques Urbanos','Orientaciones para la calidad y el acceso a espacios públicos','El diseño considera acceso universal, sombra, iluminación y mantención sostenible.'],
   ['Ley N° 20.958 de aportes al espacio público','Mitigación y mejora del espacio público','La intervención se coordina con el plan comunal de inversiones en movilidad y espacio público, si existe.'],
   ['DS N° 51 de 2015 (Ministerio de Energía)','Alumbrado peatonal','La iluminación peatonal cumple los niveles mínimos de la norma.']],
  optim:[['Mantención y limpieza periódica del espacio existente','Mejora la apariencia, pero no repone pavimentos, juegos ni iluminación, que están deteriorados o no existen.'],
   ['Uso de otras plazas o parques del sector','Los espacios más cercanos están fuera de la distancia caminable recomendada o no tienen el equipamiento que la población requiere.'],
   ['Trabajo comunitario de hermoseamiento','Tiene un alcance acotado y no resuelve los problemas de accesibilidad ni de seguridad.']],
  benef:['Acceso a un espacio público de calidad a distancia caminable para la población del área de influencia.','Más oportunidades de recreación, encuentro y actividad física para todas las edades.','Mejor percepción de seguridad por la iluminación y el uso del espacio.','Accesibilidad universal para personas con movilidad reducida.','Mejoramiento ambiental por arborización y superficies permeables.'],
  tec:'Se privilegian especies de bajo consumo hídrico, riego tecnificado, mobiliario antivandálico e iluminación LED peatonal.'},
 vial:{nom:'vialidad y transporte',
  intro:['La red vial permite el acceso de la población a sus lugares de trabajo, estudio, salud y servicios, y su estándar incide directamente en los tiempos de viaje, los costos de operación de los vehículos y la seguridad de los usuarios. La Ordenanza General de Urbanismo y Construcciones clasifica las vías según su función (expresas, troncales, colectoras, de servicio y locales) y fija para cada categoría anchos y características mínimas.',
   'Las vías en mal estado o sin pavimento elevan los costos de transporte, generan polvo en suspensión y anegamientos, y dificultan el tránsito de peatones y del transporte público. Las metodologías del Ministerio de Desarrollo Social y Familia valoran estos efectos como ahorros de tiempo y de costos de operación, que constituyen los beneficios del proyecto.'],
  normas:[['OGUC, artículo 2.3.2','Clasificación y características de las vías urbanas','El perfil proyectado cumple los anchos mínimos de la categoría de la vía.'],
   ['Ley N° 18.290 de Tránsito y Manual de Señalización de Tránsito (MTT)','Señalización y demarcación','El proyecto incluye señalización y demarcación según el manual vigente.'],
   ['Manual de Vialidad Urbana (REDEVU, MINVU) y Código de normas y especificaciones técnicas de obras de pavimentación','Diseño geométrico y estructural de pavimentos','Los espesores y materiales se definen con el estudio de mecánica de suelos y el tránsito proyectado.']],
  optim:[['Bacheo y reparaciones puntuales','Extiende la vida de la carpeta por poco tiempo y no corrige la estructura ni el perfil de la vía.'],
   ['Gestión de tránsito y señalización','Ordena la circulación, pero no resuelve el deterioro ni la falta de capacidad.'],
   ['Riego y perfilado de calzadas de tierra','Reduce temporalmente el polvo, con costo recurrente y sin solución permanente.']],
  benef:['Ahorro de tiempo de viaje para los usuarios de la vía.','Menores costos de operación de los vehículos.','Mayor seguridad vial para peatones, ciclistas y conductores.','Mejor acceso del transporte público y de los servicios de emergencia.','Disminución del polvo en suspensión y de los anegamientos.'],
  tec:'Se definen pavimentos según el tránsito proyectado y la mecánica de suelos, con evacuación de aguas lluvias, soleras y demarcación.'},
 peatonal:{nom:'movilidad peatonal',
  intro:['La caminata es el modo de transporte más utilizado en los viajes cortos y la forma en que todas las personas acceden al transporte público. Veredas continuas, anchas y en buen estado son condición para que niños, personas mayores y personas con discapacidad se desplacen con autonomía y seguridad.',
   'La Ley N° 20.422 y la OGUC exigen rutas accesibles con anchos mínimos, rebajes en los cruces y pavimentos sin desniveles. Las veredas deterioradas o inexistentes obligan a caminar por la calzada y son una causa frecuente de caídas y atropellos.'],
  normas:[['OGUC, artículo 2.2.8 y 4.1.7','Ruta accesible y accesibilidad universal en el espacio público','Las veredas tienen ancho libre continuo, rebajes en cada cruce y pavimento podotáctil.'],
   ['Manual de Señalización de Tránsito (MTT)','Cruces peatonales y señalización','Los cruces se demarcan y señalizan según el manual.']],
  optim:[['Reparación puntual de baldosas y losas','No da continuidad a la ruta ni corrige anchos y rebajes.'],
   ['Ordenamiento del estacionamiento sobre veredas','Libera espacio, pero no repone el pavimento deteriorado.']],
  benef:['Rutas peatonales continuas y accesibles.','Menor riesgo de caídas y atropellos.','Mejor acceso al transporte público y al equipamiento.','Mayor autonomía de personas mayores y con discapacidad.'],
  tec:'Se usan pavimentos firmes y antideslizantes, con juntas selladas, rebajes normados y pavimento podotáctil.'},
 agua:{nom:'agua potable y saneamiento',
  intro:['El acceso al agua potable y al saneamiento es un derecho humano reconocido por la Asamblea General de las Naciones Unidas en 2010 y una condición básica para la salud y el desarrollo de las familias. En Chile la cobertura urbana es prácticamente universal, pero en el sector rural persisten hogares abastecidos por pozos, norias o camiones aljibe.',
   'La Ley N° 20.998 regula los servicios sanitarios rurales y radica en los comités y cooperativas la operación de los sistemas, con apoyo técnico de la Dirección de Obras Hidráulicas. La sequía de la última década ha reducido la disponibilidad de las fuentes y aumentado la dependencia del abastecimiento de emergencia, con altos costos para el Estado.'],
  normas:[['Ley N° 20.998 y DS N° 50 de 2019 (MOP)','Servicios sanitarios rurales','El sistema será operado por el comité o cooperativa con licencia, con asesoría de la Subdirección de Servicios Sanitarios Rurales.'],
   ['NCh 409/1 Of. 2005','Calidad del agua potable','El tratamiento asegura el cumplimiento de los parámetros de la norma.'],
   ['NCh 691 Of. 2015','Diseño de sistemas de producción, conducción, almacenamiento y distribución de agua potable','Las obras se dimensionan con las dotaciones y factores de la norma.'],
   ['DS N° 735 de 1969 (MINSAL)','Reglamento de los servicios de agua destinados al consumo humano','Se tramitará la autorización sanitaria de las obras ante la SEREMI de Salud.']],
  optim:[['Abastecimiento con camiones aljibe','Tiene un alto costo por metro cúbico, no asegura la dotación mínima y no es una solución permanente.'],
   ['Profundización o limpieza de fuentes existentes','No resuelve la calidad del agua ni la falta de red de distribución.'],
   ['Racionamiento y gestión de la demanda','Disminuye el consumo, pero no aumenta la cobertura ni la continuidad.']],
  benef:['Abastecimiento continuo de agua que cumple la NCh 409.','Disminución del gasto público en abastecimiento de emergencia.','Menor riesgo de enfermedades de origen hídrico.','Ahorro de tiempo y costos de acarreo para las familias.'],
  tec:'Se seleccionan fuentes, tratamiento y redes según el balance hídrico y las dotaciones de diseño, con telemetría para la operación del comité.'},
 salud:{nom:'atención primaria de salud',
  intro:['La atención primaria es la puerta de entrada a la red asistencial y resuelve la mayor parte de los problemas de salud de la población. Su modelo de atención integral de salud familiar y comunitaria requiere establecimientos con espacios suficientes para los equipos de cabecera, los programas y la participación de la comunidad.',
   'El crecimiento y el envejecimiento de la población aumentan la demanda de atenciones y la carga de enfermedades crónicas. Cuando la infraestructura no acompaña ese crecimiento, aumentan los tiempos de espera y la presión sobre los servicios de urgencia y los hospitales.'],
  normas:[['DFL N° 1 de 2005 (MINSAL) y Código Sanitario','Organización de la red asistencial','El establecimiento se integra a la red del Servicio de Salud.'],
   ['DS N° 58 de 2008 (MINSAL)','Normas técnicas básicas para la autorización sanitaria de establecimientos de atención abierta','El programa arquitectónico cumple los recintos y condiciones exigidos para la autorización.'],
   ['Orientaciones técnicas de diseño de establecimientos de atención primaria (MINSAL)','Programa médico arquitectónico y estándares de superficie','La superficie se dimensiona con la población asignada y el programa del Servicio de Salud.']],
  optim:[['Extensión horaria y redistribución de boxes','Aumenta la producción en forma marginal y depende de la disponibilidad de personal.'],
   ['Derivación a otros establecimientos de la red','No agrega capacidad a la red y aumenta los costos de traslado de los usuarios.'],
   ['Arriendo de recintos complementarios','No cumplen las condiciones de autorización sanitaria y fragmentan la atención.']],
  benef:['Mayor capacidad de atención para la población asignada.','Menores tiempos de espera.','Mejores condiciones para el trabajo de los equipos de salud.','Cumplimiento de la normativa sanitaria y de accesibilidad.'],
  tec:'El diseño sigue el programa médico arquitectónico validado por el Servicio de Salud, con eficiencia energética y accesibilidad universal.'},
 educacion:{nom:'educación',
  intro:['El derecho a la educación, consagrado en la Constitución y en la Ley General de Educación, exige que los establecimientos cuenten con espacios adecuados para el aprendizaje, la convivencia y la seguridad de los estudiantes. La calidad de la infraestructura incide en la asistencia, la matrícula y los resultados de aprendizaje.',
   'La Ley N° 21.040 de Nueva Educación Pública traspasa los establecimientos municipales a los Servicios Locales de Educación Pública, que deben asegurar estándares de infraestructura y equipamiento en todos sus establecimientos.'],
  normas:[['DFL N° 2 de 2009 (MINEDUC), Ley General de Educación','Derecho a la educación y requisitos del reconocimiento oficial','El establecimiento mantiene las condiciones del reconocimiento oficial.'],
   ['DS N° 548 de 1988 (MINEDUC)','Normas para la planta física de los locales educacionales','Las superficies por alumno y los recintos cumplen la norma.'],
   ['Ley N° 21.040 de Nueva Educación Pública','Administración de los establecimientos públicos','La iniciativa se coordina con el Servicio Local de Educación Pública cuando corresponde.']],
  optim:[['Redistribución de cursos y jornadas','Reordena el uso de los recintos existentes, pero no agrega superficie ni corrige su estándar.'],
   ['Reparaciones menores','No resuelven las deficiencias estructurales ni normativas del edificio.'],
   ['Traslado de alumnos a otros establecimientos','Aumenta los tiempos de viaje de los estudiantes y no mejora el establecimiento.']],
  benef:['Mejores condiciones para el aprendizaje y la convivencia escolar.','Cumplimiento de la normativa de planta física y seguridad.','Mayor retención y asistencia de los estudiantes.','Espacios disponibles para la comunidad fuera del horario escolar.'],
  tec:'Se usan soluciones de confort térmico, iluminación natural y materiales de alta durabilidad.'},
 parvularia:{nom:'educación parvularia',
  intro:['La educación parvularia es el primer nivel del sistema educativo y atiende a niñas y niños desde su nacimiento hasta su ingreso a la educación básica. Los primeros años de vida son decisivos para el desarrollo del lenguaje, los vínculos y las habilidades que sostienen los aprendizajes posteriores.',
   'Contar con salas cuna y jardines infantiles cercanos y con reconocimiento oficial permite además que las personas a cargo del cuidado trabajen o estudien, y reduce diferencias de origen entre los niños de distintos sectores.'],
  normas:[['DFL N° 2 de 2009 (MINEDUC), Ley General de Educación','Derecho a la educación y requisitos del reconocimiento oficial','El establecimiento postula al reconocimiento oficial o lo mantiene.'],
   ['Ley N° 20.832','Autorización de funcionamiento de establecimientos de educación parvularia','El jardín infantil contará con la autorización o el reconocimiento oficial que exige la ley.'],
   ['DS N° 548 de 1988 (MINEDUC)','Normas para la planta física de los locales educacionales','Las superficies por párvulo y los recintos cumplen la norma.']],
  optim:[['Aumento de párvulos por sala en los jardines existentes','Tiene como límite la superficie por párvulo y la dotación de personal que exige la norma.'],
   ['Traslado de los niños a jardines de otros sectores','Aumenta el tiempo y el costo de viaje de las familias, y depende de los cupos que queden libres.'],
   ['Programas alternativos o jornadas parciales','Atienden a grupos pequeños y no reemplazan la jornada completa que necesitan las familias.']],
  benef:['Más niñas y niños con acceso a educación parvularia cerca de su hogar.','Mejores condiciones para el desarrollo y el aprendizaje en la primera infancia.','Más opciones de trabajo y estudio para las personas a cargo del cuidado.','Recintos seguros y con las condiciones que exige el reconocimiento oficial.'],
  tec:'Se usan soluciones de confort térmico, iluminación natural, patios protegidos y materiales seguros y durables para la primera infancia.'},
 comunitario:{nom:'equipamiento comunitario',
  intro:['Las sedes sociales y el equipamiento comunitario son el soporte físico de la organización vecinal. En ellas funcionan las juntas de vecinos, los clubes de adulto mayor, los talleres y las actividades de participación ciudadana que la Ley N° 19.418 y la Ley N° 20.500 reconocen y promueven.',
   'La falta de un recinto adecuado limita la actividad de las organizaciones, que deben reunirse en casas particulares o en espacios prestados, y reduce la participación de los vecinos, en especial de las personas mayores y con discapacidad cuando el recinto no es accesible.'],
  normas:[['Ley N° 19.418 sobre juntas de vecinos y demás organizaciones comunitarias','Funcionamiento de las organizaciones territoriales y funcionales','El recinto quedará destinado al uso de las organizaciones mediante comodato o convenio de administración.'],
   ['Ley N° 20.500 sobre asociaciones y participación ciudadana','Participación ciudadana en la gestión pública','El diseño y la gestión se validan con la comunidad.']],
  optim:[['Uso de recintos de otras organizaciones o establecimientos','Su disponibilidad es limitada y no permite actividades permanentes.'],
   ['Reparaciones menores del recinto actual','No resuelven la falta de superficie ni el incumplimiento normativo.']],
  benef:['Espacio permanente para el funcionamiento de las organizaciones.','Mayor participación de los vecinos en actividades comunitarias.','Accesibilidad universal para todas las personas.','Fortalecimiento del tejido social del barrio.'],
  tec:'Se usan sistemas constructivos de baja mantención y buen comportamiento térmico.'},
 cultura:{nom:'cultura y patrimonio',
  intro:['El acceso a la cultura es un derecho y un componente del desarrollo humano. La infraestructura cultural permite la formación, creación y difusión artística, y la puesta en valor del patrimonio fortalece la identidad y la memoria de las comunidades.',
   'La política cultural del Ministerio de las Culturas, las Artes y el Patrimonio promueve la descentralización de la oferta y el acceso de la población de menores ingresos, que hoy participa menos en actividades culturales.'],
  normas:[['Ley N° 21.045 que crea el Ministerio de las Culturas, las Artes y el Patrimonio','Institucionalidad cultural','La iniciativa se alinea con la política cultural regional.'],
   ['Ley N° 17.288 de Monumentos Nacionales','Intervención de inmuebles protegidos','Si el inmueble está protegido, la intervención se autorizará por el Consejo de Monumentos Nacionales.']],
  optim:[['Uso de recintos no especializados','No cumplen condiciones técnicas de acústica, iluminación ni seguridad.'],
   ['Programación itinerante','Llega a pocos usuarios y no permite procesos formativos continuos.']],
  benef:['Mayor acceso de la población a actividades culturales.','Espacios adecuados para artistas y organizaciones culturales.','Puesta en valor de la identidad y el patrimonio local.'],
  tec:'Se consideran estándares técnicos de acústica, iluminación escénica y conservación.'},
 anf:{nom:'gestión municipal y servicios a la comunidad',
  intro:['La prestación de servicios municipales y públicos depende de contar con vehículos, maquinaria y equipos en condiciones de operar en forma continua y segura. Cuando estos activos superan su vida útil, aumentan las fallas, los tiempos de detención y los costos de reparación, y la institución pierde capacidad de respuesta.',
   'La Circular N° 33 del Ministerio de Hacienda permite financiar la adquisición de activos no financieros con recursos del Gobierno Regional, comparando alternativas de compra mediante su valor actual o costo anual equivalente a la tasa social de descuento.'],
  normas:[N_C33,N_COMPRA,['DS N° 211 de 1991 (MTT) y Ley N° 21.305 sobre eficiencia energética','Emisiones y eficiencia de los vehículos','Los vehículos ofertados cumplirán la norma de emisión vigente y su homologación.']],
  optim:[['Reparación de los activos actuales','El costo de las reparaciones crece cada año y no recupera la confiabilidad, porque los equipos superan su vida útil.'],
   ['Arriendo de vehículos o equipos','El gasto se repite cada año, no deja un activo en la institución y la disponibilidad depende del proveedor.'],
   ['Redistribución de los activos entre unidades','Deja sin cobertura a otras unidades que también los requieren.']],
  benef:['Continuidad del servicio a la comunidad.','Menores costos de mantención y menos días de detención.','Mayor seguridad para funcionarios y usuarios.','Menores emisiones y consumo de combustible.'],
  tec:'Se exigirán especificaciones técnicas mínimas, garantía, servicio técnico en la región y capacitación de los operadores.'},
 general:{nom:'',
  intro:['La iniciativa responde a una necesidad identificada en el territorio y forma parte de la cartera de inversiones de la institución responsable. Su formulación sigue las metodologías del Sistema Nacional de Inversiones, que exigen identificar el problema, cuantificar la población afectada, estimar la oferta y la demanda, analizar alternativas y seleccionar la de mejor resultado social.'],
  normas:[],optim:[['Medidas de gestión con los recursos actuales','No modifican la capacidad ni el estándar de la infraestructura, que son las causas del problema.'],['Uso de oferta existente en otros sectores','No hay capacidad disponible y aumenta los costos de traslado de la población.']],
  benef:['Resolución del déficit identificado en el diagnóstico.','Cumplimiento de la normativa técnica vigente.','Mejor calidad del servicio para la población objetivo.'],
  tec:'La solución técnica se define con los estándares de la RIS del subsector y la normativa vigente.'}};

function temaDe(id,nombre,sector){
 const s=((id||'')+' '+(nombre||'')).toLowerCase();
 if(/alarma|c[aá]mara|televigil|seguridad|carabiner|pdi|prevenci/.test(s))return 'seguridad';
 if(/alumbrado|luminari|ilumina/.test(s))return 'alumbrado';
 if(/deport|cancha|gimnasio|estadio|piscina/.test(s))return 'deporte';
 if(/plaza|parque|[aá]rea(s)? verde|espacio p[uú]blico|borde costero|pqmb/.test(s))return 'espacio';
 if(/vereda|acera|peatonal|paradero|refugio/.test(s))return 'peatonal';
 if(/vial|camino|pavimenta|calle|puente|ciclov|senda/.test(s))return 'vial';
 if(/apr|agua|alcantarill|sanitari|aguas servidas|lluvias|riego/.test(s))return 'agua';
 if(/cesfam|cecosf|posta|salud|sar|cosam|samu|hospital/.test(s))return 'salud';
 if(/edu|escuela|liceo|jard[ií]n|p[aá]rvul/.test(s))return 'educacion';
 if(/sede|comunitari|adulto mayor|edificio|infraestructura comunal|conserva/.test(s))return 'comunitario';
 if(/cultur|patrimon|museo|biblioteca|teatro/.test(s))return 'cultura';
 if(/veh[ií]culo|maquinaria|equipos|mobiliario|c33-veh|c33-maq|c33-mob/.test(s))return 'anf';
 const m={'Seguridad pública':'seguridad','Deporte':'deporte','Transporte':'vial','Recursos hídricos':'agua','Salud':'salud','Educación':'educacion','Cultura y patrimonio':'cultura','Vivienda y Desarrollo urbano':'espacio','Multisectorial':'comunitario','Energía':'alumbrado'};
 return m[sector]||'general';
}

// ---------- proceso SNI ----------
const PROC={
 'Construcción':'materializar un servicio que hoy no existe o es insuficiente en el área de influencia, mediante una obra nueva',
 'Ampliación':'aumentar la capacidad de un servicio existente sin modificar el estándar de lo que ya funciona',
 'Mejoramiento':'aumentar la calidad o el estándar de un servicio existente, sin aumentar necesariamente su capacidad',
 'Reposición':'renovar total o parcialmente un activo que cumplió su vida útil o cuyo deterioro impide prestar el servicio, manteniendo su capacidad',
 'Habilitación':'dotar a una infraestructura existente de las condiciones necesarias para que preste un servicio que hoy no entrega',
 'Normalización':'adecuar una infraestructura existente a las normas técnicas, sanitarias o de seguridad vigentes',
 'Conservación':'recuperar o mantener el estándar original de un activo mediante obras que no aumentan su capacidad, cuyo costo no supera el 30% del costo de reposición',
 'Adquisición':'incorporar activos no financieros (vehículos, maquinaria, equipos o mobiliario) necesarios para prestar un servicio',
 'Reconstrucción':'reponer infraestructura dañada por una emergencia o catástrofe, para recuperar el servicio interrumpido',
 'Restauración':'recuperar los valores de un inmueble patrimonial y su capacidad de uso',
 'Estudio':'generar información necesaria para la toma de decisiones de inversión o de política pública',
 'Diseño':'elaborar el proyecto de arquitectura e ingeniería que permitirá licitar y ejecutar la obra'};
function procesoDe(accion,nombre){
 if(accion&&PROC[accion])return accion;
 const s=String(nombre||'').toLowerCase();
 for(const k of Object.keys(PROC))if(s.startsWith(k.toLowerCase())||s.includes(k.toLowerCase()+' '))return k;
 return 'Construcción';
}

// ---------- población por sexo y edad ----------
const GRUPOS=[['0 a 14 años',0,3],['15 a 29 años',3,6],['30 a 44 años',6,9],['45 a 64 años',9,13],['65 años y más',13,18]];
function pobSexoEdad(X3,total){
 const pir=X3&&X3.c0&&X3.c0.pir;if(!pir||!total)return null;
 const tot=pir.reduce((a,b)=>a+b,0);if(!tot)return null;
 const H=pir.slice(0,18).reduce((a,b)=>a+b,0),fH=H/tot;
 const grupos=GRUPOS.map(([n,i,j])=>{const h=pir.slice(i,j).reduce((a,b)=>a+b,0),m=pir.slice(18+i,18+j).reduce((a,b)=>a+b,0);return {n,h:Math.round(h/tot*total),m:Math.round(m/tot*total),p:(h+m)/tot}});
 const h=Math.round(total*fH);return {h,m:total-h,fH,grupos};
}

// ---------- secciones ----------
// Texto del tema: el propio de la vía (viascfg.js) cuando existe; si no, el de la tipología.
const temaTx=S=>(typeof S.temaTxt==='string'?TEMAS[S.temaTxt]:S.temaTxt)||TEMAS[S.tema]||TEMAS.general;
/* Lugar dentro de una frase. Un recinto ("Sede Los Aromos", "Jardín infantil") sirve para emplazar la obra, pero nadie "reside" en él:
   ahí se escribe el área de influencia. En programas, compras y estudios el territorio es la comuna. */
const RECINTO=/^\s*(nuev[oa]\s+)?(jard[ií]n(es)?\b|sala\s+cuna|centro\s+(cultural|comunitario|de\s+salud|deportivo|c[ií]vico|de\s+d[ií]a)|sede\b|gimnasio|club\b|edificio|escuela|colegio|liceo|cesfam|cecosf|sar\b|sapu\b|posta\b|biblioteca|museo|teatro|multicancha|cancha|estadio|plaza\b|plazoleta|consultorio|hospital|consistorial|municipalidad|dependencias|cuartel|terminal|mercado\b)/i;
const ES_COMUNA=/^(anf|estudio|f8)$/;
const lugT=S=>ES_COMUNA.test(S.kind||'')?`la comuna de ${S.com}`:!S.lugar||RECINTO.test(S.lugar)?'el área de influencia':S.lugar;
const enCom=S=>ES_COMUNA.test(S.kind||'')?`la comuna de ${S.com}`:lugT(S)+`, comuna de ${S.com}`;
// Sin iluminación en el presupuesto detallado, los textos de la tipología no la mencionan como parte del proyecto.
const COH=()=>typeof PerfilaCoh!=='undefined'?PerfilaCoh:null,luz=(S,t)=>S.sinLuz&&COH()?COH().sinLuz(t):t;
function marcoConceptual(E,S,titulo){
 const {H2,P_}=E,T=temaTx(S),out=[];
 out.push(H2(titulo||'Marco conceptual'));T.intro.forEach(p=>out.push(P_(luz(S,p))));
 if(S.tema!=='general')out.push(P_(`En ese marco se formula la iniciativa "${S.nombre||'[nombre]'}", que busca resolver el problema de ${T.nom} identificado en ${enCom(S)}.`));
 return out;
}
function proceso(E,S){
 const {P_}=E,k=procesoDe(S.accion,S.nombre),d=PROC[k];
 const alt=k==='Habilitación'?' Se diferencia de la construcción, que implica obras desde cero, y del mejoramiento, que eleva el estándar de un servicio que ya opera.':k==='Conservación'?' Por eso no se clasifica como reposición ni como mejoramiento.':k==='Adquisición'?' No incluye obras civiles, que se postulan como proyecto.':'';
 return [P_(`De acuerdo con el clasificador de procesos del Sistema Nacional de Inversiones, la iniciativa corresponde a un proceso de ${low(k)}, que consiste en ${d}.${alt}`)];
}
function coherencia(E,S){
 const {H2,P_,PEND,R}=E,out=[],T=temaTx(S);
 out.push(H2('Coherencia con la Estrategia Regional de Desarrollo'));
 if(S.erd&&String(S.erd).trim()){
  const ec=S.erdCat;out.push(P_(ec?`La iniciativa se enmarca en la ${ec.nombre}${ec.periodo&&!ec.nombre.includes(ec.periodo)?' '+ec.periodo:''}${ec.aprob?', aprobada por el '+String(ec.aprob).replace(/,\s*(?=\d{1,2}\s+de\s+\p{L}+\s+de\s+\d{4})/u,' el '):''}, en particular en el lineamiento "${String(S.erd).trim()}".`:`La iniciativa se enmarca en la Estrategia Regional de Desarrollo${S.reg?' de la '+regTxt(S.reg):''}, en particular en el lineamiento "${String(S.erd).trim()}".`));
  if(ec&&ec.estado==='por verificar')out.push(PEND('confirmar con el Gobierno Regional la vigencia de la '+ec.nombre+(ec.obs?' ('+ec.obs+')':'')));
  out.push(P_(`La relación es directa: el proyecto ${T.nom?'aborda una brecha de '+T.nom:'aborda una brecha'} en ${lugT(S)}, contribuye a reducir las disparidades de calidad de vida entre los sectores de la comuna y la región, y materializa en el territorio los objetivos que la estrategia propone para el período.`));
 }else{out.push(P_(`La iniciativa se vincula con la ${S.erdCat?S.erdCat.nombre:'Estrategia Regional de Desarrollo'+(S.reg?' de la '+regTxt(S.reg):'')+' vigente'}.`));out.push(PEND('lineamiento de la ERD al que se vincula el proyecto, con su cita textual y la página del documento'))}
 out.push(H2('Coherencia con el Plan de Desarrollo Comunal'));
 if(S.pladeco&&String(S.pladeco).trim()){
  out.push(P_(`El Plan de Desarrollo Comunal (PLADECO)${S.pladecoAnio?' '+S.pladecoAnio:''} de ${S.com} establece, entre sus lineamientos, "${String(S.pladeco).trim()}". La presente iniciativa es una respuesta operativa a ese compromiso de la gestión municipal y no una acción aislada.`));
  if(S.pladecoImg&&String(S.pladecoImg).trim())out.push(P_(`Su imagen objetivo plantea: "${String(S.pladecoImg).trim().replace(/\s+/g,' ').slice(0,700)}"${S.pladecoDoc?' ('+S.pladecoDoc+')':''}.`));
  out.push(P_(`Con la ejecución de la iniciativa en ${lugT(S)}, ${/municipal/i.test(S.inst||'')||!S.inst?'el municipio':'la institución'} avanza en la imagen objetivo del plan${ES_COMUNA.test(S.kind||'')?'':' y prioriza la inversión en los sectores con mayor brecha'}.`));
 }else{out.push(PEND('lineamiento del PLADECO y año del plan'))}
 return out;
}
function marcoNormativo(E,S){
 const {H2,P_,T:TB,CAP}=E,T=temaTx(S),out=[];
 let L=[];
 if(S.kind==='estudio')L=[N_C33,N_COMPRA].concat(T.normas);
 else if(S.kind==='anf')L=[N_C33,N_COMPRA].concat(T.normas.filter(n=>n!==N_C33&&n!==N_COMPRA));
 else if(S.kind==='f8')L=T.normas.slice();
 else{L=T.normas.concat(S.tema==='alumbrado'||S.tema==='seguridad'?[N_OBRA[2]]:N_OBRA);L.push(N_COMPRA);if(S.via==='c33')L.push(N_C33);if(S.via==='sni')L.push(N_SNI)}
 // Una conservación recupera lo existente: no promete rebajes ni pavimentos nuevos.
 if(S.accion==='Conservación')L=L.map(n=>/^Ley N° 20\.422/.test(n[0])?[n[0],n[1],'Las obras mantienen las condiciones de accesibilidad existentes y recuperan las que estén deterioradas, según la OGUC.']:n);
 if(S.sinLuz)L=L.filter(n=>!/lum[ií]nica|alumbrado/i.test(n[0]+n[1]));
 if(!L.length)return out;
 out.push(H2('Marco normativo y cumplimiento regulatorio'));
 out.push(P_(`${S.kind==='anf'?'La adquisición, la entrega y el uso de los bienes':S.kind==='estudio'?'La contratación y el desarrollo del estudio':S.kind==='f8'?'La ejecución y la rendición del proyecto':'El diseño y la ejecución de la iniciativa'} se rigen por el marco legal y técnico vigente. La tabla resume las normas aplicables, la materia que regulan y la forma en que el proyecto las cumple.`));
 out.push(TB(['Norma','Materia','Cumplimiento del proyecto'],L.map(n=>[n[0],n[1],n[2]]),[3000,2400,3438],{num:false}));out.push(CAP('Marco normativo aplicable','elaboración propia en base a la normativa vigente'));
 out.push(P_({anf:'Con este respaldo normativo, la compra se realiza en forma transparente y competitiva, y los bienes quedan inventariados y destinados al uso público para el que se financian.',estudio:'Con este respaldo normativo, la consultoría se contrata en forma transparente y sus productos quedan a disposición de la institución para decidir y formular inversiones.',f8:'Con este respaldo normativo, la organización ejecuta las actividades dentro de su objeto y rinde cuenta de cada gasto ante el Gobierno Regional.'}[S.kind]||'Con este respaldo normativo, la institución asegura que la inversión cumpla las exigencias técnicas desde su diseño, evitando observaciones en la recepción de las obras y costos posteriores de regularización.'));
 return out;
}
function poblacion(E,S,opts){
 // S.pobComuna, S.pobAfect, S.pobObj; opts.proy=[[año,pob],...] (opcional)
 const {H2,P_,T:TB,CAP,PEND}=E,out=[],o=opts||{};
 const ref=num(S.pobComuna),afe=num(S.pobAfect),obj=num(S.pobObj);
 if(S.kind==='f8'){
  // Fondo concursable: se informan participantes, no una población por sexo y edad que las bases no piden y que nadie ha medido.
  const uP=S.unidad||'participantes',ind=num(S.benefInd);out.push(H2('Beneficiarios del proyecto'));
  out.push(P_(`${obj?`El proyecto beneficia directamente a ${fmt(obj)} ${uP}`:'El proyecto beneficia directamente a sus participantes'} de la comuna de ${S.com}${ref?`, que tiene ${fmt(ref)} habitantes según el Censo 2024`:''}. Los beneficiarios directos se acreditan con el registro de inscripción y las listas de asistencia de las actividades.`));
  out.push(TB(['Beneficiarios','Cantidad','Descripción'],[['Directos',obj?fmt(obj):'–',/familia/i.test(uP)?'familias que reciben el equipamiento o participan en las actividades':'personas que participan en las actividades del proyecto']].concat(ind?[['Indirectos',fmt(ind),'familiares y vecinos que se benefician de los resultados']]:[]),[2400,1800,4638],{num:false}));
  out.push(CAP('Beneficiarios del proyecto','elaboración propia'+(ref?' e INE, Censo 2024':'')));if(!obj)out.push(PEND('beneficiarios directos'));return out}
 if(!o.sinTitulo)out.push(H2('Población de referencia, afectada y objetivo'));
 out.push(P_(`La población se determina en tres niveles, según la metodología general del Ministerio de Desarrollo Social y Familia:`));
 out.push(P_([E.R('Población de referencia: ',{bold:true}),E.R(`habitantes de la comuna de ${S.com}${ref?', '+fmt(ref)+' personas según el Censo 2024':''}. Es el marco general, porque la mejora beneficia indirectamente a toda la comuna.`)]));
 out.push(P_([E.R('Población afectada: ',{bold:true}),E.R(`${S.kind==='estudio'?'personas a las que afecta el tema que aborda el estudio y que hoy sufren':ES_COMUNA.test(S.kind||'')?'personas que hoy reciben o necesitan el servicio y que sufren':'personas que residen o transitan en '+lugT(S)+' y que hoy sufren'} el problema identificado${afe?', estimadas en '+fmt(afe)+' personas':''}.`)]));
 out.push(P_([E.R('Población objetivo: ',{bold:true}),E.R(`subconjunto de la población afectada que recibirá directamente los beneficios del proyecto${obj?', '+fmt(obj)+' '+(S.edad||'personas'):''}.`)]));
 const ps=pobSexoEdad(S.X3,obj);
 // Un solo cálculo de sexo para la tabla y el párrafo: proporción de las UV del área de influencia (si hay), si no la comunal. Mujeres = total − hombres.
 const UH0=(S.uvInfo||[]).filter(u=>Array.isArray(u.h)&&u.h.length>=9),hU=UH0.reduce((a,u)=>a+(+u.h[0]||0),0),mU=UH0.reduce((a,u)=>a+(+u.h[1]||0),0);
 const sexo=(v,local)=>{if(!v)return null;if(local&&hU+mU){const h=Math.round(v*hU/(hU+mU));return {h,m:v-h,fH:hU/(hU+mU)}}return pobSexoEdad(S.X3,v)};
 const row=(n,v,crit,local)=>{const q=sexo(v,local);return [n,v?fmt(v):'–',q?fmt(q.h):'–',q?fmt(q.m):'–',crit]};
 out.push(TB(['Nivel','Total','Hombres','Mujeres','Criterio'],[row('Referencia',ref,'Comuna, Censo 2024'),row('Afectada',afe,ES_COMUNA.test(S.kind||'')?'Estimación de la institución':'Área de influencia',1),row('Objetivo',obj,'Beneficiarios directos',1)],[1500,1300,1300,1300,3438],{num:false}));
 out.push(CAP('Población de referencia, afectada y objetivo por sexo','INE, Censo 2024, y elaboración propia'));
 if(!obj){out.push(PEND('población objetivo y su respaldo (catastro, registro o conteo)'));return out}
 // Un servicio para un tramo de edad (jardín, escuela, personas mayores) no reparte su población objetivo entre todas las edades.
 if(S.edad){const q=sexo(obj,1);if(q)out.push(P_(`La población objetivo corresponde a ${S.edad}, el tramo que atiende el proyecto. Su distribución por sexo se estima con la del área de influencia según el Censo 2024: ${pct(q.h/obj)} hombres y ${pct(q.m/obj)} mujeres.`));return out}
 const UH=(S.uvInfo||[]).filter(u=>Array.isArray(u.h)&&u.h.length>=9),uvT=UH.reduce((a,u)=>a+(+u.p||0),0);
 if(UH.length&&uvT){const sum=i=>UH.reduce((a,u)=>a+(+u.h[i]||0),0),hh=sum(0),mm=sum(1),f=obj/uvT,BANDS=['0 a 5 años','6 a 13 años','14 a 17 años','18 a 24 años','25 a 44 años','45 a 59 años','60 años y más'],bt=BANDS.map((n,i)=>sum(2+i)),tb=bt.reduce((a,b)=>a+b,0)||uvT;
  const zn=UH.map(u=>u.n||('UV '+u.c)).join(', ');
  out.push(P_(`La distribución por sexo y edad de la población objetivo corresponde a la del área de influencia (${zn}) según el Censo 2024: ${fmt(sexo(obj,1).h)} hombres (${pct(sexo(obj,1).h/obj)}) y ${fmt(sexo(obj,1).m)} mujeres (${pct(sexo(obj,1).m/obj)}). ${bt[6]/tb>0.15?'La proporción de personas de 60 años y más es alta, lo que exige especial atención a la accesibilidad.':'La población en edad activa es mayoritaria.'}`));
  // Si la población objetivo es la de las unidades vecinales, la tabla por edad ya va en esa sección: no se repite.
  if(Math.abs(obj-uvT)<=uvT*0.005&&(S.uvSel||[]).some(x=>x&&x.c&&+x.p>0))out.push(P_('El detalle por tramo de edad se presenta en la sección de unidades vecinales del área de influencia.'));
  else{out.push(TB(['Grupo de edad','Personas','%'],BANDS.map((n,i)=>[n,fmt(Math.round(bt[i]*f)),pct(bt[i]/tb)]).concat([['Total',fmt(obj),'100,0%']]),[3638,2800,2800]));
  out.push(CAP('Población objetivo por grupo de edad','INE, Censo 2024, población por unidad vecinal'))}
  if(o.crec){const yrs=[];for(let t=0;t<=Math.min(10,o.H||10);t++)yrs.push(t);const b0=o.base||new Date().getFullYear();
   out.push(P_(`Con una tasa de crecimiento anual de ${String(o.crec).replace('.',',')}%, la población objetivo evoluciona como se indica en los primeros diez años del horizonte:`));
   out.push(TB(['Año','0-13','14-24','25-59','60+','Total'],yrs.map(t=>{const g=Math.pow(1+num(o.crec)/100,t),q=i=>bt[i]*f*g;return [String(b0+t),fmt(q(0)+q(1)),fmt(q(2)+q(3)),fmt(q(4)+q(5)),fmt(q(6)),fmt(obj*g)]}),[1638,1500,1500,1500,1500,1600]));
   out.push(CAP('Proyección de la población objetivo por grupo de edad','elaboración propia'))}
  return out}
 if(ps){out.push(P_(`La distribución por sexo y grupo de edad de la población objetivo se estima con la estructura de la población de ${S.com} en el Censo 2024: ${pct(ps.fH)} son hombres y ${pct(1-ps.fH)} mujeres. ${ps.grupos[4].p>0.15?'La proporción de personas de 65 años y más es alta, lo que exige especial atención a la accesibilidad.':'La población en edad activa es mayoritaria.'}`));
  out.push(TB(['Grupo de edad','Hombres','Mujeres','Total','%'],ps.grupos.map(g=>[g.n,fmt(g.h),fmt(g.m),fmt(g.h+g.m),pct(g.p)]).concat([[ 'Total',fmt(ps.h),fmt(ps.m),fmt(obj),'100,0%']]),[2638,1550,1550,1550,1550]));
  out.push(CAP('Población objetivo por grupo de edad y sexo','elaboración propia en base a INE, Censo 2024'));
  if(o.crec){const yrs=[];for(let t=0;t<=Math.min(10,o.H||10);t++)yrs.push(t);const b0=o.base||new Date().getFullYear();
   out.push(P_(`Con una tasa de crecimiento anual de ${String(o.crec).replace('.',',')}%, la población objetivo por grupo de edad evoluciona como se indica en los primeros diez años del horizonte:`));
   out.push(TB(['Año'].concat(ps.grupos.map(g=>g.n.replace(' años','')),['Total']),yrs.map(t=>{const f=Math.pow(1+num(o.crec)/100,t);return [String(b0+t)].concat(ps.grupos.map(g=>fmt((g.h+g.m)*f)),[fmt(obj*f)])}),[1238,1400,1400,1400,1400,1400,1600]));
   out.push(CAP('Proyección de la población objetivo por grupo de edad','elaboración propia'))}}
 return out;
}
function beneficios(E,S){
 const {H2,P_,LI}=E,T=temaTx(S),out=[];
 out.push(H2('Beneficios esperados'));
 out.push(P_(`La iniciativa genera los siguientes beneficios${S.kind==='f8'||S.kind==='estudio'?'':' para la población objetivo'}${S.benefDir?' ('+fmt(num(S.benefDir))+(/familia/i.test(S.unidad||'')&&S.kind==='f8'?' familias beneficiadas':' beneficiarios directos')+')':''}. Algunos no son cuantificables en dinero con la información disponible, ${S.kind==='f8'?'por lo que se verifican con los registros de participación y los medios de verificación de cada actividad:':S.kind==='estudio'?'por lo que se verifican con los productos que exigen los términos de referencia:':'por lo que la evaluación se realiza con el enfoque de costo-eficiencia, que supone beneficios similares entre alternativas:'}`));
 benefCal(S,T.benef).forEach(b=>out.push(LI(luz(S,b))));
 out.push(P_(`A mediano plazo, estos beneficios se traducen en una mejor calidad de vida en ${lugT(S)} y en una mayor confianza de la comunidad en la gestión de la institución responsable.`));
 return out;
}
// Proyecto solo de calidad: la optimización no se descarta por falta de capacidad ni se prometen más horas o recintos que hoy no existen.
const optCal=(S,t)=>!S.deCal?t:t.replace(/pero no agrega capacidad ni mejora su est[aá]ndar/i,'pero no mejora su estado ni su estándar').replace(/^No modifica la superficie[^.]*\.?$/i,'Corrige desperfectos puntuales, pero no recupera el estado ni el estándar exigido.');
const benefCal=(S,L)=>!S.deCal?L:[`Infraestructura existente recuperada, con el nivel exigido en ${S.aspCal}.`].concat(L.filter(b=>!/^(Aumento de (las horas|la capacidad|la cobertura|la oferta)|Mayor (capacidad|cobertura|oferta))|que hoy no tienen (recinto|espacio)/i.test(b)));
// Obra nueva donde hoy no hay nada: no se puede "reparar" ni "mantener" lo que no existe.
const OPT_EXISTE=/\b(actual(es)?|existentes?)\b|reparaci|bacheo|mantenci[oó]n/i;
function optimDe(S,T){let L=T.optim||[];if(S.nadaExiste&&procesoDe(S.accion,S.nombre)==='Construcción'){L=L.filter(x=>!OPT_EXISTE.test(x[0]));if(L.length<2)L=L.concat([['Uso del servicio que se presta en otros sectores','Aumenta el tiempo y el costo de traslado de la población, y depende de la capacidad que dejen libre sus usuarios actuales.'],['Habilitación temporal de espacios públicos o de recintos arrendados','Son soluciones transitorias, con un gasto que se repite cada año y sin las condiciones que exige el servicio.']]).slice(0,3)}return L}
function optimizacion(E,S){
 const {H2,P_,T:TB,CAP,PEND}=E,T=temaTx(S),out=[];
 out.push(H2(S.titOpt||'Optimización de la situación actual'));
 out.push(P_(`La situación base optimizada corresponde a las medidas administrativas o pequeñas inversiones que permitirían resolver o atenuar el problema sin ejecutar el proyecto. Se analizaron las siguientes:`));
 out.push(TB(['Medida de optimización','Limitación'],optimDe(S,T).map(x=>[x[0],optCal(S,luz(S,x[1]))]),[3800,5038],{num:false}));out.push(CAP('Medidas de optimización de la situación actual','elaboración propia'));
 if(num(S.costoOpt))out.push(P_(`El costo anual de mantener estas medidas se estima en $${fmt(num(S.costoOpt))}, sin que el problema se resuelva de forma permanente.`));
 out.push(P_([E.R('Evaluación. ',{bold:true}),E.R(`Ninguna de las medidas modifica la causa estructural del problema: ${S.causa||'la falta de infraestructura o equipamiento adecuado'}. Además, dependen de la disponibilidad presupuestaria anual y de la rotación de personal, por lo que sus resultados no son estables en el tiempo.`)]));
 out.push(P_([E.R('Conclusión. ',{bold:true}),E.R(`La optimización de la situación actual es insuficiente y se descarta como solución definitiva. Se mantiene como situación base de comparación, y se requiere una inversión para cerrar la brecha de forma permanente.`)]));
 return out;
}
// Puntos de intervención (puntos.js): null con un solo punto.
const PTM=E=>E&&E.P&&typeof PerfilaPuntos!=='undefined'&&PerfilaPuntos.multi(E.P)?PerfilaPuntos:null;
function justificacion(E,S){
 const {H1,H2,P_}=E,T=temaTx(S),out=[],$=x=>'$'+fmt(Math.round(num(x))),ea=S.ea,b=ea&&ea.alts?ea.alts[ea.best]:null,o=ea&&ea.alts?ea.alts[1-ea.best]:null,bd=num(S.benefDir||S.pobObj);
 out.push(H1('Justificación de la alternativa seleccionada'));
 // Elección: cifras de la evaluación (vías) o diferencia de costo (SNI)
 if(b&&o&&ea.empate&&typeof PerfilaV!=='undefined')out.push(P_(PerfilaV.fraseEmpate(ea)+' A continuación se fundamenta la elección desde la localización, el tamaño, la tecnología y la operación.'));
 else if(b&&o)out.push(P_(`Se selecciona ${S.via==='fril'||S.via==='c33'||S.via==='f8'?'la alternativa':'la alternativa'} ${b.i+1}, ${String(b.nombre).replace(/^.(?![A-ZÁÉÍÓÚÑ])/,c=>c.toLowerCase())}, porque tiene el menor costo para la sociedad en el horizonte de evaluación: su costo anual equivalente (CAE) es de ${$(b.cae)}, frente a ${$(o.cae)} de ${String(o.nombre).replace(/^.(?![A-ZÁÉÍÓÚÑ])/,c=>c.toLowerCase())}, es decir, ${pct(Math.abs(o.cae-b.cae)/Math.max(o.cae,1))} menos al año${b.caeB?`, y equivale a ${$(b.caeB)} anuales por beneficiario`:''}. La diferencia se explica por ${b.dif?b.dif:b.mant<o.mant?'su menor costo de mantención anual ('+$(b.mant)+' contra '+$(o.mant)+')':b.inv<o.inv?'su menor inversión inicial ('+$(b.inv)+' contra '+$(o.inv)+')':'su mayor vida útil ('+b.vida+' contra '+o.vida+' años), que evita reinversiones'}. A continuación se fundamenta la elección desde la localización, el tamaño, la tecnología y la operación.`));
 else out.push(P_(`La alternativa seleccionada${S.alt?', '+S.alt+',':''} es la de mejor resultado en la evaluación${S.difPct!=null?', con un costo actualizado '+pct(Math.abs(S.difPct))+' '+(S.difPct<=0?'menor':'mayor')+' que la siguiente alternativa':''}. A continuación se fundamenta desde la localización, el tamaño, la tecnología y la operación.`));
 out.push(H2('Localización'));
 const PM=PTM(E),PL=PM?PM.lista(E.P):[];
 const loc=[],uv=(S.uvInfo||S.uvSel||[]).filter(u=>u&&(u.n||PM)).map(u=>u.n?u:Object.assign({},u,{n:u.c})),pu=uv.reduce((a,u)=>a+(+u.p||0),0);
 loc.push(PM?`La iniciativa interviene ${PL.length} recintos${S.lugar?' en '+S.lugar:''}, comuna de ${S.com}, que se detallan en la tabla siguiente.`:`${S.kind==='anf'?'Los activos se destinan a '+(S.inst||'la institución responsable'):`La iniciativa se emplaza en ${S.lugar||'el sector identificado en el diagnóstico'}${S.direccion?', '+S.direccion:''}`}, comuna de ${S.com}.`);
 if(uv.length)loc.push(`Su área de influencia directa ${uv.length>1?'son las unidades vecinales':'es la unidad vecinal'} ${uv.map(u=>u.n).join(', ')}${pu?`, con ${fmt(pu)} habitantes según el Censo 2024`:''}${S.pobComuna&&pu?` (${pct(pu/S.pobComuna)} de la población comunal)`:''}, donde se concentra la población afectada.`);
 const cat0=((S.ev||{}).cat||[]).filter(r=>r&&r[0]),cat=(typeof PerfilaTerr!=='undefined'&&PerfilaTerr.catOficial)?(PerfilaTerr.catOficial(cat0,S.tema).todos||cat0):cat0;if(cat.length){const ds=cat.map(r=>num(r[3])).filter(x=>x>0).sort((a,c)=>a-c);const c5=ds.filter(d=>d<=500).length,mal=cat.filter(r=>/malo|regular|deterior/i.test(r[2]||'')).length;const ccT=typeof PerfilaTerr!=='undefined'&&PerfilaTerr.catConteo?PerfilaTerr.catFrase(PerfilaTerr.catConteo(cat,{uvInfo:S.uvInfo})):'';loc.push(`${ccT?ccT.charAt(0).toUpperCase()+ccT.slice(1)+(ds.length?`; ${c5===cat.length&&c5>1?'todos están':c5===1?'1 está':c5+' están'} a menos de 500 m y el más cercano a ${fmt(ds[0])} m`:''):`El catastro registra ${cat.length} recinto${cat.length>1?'s':''} en el entorno del proyecto${ds.length?` (${c5} a menos de 500 m; el más cercano a ${fmt(ds[0])} m)`:''}`}${mal?mal===cat.length&&mal>1?', y todos figuran en estado regular o malo':`, y ${mal} figura${mal>1?'n':''} en estado regular o malo`:''}. Su estado y uso efectivo se describen en el diagnóstico, ${S.deCal?'donde se explica que la iniciativa se justifica por la calidad del recinto que interviene y no por falta de recintos':'donde se fundamenta por qué esta oferta no cubre la necesidad del área de influencia'}.`)}
 if(S.kind==='anf')loc.push(S.tema==='seguridad'?'Los equipos se instalan en las viviendas y espacios comunes de los sectores priorizados según el catastro de la unidad de seguridad, que concentran la mayor victimización y no cuentan con alarma comunitaria.':'Los activos se asignan a la unidad que presta el servicio, que los opera desde sus dependencias actuales.');
 else if(PM)loc.push(`${PM.tenencias(PL)}.`);
 else if(S.terreno==='bnup')loc.push('Se ejecuta en un bien nacional de uso público, lo que evita la compra de terrenos y expropiaciones y asegura el acceso libre de los vecinos.');
 else if(S.terreno==='propio')loc.push('El terreno es de propiedad de la institución, por lo que no requiere inversión en suelo ni gestiones de traspaso.');
 else if(S.terreno==='comodato'||S.terreno==='concesion')loc.push('El terreno está en comodato o concesión a favor de la institución, con un plazo que cubre la vida útil del proyecto.');
 if(PM){const z=PL.filter(p=>p.zona);if(z.length)loc.push(`Según el Plan Regulador Comunal, ${PM.enum_(z.map(p=>`${p.cod} se ubica en la zona ${PM.zonaCod(p.zona)}`))}; la compatibilidad de uso se acredita con el Certificado de Informaciones Previas (CIP) de cada predio.`)}
 else if(S.prcZona)loc.push(`Según el Plan Regulador Comunal, el terreno se ubica en la zona ${S.prcZona}, ${(c=>!c?'compatibilidad que se acredita con el Certificado de Informaciones Previas (CIP)':c.estado==='si'?`que admite el ${c.uso}`:`y la compatibilidad del ${c.uso} se verifica con la ordenanza local y el Certificado de Informaciones Previas (CIP)`)(typeof PerfilaPRC!=='undefined'?PerfilaPRC.compat(E.P):null)}.`);
 out.push(P_(loc.join(' ')));if(PM)out.push(...PM.tablaWord(E,E.P,'Localización de los recintos'));
 out.push(H2('Tamaño'));
 const cant=num(S.cant);
 out.push(P_(S.tamano||[`El proyecto considera ${cant?fmt(cant)+' '+(S.unidadTxt||S.unidad||''):'la magnitud definida en el diseño'}${bd?S.deficit?` para una población objetivo de ${fmt(bd)} personas`:` para atender a ${fmt(bd)} beneficiarios directos`:''}.`,S.deficit?`La solución se orienta a reducir el déficit de ${fmt(num(S.deficit))} ${S.unidad||''} estimado en el diagnóstico.`:'',`Se ajusta ${/m²|m2/.test(S.unidad||'')?S.existe?'a la superficie existente que se interviene':'a la superficie disponible':S.kind==='anf'?'a la necesidad del servicio':'a los puntos definidos en el diagnóstico'} y a los estándares de la tipología, sin sobredimensionar la inversión ni los costos de operación${b?`: una solución mayor elevaría el CAE por sobre los ${$(b.cae)} anuales de la alternativa seleccionada sin aumentar la población atendida`:''}.`].filter(Boolean).join(' ')));
 out.push(H2('Tecnología y normativa'));
 out.push(P_(luz(S,T.tec)+(b?` La solución elegida tiene una vida útil de ${b.vida} años${o&&o.vida!==b.vida?` (frente a ${o.vida} de la otra alternativa)`:''} y un costo de mantención anual estimado de ${$(b.mant)}${b.desc?`; ${b.desc.replace(/\.$/,'').replace(/^.(?![A-ZÁÉÍÓÚÑ])/,c=>c.toLowerCase())}`:''}.`:'')+' La tecnología cumple el marco normativo descrito en este estudio.'));
 out.push(H2('Operación y sostenibilidad'));
 const pm=num(S.opAnual)&&num(S.monto)?num(S.opAnual)/num(S.monto):0;
 out.push(P_(`La operación y mantención estará a cargo de ${S.mantResp||'la institución responsable'}${num(S.opAnual)?`, con un costo anual estimado de ${$(S.opAnual)}${pm?` (${pct(pm)} de la inversión)`:''}`:''}, que se compromete mediante ${{concejo:'el acuerdo del Concejo Municipal',item:'el ítem del presupuesto anual vigente'}[S.respaldoOp]||'el certificado firmado por la autoridad'}. ${pm&&pm<=0.03?'Es un monto acotado, financiable con el presupuesto corriente de la institución.':'El monto queda incorporado en el presupuesto anual de la institución.'} Con ello la inversión mantiene su capacidad de servicio durante toda su vida útil y los beneficios del proyecto se sostienen en el tiempo.`));
 return out;
}
function indicadores(E,cb){
 const {P_,R}=E,out=[];
 const d=cb?[['Valor Actual Neto social (VAN)','suma de los beneficios menos los costos sociales de cada año, descontados a la tasa social. Un VAN positivo indica que el proyecto aumenta el bienestar de la sociedad.'],['Tasa Interna de Retorno social (TIR)','tasa de descuento que hace cero el VAN. El proyecto es rentable si la TIR supera la tasa social de descuento de 5,5%.']]
  :[['Valor Actual de Costos (VAC)','suma de los costos de inversión, operación, mantención y reinversión de cada alternativa, descontados a la tasa social, menos el valor residual. Mide el costo total para la sociedad; no incluye beneficios.'],['Costo Anual Equivalente (CAE)','transforma el VAC en un costo anual constante durante la vida útil. Permite comparar alternativas con vidas útiles distintas: la de menor CAE es la más eficiente.']];
 d.forEach(([a,b])=>out.push(P_([R(a+': ',{bold:true}),R(b)])));
 return out;
}
function certificados(E,S){
 const {H1,H2,P_,R,D}=E,out=[],AL=D&&D.AlignmentType,inst=S.inst||'[Institución]',nom=S.nombre||'[nombre de la iniciativa]',bip=S.bip||'[código BIP]';
 out.push(H1('Anexos'));
 out.push(P_(`Se adjuntan los modelos de certificados que habitualmente solicita el Gobierno Regional. Deben emitirse en papel institucional, con firma y timbre de la autoridad que corresponda.`));
 const cert=(t,cuerpo,firma,salto)=>{out.push(new D.Paragraph({pageBreakBefore:!!salto,children:[]}));out.push(H2(t));
  out.push(new D.Paragraph({alignment:AL&&AL.CENTER,spacing:{before:240,after:240},children:[R('CERTIFICADO',{bold:true})]}));
  cuerpo.forEach(p=>out.push(P_(p)));
  out.push(new D.Paragraph({alignment:AL&&AL.CENTER,spacing:{before:1200},children:[R('______________________________')]}));
  out.push(new D.Paragraph({alignment:AL&&AL.CENTER,children:[R(firma,{bold:true})]}));
  out.push(new D.Paragraph({alignment:AL&&AL.CENTER,children:[R(inst)]}));
  out.push(new D.Paragraph({alignment:AL&&AL.RIGHT,spacing:{before:360},children:[R(`${S.com}, ${S.fecha||'[fecha]'}`)]}))};
 cert('Certificado de no postulación a otras fuentes de financiamiento',[`Quien suscribe, [nombre], [cargo] de ${inst}, certifica que la iniciativa "${nom}"${S.sinBip?'':', código '+bip}, no ha sido postulada ni será postulada a otras fuentes de financiamiento distintas del ${S.fondo||'Fondo Nacional de Desarrollo Regional'}.`,'Se extiende el presente certificado para los fines de postulación ante el Gobierno Regional.'],'[Nombre y cargo]',true);
 cert('Certificado de asesoría técnica',[`Quien suscribe, [nombre], [cargo] de ${inst}, certifica que la ejecución de la iniciativa "${nom}"${S.sinBip?'':', código '+bip}, no contará con asesoría técnica de obra externa, y que la inspección técnica será ejercida por profesionales de la institución.`,'Se extiende el presente certificado para los fines de postulación ante el Gobierno Regional.'],'[Nombre y cargo]',true);
 if(S.kind!=='estudio')cert('Compromiso de operación y mantención',[`Quien suscribe, [nombre], [cargo] de ${inst}, certifica que la institución se compromete a financiar los costos de operación y mantención de la iniciativa "${nom}"${S.sinBip?'':', código '+bip}${num(S.opAnual)?', estimados en $'+fmt(num(S.opAnual))+' anuales,':''} durante toda su vida útil, con cargo a su presupuesto ordinario.`,'Se extiende el presente certificado para los fines de postulación ante el Gobierno Regional.'],'[Nombre y cargo]',true);
 return out;
}

function evolucion(E,S){
 const {H2,P_,T:TB,CAP}=E,X=S.X3,out=[];if(!X||!X.proyC||!X.proyC.length)return out;
 const pc=X.proyC,pr=X.proyR||[],pn=X.proyN||[],ix=y=>y-2002,yrs=[2002,2007,2012,2017,2022,2024,2026,2030,2035];
 out.push(H2('Evolución y proyección de la población comunal'));
 const v1=pc[ix(2017)]/pc[ix(2002)]-1,vr=pr[ix(2017)]&&pr[ix(2002)]?pr[ix(2017)]/pr[ix(2002)]-1:null;
 const r35=Math.pow(pc[ix(2035)]/pc[ix(2025)],1/10)-1,rr35=pr[ix(2025)]?Math.pow(pr[ix(2035)]/pr[ix(2025)],1/10)-1:null;
 out.push(P_(`Según las estimaciones y proyecciones de población del INE (base Censo 2017), la comuna de ${S.com} pasó de ${fmt(pc[ix(2002)])} habitantes en 2002 a ${fmt(pc[ix(2017)])} en 2017, una variación de ${pct(v1)}${vr!=null?`, ${Math.abs(v1-vr)<0.02?'similar a':v1>vr?'superior a':'inferior a'} la de la región (${pct(vr)})`:''}. Para el período 2025-2035 el INE proyecta una tasa de crecimiento anual de ${pct(r35,2)}${rr35!=null?', frente a '+pct(rr35,2)+' en la región':''}, con lo que la comuna alcanzaría ${fmt(pc[ix(2035)])} habitantes en 2035.`));
 out.push(TB(['Año','Comuna','Región','País','Tipo de dato'],yrs.map(y=>[String(y),fmt(pc[ix(y)]),pr.length?fmt(pr[ix(y)]):'–',pn.length?fmt(pn[ix(y)]):'–',y<=2017?'Estimación INE':y<=2024?'Estimación INE':'Proyección INE']),[1300,1800,1900,1900,1938]));
 out.push(CAP('Evolución y proyección de la población','INE, Estimaciones y proyecciones de población 2002-2035, base Censo 2017'));
 const c24=X.com&&X.com.pob;
 if(c24){const d=c24/pc[ix(2024)]-1;out.push(P_(`El Censo 2024 registró ${fmt(c24)} personas en la comuna, ${Math.abs(d)<0.01?'prácticamente igual a':(d>0?pct(d)+' más que':pct(-d)+' menos que')} la estimación del INE para ese año. Este estudio usa el Censo 2024 como población base, por ser el dato más reciente, y la tasa de crecimiento para proyectarla en el horizonte de evaluación.`))}
 if(S.H&&S.crecUsada!=null){const us=num(S.crecUsada)/100,dif=1-Math.pow((1+r35)/(1+us),num(S.H));
  out.push(P_(`La tasa usada en la proyección de este estudio es de ${String(S.crecUsada).replace('.',',')}% anual${S.crecCensal===false?'':', que corresponde a la región entre los censos 2017 y 2024'}. ${Math.abs(dif)<0.005?`Es equivalente a la tasa comunal que proyecta el INE (${pct(r35,2)}).`:`La tasa comunal que proyecta el INE es de ${pct(r35,2)}: con ella, la población y la demanda del último año del horizonte serían ${pct(Math.abs(dif))} ${dif>0?'menores':'mayores'}${Math.abs(dif)<=0.2?', diferencia que queda dentro del rango del análisis de sensibilidad':''}.`}`))}
 return out;
}


// OGUC art. 2.3.2 (y 2.3.3 pasajes)
const VIAS=[
 {id:'expresa',n:'Expresa',vel:'80 a 100',lo:50,cal:21,ac:null,flujo:'más de 4.000 veh/h',fun:'Relaciones intercomunales a escala regional; cruces a no menos de 1.000 m; sin estacionamiento.'},
 {id:'troncal',n:'Troncal',vel:'50 a 80',lo:30,cal:14,ac:3.5,flujo:'más de 2.000 veh/h',fun:'Conecta zonas urbanas de la intercomuna; cruces y paraderos preferentemente a más de 500 m; sin estacionamiento.'},
 {id:'colectora',n:'Colectora',vel:'40 a 50',lo:20,cal:14,ac:3,flujo:'más de 1.500 veh/h',fun:'Corredor de distribución entre residencia, empleo y servicios; el estacionamiento puede prohibirse.'},
 {id:'servicio',n:'De servicio',vel:'30 a 40',lo:15,cal:7,ac:2.5,flujo:'alrededor de 600 veh/h',fun:'Acceso a servicios y comercio en centros y subcentros; paraderos preferentemente a más de 300 m.'},
 {id:'local',n:'Local',vel:'20 a 30',lo:11,cal:7,ac:2,flujo:'capacidad media o baja',fun:'Relaciona las vías mayores con la vivienda; permite estacionamiento.'},
 {id:'pasaje',n:'Pasaje (art. 2.3.3)',vel:'–',lo:8,cal:null,ac:null,flujo:'tránsito peatonal y vehicular eventual',fun:'Ancho entre líneas oficiales de 8 a 11 m; en fondo sin salida, retorno con radio interior de al menos 6 m.'}];
const dec=v=>String(v).replace('.',',');
const nm=v=>{const x=parseFloat(String(v==null?'':v).replace(',','.'));return isFinite(x)?x:0};
function clasificacionVial(E,S){
 const {H2,P_,T:TB,CAP,PEND}=E,out=[];if(S.tema!=='vial'||/interurb|rural|camino/i.test(S.tip||''))return out;
 const c=VIAS.find(x=>x.id===S.catVial),lo=nm(S.anchoLO),cal=nm(S.calzada),ac=nm(S.acera);
 out.push(H2('Clasificación de la vía según la OGUC'));
 out.push(P_(`El artículo 2.3.2 de la Ordenanza General de Urbanismo y Construcciones clasifica las vías urbanas según su función en la red, y fija para cada categoría la velocidad de diseño, el ancho mínimo entre líneas oficiales, el ancho mínimo de calzada y de aceras, y el flujo que se espera que sirvan. La categoría de cada vía la asigna el instrumento de planificación territorial vigente (Plan Regulador Comunal o Intercomunal), que define la vialidad estructurante y sus anchos.`));
 out.push(TB(['Categoría','Velocidad de diseño (km/h)','Ancho entre líneas oficiales (m)','Calzada mínima (m)','Acera mínima (m)','Flujo'],VIAS.map(x=>[(c&&c.id===x.id?'► ':'')+x.n,x.vel,(x.id==='pasaje'?'8 a 11':String(x.lo)),x.cal?String(x.cal):'–',x.ac?dec(x.ac):'–',x.flujo]),[1700,1250,1450,1200,1150,2088],{num:false}));
 out.push(CAP('Categorías de vías urbanas y sus exigencias mínimas','OGUC, artículos 2.3.2 y 2.3.3'));
 if(!c){out.push(PEND('categoría de la vía según el PRC (expresa, troncal, colectora, de servicio, local o pasaje), ancho entre líneas oficiales, calzada y aceras actuales'));return out}
 out.push(P_(`La vía del proyecto${S.lugar?', '+S.lugar+',':''} está clasificada como ${c.n.toLowerCase()} ${S.prcZona?'en el instrumento de planificación vigente':'según el instrumento de planificación territorial'}. ${c.fun} Para esta categoría la OGUC exige ${c.id==='pasaje'?'':'una velocidad de diseño de '+c.vel+' km/h, '}un ancho mínimo entre líneas oficiales de ${c.id==='pasaje'?'8 a 11':c.lo} m${c.cal?', una calzada de al menos '+c.cal+' m':''}${c.ac?' y aceras de '+dec(c.ac)+' m':''}.`));
 if(lo||cal||ac){const rows=[];
  if(lo)rows.push(['Ancho entre líneas oficiales',dec(lo)+' m',(c.id==='pasaje'?'8':String(c.lo))+' m',lo>=c.lo?'Cumple':'No cumple']);
  if(cal&&c.cal)rows.push(['Ancho de calzada proyectado',dec(cal)+' m',c.cal+' m',cal>=c.cal?'Cumple':'No cumple']);
  if(ac&&c.ac)rows.push(['Ancho de acera proyectado',dec(ac)+' m',dec(c.ac)+' m',ac>=c.ac?'Cumple':'No cumple']);
  out.push(TB(['Elemento del perfil','Proyecto','Mínimo OGUC','Resultado'],rows,[3200,1800,1800,2038],{num:false}));
  out.push(CAP('Verificación del perfil proyectado','elaboración propia en base a OGUC art. 2.3.2'));
  const no=rows.filter(r=>r[3]==='No cumple');
  out.push(P_(no.length?`El perfil no alcanza el mínimo en ${no.map(r=>r[0].toLowerCase()).join(' y ')}. Al tratarse de una vía existente consolidada, el proyecto se acoge a las disposiciones de adecuación de vías existentes del mismo artículo 2.3.2, que permiten mantener el ancho disponible entre líneas oficiales cuando las edificaciones existentes impiden alcanzarlo, priorizando la continuidad de la calzada y una acera libre de obstáculos. La Dirección de Obras Municipales y el SERVIU deben visar esta solución.`:`El perfil proyectado cumple las exigencias mínimas de la categoría, por lo que la solución es coherente con la función que el instrumento de planificación asigna a la vía.`))}
 else out.push(PEND('anchos actuales y proyectados de la vía (entre líneas oficiales, calzada y aceras) para verificar el cumplimiento de la OGUC'));
 return out;
}
/* ---- NIP 2026, requisitos de terreno (DESI 2026) y consulta a involucrados (DESI 2024) ---- */
const NIPF='MDSF y Ministerio de Hacienda, Normas, Instrucciones y Procedimientos para el Proceso de Inversión Pública (NIP) 2026';
const TERF='MDSF, División de Evaluación Social de Inversiones, Requisitos genéricos sobre las propiedades en que se proyectan edificaciones, 2026';
function terrenoReq(E,S){const {H3,H2,P_,T:TB,CAP}=E,h=H3||H2,out=[],t=S.terreno||'',dis=S.etapa==='diseno',ej=S.etapa==='ejecucion';
 const tr=[['Copia de extracto o escritura (dirección, deslindes y rol SII)','Todas'],['Certificado de dominio vigente','Todas'],['Certificado de hipotecas, gravámenes y prohibiciones','Todas']];
 if(t==='comodato'||t==='concesion'){tr.push(['Comodato, concesión o destinación irrevocable por al menos el horizonte de evaluación (Bienes Nacionales: DL 1.939, art. 56; SERVIU: DS 355/1976, arts. 4 y 5)',ej?'Ejecución: instrumento perfeccionado':'Diseño: instrumento o certificación de trámite'])}
 if(t==='compra'){tr.push([ej?'Copia de la escritura de compraventa':'Copia del compromiso de compraventa ante notario',ej?'Ejecución':'Diseño']);tr.push(['Estimación del costo del suelo: tasación de perito, avisos de venta o estudios de mercado','Todas'])}
 if(t==='bnup'&&!PTM(E))tr.splice(0,3,['Certificado de la Dirección de Obras Municipales que acredita la condición de bien nacional de uso público','Todas']);
 const PM=PTM(E);if(PM){const PL=PM.lista(E.P),de=(...x)=>PL.filter(p=>x.includes(p.ten)).map(p=>p.cod),b=de('bnup'),c=de('comodato','fiscal'),q=x=>` (${PM.enum_(x)})`;if(b.length===PL.length)tr.length=0;else tr.push(['Certificado de Informaciones Previas (CIP)','Todas']);
  if(t!=='comodato'&&t!=='concesion'&&c.length)tr.push(['Comodato, concesión o destinación irrevocable por al menos el horizonte de evaluación (Bienes Nacionales: DL 1.939, art. 56; SERVIU: DS 355/1976, arts. 4 y 5)'+q(c),ej?'Ejecución: instrumento perfeccionado':'Diseño: instrumento o certificación de trámite']);
  if(b.length)tr.push(['Certificado de la Dirección de Obras Municipales que acredita la condición de bien nacional de uso público'+q(b),'Todas'])}
 out.push(h('Requisitos de propiedad del terreno'));
 out.push(P_(`Conforme a los requisitos genéricos del Ministerio de Desarrollo Social y Familia, todo proyecto debe ejecutarse en un inmueble de propiedad del Estado o con derechos de uso acreditados, sin impedimentos para su desarrollo. ${PM?PM.notaPredios(E.P).replace(/^Adjuntar/,'Los antecedentes de la tabla se adjuntan')+'.':t==='bnup'?'Al tratarse de un bien nacional de uso público, se acredita su condición con la Dirección de Obras Municipales.':'Se acredita el dominio y la inexistencia de impedimentos con los antecedentes de la tabla.'} Los documentos del Conservador de Bienes Raíces no pueden tener una fecha de emisión anterior a 180 días respecto del ingreso de respuestas a observaciones.`));
 out.push(TB(['Antecedente','Etapa'],tr,[6838,2000],{num:false}));out.push(CAP('Antecedentes de propiedad del terreno',TERF));
 return out}
const INV_TIPS=/^(edif-publica|justicia|poder-judicial|justicia-juvenil|penitenciario|carabineros|pdi)$/;
function involucrados(E,S){const {H2,P_,T:TB,CAP,LI}=E,out=[];if(!INV_TIPS.test(S.tip||'')||!(S.etapa==='diseno'||S.etapa==='ejecucion'))return out;
 out.push(H2('Consulta a involucrados'));
 out.push(P_(`Los proyectos de edificación pública de construcción, ampliación, reposición o mejoramiento que postulan a diseño o ejecución deben acreditar un proceso formal de consulta a los involucrados (MDSF, Requisitos de consulta a involucrados, 2024). Participan al menos dos representantes de la asociación de funcionarios y dos del comité paritario, y uno de ellos actúa como vocero o vocera de la perspectiva de género. El acta firmada resume las materias consultadas, los acuerdos y los desacuerdos, con una adenda que fundamenta lo no incorporado.`));
 out.push(P_('Materias que se consultan en la etapa de diseño:'));
 ['La identificación del problema a resolver','Las alternativas consideradas y la solución escogida','La localización del proyecto','El programa arquitectónico','El cronograma de diseño y ejecución','Los montos por asignación e ítem'].forEach(x=>out.push(LI?LI(x):P_('• '+x)));
 out.push(TB(['Aporte, requerimiento o demanda','Situación en el proyecto','Estado final','Observaciones'],[['[Completar]','','Incorporada / parcialmente / no incorporada','']],[2800,2400,1900,1738],{num:false}));
 out.push(CAP('Resumen del acta de involucrados','Formato MDSF, 2024'));
 return out}
function postulacionSNI(E,S){const {H2,P_,T:TB,CAP}=E,out=[];if(S.via!=='sni')return out;const ej=S.etapa==='ejecucion';
 out.push(H2('Antecedentes para la carpeta digital del BIP'));
 out.push(P_(`Según las NIP 2026, la postulación se registra en la carpeta digital ex ante del Banco Integrado de Proyectos (BIP), ordenada por subcarpetas. Para ser declarada admisible, la iniciativa debe acompañar el oficio de la institución financiera, firmado por la jefatura superior del servicio, y los antecedentes mínimos de la etapa: ${ej?'el estudio preinversional, el diseño terminado del proyecto completo, las especificaciones técnicas y el presupuesto detallado para la ejecución':'el estudio preinversional, los términos de referencia y el presupuesto detallado de la etapa a la que postula'}.`));
 if(S.s31docs){out.push(TB(['Antecedente','Estado'],S.s31docs,[6200,2638],{num:false}));out.push(CAP('Antecedentes de la postulación como proyecto menor a 5.000 UTM','Ord. N° 40/2024 Hacienda y MDSF e instructivo regional'));return out}
 const PM=PTM(E);
 const rows=[['Estudio preinversional','Este estudio y, si corresponde, el resumen ejecutivo de la etapa anterior'],['Evaluación económica y presupuesto','Planillas de evaluación con flujos e indicadores; presupuesto detallado por asignación'],['Términos de referencia y especificaciones técnicas',ej?'Especificaciones técnicas de obras civiles y TDR de asesorías, si las hay':'Términos de referencia de la consultoría'],['Planos e ingeniería',ej?'Planos de arquitectura, especialidades, topografía y emplazamiento':'Plano de ubicación y emplazamiento referencial'],['Terreno y otros','Escrituras, comodato, certificado de dominio vigente y de gravámenes'+(PM?' y CIP. '+PM.notaPredios(E.P)+'.':'')],['Equipos y equipamiento','Fichas técnicas y cotizaciones de respaldo'],['Oficios','Oficio de postulación de la institución financiera y oficios de respuesta a observaciones'],['Anexos','Certificados, factibilidades, actas de participación y otros respaldos']];
 out.push(TB(['Subcarpeta BIP','Contenido para esta postulación'],rows,[3000,5838],{num:false}));out.push(CAP('Carpeta digital ex ante de la iniciativa',NIPF));
 if((S.docs||[]).length){out.push(P_('Los antecedentes que exigen los Requisitos de Información Sectorial (RIS) para esta etapa se encuentran en el siguiente estado a la fecha de este documento:'));out.push(TB(['Antecedente','Estado'],S.docs,[6838,2000],{num:false}));out.push(CAP('Antecedentes sectoriales y su estado','RIS 2026 del subsector'))}
 out.push(H2('Plazos del análisis técnico-económico'));
 out.push(P_('Una vez admisible, el Ministerio de Desarrollo Social y Familia emite el primer Resultado del Análisis Técnico-Económico (RATE) en un máximo de 10 días hábiles. Si el resultado es Falta de Información (FI) u Objetado Técnicamente (OT), la institución tiene hasta 60 días hábiles para responder las observaciones; si no lo hace, la iniciativa queda con RATE OT automático. Cada respuesta se analiza en otros 10 días hábiles. Con RATE RS para el año, la identificación presupuestaria con recursos del FNDR se rige por los plazos del Gobierno Regional.'));
 out.push(P_(`La recomendación satisfactoria manual de una iniciativa nueva rige para el año presupuestario en que se obtiene y los dos siguientes, como RATE automático, siempre que no cambien la naturaleza del proyecto, la oferta, la demanda ni la normativa. Los estudios de prefactibilidad o factibilidad y los diseños tienen una vigencia de 3 años desde su aprobación por la institución técnica, según las Normas, Instrucciones y Procedimientos (NIP) 2026.`));
 return out}

/* Cambio climático y requisitos del diseño (observaciones MDSF a El Volcán, 2026). */
function climaSeccion(E,S){const {H2,P_,PEND}=E,out=[H2('Mitigación y adaptación al cambio climático')],ley='En concordancia con la Ley Marco de Cambio Climático (Ley N° 21.455), ',ps=String(S.clima||'').split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
 // El texto del formulador manda; si no hay, se declara el enfoque según la tipología. Nunca se imprime la instrucción ("el proyecto debe indicar…").
 if(ps.length){ps.forEach((p,i)=>out.push(P_(i?p:/21\.455/.test(p)?p:ley+'se analizó la relación del proyecto con la mitigación y la adaptación. '+p)));return out}
 const T={alumbrado:'el proyecto aporta a la mitigación, porque las luminarias LED reducen el consumo eléctrico y las emisiones asociadas respecto de las tecnologías de descarga.',espacio:'el proyecto se orienta a la adaptación, mediante el uso de especies de bajo consumo hídrico, sombra y superficies permeables cuando el diseño las considera.',agua:'el proyecto se orienta a la adaptación, porque mejora la continuidad del abastecimiento frente a la menor disponibilidad de las fuentes.'}[S.tema];
 out.push(P_(ley+(T||'se analizó la relación del proyecto con la mitigación y la adaptación. Por su escala, la iniciativa no tiene como objetivo reducir emisiones ni la vulnerabilidad climática del territorio, por lo que se clasifica como neutra respecto de ambos enfoques.')));out.push(PEND('medidas concretas de mitigación o adaptación del proyecto y, si aplica, su costo'));return out}
function tdrDiseno(E,S){const {H2,P_,T:TB,CAP}=E,out=[];if(S.etapa!=='diseno')return out;
 out.push(H2('Contenidos mínimos de los términos de referencia del diseño'));
 out.push(P_('Los términos de referencia y el presupuesto de la consultoría de diseño deben incluir los productos y aprobaciones que el analista exige, con valores determinados por especialidad:'));
 const r=[['Levantamiento y diagnóstico del estado de la infraestructura existente','Si interviene infraestructura existente'],['Estudio de cabida con usos de suelo y normativa aplicable','Siempre'],['Permiso de anteproyecto antes de desarrollar especialidades','Si aplica conjunto armónico o normas especiales'],['Plan de gestión de residuos de construcción y demolición (NCh 3562)','Siempre'],['Aprobaciones SERVIU y Vialidad','Si interviene el espacio público o accesos'],['Informe de Mitigación de Impacto Vial (IMIV, Ley 20.958)','Si el proyecto lo requiere según la OGUC'],['Visación del organismo sectorial (por ejemplo, IND en deportes)','Según la RIS del subsector'],['Presupuesto preliminar de ejecución','Siempre']];
 out.push(TB(['Producto o aprobación','Cuándo aplica'],r,[5838,3000],{num:false}));out.push(CAP('Contenidos mínimos de los términos de referencia del diseño','MDSF, observaciones RATE 2026'));return out}

const API={lugT,temaTx,climaSeccion,tdrDiseno,terrenoReq,involucrados,postulacionSNI,clasificacionVial,VIAS,evolucion,TEMAS,PROC,temaDe,procesoDe,pobSexoEdad,marcoConceptual,proceso,coherencia,marcoNormativo,poblacion,beneficios,optimizacion,justificacion,indicadores,certificados};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaProf=API;
})(typeof window!=='undefined'?window:this);
