/* Avra · formulación genérica para cualquier tipología SNI (todas menos el SAR, que tiene generador propio).
   Usa el catálogo catalogo_sni.json (RIS 2026 y metodologías sectoriales) y la Metodología General 2025.
   Funciona en el navegador (window.PerfilaG2) y en Node (module.exports). */
(function(root){
let CAT=null;
const setCat=c=>{CAT=c};
const tipo=id=>CAT&&CAT.tipologias&&CAT.tipologias[id]||null;
const esGen=P=>!!(P&&P.tipologia&&P.tipologia!=='sar'&&P.g);
const TSD=0.055;
// ---------- Precios sociales: estructura de la planilla de conversión del MDSF (PCPS) ----------
// Cada partida se lleva a valor sin IVA, se separa en materiales y mano de obra, los materiales en nacionales e importados
// y los nacionales en transables y no transables. Transables e importados se corrigen por el factor de tipo de cambio sobre (1 + arancel);
// la mano de obra se separa en no calificada, semicalificada y calificada (índice de categoría) y se multiplica por sus factores.
const PCPS={anio:2026,iva:0.19,ftc:1,arancel:0.0071,mo:{nc:0.91,sc:0.95,c:0.97},
 cat:{2:[25,25,50],11:[30,50,20],13:[20,30,50],15:[10,10,80]},
 est:{obra:{nom:'Obras civiles',mat:0.65,nac:0.60,tr:0.70,cat:2},eqm:{nom:'Equipamiento',mat:0.85,nac:0.80,tr:0.90,cat:15},eq:{nom:'Equipos',mat:0.90,nac:0.05,tr:0.95,cat:15}}};
function pcpsDet(k,monto){const E=PCPS.est[k];monto=monto||1;const sin=monto/(1+PCPS.iva),cr=PCPS.ftc/(1+PCPS.arancel);
 if(!E)return {k,sin,soc:sin,f:sin/monto,filas:[]};
 const mat=sin*E.mat,mo=sin-mat,nac=mat*E.nac,imp=mat-nac,tr=nac*E.tr,nt=nac-tr,[pnc,psc,pc]=PCPS.cat[E.cat];
 const filas=[['Materiales nacionales transables',tr,cr],['Materiales nacionales no transables',nt,1],['Materiales importados',imp,cr],
  ['Mano de obra no calificada',mo*pnc/100,PCPS.mo.nc],['Mano de obra semicalificada',mo*psc/100,PCPS.mo.sc],['Mano de obra calificada',mo*pc/100,PCPS.mo.c]].filter(r=>r[1]>0);
 const soc=filas.reduce((a,r)=>a+r[1]*r[2],0);return {k,nom:E.nom,sin,soc,f:soc/monto,filas,E}}
const FSOC={obra:pcpsDet('obra').f,eqm:pcpsDet('eqm').f,eq:pcpsDet('eq').f,otros:1/1.19};
const VIDA={obra:30,eqm:15,eq:10};
const ETAPAS=[['perfil','Perfil'],['prefactibilidad','Prefactibilidad / factibilidad'],['diseno','Diseño'],['ejecucion','Ejecución']];
const etapaNom=e=>(ETAPAS.find(x=>x[0]===e)||[e,e])[1];
const num=v=>{const x=typeof v==='string'?parseFloat(v.replace(/\./g,'').replace(',','.')):v;return isFinite(x)?x:0};
const LIMP=()=>(typeof PerfilaLimpio!=='undefined'?PerfilaLimpio:(typeof globalThis!=='undefined'&&globalThis.PerfilaLimpio)||null);
// Una línea que es nota editorial o del auditor ("Se depuran del árbol…") nunca llega a listas, árboles ni al Word.
const lines=t=>String(t||'').split(/\n+/).map(s=>s.trim()).filter(Boolean).filter(s=>!(LIMP()&&LIMP().esMeta(s)));
const fmt=n=>(n===null||n===undefined||isNaN(n))?'–':Math.round(n).toLocaleString('de-DE');
const fmt1=n=>(Math.round(n*10)/10).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1});
const fmt2=n=>String(Math.round(n*100)/100).replace('.',',');
const pct=(n,d=1)=>(n*100).toFixed(d).replace('.',',')+'%';
const frc=(r,n)=>r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);
// Valor residual MDSF: CAE del activo en su vida útil, actualizado por los años de vida que quedan al final del horizonte.
const vrAnios=(vu,H)=>vu>H?vu-H:(H%vu===0?0:vu-H%vu);
const vrMDSF=(v,vu,H,r)=>{const n=vrAnios(vu,H);if(!n||!v)return 0;const c=v*frc(r,vu);return c*(1-Math.pow(1+r,-n))/r};
const low=s=>String(s||'').replace(/^.(?![A-ZÁÉÍÓÚÑ])/,c=>c.toLowerCase());

function altVacia(n){return {nombre:n,desc:'',obra:0,eqm:0,eq:0,otros:0,ter:0,pers:0,bys:0,mant:0,ben:0}}
function nuevoG(tid){const T=tipo(tid)||{};return {tip:tid,etapa:(T.etapas&&T.etapas.includes('ejecucion'))?'ejecucion':(T.etapas&&T.etapas[0])||'ejecucion',
 enfoque:T.enfoque==='CB'?'CB':'CE',lugar:'',pobRef:0,pobObj:0,base:new Date().getFullYear(),crec:0.6,coef:T.coef||1,ofertaActual:0,ofertaDesc:'',demandaDesc:'',
 situacionBase:'',terreno:'',alts:[altVacia('Alternativa 1'),altVacia('Alternativa 2')],ris:{},finOp:'',gestion:'',invEstimada:0,opEstimada:0,problemas:['deficit','deterioro'],generado:false}}

// Oferta efectiva según el catastro (oferta.js). null si el módulo no está cargado: rige el total escrito en g.ofertaActual.
function ofertaCat(P){return typeof PerfilaOferta!=='undefined'?PerfilaOferta.calc(P):null}
// Demanda deportiva con respaldo (demdep.js). null si el módulo no está cargado.
const DEP=()=>typeof PerfilaDep!=='undefined'?PerfilaDep:null;
// Demanda con fuente en las demás tipologías (demfte.js) y justificación por calidad (calidad.js).
const FTE=()=>typeof PerfilaFte!=='undefined'?PerfilaFte:null;
const CAL=()=>typeof PerfilaCal!=='undefined'?PerfilaCal:null;
const sinDemanda=P=>!!(FTE()&&FTE().falta(P));
// Coeficiente vigente: 0 mientras falta el dato de demanda (no se reemplaza por 1).
const coefDe=P=>sinDemanda(P)?0:num(P.g.coef)||1;
// Oración que explica de dónde sale la demanda: '' si rige un coeficiente escrito a mano.
const fraseDem=P=>(DEP()&&DEP().frase(P))||(FTE()&&FTE().frase(P))||'';
// Vida útil de las obras de una alternativa: 30 años salvo que el usuario indique otra (p. ej. carpeta asfáltica).
const vidaObra=a=>num(a&&a.vida)||VIDA.obra;
const vidaDe=(k,a)=>k==='obra'?vidaObra(a):VIDA[k];
// ---------- cálculo ----------
// ---------- Tablas de respaldo del SNI (respaldo.js las arma y las suma) ----------
const RSP=()=>(typeof PerfilaResp!=='undefined'?PerfilaResp:(typeof require!=='undefined'?require('./respaldo.js'):null));
// Tipologías que son un edificio: llevan programa de recintos, dotación por turno y normas del terreno. El resto es obra lineal o espacio público.
const EDIF=/^(cosam|hospital|edu-|cultura$|patrimonio$|adulto-mayor|sede-social|complejo-fronterizo|casetas|matadero|bomberos|carabineros|pdi|justicia|poder-judicial|penitenciario|edif-publica|mercado|cesfam|cecosf|posta)/;
const esEdif=P=>EDIF.test((P.g||{}).tip||'')||((P.g||{}).tip==='deporte'&&/gimnasio|polideportivo|piscina|recinto cerrado|camarin|estadio/i.test([(P.meta||{}).nombre].concat(((P.g||{}).alts||[]).slice(0,1).map(a=>a&&a.nombre+' '+a.desc)).join(' ')));
const partSum=(P,k)=>((P.g||{}).partidas||[]).filter(r=>!k||r[1]===k).reduce((a,r)=>a+num(r[2]),0);
// Monto que Avra repartió con porcentajes a partir de un costo total: es referencial hasta que se cambie.
function reparto(P,k,base,f){const g=P.g||{},a=(g.alts||[])[0]||{};return !!g.costosRef&&num(g[base])>0&&!partSum(P)&&num(a[k])===Math.round(num(g[base])*f)}
const refAlt=(P,k)=>({obra:()=>reparto(P,k,'invEstimada',.8),eqm:()=>reparto(P,k,'invEstimada',.08),eq:()=>reparto(P,k,'invEstimada',.07),otros:()=>reparto(P,k,'invEstimada',.05),pers:()=>reparto(P,k,'opEstimada',.7),bys:()=>reparto(P,k,'opEstimada',.2),mant:()=>reparto(P,k,'opEstimada',.1)})[k]();
// Anexos del SNI para el cierre del Word (cierre.js): los de salud los declara aps.js y los del menor a 5.000 UTM, s31.js.
function cierre(P){const ed=esEdif(P);return {anexos:[['Terreno y antecedentes legales',ed?'Ficha de visita a terreno con fotografías, certificados de dominio vigente y de gravámenes, y Certificado de Informaciones Previas':'Ficha de visita a terreno con fotografías y mediciones, y certificado de dominio o de bien nacional de uso público',['exist','sitio']],
  ['Presupuesto, equipos y cotizaciones','Presupuesto por partida, listado completo de equipos y equipamiento, y cotizaciones de respaldo',['eq','obra','cons',/^Presupuesto (de inversión|detallado)/]],
  ...(ed?[['Cumplimiento normativo','Matriz de verificación de las exigencias del sector, con el plano o el documento que acredita cada una',['norma','pma']]]:[['Diseño y especificaciones técnicas','Planos y especificaciones técnicas, con el cumplimiento de la normativa aplicable',[/^Marco normativo/]]]),
  ['Memoria de cálculo','Planilla con la demanda, los precios sociales, el flujo anual y los indicadores de la evaluación',[/^(Costos por alternativa|Costos de las alternativas|Indicadores|Flujo)/]]]}}
function respaldo(P){const g=P.g||{},ed=esEdif(P),a0=()=>(g.alts||[])[0]||{},con=partSum(P)>0,edu=/^edu-/.test(g.tip||''),T=tipo(g.tip)||{},nueva=/^construcci/i.test(String(g.accion||(P.meta||{}).nombre||''));
 const pon=(k,v)=>{const a=(g.alts||[])[0];if(a&&num(a[k])!==Math.round(v))a[k]=Math.round(v)};
 const c={
  // Con un edificio se describe la red actual; en obra lineal, el tramo que se interviene. En obra nueva lineal no hay nada que describir.
  ...(ed||!nueva?{exist:ed?{cap:6,base:(((P.ev||{}).cat||[]).filter(r=>r&&r[0]).slice(0,6).map(r=>[String(r[0])])).concat(((P.ev||{}).cat||[]).some(r=>r&&r[0])?[]:['Recintos principales','Recintos de apoyo','Recintos administrativos','Recintos de servicio','Circulaciones'].map(x=>[x]))}
   :{cap:6,lineal:true,titulo:'Situación actual por tramo o elemento',col:'Tramo o elemento',base:['Superficie o tramo que se interviene','Elementos y equipamiento existentes','Iluminación','Drenaje y evacuación de aguas','Accesibilidad'].map(x=>[x]),fuente:'levantamiento en terreno'}}:{}),
  ...(ed?{pma:{cap:7,areas:['Recintos principales','Apoyo','Administración','Servicios','Circulaciones y muros'],base:['Recintos principales','Apoyo','Administración','Servicios','Circulaciones y muros'].map(x=>[x])},
   sitio:{cap:7,base:['Uso de suelo','Coeficiente de constructibilidad','Coeficiente de ocupación de suelo','Altura máxima','Rasantes y distanciamientos','Antejardín','Estacionamientos'].map(x=>[x])},
   norma:{cap:7,base:[['Accesibilidad universal: ruta accesible, servicios higiénicos y estacionamiento para personas con discapacidad','OGUC, artículos 2.2.8 y 4.1.7'],['Seguridad contra incendio: resistencia al fuego y vías de evacuación','OGUC, Título 4, capítulos 2 y 3']].concat(/^(hospital|cosam)/.test(g.tip||'')?[['Normas Técnicas Básicas de los establecimientos asistenciales','Decreto N° 58/2008, MINSAL']]:edu?[['Planta física: superficies de salas, patios y servicios higiénicos según capacidad','Decreto N° 548/1988, MINEDUC']]:[])}}:{}),
  eq:{cap:7,titulo:ed?'':'Equipos y equipamiento',total:()=>num(a0().eq)+num(a0().eqm),ref:()=>refAlt(P,'eq')||refAlt(P,'eqm'),manda:con?null:(P,T)=>{if(T.eqm.completo)pon('eqm',T.eqm.total);if(T.eq.completo||T.veh.completo)pon('eq',T.eq.total+T.veh.total)},base:(ed?['Recintos principales','Recintos de apoyo','Administración']:['Obra completa']).map((x,i)=>[x,'',i?'eqm':'eq'])},
  // El presupuesto por partida se sube o se escribe en su propia tabla (g.partidas): esta solo aparece mientras no exista.
  ...(con?{}:{obra:{cap:7,total:()=>num(a0().obra),ref:()=>refAlt(P,'obra'),manda:(P,T)=>pon('obra',T.obra.total),base:['Obras preliminares','Obra gruesa','Terminaciones','Instalaciones','Obras exteriores','Gastos generales y utilidades'].map(x=>[x])},
   cons:{cap:7,titulo:'Consultorías, gastos administrativos y otros',total:()=>num(a0().otros),ref:()=>refAlt(P,'otros'),manda:(P,T)=>pon('otros',T.cons.total),base:(g.etapa==='diseno'?['Arquitectura','Cálculo estructural','Especialidades de instalaciones']:[]).concat(['Inspección técnica de obras (ITO)','Gastos administrativos']).map(x=>[x])}}),
  ...(ed||num(a0().pers)?{dot:{cap:10,total:()=>num(a0().pers),ref:()=>refAlt(P,'pers'),manda:(P,T)=>pon('pers',T.dot.total),base:(ed?['Dirección o administración','Personal profesional','Personal técnico','Auxiliares de servicio']:['Personal de operación']).map(x=>[x])}}:{}),
  mant:{cap:10,total:()=>num(a0().mant),ref:()=>refAlt(P,'mant'),manda:(P,T)=>pon('mant',T.mant.total),base:['Inspección y aseo','Reparaciones menores','Reposición de elementos','Mantención de equipos'].map(x=>[x])}};
 return c}
