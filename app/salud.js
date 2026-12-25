// PerfilaSalud: antecedentes sanitarios para preinversionales de salud (SAR, CESFAM, CECOSF, PSR y cualquier vía con tema salud).
// Datos en datos_comunales.json: com[cut].ins (inscritos validados FONASA), .tas (tasas vitales DEIS 2023), .sm (salud municipal SINIM 2025),
// .urg (atenciones de urgencia DEIS 2024-2025 por establecimiento), insTot y ssi[código SS] (ficha del Servicio de Salud, p. ej. Cuenta Pública SSMSO 2025).
(function(){
const BD=()=>typeof PerfilaSaludBD!=='undefined'?PerfilaSaludBD:(typeof require!=='undefined'?require('./saludbd.js'):null);
const fu=(ss,k)=>{const b=BD();return b?b.fu(ss,k):ss.fuente};
const fmt=n=>(n===null||n===undefined||isNaN(n))?'–':Math.round(n).toLocaleString('de-DE');
const f1=n=>(n===null||n===undefined||isNaN(n))?'–':(+n).toFixed(1).replace('.',',');
const pc=(a,b)=>b?f1(a/b*100)+'%':'–';
const yl=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a[a.length-1];
const CAUSAS=[['Enfermedades del sistema respiratorio',5],['Enfermedades del sistema circulatorio',6],['Traumatismos y envenenamientos',7],['Salud mental',8],['Diarrea aguda',9]];
const EDADES=['Menores de 1 año','1 a 4 años','5 a 14 años','15 a 64 años','65 años y más'];
const TIPOS={SAPU:'SAPU',SAR:'SAR',SUR:'SUR',Hospital:'Urgencia hospitalaria',CEAR:'CEAR'};
const F_URG='MINSAL-DEIS, Atenciones de Urgencia 2024 y 2025',F_INS='FONASA, población inscrita validada dic. 2025 (BCN, Reportes comunales 2026)',F_TAS='MINSAL-DEIS, Estadísticas vitales 2023 (BCN, Reportes comunales 2026)',F_SM='SUBDERE-SINIM, salud municipal 2025';

// Contexto: se arma en gen.js contexto(P,DC) para no pasar DC a todos los generadores.
function ctx(DC,c0,ssC){if(!DC||!c0)return null;
 const cutOf=c=>{for(const k in DC.com)if(DC.com[k]===c)return k;return ''};
 const b=BD();if(b)b.cargar(DC,c0.ssc); // en la app queda lista para el Word; las pruebas usan aplicar()
 return {ins:c0.ins||null,tas:c0.tas||null,sm:c0.sm||null,urg:c0.urg||[],ssi:(DC.ssi&&DC.ssi[c0.ssc])||null,insTot:DC.insTot||null,
  ssUrg:(ssC||[]).flatMap(c=>(c.urg||[]).map(r=>[c.n].concat(r))),regIns:Object.values(DC.com).filter(c=>c.r===c0.r).reduce((a,c)=>a+(c.ins||0),0),ssIns:(ssC||[]).map(c=>[c.n,c.ins||0,(c.pir||[]).reduce((a,b)=>a+b,0),cutOf(c)]),regCut:(c0.r||'')}}

// Atenciones DEIS de la comuna como [[nombre, atenciones]] para P.diag.red (sin IA). tipos: SAPU/SAR/SUR por defecto.
function redDeis(DC,comuna,conHosp){if(!DC||!DC.com)return [];const n=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const c=Object.values(DC.com).find(x=>n(x.n)===n(comuna));if(!c||!c.urg)return [];
 return c.urg.filter(r=>conHosp||/^(SAPU|SAR|SUR)$/.test(r[2])).filter(r=>r[4]>0).map(r=>[r[1],r[4]])}

const TT=E=>(h,r,w,o)=>E.T(h,r.map(x=>/^Total/.test(x[0])&&E.bold?E.bold(x):x),w,o);
function sinX(X3){return !X3||!X3.sal}

// Situación previsional: inscritos validados FONASA vs población Censo.
function previsional(E,X3,com){if(sinX(X3))return [];const S=X3.sal,o=[],{P_,CAP}=E,T=TT(E);
 if(!S.ins)return o;const pob=X3.com&&X3.com.pob;
 o.push(P_(`Según FONASA, a diciembre de 2025 la comuna de ${com} registra ${fmt(S.ins)} personas inscritas y validadas en sus establecimientos de atención primaria, lo que equivale al ${pc(S.ins,pob)} de la población censada en 2024 (${fmt(pob)} habitantes). La población inscrita validada es la base del financiamiento per cápita de la atención primaria y la población que usa preferentemente la red pública, por lo que define la demanda potencial del proyecto.`));
 const rows=[];
 if(S.ssIns&&S.ssIns.length>1){S.ssIns.forEach(r=>rows.push([r[0],fmt(r[1]),fmt(r[2]),pc(r[1],r[2])]));const a=S.ssIns.reduce((x,r)=>x+r[1],0),b=S.ssIns.reduce((x,r)=>x+r[2],0);rows.push(['Total Servicio de Salud',fmt(a),fmt(b),pc(a,b)])}
 else rows.push([com,fmt(S.ins),fmt(pob),pc(S.ins,pob)]);
 const it=S.insTot;{const rg=S.regIns;if(rg&&X3.reg)rows.push(['Región',fmt(rg),fmt(X3.reg.pob),pc(rg,X3.reg.pob)]);if(it&&it.pais&&X3.pais)rows.push(['País',fmt(it.pais),fmt(X3.pais.pob),pc(it.pais,X3.pais.pob)])}
 if(S.ssIns&&S.ssIns.some(r=>r[2]&&r[1]>r[2]))o.push(P_(`La inscripción se registra en el establecimiento donde la persona se atiende y no en su comuna de residencia, por lo que en ${yl(S.ssIns.filter(r=>r[2]&&r[1]>r[2]).map(r=>r[0]))} los inscritos superan a la población censada: parte de ellos reside en comunas vecinas. Esta relación debe considerarse al definir el área de influencia y la población objetivo.`));
 o.push(T(['Territorio','Inscritos validados FONASA 2025','Población Censo 2024','% inscrito'],rows,[3238,2000,1800,1800]));o.push(CAP('Población inscrita validada en atención primaria',F_INS+'; INE, Censo 2024'));
 o.push(...pirInscritos(E,X3,com));
 if(S.sm&&S.sm[1]!=='N'){const sm=S.sm;o.push(P_(`La atención primaria comunal es administrada por ${sm[1]==='C'?'una corporación municipal':'el departamento de salud municipal'}. En ${sm[0]} sus ingresos alcanzaron M$ ${fmt(sm[4])} y sus gastos M$ ${fmt(sm[5])}; el aporte del MINSAL vía per cápita representó el ${f1(sm[2])}% de los ingresos y el aporte municipal fue de M$ ${fmt(sm[3])} (${F_SM}).`))}
 if(S.ssi&&S.ssi.insVal&&!S.ssi.nac)o.push(P_(`En el conjunto del Servicio de Salud ${S.ssi.n.replace(/^Servicio de Salud /,'')}, la población validada por FONASA en ${S.ssi.anio} fue de ${fmt(S.ssi.insVal)} personas, de un total de ${fmt(S.ssi.hab)} habitantes estimados (${pc(S.ssi.insVal,S.ssi.hab)}), y ${fmt(S.ssi.usuarios)} usuarios utilizaron la red durante el año (${S.ssi.fuente}).`));
 return o}

// Indicadores vitales DEIS 2023 (incluye mortalidad infantil).
function epidemiologia(E,X3,com){if(sinX(X3))return [];const S=X3.sal,o=[],{P_,CAP}=E,T=TT(E);const t=S.tas;
 if(t&&t.slice(1).some(v=>v!=null)){
  o.push(P_(`Las tasas oficiales del DEIS para ${t[0]}, calculadas sobre la población proyectada por el INE para ese año (por eso pueden diferir de las aproximaciones sobre el Censo 2024), muestran en ${com} una tasa global de fecundidad de ${f1(t[1])} hijos por mujer, una tasa de natalidad de ${f1(t[2])} nacidos vivos y una tasa de mortalidad general de ${f1(t[3])} defunciones por cada 1.000 habitantes`+(t[4]!=null?`, y una tasa de mortalidad infantil de ${f1(t[4])} defunciones de menores de un año por cada 1.000 nacidos vivos.`:'.')));
  o.push(T(['Indicador ('+t[0]+')','Valor'],[['Tasa global de fecundidad (hijos por mujer)',f1(t[1])],['Tasa de natalidad (por 1.000 hab.)',f1(t[2])],['Tasa de mortalidad general (por 1.000 hab.)',f1(t[3])],['Tasa de mortalidad infantil (por 1.000 nacidos vivos)',f1(t[4])]],[6338,2500]));o.push(CAP('Indicadores de estadísticas vitales de la comuna',F_TAS))}
 const ss=S.ssi;if(ss){
  if(ss.mort)o.push(P_(`En la red del ${ss.n}, la tasa de mortalidad general alcanza ${f1(ss.mort)} por cada 1.000 habitantes${ss.mortCausas?`; las principales causas de muerte son ${ss.mortCausas}`:` (${fu(ss,'mort')})`}.`));
  if(ss.env)o.push(P_(`El índice de envejecimiento del Servicio es de ${fmt(ss.env[0])} personas de 60 años y más por cada 100 menores de 15 años${ss.env[1]?`, y se proyecta en ${fmt(ss.env[1])} al año 2030`:''}, lo que aumenta la carga de enfermedades crónicas y la demanda de atención.`));
  if(ss.prev&&ss.prev.length){o.push(T(['Condición','Prevalencia Servicio (%)','Prevalencia nacional ENS (%)'],ss.prev.map(r=>[r[0],f1(r[1]),f1(r[2])]),[4638,2100,2100]));o.push(CAP('Prevalencia de enfermedades crónicas en la red',fu(ss,'prev')))}
  if(ss.riesgo&&ss.riesgo.length){const tt=ss.riesgo.reduce((a,r)=>a+r[1],0);o.push(P_(`La estratificación de la población inscrita según riesgo (multimorbilidad crónica) muestra ${fmt(ss.riesgo[0][1])} personas en el grupo de alto riesgo, ${pc(ss.riesgo[0][1],tt)} del total estratificado.`));o.push(T(['Estrato de riesgo','Personas','%'],ss.riesgo.map(r=>[r[0],fmt(r[1]),pc(r[1],tt)]).concat([['Total',fmt(tt),'100,0%']]),[4838,2000,2000]));o.push(CAP('Estratificación de la población por riesgo',ss.fuente))}}
 const b=BD();if(b){o.push(...b.enControl(E,X3,com));o.push(...b.egresos(E,X3,com))}
 return o}

// Morbilidad observada en las consultas de urgencia de la comuna (causas y edades DEIS 2025).
function morbilidad(E,X3,com){if(sinX(X3))return [];const S=X3.sal,o=[],{P_,CAP}=E,T=TT(E);const u0=S.urg||[];if(!u0.length)return o;
 const ua=u0.filter(r=>/^(SAPU|SAR|SUR)$/.test(r[2])&&r[4]>0),u=ua.length?ua:u0,dond=ua.length?'los dispositivos de urgencia de atención primaria (SAPU, SAR y SUR) de '+com:'los establecimientos de urgencia de '+com;
 const tot=u.reduce((a,r)=>a+r[4],0);if(!tot)return o;
 const ca=CAUSAS.map(([n,i])=>[n,u.reduce((a,r)=>a+(r[i]||0),0)]);const otras=tot-ca.reduce((a,r)=>a+r[1],0);
 const ed=EDADES.map((n,i)=>[n,u.reduce((a,r)=>a+((r[10]||[])[i]||0),0)]);const edT=ed.reduce((a,r)=>a+r[1],0);
 o.push(P_(`Las ${fmt(tot)} atenciones de urgencia registradas en 2025 en ${dond} permiten caracterizar la morbilidad aguda de la población. Las enfermedades respiratorias concentran el ${pc(ca[0][1],tot)} de las consultas y los traumatismos y envenenamientos el ${pc(ca[2][1],tot)}; las causas circulatorias, de salud mental y la diarrea aguda suman el ${pc(ca[1][1]+ca[3][1]+ca[4][1],tot)}. El resto corresponde a otras causas médicas.`));
 o.push(T(['Grupo de causas (2025)','Atenciones','%'],ca.map(r=>[r[0],fmt(r[1]),pc(r[1],tot)]).concat([['Otras causas',fmt(otras),pc(otras,tot)],['Total',fmt(tot),'100,0%']]),[4838,2000,2000]));o.push(CAP('Atenciones de urgencia por grupo de causas',F_URG));
 if(edT){o.push(P_(`Por edad, el ${pc(ed[3][1],edT)} de las atenciones corresponde a personas de 15 a 64 años, el ${pc(ed[4][1],edT)} a personas de 65 años y más y el ${pc(ed[0][1]+ed[1][1]+ed[2][1],edT)} a menores de 15 años.`));
  o.push(T(['Grupo de edad (2025)','Atenciones','%'],ed.map(r=>[r[0],fmt(r[1]),pc(r[1],edT)]),[4838,2000,2000]));o.push(CAP('Atenciones de urgencia por grupo de edad',F_URG))}
 o.push(...estacional(E,X3,com));return o}

// Producción de la red de urgencia: comuna con 2024 y 2025, y totales del Servicio.
function redUrgencia(E,X3,com){if(sinX(X3))return [];const S=X3.sal,o=[],{P_,CAP}=E,T=TT(E);const u=(S.urg||[]).filter(r=>r[4]>0||r[3]>0);
 if(u.length){const a=u.reduce((x,r)=>x+r[3],0),b=u.reduce((x,r)=>x+r[4],0);const aps=u.filter(r=>/^(SAPU|SAR|SUR)$/.test(r[2])),bA=aps.reduce((x,r)=>x+r[4],0);
  o.push(P_(`Según el DEIS, ${u.length===1?`el único establecimiento de ${com} con registro en la base de Atenciones de Urgencia sumó`:`los ${u.length} establecimientos de ${com} con registro en la base de Atenciones de Urgencia sumaron`} ${fmt(b)} atenciones en 2025, ${b>=a?'un aumento':'una disminución'} de ${f1(Math.abs(a?(b-a)/a*100:0))}% respecto de 2024 (${fmt(a)}). De ellas, ${fmt(bA)} (${pc(bA,b)}) se realizaron en dispositivos de atención primaria (SAPU, SAR y SUR).`));
  o.push(T(['Establecimiento','Tipo','Atenciones 2024','Atenciones 2025','Variación'],u.map(r=>[r[1],TIPOS[r[2]]||r[2],fmt(r[3]),fmt(r[4]),r[3]?f1((r[4]-r[3])/r[3]*100)+'%':'–']).concat([['Total','',fmt(a),fmt(b),a?f1((b-a)/a*100)+'%':'–']]),[3638,1500,1250,1250,1200]));o.push(CAP('Atenciones de urgencia por establecimiento de la comuna',F_URG))}
 const ss=S.ssi;if(ss&&ss.urgSerie){const sr=ss.urgSerie,l=sr[sr.length-1];
  o.push(P_(`En el conjunto del ${ss.n} se realizaron ${fmt(l[1])} atenciones de urgencia en ${l[0]}; el ${f1(ss.urgAps)}% se resolvió en ${ss.nac?'SAPU, SAR y SUR':'SAPU y SAR'} y el resto en las unidades de emergencia hospitalaria. ${ss.nac?(sr.length>2?`La serie incluye los años en que informó al menos el 80% de los dispositivos que registran hoy (${ss.urgEst[0]} en ${sr[0][0]} y ${ss.urgEst[1]} en ${l[0]})`+(sr[0][0]<=2021?', y refleja la menor consulta de los años de pandemia.':'.'):''):'La serie muestra la caída de 2020 por la pandemia y la recuperación posterior a niveles cercanos a los de 2018-2019.'}`));
  if(sr.length>2)o.push(T(['Año',...sr.map(r=>String(r[0]))],[['Atenciones',...sr.map(r=>fmt(r[1]))]],[1400].concat(sr.map(()=>Math.floor(7438/sr.length)))));if(sr.length>2)o.push(CAP('Atenciones de urgencia de la red del Servicio de Salud',fu(ss,'urg')));
  if(ss.categ&&ss.categ.aps&&ss.categ.hosp){const uA=ss.nac?'SAPU, SAR y SUR':'SAPU y SAR';o.push(P_(`La categorización de los pacientes confirma el papel de la urgencia de atención primaria: en ${uA} el ${f1(ss.categ.aps[3]+ss.categ.aps[4])}% de las consultas son de baja complejidad (C4 y C5) y el ${f1(ss.categ.aps[2])}% son C3, mientras que en los hospitales el ${f1(ss.categ.hosp[0]+ss.categ.hosp[1]+ss.categ.hosp[2])}% corresponde a C1 a C3. Aumentar la resolutividad de la red primaria descongestiona las unidades de emergencia hospitalaria.`));
   o.push(T(['Categoría',uA+' (%)','Hospitales (%)'],['C1','C2','C3','C4','C5'].map((c,i)=>[c,f1(ss.categ.aps[i]),f1(ss.categ.hosp[i])]),[3238,2800,2800]));o.push(CAP('Categorización de las atenciones de urgencia',fu(ss,'categ')))}}
 else if(S.ssUrg&&S.ssUrg.length>u.length){const b=S.ssUrg.reduce((x,r)=>x+r[5],0);o.push(P_(`En las comunas del Servicio de Salud se registraron ${fmt(b)} atenciones de urgencia en 2025 (${F_URG}).`))}
 return o}

// Ficha del Servicio de Salud (subredes, red, indicadores sociales, financiamiento e inversiones).
function servicio(E,X3,com,o2){if(sinX(X3)||!X3.sal.ssi)return [];const ss=X3.sal.ssi,o=[],{P_,CAP,H2}=E,T=TT(E);const n=ss.n;const cn=c=>{const x=(X3.sal.ssIns||[]).find(r=>r[3]===c);return x?x[0]:c};
 if(H2)o.push(H2('Antecedentes del '+n));
 if(ss.nac)o.push(...BD().presenta(E,X3,com));else o.push(P_(`El ${n} (${ss.sigla}) abarca ${fmt(ss.km2)} km² y una población estimada de ${fmt(ss.hab)} habitantes en ${ss.anio}, de los cuales ${fmt(ss.insVal)} están validados por FONASA. El ${f1(ss.edad[3][1])}% de la población tiene 60 años y más y el ${f1(ss.edad[0][1])}% es menor de 18 años; el ${ss.sexo[1]}% son mujeres.`));
 if(ss.subredes){o.push(P_(`La red se organiza en ${ss.subredes.length} subredes territoriales: `+yl(ss.subredes.map(s=>`${s[0]} (${yl(s[1].map(cn))})`))+'.'));
  o.push(T(['Subred','Comunas','Población','%'],ss.subredes.map(s=>[s[0],yl(s[1].map(cn)),fmt(s[2]),f1(s[3])+'%']),[1900,4138,1600,1200]));o.push(CAP('Subredes del Servicio de Salud',ss.fuente))}
 if(ss.red){o.push(P_('La red asistencial del Servicio está compuesta por los siguientes dispositivos:'));o.push(T(['Dispositivo','N°'],ss.red.map(r=>[r[0],fmt(r[1])]),[6338,2500]));o.push(CAP('Composición de la red asistencial',fu(ss,'red')))}
 if(Array.isArray(ss.social))o.push(...BD().sociales(E,X3,com));else if(ss.social){const s=ss.social,ord=Object.keys(s.hac[1]);o.push(P_(`Los determinantes sociales de la población usuaria son desfavorables: el ${f1(s.rsh40[0])}% de los hogares del territorio está en el tramo de mayor vulnerabilidad del Registro Social de Hogares, el ${f1(s.hac[0])}% presenta hacinamiento, la escolaridad promedio es de ${fmt(s.esc)} años y el ${f1(s.indig)}% de la población declara pertenecer a un pueblo indígena.`));
  o.push(T(['Comuna','Hacinamiento (%)','Hogares en tramo 40% RSH (%)'],ord.map(c=>[cn(c),f1(s.hac[1][c]),f1(s.rsh40[1][c])]),[3638,2600,2600]));o.push(CAP('Indicadores sociales por comuna del Servicio',ss.fuente))}
 if(ss.camas)o.push(P_(`El Servicio dispone de ${fmt(ss.camas[0])} camas hospitalarias, ${f1(ss.camas[1])} por cada 1.000 habitantes, ${ss.camas[1]<ss.camas[2]-0.049?'por debajo del':ss.camas[1]>ss.camas[2]+0.049?'por sobre el':'igual al'} promedio nacional (${f1(ss.camas[2])})${ss.camas[3]?` y ${ss.camas[1]<ss.camas[2]===ss.camas[1]<ss.camas[3]?'del':'por debajo del'} promedio OCDE (${f1(ss.camas[3])})`:` (${fu(ss,'camas')})`}.`));
 if(ss.aps)o.push(P_(`En ${ss.anio} la atención primaria realizó ${fmt(ss.aps.atMed)} atenciones médicas (${fmt(ss.aps.tasa)} por cada 1.000 inscritos), con una tasa de derivación a especialidad de ${f1(ss.aps.deriv)}%. El nivel secundario efectuó ${fmt(ss.aps.esp)} consultas de especialidad y la red registró ${fmt(ss.aps.egresos)} egresos hospitalarios y ${fmt(ss.aps.cirugias)} cirugías.`));
 {const b=BD();if(b){if(!(o2&&o2.breve))o.push(...b.actividad(E,X3,com));o.push(...b.cartera(E,X3,com))}}
 if(ss.transf){const tt=ss.transf.reduce((a,r)=>a+r[4],0);o.push(P_(`El financiamiento de la atención primaria municipal proviene del per cápita (valor basal ${ss.anio}: $${fmt(ss.percap)} por inscrito al mes), de las leyes de beneficio al personal y de los programas de reforzamiento (PRAPS). En ${ss.anio} el Servicio transfirió M$ ${fmt(tt)} a las comunas de su red.`));
  o.push(T(['Comuna','Per cápita M$','Leyes M$','PRAPS M$','Total M$'],ss.transf.map(r=>[cn(r[0]),fmt(r[1]),fmt(r[2]),fmt(r[3]),fmt(r[4])]).concat([['Total',...[1,2,3,4].map(i=>fmt(ss.transf.reduce((a,r)=>a+r[i],0)))]]),[2238,1650,1650,1650,1650]));o.push(CAP('Transferencias para atención primaria municipal',ss.fuente))}
 if(ss.inv){o.push(P_(`La cartera de inversión sectorial del Servicio (Subtítulo 31) ejecutó M$ ${fmt(ss.invTot[1])} en ${ss.anio}, el ${pc(ss.invTot[1],ss.invTot[0])} de lo decretado. La iniciativa que se presenta se complementa con esa cartera y no duplica sus prestaciones:`));
  o.push(T(['Código BIP','Iniciativa','Comuna','Etapa'],ss.inv.map(r=>[r[0],r[1],cn(r[2]),r[3]]),[1400,4438,1500,1500],{num:false}));o.push(CAP('Cartera de inversiones del Servicio de Salud',ss.fuente));
  const mia=ss.inv.filter(r=>r[2]===X3.cut);if(mia.length)o.push(P_(`En la comuna de ${com} se desarrollan ${mia.length===1?'la iniciativa':'las iniciativas'} ${yl(mia.map(r=>r[1]+' ('+r[3].toLowerCase()+')'))}.`))}
 return o}

// Producción de la atención primaria por establecimiento de la comuna (informe de producción del Servicio, REM 2024-2025).
const PRODN={morb:'Consultas de morbilidad médica',ctrl:'Controles médicos',ic:'Interconsultas generadas',sapu:'Consultas médicas SAPU',enf:'Enfermera',mat:'Matrón/a',kin:'Kinesiólogo/a',nut:'Nutricionista',psi:'Consultas de psicólogo',smm:'Consultas médicas de salud mental'};
function prodCom(X3){const ss=X3&&X3.sal&&X3.sal.ssi;if(!ss||!ss.prod)return null;const I=ss.prod.i,cut=X3.cut,E={};
 for(const k in I){const d=I[k].d;for(const e in d.e){const r=d.e[e];if(r[0]!==cut)continue;(E[e]=E[e]||{})[k]=r.slice(1)}}
 const com={};for(const k in I){const v=I[k].d._com&&I[k].d._com[cut];if(v)com[k]=v}
 return Object.keys(E).length?{E,com,an:ss.prod.anios,fuente:ss.prod.fuente,I}:null}
function produccion(E0,X3,com){if(sinX(X3))return [];const D=prodCom(X3);if(!D)return [];const o=[],{P_,CAP}=E0,T=TT(E0);const [a0,a1]=D.an,deis=!!X3.sal.ssi.prod.deis,hayIC=Object.keys(D.E).some(e=>(D.E[e]||{}).ic);
 const v=(e,k,j)=>{const x=(D.E[e]||{})[k];return x?x[j]:null};const sum=(k,j)=>D.com[k]?D.com[k][j]:Object.keys(D.E).reduce((a,e)=>a+(v(e,k,j)||0),0);
 // En las fichas armadas con los REM, la urgencia ya está en la tabla por dispositivo del DEIS y no se repite aquí.
 let est=Object.keys(D.E).filter(e=>!/^(SAPU|SAR|SUR)\b/.test(e)&&v(e,'morb',1)),mas=0;const sap=deis?[]:Object.keys(D.E).filter(e=>/^SAPU/.test(e));
 if(deis){est.sort((a,b)=>v(b,'morb',1)-v(a,'morb',1));mas=Math.max(0,est.length-20);est=est.slice(0,20)}
 const var_=(a,b)=>a?((b-a)/a*100).toFixed(1).replace('.',',')+'%':'–';
 if(est.length){const m0=sum('morb',0),m1=sum('morb',1),c1=sum('ctrl',1),i1=sum('ic',1);
  o.push(P_(`${deis?'Según los registros estadísticos mensuales del Ministerio de Salud (REM)':'Según el informe de producción del Servicio de Salud'}, los establecimientos de atención primaria de ${com} realizaron ${fmt(m1)} consultas de morbilidad médica en ${a1}, frente a ${fmt(m0)} en ${a0} (${var_(m0,m1)}), además de ${fmt(c1)} controles médicos${hayIC?` y ${fmt(i1)} interconsultas a especialidad`:''}. ${est.length>3?`La producción se concentra en ${yl(est.slice().sort((a,b)=>v(b,'morb',1)-v(a,'morb',1)).slice(0,3))}.`:''}${mas?` La tabla muestra los 20 establecimientos de mayor producción; el total incluye a los otros ${mas}.`:''}`));
  o.push(T(['Establecimiento','Morbilidad '+a0,'Morbilidad '+a1,'Var. %','Controles médicos '+a1].concat(hayIC?['Interconsultas '+a1]:[]),est.map(e=>[e,fmt(v(e,'morb',0)),fmt(v(e,'morb',1)),var_(v(e,'morb',0),v(e,'morb',1)),fmt(v(e,'ctrl',1))].concat(hayIC?[fmt(v(e,'ic',1))]:[])).concat([['Total comuna',fmt(m0),fmt(m1),var_(m0,m1),fmt(c1)].concat(hayIC?[fmt(i1)]:[])]),hayIC?[2838,1200,1200,1000,1300,1300]:[3838,1300,1300,1000,1400]));o.push(CAP('Producción médica de la atención primaria por establecimiento',D.fuente));
  const pr=['enf','mat','nut','kin'].filter(k=>est.some(e=>v(e,k,1)!=null||v(e,k,3)!=null));
  if(pr.length){o.push(P_(`La atención de los profesionales no médicos completa la oferta del modelo de salud familiar. La tabla muestra consultas y controles de ${a1} por establecimiento:`));
   o.push(T(['Establecimiento'].concat(pr.map(k=>PRODN[k])),est.map(e=>[e].concat(pr.map(k=>{const x=(D.E[e]||{})[k];return x?fmt((x[1]||0)+(x[3]||0)):'–'}))).concat([['Total comuna'].concat(pr.map(k=>fmt(D.com[k]?(D.com[k][1]+D.com[k][3]):est.reduce((a,e)=>{const x=(D.E[e]||{})[k];return a+(x?(x[1]||0)+(x[3]||0):0)},0))))]),[2838].concat(pr.map(()=>Math.floor(6000/pr.length)))));o.push(CAP('Consultas y controles de profesionales por establecimiento ('+a1+')',D.fuente))}
  const sm=est.filter(e=>v(e,'psi',1)!=null||v(e,'smm',1)!=null);if(sm.length){const p1=sum('psi',1),s1=sum('smm',1);o.push(P_(`En salud mental, la comuna registró ${fmt(s1)} ${deis?'consultas y controles médicos':'consultas médicas'} y ${fmt(p1)} consultas de psicólogo en ${a1}, demanda que exige recintos con condiciones de privacidad en el programa arquitectónico.`))}}
 if(sap.length){const s0=sum('sapu',0),s1=sum('sapu',1);o.push(P_(`Los Servicios de Atención Primaria de Urgencia (SAPU) de la comuna otorgaron ${fmt(s1)} consultas médicas en ${a1} (${var_(s0,s1)} respecto de ${a0}).`));
  o.push(T(['SAPU','Consultas '+a0,'Consultas '+a1,'Var. %'],sap.map(e=>[e,fmt(v(e,'sapu',0)),fmt(v(e,'sapu',1)),var_(v(e,'sapu',0),v(e,'sapu',1))]).concat([['Total comuna',fmt(s0),fmt(s1),var_(s0,s1)]]),[4038,1600,1600,1600]));o.push(CAP('Consultas médicas en SAPU de la comuna',D.fuente))}
 return o}

// Red comunal de atención primaria (subredes, padrón por CESFAM, per cápita por programa, adolescentes) si el Servicio la informa.
function redComunal(E0,X3,com){if(sinX(X3))return [];const ss=X3.sal.ssi,R0=ss&&ss.com&&ss.com[X3.cut];if(!R0)return [];const o=[],{P_,CAP,H2}=E0,T=TT(E0);
 // Filas de centros proyectados (p. ej. "CESFAM Nocedal (Proyectado)") solo aparecen en el proyecto de ese centro.
 const nom=String(X3.pNom||'').toLowerCase(),propio=t=>{const m=String(t).replace(/^CESFAM\s+/i,'').replace(/\s*\(.*$/,'').trim().toLowerCase();return m&&nom.includes(m)};
 const lim=t=>String(t).replace(/\s*\(Base [^)]*\)/,'');const vale=r=>!/Proyectad/i.test(r[0]+' '+r[1])||propio(r[0])||propio(r[1]);
 const R=Object.assign({},R0);if(R0.subredes)R.subredes=Object.assign({},R0.subredes,{r:R0.subredes.r.map(r=>[r[0],/Proyectad/i.test(r[1])&&!propio(r[1])?r[1]:lim(r[1])].concat(r.slice(2)))});if(R0.coher)R.coher=Object.assign({},R0.coher,{r:R0.coher.r.filter(vale)});
 if(R.subredes){const S=R.subredes,t17=S.r.reduce((a,r)=>a+(r[3]||0),0),t24=S.r.reduce((a,r)=>a+(r[4]||0),0);if(H2)o.push(H2('Subredes de atención primaria de '+com));
  o.push(P_(`La red comunal de atención primaria de ${com} se organiza en subredes que agrupan a los CESFAM con los distritos censales que atienden. Según el Censo 2024, la comuna tiene ${fmt(S.tot2024||t24)} habitantes (${fmt(S.h2024)} hombres y ${fmt(S.m2024)} mujeres). La tabla muestra la población de cada territorio:`));
  o.push(T(['Subred','CESFAM','Distritos censales','Población 2017','Población 2024'],S.r.map(r=>[r[0],r[1],r[2],fmt(r[3]),fmt(r[4])]).concat([['Total comuna','','',fmt(t17),fmt(t24)]]),[2300,2000,1938,1300,1300]));o.push(CAP('Subredes de atención primaria y población por distrito censal',S.fuente))}
 if(R.coher){o.push(P_('La coherencia entre los distritos censales y la infraestructura de atención primaria permite justificar la localización de cada centro:'));
  o.push(T(['Establecimiento','Subred','Distritos','Coherencia','Justificación'],R.coher.r.map(r=>[r[0],r[1],r[2],r[3],r[4]]),[1800,1200,1600,1000,3238],{num:false}));o.push(CAP('Coherencia territorial de la red de CESFAM',R.coher.fuente))}
 if(R.padron){const Pd=R.padron,an=Pd.anios,tot=i=>Pd.r.reduce((a,r)=>a+(r[i]||0),0);if(H2)o.push(H2('Evolución de la población inscrita por CESFAM'));
  const t18=tot(2),t25=tot(5),t26=tot(6);const cre=Pd.r.map(r=>[r[0],(r[5]-r[2])/r[2]]).sort((a,b)=>b[1]-a[1]);
  o.push(P_(`El padrón validado de los CESFAM municipales de ${com} pasó de ${fmt(t18)} inscritos en ${an[0]} a ${fmt(t25)} en ${an[3]} (${((t25-t18)/t18*100).toFixed(1).replace('.',',')}%) y se proyecta en ${fmt(t26)} para ${an[4]}. El mayor crecimiento se observa en ${yl(cre.slice(0,2).map(x=>x[0]+' ('+(x[1]*100).toFixed(1).replace('.',',')+'%)'))}, y ${cre[cre.length-1][1]<0?`${cre[cre.length-1][0]} disminuye su padrón (${(cre[cre.length-1][1]*100).toFixed(1).replace('.',',')}%), lo que refleja saturación o traslado de usuarios`:'ningún centro reduce su padrón'}.`));
  o.push(T(['CESFAM'].concat(an.map((a,i)=>i===4?a+' (proy.)':String(a))).concat(['Part. % '+an[3]]),Pd.r.map(r=>[r[0]].concat(r.slice(2,7).map(fmt)).concat([(r[5]/t25*100).toFixed(1).replace('.',',')+'%'])).concat([['Total comuna'].concat([2,3,4,5,6].map(i=>fmt(tot(i)))).concat(['100,0%'])]),[2438,1100,1100,1100,1100,1100,1000]));o.push(CAP('Padrón validado FONASA por CESFAM',Pd.fuente));
  const sob=Pd.r.filter(r=>r[5]>30000);if(sob.length)o.push(P_(`Con el estándar de 30.000 inscritos por CESFAM de la Metodología APS 2025, ${sob.length===1?'el centro':'los centros'} ${yl(sob.map(r=>r[0]+' ('+fmt(r[5])+')'))} ${sob.length===1?'supera':'superan'} su capacidad de diseño, lo que sustenta la necesidad de nuevos establecimientos que redistribuyan la población inscrita.`))}
 if(R.percap){const pc=R.percap,ci=pc.cols.length;if(H2)o.push(H2('Población per cápita por programa y CESFAM'));
  o.push(P_(`La población per cápita ${pc.anio} de cada CESFAM, desagregada por programa de salud familiar y de salud mental, es la base de la demanda por programa de la Metodología APS 2025:`));
  o.push(T(['Programa'].concat(pc.cols.map(c=>c==='Total Comunal'?'Total':c)),pc.r.map(r=>[r[0].replace(', ambos sexos','')].concat(r.slice(1).map(fmt))),[2338].concat(pc.cols.map(()=>Math.floor(6500/ci)))));o.push(CAP('Población per cápita por programa y CESFAM ('+Object.entries(R.siglas||{}).map(([k,v])=>k+': '+v).join('; ')+')',pc.fuente))}
 if(R.adol){const A=R.adol.r,t=i=>A.reduce((a,r)=>a+(r[i]||0),0);o.push(P_(`La población adolescente de 10 a 19 años inscrita suma ${fmt(t(1))} personas, de las cuales ${fmt(t(2))} están bajo control (${pc(t(2),t(1))}). Se registran ${fmt(t(3))} adolescentes migrantes, ${fmt(t(4))} de pueblos originarios, ${fmt(t(5))} del programa MANERS y ${fmt(t(6))} con dependencia severa.`));
  o.push(T(['Centro de salud','Inscritos 10-19','Bajo control','Migrantes','Pueblos originarios','MANERS','Dependencia severa'],A.map(r=>[r[0]].concat(r.slice(1).map(fmt))).concat([['Total'].concat([1,2,3,4,5,6].map(i=>fmt(t(i))))]),[2638,1100,1100,1000,1100,1000,1100]));o.push(CAP('Población adolescente inscrita por centro de salud',R.adol.fuente))}
 return o}

// Pirámide de inscritos validados del Servicio para la comuna (tabla por tramos).
function pirInscritos(E0,X3,com){const ss=X3&&X3.sal&&X3.sal.ssi,pi=ss&&ss.pirIns&&ss.pirIns.c&&ss.pirIns.c[X3.cut];if(!pi)return [];const o=[],{P_,CAP}=E0,T=TT(E0),g=ss.pirIns.g;
 const tr=[['0 a 9 años',0,3],['10 a 19 años',3,5],['20 a 64 años',5,14],['65 años y más',14,18]];const s=(a,b,j)=>pi.slice(a,b).reduce((x,r)=>x+r[j],0);const H=s(0,18,0),M=s(0,18,1),Tt=H+M;
 o.push(P_(`El ${ss.n} informa ${fmt(Tt)} inscritos validados en ${com} en ${ss.pirIns.anio} (${fmt(H)} hombres y ${fmt(M)} mujeres). El ${pc(s(14,18,0)+s(14,18,1),Tt)} tiene 65 años y más y el ${pc(s(0,3,0)+s(0,3,1),Tt)} es menor de 10 años.`));
 o.push(T(['Grupo de edad','Hombres','Mujeres','Total','%'],tr.map(([n,a,b])=>[n,fmt(s(a,b,0)),fmt(s(a,b,1)),fmt(s(a,b,0)+s(a,b,1)),pc(s(a,b,0)+s(a,b,1),Tt)]).concat([['Total',fmt(H),fmt(M),fmt(Tt),'100,0%']]),[2838,1500,1500,1500,1500]));o.push(CAP('Población inscrita validada por sexo y grupo de edad',ss.pirIns.fuente));
 return o}

// Bloque completo para generadores genéricos (gen2/gen3) cuando el tema es salud.
function capitulo(E,X3,com,o2){if(sinX(X3))return [];const {H2}=E;const o=[];o2=o2||{};
 const p=previsional(E,X3,com);if(p.length){o.push(H2('Situación previsional y población inscrita'));o.push(...p)}
 const e=epidemiologia(E,X3,com);if(e.length){o.push(H2('Indicadores epidemiológicos'));o.push(...e)}
 if(o2.urg!==false){const r=redUrgencia(E,X3,com);if(r.length){o.push(H2('Demanda de urgencia de la red'));o.push(...r)}
  const m=morbilidad(E,X3,com);if(m.length){o.push(H2('Morbilidad en consultas de urgencia'));o.push(...m)}
  o.push(...equidad(E,X3,com))}
 const pa=produccion(E,X3,com);if(pa.length){o.push(H2('Producción de la atención primaria'));o.push(...pa)}
 o.push(...redComunal(E,X3,com));
 o.push(...servicio(E,X3,com,o2));return o}

// Fichas para la tabla de fuentes del preinversional.
function ficha(X3){if(sinX(X3))return [];const S=X3.sal,f=[];
 if(S.ins)f.push({dato:'Inscritos validados FONASA',valor:fmt(S.ins),fuente:'FONASA (BCN, Reportes comunales)',anio:'2025'});
 if(S.tas)f.push({dato:'Tasa de mortalidad infantil (‰ NV)',valor:f1(S.tas[4]),fuente:'MINSAL-DEIS',anio:String(S.tas[0])});
 if(S.urg&&S.urg.length)f.push({dato:'Atenciones de urgencia de la comuna',valor:fmt(S.urg.reduce((a,r)=>a+r[4],0)),fuente:'MINSAL-DEIS, Atenciones de Urgencia',anio:'2025'});
 if(S.ssi)f.push({dato:'Población validada del Servicio de Salud',valor:fmt(S.ssi.insVal),fuente:fu(S.ssi,'insVal'),anio:String(S.ssi.anio)});
 return f}

// ---------- Conectividad, focos de demanda, equidad y estacionalidad (solo salud) ----------
const F_EST='MINSAL-DEIS, Listado de establecimientos de salud',F_EDU='MINEDUC, Directorio oficial de establecimientos educacionales',F_DEF='MINSAL-DEIS, Defunciones 2024 y 2025 por comuna de residencia';
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const kms=(a,b)=>{const r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r,h=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*6371*Math.asin(Math.sqrt(h))};
const r1=x=>Math.round(x*10)/10;
/** Punto del proyecto: el marcado en el mapa; si no, el del establecimiento que se reemplaza o amplía. null si no se conoce. */
function punto(P,X3){const K=(P||{}).claves||{},u=K.ubic;if(Array.isArray(u)&&u.length>1&&isFinite(u[0])&&isFinite(u[1])&&u[0]!=null&&u[1]!=null)return [+u[0],+u[1]];
 const n=nz(K.establecimiento).replace(/^(sapu|sar|sur|cesfam|cecosf|centro de salud familiar) /,'');if(!n||!X3||!X3.c0)return null;
 const e=(X3.c0.est||[]).filter(x=>x[5]!=null&&nz(x[0]).includes(n));return e.length?[e[0][5],e[0][6]]:null}
/** Hospitales a los que deriva el dispositivo: los que nombra el proyecto o, si no nombra ninguno, el más cercano con urgencia del Servicio de Salud. */
function hospRef(P,X3){const red=(X3&&X3.redGeo)||[],H=red.filter(e=>e.u==='UEH'&&e.p),txt=nz(((P||{}).claves||{}).hospitales),pt=punto(P,X3);
 const nom=H.filter(e=>{const m=nz(e.n).replace(/^(hospital|complejo hospitalario|instituto) /,'').replace(/\b(dr|dra|doctor|doctora|de|del|la|el)\b/g,' ').replace(/\s+/g,' ').trim(),t=txt.replace(/\b(dr|dra|doctor|doctora|de|del|la|el)\b/g,' ').replace(/\s+/g,' ');return m&&t.includes(m.split(' ').slice(0,2).join(' '))});
 if(nom.length||!pt)return {L:nom,cerca:false};return {L:H.slice().sort((a,b)=>kms(pt,a.p)-kms(pt,b.p)).slice(0,1),cerca:true}}
const REL_H='Hospital de referencia (UEH)';
function baseTras(P,X3){const pt=punto(P,X3),d=p=>pt&&p?r1(kms(pt,p)):'',H=hospRef(P,X3),rows=H.L.map(e=>[e.n,H.cerca?'Hospital con urgencia más cercano de la red':REL_H,d(e.p)]);if(!rows.length)rows.push([String(((P||{}).claves||{}).hospitales||'').split(/[,;]| y /)[0].trim()||'Hospital de referencia',REL_H]);
 if(pt&&X3&&X3.redGeo){const est=nz(((P||{}).claves||{}).establecimiento);X3.redGeo.filter(e=>/^(SAPU|SAR|SUR)$/.test(e.u)&&e.p&&!(est&&nz(e.n).includes(est.replace(/^(sapu|sar|cesfam) /,'')))).map(e=>[e,kms(pt,e.p)]).filter(x=>x[1]>0.3).sort((a,b)=>a[1]-b[1]).slice(0,2).forEach(([e,k])=>rows.push([e.n,e.u+' más cercano, '+e.c,r1(k)]))}
 return rows}
function baseFoco(P,X3){const pt=punto(P,X3),cn=L=>[0.5,1,2].map(k=>String(L.filter(p=>kms(pt,p)<=k).length)),c0=(X3&&X3.c0)||{},rows=[];
 const edu=pt?(X3&&X3.edGeo||[]):[],sal=pt?((X3&&X3.redGeo)||[]).filter(e=>e.p&&!/UEH/.test(e.u)).map(e=>e.p):[];
 rows.push(['Establecimientos educacionales'].concat(edu.length?cn(edu):[]));rows.push(['Establecimientos de atención primaria y especialidad'].concat(sal.length?cn(sal):[]));
 ['Residencias y centros de personas mayores','Conjuntos de vivienda nuevos o en construcción','Zonas industriales, comerciales y de servicios'].forEach(t=>rows.push([t]));return rows}
// Recinto que atiende cada tramo y causa: une la epidemiología con el programa. Los nombres son los del programa de cada tipología.
const SERV={sar:{J:'Sala de observación, con oxígeno para cuadros respiratorios',I:'Sala de reanimación y box de atención',S:'Sala de procedimientos y radiología',P:'Box de atención y traslado al hospital',x:'Box de atención y sala de observación'},aps:{J:'Box de atención y sala de tratamiento respiratorio (IRA y ERA)',I:'Box de atención del programa cardiovascular',S:'Sala de procedimientos',P:'Box de atención del programa infantil',x:'Box de atención'}};
const TRA=['Menores de 5 años','5 a 14 años','15 a 64 años','65 años y más'];
function baseEpi(P,X3,k){const c=(X3&&X3.c0)||{},cap=(X3&&X3.dfnCap)||[],S=SERV[k||'sar'],sv=n=>/respiratorio/.test(n)?S.J:/circulatorio/.test(n)?S.I:/Traum|externas/.test(n)?S.S:/perinatal|congén/.test(n)?S.P:S.x;
 const M=TRA.map((t,i)=>{const d=(c.dfn||[])[i];if(!d)return ['Defunciones',t];const top=d[2][0]&&cap[d[2][0][0]];return ['Defunciones 2024 y 2025',t,String(d[0]),String(d[1])].concat(top?[top+' ('+fmt(d[2][0][1])+')',sv(top)]:['Sin defunciones registradas',S.x])});
 return M.concat([['Personas en control cardiovascular (PSCV)','15 a 64 años'],['Personas en control cardiovascular (PSCV)','65 años y más']].map((r,i)=>{const b=BD(),f=b&&b.pscvFilas(X3);return r.concat(f?[String(f[i][0]),String(f[i][1]),f[i][2],S.I]:['','','',S.I])}))}
const MES=['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'],DM=[31,28,31,30,31,30,31,31,30,31,30,31];
const sm=(a,i,j)=>a.slice(i,j).reduce((x,y)=>x+y,0);
/** Resumen de la estacionalidad de la comuna: promedio diario de mayo a agosto frente al resto del año, mes de mayor y menor demanda. */
function estacion(X3){const u=X3&&X3.c0&&X3.c0.uem;if(!u)return null;const [q,m,r]=u,T=sm(m,0,12),R=sm(r,0,12);if(!T)return null;const dI=sm(DM,4,8),inv=sm(m,4,8)/dI,res=(T-sm(m,4,8))/(365-dI),rI=sm(r,4,8)/dI,rR=(R-sm(r,4,8))/(365-dI),dia=m.map((x,i)=>x/DM[i]),pr=m.map((x,i)=>x?r[i]/x:0),mx=dia.indexOf(Math.max(...dia)),mn=dia.indexOf(Math.min(...dia)),px=pr.indexOf(Math.max(...pr));
 return {aps:q===1,T,R,inv,res,rI,rR,dia,pr,mx,mn,px,ca:u[3]}}
function estacional(E,X3,com){const s=estacion(X3);if(!s)return [];const {CAP}=E,T=TT(E),u=X3.c0.uem,o=[];
 o.push(T(['Mes (2025)','Atenciones','Promedio diario','Causas respiratorias','% respiratorias'],MES.map((n,i)=>[n,fmt(u[1][i]),f1(s.dia[i]),fmt(u[2][i]),pc(u[2][i],u[1][i])]).concat([['Total',fmt(s.T),f1(s.T/365),fmt(s.R),pc(s.R,s.T)]]),[2238,1650,1650,1650,1650]));
 o.push(CAP('Estacionalidad de las atenciones de urgencia de la comuna',F_URG.replace('2024 y 2025','2025')+(s.aps?', dispositivos de atención primaria':'')));
 o.push(T(['Causa (2025)','Menores de 5 años','5 a 14 años','15 a 64 años','65 años y más','Total'],CAUSAS.map(([n],i)=>{const a=u[3][i];return [n,fmt(a[0]+a[1]),fmt(a[2]),fmt(a[3]),fmt(a[4]),fmt(sm(a,0,5))]}),[2838,1200,1200,1200,1200,1200]));
 o.push(CAP('Causas de consulta de urgencia por tramo de edad',F_URG.replace('2024 y 2025','2025')+(s.aps?', dispositivos de atención primaria':'')));return o}
/** Cobertura de cada comuna del Servicio de Salud: habitantes por dispositivo y atenciones por dispositivo. */
function equidadDatos(X3){if(!X3||!X3.redGeo||!X3.ssTabla)return null;const S=X3.sal,urg=(S&&S.ssUrg)||[];
 const L=X3.ssTabla.map(([n,p])=>{const dv=X3.redGeo.filter(e=>e.c===n&&/^(SAPU|SAR|SUR)$/.test(e.u)).length,at=urg.filter(r=>r[0]===n&&/^(SAPU|SAR|SUR)$/.test(r[3])).reduce((a,r)=>a+(r[5]||0),0);return {n,p,dv,at}});
 const t=L.reduce((a,x)=>({p:a.p+x.p,dv:a.dv+x.dv,at:a.at+x.at}),{p:0,dv:0,at:0});return {L,t,yo:L.find(x=>x.n===X3.c0.n)}}
function equidad(E,X3,com){const d=equidadDatos(X3);if(!d||!d.t.dv||d.L.length<2)return [];const {CAP,H2,P_}=E,T=TT(E),f=x=>[x.n||'Total Servicio de Salud',fmt(x.p),fmt(x.dv),x.dv?fmt(x.p/x.dv):'Sin dispositivo',x.at?fmt(x.at):'–',x.at&&x.dv?fmt(x.at/x.dv):'–',x.at?(x.at/x.p).toFixed(2).replace('.',','):'–'];
 // En un Servicio con muchas comunas se muestran la del proyecto y las de mayor población.
 const L=d.L.length<=16?d.L:[d.yo].concat(d.L.filter(x=>x!==d.yo).sort((a,b)=>b.p-a.p).slice(0,14)).sort((a,b)=>a.n.localeCompare(b.n,'es'));
 return [H2('Equidad territorial de la red de urgencia'),P_(`La tabla compara la cobertura de urgencia de atención primaria de ${com} con la de ${L.length<d.L.length?'las comunas más pobladas de':'las demás comunas de'} su Servicio de Salud.`),
  T(['Comuna','Habitantes','Dispositivos','Habitantes por dispositivo','Atenciones 2025','Atenciones por dispositivo','Atenciones por habitante'],L.map(f).concat([f(d.t)]),[1488,1100,1300,1250,1250,1250,1200]),
  CAP('Cobertura de urgencia de atención primaria por comuna del Servicio de Salud','DEIS, establecimientos vigentes y atenciones de urgencia 2025; INE, Censo 2024')]}
/** Conectividad y focos de demanda. Las distancias en línea recta las calcula el código; la ruta y los minutos se miden en terreno. */
function conectividad(E,P,X3,com){const R=typeof PerfilaResp!=='undefined'?PerfilaResp:null,K=(P||{}).claves||{},{H2,P_}=E,o=[];if(!R)return o;
 const a=R.word(E,P,'tras',{h2:false}),b=R.word(E,P,'foco',{h2:false});if(!a.length&&!b.length)return o;o.push(H2('Conectividad, accesibilidad y focos de demanda'));
 const rur=X3&&X3.com&&X3.com.pob?X3.com.rur/X3.com.pob:null;
 o.push(P_(`${K.direccion?`El dispositivo se emplaza en ${K.direccion}. `:''}${rur==null?'':rur>0.3?`El ${pc(X3.com.rur,X3.com.pob)} de la población de ${com} es rural, de modo que el acceso depende de caminos de larga distancia, de la frecuencia del transporte y del traslado en ambulancia. `:rur>0.05?`${com} combina zonas urbanas con un ${pc(X3.com.rur,X3.com.pob)} de población rural, que llega al dispositivo por caminos intercomunales y con menor frecuencia de transporte público. `:`La población de ${com} es casi totalmente urbana (${pc(X3.com.pob-X3.com.rur,X3.com.pob)}), por lo que el acceso peatonal y en transporte público es tan relevante como el vehicular. `}La tabla siguiente registra la distancia y el tiempo de traslado hacia el hospital de referencia y los dispositivos más cercanos, en hora valle y en hora punta.`));
 return o.concat(a,b)}

const API={punto,hospRef,kms,baseTras,baseFoco,baseEpi,estacion,estacional,equidad,equidadDatos,conectividad,TRA,MES,ctx,redDeis,previsional,produccion,redComunal,pirInscritos,prodCom,epidemiologia,morbilidad,redUrgencia,servicio,capitulo,ficha};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else window.PerfilaSalud=API;
})();
