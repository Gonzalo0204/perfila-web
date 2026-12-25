// PerfilaAPS: demanda por programa, boxes, CEA y sustentabilidad financiera para CESFAM, CECOSF y postas (Metodología APS 2025).
// Se basa en el estudio preinversional del CESFAM Nocedal (Puente Alto, IDI 40017785) que Gonzalo dejó como referencia (17-dic).
(function(){
const fmt=n=>(n===null||n===undefined||isNaN(n))?'–':Math.round(n).toLocaleString('de-DE');
const f1=n=>(n===null||n===undefined||isNaN(n))?'–':(+n).toFixed(1).replace('.',',');
const f2=n=>(+n).toFixed(2).replace('.',',');
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;const s=String(v??'').trim().replace(/\./g,'').replace(',','.');const x=parseFloat(s);return isFinite(x)?x:0};
const TIPOS=['cesfam','cecosf','posta'];
const ESTD={cesfam:30000,cecosf:5000,posta:2000};
// Grupos de población (índices de la pirámide Censo: 0-17 hombres por quinquenio, 18-35 mujeres).
const GRUPOS=[['inf','0 a 9 años (ambos sexos)'],['ado','10 a 19 años (ambos sexos)'],['mado','Mujeres de 10 a 19 años'],['mat','Mujeres de 20 a 49 años'],['gin','Mujeres de 20 años y más'],['adu','20 a 64 años (ambos sexos)'],['am','65 años y más (ambos sexos)'],['tot','Total inscritos']];
const RANGO={inf:[[0,2],[18,20]],ado:[[2,4],[20,22]],mado:[[20,22]],mat:[[22,28]],gin:[[22,36]],adu:[[4,13],[22,31]],am:[[13,18],[31,36]],tot:[[0,36]]};
// Programas: clave, nombre, coeficiente técnico (atenciones por inscrito al año), rendimiento (atenciones por hora de box), grupo base, tipo de box.
const PROG=[['inf','Infantil 0-9 años',7.39,4.5,'inf','m'],['ado','Adolescente 10-19 años',1.88,4.5,'ado','m'],['mado','Materno adolescente 10-19 años',0.39,4,'mado','g'],['mat','Materno 20-49 años',2.21,4,'mat','g'],['gin','Ginecológico 20 y más años',0.36,4,'gin','g'],['adu','Adulto 20-64 años',4.65,5,'adu','m'],['am','Adulto mayor 65 y más años',12.78,4.5,'am','m'],['soc','Consulta asistente social',0.15,4,'tot','m'],
 ['smi','Salud mental infantil 0-9 años',0.10,2,'inf','m'],['sma','Salud mental adolescente 10-19 años',0.20,2,'ado','m'],['smd','Salud mental adulto 20-64 años',0.40,2,'adu','m'],['smm','Salud mental adulto mayor 65 y más',0.90,2,'am','m']];
const HBOX=1920; // 240 días x 8 horas (Metodología APS 2025)
const DENT=5000; // un box dental por cada 5.000 inscritos (PMA referencial CESFAM 30.000 inscritos: 6 box dentales)
const F_MET='MDSF, Metodología de formulación y evaluación de proyectos de Atención Primaria de Salud 2025';

const es=P=>!!(P&&P.g&&TIPOS.includes(P.g.tip));
// Tablas de respaldo propias de la atención primaria: se suman a las del SNI (gen2.js). El Decreto N° 58/2008 y la epidemiología son solo de salud.
// Anexos y responsables propios de la atención primaria (cierre.js). El Decreto N° 58/2008 y los REM son solo de salud.
function cierre(){const SAL='Departamento de Salud o Corporación Municipal';return {
 anexos:[['Terreno y antecedentes legales','Ficha de visita a terreno con fotografías, certificados de dominio vigente y de gravámenes, y Certificado de Informaciones Previas',['tras','foco','exist','sitio']],
  ['Equipos y equipamiento','Listado completo por recinto, con especificación técnica y cotizaciones o convenios marco',['eq']],
  ['Autorización Sanitaria','Matriz de verificación de las Normas Técnicas Básicas (Decreto N° 58/2008) y del manejo de residuos (Decreto N° 6/2009), con el plano que acredita cada exigencia',['norma','pma']],
  ['Memoria de cálculo','Planilla con la demanda por programa, los precios sociales, el flujo anual y los indicadores de la evaluación',[/^(Costos por alternativa|Indicadores|Flujo|Costo equivalente por atención)/]]],
 unidad:{exist:SAL+', con la Dirección de Obras Municipales',dot:SAL,mant:SAL,norma:'Unidad de Calidad del Servicio de Salud',epi:'Dirección del establecimiento (registros REM)',tras:SAL},
 impacto:{norma:'Acredita el cumplimiento normativo que exigen los RIS',epi:'Justifica los box y las horas por programa'}}}
function respaldo(P){const g=(typeof PerfilaG2!=='undefined'&&PerfilaG2.respaldo)?PerfilaG2.respaldo(P):{},de=(k,base)=>Object.assign({cap:7},g[k],{base}),D='Decreto N° 58/2008, MINSAL',ar=['Clínicos','Apoyo clínico','Administración','Servicios','Circulaciones y muros'];return {
 epi:{cap:6,base:(P,X)=>typeof PerfilaSalud!=='undefined'?PerfilaSalud.baseEpi(P,X,'aps'):[]},
 tras:{cap:6,base:(P,X)=>typeof PerfilaSalud!=='undefined'?PerfilaSalud.baseTras(P,X):[]},foco:{cap:6,base:(P,X)=>typeof PerfilaSalud!=='undefined'?PerfilaSalud.baseFoco(P,X):[]},
 pma:{cap:7,titulo:'Programa médico-arquitectónico recinto por recinto',areas:ar,base:[['Clínicos','Box de atención'],['Clínicos','Box dental'],['Clínicos','Box ginecológico'],['Clínicos','Sala de procedimientos'],['Apoyo clínico','Farmacia y bodegas'],['Administración','Admisión, espera y oficinas'],['Servicios','Servicios higiénicos, aseo y residuos'],['Circulaciones y muros','Circulaciones y muros']]},
 norma:{cap:7,titulo:'Verificación de las Normas Técnicas Básicas',base:[['Box de atención: superficie, lavamanos clínico, superficies lavables e iluminación',D],['Sala de procedimientos: lavamanos clínico, superficies lavables y energía de respaldo',D],['Espera y admisión: accesibilidad universal y servicios higiénicos para público',D],['Recintos de aseo, material sucio y limpio, y bodega de fármacos e insumos',D],['Sala de residuos de establecimientos de salud (REAS)','Decreto N° 6/2009, MINSAL'],['Accesibilidad universal del edificio','OGUC, artículos 2.2.8 y 4.1.7']]},
 exist:de('exist',[['Box de atención'],['Box dental'],['Box ginecológico'],['Salas de procedimientos y tratamiento'],['Farmacia y bodegas'],['Admisión, espera y oficinas'],['Servicios higiénicos, aseo y residuos'],['Circulaciones']]),
 eq:de('eq',[['Box de atención','','eq'],['Box dental','','eq'],['Sala de procedimientos','','eq'],['Farmacia','','eqm'],['Admisión, espera y oficinas','','eqm']]),
 dot:Object.assign({},g.dot,{base:['Médico','Enfermera o enfermero','Matrona o matrón','Odontólogo','Técnico en enfermería (TENS)','Administrativo','Auxiliar de servicio'].map(x=>[x])})}}
const vacio=()=>({pob:{},fac:{},ent:{},box:{},don:{},cap:{},cgu:{},estd:0,percap:0,praps:0,otros:0,aporte:0,cuDesc:''});
function get(P){const g=P.g;g.aps=Object.assign(vacio(),g.aps||{});['pob','fac','ent','box','don','cap','cgu'].forEach(k=>g.aps[k]=g.aps[k]||{});return g.aps}

// Reparto de los inscritos por grupo según la pirámide de la comuna (Censo 2024).
function reparto(pir,total){if(!pir||pir.length<36||!total)return null;const S=pir.reduce((a,b)=>a+b,0);if(!S)return null;const o={};
 for(const k in RANGO){const s=RANGO[k].reduce((a,[i,j])=>a+pir.slice(i,j).reduce((x,y)=>x+y,0),0);o[k]=Math.round(total*s/S)}o.tot=Math.round(total);return o}

// Pirámide de inscritos del Servicio de Salud (p. ej. SSMSO 2025) en el formato de 36 tramos del Censo.
function pirSS(X3){const ss=X3&&X3.sal&&X3.sal.ssi,pi=ss&&ss.pirIns&&ss.pirIns.c&&ss.pirIns.c[X3.cut];if(!pi||pi.length<18)return null;
 const sx=j=>[pi[0][j]+pi[1][j]].concat(pi.slice(2).map(r=>r[j]),[0]);return sx(0).concat(sx(1))}
// Red comunal de APS (per cápita por programa y CESFAM, padrón, subredes) cuando el Servicio la informa.
function redCom(X3){const ss=X3&&X3.sal&&X3.sal.ssi;return (ss&&ss.com&&ss.com[X3.cut])||null}
// Per cápita por grupo y CESFAM: {inf:{AR:..}, ..., tot:{AR:..}}
const PCK=['inf','ado','mado','mat','gin','adu','am','tot'];
function percap(X3){const R=redCom(X3);if(!R||!R.percap)return null;const pc=R.percap,o={};PCK.forEach((k,i)=>{const r=pc.r[i];if(!r)return;o[k]={};pc.cols.forEach((c,j)=>o[k][c]=r[j+1])});return {g:o,cols:pc.cols.filter(c=>!/^Total/.test(c)),siglas:R.siglas||{}}}
// Usuarios que se trasladan desde CESFAM existentes: los grupos se reparten según el per cápita de cada CESFAM de origen.
function donantes(A,X3){const pc=percap(X3);if(!pc)return null;const d=Object.entries(A.don||{}).map(([s,n])=>[s,num(n)]).filter(x=>x[1]>0&&pc.g.tot[x[0]]);if(!d.length)return null;
 const o={};PCK.forEach(k=>o[k]=Math.round(d.reduce((a,[s,n])=>a+n*(pc.g[k][s]||0)/pc.g.tot[s],0)));o.tot=d.reduce((a,x)=>a+x[1],0);
 // 0-9, 10-19, 20-64 y 65+ son una partición: el grupo adulto se obtiene por diferencia (algunas tablas per cápita traen un "adulto 20-64" incompleto que subestima la demanda del programa de mayor carga).
 const adu=o.tot-o.inf-o.ado-o.am;const fix=adu>0&&Math.abs(adu-o.adu)>o.tot*0.02;if(fix)o.adu=adu;return {G:o,d,pc,aduFix:fix}}

// Obra nueva: el establecimiento no existe, su oferta actual es cero (no se usan las atenciones de otro CESFAM como "entregadas").
const nuevo=P=>/^Construcci/i.test(String((P.g&&P.g.accion)||(P.meta&&P.meta.nombre)||''));
// Crecimiento anual de los inscritos validados FONASA de la comuna (padrón por CESFAM), solo años con dato observado.
function padron(X3){const R=redCom(X3),pd=R&&R.padron;if(!pd||!pd.anios||!pd.r)return null;const y=new Date().getFullYear();
 const ix=pd.anios.map((a,i)=>[a,i]).filter(([a])=>a<y);if(ix.length<2)return null;const [a0,i0]=ix[0],[a1,i1]=ix[ix.length-1];
 const s=i=>pd.r.reduce((t,r)=>t+(num(r[i+2])||0),0),t0=s(i0),t1=s(i1);if(!t0||!t1||a1<=a0)return null;
 return {a0,a1,t0,t1,cagr:Math.pow(t1/t0,1/(a1-a0))-1}}

// Centros que se crearon como Centros Generales Urbanos (consultorios) y no como CESFAM, por comuna (sigla del padrón).
const CGU_DEF={'13201':['AR','SG']};
function oferta(P,X3,estd){const A=get(P),S=X3&&X3.sal,R=redCom(X3),pd=R&&R.padron,y=new Date().getFullYear();let est=[],fuente='',anio='';
 if(pd&&pd.r&&pd.anios){const ix=pd.anios.map((a,i)=>[a,i]).filter(([a])=>a<y);const [a,i]=ix[ix.length-1]||[pd.anios[0],0];anio=a;
  est=pd.r.map(r=>({n:r[0],s:r[1],ins:num(r[i+2])}));fuente='FONASA, inscritos validados por establecimiento '+a}
 else if(X3&&X3.c0&&X3.c0.est){est=X3.c0.est.filter(e=>e[1]==='CESFAM'&&e[4]==='M').map(e=>({n:e[0],s:e[0],ins:0}));fuente='MINSAL-DEIS, establecimientos municipales vigentes'}
 if(!est.length&&!(S&&S.ins))return null;
 const cg=CGU_DEF[X3&&X3.cut]||[];est.forEach(e=>{e.cgu=A.cgu&&A.cgu[e.s]!=null?A.cgu[e.s]===true||A.cgu[e.s]==='si':cg.includes(e.s);e.cap=num(A.cap&&A.cap[e.s])||estd});
 const sumIns=est.reduce((t,e)=>t+e.ins,0);const ins=num(A.insCom)||sumIns||(S&&S.ins)||0;
 const of=est.reduce((t,e)=>t+e.cap,0),def=ins-of;
 return {ins,insFuente:num(A.insCom)?'dato del formulador':sumIns?fuente:'FONASA, dic. 2025, vía BCN',anio,estd,est,of,deficit:Math.max(0,def),defEst:Math.max(0,Math.ceil(def/estd-0.05)),nCgu:est.filter(e=>e.cgu).length}}

function calc(P,X3){if(!es(P))return null;const g=P.g,A=get(P);const pirS=pirSS(X3),pir=pirS||(X3&&X3.c0&&X3.c0.pir);
 const don=donantes(A,X3);const pob=num(g.pobObj)||(don?don.G.tot:0);
 const auto=(don&&don.G)||reparto(pir,pob)||{};const base=don?'don':(pirS?'ss':'censo');const G={};GRUPOS.forEach(([k])=>G[k]=num(A.pob[k])||auto[k]||0);if(!G.tot)G.tot=pob;
 const H=10,pd=padron(X3),cr=pd?pd.cagr:num(g.crec)/100,facDef=Math.pow(1+cr,H-1);const FAC={};GRUPOS.forEach(([k])=>FAC[k]=num(A.fac[k])||facDef);
 const nv=nuevo(P);const rows=PROG.map(([k,n,co,rend,gr,bt])=>{const p1=G[gr]||0,p10=p1*FAC[gr],n1=p1*co,n10=p10*co,ent=nv?0:num(A.ent[k]),req=n10/(HBOX*rend),boxAct=nv?0:num(A.box[k]);
  return {k,n,co,rend,gr,bt,p1,p10,n1,n10,ent,adic1:ent?n1-ent:null,req,boxReq:Math.ceil(req-0.05),boxAct}});
 const nae1=rows.reduce((a,r)=>a+r.n1,0),nae10=rows.reduce((a,r)=>a+r.n10,0),naeAvg=(nae1+nae10)/2,ent=rows.reduce((a,r)=>a+r.ent,0);
 const dental=Math.ceil((G.tot||0)/DENT-0.05),dentAct=nv?0:num(A.box.dental);
 const boxReq=Math.ceil(rows.reduce((a,r)=>a+r.req,0)-0.05)+dental,boxAct=rows.reduce((a,r)=>a+r.boxAct,0)+dentAct;
 const estd=num(A.estd)||ESTD[g.tip]||30000;
 // Balance comunal: demanda = inscritos validados FONASA; oferta = capacidad de los centros existentes (≈30.000 cada uno); déficit = demanda − oferta.
 const red=g.tip==='cesfam'?oferta(P,X3,estd):null;
 return {G,FAC,facDef,cr,pd,nuevo:nuevo(P),rows,nae1,nae10,naeAvg,ent,dental,dentAct,boxReq,boxAct,estd,red,A,auto,base,don}}

// CEA: CAE social / atenciones anuales promedio, con y sin costo usuario.
function cea(P,C,X3){const D=calc(P,X3);if(!D||!C||!C.alts)return null;const g=P.g;
 return g.alts.map((a,i)=>{const R=C.alts[i];if(!R||!R.invM)return null;const cu=num(a.cu);const fr=R.vac&&R.cae?R.cae/R.vac:0;
  // el costo usuario es anual y constante: su CAE es el mismo valor anual
  const caeSin=R.cae-cu,caeCon=R.cae;return {nombre:a.nombre||('Alternativa '+(i+1)),caeCon,caeSin,cu,ceaCon:D.naeAvg?caeCon/D.naeAvg:0,ceaSin:D.naeAvg?caeSin/D.naeAvg:0}})}

// Sustentabilidad financiera de la operación: ingresos per cápita, PRAPS, otros y aporte municipal frente al gasto anual.
function sust(P,C,X3){const D=calc(P,X3);if(!D)return null;const A=D.A,g=P.g;const R=C&&C.alts&&C.alts[C.best];const an=g.alts[C.best]||{};
 const ss=X3&&X3.sal&&X3.sal.ssi;const pcS=ss&&(ss.percap||(ss.basal&&ss.basal.v))||0,pc=num(A.percap)||pcS;const ins=D.G.tot||num(g.pobObj);
 const ing={percap:pc*12*ins,praps:num(A.praps),otros:num(A.otros),aporte:num(A.aporte)};const ingT=ing.percap+ing.praps+ing.otros+ing.aporte;
 const gas={pers:num(an.pers),bys:num(an.bys),mant:num(an.mant)};const gasT=gas.pers+gas.bys+gas.mant;
 return {pc,ins,ing,ingT,gas,gasT,bal:ingT-gasT,pcFuente:num(A.percap)?'dato del formulador':(ss&&pcS?(ss.percap?ss.fuente:ss.basal.fuente):'')}}


// Revisión de coherencia (errores típicos de preinversionales APS, p. ej. el del CESFAM Nocedal): va al auditor y a la hoja de revisión.
function revisar(P,C,X3){if(!es(P))return [];const D=calc(P,X3);if(!D)return [];const g=P.g,A=D.A,o=[];const add=(id,t,ok,det,nivel)=>o.push({id:'aps-'+id,t,ok,det:det||'',nivel:nivel||'aviso'});const y=new Date().getFullYear();
 const pob=num(g.pobObj);
 if(D.don){const tot=D.don.G.tot;add('don','Los usuarios trasladados suman la población objetivo',!pob||Math.abs(tot-pob)<=Math.max(50,pob*0.01),`Trasladados ${fmt(tot)} y población objetivo ${fmt(pob)}: usa una sola cifra en todo el documento.`,'error');
  const exc=D.don.d.filter(([s_,n])=>n>D.don.pc.g.tot[s_]);add('donmax','Ningún CESFAM de origen traslada más inscritos de los que tiene',!exc.length,exc.map(([s_,n])=>`${D.don.pc.siglas[s_]||s_}: ${fmt(n)} de ${fmt(D.don.pc.g.tot[s_])}`).join('; '),'error')}
 add('estd','La población objetivo calza con el estándar del establecimiento',!pob||pob<=D.estd*1.1,`${fmt(pob)} inscritos para un ${g.tip.toUpperCase()} de ${fmt(D.estd)}: sobre el estándar hay que dimensionar otro tipo o dividir la población.`);
 const smOk=D.rows.filter(r=>/^sm/.test(r.k)).every(r=>r.n1<=r.p1);add('sm','La demanda de salud mental usa coeficientes, no la población completa del grupo',smOk,'Las atenciones de salud mental por grupo no pueden superar a la población del grupo.','error');
 if(D.nuevo)add('ent','Obra nueva: sin atenciones entregadas ni boxes actuales de otro establecimiento',!Object.values(A.ent).some(v=>num(v))&&!Object.values(A.box).some(v=>num(v)),'Las atenciones y boxes de los CESFAM de origen no son la oferta del nuevo centro; se ignoran en el cálculo.');
 if(num(g.base)&&num(g.base)<y-1)add('anio','El año base del horizonte es actual',false,`Año base ${num(g.base)}: el año 1 debe ser el primer año de operación (${y+2} o después), no el de un estudio anterior.`,'error');
 const pc=num(A.percap),ss=X3&&X3.sal&&X3.sal.ssi,pcS=ss&&(num(ss.percap)||(ss.basal&&ss.basal.v))||0;if(pc&&pcS&&pc<pcS*0.7)add('percap','El per cápita usado está vigente',false,`$${fmt(pc)} mensuales es menos del 70% del basal de ${ss.percap?ss.anio:ss.basal.txt} ($${fmt(pcS)}): parece de un año anterior.`,'error');
 const al=(g.alts||[]).filter(a=>num(a.obra));
 if(al.length>1){const t=al.map(a=>num(a.ter));if(t.some(v=>v>0)&&t.some(v=>!v))add('ter','Todos los terrenos se valoran a su costo de oportunidad',false,'Una alternativa incluye terreno y otra no. Un terreno municipal también tiene valor social: usa su valor comercial (tasación) en todas las alternativas, no el precio histórico de compra ni cero.','error');
  else if(t.every(v=>v>0)&&Math.max(...t)/Math.min(...t)>6)add('ter2','Los terrenos se valoran con el mismo criterio',false,`Los valores de terreno van de $${fmt(Math.min(...t))} a $${fmt(Math.max(...t))}. Revisa que ambos sean valor comercial actual (no uno histórico y otro de mercado).`);
  const cu=al.map(a=>num(a.cu));if(cu.some(v=>v>0)&&cu.some(v=>!v))add('cu','El costo usuario está en todas las alternativas',false,'Si una alternativa tiene costo usuario, todas deben tenerlo para que el CEA sea comparable.','error')}
 al.forEach((a,i)=>{const m=num(a.mant),b=num(a.obra)+num(a.eq)+num(a.eqm);if(m&&b){const r=m/b;if(r<0.005||r>0.06)add('mant'+i,`Mantención de la alternativa ${i+1} coherente con la inversión`,false,`Mantención anual $${fmt(m)} = ${f1(r*100)}% de obras y equipos. Lo usual es 1% a 3% (equipos ~5%); revisa y explica el porcentaje usado.`)}});
 return o}

const TT=E=>(h,r,w,o)=>E.T(h,r.map(x=>/^Total/.test(x[0])&&E.bold?E.bold(x):x),w,o);
function tituloG(k){return (GRUPOS.find(x=>x[0]===k)||[])[1]||k}

// Word: demanda por programa, boxes y déficit de establecimientos (va en "Oferta, demanda y déficit").
function word(E,P,X3,com){const D=calc(P,X3);if(!D)return [];const {P_,CAP,H2}=E,T=TT(E),o=[],g=P.g;
 o.push(H2('Población inscrita por programa'));
 o.push(P_(`De acuerdo con la Metodología APS 2025, la demanda de un establecimiento de atención primaria se calcula sobre la población inscrita validada por FONASA, desagregada en los grupos que atienden los programas del Modelo de Atención Integral de Salud Familiar y Comunitaria. La población objetivo del proyecto (${fmt(D.G.tot)} inscritos) se distribuye por grupo ${Object.keys(D.A.pob).some(k=>num(D.A.pob[k]))?'según los datos de inscripción entregados por la entidad administradora':D.base==='don'?`según la composición por programa del per cápita ${D.don.pc&&X3.sal.ssi.com[X3.cut].percap.anio} de los CESFAM desde los que se trasladan los usuarios (${D.don.d.map(([s,n])=>fmt(n)+' de '+(D.don.pc.siglas[s]||s)).join(', ').replace(/, ([^,]*)$/,' y $1')})`:D.base==='ss'?`según la estructura por edad y sexo de la población inscrita validada de ${com} que informa el ${X3.sal.ssi.n} (${X3.sal.ssi.pirIns.anio})`:`según la estructura por edad y sexo de ${com} en el Censo 2024`}. Para el año 10 se aplica un factor de crecimiento por grupo${Object.keys(D.A.fac).some(k=>num(D.A.fac[k]))?' estimado por la entidad administradora':D.pd?` de ${f2(D.facDef)} en nueve años, que corresponde al crecimiento anual de ${f1(D.cr*100)}% de los inscritos validados FONASA de ${com} entre ${D.pd.a0} (${fmt(D.pd.t0)}) y ${D.pd.a1} (${fmt(D.pd.t1)})`:` de ${f2(D.facDef)} en nueve años, igual al crecimiento anual de la población${PerfilaCrec.esCensal(P,num(g.crec))?' de la región entre los censos 2017 y 2024':' que usa el estudio'}`}.${D.nuevo?' Como se trata de un establecimiento nuevo, su oferta actual es cero y toda la demanda calculada corresponde a atenciones que hoy se entregan con sobrecarga en los centros de origen o que no se entregan.':''}`));
 o.push(T(['Grupo de población','Inscritos año 1','Factor de crecimiento','Inscritos año 10'],GRUPOS.map(([k,n])=>[n,fmt(D.G[k]),f2(D.FAC[k]),fmt(D.G[k]*D.FAC[k])]),[4038,1600,1600,1600]));o.push(CAP('Población inscrita por grupo de programa',D.base==='don'?X3.sal.ssi.com[X3.cut].percap.fuente+'; elaboración propia':D.base==='ss'?X3.sal.ssi.pirIns.fuente+'; elaboración propia':'FONASA, per cápita; INE, Censo 2024; elaboración propia'));
 if(D.base==='don'){const pc=D.don.pc;o.push(T(['CESFAM de origen','Usuarios que se trasladan','Per cápita 2025 del CESFAM','%'],D.don.d.map(([s,n])=>[pc.siglas[s]||s,fmt(n),fmt(pc.g.tot[s]),(n/pc.g.tot[s]*100).toFixed(1).replace('.',',')+'%']).concat([['Total',fmt(D.don.G.tot),'','']]),[3638,1700,1800,1700]));o.push(CAP('Redistribución de inscritos desde CESFAM existentes',X3.sal.ssi.com[X3.cut].percap.fuente));if(D.don.aduFix)o.push(P_(`El grupo de 20 a 64 años se obtiene como el total de inscritos menos los grupos de 0 a 9, 10 a 19 y 65 años y más, para que los cuatro grupos sumen el total trasladado.`))}
 o.push(H2('Demanda de atenciones por programa'));
 o.push(P_(`La demanda se obtiene multiplicando la población de cada grupo por el coeficiente técnico del programa (atenciones por inscrito al año) de la Metodología APS 2025. Las consultas de urgencia y la extensión horaria no forman parte de este cálculo. El establecimiento debe resolver ${fmt(D.nae1)} atenciones el primer año y ${fmt(D.nae10)} el año 10; los programas de mayor carga son ${(()=>{const t=D.rows.slice().sort((a,b)=>b.n10-a.n10).slice(0,2);return t.map(r=>r.n.toLowerCase()+' ('+fmt(r.n10)+')').join(' y ')})()}, y el adulto mayor concentra el ${f1(D.rows[6].n10/D.nae10*100)}% de la demanda con solo el ${f1(D.G.am/D.G.tot*100)}% de los inscritos.`));
 const hayEnt=D.ent>0;
 o.push(T(['Programa','Coef. técnico','Atenciones año 1','Atenciones año 10'].concat(hayEnt?['Entregadas (diagnóstico)','Adicionales año 1']:[]),D.rows.map(r=>[r.n,f2(r.co),fmt(r.n1),fmt(r.n10)].concat(hayEnt?[fmt(r.ent),r.adic1==null?'–':fmt(r.adic1)]:[])).concat([['Total','',fmt(D.nae1),fmt(D.nae10)].concat(hayEnt?[fmt(D.ent),fmt(D.nae1-D.ent)]:[])]),hayEnt?[2838,1000,1250,1250,1250,1250]:[4038,1400,1700,1700]));
 o.push(CAP('Demanda de atenciones por programa',F_MET));
 if(hayEnt)o.push(P_(`Frente a las ${fmt(D.ent)} atenciones entregadas en el año de diagnóstico, la demanda normativa del primer año supera la producción actual en ${fmt(D.nae1-D.ent)} atenciones, brecha que la infraestructura existente no puede absorber.`));
 o.push(H2('Requerimiento de recintos de atención (boxes)'));
 o.push(P_(`Los boxes necesarios se calculan con la demanda del año 10, ${fmt(HBOX)} horas de uso anual por box (240 días de 8 horas) y el rendimiento de atenciones por hora de cada programa. Los boxes dentales se dimensionan a razón de uno por cada ${fmt(DENT)} inscritos, como en el programa médico arquitectónico referencial del MINSAL para 30.000 inscritos. Los boxes de los programas se suman antes de redondear, porque el box multipropósito se comparte entre programas. El proyecto requiere ${fmt(D.boxReq)} boxes${D.boxAct?`, frente a ${fmt(D.boxAct)} disponibles hoy (brecha de ${fmt(D.boxReq-D.boxAct)})`:''}.`));
 o.push(T(['Programa','Atenciones año 10','Rendimiento (at./hora)','Boxes requeridos'].concat(D.boxAct?['Boxes actuales','Brecha']:[]),D.rows.map(r=>[r.n,fmt(r.n10),f1(r.rend),f1(r.req)].concat(D.boxAct?[fmt(r.boxAct),f1(r.req-r.boxAct)]:[])).concat([['Salud bucal (box dental)','','',fmt(D.dental)].concat(D.boxAct?[fmt(D.dentAct),fmt(D.dental-D.dentAct)]:[]),['Total boxes','','',fmt(D.boxReq)].concat(D.boxAct?[fmt(D.boxAct),fmt(D.boxReq-D.boxAct)]:[])]),D.boxAct?[2838,1300,1200,1200,1100,1200]:[4038,1600,1600,1600]));
 o.push(CAP('Requerimiento de boxes por programa',F_MET));
 if(D.red){const r=D.red;o.push(H2('Balance comunal de inscritos y capacidad de la red de atención primaria'));
  o.push(P_(`La demanda de atención primaria de ${com} es su población inscrita validada por FONASA: ${fmt(r.ins)} personas (${r.insFuente}). La oferta es la capacidad de los ${r.est.length} centros de salud de la red comunal, de alrededor de ${fmt(r.estd)} inscritos cada uno, lo que suma ${fmt(r.of)} inscritos.${r.nCgu?` ${r.est.filter(e=>e.cgu).map(e=>e.n).join(' y ').replace(/^(.*), /,'$1 y ')} ${r.nCgu>1?'fueron creados':'fue creado'} como ${r.nCgu>1?'centros generales urbanos':'centro general urbano'} y no como ${r.nCgu>1?'centros':'centro'} de salud familiar, por lo que su infraestructura no responde al estándar del modelo de salud familiar; se ${r.nCgu>1?'consideran':'considera'} con la capacidad indicada en la tabla.`:''} La diferencia entre la población inscrita y la capacidad instalada es de ${fmt(r.deficit)} inscritos, lo que equivale a ${fmt(r.defEst)} establecimiento${r.defEst===1?'':'s'} de ${fmt(r.estd)} inscritos.`));
  o.push(T(['Establecimiento','Tipo de origen'].concat(r.est.some(e=>e.ins)?['Inscritos '+r.anio]:[]).concat(['Capacidad (inscritos)']),r.est.map(e=>[e.n,e.cgu?'Centro general urbano':'CESFAM'].concat(r.est.some(x=>x.ins)?[fmt(e.ins)]:[]).concat([fmt(e.cap)])).concat([['Total','',].concat(r.est.some(x=>x.ins)?[fmt(r.est.reduce((t,e)=>t+e.ins,0))]:[]).concat([fmt(r.of)])]),r.est.some(e=>e.ins)?[3638,1900,1650,1650]:[4638,2100,2100]));o.push(CAP('Capacidad de la red comunal de atención primaria',r.insFuente+'; elaboración propia'));
  o.push(T(['Indicador','Valor'],[['Inscritos validados FONASA (demanda)',fmt(r.ins)],['Capacidad de los centros existentes (oferta)',fmt(r.of)],['Déficit de inscritos',fmt(r.deficit)],['Estándar de inscritos por CESFAM',fmt(r.estd)],['Déficit de establecimientos',fmt(r.defEst)]],[6338,2500]));o.push(CAP('Déficit de atención primaria en la comuna','elaboración propia'))}
 return o}

// Word: CEA por atención, con y sin costo usuario (va después de los indicadores).
function wordCEA(E,P,C,X3){const R=cea(P,C,X3);if(!R||!R.some(Boolean))return [];const {P_,CAP,H2}=E,T=TT(E),o=[],D=calc(P,X3);const rs=R.filter(Boolean);
 o.push(H2('Costo equivalente por atención (CEA)'));
 o.push(P_(`El indicador de la Metodología APS 2025 es el costo equivalente por atención: el costo anual equivalente social de cada alternativa dividido por las atenciones anuales promedio del horizonte (${fmt(D.naeAvg)}). Se presenta con y sin el costo de los usuarios (traslado, tiempo de viaje y tiempo de espera), que la metodología incluye cuando las alternativas cambian el lugar donde se atiende la población.`));
 o.push(T(['Alternativa','CAE con costo usuario $','CAE sin costo usuario $','CEA con costo usuario $','CEA sin costo usuario $'],rs.map(r=>[r.nombre,fmt(r.caeCon),fmt(r.caeSin),fmt(r.ceaCon),fmt(r.ceaSin)]),[2838,1500,1500,1500,1500]));o.push(CAP('Costo equivalente por atención de cada alternativa',F_MET+'; tasa social de descuento 5,5%'));
 const b=rs.slice().sort((a,c)=>a.ceaCon-c.ceaCon)[0];if(rs.length>1)o.push(P_(`La alternativa de menor costo por atención es ${b.nombre}, con $${fmt(b.ceaCon)} por atención incluyendo el costo de los usuarios.`));
 const cu=rs.filter(r=>r.cu);if(cu.length&&P.g.aps&&P.g.aps.cuDesc)o.push(P_(P.g.aps.cuDesc));
 return o}

// Word: sustentabilidad financiera de la operación.
function wordSust(E,P,C,X3){const S=sust(P,C,X3);if(!S||(!S.ingT&&!S.gasT))return [];const {P_,CAP,H2}=E,T=TT(E),o=[];
 o.push(H2('Sustentabilidad financiera de la operación'));
 o.push(P_(`El financiamiento de la operación de un establecimiento de atención primaria municipal proviene principalmente del aporte per cápita que transfiere el Ministerio de Salud por cada inscrito validado, complementado con los programas de reforzamiento (PRAPS), otros programas y el aporte municipal. Con ${fmt(S.ins)} inscritos${S.pc?` y un per cápita de $${fmt(S.pc)} mensuales${S.pcFuente?' ('+S.pcFuente+')':''}`:''}, los ingresos anuales estimados alcanzan $${fmt(S.ingT)}, frente a un gasto anual de operación y mantención de $${fmt(S.gasT)}.`));
 o.push(T(['Concepto','Monto anual $'],[['Ingreso per cápita',fmt(S.ing.percap)],['Programas de reforzamiento (PRAPS)',fmt(S.ing.praps)],['Otros programas',fmt(S.ing.otros)],['Aporte municipal',fmt(S.ing.aporte)],['Total ingresos',fmt(S.ingT)],['Gasto en personal',fmt(S.gas.pers)],['Bienes y servicios de consumo',fmt(S.gas.bys)],['Mantención',fmt(S.gas.mant)],['Total gastos',fmt(S.gasT)],['Balance anual',fmt(S.bal)]],[6338,2500]));o.push(CAP('Balance de ingresos y gastos de operación','elaboración propia con datos de la entidad administradora'));
 o.push(P_(S.bal>=0?'Los ingresos cubren el gasto de operación y mantención, por lo que la operación es sustentable sin aportes adicionales.':`El balance presenta un déficit anual de $${fmt(-S.bal)}, que debe cubrir la entidad administradora con su aporte municipal. El compromiso consta en la carta de financiamiento de la operación y mantención que exige la RIS de Atención Primaria.`));
 return o}

// Condiciones de admisibilidad de atención primaria (Metodología APS 2025 y RIS Atención Primaria 2026). admis.js arma la pregunta del paso 1.
function admis(P){if(!es(P))return [];const x=(k,t,m,h)=>({k:'aps_'+k,t,h,n:'error',m});return [
 x('fonasa','La población objetivo no es la inscrita validada por FONASA','La población objetivo debe ser la población per cápita (inscrita) validada por FONASA (Metodología APS 2025). Cámbiala en el paso de población.','Por ejemplo, si se usó la población del Censo'),
 x('urgencia','La demanda incluye atención de urgencia o extensión horaria','La atención de urgencia y la extensión horaria no entran en la demanda del establecimiento (RIS Atención Primaria 2026). Descuéntalas.'),
 x('etapas','Se postulan juntos el diseño y la ejecución','El diseño y la ejecución se postulan por separado (RIS Atención Primaria 2026).')]}
const API={admis,respaldo,cierre,TIPOS,ESTD,GRUPOS,PROG,HBOX,es,get,revisar,oferta,padron,nuevo,reparto,pirSS,redCom,percap,donantes,calc,cea,sust,word,wordCEA,wordSust,num};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else window.PerfilaAPS=API;
})();