function calc(P){
 if(RSP())RSP().aplica(P);
 if(DEP())DEP().sync(P);if(FTE())FTE().sync(P); // g.coef es un resultado cuando la demanda se calcula
 const g=P.g,T=tipo(g.tip)||{},S31=(typeof PerfilaS31!=='undefined'?PerfilaS31:null),H=(S31&&S31.es(P)&&num(S31.reglas(P).horizonte))||num(T.horizonte)||20,r=TSD,cb=g.enfoque==='CB';
 const pob=num(g.pobObj),cr=num(g.crec)/100,coef=coefDe(P),b0=num(g.base)||2026,cd=FTE()?FTE().crec(P)/100:cr;
 const proy=[];for(let t=0;t<=H;t++){const p=pob*Math.pow(1+cr,t);proy.push([b0+t,p,cd===cr?p*coef:pob*coef*Math.pow(1+cd,t)])}
 const dem1=proy[1]?proy[1][2]:0;let demAvg=proy.slice(1).reduce((a,x)=>a+x[2],0)/H||0;
 // El indicador por beneficiario usa la demanda promedio que se muestra en la tabla y en las planillas (entera desde 10 unidades).
 if(demAvg>=10)demAvg=Math.round(demAvg);
 const OF=ofertaCat(P),of=OF&&OF.aplica?OF.v:num(g.ofertaActual),def1=dem1-of;
 const alts=g.alts.map(a=>{
  const inv={obra:num(a.obra),eqm:num(a.eqm),eq:num(a.eq),otros:num(a.otros),ter:num(a.ter)};
  const invM=inv.obra+inv.eqm+inv.eq+inv.otros+inv.ter;
  const invS=inv.obra*FSOC.obra+inv.eqm*FSOC.eqm+inv.eq*FSOC.eq+inv.otros*FSOC.otros+inv.ter;
  const coS=num(a.pers)*0.97+num(a.bys)/1.19+num(a.mant)/1.19+num(a.cu);   // cu: costo usuario anual (Metodología APS 2025, Apéndice 3), ya a precios sociales   // PCPS 2026: MO calificada ×0,97; bienes y servicios sin IVA
  const coM=num(a.pers)+num(a.bys)+num(a.mant);
  // reinversiones y valor residual (método MDSF: valor presente de las anualidades que restan de la vida útil)
  const reinv=Array(H+1).fill(0);let vr=inv.ter;
  [['obra',inv.obra*FSOC.obra],['eqm',inv.eqm*FSOC.eqm],['eq',inv.eq*FSOC.eq]].forEach(([k,v])=>{const vu=vidaDe(k,a);if(!v)return;for(let t=vu;t<H;t+=vu)reinv[t]+=v;vr+=vrMDSF(v,vu,H,r)});
  const flujo=[];let vac=invS,van=-invS;
  for(let t=1;t<=H;t++){const ben=cb?num(a.ben)*(dem1?proy[t][2]/dem1:1):0;const c=coS+reinv[t];const vrT=t===H?vr:0;const d=Math.pow(1+r,t);
   vac+=(c-vrT)/d;van+=(ben-c+vrT)/d;flujo.push([proy[t][0],ben,c,vrT,ben-c+vrT,1/d])}
  const cae=vac*frc(r,H),ind=demAvg?cae/demAvg:null;
  // sensibilidad: mi multiplica inversión (y reinversiones/valor residual), mc costos de operación, md demanda y beneficios
  const ev=(mi,mc,md)=>{let vc=invS*mi,vn=-invS*mi;for(let t=1;t<=H;t++){const ben=cb?num(a.ben)*md*(dem1?proy[t][2]/dem1:1):0;const c=coS*mc+reinv[t]*mi;const vrT=t===H?vr*mi:0;const d=Math.pow(1+r,t);vc+=(c-vrT)/d;vn+=(ben-c+vrT)/d}
   const ce=vc*frc(r,H);return {vac:vc,cae:ce,ind:demAvg?ce/(demAvg*md):null,van:vn}};
  let tir=null;if(cb&&van>-invS){const f=x=>{let s=-invS;for(let t=1;t<=H;t++){const fl=flujo[t-1];s+=fl[4]/Math.pow(1+x,t)}return s};let lo=-0.9,hi=1.5;if(f(lo)*f(hi)<0){for(let k=0;k<80;k++){const m=(lo+hi)/2;if(f(lo)*f(m)<=0)hi=m;else lo=m}tir=(lo+hi)/2}}
  return {inv,invM,invS,coS,coM,vac,cae,ind,van,tir,flujo,vr,reinv,ev}});
 const ok=alts.map((a,i)=>a.invM>0?i:-1).filter(i=>i>=0);
 let best=ok.length?ok[0]:0;ok.forEach(i=>{if(cb?alts[i].van>alts[best].van:demAvg?alts[i].ind<alts[best].ind:alts[i].cae<alts[best].cae)best=i});
 return {sinDem:sinDemanda(P),crecDem:cd*100,T,H,r,cb,proy,dem1,demAvg,of,oferta:OF,def1,alts,best,frc:frc(r,H)};
}

// Nombre del indicador de costo-eficiencia: "CAE por usuario-hora" en vez de repetir "Costo Anual Equivalente (CAE)".
function indicadorNom(T){T=T||{};const uSing=String(T.unidad||'usuario').replace(/ anuales?$/,'').replace(/s\b/g,'');return !T.indicador||/^\s*costo anual equivalente\s*\(cae\)\s*$/i.test(T.indicador)?'CAE por '+uSing:T.indicador}
// El texto ya explica el método si trae sus mismos porcentajes, años y número de personas: no se repite el párrafo.
function yaExplica(t,fr){const s=String(t||'');if(!s.trim())return false;if(s.includes(fr))return true;const N=[...new Set(fr.match(/\d[\d.,]*\d%?|\d+%?/g)||[])];return N.length>=4&&N.every(n=>s.includes(n))}
// Cifras de demanda cerradas (las mismas de las tablas) para el redactor y la revisión: el texto no recalcula.
function cifrasDemanda(P,C){C=C||calc(P);const g=P.g||{},pr=C.proy||[];if(!pr.length||!num(g.pobObj)||C.sinDem)return null;const R0=Math.round,b=pr[0],a1=pr[1]||b,f=pr[pr.length-1];
 return {unidad:(C.T&&C.T.unidad)||'',poblacion_objetivo_base:num(g.pobObj),coeficiente_demanda:Math.round(coefDe(P)*1e4)/1e4,metodo:fraseDem(P),oferta_actual:R0(C.of),
  demanda_anio_base:R0(b[2]),deficit_anio_base:R0(b[2]-C.of),anio_base:b[0],demanda_anio_1:R0(a1[2]),deficit_anio_1:R0(a1[2]-C.of),anio_1:a1[0],
  demanda_ultimo_anio:R0(f[2]),deficit_ultimo_anio:R0(f[2]-C.of),anio_final:f[0],demanda_promedio:R0(C.demAvg||0),
  proyeccion:pr.map(r=>[r[0],R0(r[2]),R0(r[2]-C.of)]),
  validas:pr.flatMap(r=>[R0(r[2]),R0(r[2]-C.of)]).concat([R0(C.demAvg||0),R0(C.of)],C.oferta?C.oferta.filas.filter(f=>f.v).map(f=>R0(f.v)):[]),
  oferta:C.oferta&&C.oferta.aplica?PerfilaOferta.info(C.oferta):null}}
// Recintos del catastro (oferta del mismo servicio) marcados por el usuario.
function recintosCat(P){const TX=typeof window!=='undefined'&&window.PerfilaTxt,TR=typeof PerfilaTerr!=='undefined'?PerfilaTerr:null,PF=typeof PerfilaProf!=='undefined'?PerfilaProf:null,cat=(P.ev||{}).cat||[];let rows;
 if(TR&&TR.catOficial){let tema='';try{const Tp=tipo((P.g||{}).tip)||{};tema=PF?PF.temaDe(P.g.tip,Tp.nombre,Tp.sector):''}catch(e){}const c=TR.catOficial(cat,tema);rows=(c.todos||c)}else rows=cat.filter(r=>r&&String(r[0]||'').trim());
 return rows.filter(r=>String(r[0]||r[1]||'').trim()).map(r=>({nombre:TX&&TX.nombreRecinto?TX.nombreRecinto(r[0]||r[1]):String(r[0]||r[1]).trim(),tipo:r[1]||'',estado:r[2]||'',distancia_m:num(r[3])||null,uv:(String(r[4]||'').match(/\bUV\s+([\w-]+)/i)||[])[1]||''}))}
// Capacidad recinto por recinto (solo los que se suman) y los supuestos de las estimaciones.
function tablaOferta(E,O,u){if(!O||!O.aplica||O.modo==='man'||!O.v)return [];const {P_,T:TB,CAP}=E,OF=PerfilaOferta,f=OF.fmt,L=O.filas.filter(x=>x.suma&&x.v>0),est=L.filter(x=>x.org==='est'),auto=est.filter(x=>!x.m&&x.p),out=[];
 out.push(TB(['Recinto','Tipo','Estado','Capacidad ('+u+')','Condición'],L.map(x=>[x.nombre,x.tipo,x.estado||'Por verificar',f(x.v),x.org==='ver'?'Verificada en terreno':x.m?'Informada, sin ficha':'Estimada']).concat([['Total','','',f(O.v),'']]),[2838,1700,1300,1600,1400],{izq:[1,2,4]}));out.push(CAP('Oferta efectiva por recinto',est.length?'elaboración propia; las capacidades estimadas son referenciales':'fichas de terreno y elaboración propia'));
 if(auto.length)out.push(P_(`La capacidad estimada resulta de ${O.est==='hab'?'dividir la superficie de cada área verde por el estándar de 10 m² por habitante del Consejo Nacional de Desarrollo Urbano, que indica la RIS de Espacios Públicos 2026':O.est==='m2'?'la superficie referencial de cada tipo de recinto':'multiplicar los usuarios simultáneos, las horas efectivas de uso al día y los días de uso al año de cada tipo de recinto'}, ajustada por su estado de conservación: 100% si es bueno, 60% si es regular, 25% si es malo y 0% si es muy malo. ${auto.some(x=>!x.estado)?'A los recintos cuyo estado aún no se verifica se les aplica 60%. ':''}Son supuestos del formulador, que se reemplazan por la medición en terreno.`));
 return out}
// ---------- observaciones ----------
// Avisos en palabras simples: qué pasa, qué no está malo y qué hacer.
function avisoSinBrecha(P,C){const D=DEP(),dep=D&&D.es(P),u=(C.T&&C.T.unidad)||'unidades',est=C.oferta&&C.oferta.estimada;
 return `Con los datos de hoy, lo que ya existe en el sector alcanza para toda la demanda: se necesitan ${fmt(C.dem1)} ${u} y hay ${fmt(C.of)}. No es un error del formulario, pero así el proyecto no se justifica por falta de capacidad. `+
  (dep?'Primero anota los clubes, escuelas y talleres que usan o piden cancha. ':'Primero revisa la demanda con datos del sector. ')+
  `Después corrige en el catastro los recintos cerrados, en mal estado o que no son de uso público${est?', porque su capacidad está calculada y no medida':''}. Si aun así alcanza y lo que existe está en mal estado o no cumple la norma, elige "Lo que existe está malo o no cumple" en la pregunta "¿Qué problema resuelve el proyecto?": se justifica por calidad y no por cantidad.`}
function avisoCifra(l,e,CF){return `${l} usa una cifra antigua: ${e.map(x=>fmt(x.valor)).join(' y ')} ${CF.unidad||''}. La demanda vigente es ${fmt(CF.demanda_anio_base)} (año ${CF.anio_base}). Aprieta el botón y Avra corrige el texto.`}
// Puntos de intervención (puntos.js): null con un solo punto, para que el estudio salga igual que siempre.
const PTM=P=>typeof PerfilaPuntos!=='undefined'&&PerfilaPuntos.multi(P)?PerfilaPuntos:null;
function observaciones(P,C){
 const g=P.g,M=P.meta,O=[],add=(cap,nivel,t,decide)=>O.push(decide?{cap,nivel,t,decide:1}:{cap,nivel,t}); // decide: dato que define la justificación o la evaluación; mientras falte, el estudio no está listo para postular
 if(!M.nombre)add(0,'error','Falta el nombre de la iniciativa.');
 if(!M.comuna)add(0,'error','Falta la comuna.');
 if(!M.institucion)add(0,'error','Falta la institución que postula.');
 {const cf=num(g.coef),T0=tipo(g.tip)||{},ref=num(T0.coef)||1;if(!(FTE()&&FTE().activa(P))&&!['cesfam','cecosf','posta'].includes(g.tip)&&(cf<=0||cf>Math.max(20,ref*10)))add(7,'error',`El coeficiente de demanda (${cf}) está fuera de rango: es ${T0.unidad||'unidades'} por habitante al año (sugerido ${String(ref).replace('.',',')}). Una cifra como ${cf} corresponde a otro dato (población o capacidad).`);
  const E0=pobUV(P),pz=num(g.pobObj);if(E0.edad&&E0.n&&pz>E0.n*1.3){add(5,'aviso',`Este tipo de proyecto atiende a ${E0.edad}, pero la población objetivo es ${fmt(pz)} personas, que incluye otras edades. En las unidades vecinales marcadas viven ${fmt(E0.n)} ${E0.edad} (Censo 2024). El botón cambia solo esa cifra; la demanda no se toca.`,1);Object.assign(O[O.length-1],{fix:'edad',n:E0.n})}
  const pr=num(g.pobRef),po=num(g.pobObj);if(pr&&po>pr*1.05)add(6,'error','La población objetivo supera a la población de referencia.')}
 if(!M.idi)add(0,'aviso','La iniciativa aún no tiene código IDI (BIP).');
 else if(typeof PerfilaCoh!=='undefined'&&!PerfilaCoh.bip(M.idi))add(0,'aviso',`El código BIP "${M.idi}" no es un código real, así que no se imprime en el Word. Déjalo vacío o escribe el que entrega el Banco Integrado de Proyectos.`);
 if(PTM(P))PTM(P).faltan(P).forEach(x=>add(0,'aviso',x.t));
 if(!String(P.textos.politica||'').trim())add(1,'aviso','Falta la política sectorial.');
 if(!String(P.objetivos.general||'').trim())add(2,'error','Falta el objetivo general.');
 if(!String(P.problema.central||'').trim())add(4,'error','Falta el problema central.');
 if(lines(P.problema.causas).length<2)add(4,'aviso','El árbol de problemas debería tener al menos dos causas.');
 if(!num(g.pobObj))add(5,'error','Falta la población objetivo.');
 {const a=PerfilaCrec.aviso(P,g.crec);if(a&&num(g.pobObj))add(5,'aviso',a)}
 if(!num(g.ofertaActual)&&!C.of&&!String(g.ofertaDesc||'').trim())add(6,'aviso','Describe la oferta actual (aunque sea cero) para justificar el déficit.');
 const QC=CAL();if(C.dem1&&C.def1<=0&&!(QC&&QC.activa(P)))add(6,'aviso',avisoSinBrecha(P,C),1);
 if(QC)QC.avisos(P,['cesfam','cecosf','posta'].includes(g.tip)?undefined:C.of).forEach(x=>{add(6,x.nivel,x.t,x.decide);if(x.fix)Object.assign(O[O.length-1],{fix:x.fix,asp:x.asp})});
 {const D=DEP(),FT=FTE();
  if(D&&D.es(P)&&!D.activa(P))add(6,'aviso','La cantidad de deporte por habitante no tiene una fuente oficial. Elige cómo calcularla: con los clubes y talleres del sector, o con datos nacionales.',1);
  else if(D&&D.activa(P)&&D.coef(P)==null)add(6,'aviso','La cantidad de deporte por habitante todavía no se puede calcular: anota al menos un club, escuela o taller con sus personas, veces por semana y horas, o elige "Con datos nacionales".',1);
  else if(FT)FT.avisos(P).forEach(x=>add(6,x.nivel,x.t,!FT.activa(P)))}
 if(C.oferta&&C.oferta.aplica&&C.oferta.estimada)add(6,'aviso',PerfilaOferta.avisoEst(C.oferta));
 g.alts.forEach((a,i)=>{if(!C.alts[i].invM)add(7,'error',`Falta la inversión de ${a.nombre||'la alternativa '+(i+1)}.`);if(!C.alts[i].coM)add(7,'aviso',`Faltan los costos de operación y mantención de ${a.nombre||'la alternativa '+(i+1)}.`);if(C.cb&&!num(a.ben))add(7,'error',`Faltan los beneficios anuales de ${a.nombre||'la alternativa '+(i+1)} (enfoque costo-beneficio).`)});
 if(g.alts.length<2)add(7,'aviso',QC&&QC.solo(P)?'Hay una sola alternativa de solución. En un proyecto que solo mejora la calidad se acepta si explicas por qué no hay otra y el analista lo aprueba.':'La metodología exige comparar al menos dos alternativas de solución.');
 // Cifras que puso Avra a partir de la inversión estimada y que nadie ha cambiado.
 if(g.costosRef&&num(g.invEstimada)){const I=num(g.invEstimada),es=(a,f)=>a&&num(a.obra)===Math.round(I*f),a0=es(g.alts[0],.8),a1=es(g.alts[1],.86);
  if(a0)add(7,'aviso','La inversión de la alternativa 1 la repartió Avra (80% obras, 8% equipamiento, 7% equipos y 5% otros). Es un punto de partida, no un presupuesto: reemplázala por el presupuesto del proyecto.'+(typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P)&&PerfilaS31.estadoDoc(P,'presup').st==='ok'?' Además marcaste "Presupuesto detallado" como adjunto: esa cifra debe ser la misma del documento.':''),1);
  if(a1)add(7,'aviso','Los costos de la alternativa 2 los estimó Avra a partir de los de la 1. Como con ellos se elige la mejor opción, reemplázalos por una cotización o un presupuesto propio.',1)}
 {const e=g.estAlt2||{},A2=C.alts[1],x=[e.inv&&A2&&Math.abs(A2.invM-e.inv)<1?'la inversión':'',e.op&&A2&&Math.abs(A2.coM-e.op)<1?'la operación y mantención':''].filter(Boolean);
  if(x.length)add(7,'aviso',`Avra estimó ${x.join(' y ')} de la alternativa 2 a partir de la alternativa 1. Reemplázala por una cotización o un presupuesto propio, porque con esos costos se elige la mejor opción.`,1)}
 if(['vial-local','pav-participativa','vial-intermedia'].includes(g.tip))g.alts.forEach((a,i)=>{if(!num(a.vida)&&/asf[aá]lt/i.test((a.nombre||'')+' '+(a.desc||'')))add(7,'aviso',`Falta la vida útil del asfalto en ${a.nombre||'la alternativa '+(i+1)}: Avra está usando 30 años, que es la del hormigón. En calles locales la metodología del MDSF usa 15 a 20 años y en pasajes, 20 a 30.`)});
 if(!String(g.situacionBase||'').trim())add(7,'aviso','Falta la situación base optimizada.');
 if(C.cb&&C.alts[C.best]&&C.alts[C.best].invM&&C.alts[C.best].van<0)add(8,'aviso','El VAN social de la mejor alternativa es negativo: el proyecto no sería recomendable con estos datos.');
 if(!(P.gantt||[]).length)add(9,'aviso','Falta la carta Gantt.');
 {const Kc=P.claves||{},rolOK=/[1-9]/.test(String(Kc.rol||''))&&/^\d{1,6}(\s*-\s*\d{1,5})?$/.test(String(Kc.rol||'').trim());if(Kc.terreno&&Kc.terreno!=='bnup'&&/^\s*0*1234\s*-/.test(String(Kc.rol||'')))add(7,'aviso',`El rol de avalúo es "${Kc.rol}", parecido al ejemplo del formulario (1234-56): confirma el rol real en el certificado de avalúo fiscal del SII.`);if(Kc.terreno&&Kc.terreno!=='bnup'&&!rolOK)add(7,'aviso',Kc.rol?`El rol de avalúo "${Kc.rol}" no es válido (manzana-predio, ej.: 1234-56): no se imprime en el documento.`:'Falta el rol de avalúo SII del terreno (manzana-predio).')}
 // Textos de borrador en campos que van al documento (oferta actual, modelo de gestión, financiamiento de la operación).
 {const TX=typeof window!=='undefined'&&window.PerfilaTxt;if(TX&&TX.revisarCifrasDemanda){const CF=cifrasDemanda(P,C),u=(CF&&CF.unidad)||'';
  // Demanda escrita en el texto = la de las tablas (p. ej. no confundir la población objetivo con la demanda).
  if(CF)[['demandaDesc',6,'La descripción de la demanda'],['ofertaDesc',6,'La oferta actual'],['situacionBase',7,'La situación base'],['altJust',8,'La justificación de la alternativa'],['gestion',10,'El modelo de gestión']].forEach(([k,n,l])=>{const e=TX.revisarCifrasDemanda(g[k],CF,u);if(e.length){add(n,'error',avisoCifra(l,e,CF));O[O.length-1].fix='cifras'}});
  [['textos','alcance',5,'El alcance'],['textos','politica',1,'El marco de política']].forEach(([o,k,n,l])=>{const e=TX.revisarCifrasDemanda((P[o]||{})[k],CF||{},u);if(CF&&e.length){add(n,'error',avisoCifra(l,e,CF));O[O.length-1].fix='cifras'}});
  const nr=recintosCat(P).length;if(TX.contradiceCatastro(g.ofertaDesc,nr)){add(6,'error',`La oferta actual dice que no hay recintos, pero el catastro tiene ${nr}. Aprieta el botón: Avra nombra los recintos y ${C.of?'usa la oferta calculada desde el catastro':'deja la oferta efectiva en 0 hasta verificarla en terreno'}.`);O[O.length-1].fix='cifras'}}}
 {const TX=typeof window!=='undefined'&&window.PerfilaTxt;[['ofertaDesc',6,'La oferta actual'],['gestion',10,'El modelo de gestión'],['finOp',10,'El financiamiento de la operación']].forEach(([k,n,l])=>{const v=String(g[k]||'').trim();if(!v)return;const b=TX?TX.textoBorrador(v):v.length<40?'muy corto':'';if(b)add(n,'aviso',`${l} parece un borrador (${b}): "${v.slice(0,60)}". Redáctalo o usa "Redactar con IA".`)})}
 {const TX=typeof window!=='undefined'&&window.PerfilaTxt;if(TX){[['problema','centralCorto',4,'del árbol de problemas'],['objetivos','generalCorto',2,'del árbol de objetivos']].forEach(([o,k,n,l])=>{const v=String((P[o]||{})[k]||'').trim();if(v&&TX.palabras(v).length>TX.MAX_PALABRAS_NODO)add(n,'aviso',`La frase central ${l} tiene ${TX.palabras(v).length} palabras: máximo ${TX.MAX_PALABRAS_NODO}.`)})}}
 if(!String(g.finOp||'').trim())add(10,'aviso','Falta indicar quién financia la operación y mantención (compromiso firmado).');
 const R=risItems(P),pend=R.filter(x=>(g.ris[x.k]||'pend')==='pend').length;
 if(typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P)){const np=PerfilaS31.docs(P).filter(([k])=>PerfilaS31.estadoDoc(P,k).st==='pend').length;if(np)add(11,'aviso',`${np===1?'Queda 1 antecedente':`Quedan ${np} antecedentes`} de la carpeta digital del BIP por adjuntar.`)}
 else if(R.length&&pend)add(11,'aviso',`${pend===1?'Queda 1 antecedente':`Quedan ${pend} antecedentes`} RIS de la etapa de ${etapaNom(g.etapa).toLowerCase()} por adjuntar.`);
 if(typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P))O.push(...PerfilaS31.observaciones(P));
 else{if(typeof PerfilaAdm!=='undefined')O.push(...PerfilaAdm.observaciones(P));const A=C.alts[C.best],x=avisoExento(A?A.invM:0);if(x)add(0,'aviso',x);O.push(...avisosDep(P,C))}
 if(RSP())O.push(...RSP().avisos(P));
 {const z=typeof PerfilaPRC!=='undefined'?PerfilaPRC.aviso(P):'';if(z)O.push({cap:7,nivel:'aviso',t:z})}
 if(typeof PerfilaCoh!=='undefined')O.push(...PerfilaCoh.avisos(P,{oferta:6,terreno:7,base:5}));
 if(typeof PerfilaPpto!=='undefined')O.push(...PerfilaPpto.avisos(P,7));
 return O;
}
// Tipologías que atienden un tramo de edad: la población objetivo es ese tramo, no todos los habitantes del sector.
// Índices de los tramos por unidad vecinal (Censo 2024): 0 a 5, 6 a 13, 14 a 17, 18 a 24, 25 a 44, 45 a 59, 60 y más.
const EDAD={'edu-parvularia':{i:[0],t:'niñas y niños de 0 a 5 años'},'edu-basica':{i:[1,2],t:'niñas, niños y adolescentes de 6 a 17 años'},'edu-tp':{i:[2],t:'adolescentes de 14 a 17 años'},'adulto-mayor':{i:[6],t:'personas de 60 años y más'},'vivienda-am':{i:[6],t:'personas de 60 años y más'}};
const edadDe=tip=>EDAD[tip]||null;
// Población de las unidades vecinales marcadas: la del tramo que atiende la tipología si lo hay. t: total de habitantes.
function pobUV(P){const E=edadDe((P.g||{}).tip||(P.claves||{}).tipo),S=(P.claves||{}).uvInfo||[],t=S.reduce((a,x)=>a+num(x&&x.p),0),ok=E&&S.length&&S.every(x=>x&&Array.isArray(x.h)&&x.h.length>=9);
 return {t,n:ok?S.reduce((a,x)=>a+E.i.reduce((b,j)=>b+num(x.h[2+j]),0),0):t,edad:ok?E.t:''}}
function risItems(P){const g=P.g,T=tipo(g.tip);if(!T||!CAT)return [];const out=[];
 T.ris.forEach(f=>{const R=CAT.ris[f];if(!R)return;R.etapas.forEach((e,ei)=>{if(e.etapa!==g.etapa)return;e.items.forEach((it,ii)=>out.push({k:f+'|'+ei+'|'+ii,req:it.req,obs:it.obs,doc:f}))})});return out}

// ---------- redacción automática ----------
const PROB={
 deficit:{t:'La oferta actual no alcanza a cubrir la demanda',c:'Capacidad instalada insuficiente para la demanda actual y proyectada',e:'Población sin acceso oportuno al servicio o que debe desplazarse a otras comunas'},
 deterioro:{t:'La infraestructura existente está deteriorada u obsoleta',c:'Infraestructura deteriorada, con vida útil cumplida o con daños',e:'Mayores costos de mantención y riesgo para usuarios y funcionarios'},
 inexistencia:{t:'No existe el servicio en el territorio',c:'Inexistencia de infraestructura para prestar el servicio en el área de influencia',e:'La población no accede al servicio o lo hace con altos costos de traslado'},
 norma:{t:'No cumple la normativa vigente',c:'Recintos que no cumplen la normativa técnica, sanitaria o de accesibilidad universal vigente',e:'Imposibilidad de obtener o mantener autorizaciones y permisos de funcionamiento'},
 acceso:{t:'Hay barreras de acceso o distancia',c:'Distancias y tiempos de traslado elevados hacia la oferta existente',e:'Menor uso del servicio por parte de la población más vulnerable'},
 riesgo:{t:'Hay riesgo para las personas o los bienes',c:'Exposición a amenazas naturales o condiciones inseguras',e:'Daños a personas, viviendas e infraestructura'},
 gestion:{t:'El modelo de gestión es deficiente',c:'Ausencia de un modelo de gestión y de recursos para operar el servicio',e:'Subutilización de la infraestructura y baja calidad del servicio'}};
// Causas y efectos desarrollados: título + párrafo con datos (formato de los preinversionales aprobados)
const CE_SECT={
 'Deporte':{c:[['Bajo nivel de práctica de actividad física y deportiva','Según la Encuesta Nacional de Hábitos de Actividad Física y Deporte del Ministerio del Deporte, el 70,6% de la población de 18 años y más en Chile es inactiva, cifra de 2012 que cita la Metodología de Infraestructura Deportiva del MDSF (2016). La disponibilidad de recintos cercanos y en buen estado es una de las condiciones para practicar deporte en {com}.'],['Baja diversificación de la oferta deportiva','La infraestructura disponible en el área de influencia se concentra en pocas disciplinas, principalmente fútbol y básquetbol, lo que impide desarrollar actividades emergentes y programas para mujeres, personas mayores y personas con discapacidad. Esto reduce la cobertura de los programas municipales y del IND.']],
  e:[['Aumento del sedentarismo, el sobrepeso y la obesidad','La inactividad física es uno de los principales factores de riesgo de enfermedades crónicas no transmisibles. Su efecto se acumula en el tiempo y se traduce en mayor carga para la red de salud y menor calidad de vida.'],['Debilitamiento de la integración social y el uso del tiempo libre','Sin espacios deportivos adecuados disminuye la participación en clubes y organizaciones, y el tiempo libre se destina a actividades de menor valor para la salud. En sectores vulnerables, la falta de alternativas recreativas se asocia a mayor exposición a conductas de riesgo en niños y jóvenes.']]},
 'Educación':{c:[['Brechas de infraestructura educacional','Los establecimientos del área de influencia presentan recintos que no cumplen los estándares de superficie por alumno, accesibilidad universal o condiciones sanitarias que exige la normativa vigente (DS 548 y OGUC), lo que limita la jornada escolar completa y la atención de estudiantes con necesidades educativas especiales.'],['Matrícula concentrada en pocos establecimientos','La demanda se concentra en los establecimientos con mejores condiciones, que operan al límite de su capacidad, mientras el resto pierde matrícula. Esto obliga a traslados más largos y a cursos sobre el tamaño recomendado.']],
  e:[['Menores resultados de aprendizaje y mayor riesgo de deserción','Las condiciones físicas del establecimiento inciden en la asistencia, la permanencia y los resultados de aprendizaje. En {com}, la asistencia y la retención escolar son indicadores que la autoridad sectorial sigue de cerca para focalizar inversión.'],['Mayor costo de traslado para las familias','Cuando la oferta cercana es insuficiente, las familias deben trasladar a sus hijos a otros sectores o comunas, con más tiempo y gasto en transporte.']]},
 'Salud':{c:[['Crecimiento y envejecimiento de la población inscrita','La población de {com} y su proporción de personas mayores aumentan, lo que eleva la demanda de atenciones y la complejidad de los casos que debe resolver la red asistencial.'],['Recintos que no cumplen la normativa sanitaria','Parte de la infraestructura existente no cumple las exigencias de autorización sanitaria y acreditación (DS 58 y normas técnicas MINSAL), lo que restringe la cartera de prestaciones.']],
  e:[['Mayores tiempos de espera y congestión de la red','La demanda no resuelta se desplaza a los servicios de urgencia y a los establecimientos de mayor complejidad, aumentando tiempos de espera y costos para el sistema.'],['Deterioro de la salud de la población','La falta de acceso oportuno retrasa diagnósticos y tratamientos, con efectos en morbilidad, mortalidad evitable y ausentismo laboral.']]},
 'Transporte':{c:[['Aumento del parque vehicular y de los viajes','El parque automotriz y los viajes con origen o destino en {com} han crecido sostenidamente, mientras la capacidad de la vialidad se ha mantenido, lo que genera congestión en horas punta.'],['Estándar vial insuficiente','La vía no cumple los anchos de calzada y acera que la OGUC exige para su categoría, y presenta pavimentos deteriorados y falta de demarcación y señalización.']],
  e:[['Mayores tiempos de viaje','La congestión aumenta los tiempos de desplazamiento de automovilistas, usuarios de transporte público y transporte de carga, que la metodología valoriza a precio social del tiempo.'],['Mayor riesgo de siniestros y contaminación','Las condiciones de circulación inseguras elevan la accidentabilidad, y la congestión aumenta el consumo de combustible, las emisiones y el ruido.']]},
 'Vivienda y Desarrollo urbano':{c:[['Déficit de espacios públicos y áreas verdes','El área de influencia tiene una dotación de áreas verdes y espacios públicos por habitante inferior a la recomendada por los indicadores de desarrollo urbano (SIEDU), especialmente en barrios de vivienda social.'],['Crecimiento urbano sin equipamiento','El desarrollo habitacional reciente no ha ido acompañado del equipamiento, la urbanización y los espacios de encuentro que requiere la población.']],
  e:[['Deterioro de la calidad de vida urbana','La falta de espacios públicos de calidad reduce las oportunidades de recreación, encuentro y actividad física, y afecta la percepción de seguridad del barrio.'],['Pérdida de valor y abandono del espacio público','Los espacios deteriorados se subutilizan o se destinan a usos inadecuados, lo que acelera su deterioro.']]},
 'Recursos hídricos':{c:[['Fuentes de agua insuficientes o vulnerables','Las fuentes actuales no aseguran el caudal y la calidad requeridos, situación agravada por la disminución de las precipitaciones de la última década.'],['Redes y obras con vida útil cumplida','Las conducciones, estanques y plantas presentan fallas y pérdidas que reducen la continuidad del servicio.']],
  e:[['Abastecimiento discontinuo o por camiones aljibe','La población depende de cortes programados o de abastecimiento de emergencia, con altos costos para el Estado y las familias.'],['Riesgos sanitarios','El agua que no cumple la NCh 409 expone a la población a enfermedades de origen hídrico.']]},
 'Seguridad pública':{c:[['Entornos urbanos que facilitan el delito','Sectores con baja iluminación, sitios eriazos y poca vigilancia natural concentran denuncias y aumentan la sensación de inseguridad.'],['Insuficiente equipamiento para la prevención','Las instituciones locales no cuentan con la infraestructura ni el equipamiento para coordinar la prevención y la respuesta.']],
  e:[['Mayor victimización y temor','La población restringe su uso del espacio público y sus horarios de desplazamiento.'],['Costos sociales del delito','El delito genera pérdidas materiales, gastos en salud y deterioro de la convivencia comunitaria.']]},
 'Cultura y patrimonio':{c:[['Insuficiente infraestructura cultural','La comuna no cuenta con espacios adecuados para la creación, formación y difusión artística, o los existentes no cumplen estándares técnicos.'],['Deterioro del patrimonio','Los inmuebles de valor patrimonial presentan daños estructurales y riesgo de pérdida.']],
  e:[['Bajo acceso a bienes y servicios culturales','La población, en especial la de menores ingresos, participa menos en actividades culturales.'],['Pérdida de identidad local','El deterioro del patrimonio debilita la memoria y la identidad de la comunidad.']]}};
// Tipologías que no comparten las causas del resto de su sector.
const CE_TIP={'edu-parvularia':{c:[['Oferta de cupos concentrada fuera del sector','Las familias del área de influencia deben buscar cupo en jardines de otros sectores de {com} o cuidar a los niños en el hogar, porque la red cercana no alcanza a recibirlos.']],
  e:[['Menores oportunidades de desarrollo en la primera infancia','Los primeros años son decisivos para el lenguaje, la socialización y el aprendizaje. Los niños que no acceden a la educación parvularia llegan a la enseñanza básica con menos oportunidades.'],['Menos opciones de trabajo y estudio para quienes cuidan','Sin un cupo cercano, quienes cuidan a los niños, en su mayoría mujeres, postergan su trabajo o sus estudios.']]}};
const ceSect=(T,P)=>{const X=CE_TIP[(P.g||{}).tip]||CE_SECT[(T||{}).sector]||{c:[],e:[]},CH=typeof PerfilaCoh!=='undefined'?PerfilaCoh:null;
 // El deterioro del patrimonio solo explica un proyecto que interviene un inmueble que ya existe.
 return (T||{}).sector==='Cultura y patrimonio'&&(P.g||{}).tip!=='patrimonio'&&(!CH||!CH.existe(P))?{c:X.c.filter(x=>!/patrimonio/i.test(x[0])),e:X.e.filter(x=>!/identidad/i.test(x[0]))}:X};
const sinPar=s=>String(s||'').replace(/\s*\([^()]*\)/g,'').trim();
const artProc=p=>(/i[oó]n$/.test(p)?'la ':'el ')+low(p);
// Marco de política propio: antes se copiaba el primer trozo de la RIS, con numerales y tablas cortadas.
const POL={
 'Salud':'La política de salud busca que las personas accedan a atención oportuna y resolutiva cerca de donde viven, con la atención primaria como base de la red asistencial pública.',
 'Educación':'La política educacional del Estado busca asegurar el derecho a la educación en todos sus niveles, con establecimientos que cumplan los requisitos del reconocimiento oficial y ofrezcan condiciones adecuadas para aprender.',
 'edu-parvularia':'La educación parvularia es el nivel que atiende a niñas y niños desde su nacimiento hasta su ingreso a la educación básica. Su propósito es favorecer de manera sistemática y oportuna su desarrollo integral, apoyando a la familia en su rol insustituible de primera educadora (Ley General de Educación, artículo 18).',
 'Cultura y patrimonio':'El objetivo de la inversión en cultura es aumentar el acceso de la población a las manifestaciones del arte y la cultura, en especial de los sectores y las comunas con menos oportunidades de contar con esta infraestructura.',
 'Deporte':'La Ley N° 19.712 del Deporte encarga al Estado crear las condiciones para el ejercicio, el fomento, la protección y el desarrollo de las actividades físicas y deportivas. La infraestructura cercana y en buen estado es una de esas condiciones.',
 'Vivienda y Desarrollo urbano':'La política de desarrollo urbano del país busca ciudades integradas, con acceso equitativo a vivienda, servicios, áreas verdes y espacios públicos de calidad.',
 'Recursos hídricos':'La inversión pública en recursos hídricos busca asegurar el acceso al agua potable y al saneamiento, proteger a las personas frente a crecidas e inundaciones y usar el agua en forma eficiente.',
 'Recursos naturales y Medio ambiente':'La inversión pública en medio ambiente busca proteger la salud de la población y los recursos naturales, y reducir los pasivos ambientales del territorio.',
 'Seguridad pública':'La política de seguridad pública busca prevenir el delito y las emergencias, y asegurar una respuesta oportuna de las instituciones en todo el territorio.',
 'Justicia':'La inversión pública en justicia busca asegurar el acceso de las personas al sistema y condiciones dignas y seguras para usuarios, internos y funcionarios.',
 'Energía':'La política energética busca un acceso equitativo a la energía, con servicios seguros y eficientes en todo el territorio.',
 'Transporte':'La política de transporte busca mejorar la conectividad y la accesibilidad de la población, con viajes más seguros, más cortos y con menor impacto ambiental.',
 'Turismo y Comercio':'La inversión pública en turismo y comercio busca fortalecer la economía local y poner en valor los atractivos del territorio de manera sustentable.',
 'Pesca':'La política de pesca artesanal busca mejorar las condiciones de trabajo, la seguridad y los ingresos de las comunidades de pescadores.',
 'Minería':'La política minera de fomento busca que los pequeños productores accedan a condiciones de producción seguras y competitivas.',
 'Comunicaciones':'La inversión pública en este ámbito busca que las personas accedan a los servicios del Estado y a la conectividad en condiciones equitativas.',
 'Multisectorial':'La inversión pública en equipamiento social y comunitario busca que las personas cuenten cerca de su hogar con espacios de atención, encuentro y servicios.'};
function politicaDe(P){const T=tipo((P.g||{}).tip)||{},s31=typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P),s=POL[(P.g||{}).tip]||POL[T.sector]||'';
 return [s,s31?`En ese marco, la iniciativa se formula como proyecto menor a 5.000 UTM y usa como referencia técnica los Requisitos de Información Sectorial (RIS) 2026${T.sub?' del subsector '+T.sub:''}.`:`En ese marco, la iniciativa se formula conforme a los Requisitos de Información Sectorial (RIS) 2026${T.sub?' del subsector '+T.sub:''} del Sistema Nacional de Inversiones, que definen los antecedentes, la metodología y los criterios con que se analiza este tipo de proyectos.`].filter(Boolean).join('\n\n')}
function alcanceDe(P){const g=P.g||{},M=P.meta||{},T=tipo(g.tip)||{},CH=typeof PerfilaCoh!=='undefined'?PerfilaCoh:null,p=CH?CH.proceso(P):'Construcción',n=num(g.pobObj),E=edadDe(g.tip),nom=sinPar(etiqueta(P).obj||T.nombre||'').replace(/^.(?![A-ZÁÉÍÓÚÑ])/,c=>c.toLowerCase());
 return `La iniciativa considera ${artProc(p)} de ${nom||'la infraestructura'}${g.lugar?' en '+g.lugar:''}${M.comuna?', comuna de '+M.comuna:''}${n?`, y está dirigida a ${fmt(n)} ${E?E.t:'personas'}`:''}. Postula a la etapa de ${etapaNom(g.etapa).toLowerCase()}${M.institucion?' y su operación queda a cargo de '+(/^(la|el|los|las)\s/i.test(M.institucion)?M.institucion:/^(municipalidad|corporaci|universidad|delegaci|seremi|secretar|direcci|junta|fundaci)/i.test(M.institucion)?'la '+M.institucion:M.institucion):''}.`}
const CE_GEN={c:[['Recursos municipales y sectoriales insuficientes','Los recursos propios de la institución responsable no permiten financiar una inversión de esta magnitud, por lo que la brecha se ha mantenido en el tiempo.']],e:[['Deterioro de la calidad de vida de la población','En conjunto, los efectos descritos reducen el bienestar de la población del área de influencia y profundizan las brechas territoriales.']]};
function ceTexto(k,tipo,D){
 // k: clave de PROB; tipo 'c' o 'e'; D: {com,obj,u,C,X3}
 const f=D.fmt,C=D.C||{},def=C.def1>0?`un déficit de ${f(C.def1)} ${D.u} en el primer año del horizonte`:'',cob=C.dem1?`la oferta actual cubre el ${D.pct(Math.min(1,C.of/C.dem1))} de la demanda`:'';
 const pb=D.pobIng!=null?` En ${D.com} la pobreza por ingresos alcanza ${D.pobIng}, lo que limita la capacidad de las familias de acceder a alternativas privadas.`:'';
 const sobra=C.of>0&&C.def1<=0?'Según el balance de oferta y demanda de este estudio, la oferta cuantificada cubre la demanda en cantidad. La necesidad se funda en el estado, el estándar o el acceso a los recintos existentes.':'';
 const T={
  deficit:{c:sobra||`La capacidad instalada en el área de influencia es inferior a la demanda actual y proyectada. Según el balance de oferta y demanda de este estudio, ${cob||'la oferta actual no cubre la demanda'}${def?', con '+def:''}${C.crecDem>0?', y la brecha crece con la población':''}. Sin inversión, esta situación se mantiene durante todo el horizonte de evaluación.`,
   e:`Parte de la población no accede al servicio en forma oportuna o debe desplazarse a otros sectores o comunas para obtenerlo, con mayores costos de tiempo y transporte.${pb}`},
  deterioro:{c:`La infraestructura existente presenta deterioro por uso intensivo, acción del clima y falta de mantención mayor, y una parte de ella ya cumplió su vida útil. ${D.cal?'El servicio se sigue prestando, pero por debajo de las condiciones de seguridad y calidad exigidas.':'Los recintos en mal estado no pueden considerarse oferta efectiva, porque no prestan el servicio en condiciones de seguridad y calidad.'}`,
   e:`El deterioro eleva los costos de mantención correctiva, aumenta el riesgo de accidentes para usuarios y funcionarios, y desincentiva el uso de la infraestructura, que termina subutilizada o destinada a otros fines.`},
  inexistencia:{c:sobra||C.of>0?sobra||`La infraestructura que presta el servicio en el área de influencia es insuficiente: ${cob}, por lo que el resto debe resolverse fuera del territorio.`:`En el área de influencia no existe infraestructura que preste el servicio, por lo que la oferta efectiva es nula y toda la demanda debe resolverse fuera del territorio.`,
   e:`La población no accede al servicio o lo hace con altos costos de traslado, lo que afecta con más fuerza a niños, personas mayores y hogares sin vehículo.${pb}`},
  norma:{c:`Los recintos existentes no cumplen la normativa técnica, sanitaria o de accesibilidad universal vigente (Ley 20.422 y OGUC), y su regularización requiere una intervención integral, no medidas menores.`,
   e:`Sin cumplir la normativa no es posible obtener o mantener los permisos de funcionamiento y recepción de obras, y se excluye a personas con movilidad reducida.`},
  acceso:{c:`La oferta existente se ubica lejos de los sectores donde vive la población objetivo, con tiempos de traslado elevados y baja conectividad de transporte público.`,
   e:`La distancia reduce el uso del servicio, especialmente entre la población más vulnerable, y concentra la demanda en los pocos recintos accesibles.${pb}`},
  riesgo:{c:`El área presenta exposición a amenazas naturales o condiciones inseguras que no han sido mitigadas, según los antecedentes del instrumento de planificación territorial y los registros de emergencias.`,
   e:`La exposición al riesgo puede causar daños a personas, viviendas e infraestructura, con altos costos de reposición y atención de emergencias.`},
  gestion:{c:`No existe un modelo de gestión con recursos, dotación y horarios definidos para operar el servicio, lo que impide aprovechar la infraestructura disponible.`,
   e:`La infraestructura se subutiliza, la calidad del servicio es baja y la comunidad pierde confianza en la institución responsable.`}};
 return T[k]?T[k][tipo]:'';
}

const SB_DEF='Antes de definir alternativas de inversión se analizó la optimización de la situación actual mediante medidas de gestión de bajo costo (redistribución de horarios y espacios, mantención menor y uso de infraestructura cercana). Estas medidas no resuelven el déficit identificado, por lo que se requiere una solución de inversión.';
// Etiqueta única de la tipología: en el menor a 5.000 UTM manda la categoría del instructivo (p. ej. "Deporte · Espacios deportivos
// en plazas"), la misma en la tabla de identificación, los objetivos y la tabla de admisibilidad.
function etiqueta(P){const S=P.s31||{},T=tipo((P.g||{}).tip)||{};const s31=typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P)&&S.cat&&S.sub;
 return s31?{sector:S.cat,sub:S.sub,nombre:S.cat+' · '+S.sub,obj:S.sub}:{sector:T.sector||'',sub:T.sub||'',nombre:T.nombre||'',obj:String(T.nombre||'').split(':')[0]}}
function generar(P,soloVacios){
 const g=P.g,T=tipo(g.tip)||{},M=P.meta,com=M.comuna||'la comuna',nom=T.nombre||'la iniciativa',u=T.unidad||'usuarios';
 const put=(o,k,v)=>{if(!soloVacios||!String(o[k]||'').trim())o[k]=v};
  put(P.textos,'politica',politicaDe(P));
 put(P.textos,'alcance',alcanceDe(P));
 const ET=etiqueta(P),obj=sinPar(low(ET.obj||nom.split(':')[0]));
 const QC=CAL(),soloCal=!!(QC&&QC.solo(P)),porCal=!!(QC&&QC.activa(P));
 put(P.objetivos,'general',`Mejorar el acceso de la población de ${g.lugar?g.lugar+', comuna de '+com+',':com} a los servicios de ${obj}, con una infraestructura que cumpla los estándares técnicos y normativos vigentes.`);
 put(P.objetivos,'especificos',[...(porCal?['Corregir las deficiencias de calidad de la infraestructura existente identificadas en el diagnóstico.']:[]),...(soloCal?[]:[`Reducir el déficit de ${u} estimado en el diagnóstico.`]),`Disponer de una infraestructura que cumpla la normativa vigente y las orientaciones de la RIS 2026 ${ET.sub&&ET.sub!==T.sub?'y del instructivo regional para la tipología '+ET.nombre:'del subsector '+(T.sub||'')}.`,`Asegurar la sostenibilidad de la operación con un modelo de gestión y el compromiso de financiamiento de la institución responsable.`].join('\n'));
 const nuevaOb=typeof PerfilaCoh!=='undefined'&&!PerfilaCoh.existe(P);
 // En una obra nueva no se explica el problema por el deterioro de lo que no se interviene.
 const elegidos=(g.problemas||[]).filter(k=>PROB[k]&&!(soloCal&&['deficit','inexistencia'].includes(k))&&!(nuevaOb&&!porCal&&k==='deterioro')),ps=(elegidos.length||!soloCal?elegidos:['deterioro']).map(k=>PROB[k]);
 put(P.problema,'central',(soloCal?`Mal estado o estándar insuficiente de la infraestructura existente (${obj}) que atiende a la población de ${com}`:`Insuficiente e inadecuada oferta de ${obj} para la población de ${com}`)+(g.lugar?`, en ${g.lugar}`:'')+'.');
 const SX=ceSect(T,P);
 const QCg=CAL(),deCant=QCg&&QCg.solo(P)?/diversificaci[oó]n de la oferta|d[eé]ficit de (espacios|recintos)|crecimiento urbano sin equipamiento|insuficiente infraestructura|matr[ií]cula concentrada/i:null; // un proyecto solo de calidad no se explica por falta de cantidad
 put(P.problema,'causas',ps.map(p=>p.c).concat(SX.c.map(x=>x[0]).filter(x=>!deCant||!deCant.test(x)),CE_GEN.c.map(x=>x[0])).join('\n'));
 put(P.problema,'efectos',ps.map(p=>p.e).concat(SX.e.map(x=>x[0]),CE_GEN.e.map(x=>x[0])).join('\n'));
 put(g,'situacionBase',SB_DEF);
 if(!sinDemanda(P))put(g,'demandaDesc',['cesfam','cecosf','posta'].includes(g.tip)?`La demanda de atención primaria es la población inscrita validada por FONASA. Sobre ella se calculan las atenciones por programa con los coeficientes técnicos de la Metodología APS 2025, y la oferta es la capacidad de los centros de salud existentes en la comuna.`:(()=>{const C0=calc(P),CF=num(g.pobObj)?cifrasDemanda(P,C0):null,uc=String(u).replace(/\s+anuales?$/,'');return CF&&FTE()&&FTE().activa(P)?`${fraseDem(P)} En el primer año del horizonte (${CF.anio_1}) la demanda es de ${fmt(CF.demanda_anio_1)} ${u}. Frente a una oferta actual de ${fmt(CF.oferta_actual)} ${u}${CF.oferta&&CF.oferta.estimada?' (estimación referencial según el catastro)':''}, el ${CF.deficit_anio_base<0?'superávit':'déficit'} del año base es de ${fmt(Math.abs(CF.deficit_anio_base))} ${u}.`:CF?`La demanda se estima a partir de la población objetivo del área de influencia, ${fmt(CF.poblacion_objetivo_base)} personas${FTE()&&FTE().cobertura(P)&&CF.coeficiente_demanda===1?'.':`, y de un coeficiente de ${fmt2(CF.coeficiente_demanda)} ${uc} por habitante al año.`}${fraseDem(P)?' '+fraseDem(P):''} Con esa base, la demanda del año base (${CF.anio_base}) alcanza ${fmt(CF.demanda_anio_base)} ${u} y la del primer año del horizonte (${CF.anio_1}), ${fmt(CF.demanda_anio_1)} ${u}${C0.crecDem===num(g.crec)&&PerfilaCrec.esCensal(P,num(g.crec))?', proyectada con la tasa de crecimiento de la región entre los censos 2017 y 2024':''}. Frente a una oferta actual de ${fmt(CF.oferta_actual)} ${u}${CF.oferta&&CF.oferta.estimada?' (estimación referencial según el catastro)':''}, el ${CF.deficit_anio_base<0?'superávit':'déficit'} del año base es de ${fmt(Math.abs(CF.deficit_anio_base))} ${u}.`:`La demanda se estima a partir de la población objetivo del área de influencia y de un coeficiente de ${fmt2(num(g.coef))} ${uc} por habitante al año, proyectada con la tasa de crecimiento de la región según el Censo 2024.`})());
 if(num(g.invEstimada)&&(!soloVacios||!num(g.alts[0].obra)))repartir(P);
 if(!(P.gantt||[]).length||!soloVacios)P.gantt=g.etapa==='ejecucion'?[['Licitación y adjudicación',1,4],['Ejecución de obras',5,16],['Adquisición de equipos y equipamiento',12,17],['Recepción y puesta en marcha',17,18]]:g.etapa==='diseno'?[['Licitación de la consultoría',1,3],['Anteproyecto',4,7],['Proyecto definitivo y especialidades',8,12],['Aprobaciones y permisos',12,14]]:[['Licitación del estudio',1,3],['Diagnóstico y demanda',4,6],['Alternativas y evaluación',7,9],['Informe final',10,11]];
 g.generado=true;
}

// Reparte la inversión y la operación totales entre los ítems de las dos alternativas. Es una estimación: observaciones() la avisa.
function repartir(P){const g=P.g,I=num(g.invEstimada),O=num(g.opEstimada);
  g.alts[0]=Object.assign(g.alts[0],{nombre:g.alts[0].nombre||'Alternativa 1',desc:g.alts[0].desc||(typeof PerfilaCoh!=='undefined'?PerfilaCoh.altDef(P,0):'Construcción de nueva infraestructura'),obra:Math.round(I*0.8),eqm:Math.round(I*0.08),eq:Math.round(I*0.07),otros:Math.round(I*0.05),pers:Math.round(O*0.7),bys:Math.round(O*0.2),mant:Math.round(O*0.1)});
  g.alts[1]=Object.assign(g.alts[1],{nombre:g.alts[1].nombre||'Alternativa 2',desc:g.alts[1].desc||(typeof PerfilaCoh!=='undefined'?PerfilaCoh.altDef(P,1):'Reposición o ampliación de la infraestructura existente'),obra:Math.round(I*0.86),eqm:Math.round(I*0.08),eq:Math.round(I*0.07),otros:Math.round(I*0.05),pers:Math.round(O*0.7),bys:Math.round(O*0.22),mant:Math.round(O*0.12)});g.costosRef=true}
/* Lo que los agentes estiman solos: la inversión o la operación de una alternativa que quedó en cero, a partir del total estimado o de la alternativa 1.
   Los porcentajes son los mismos de repartir(). Sin ninguna base no se estima nada. */
const EST2='g.alts';
function estimar(P){const g=P.g||{},a=g.alts||[],out=[],IT=['obra','eqm','eq','otros'],OP=['pers','bys','mant'],s=(x,K)=>K.reduce((t,k)=>t+num((x||{})[k]),0);if(!a.length)return out;
 if(!s(a[0],IT)&&num(g.invEstimada)&&!partSum(P)){repartir(P);out.push({campo:EST2,titulo:'Costos de las alternativas',t:`Repartió la inversión estimada de $${fmt(num(g.invEstimada))} entre los ítems de las dos alternativas. Es un punto de partida, no un presupuesto.`})}
 if(!s(a[0],OP)&&num(g.opEstimada)){const O=num(g.opEstimada);Object.assign(a[0],{pers:Math.round(O*.7),bys:Math.round(O*.2),mant:Math.round(O*.1)});g.costosRef=true;out.push({campo:EST2,titulo:'Operación de la alternativa 1',t:`Repartió el costo anual de operación de $${fmt(O)} en personal, consumos y mantención.`})}
 const b=a[1],b0=a[0];if(!b||!String(b.desc||'').trim())return out;const nb=b.nombre||'la alternativa 2',de={};
 if(!s(b,IT)&&s(b0,IT)){Object.assign(b,{obra:Math.round(num(b0.obra)*1.075),eqm:num(b0.eqm),eq:num(b0.eq),otros:num(b0.otros)});de.inv=calc(P).alts[1].invM}
 if(!s(b,OP)&&s(b0,OP)){Object.assign(b,{pers:num(b0.pers),bys:Math.round(num(b0.bys)*1.1),mant:Math.round(num(b0.mant)*1.2)});de.op=s(b,OP)}
 if(de.inv||de.op){g.estAlt2=Object.assign({},g.estAlt2,de);out.push({campo:EST2,titulo:'Costos de la alternativa 2',t:`Estimó ${[de.inv?`la inversión ($${fmt(de.inv)})`:'',de.op?`la operación y mantención ($${fmt(de.op)} al año)`:''].filter(Boolean).join(' y ')} de ${nb} a partir de los costos de la alternativa 1. Reemplázala por una cotización: con ella se elige la mejor opción.`})}
 return out}
// ---------- documento ----------
function doc(E){
 const {D,X,H1,H2,P_,R,T:TB,CAP,FIG,FG,FU,PEND,FALTA,LI,LIS,txt,PP,bold,cap4,ganttT,RESUMEN,FOTOS,W,AZ,X3,P,M,com}=E;
 const PF=(typeof PerfilaProf!=='undefined'?PerfilaProf:(typeof require!=='undefined'?require('./prof.js'):null));
 const TR=(typeof PerfilaTerr!=='undefined'?PerfilaTerr:(typeof require!=='undefined'?require('./territorio.js'):null));
 const {Paragraph,AlignmentType,TableOfContents,BorderStyle}=D;
 const CH=typeof PerfilaCoh!=='undefined'?PerfilaCoh:null; // coherencia entre capítulos (coheren.js)
 const g=P.g,C=calc(P),Tp=C.T,u=Tp.unidad||'usuarios',A=C.alts[C.best],an=g.alts[C.best],$=v=>'$'+fmt(v),cb=C.cb;
 // Corta un texto largo en el fin de una oración (nunca a mitad de un monto: antes quedaba "$263.986.").
 const cortaOr=(t,n)=>{t=String(t||'').trim();if(t.length<=n)return t;const c=t.slice(0,n),i=Math.max(c.lastIndexOf('. '),c.lastIndexOf('.\n'));return i>80?c.slice(0,i+1):t};
 // Nombre del indicador por unidad: si la tipología lo llama igual que el CAE total, se rotula "CAE por <unidad>" (antes salían dos filas "Costo Anual Equivalente (CAE)").
 const uSing=String(u).replace(/ anuales?$/,'').replace(/s\b/g,''),indNom=!Tp.indicador||/^\s*costo anual equivalente\s*\(cae\)\s*$/i.test(Tp.indicador)?'CAE por '+uSing:Tp.indicador;
 const reg=(M.region||'').replace(/^Región\s+(de\s+)?/i,'');
 const K=P.claves||{},tema=PF?PF.temaDe(g.tip,Tp.nombre,Tp.sector):'general';
 const alt2=C.alts.filter((a,i)=>i!==C.best&&a.invM).sort((a,b)=>(cb?b.van-a.van:a.vac-b.vac))[0];
 const PM=PTM(P),S={tema,com,reg,uvInfo:(K&&K.uvInfo)||[],nombre:M.nombre||Tp.nombre,lugar:g.lugar,direccion:K.direccion,terreno:K.terreno,erd:K.erd,pladeco:K.pladeco,pladecoAnio:K.pladecoAnio,pladecoImg:K.pladecoImg,pladecoDoc:K.pladecoDoc,tip:g.tip,erdCat:TR?TR.erdDe(reg||M.region):null,ofe:C.oferta||null,fuentes:TR?TR.ficha(X3,K.uvN?[{dato:'Unidades vecinales de la comuna',valor:String(K.uvN),fuente:TR.UVF,anio:'2026'}]:[]):[],ev:P.ev||{},etapa:g.etapa,uvSel:K.uvInfo||[],uvN:K.uvN||0,equip:(TR&&X3&&X3.uv&&X3.uv.D&&TR.equipUV)?TR.equipUV(X3.c0,X3.uv.D,K.uv||[]):null,catVial:K.catVial,anchoLO:K.anchoLO,calzada:K.calzada,acera:K.acera,
  accion:(String(M.nombre||'').match(/^(\S+)/)||[])[1],objeto:low(String(Tp.nombre||'').split(/[:(]/)[0]),unidad:u,via:'sni',docs:risItems(P).map(x=>[x.req,({ok:'Adjunto',na:'No aplica'})[((P.g||{}).ris||{})[x.k]]||'Pendiente']),s31:typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P),s31docs:typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P)?PerfilaS31.docs(P).map(([k,t])=>[t+(n=>n?'. '+n+'.':'')(PM?PM.notaDoc(P,t):''),({ok:'Adjunto',na:'No aplica'})[PerfilaS31.estadoDoc(P,k).st]||'Pendiente']):null,kind:'obra',X3,
  pobComuna:X3&&X3.com?X3.com.pob:0,pobAfect:num(g.pobRef),pobObj:num(g.pobObj),benefDir:num(g.pobObj),inst:M.institucion,bip:CH?CH.bip(M.idi):M.idi,fecha:M.fecha,
  mantResp:M.institucion,edad:(edadDe(g.tip)||{}).t||'',temaTxt:g.tip==='edu-parvularia'?'parvularia':'',nadaExiste:!!CH&&!CH.existe(P)&&!(C.of>0),opAnual:A?A.coM:0,alt:an?an.nombre:'',difPct:(A&&alt2)?(cb?null:(A.vac-alt2.vac)/alt2.vac):null,deficit:C.def1>0&&!C.sinDem&&!(CAL()&&CAL().solo(P))?C.def1:0,
  causa:CAL()&&CAL().solo(P)?'el estado y el estándar de la infraestructura existente':'la falta de capacidad y de estándar de la infraestructura',prcZona:(()=>{try{const q=X3&&X3.prc&&X3.prc.q;if(q&&q.zona&&typeof PerfilaPRC!=='undefined'){const z=PerfilaPRC.propZona(q.zona);return z.cod+(z.nom?' ('+z.nom+')':'')}}catch(e){}return K.prcZona||''})()};
 // El catastro automático (DEIS/MINEDUC) solo es la oferta del mismo servicio en salud y educación; en deporte, plazas, vialidad, etc. no aplica (pedido de Gonzalo, 15-dic).
 if(!/^(salud|educacion)$/.test(S.tema||''))S.equip=null;
 if(S.equip&&TR&&TR.equipFicha)S.fuentes=(S.fuentes||[]).concat(TR.equipFicha(S.equip));
 if(S.tema==='salud'){const SA=typeof PerfilaSalud!=='undefined'?PerfilaSalud:(typeof require!=='undefined'?require('./salud.js'):null);if(SA)S.fuentes=(S.fuentes||[]).concat(SA.ficha(X3))}
 if(PF){const pk=PF.procesoDe(S.accion,S.nombre);S.accion=pk}
 S.sinLuz=!!CH&&!CH.conLuz(P);S.deCal=!!(CAL()&&CAL().solo(P)&&CAL().filas(P).length);if(S.deCal)S.aspCal=CAL().aspectos(P);S.respaldoOp=(g.op||{}).respaldo||'';
 // Portada
 [(/metropolitana/i.test(reg||'')?'GOBIERNO REGIONAL METROPOLITANO DE SANTIAGO':'GOBIERNO REGIONAL'+(reg?' DE '+reg.toUpperCase():'')),(M.institucion||'').toUpperCase(),(M.unidadTecnica||'').toUpperCase()].filter(Boolean).forEach((t,i)=>X.push(new Paragraph({spacing:{before:i?0:200,after:0},children:[R(t,{size:15,bold:true,color:'808080'})]})));
 X.push(new Paragraph({spacing:{before:3000,after:0},alignment:AlignmentType.CENTER,children:[R('ESTUDIO PREINVERSIONAL',{bold:true,size:20,color:'808080'})]}));
 X.push(new Paragraph({spacing:{before:240},alignment:AlignmentType.CENTER,children:[R(String(M.nombre||Tp.nombre||'Iniciativa de inversión').toUpperCase(),{bold:true,size:24,color:AZ})]}));
 X.push(new Paragraph({spacing:{before:300},alignment:AlignmentType.CENTER,children:[R('COMUNA DE '+String(com).toUpperCase(),{bold:true,size:22,color:AZ})]}));
 X.push(new Paragraph({spacing:{before:240},alignment:AlignmentType.CENTER,children:[R('CÓDIGO BIP '+(S.bip||'[POR ASIGNAR]')+' · ETAPA '+etapaNom(g.etapa).toUpperCase(),{bold:true,size:20,color:AZ})]}));
 X.push(new Paragraph({spacing:{before:2400},alignment:AlignmentType.CENTER,children:[R(com+', '+(M.fecha||'[mes y año]'))]}));
 X.push(new Paragraph({pageBreakBefore:true,spacing:{after:240},border:{bottom:{style:BorderStyle.SINGLE,size:8,color:AZ,space:4}},children:[R('ÍNDICE',{bold:true})]}));
 X.push(new TableOfContents('Índice',{hyperlink:true,headingStyleRange:'1-2'}));
 X.push(new Paragraph({pageBreakBefore:true,children:[]}));
 // 1. Antecedentes generales
 // Tablas de respaldo de la alternativa 1, que es la presupuestada. mR marca los montos que Avra repartió con porcentajes.
 const RS=RSP(),TR_=ks=>RS?RS.word(E,P,ks):[],mR=(k,t)=>RS&&k&&C.best===0&&refAlt(P,k)?RS.marca('R',t):t;
 X.push(H1('Antecedentes generales de la iniciativa'));
 X.push(H2('Identificación'));
 X.push(TB(['Campo','Detalle'],[['Nombre',M.nombre||'[por definir]'],['Código BIP',S.bip||'Por asignar'],['Sector / subsector',etiqueta(P).sector+' / '+etiqueta(P).sub],['Tipología',etiqueta(P).nombre],['Etapa a la que postula',etapaNom(g.etapa)],['Institución responsable',M.institucion||'[por definir]'],['Unidad técnica',M.unidadTecnica||'[por definir]'],['Fuente de financiamiento',M.fuente||'[por definir]'],['Localización','Comuna de '+com+(reg?', Región '+reg:'')+(PM?'. '+PM.lista(P).length+' recintos, detallados en la tabla siguiente':'')]],[3000,5838],{num:false}));X.push(CAP('Identificación de la iniciativa','elaboración propia'));if(PM)X.push(...PM.tablaWord(E,P));
 X.push(H2('Marco metodológico'));
 const mets=(Tp.met||[]).map(m=>CH?CH.metodologia(m.archivo):m.archivo.replace(/\.pdf$/i,'').replace(/^[\d_]+(wpdm_)?/,'').replace(/[-_]+/g,' ').trim());
 X.push(P_((typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P))?`El presente estudio se formula como proyecto menor a 5.000 UTM conforme al artículo 19 bis del DL N° 1.263, el Oficio Circular N° 40/2024 de Hacienda y del Ministerio de Desarrollo Social y Familia${(PerfilaS31.reglas(P)||{}).preset!=='def'&&PerfilaS31.reglas(P).nombre?' y el instructivo regional ('+PerfilaS31.reglas(P).nombre+')':' y el instructivo del Gobierno Regional'}, aplicando ${mets.length?'las siguientes metodologías del Ministerio de Desarrollo Social y Familia: '+mets.join('; '):'la Metodología General de Preparación y Evaluación de Proyectos'}.`:`El presente estudio se formula de acuerdo con las Normas, Instrucciones y Procedimientos (NIP) del Sistema Nacional de Inversiones vigentes, los Requisitos de Información Sectorial (RIS) 2026 del subsector ${Tp.sub||''} y ${mets.length?'las siguientes metodologías del Ministerio de Desarrollo Social y Familia: '+mets.join('; '):'la Metodología General de Preparación y Evaluación de Proyectos'}.`));
 X.push(P_(cb?`El enfoque de evaluación es costo-beneficio: se identifican, cuantifican y valoran los beneficios y costos sociales de cada alternativa, y se calculan el Valor Actual Neto social (VAN) y la Tasa Interna de Retorno social (TIR). Se recomienda la alternativa con VAN mayor o igual a cero y de mayor VAN.`:`El enfoque de evaluación es costo-eficiencia: las alternativas entregan beneficios similares, por lo que se selecciona la de menor costo para la sociedad mediante el Valor Actual de Costos (VAC), el Costo Anual Equivalente (CAE) y el indicador ${indNom}.`));
 X.push(TB(['Parámetro','Valor'],[['Enfoque',cb?'Costo-beneficio':'Costo-eficiencia'],['Indicador',cb?'VAN y TIR social':indNom],['Criterio de decisión',Tp.criterio||''],['Horizonte de evaluación',C.H+' años'],['Tasa social de descuento','5,5% (precios sociales 2026)'],['Unidad de demanda',u]],[3000,5838],{num:false}));X.push(CAP('Parámetros de evaluación','MDSF, metodologías sectoriales y precios sociales 2026'));
 if(PF){X.push(H2('Proceso de inversión'));X.push(...PF.proceso(E,S))}
 if(typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P))X.push(...PerfilaS31.word(E,P));
 // Todo texto que habla de la oferta sigue el modo de cálculo activo y el origen del dato (oferta.js).
 const ofe=(t,aclara)=>C.oferta?PerfilaOferta.coherente(t,C.oferta,aclara):t;
 // 2. Presentación
 X.push(H1('Presentación y orientaciones sectoriales'));
 if(PF)X.push(...PF.marcoConceptual(E,S));
 X.push(H2('Política sectorial'));X.push(...txt(ofe(P.textos.politica,1),'política sectorial'));
 X.push(H2('Alcance de la iniciativa'));X.push(...txt(P.textos.alcance,'alcance de la iniciativa'));
 if(PF){X.push(...PF.coherencia(E,S));if(TR)X.push(...TR.erdSeccion(E,S));X.push(...PF.marcoNormativo(E,S));X.push(...PF.clasificacionVial(E,S))}
 {const s31=typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P),cl=(Tp.claves||[]).filter(c=>!s31||!/\b(RS|RATE|SEREMI|IND|MDSF)\b/.test(c));if(cl.length){X.push(H2(s31?'Consideraciones de la metodología':'Consideraciones de la metodología y la RIS'));cl.forEach(c=>X.push(LI(c)))}}
 X.push(H2('Exigencias transversales'));
 X.push(P_((typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P)?'De acuerdo con la metodología general y el instructivo regional':'De acuerdo con las NIP y la RIS')+', la iniciativa incorpora la reducción del riesgo de desastres mediante la Metodología Complementaria para la evaluación de riesgo de desastres en proyectos de infraestructura pública, y el enfoque de género según las orientaciones del Ministerio de Desarrollo Social y Familia.'));
 X.push(PEND('análisis de amenazas del terreno (inundación, remoción en masa, tsunami u otras) y medidas de mitigación'));
 // 3. Objetivos
 X.push(H1('Objetivos'));X.push(H2('Objetivo general'));X.push(...txt(P.objetivos.general,'objetivo general'));
 X.push(H2('Objetivos específicos'));X.push(...LIS(P.objetivos.especificos,'objetivos específicos'));X.push(...FIG('objetivos'));
 // 4. Antecedentes comunales
 X.push(H1('Antecedentes comunales'));cap4(k=>FUG(k));
 if(S.tema==='salud'){const SA=typeof PerfilaSalud!=='undefined'?PerfilaSalud:(typeof require!=='undefined'?require('./salud.js'):null);if(SA&&X3&&X3.sal&&(X3.sal.ins||X3.sal.urg.length||X3.sal.ssi)){X.push(H1('Antecedentes sanitarios'));X.push(...SA.capitulo(E,X3,com));X.push(...SA.conectividad(E,P,X3,com));X.push(...TR_('epi'))}}
 // 5. Problema
 X.push(H1('Identificación del problema'));
 X.push(P.problema.central?P_([R('Problema central: ',{bold:true}),String(P.problema.central).trim().split(/\n\s*\n/)[0]]):PEND('problema central')); // como texto (md): limpia marcadores y markdown
 {const SX0=CE_SECT[Tp.sector]||{c:[],e:[]},SX1=ceSect(Tp,P),SX={c:SX1.c.concat(SX0.c),e:SX1.e.concat(SX0.e)},pobIng=X3&&X3.nivel&&X3.nivel.com.pobIng!=null?(X3.nivel.com.pobIng<1?pct(X3.nivel.com.pobIng):fmt1(X3.nivel.com.pobIng)+'%'):null;
  const Dce={com,u,C,fmt,pct,pobIng,cal:!!(CAL()&&CAL().solo(P))};
  const DT=(P.problema.det||{}),par=(line,tipoCE)=>{const l=line.trim();const dd=(DT[tipoCE]||[]).find(x=>PerfilaLimpio.mismaLinea(x.t,l));const lt=l.replace(/[.\s]+$/,'');if(dd)return P_([R(lt+'. ',{bold:true}),R(ofe(dd.d))]);let k=Object.keys(PROB).find(q=>PROB[q][tipoCE]===l);let t=k?ceTexto(k,tipoCE,Dce):'';
   if(!t){const m=SX[tipoCE].concat(CE_GEN[tipoCE]).find(x=>x[0]===l);if(m)t=m[1].replace(/\{com\}/g,com)}
   return t?P_([R(lt+'. ',{bold:true}),R(t)]):LI(l)};
  X.push(P_(`El problema central se origina en un conjunto de causas directas e indirectas y produce efectos sobre la población del área de influencia. A continuación se describe cada una con los antecedentes que la respaldan.`));
  X.push(P_([R('Causas',{bold:true})]));const cs=lines(P.problema.causas);if(cs.length)cs.forEach(l=>X.push(par(l,'c')));else X.push(PEND('causas'));
  X.push(P_([R('Efectos',{bold:true})]));const es=lines(P.problema.efectos);if(es.length)es.forEach(l=>X.push(par(l,'e')));else X.push(PEND('efectos'));}X.push(...FIG('arbol'));
 X.push(P_('El árbol de problemas ordena las causas que originan el problema central y los efectos que este produce sobre la población. A partir de él se construye el árbol de objetivos, que transforma en medios las causas que el proyecto puede modificar y en fines los efectos, y orienta la definición de las alternativas de solución.'));
 // 6. Población
 X.push(H1('Área de influencia y población objetivo'));
 X.push(H2('Área de estudio y de influencia'));X.push(...txt(num(S.pobComuna)>num(g.pobRef)*1.05?String(P.diag.influencia||'').replace(/La población de referencia es de/g,'La población afectada es de').replace(/(parte|% ) ?de la población de referencia/g,'$1 de la población afectada').replace(/%  de/g,'% de'):P.diag.influencia,'área de influencia (sectores, localidades o comunas que atiende el proyecto)'));X.push(...FIG('zona'));
 if(PF)X.push(...PF.poblacion(E,S,{crec:num(g.crec),base:num(g.base)||2026,H:C.H}));
 else{X.push(H2('Población de referencia, potencial y objetivo'));
 X.push(TB(['Población','Personas','Criterio'],[['Población afectada',num(g.pobRef)?fmt(num(g.pobRef)):'–','Habitantes del área de influencia (Censo 2024)'],['Población objetivo',num(g.pobObj)?fmt(num(g.pobObj)):'–','Población que el proyecto atenderá']],[3000,2000,3838],{num:false}));X.push(CAP('Población de referencia y objetivo','INE, Censo 2024 y elaboración propia'));
 if(!num(g.pobObj))X.push(PEND('población objetivo y su respaldo'));}
 if(PF)X.push(...PF.evolucion(E,Object.assign({},S,{H:C.H,crecUsada:num(g.crec),crecCensal:PerfilaCrec.esCensal(P,num(g.crec))})));if(TR){X.push(...TR.vulnSeccion(E,S));X.push(...TR.uvSeccion(E,S));X.push(...TR.evSeccion(E,S));X.push(...TR.fuentesSeccion(E,S))}
 X.push(H2('Proyección de la población objetivo'));
 X.push(P_(`La población objetivo se proyecta con una tasa de crecimiento anual de ${fmt2(num(g.crec))}%, ${PerfilaCrec.origen(P,num(g.crec))}, durante el horizonte de evaluación de ${C.H} años. Se usa el crecimiento geométrico, que supone una tasa constante sobre la población de cada año:`));
 X.push(P_([R('Pₜ = P₀ × (1 + r)ᵗ',{bold:true})],{al:AlignmentType.CENTER}));
 X.push(P_(`Donde P₀ es la población objetivo del año base (${fmt(num(g.pobObj))} personas en ${C.proy[0][0]}), r la tasa de crecimiento anual y t el año del horizonte. ${FTE()&&FTE().activa(P)?'El cálculo de la demanda y su fuente se detallan en la sección Demanda.':FTE()&&FTE().cobertura(P)&&coefDe(P)===1?'La demanda de cada año es la población objetivo proyectada, porque la unidad de medida de esta tipología es la población atendida.':`La demanda de cada año se obtiene multiplicando la población proyectada por el coeficiente de demanda ${DEP()&&DEP().activa(P)?'del estudio':'de la tipología'} (${fmt2(num(g.coef)||1)} ${u.replace(/ anuales?$/,'')} por persona al año).${DEP()&&DEP().frase(P)?' Su cálculo y sus fuentes se detallan en la sección Demanda.':['cesfam','cecosf','posta'].includes(g.tip)?'':num(g.coef)===(num(Tp.coef)||1)?' Este coeficiente es el valor de referencia de la tipología, adoptado como supuesto del estudio.':' Este coeficiente es un supuesto del estudio, definido por la unidad formuladora.'}`}`));
 const yrs=[];for(let t=1;t<=C.H;t++)yrs.push(t);
 if(C.sinDem){X.push(TB(['Año','t','Población objetivo'],[0].concat(yrs).map(t=>[String(C.proy[t][0]),String(t),fmt(C.proy[t][1])]),[2838,1500,4500]));X.push(CAP('Proyección de la población en el horizonte de evaluación','elaboración propia en base a INE, Censo 2024'))}else{
 X.push(TB(['Año','t','Población objetivo','Demanda ('+u+')'],[0].concat(yrs).map(t=>[String(C.proy[t][0]),String(t),fmt(C.proy[t][1]),fmt(C.proy[t][2])]),[1838,1000,3000,3000]));X.push(CAP('Proyección de población y demanda en el horizonte de evaluación','elaboración propia en base a INE, Censo 2024'));
 X.push(P_(`En el horizonte la población objetivo pasa de ${fmt(C.proy[0][1])} a ${fmt(C.proy[C.H][1])} personas, un ${num(C.proy[0][1])?pct(C.proy[C.H][1]/C.proy[0][1]-1):'–'} de aumento, y la demanda ${C.proy[0][2]===C.proy[C.H][2]?`se mantiene en ${fmt(C.proy[0][2])}`:`de ${fmt(C.proy[0][2])} a ${fmt(C.proy[C.H][2])}`} ${u}.`))}
 if(PF)X.push(...PF.beneficios(E,S));
 // 7. Oferta, demanda y déficit
 const QCw=CAL(),calW=!!(QCw&&QCw.frase(P));
 X.push(H1('Oferta, demanda y déficit'));
 // Último seguro antes del Word: la oferta no niega recintos del catastro y la demanda escrita es la de las tablas (lo corregido queda en la hoja de revisión).
 const TXw=typeof window!=='undefined'&&window.PerfilaTxt,CFw=TXw&&TXw.corregirCifrasDemanda?cifrasDemanda(P,C):null,fixW=(k,t)=>{let x=String(t||'');if(!TXw||!x.trim())return x;if(k==='ofertaDesc'&&TXw.corregirOfertaCatastro){const r=TXw.corregirOfertaCatastro(x,recintosCat(P),CFw&&CFw.unidad);if(r.cambio){x=r.texto;(P.revNotas=P.revNotas||{})['g.ofertaDesc']=['Oferta actual: se reemplazó "no se identifican recintos" por los recintos del catastro.']}}
  if(C.oferta){const y=ofe(x,k==='ofertaDesc');if(y!==x){x=y;(P.revNotas=P.revNotas||{})['g.'+k]=['Oferta efectiva: se igualó a la cifra calculada desde el catastro.']}}
  if(CFw){const r=TXw.corregirCifrasDemanda(x,CFw,CFw.unidad);if(r.cambios.length){x=r.texto;(P.revNotas=P.revNotas||{})['g.'+k]=r.cambios.map(c=>'Cifra corregida: '+c)}}return x};
 const ofW=fixW('ofertaDesc',g.ofertaDesc),frO=C.oferta?PerfilaOferta.frase(C.oferta):'',frC=C.oferta?PerfilaOferta.fraseCero(C.oferta):'',
  // Si el texto ya explica que la capacidad de los recintos no está cuantificada, el párrafo automático solo agrega la cifra del balance.
  yaCero=!frO&&(!!frC&&ofW.includes(frC)||/sin oferta cuantificada|capacidad[^.]{0,60}(?:no|sin)[^.]{0,40}cuantificad/i.test(ofW));
 X.push(H2('Oferta actual'));X.push(...txt(ofW,'descripción de la oferta actual (infraestructura existente, capacidad y estado)'));
 const apsRed=(()=>{const AP=typeof PerfilaAPS!=='undefined'?PerfilaAPS:(typeof require!=='undefined'?require('./aps.js'):null);return AP&&AP.es(P)&&g.tip==='cesfam'})();
 if(!apsRed){// Mismo catastro que el área de influencia y la localización: existencia física ≠ capacidad efectiva cuantificada.
  const TRo=typeof PerfilaTerr!=='undefined'?PerfilaTerr:null,cco=TRo&&TRo.catConteo&&((P.ev||{}).cat||[]).length?TRo.catConteo(recintosCat(P),K):null,ua=`${u}${/anual|metros|luminarias|hect[aá]reas|viviendas|arranques|plazas|habitantes|por d[ií]a|diarios/.test(u)?'':' al año'}`;
  // El recinto que se interviene no está en la tabla: se dice, para que el analista no lo eche de menos.
  const mioW=K.catProy&&K.catProy.n&&frO?` El recinto que interviene el proyecto (${K.catProy.n}) no se incluye en esa tabla, que reúne los demás recintos del entorno.`:'';
  X.push(P_(cco&&cco.total&&yaCero&&/\d+\s+recintos?/i.test(ofW)?`Por lo anterior, la oferta efectiva cuantificada para el balance es de ${fmt(C.of)} ${ua}${C.of>0?', según la capacidad informada por el formulador':''}.`:cco&&cco.total?`${frO&&ofW.includes(TRo.catFrase(cco).replace(/^el catastro registra /,''))?'':`Según el catastro, ${TRo.catFrase(cco).replace(/^el catastro registra /,'existen ')}. `}${frO?`La existencia física de un recinto no equivale por sí sola a oferta disponible: solo se considera la capacidad cuantificada recinto por recinto, que se presenta en la tabla siguiente.${mioW}${ofW.includes(frO)?'':' '+frO}`:`Su existencia física no equivale a oferta disponible: mientras su capacidad y su estado no se verifiquen con fichas de terreno, la oferta efectiva cuantificada para el balance es de ${fmt(C.of)} ${ua}${C.of>0?', según la capacidad informada por el formulador':''}.${frC&&!ofW.includes(frC)?' '+frC:''}`}`:`La capacidad actual se estima en ${fmt(C.of)} ${ua}.`));if(/^(salud|educacion)$/.test(S.tema||''))X.push(...FIG('oferta'))} // el mapa de salud y educación solo es oferta del mismo servicio en esas tipologías; en el resto el catastro ya va en el área de influencia
 if(!apsRed)X.push(...tablaOferta(E,C.oferta,u));
 X.push(...TR_('exist'));
 X.push(H2('Demanda'));X.push(...txt(fixW('demandaDesc',g.demandaDesc),'método de estimación de la demanda'));
 {const D=DEP(),fr=fraseDem(P);if(C.sinDem)X.push(PEND('demanda anual en '+u+' y su fuente'));if(fr){if(!yaExplica(g.demandaDesc,fr))X.push(P_(fr));
  if(g.dep&&D.activa(P)&&g.dep.modo==='org'){X.push(TB(['Organización','Personas','Veces por semana','Horas por vez','Horas de uso al año','Respaldo'],D.filas(P).map(r=>[r[0]||'Por identificar',fmt(num(r[1])),D.dec(r[2]),D.dec(r[3]),fmt(num(r[1])*num(r[2])*num(r[3])*num(g.dep.sem)),r[4]||'Por adjuntar']).concat([['Total',fmt(D.filas(P).reduce((a,r)=>a+num(r[1]),0)),'','',fmt(D.anualOrg(P)),'']]),[2438,1100,1200,1100,1400,1600],{izq:[5]}));X.push(CAP('Demanda de las organizaciones deportivas del área de influencia','elaboración propia en base a la información de las organizaciones'))}}}
 if(!apsRed&&!C.sinDem){
 X.push(H2(QCw&&QCw.activa(P)?'Déficit de cantidad':'Déficit'));
 X.push(P_(`En el primer año del horizonte la demanda alcanza ${fmt(C.dem1)} ${u}, frente a una oferta de ${fmt(C.of)}, lo que representa un ${C.def1>0?'déficit':'superávit'} de ${fmt(Math.abs(C.def1))} ${u}.`));
 X.push(P_(`La oferta se mantiene constante en la situación sin proyecto, porque no hay inversiones comprometidas que la aumenten en el área de influencia. ${!C.crecDem?'Como la demanda tampoco cambia, el balance es el mismo todos los años':C.def1>0?'Por eso el déficit crece al mismo ritmo que la demanda':'Por eso la holgura cambia solo con la demanda'}, como muestra la tabla siguiente.`));
 X.push(TB(['Año','Demanda ('+u+')','Oferta ('+u+')','Déficit ('+u+')','Cobertura'],yrs.map(t=>[String(C.proy[t][0]),fmt(C.proy[t][2]),fmt(C.of),fmt(C.proy[t][2]-C.of),C.proy[t][2]?pct(Math.min(1,C.of/C.proy[t][2])):'–']),[1638,1800,1800,1800,1800]));X.push(CAP('Balance oferta-demanda actual y proyectado','elaboración propia'));
 if(C.proy[C.H]&&C.proy[C.H][2]&&C.proy[C.H][2]<=C.of)X.push(P_(`Al final del horizonte (${C.proy[C.H][0]}) la oferta cuantificada sigue cubriendo la demanda proyectada, con una holgura de ${fmt(C.of-C.proy[C.H][2])} ${u}. ${calW?'La iniciativa no se sustenta en un déficit de cantidad, sino en el déficit de calidad que se describe a continuación.':'Con estos antecedentes la iniciativa no se sustenta en un déficit de cantidad.'}${!calW&&DEP()&&DEP().es(P)?' La Metodología de Infraestructura Deportiva del MDSF (2016) admite expresar el déficit en términos cualitativos, como deficiencias en la calidad o incumplimiento de normativas, criterio que se considera para fundamentar la iniciativa.':''}`));
 else if(C.proy[C.H])X.push(P_(`Al final del horizonte (${C.proy[C.H][0]}) el déficit alcanza ${fmt(Math.max(0,C.proy[C.H][2]-C.of))} ${u}${C.proy[C.H][2]?(C.of>0?', y la oferta actual cubre solo el '+pct(Math.min(1,C.of/C.proy[C.H][2]))+' de la demanda':''):''}. ${QCw&&QCw.solo(P)?'La solución propuesta no aumenta la capacidad: se dimensiona por el déficit de calidad que se describe a continuación.':'Este déficit es el que dimensiona la solución propuesta.'}`));
 }
 if(calW)X.push(...QCw.word(E,P));
 // 8. Alternativas
 {const AP=typeof PerfilaAPS!=='undefined'?PerfilaAPS:(typeof require!=='undefined'?require('./aps.js'):null);if(AP&&AP.es(P))X.push(...AP.word(E,P,X3,com))}
 X.push(H1('Alternativas de solución'));
 if(PF){X.push(...PF.optimizacion(E,Object.assign({},S,{titOpt:'Situación base optimizada'})));if(g.situacionBase&&g.situacionBase.trim()&&g.situacionBase.trim()!==SB_DEF)X.push(...txt(ofe(g.situacionBase),''))}
 else{X.push(H2('Situación base optimizada'));X.push(...txt(ofe(g.situacionBase),'situación base optimizada'))}
 X.push(H2('Alternativas analizadas'));
 X.push(TB(['Alternativa','Descripción','Inversión $'],g.alts.map((a,i)=>[a.nombre||'Alternativa '+(i+1),(CH?CH.descCorta(a.desc,P,i):a.desc)||'–',fmt(C.alts[i].invM)]),[1800,5038,2000],{num:false}));X.push(CAP('Alternativas de solución','elaboración propia'));
 X.push(H2('Localización y terreno'));X.push(...txt(g.terreno,'terreno: propiedad, superficie, rol y factibilidades de servicios'));if(PM)X.push(...PM.tablaWord(E,P,'Localización y situación de los terrenos'));X.push(...FIG('ubic'));if(FOTOS)X.push(...FOTOS());if(PF&&PF.terrenoReq)X.push(...PF.terrenoReq(E,S));
 X.push(...TR_(['sitio','pma'].concat(C.best===0?['eq']:[],['norma'])));
 // 9. Evaluación social
 X.push(H1('Evaluación social'));
 X.push(H2('Precios sociales'));
 X.push(P_('Los costos se expresan a precios sociales con la estructura de la planilla de conversión a precios sociales (PCPS) del MDSF y los parámetros 2026: cada partida de inversión se lleva a valor sin IVA, se separa en materiales y mano de obra, los materiales en nacionales e importados y los nacionales en transables y no transables. Los bienes transables e importados se corrigen por el factor de tipo de cambio y el arancel; la mano de obra, por sus factores según calificación. Los costos de operación se expresan sin IVA y la mano de obra calificada se corrige con el factor 0,97.'));
 X.push(TB(['Parámetro','Valor'],[['Tasa social de descuento','5,5%'],['Factor de tipo de cambio','1,00'],['Arancel medio','0,71%'],['IVA','19%'],['Mano de obra no calificada / semicalificada / calificada','0,91 / 0,95 / 0,97'],['Factor social obras civiles',fmt2(FSOC.obra)],['Factor social equipamiento',fmt2(FSOC.eqm)],['Factor social equipos',fmt2(FSOC.eq)],['Factor mano de obra calificada','0,97'],['Factor de recuperación de capital ('+C.H+' años)',String(C.frc.toFixed(5)).replace('.',',')]],[5838,3000]));X.push(CAP('Parámetros sociales','MDSF, precios sociales 2026 y estructura de la planilla PCPS'));
 X.push(H2('Costos de inversión y de operación por alternativa'));
 const aw=Math.floor(4400/g.alts.length),cws=[W-aw*g.alts.length].concat(Array(g.alts.length).fill(aw)),rr=(n,f)=>[n].concat(C.alts.map(f));
 X.push(TB(['Ítem ($)'].concat(g.alts.map(a=>a.nombre)),[rr('Inversión a precios de mercado',a=>fmt(a.invM)),rr('Inversión a precios sociales',a=>fmt(a.invS)),rr('Operación y mantención anual (mercado)',a=>fmt(a.coM)),rr('Operación y mantención anual (social)',a=>fmt(a.coS)),rr('Valor residual al final del horizonte',a=>fmt(a.vr))],cws));X.push(CAP('Costos por alternativa','elaboración propia'));
 if(A&&A.invM){const f4=n=>n.toFixed(4).replace('.',',');X.push(H2('Conversión a precios sociales de '+an.nombre));
  X.push(P_(`Los costos a precios de mercado se transforman a precios sociales con los factores de la planilla de precios sociales 2026 del Ministerio de Desarrollo Social y Familia. Los factores de inversión descuentan el IVA (19%) y corrigen el valor de la mano de obra y de los bienes transables según su costo de oportunidad para el país; la mano de obra de operación se corrige con el factor 0,97 de mano de obra calificada, y los bienes y servicios se expresan sin IVA.`));
  const iv=[['Obras civiles',A.inv.obra,FSOC.obra],['Equipamiento',A.inv.eqm,FSOC.eqm],['Equipos',A.inv.eq,FSOC.eq],['Consultorías, gastos administrativos y otros',A.inv.otros,FSOC.otros],['Terreno',A.inv.ter,1]].filter(r=>r[1]);
  X.push(TB(['Partida de inversión','Precio de mercado $','Factor','Precio social $'],iv.map(r=>[r[0],fmt(r[1]),f4(r[2]),fmt(r[1]*r[2])]).concat([bold(['Total inversión',fmt(A.invM),f4(A.invS/A.invM),fmt(A.invS)])]),[3838,1900,1100,2000]));X.push(CAP('Conversión de la inversión a precios sociales','elaboración propia en base a MDSF, precios sociales 2026'));
  const dets=['obra','eqm','eq'].filter(k=>A.inv[k]).map(k=>pcpsDet(k,A.inv[k]));
  if(dets.length){X.push(P_('El detalle de la conversión de cada partida sigue la estructura de la planilla PCPS del MDSF. Los porcentajes de materiales, mano de obra, origen nacional o importado y transabilidad son los de referencia de la planilla para cada tipo de partida.'));
   const rows=[];dets.forEach(d=>{rows.push(bold([d.nom+' (sin IVA: $'+fmt(d.sin)+')','','','']));d.filas.forEach(r=>rows.push([r[0],fmt(r[1]),f4(r[2]),fmt(r[1]*r[2])]));rows.push(bold(['Total '+low(d.nom)+' a precio social',fmt(d.sin),f4(d.soc/d.sin),fmt(d.soc)]))});
   X.push(TB(['Componente','Precio privado sin IVA $','Factor','Precio social $'],rows,[3838,1900,1100,2000]));X.push(CAP('Desglose de la conversión de la inversión a precios sociales','elaboración propia con la estructura de la planilla PCPS del MDSF y parámetros 2026'));
   X.push(TB(['Partida','% materiales','% nacional','% transable','Mano de obra (NC / SC / C)'],dets.map(d=>[d.nom,pct(d.E.mat,0),pct(d.E.nac,0),pct(d.E.tr,0),PCPS.cat[d.E.cat].join(' / ')+' %']),[2638,1300,1300,1300,2300]));X.push(CAP('Estructura de costos usada en la conversión','planilla PCPS del MDSF, valores de referencia'))}
  const op=[['Remuneraciones del personal',num(an.pers),0.97],['Bienes y servicios',num(an.bys),1/1.19],['Mantención',num(an.mant),1/1.19]].filter(r=>r[1]);
  if(op.length){X.push(TB(['Costo anual de operación y mantención','Precio de mercado $','Factor','Precio social $'],op.map(r=>[r[0],fmt(r[1]),f4(r[2]),fmt(r[1]*r[2])]).concat([bold(['Total anual',fmt(A.coM),f4(A.coS/(A.coM||1)),fmt(A.coS)])]),[3838,1900,1100,2000]));X.push(CAP('Conversión de los costos anuales a precios sociales','elaboración propia en base a MDSF, precios sociales 2026'))}
  X.push(P_(`A precios sociales la inversión equivale al ${pct(A.invS/A.invM)} de su valor de mercado${A.coM?' y los costos anuales al '+pct(A.coS/A.coM):''}. Estos valores son los que se usan en el flujo y en los indicadores.`))}
 X.push(H2('Indicadores'));
 if(PF)X.push(...PF.indicadores(E,cb));
 if(cb){X.push(P_([R('VAN = −I₀ + Σ (Bₜ − Cₜ) / (1 + r)ᵗ + VR / (1 + r)ⁿ',{bold:true})],{al:AlignmentType.CENTER}));
  X.push(TB(['Indicador'].concat(g.alts.map(a=>a.nombre)),[rr('Beneficio anual año 1 ($)',(a,i)=>fmt(num(g.alts[i].ben))),rr('VAN social ($)',a=>fmt(a.van)),rr('TIR social',a=>a.tir==null?'–':pct(a.tir))],cws));X.push(CAP('Indicadores de rentabilidad social','elaboración propia'));
  X.push(P_(A&&A.invM?`La alternativa de mayor VAN social es ${an.nombre}, con un VAN de ${$(A.van)}`+(A.tir!=null?` y una TIR de ${pct(A.tir)}`:'')+`. ${A.van>=0?'Como el VAN es mayor o igual a cero, el proyecto es socialmente rentable.':'Como el VAN es negativo, con los antecedentes actuales el proyecto no resulta socialmente rentable.'}`:'[Completar: inversión y beneficios de las alternativas]'));}
 else{X.push(P_([R('VAC = I₀ + Σ Cₜ / (1 + r)ᵗ − VR / (1 + r)ⁿ        CAE = VAC × r(1 + r)ⁿ / ((1 + r)ⁿ − 1)',{bold:true})],{al:AlignmentType.CENTER}));
  X.push(TB(['Indicador'].concat(g.alts.map(a=>a.nombre)),[rr('VAC ($)',a=>fmt(a.vac)),rr('CAE ($)',a=>fmt(a.cae)),...(C.sinDem?[]:[rr('Demanda promedio ('+u+')',()=>fmt(C.demAvg)),rr(indNom+' ($)',a=>fmt(a.ind))])],cws));X.push(CAP('Indicadores de costo-eficiencia','elaboración propia'));
  X.push(P_(A&&A.invM?C.sinDem?`La alternativa de menor costo anual equivalente es ${an.nombre}, con un CAE de ${$(A.cae)}.`:`La alternativa de menor costo por unidad de demanda es ${an.nombre}, con un CAE de ${$(A.cae)} y un indicador de ${$(A.ind)} por ${u.replace(/s\b/g,'').replace(/ anuales?$/,'')} al año.`:'[Completar: inversión y costos de las alternativas]'));}
 {const AG=(typeof PerfilaAg!=='undefined'?PerfilaAg:null);const aj=String(g.altJust||'').trim()||(AG&&AG.altJustGen?AG.altJustGen(P):'');if(aj){X.push(H2('Fundamento de la elección entre alternativas'));(CH?CH.altBreve(ofe(aj)):ofe(aj)).split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean).forEach(x=>X.push(P_(x)))}}
 {const AP=typeof PerfilaAPS!=='undefined'?PerfilaAPS:(typeof require!=='undefined'?require('./aps.js'):null);if(AP&&AP.es(P))X.push(...AP.wordCEA(E,P,C,X3))}
 if(A&&A.invM){X.push(H2('Flujo de la alternativa seleccionada'));
  X.push(P_(`La tabla muestra el flujo a precios sociales de ${an.nombre} en cada año del horizonte, con el factor de descuento 1/(1 + r)ᵗ a la tasa social de 5,5% y el flujo actualizado. La suma de los flujos actualizados es el ${cb?'VAN':'VAC'} de la alternativa.`));
  const fl=A.flujo;
  const rows=[[String(C.proy[0][0]),'0',...(cb?['0']:[]),fmt(A.invS),'0','0',fmt(cb?-A.invS:A.invS),'1,00000',fmt(cb?-A.invS:A.invS)]].concat(fl.map((x,i)=>{const net=cb?x[4]:x[2]-x[3];return [String(x[0]),String(i+1),...(cb?[fmt(x[1])]:[]),'0',fmt(x[2]),fmt(x[3]),fmt(net),String(x[5].toFixed(5)).replace('.',','),fmt(net*x[5])]}));
  rows.push(bold(['Total','',...(cb?['']:[]),'','','','',cb?'VAN':'VAC',fmt(cb?A.van:A.vac)]));
  X.push(TB(['Año','t'].concat(cb?['Beneficios $']:[]).concat(['Inversión $','Costos O&M y reinversión $','Valor residual $','Flujo neto $','Factor','Flujo actualizado $']),rows,cb?[650,500,1200,1250,1200,1050,1100,750,1138]:[700,520,1450,1450,1250,1400,850,1218]));X.push(CAP('Flujo social de '+an.nombre,'elaboración propia, precios sociales 2026'));
  // sensibilidad
  X.push(H2('Análisis de sensibilidad'));
  X.push(P_(`Se mide cómo cambia el indicador de la alternativa seleccionada si la inversión, los costos de operación o la demanda difieren de lo estimado en ±10% y ±20%, y si la selección de la alternativa se mantiene.`));
  const vs=[-0.2,-0.1,0.1,0.2],esc=[['Inversión',v=>[1+v,1,1]],['Costos de operación y mantención',v=>[1,1+v,1]],...(C.sinDem&&!cb?[]:[[cb?'Beneficios':'Demanda',v=>[1,1,1+v]]])];
  const ind=o=>cb?o.van:o.ind==null?o.cae:o.ind,mejor=m=>{let b=-1,bv=null;C.alts.forEach((a,i)=>{if(!a.invM)return;const o=a.ev(...m),v=ind(o);if(bv==null||(cb?v>bv:v<bv)){bv=v;b=i}});return b};
  const srows=[];let cambia=[];esc.forEach(([n,f])=>vs.forEach(v=>{const m=f(v),o=A.ev(...m),b=mejor(m);if(b!==C.best)cambia.push(n+' '+(v>0?'+':'')+Math.round(v*100)+'%');srows.push([n,(v>0?'+':'')+Math.round(v*100)+'%',fmt(cb?o.van:o.cae),cb?(o.van>=0?'Rentable':'No rentable'):fmt(o.ind),(g.alts[b]||{}).nombre||'–'])}));
  X.push(TB(['Variable','Variación',cb?'VAN social $':'CAE $',cb?'Resultado':'Indicador $','Alternativa elegida'],srows,[2400,1100,1900,1700,1738],{num:false}));X.push(CAP('Sensibilidad del indicador de '+an.nombre,'elaboración propia'));
  if(cb){const v0=A.van,v1=A.ev(1.1,1,1).van,b1=A.ev(1,1,0.9).van,ci=(v0-v1)?v0/(v0-v1)*10:null,cbn=(v0-b1)?v0/(v0-b1)*10:null;
   X.push(P_(`El VAN social se hace cero si la inversión sube ${ci!=null&&ci>0?fmt2(ci)+'%':'(no aplica)'} o si los beneficios bajan ${cbn!=null&&cbn>0?fmt2(cbn)+'%':'(no aplica)'}. ${ci!=null&&ci>20?'Ese margen es amplio, por lo que la rentabilidad del proyecto es robusta frente a errores razonables de estimación.':'El margen es acotado, por lo que conviene respaldar bien el presupuesto y la estimación de beneficios.'}`))}
  else X.push(P_(cambia.length?`La selección cambia en los escenarios ${cambia.join(', ')}. En esos casos conviene revisar el presupuesto y los costos de la alternativa seleccionada.`:`En todos los escenarios ${an.nombre} se mantiene como la alternativa de menor costo por unidad de demanda, por lo que la selección es robusta.`));}
 if(PF&&A&&A.invM)X.push(...PF.justificacion(E,S));
 // 10. Presupuesto y cronograma
 X.push(H1('Presupuesto y cronograma'));
 X.push(H2('Presupuesto de la alternativa seleccionada'));
 if(A&&A.invM){X.push(TB(['Ítem','Monto $','%'],[['Obras civiles',A.inv.obra,'obra'],['Equipamiento',A.inv.eqm,'eqm'],['Equipos',A.inv.eq,'eq'],['Consultorías, gastos administrativos y otros',A.inv.otros,'otros'],['Terreno',A.inv.ter]].filter(r=>r[1]).map(r=>[mR(r[2],r[0]),fmt(r[1]),pct(r[1]/A.invM)]).concat([bold(['Total',fmt(A.invM),'100,0%'])]),[4838,2500,1500]));X.push(CAP('Presupuesto de inversión','elaboración propia, valores con IVA'));}
 else X.push(PEND('presupuesto por asignación'));
 if(C.best===0)X.push(...TR_(['obra','cons']));
 {const PA=(g.partidas||[]).filter(r=>num(r[2])>0),tp=PA.reduce((a,r)=>a+num(r[2]),0);if(PA.length&&tp){const CN={obras_civiles:'Obras civiles',equipamiento:'Equipamiento',equipos:'Equipos',asesorias:'Consultorías',gastos_administrativos:'Gastos administrativos',otros:'Otros'};
  X.push(P_('El presupuesto por partida de la alternativa seleccionada, con gastos generales, utilidades e IVA incluidos en cada monto, es el siguiente:'));
  X.push(TB(['Partida','Categoría','Monto $','%'],PA.map(r=>[String(r[0]),CN[r[1]]||String(r[1]||''),fmt(num(r[2])),pct(num(r[2])/tp)]).concat([bold(['Total','',fmt(tp),'100,0%'])]),[3838,2000,1700,1300],{izq:[1]}));X.push(CAP('Presupuesto por partida','elaboración propia, valores con IVA'));if(PM)X.push(...PM.tablaInversion(E,P,C));
  if(RESUMEN){X.push(TB(['Resumen','Monto $'],RESUMEN(tp,g.gg),[5838,3000]));X.push(CAP('Resumen del presupuesto','elaboración propia'))}}}
 X.push(H2('Carta Gantt'));ganttT(A&&A.invM);
 // 11. Operación
 X.push(H1('Operación y sostenibilidad'));
 X.push(H2('Costos anuales de operación y mantención'));
 if(A&&A.coM){X.push(TB(['Ítem','Costo anual $'],[[mR('pers','Recursos humanos'),fmt(num(an.pers))],[mR('bys','Bienes y servicios de consumo'),fmt(num(an.bys))],[mR('mant','Mantención'),fmt(num(an.mant))],bold(['Total',fmt(A.coM)])],[5838,3000]));X.push(CAP('Costos de operación y mantención','elaboración propia'));}
 else X.push(PEND('costos anuales de operación y mantención'));
 {const AP=typeof PerfilaAPS!=='undefined'?PerfilaAPS:(typeof require!=='undefined'?require('./aps.js'):null);if(AP&&AP.es(P))X.push(...AP.wordSust(E,P,C,X3))}
 if(C.best===0)X.push(...TR_(['dot','mant']));
 X.push(H2('Modelo de gestión'));X.push(...txt(g.gestion,'modelo de gestión: quién opera, horarios, dotación y tarifas si corresponde'));
 X.push(H2('Financiamiento de la operación'));X.push(...txt(g.finOp,'institución que financia la operación y mantención, y respaldo del compromiso'));
 if(PF&&PF.climaSeccion){S.clima=CH?CH.clima(an&&an.desc):'';X.push(...PF.climaSeccion(E,S))}
 // Resumen de la alternativa seleccionada (observación MDSF: El Volcán, 2026)
 X.push(H1('Resumen de la alternativa seleccionada'));
 if(A&&an){X.push(P_(`La alternativa recomendada es ${an.nombre}. El cuadro resume lo que el analista revisa para emitir el resultado: población objetivo, impacto en el déficit, costos e indicadores.`));
  const rs=[['Alternativa',an.nombre||''],['Descripción',(CH?CH.descCorta(an.desc,P,C.best):cortaOr(an.desc,600))||'[Completar: descripción acotada]'],['Población objetivo (usuarios de la alternativa)',fmt(num(g.pobObj))+' personas'],...(C.sinDem?[]:[['Demanda año 1',fmt(C.dem1)+' '+u]]),['Oferta actual',fmt(C.of)+' '+u+(C.oferta&&C.oferta.estimada?' (estimación referencial)':'')],...(C.sinDem?[]:[['Déficit año 1',fmt(Math.max(0,C.def1))+' '+u]]),...(calW?[['Déficit de calidad',QCw.aspectos(P).replace(/^./,c=>c.toUpperCase())]]:[]),['Inversión total (precios de mercado)',$(A.invM)],['Costo anual de operación y mantención',$(A.coM)]];
  if(cb){rs.push(['VAN social',$(A.van)]);rs.push(['TIR social',A.tir==null?'–':pct(A.tir)])}else{rs.push(['Costo anual equivalente (CAE)',$(A.cae)]);if(!C.sinDem)rs.push([indNom,$(A.ind)])}
  X.push(TB(['Concepto','Valor'],rs,[3800,5038],{num:false}));X.push(CAP('Resumen de la alternativa seleccionada','elaboración propia'));
  X.push(PEND('planta general de la alternativa, población postergada (demanda que la alternativa no alcanza a cubrir) y cronograma físico y de inversión firmados y coherentes con la ficha IDI'))}
 else X.push(PEND('resumen de la alternativa seleccionada'));
 // Los antecedentes RIS no van en el preinversional: se entregan aparte y quedan en la hoja de revisión interna.
 // Conclusiones
 if(PF&&PF.postulacionSNI){X.push(...PF.postulacionSNI(E,S));X.push(...PF.tdrDiseno(E,S));X.push(...PF.involucrados(E,S))}
 X.push(H1('Conclusiones'));
 {const TXc=typeof window!=='undefined'&&window.PerfilaTxt,pc=String(P.problema.central||'').trim(),ed=(P.edit||{})['problema.centralCorto']&&String(P.problema.centralCorto||'').trim();
  const res=(ed||(TXc?TXc.resumirNodo(pc,40):pc.split(/(?<=\.)\s/)[0])||'una oferta insuficiente del servicio').replace(/\.$/,'');
  // Cierre breve: problema (frase corta, nunca el párrafo entero), población objetivo, demanda y déficit del año 1.
  // "es que …" si el problema es una oración con verbo ("Los vecinos tienen…"); "es …" si es un sintagma nominal.
  const LP=LIMP(),frP=LP?LP.esProblema(res):'es '+low(res);
  X.push(P_(`El problema que aborda el estudio en la comuna de ${com} ${frP}.${num(g.pobObj)&&frP.includes(fmt(num(g.pobObj)))?'':` Afecta a ${num(g.pobObj)?fmt(num(g.pobObj))+' personas de la población objetivo':'la población objetivo'}${g.lugar?' de '+g.lugar:''}.`}${C.sinDem?'':` La demanda del primer año alcanza ${fmt(C.dem1)} ${u}, con una oferta actual de ${fmt(C.of)} ${u}${C.oferta&&C.oferta.estimada?', estimada en forma referencial y sujeta a verificación en terreno':''}, lo que deja un ${C.def1>0?'déficit':'superávit'} de ${fmt(Math.abs(C.def1))} ${u}.`}${calW?` ${QCw.solo(P)?'La iniciativa se justifica por la calidad de lo que existe':'A ello se suma un déficit de calidad'}: ${QCw.aspectos(P)} no ${QCw.filas(P).length>1?'alcanzan':'alcanza'} el nivel exigido.`:''}`))}
 if(A&&A.invM)X.push(P_(cb?`Se analizaron ${g.alts.length} alternativas con enfoque costo-beneficio. La alternativa recomendada es ${an.nombre}, con una inversión de ${$(A.invM)} y un VAN social de ${$(A.van)}.`:`Se analizaron ${g.alts.length} alternativas con enfoque costo-eficiencia. La alternativa recomendada es ${an.nombre}, con una inversión de ${$(A.invM)}, un CAE de ${$(A.cae)}${C.sinDem?'':` y un ${(()=>{const AP=typeof PerfilaAPS!=='undefined'?PerfilaAPS:null;const ce=AP&&AP.es(P)?(AP.cea(P,C,X3)||[])[C.best]:null;return ce?'costo equivalente por atención de '+$(ce.ceaCon)+' (incluido el costo de los usuarios)':indNom+' de '+$(A.ind)})()}`}.`));
 X.push(P_(typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P)?`Por tratarse de un proyecto menor a 5.000 UTM, exento del informe del Ministerio de Desarrollo Social y Familia, se solicita al Gobierno Regional su revisión técnica y su declaración de admisibilidad para financiar la etapa de ${etapaNom(g.etapa).toLowerCase()} con cargo al Subtítulo 31.`:`Con los antecedentes que exige la RIS 2026, ordenados en la carpeta digital del BIP, se solicita la recomendación técnico-económica (RS) para la etapa de ${etapaNom(g.etapa).toLowerCase()}.`));


 // fundamentación comunal neutral (no sectorial)
 function FUG(k){const out=[],X=X3;if(!X)return out;const N=X.nivel||{},C3=X.com,Rg=X.reg;
  const cmp=(a,b,t=0.05)=>!b?'':a>b*(1+t)?'superior al':a<b*(1-t)?'inferior al':'',margen=(v,r)=>typeof PerfilaCoh!=='undefined'&&PerfilaCoh.enMargen(v,r);
  if(k==='loc'&&X.km2&&N.reg&&N.reg.km2){const dR=N.reg.pob/N.reg.km2;out.push(P_(`La densidad comunal es ${cmp(X.dens,dR)||'similar al'} promedio regional (${fmt1(dR)} habitantes por km²). ${X.dens>2000?'Es un territorio urbano denso, donde la localización del proyecto debe privilegiar la cercanía a la población y al transporte público.':X.dens>100?'La comuna combina áreas urbanas consolidadas con sectores de menor densidad, por lo que la localización debe privilegiar la accesibilidad desde los principales ejes.':'Es un territorio extenso y de baja densidad, donde la distancia y el tiempo de traslado son determinantes para el acceso al servicio.'}`))}
  if(k==='pobreza'&&X.pobz&&X.pobz.ing&&N.reg)out.push(P_(`La pobreza por ingresos de ${com} (${fmt1(X.pobz.ing[1])}%) es ${margen(X.pobz.ing,N.reg.pobIng)?'similar al':cmp(X.pobz.ing[1],N.reg.pobIng,0.1)||'similar al'} promedio regional (${fmt1(N.reg.pobIng)}%)${margen(X.pobz.ing,N.reg.pobIng)?', porque la diferencia está dentro del margen de la estimación':''}. La población en situación de pobreza depende en mayor medida de los servicios públicos, lo que ${!margen(X.pobz.ing,N.reg.pobIng)&&cmp(X.pobz.ing[1],N.reg.pobIng,0.1)==='superior al'?'refuerza la pertinencia de una inversión pública en el territorio':'se considera al localizar y focalizar el proyecto'}.`));
  if(k==='urbano'&&X.perm&&X.perm.length){const h=X.c0.hog||0;out.push(P_(`Las viviendas autorizadas en el período ${PerfilaCoh.permisos(X.perm,h,{t:'aumentará la población del área de influencia y la demanda del servicio'})}.`))}
  if(k==='municipio'){const F=N.com&&N.com.fin;if(F&&F.ing)out.push(P_(`La dependencia del Fondo Común Municipal (${fmt1(F.fcm/F.ing*100)}% de los ingresos) ${F.fcm/F.ing>0.5?'es alta, lo que limita la capacidad municipal para financiar la operación y obliga a precisar el compromiso de financiamiento':'es moderada, lo que indica capacidad para complementar el financiamiento de la operación'}.`))}
  return out}
}
function mkFUG(E){const {P_,X3,com}=E;
 function FUG(k){const out=[],X=X3;if(!X)return out;const N=X.nivel||{},C3=X.com,Rg=X.reg;
  const cmp=(a,b,t=0.05)=>!b?'':a>b*(1+t)?'superior al':a<b*(1-t)?'inferior al':'',margen=(v,r)=>typeof PerfilaCoh!=='undefined'&&PerfilaCoh.enMargen(v,r);
  if(k==='loc'&&X.km2&&N.reg&&N.reg.km2){const dR=N.reg.pob/N.reg.km2;out.push(P_(`La densidad comunal es ${cmp(X.dens,dR)||'similar al'} promedio regional (${fmt1(dR)} habitantes por km²). ${X.dens>2000?'Es un territorio urbano denso, donde la localización del proyecto debe privilegiar la cercanía a la población y al transporte público.':X.dens>100?'La comuna combina áreas urbanas consolidadas con sectores de menor densidad, por lo que la localización debe privilegiar la accesibilidad desde los principales ejes.':'Es un territorio extenso y de baja densidad, donde la distancia y el tiempo de traslado son determinantes para el acceso al servicio.'}`))}
  if(k==='pobreza'&&X.pobz&&X.pobz.ing&&N.reg)out.push(P_(`La pobreza por ingresos de ${com} (${fmt1(X.pobz.ing[1])}%) es ${margen(X.pobz.ing,N.reg.pobIng)?'similar al':cmp(X.pobz.ing[1],N.reg.pobIng,0.1)||'similar al'} promedio regional (${fmt1(N.reg.pobIng)}%)${margen(X.pobz.ing,N.reg.pobIng)?', porque la diferencia está dentro del margen de la estimación':''}. La población en situación de pobreza depende en mayor medida de los servicios públicos, lo que ${!margen(X.pobz.ing,N.reg.pobIng)&&cmp(X.pobz.ing[1],N.reg.pobIng,0.1)==='superior al'?'refuerza la pertinencia de una inversión pública en el territorio':'se considera al localizar y focalizar el proyecto'}.`));
  if(k==='urbano'&&X.perm&&X.perm.length){const h=X.c0.hog||0;out.push(P_(`Las viviendas autorizadas en el período ${PerfilaCoh.permisos(X.perm,h,{t:'aumentará la población del área de influencia y la demanda del servicio'})}.`))}
  if(k==='municipio'){const F=N.com&&N.com.fin;if(F&&F.ing)out.push(P_(`La dependencia del Fondo Común Municipal (${fmt1(F.fcm/F.ing*100)}% de los ingresos) ${F.fcm/F.ing>0.5?'es alta, lo que limita la capacidad municipal para financiar la operación y obliga a precisar el compromiso de financiamiento':'es moderada, lo que indica capacidad para complementar el financiamiento de la operación'}.`))}
  return out}
 return FUG}
// ---------- condiciones de admisibilidad del SNI (admis.js arma la pregunta del paso 1). No valen para el menor a 5.000 UTM. ----------
// RIS Deportes 2026, 3.1 a 3.3: las mismas cifras de core/modalidades/sni.json → deporte.
const DEPO={horizonte:20,medianaMax:55000,cae:.075,caeAlta:.12};
function admis(P){const g=P.g||{},L=[];if(!tipo(g.tip))return L;
 if((g.etapa||'ejecucion')==='ejecucion')L.push({k:'sni_diseno',q:'¿El diseño tiene más de 3 años desde su aprobación?',t:'El diseño tiene más de 3 años desde su aprobación',h:'La institución técnica debe validar que sigue vigente',n:'aviso',m:'El diseño tiene más de 3 años: antes de postular, la institución técnica debe validar que cumple la normativa vigente (NIP 2026, 2.2.4).'});
 if(g.tip==='deporte')L.push(
  {k:'dep_aforo',t:'Tendrá capacidad para más de 500 espectadores en un recinto cerrado, o más de 1.500 en uno abierto',n:'aviso',m:'Por su capacidad de público, el recinto es de escala mayor: evalúa por separado a los deportistas y a los espectadores (RIS Deportes 2026, 3.2).'},
  {k:'dep_alta',t:'Es un recinto de alta competencia: más de 1.500 espectadores en uno cerrado, o más de 2.500 en uno abierto',n:'aviso',m:'Un recinto de alta competencia se evalúa por separado para deportistas y espectadores (RIS Deportes 2026, 3.1.3).'});
 return L}
// UTM con que se compara el costo: la del 1 de enero del año presupuestario, la misma de las demás vías.
const utmRef=()=>{const S=typeof PerfilaS31!=='undefined'?PerfilaS31:null;return S?num(S.PRESETS.rm.utm):0};
/** Bajo 5.000 UTM la iniciativa está exenta de la evaluación del MDSF (NIP 2026, 2.1.2). Vale para todo el SNI, también para el SAR. */
function avisoExento(monto){const u=utmRef();return monto>0&&u&&monto/u<5000?`El proyecto cuesta ${fmt(monto/u)} UTM. Bajo 5.000 UTM está exento de la evaluación del MDSF (NIP 2026, 2.1.2): revisa si conviene postularlo como proyecto menor a 5.000 UTM.`:''}
/** Deporte por el SNI: costo por usuario y horizonte de la metodología. */
function avisosDep(P,C){const g=P.g,O=[],A=C.alts[C.best],u=utmRef(),AD=typeof PerfilaAdm!=='undefined'?PerfilaAdm:null,alta=AD&&AD.si(P,'dep_alta');if(g.tip!=='deporte'||!A)return O;
 const max=alta?DEPO.caeAlta:DEPO.cae,d=x=>String(x).replace('.',',');
 if(A.invM&&A.ind&&u&&A.ind/u>max)O.push({cap:8,nivel:'aviso',t:`El costo anual por usuario-hora ($${fmt(A.ind)}) supera el máximo referencial de ${d(max)} UTM ($${fmt(max*u)}) para ${alta?'alta competencia':'este tipo de recinto'}, según el RIS Deportes 2026. Revisa la demanda y los costos: el analista lo va a observar.`});
 if(C.H!==DEPO.horizonte)O.push({cap:8,nivel:'aviso',t:`La metodología de deportes evalúa a ${DEPO.horizonte} años y el estudio usa ${C.H}.`});
 if(u&&A.invM/u>DEPO.medianaMax&&!(AD&&(alta||AD.si(P,'dep_aforo'))))O.push({cap:8,nivel:'aviso',t:'Sobre 55.000 UTM el recinto es de escala mayor: evalúa por separado a los deportistas y a los espectadores (RIS Deportes 2026, 3.2).'});
 return O}
const API={admis,avisoExento,respaldo,cierre,estimar,estCampos:()=>[EST2],refAlt,edadDe,pobUV,politicaDe,alcanceDe,coefDe,sinDemanda,fraseDem,vidaObra,tablaOferta,indicadorNom,cifrasDemanda,recintosCat,etiqueta,VIDA,PCPS,pcpsDet,vrMDSF,vrAnios,setCat,tipo,esGen,nuevoG,calc,observaciones,generar,doc,risItems,PROB,ETAPAS,etapaNom,FSOC,mkFUG};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaG2=API;
})(typeof window!=='undefined'?window:globalThis);
