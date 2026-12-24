/* Perfila · Agentes de revisión.
   Auditor (analista GORE / MDSF): checklist determinístico + revisión con Claude.
   Redactor: corrige los campos narrativos observados sin inventar datos ([DATO PENDIENTE]).
   Funciona en el navegador (window.PerfilaAg) y en Node (module.exports). */
(function(root){
'use strict';
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;const x=parseFloat(String(v==null?'':v).replace(/\./g,'').replace(',','.'));return isFinite(x)?x:0};
const fmt=v=>Math.round(num(v)).toLocaleString('es-CL');
const txt=v=>Array.isArray(v)?v.join('\n'):String(v==null?'':v);
const get=(o,k)=>k.split('.').reduce((a,x)=>a==null?a:a[x],o);
const setp=(o,k,v)=>{const ks=k.split('.');let x=o;ks.slice(0,-1).forEach(z=>{if(x[z]==null)x[z]={};x=x[z]});x[ks[ks.length-1]]=v};
const lines=v=>txt(v).split(/\n+/).map(s=>s.replace(/^[\s•\-\d.)]+/,'').trim()).filter(Boolean);
const PROCESOS=/^(construcci[oó]n|mejoramiento|reposici[oó]n|conservaci[oó]n|adquisici[oó]n|habilitaci[oó]n|ampliaci[oó]n|normalizaci[oó]n|restauraci[oó]n|diagn[oó]stico|estudio|reparaci[oó]n|instalaci[oó]n|transferencia|capacitaci[oó]n|actualizaci[oó]n|dise[nñ]o|reconstrucci[oó]n|rehabilitaci[oó]n|implementaci[oó]n|fortalecimiento|desarrollo|programa|plan|ejecuci[oó]n|recuperaci[oó]n|prevenci[oó]n|apoyo|fomento|difusi[oó]n|levantamiento|catastro|análisis|analisis|investigaci[oó]n)\b/i;

function tipoP(P){if(P&&P.v&&P.v.via)return P.v.via;if(P&&P.g&&P.tipologia&&P.tipologia!=='sar')return 'sni';return 'sar'}

/* Campos narrativos que el Redactor puede corregir. */
function campos(P){const t=tipoP(P),L=[['meta.nombre','Nombre de la iniciativa (descriptor)'],['problema.central','Problema central'],['problema.causas','Causas del problema'],['problema.efectos','Efectos del problema'],['objetivos.general','Objetivo general']];
 if(t==='sar')L.push(['textos.politica','Marco de política'],['textos.alcance','Alcance'],['textos.oferta','Oferta actual'],['textos.localizacion','Localización'],['textos.alternativaBase','Situación base optimizada']);if(t==='sar'&&P.textos){if(P.textos.altJust===undefined)P.textos.altJust='';L.push(['textos.altJust','Justificación de la alternativa seleccionada'])}
 else if(t==='sni'){L.push(['textos.politica','Marco de política'],['textos.alcance','Alcance']);if(String((P.diag||{}).influencia||'').trim())L.push(['diag.influencia','Área de influencia']);L.push(['g.ofertaDesc','Descripción de la oferta'],['g.demandaDesc','Descripción de la demanda'],['g.situacionBase','Situación base optimizada'],['g.terreno','Terreno'],['g.gestion','Modelo de gestión'],['g.finOp','Financiamiento de la operación']);(P.g.alts||[]).forEach((a,i)=>L.push([`g.alts.${i}.desc`,`Descripción de ${a.nombre||'la alternativa '+(i+1)}`]));if(P.g.altJust===undefined)P.g.altJust='';L.push(['g.altJust','Justificación de la alternativa seleccionada'])}
 else{L.push(['v.situacion','Situación actual'],['v.justificacion','Justificación'],['v.descripcion','Descripción del proyecto'],['v.terrenoTxt','Terreno'],['v.mantTxt','Operación y mantención']);if(t==='f8')L.push(['v.difusionTxt','Plan de difusión']);
  else{if(P.v.benefJust===undefined)P.v.benefJust='';L.push(['v.benefJust','Fundamento del área de influencia y de los beneficiarios']);const V3=(typeof PerfilaV!=='undefined'?PerfilaV:null),T3=V3&&V3.tipo(P.v.tip)||{};if(V3&&V3.conAlts&&V3.conAlts(T3.kind)){if(P.v.altJust===undefined)P.v.altJust='';L.push(['v.altJust','Justificación de la alternativa seleccionada'])}}}
 const fuera=typeof PerfilaVia!=='undefined'&&typeof PerfilaV!=='undefined'&&P.v&&P.v.via?PerfilaVia.sinWord((PerfilaV.tipo(P.v.tip)||{}).kind):[]; // textos que el Word de esta vía no imprime
 return L.filter(([k])=>!fuera.includes(k)&&(get(P,k)!==undefined||k.startsWith('meta')||k.startsWith('problema')||k.startsWith('objetivos')))}

/* Vista unificada de los datos clave, sea cual sea el motor. */
function vista(P,C){const t=tipoP(P),K=P.claves||{},M=P.meta||{},v=P.v||{},g=P.g||{};C=C||{};
 let benef=0,pobRef=0,monto=0,utm=0;
 if(t==='sar'){benef=num(P.demanda&&P.demanda.pobObj);pobRef=num(P.demanda&&P.demanda.pobSectores);monto=num(C.invTotal);utm=num(P.inv&&P.inv.utm)||0}
 else if(t==='sni'){benef=num(g.pobObj);pobRef=num(g.pobRef);const A=(C.alts||[])[C.best];monto=A?num(A.invM):num(g.invEstimada)}
 else{benef=num(v.benefDir);pobRef=num(v.benefInd);monto=num(C.monto||C.total);utm=num(v.utm)}
 const totUTM=num(C.totUTM)||(utm&&monto?monto/utm:0);
 return {t,benef,pobRef,monto,totUTM,nombre:M.nombre||'',comuna:K.comuna||M.comuna||'',inst:K.institucion||M.institucion||'',idi:(typeof PerfilaCoh!=='undefined'?PerfilaCoh.bip(M.idi):M.idi)||'',erd:K.erd||'',pladeco:K.pladeco||'',pladecoAnio:K.pladecoAnio||'',lugar:t==='sni'?g.lugar:t==='sar'?(K.establecimiento||''):v.lugar,plazo:num(v.plazo)}}


/* Cifras de población que son legítimas aunque no sean los beneficiarios directos (indirectos, zonas del mapa, tramos de edad). */
function cifrasOK(P,V){const ok=[V.benef,V.pobRef];const K=P.claves||{},v=P.v||{},g=P.g||{};[v.benefInd,g.pobRef,g.pobAfectada,g.pobObj,P.demanda&&P.demanda.pobSectores,P.diag&&P.diag.pobComuna].forEach(x=>{if(num(x))ok.push(num(x))});
 let tot=0;(K.uvInfo||[]).forEach(u=>{const h=u.h||[];if(h[0]){tot+=h[0];h.forEach(x=>ok.push(x))}});if(tot)ok.push(tot);
 if(tot&&V.benef){const A=[0,0,0,0,0,0,0];(K.uvInfo||[]).forEach(u=>(u.h||[]).slice(3,10).forEach((x,i)=>A[i]+=x));A.forEach(x=>{ok.push(x);ok.push(Math.round(x/tot*V.benef))})}
 // La demanda (población × coeficiente) y el déficit también son cifras válidas: "14.404 usuarios-hora" no es un error de beneficiarios.
 try{const G2=typeof PerfilaG2!=='undefined'?PerfilaG2:null;if(G2&&G2.esGen&&G2.esGen(P)&&G2.cifrasDemanda){const CF=G2.cifrasDemanda(P,G2.calc(P));if(CF)CF.validas.forEach(x=>ok.push(x))}}catch(e){}
 return ok.filter(x=>x>0)}
function benefMalos(P,V,F){const ok=cifrasOK(P,V),malos=[];(F||campos(P)).forEach(([k,l])=>{numerosEn(txt(get(P,k)),'beneficiari|usuari(?!os?(?:-hora|\\s+anuales))').forEach(x=>{const q=x.n/V.benef;if(q>0.4&&q<2.5&&!ok.some(o=>cerca(x.n,o)))malos.push({k,l,raw:x.raw,n:x.n})})});return malos}
// "14.404 usuarios-hora" es demanda, no personas: nunca se cambia por el número de beneficiarios.
// escrito: texto que redactó el usuario (edit guarda la fecha cuando lo escribió la IA).
const escrito=(P,k)=>{const e=(P.edit||{})[k];return !!e&&!(e>1e12)&&!(P.redactado||{})[k]};
const usr=(P,k)=>!!(P.edit||{})[k]&&!(P.redactado||{})[k];
const fmtN=x=>Math.round(x).toLocaleString('es-CL');
/* Arreglos sin IA que se aplican apenas se abre la revisión: cifras de beneficiarios distintas a la demanda y exceso de marcadores. */
// Un costo que falta o que es de otro proyecto lo estima el motor de la vía (eng.estimar) con su método y su fuente, sin IA.
function estimarDatos(P,eng){const r=eng&&eng.estimar?eng.estimar(P)||[]:[];try{refrescaAlt(P)}catch(e){}return r}
// Las oraciones del fundamento que vienen del cálculo se actualizan si cambiaron los costos. Se reconocen porque solo difieren en los números: lo que redactó el formulador no se toca.
function refrescaAlt(P){const [k,f]=altKey(P),t=txt(get(P,k));if(!t.trim()||!f)return;const m=x=>x.replace(/\d[\d.,]*/g,'#').replace(/\s+/g,' ').replace(/[.\s]+$/,'').trim(),corta=x=>x.split(/((?<=\.)\s+(?=[A-ZÁÉÍÓÚÑ]))/),
 N={};corta(String(f(P)||'')).forEach((o,i)=>{if(i%2===0&&/\d/.test(o))(N[m(o)]=N[m(o)]||[]).push(o)});
 const n=corta(t).map((o,i)=>{const L=i%2===0&&N[m(o)];return L&&L.length?L.shift():o}).join('');if(n!==t)setp(P,k,n)}
function arreglosRapidos(P,eng,onEdit){const hechos=[];try{const C=eng&&eng.calc?eng.calc(P):{},V=vista(P,C),ed=P.edit||{};
 if(V.benef>0)benefMalos(P,V).forEach(m=>{if(usr(P,m.k))return;const t=txt(get(P,m.k));const nuevo=m.raw.replace(/^[\d.]+/,fmtN(V.benef));if(t.includes(m.raw)){const c=t.split(m.raw).join(nuevo);setp(P,m.k,Array.isArray(get(P,m.k))?c.split('\n'):c);hechos.push(`Beneficiarios: "${m.raw}" → "${nuevo}" en ${m.l}`);onEdit&&onEdit(m.k)}});
 // marcadores: respuestas ya dadas por el formulador y tope de 2 por sección (el problema y su árbol cuentan como una sola sección)
 const R=P.respPend||{},grupo=k=>/^problema\./.test(k)?'problema':k,cnt={};
 campos(P).forEach(([k])=>{if(usr(P,k))return;const t0=txt(get(P,k));if(!/\[(DATO PENDIENTE|PENDIENTE|Completar):/i.test(t0))return;const gq=grupo(k);
  const t=LIMP().resolverMarcas(t0,d=>{const r=R[d];if(r!=null)return r||null;cnt[gq]=(cnt[gq]||0)+1;if(cnt[gq]>2){P.revNotas=P.revNotas||{};P.revNotas[k]=(P.revNotas[k]||[]).concat('Dato pendiente (no se marcó en el texto): '+d).slice(-12);return null}return undefined}).replace(/[ \t]{2,}/g,' ').replace(/\s+([.,;:])/g,'$1');
  if(t!==t0){setp(P,k,Array.isArray(get(P,k))?t.split('\n'):t);hechos.push('Marcadores ajustados en '+k);onEdit&&onEdit(k)}});
 const DT=P.problema&&P.problema.det;if(DT&&!usr(P,'problema.det'))['c','e'].forEach(z=>(DT[z]||[]).forEach(x=>{if(x&&x.d){const d0=x.d;x.d=LIMP().sinCortadas(LIMP().resolverMarcas(x.d,d=>{if(R[d])return R[d];const N=P.revNotas=P.revNotas||{};N['problema.det']=(N['problema.det']||[]).concat('Dato pendiente (se retiró la oración que dependía de él): '+d).slice(-24);return null})).texto.replace(/\s+([.,;:])/g,'$1');if(x.d!==d0)hechos.push('Marcadores retirados del árbol desarrollado')}}));
 }catch(e){console.warn('arreglosRapidos',e)}return hechos}
/* Marcadores que quedan en el texto, para completarlos desde la app. */
function marcadores(P){const out=[],ed=P.edit||{};campos(P).forEach(([k,l])=>{const t=txt(get(P,k));const R=/\[(?:DATO PENDIENTE|PENDIENTE|Completar):\s*([^\]]+)\]/gi;let m,i=0;while((m=R.exec(t)))out.push({k,l,i:i++,d:m[1].trim(),propio:usr(P,k)})});return out}
function completarMarc(P,k,i,valor){const t=txt(get(P,k));let d='';
 const c=LIMP().resolverMarcas(t,(dd,j)=>{if(j!==i)return undefined;d=dd;return valor||null}).replace(/[ \t]{2,}/g,' ').replace(/\s+([.,;:])/g,'$1');
 if(d){P.respPend=P.respPend||{};P.respPend[d]=valor||''}setp(P,k,Array.isArray(get(P,k))?c.split('\n'):c);return d}
/* Números que aparecen en los textos junto a palabras de población o de dinero. */
function numerosEn(s,re){const out=[];const R=new RegExp('([\\d]{1,3}(?:\\.\\d{3})+|\\d{3,})\\s*(?:'+re+')','gi');let m;while((m=R.exec(s)))out.push({n:num(m[1]),raw:m[0]});return out}
function montosEn(s){const out=[];const R=/\$\s?([\d]{1,3}(?:\.\d{3})+)/g;let m;while((m=R.exec(s)))out.push({n:num(m[1]),raw:m[0]});return out}
const cerca=(a,b,tol)=>b>0&&Math.abs(a-b)/b<=(tol||0.01);

/* Montos citados que parecen el total de la inversión y no lo son. */
function montosMalos(P,V,C){const F=campos(P);const malos=[],OK=[V.monto],add=x=>{if(typeof x==='number'&&isFinite(x)&&x>=1e5)OK.push(x)},rec=(o,d)=>{if(!o||d>3)return;if(Array.isArray(o))o.forEach(x=>typeof x==='object'?rec(x,d+1):add(x));else if(typeof o==='object')Object.keys(o).forEach(k=>{const x=o[k];if(typeof x==='object')rec(x,d+1);else add(x)})};
  // Montos legítimos que no son el total: neto, costo directo, IVA, partidas, inversión, VAC, CAE y valor residual de cada alternativa, montos de las alternativas SNI.
  rec(C,0);try{const V3=(typeof PerfilaV!=='undefined'?PerfilaV:null);if(V3&&V3.esVia(P)&&V3.evalAlts)rec(V3.evalAlts(P),0)}catch(e){}
  F.forEach(([k,l])=>montosEn(txt(get(P,k))).forEach(x=>{const q=x.n/V.monto;if(x.n>=1e6&&q>0.5&&q<2&&!OK.some(y=>cerca(x.n,y,0.005)))malos.push({k,l,raw:x.raw})}));
 return malos}
/* Checklist determinístico del analista. Cada ítem: {id,grupo,t,ok,nivel,det,campo,quien}. ok=null: no aplica. */
/* Qué debe hacer el usuario (o el redactor) cuando un criterio no se cumple: frase de acción, no el nombre del criterio. */
const ACC={
 descriptor:x=>'Ajusta el nombre de la iniciativa: debe partir con el proceso (Construcción, Mejoramiento, Reposición…), seguir con el objeto y terminar con la localización.',
 inst:()=>'Indica la institución que postula y la comuna en el paso 1.',
 idi:()=>'Registra el código BIP (IDI) de la iniciativa en el paso 1, si ya lo tienes.',
 benef:()=>'Indica los beneficiarios directos (o marca la zona en el mapa para que se calculen solos).',
 benefRef:()=>'Revisa los beneficiarios: superan a la población de referencia o afectada.',
 benefTxt:x=>'Los textos citan una cifra de beneficiarios distinta a la del estudio. '+(x.det||''),
 monto:()=>'Completa el presupuesto por partida (o las cotizaciones) en el paso de presupuesto.',
 montoTxt:x=>'Un texto cita un monto que no calza con el presupuesto. '+(x.det||''),
 topeFril:x=>'El costo supera el tope FRIL de la región: ajusta el presupuesto o cambia la vía de financiamiento. '+(x.det||''),
 erd:()=>'Elige el lineamiento de la Estrategia Regional de Desarrollo en el paso 2 (tiene sugerencias).',
 pladeco:()=>'Elige el lineamiento del PLADECO en el paso 2 (tiene sugerencias).',
 erdReg:x=>'El lineamiento de la ERD que citas no corresponde a tu región: elige uno de la lista. '+(x.det||''),
 erdVig:()=>'Confirma con el Gobierno Regional que la ERD de tu región sigue vigente.',
 pladecoVig:(x,V)=>{const a=String(V.pladecoAnio||'').match(/\d{4}/g)||[];return a.length>1?`El PLADECO ${V.pladecoAnio} está vencido: confirma con la municipalidad si hay uno nuevo o si se prorrogó, y cita el vigente.`:a.length?`Completa el período del PLADECO: solo dice ${a[0]}, falta el año de término (por ejemplo, ${a[0]}-${+a[0]+5}).`:'Indica el período del PLADECO (año de inicio y de término) en el paso 2.'},
 problema:()=>'Escribe el problema central en el paso de diagnóstico.',
 probFalta:()=>'Reescribe el problema como una situación negativa que vive la población, no como "falta de" la obra.',
 zona:()=>'Marca en el mapa del paso 1 las unidades vecinales donde vive la población que usará la obra.',
 benefJust:()=>'Pulsa "Auditar y corregir": el redactor escribirá el fundamento del área de influencia con los datos del mapa.',
 accCoh:()=>'La situación actual dice que el espacio no existe, pero la iniciativa es un mejoramiento, reposición o ampliación de algo existente. Pulsa "Volver a redactar este paso con mis respuestas" en el paso 2, o corrige el texto a mano.',
 altJust:()=>'Falta justificar la alternativa elegida. Escríbela en el paso Presupuesto, bajo "Dos alternativas técnicas" (botón "Escribir con las cifras calculadas", sin IA), o pulsa "Auditar y corregir" para que la redacte el agente.',
 mantIgual:x=>'Indica una mantención anual distinta para la alternativa 2 en el paso de presupuesto: son tecnologías distintas. '+(x.det||''),
 evid:()=>'Agrega evidencia de terreno en el paso de diagnóstico: un catastro con el estado de los recintos, una encuesta o conteos de uso.',
 benefUsuarios:()=>'Ajusta la población objetivo a los usuarios reales de la obra, no a toda la comuna.',
 proyBase:x=>'Haz partir la proyección de población en el año en curso. '+(x.det||''),
 cc:()=>'Indica si el proyecto mitiga o se adapta al cambio climático.',
 omDif:()=>'Explica por qué la operación y mantención difiere entre alternativas.',
 omConcejo:()=>'Consigue el acuerdo del concejo municipal que compromete el monto anual de operación y mantención.',
 causas:()=>'Agrega al menos 3 causas del problema.',
 efectos:()=>'Agrega al menos 3 efectos del problema.',
 objetivo:()=>'Reescribe el objetivo general como el cambio que logra la población (mejorar, disminuir, aumentar), no como la obra.',
 textos:x=>'Faltan textos en: '+(x.det||'')+'. Pulsa "Auditar y corregir" o redáctalos en su paso.',
 plazo8:(x,V,P)=>`Ajusta el cronograma: el máximo es de ${maxF8(P)} meses, según las bases de tu región.`};
const maxF8=P=>typeof PerfilaVia!=='undefined'?PerfilaVia.plazo8(((P||{}).meta||{}).region||((P||{}).claves||{}).region).max:0;
function auditar(P,eng,anio){const C=eng&&eng.calc?eng.calc(P):{};const O=eng&&eng.observaciones?eng.observaciones(P,C):[];const V=vista(P,C),I=[],y=anio||new Date().getFullYear();
 const it=(id,grupo,t,ok,nivel,det,campo,quien)=>{const x={id,grupo,t,ok,nivel:nivel||'error',det:det||'',campo:campo||'',quien:quien||(campo?'redactor':'usuario')};if(ok===false){try{x.accion=id==='pend'?'Completa abajo los datos pendientes del texto (o quítalos si no aplican).':ACC[id]?ACC[id](x,V,P).trim():''}catch(e){}}I.push(x)};
 const F=campos(P);
 // 0. Cifras de demanda y catastro en los textos (el redactor corrige solo estas secciones si fallan).
 try{const G2=typeof PerfilaG2!=='undefined'?PerfilaG2:null,TX=typeof PerfilaTxt!=='undefined'?PerfilaTxt:null;if(G2&&TX&&G2.esGen(P)&&P.g){const CF=G2.cifrasDemanda(P,C),g=P.g;
  // Todas las secciones redactadas (no solo la de demanda): un aviso por sección, con su nombre, sin repetir la misma cifra.
  if(CF)F.forEach(([campo,lab])=>{const tx=txt(get(P,campo));if(!tx.trim()||campo==='meta.nombre')return;const e=TX.revisarCifrasDemanda(tx,CF,CF.unidad);if(!e.length)return;it('demnum_'+campo,'Demanda',`Cifra de demanda distinta de las tablas en «${lab}»: dice ${e.map(x=>fmt(x.valor)).join(', ')} ${CF.unidad}; debe usar ${fmt(CF.demanda_anio_base)} (año base) o ${fmt(CF.demanda_anio_1)} (año 1).`,false,'error',e.map(x=>'El texto '+x.motivo+'.').join(' ')+` Usa literalmente: demanda año base ${fmt(CF.demanda_anio_base)}, año 1 ${fmt(CF.demanda_anio_1)}; déficit año base ${fmt(CF.deficit_anio_base)}, año 1 ${fmt(CF.deficit_anio_1)} ${CF.unidad}.`,campo)});
  const RC=G2.recintosCat(P);if(String(g.ofertaDesc||'').trim())it('ofecat','Oferta','La oferta actual es coherente con el catastro',!TX.contradiceCatastro(g.ofertaDesc,RC.length)&&!(CF&&CF.oferta&&PerfilaOferta.alinear(g.ofertaDesc,C.oferta||G2.calc(P).oferta)!==g.ofertaDesc),'error',TX.reglaOfertaCatastro(RC,CF&&CF.unidad,null,CF&&CF.oferta),'g.ofertaDesc')}}catch(e){}
 // 1. Identificación
 it('descriptor','Identificación','El nombre sigue el descriptor SNI: proceso + objeto + localización',!!V.nombre&&PROCESOS.test(V.nombre.trim())&&(!V.comuna||new RegExp(V.comuna.split(' ')[0],'i').test(V.nombre)||(V.lugar&&V.nombre.toLowerCase().includes(String(V.lugar).toLowerCase().split(/[ ,]/)[0]))),'aviso',V.nombre?`Nombre actual: "${V.nombre}". Debe partir con el proceso (Construcción, Mejoramiento, Reposición, Conservación, Adquisición…) y terminar con la localización (comuna o sector).`:'Falta el nombre.','meta.nombre');
 it('inst','Identificación','Institución postulante y comuna definidas',!!(V.inst&&V.comuna),'error','Indica la comuna y la institución en el paso 1.');
 if(V.t==='sar'||V.t==='sni')it('idi','Identificación','Código BIP (IDI) registrado',!!V.idi,'aviso','El analista pide el código IDI; regístralo en el BIP con el descriptor antes de postular.');
 // 2. Coherencia de beneficiarios
 it('benef','Beneficiarios','Beneficiarios directos cuantificados',V.benef>0,'error','Falta el número de beneficiarios directos (población objetivo).');
 if(V.benef>0&&V.pobRef>0)it('benefRef','Beneficiarios','La población objetivo no supera la población de referencia o afectada',V.benef<=V.pobRef,'error',`Objetivo ${fmt(V.benef)} y referencia ${fmt(V.pobRef)}.`);
 if(V.benef>0){const malos=benefMalos(P,V,F);
  it('benefTxt','Beneficiarios','Los beneficiarios citados en los textos coinciden con la demanda',!malos.length,'error',malos.length?malos.slice(0,4).map(m=>`${m.l}: "${m.raw}" (la demanda dice ${fmt(V.benef)})`).join('; '):'',malos[0]&&malos[0].k,malos.some(m=>usr(P,m.k))?'usuario':'redactor')}
 // 3. Montos
 it('monto','Costos','El monto total de la inversión está calculado',V.monto>0,'error','Completa el presupuesto o las cotizaciones.');
 if(V.monto>0){const malos=montosMalos(P,V,C);
  it('montoTxt','Costos','Los montos citados en los textos cuadran con el presupuesto',!malos.length,'error',malos.length?malos.slice(0,4).map(m=>`${m.l}: ${m.raw} (el presupuesto suma $${fmt(V.monto)})`).join('; '):'',malos[0]&&malos[0].k)}
 if(V.t==='fril'&&V.totUTM)it('topeFril','Costos','El monto está bajo el tope FRIL de la región',V.totUTM<=num((P.v||{}).topeUTM||5000),'error',`${fmt(V.totUTM)} UTM.`);
 if(V.t==='sni'&&V.totUTM&&V.totUTM<5000)it('n0','Costos','Proporcionalidad: bajo 5.000 UTM la iniciativa puede ir exenta (N0) con descriptor en el BIP',true,'aviso');
 // 4. Planificación
 it('erd','Planificación','Se cita el lineamiento vigente de la Estrategia Regional de Desarrollo',!!String(V.erd).trim(),V.t==='sar'?'aviso':'error','Escribe el lineamiento de la ERD en el paso 1; el Gobierno Regional lo observa siempre.');
 it('pladeco','Planificación','Se cita el PLADECO y su lineamiento',!!String(V.pladeco).trim(),V.t==='f8'||V.t==='sar'?'aviso':'error','Escribe el lineamiento del PLADECO en el paso 1.');
 const TRr=(typeof PerfilaTerr!=='undefined'?PerfilaTerr:(typeof require!=='undefined'?(()=>{try{return require('./territorio.js')}catch(e){return null}})():null));
 const EC=TRr&&TRr.erdDe((P.claves&&P.claves.region)||(P.meta&&P.meta.region));
 if(V.erd&&EC&&EC.ejes&&EC.ejes.length)it('erdReg','Planificación','El lineamiento citado pertenece a la ERD de la región',EC.ejes.some(e=>String(V.erd).trim().toLowerCase().startsWith(String(e[0]).toLowerCase()+' ')||String(V.erd).toLowerCase().includes(String(e[1]).toLowerCase().slice(0,25))),'error',`La ${EC.nombre} tiene los lineamientos ${EC.ejes.map(e=>e[0]).join(', ')}.`);
 if(EC&&EC.estado==='por verificar')it('erdVig','Planificación','La ERD de la región está confirmada como vigente',null,'aviso');
 const anios=String(V.pladecoAnio||'').match(/\d{4}/g)||[],fin=anios.length>1?anios[anios.length-1]:null;
 if(V.pladeco)it('pladecoVig','Planificación','El PLADECO citado está vigente',fin?num(fin)>=y:false,'aviso',fin?`Período ${V.pladecoAnio}.`:anios.length?`Solo dice ${anios[0]}.`:'Sin período.');
 // 5. Problema y objetivos (árbol)
 const pc=txt(get(P,'problema.central')).trim();
 it('problema','Problema','Problema central definido',!!pc,'error','','problema.central');
 if(pc)it('probFalta','Problema','El problema no está planteado como "falta de" la solución',!/^(la\s+)?(falta|carencia|ausencia|inexistencia|no existe|no hay)\b/i.test(pc),'aviso','El MDSF observa los problemas planteados como ausencia del proyecto; debe describir la situación negativa que vive la población.','problema.central');
 if(P.v&&P.v.via){const v=P.v,K0=P.claves||{},V3=(typeof PerfilaV!=='undefined'?PerfilaV:null),T3=V3&&V3.tipo(v.tip)||{},k3=T3.kind,terr=v.via!=='f8'&&k3!=='estudio'&&!(k3==='anf'&&T3.id!=='c33-alarmas');
  if(terr)it('zona','Beneficiarios','El área de influencia está marcada en el mapa (zonas con población del Censo)',!!(K0.uvInfo||[]).length,'aviso','Marca en el mapa del paso 1 la zona del proyecto y las que atiende: así los beneficiarios quedan respaldados por el Censo 2024.','','usuario');
  if(v.via!=='f8'){const bj=String(v.benefJust||'');it('benefJust','Beneficiarios','Se fundamenta el área de influencia y el número de beneficiarios',bj.length>150,'aviso','Explica por qué esas zonas y de dónde sale cada cifra de beneficiarios.','v.benefJust')}
  if(V3&&V3.existeDe&&V3.existeDe(P)){const st=String(v.situacion||'')+' '+String((P.problema||{}).central||'');it('accCoh','Diagnóstico',`El diagnóstico es coherente con el tipo de intervención (${V3.accDe(P).toLowerCase()})`,!/\bno (existe|hay|cuenta con)\b|\b(ausencia|inexistencia) de\b/i.test(st),'error','La iniciativa interviene una infraestructura que ya existe, pero la situación actual o el problema dicen que no existe.','v.situacion')}
  if(V3&&V3.conAlts&&V3.conAlts(k3)){const aj=String(v.altJust||'');it('altJust','Evaluación','Se justifica por qué se elige una alternativa y se descarta la otra (técnica, costos, vida útil, mantención)',aj.length>200&&/mantenci/i.test(aj)&&/vida|durabilidad/i.test(aj)&&/CAE|costo anual equivalente/i.test(aj),'error','El GORE observa la elección de alternativa sin fundamento técnico y económico. Explica las diferencias y cita VAC y CAE de ambas.','v.altJust');
   try{const EA=V3.evalAlts&&V3.evalAlts(P);if(EA&&EA.alts&&EA.alts.length>1){const a1=EA.alts[0],a2=EA.alts[1],m1=Math.round(a1.mant||0),m2=Math.round(a2.mant||0),d1=String(a1.desc||a1.nombre||'').trim(),d2=String(a2.desc||a2.nombre||'').trim();it('mantIgual','Evaluación','Las alternativas tienen mantención propia según su tecnología',!(m1&&m1===m2&&d1!==d2),'error','Ambas alternativas declaran la misma mantención anual ($'+m1.toLocaleString('es-CL')+') aunque son soluciones distintas. Estima la mantención de cada una por separado.','v.alt2.mant','usuario')}}catch(e){}}}
 if(tipoP(P)!=='sar'){const ev=P.ev||{},nev=['cat','enc','conteo'].reduce((a,k)=>a+((ev[k]||[]).filter(r=>Array.isArray(r)&&r.some(x=>String(x||'').trim())).length),0);it('evid','Diagnóstico','Evidencia de terreno (catastro, encuesta o conteos)',nev>0,'aviso',nev?`${nev} registros.`:'Agrega en el paso de diagnóstico o demanda un catastro del equipamiento, una encuesta vecinal o conteos. Es lo que más pesa para el analista.','','usuario')}
 if(tipoP(P)==='sni'){const V0=vista(P,null),g=P.g||{},T0=Object.values(textos(P)).map(x=>x.texto).join(' ');
  if(V0.benef&&V0.pobRef>30000)it('benefUsuarios','Población','La población objetivo corresponde a los usuarios de la alternativa, no a toda la población de referencia',V0.benef<0.9*V0.pobRef,'aviso','El MDSF observó a El Volcán (Puente Alto, 2026) por declarar como beneficiarios a toda la comuna. Acota el área de influencia y estima los usuarios efectivos.','','usuario');
  if(num(g.base)&&num(g.base)<new Date().getFullYear())it('proyBase','Población','La proyección parte del año en curso',false,'aviso',`Parte en ${g.base}; el analista pide proyectar desde ${new Date().getFullYear()}.`,'','usuario');
  if(typeof PerfilaCoh==='undefined')it('cc','Sostenibilidad','Indica si el proyecto mitiga o se adapta al cambio climático',/cambio clim/i.test(T0),'aviso','Observación habitual del MDSF: declarar medidas de mitigación o adaptación al cambio climático.','g.alts.0.desc','redactor');
  {const al=(g.alts||[]).map(a=>num(a.pers)+num(a.bys)+num(a.mant)).filter(x=>x>0);if(al.length>1&&Math.max(...al)>1.3*Math.min(...al))it('omDif','Evaluación','Diferencias de operación y mantención entre alternativas justificadas',/dotaci|personal|reposici/i.test(T0),'aviso','Los costos anuales difieren más de 30% entre alternativas. En el Centro Cívico de Puente Alto (2026) el MDSF pidió justificar el porcentaje de reposición anual y las diferencias de dotación, y considerar solo el costo diferencial respecto de la situación base.','g.alts.0.desc','redactor')}
  if(/municipal/i.test(V0.inst))it('omConcejo','Sostenibilidad','Compromiso de operación y mantención aprobado por el concejo municipal, con monto',/concejo/i.test(String(g.finOp||'')),'aviso','El MDSF pide el certificado de financiamiento de los costos de operación y mantención aprobado por el concejo, indicando el monto.','g.finOp','redactor')}
 const nc=lines(get(P,'problema.causas')).length,ne=lines(get(P,'problema.efectos')).length;
 it('causas','Problema','Árbol con al menos 3 causas',nc>=3,'aviso',`Hay ${nc}.`,'problema.causas');
 it('efectos','Problema','Árbol con al menos 3 efectos',ne>=3,'aviso',`Hay ${ne}.`,'problema.efectos');
 const og=txt(get(P,'objetivos.general')).trim();
 it('objetivo','Problema','Objetivo general redactado como solución del problema central',!!og&&!/^(construir|adquirir|comprar|instalar|reponer)\b/i.test(og),'aviso',og?'El objetivo debe expresar el cambio en la población (mejorar, disminuir, aumentar), no la obra.':'Falta el objetivo general.','objetivos.general');
 // 6. Textos y datos pendientes
 const vac=F.filter(([k])=>!txt(get(P,k)).trim()&&!/^meta|problema|objetivos/.test(k));
 it('textos','Redacción','Todos los capítulos narrativos tienen texto',!vac.length,'aviso',vac.map(x=>x[1]).join(', '),vac[0]&&vac[0][0],'usuario');
 const pend=F.filter(([k])=>/\[(completar|dato pendiente)/i.test(txt(get(P,k)))),nPend=pend.reduce((a,[k])=>a+(txt(get(P,k)).match(/\[(completar|dato pendiente)/gi)||[]).length,0);
 it('pend','Redacción','Sin datos marcados como pendientes en los textos',!pend.length,'aviso',pend.length?`Queda${nPend>1?'n':''} ${nPend} dato${nPend>1?'s':''} por completar en "${pend[0][1]}"${pend.length>2?` y otros ${pend.length-1} capítulos`:pend.length===2?` y otro capítulo`:''}. Cada uno está detallado con su código [P-XX] en la Hoja de Revisión Interna.`:'','','usuario');
 // 7. Plazos (8%)
 // El máximo del 8% sale de las bases de cada región (viascfg.js); donde no se conoce, no se evalúa.
 {const mx=V.t==='f8'?maxF8(P):0;if(mx)it('plazo8','Plazos',`Ejecución dentro de ${mx} meses`,V.plazo?V.plazo<=mx:null,'error',V.plazo?`${V.plazo} meses.`:'')}
 // 8. Observaciones del motor (errores de datos)
 // Las cifras de los textos ya se revisaron sección por sección en el punto 0: no se cuentan dos veces.
 const yaCif=I.some(x=>x.ok===false&&/^(demnum|ofecat)/.test(x.id));
 O.filter(o=>(o.nivel==='error'||o.decide)&&!(yaCif&&o.fix==='cifras')).forEach((o,i)=>it('obs'+i,'Datos del formulario',o.t,false,'error','','','usuario'));
 // 9. Salud APS (CESFAM, CECOSF, postas): coherencia de inscritos, años, terrenos, costo usuario y mantención
 {const AP=typeof PerfilaAPS!=='undefined'?PerfilaAPS:null;if(AP&&AP.es&&AP.es(P)&&AP.revisar){let X3=null;try{X3=typeof apsX3==='function'?apsX3(P):null}catch(e){}AP.revisar(P,C,X3).forEach(r=>it(r.id,'Salud APS',r.t,r.ok,r.nivel,r.ok?'':r.det,'','usuario'))}}
 const ap=I.filter(x=>x.ok!==null),okn=ap.filter(x=>x.ok).length;
 return {items:I,ok:okn,total:ap.length,score:ap.length?Math.round(okn/ap.length*100):0,errores:ap.filter(x=>!x.ok&&x.nivel==='error').length,fecha:new Date().toISOString()}}

/* ---------- Agentes con Claude ---------- */
const REGLAS=`Reglas estrictas: español formal de documento técnico chileno; usa SOLO los datos entregados; un total, una superficie o una dotación se cita solo si viene de un monto entregado o de una tabla completa de tablas_de_respaldo, con su valor exacto; si la tabla está pendiente o es referencial, no cites la cifra; no calcules ni sumes; une cada dato del diagnóstico con el recinto, servicio u obra que lo atiende, y omite la historia del lugar y el texto decorativo que no justifique el proyecto; no afirmes conductas ni usos del sector que los datos no muestran (quiénes ocupan el recinto, conflictos entre grupos, viajes a otras comunas, deserción, delitos): si no hay encuesta, conteo o registro que lo diga, no lo escribas; no deduzcas cobertura ni accesibilidad comparando superficies o radios (por ejemplo, que una unidad vecinal "contiene" un radio de metros); el estado de los recintos del catastro sin ficha verificada es preliminar de escritorio: dilo así la primera vez y no lo uses como hecho comprobado; no repitas la misma cifra ni el mismo argumento más de una vez en la sección; no inventes cifras, nombres, fechas, montos ni fuentes; si falta un dato escribe [DATO PENDIENTE: qué falta]; conserva todas las cifras correctas del texto actual; los beneficiarios directos son {B} y el monto total de inversión es {M}: si los mencionas, usa exactamente esos valores. Justifica cada decisión del estudio: por qué esta zona y estos beneficiarios, por qué esta alternativa y no la otra (técnica, costo, vida útil, mantención), de dónde sale cada costo y cada supuesto, y por qué aporta al lineamiento de la ERD y del PLADECO citado. Una afirmación sin su porqué es una observación segura del analista. Tono: informe técnico municipal firme, listo para ingresar a revisión. Prohibido criticar el propio estudio o la herramienta dentro del texto (nada de "las cifras no son consistentes", "debe rehacerse", "falta respaldo"): si algo falta, pon solo el marcador [DATO PENDIENTE: qué falta, en máximo 6 palabras] y sigue. Si se menciona una encuesta, conteo o estudio sin resultados, no lo discutas: marcador y nada más. Usa como máximo 2 marcadores en toda la sección, solo para datos que no están en DATOS y que el texto necesita de verdad; nunca pongas marcador junto a una cifra que sí está en DATOS (tasa, vida útil, inversión, VAC, CAE, población, edades, UTM) ni para documentos que se adjuntan aparte (planos, certificados, CIP, fichas, fotografías). No cites números de tabla ni anuncies tablas o figuras: el documento las numera y las inserta por su cuenta. No desarrolles cálculos de demanda en unidades equivalentes ni tablas de oferta y demanda si DATOS no los trae. No repitas la comparación entre alternativas ni el párrafo de mantención fuera de la sección que les corresponde; en otras secciones solo remítete a ella en una oración. Coherencia de fuentes: no mezcles cifras de pobreza de metodologías distintas (la Casen 2024 regional con línea nueva no se compara con la estimación comunal SAE): usa la cifra comunal SAE y su comparación regional SAE que vienen en DATOS; no uses la proyección INE base 2017 para afirmar que la población crecerá si el Censo 2024 es menor que esa proyección. Usa el tipo de intervención exacto (mejoramiento, reposición, construcción, conservación) en todo el texto. No escribas que un certificado, plano o acuerdo "se adjunta" ni que un compromiso ya está asumido: escribe que "se acredita con" ese documento, porque la lista de antecedentes informa su estado real. No afirmes que el Servicio de Salud, el Ministerio, el Gobierno Regional o el municipio ya priorizó, aprobó o incluyó esta iniciativa en su planificación si DATOS no lo dice. Si un dato de la FICHA trae una nota que dice que la diferencia con la región no es concluyente, di que el valor comunal es similar al regional y no que lo supera. Cada marcador va en una oración propia al final del párrafo, nunca dentro de una enumeración ("en primer lugar…") ni de una oración que sostiene el argumento; si el dato falta, no escribas oraciones del tipo "para precisar esto se requiere…". Cuando anuncies N aspectos o causas, desarróllalos todos con "en primer lugar", "en segundo lugar", etc. En operación y mantención, presenta el costo anual con proyecto y no lo describas a la vez como costo incremental. En salud APS (CESFAM, CECOSF, postas): la población del proyecto es la inscrita validada por FONASA, nunca la población censal de distritos o unidades vecinales; usa una sola cifra de inscritos (la de los datos) en todo el texto; los años del horizonte son los de los datos, no los de estudios anteriores; si el establecimiento es nuevo no le atribuyas atenciones entregadas ni boxes actuales; no copies nombres de otros establecimientos problema ni direcciones que no estén en los datos. Formato: nunca escribas tablas en Markdown (líneas con barras | o guiones ---); el documento ya tabula los indicadores y las cifras van en prosa. No atribuyas un dato "al formulador" ni escribas "según lo declarado" o "información declarada": afirma el hecho o cita la institución. Nunca escribas notas sobre el proceso de redacción o de revisión (qué se quitó, se depuró, se corrigió, carece de respaldo o pidió el auditor): el texto es la versión final. Para remitir a otra sección usa entre comillas el nombre exacto de la sección del índice (por ejemplo "Oferta actual", "Política sectorial", "Alcance de la iniciativa", "Localización y terreno", "Modelo de gestión"), nunca nombres antiguos o inventados como "Descripción de la oferta" o "Marco de política"; el documento agrega el número. Recintos del catastro: usa solo las cifras de DATOS.catastro_conteo_oficial (total_recintos_entorno, recintos_en_uv_directa y recintos_fuera_uv, que suman el total), con la misma frase en todas las secciones; los otros o los restantes recintos son recintos_fuera_uv, nunca el total; no excluyas recintos por su distancia ni inventes otro número; que existan recintos no contradice la oferta efectiva del balance: usa la cifra de DATOS y la condición que indica DATOS.catastro_conteo_oficial.regla (0 mientras no se verifique, verificada o estimada), y nunca presentes como verificada una capacidad estimada.`;
function resumen(P,C){const V=vista(P,C),TR=typeof PerfilaResp!=='undefined'?PerfilaResp.datos(P):null;return {...(TR?{tablas_de_respaldo:TR}:{}),datos_del_formulador:P.respPend&&Object.keys(P.respPend).length?Object.fromEntries(Object.entries(P.respPend).filter(([a,b])=>b)):undefined,tipo:V.t,nombre:V.nombre,comuna:V.comuna,institucion:V.inst,lugar:V.lugar,beneficiarios_directos:V.benef,...(P.v&&P.v.via?{beneficiarios_indirectos:V.pobRef}:(V.pobRef?{poblacion_referencia:V.pobRef}:{})),monto_total:V.monto,monto_utm:V.totUTM?(Math.round(V.totUTM*10)/10).toFixed(1).replace('.',',').replace(/\B(?=(\d{3})+(?=,))/g,'.')+' UTM':null,erd:V.erd,pladeco:V.pladeco,pladeco_periodo:V.pladecoAnio,...(P.v&&P.v.via?{terreno_condicion:{propio:'terreno de propiedad de la institución postulante',comodato:'terreno en comodato o concesión a favor de la institución postulante',bnup:'bien nacional de uso público (calle, plaza o espacio público)'}[P.v.terreno]||null,direccion:P.v.direccion||null,utm_valor:num(P.v.utm)||null,utm_mes:P.v.utmMes||null,...((typeof PerfilaV!=='undefined'&&PerfilaV.accDe)?{tipo_intervencion:PerfilaV.accDe(P),regla_intervencion:PerfilaV.existeDe(P)?'La obra interviene infraestructura que YA EXISTE en el lugar: nunca escribas que no existe; describe su estado, su estándar y por qué requiere este tipo de intervención.':'Es una obra nueva: no describas deterioro de una infraestructura existente en el lugar.'}:{})}:{}),...extraJust(P,C)}}
function extraJust(P,C){const o=(z=>z&&z.cod?{uso_de_suelo:{zona:z.cod,usos_permitidos:z.permitidos,usos_prohibidos:z.prohibidos,regla:'Describe la normativa del predio solo con esta zona y estos usos; no le atribuyas otra zonificación.'}}:{})((P.claves||{}).prcZ),K=P.claves||{},PT=typeof PerfilaPuntos!=='undefined'&&PerfilaPuntos.multi(P)?PerfilaPuntos:null;if(PT)o.recintos_del_proyecto={nota:'Una sola unidad de proyecto con varios recintos: un presupuesto y una población objetivo, sin duplicar unidades vecinales',lista:PT.lista(P).map(p=>({punto:p.cod,nombre:p.nom||null,direccion:p.dir||null,rol:p.rol||null,superficie_m2:p.sup||null,unidad_vecinal:p.uv||null,zona_prc:p.zona||null,tenencia:PT.TENN[p.ten]}))};try{const sel=(K.uvInfo||[]).filter(x=>x&&x.c);if(sel.length)o.zona_area_influencia=sel.map(x=>({unidad_vecinal:x.c,nombre:x.n||'',km2:x.k,poblacion_censo2024:x.p||null,hombres:x.h?x.h[0]:null,mujeres:x.h?x.h[1]:null,edades_censo2024:x.h&&x.h.length>=9?{'0 a 5':x.h[2],'6 a 13':x.h[3],'14 a 17':x.h[4],'18 a 24':x.h[5],'25 a 44':x.h[6],'45 a 59':x.h[7],'60 y más':x.h[8]}:null}));o.fuente_beneficiarios=!sel.length?'':edadBenef(P)?`Directos: solo la población ${edadBenef(P).txt} de las unidades vecinales del área de influencia (Censo 2024). El total de habitantes de esas unidades es ${fmt(edadBenef(P).tot)}: nunca digas que las unidades vecinales suman la población objetivo. Indirectos: población comunal Censo 2024.`:benefCenso(P)?'Directos: población Censo 2024 de las unidades vecinales del área de influencia. Indirectos: población comunal Censo 2024.':'Directos: estimación de la institución postulante, menor que la población de las unidades vecinales; no la atribuyas al INE ni al Censo 2024. Indirectos: población comunal Censo 2024.';
 const V3=(typeof PerfilaV!=='undefined'?PerfilaV:null);if(V3&&V3.esVia(P)&&V3.evalAlts){const E=V3.evalAlts(P);if(E)o.alternativas={horizonte:E.H,tasa:E.r,seleccionada:E.best+1,...(E.empate?{motivo_de_la_seleccion:V3.fraseEmpate(E)+' No digas que la alternativa elegida tiene el menor CAE.'}:{}),...(E.alts[1].supuesto?{mantencion_alternativa_2:'La mantención y la inversión de la alternativa 2 son estimaciones a partir de la alternativa 1: preséntalas como tales.'}:{}),lista:E.alts.map(a=>({n:a.i+1,solucion:a.nombre,diferencia:a.desc||'',inversion_mercado:Math.round(a.inv),mantencion_anual:Math.round(a.mant),mantencion_estimada:a.mantEst,vida_util_obra:a.vida,valor_residual:Math.round(a.VR),VAC:Math.round(a.vac),CAE:Math.round(a.cae),CAE_por_beneficiario:Math.round(a.caeB),supuesto:a.supuesto||''}))}}
 // SAR: se compara con el costo equivalente por atención (CEA). Sin estas cifras la IA hablaba de CAE por beneficiario y pedía la alternativa descartada.
 else if((P.textos||{}).altJust!==undefined&&!P.g&&!(P.v&&P.v.via)&&(P.alts||[]).length>1){
  // Lo que el formulador ya respondió y los textos citan: sin esto el auditor lo daba por inventado.
  {const D=P.demanda||{},DG=P.diag||{},pr=num(DG.produccion)||num(D.produccion)||num(K.produccion);if(String(D.respaldo||'').trim())o.fuente_beneficiarios=String(D.respaldo).trim().slice(0,700);
   o.situacion_actual={establecimiento:K.establecimiento||null,hospitales_de_derivacion:K.hospitales||null,servicio_de_salud:K.servicioSalud||(P.meta||{}).servicio||null,atenciones_de_urgencia_ultimo_anio:pr||null,superficie_m2:num(DG.supActual)||num(K.supActual)||null,problemas_del_establecimiento:(K.problemas||[]).map(x=>({infra:'infraestructura bajo el estándar de recintos sanitarios',diag:'sin imagenología ni laboratorio',equipos:'equipamiento obsoleto'})[x]||x)}}
try{const GS=typeof PreinvGen!=='undefined'?PreinvGen:null,CS=GS&&GS.calc(P);if(CS&&CS.alts&&CS.alts.length>1){const ib=CS.alts.reduce((m,a,i)=>a.cea<CS.alts[m].cea?i:m,0);o.alternativas={metodo:'Costo-eficiencia con el costo equivalente por atención (CEA). No uses CAE por beneficiario ni VAC.',seleccionada:ib+1,lista:P.alts.map((a,i)=>({n:i+1,solucion:a.desc||a.nombre,terreno:a.terreno||'',cambia_localizacion:!!a.cambiaLocalizacion,costo_terreno:num(a.valorTerreno)||null,costo_terreno_anualizado:Math.round(CS.alts[i].comp.ter),operacion_anual_social:Math.round(CS.alts[i].comp.co),mantencion_anual_social:Math.round(CS.alts[i].comp.cm),costo_anual_equivalente:Math.round(CS.alts[i].anual),CEA_por_atencion:Math.round(CS.alts[i].cea)})),regla:'Ambas comparten programa, equipamiento y dotación: la diferencia está en el terreno y la localización. Si el costo del terreno viene vacío, di que ese costo haría mayor la diferencia; no lo inventes.',...(CS.alts.every(a=>Math.abs(a.cea-CS.alts[ib].cea)<=0.005*(CS.alts[ib].cea||1))?{motivo_de_la_seleccion:'Con los costos disponibles las alternativas tienen el mismo CEA: no digas que la elegida tiene el menor ni que gana por costo. Se elige por el terreno disponible y la localización. Omitir el costo del suelo de la descartada la favorece a ella en la comparación.'}:{})}}}catch(e){}}
 // Conteo único de recintos del catastro para todas las vías (mismo criterio que el Word: territorio.js catConteo).
 try{const G2c=typeof PerfilaG2!=='undefined'?PerfilaG2:null,TRc=typeof PerfilaTerr!=='undefined'?PerfilaTerr:null;if(G2c&&TRc&&TRc.catConteo&&((P.ev||{}).cat||[]).length){const cc=TRc.catConteo(G2c.recintosCat(P),K);const OFc=typeof PerfilaOferta!=='undefined'?PerfilaOferta.calc(P):null,frOf=OFc?PerfilaOferta.frase(OFc):'';if(cc.total)o.catastro_conteo_oficial={total_recintos_entorno:cc.total,recintos_en_uv_directa:cc.dentro,recintos_fuera_uv:cc.fuera,radio_entorno:cc.radio||null,unidades_vecinales:cc.uvs,frase_oficial:TRc.catFrase(cc),regla:'Usa estas cifras y esta frase en todas las secciones (oferta, área de influencia, localización, catastro). total_recintos_entorno = recintos_en_uv_directa + recintos_fuera_uv: cuando hables de los otros o los restantes recintos, usa recintos_fuera_uv, nunca el total. No excluyas recintos por distancia ni uses otro número. '+(frOf?`Oferta efectiva: usa literalmente "${frOf}" y nunca escribas que es 0.`:'Que existan recintos no contradice una oferta efectiva de 0 en el balance mientras su capacidad y estado no se verifiquen en terreno.')};
  if(OFc&&OFc.aplica&&OFc.modo!=='man'&&OFc.v)o.oferta_efectiva={total:fmt(OFc.v)+' '+OFc.u,condicion:OFc.estimada?'estimación referencial, sujeta a verificación en terreno':'verificada en terreno',por_recinto:OFc.filas.filter(f=>f.suma&&f.v).map(f=>({recinto:f.nombre,capacidad:fmt(f.v)+' '+OFc.u,condicion:f.org==='ver'?'verificada en terreno':'estimada'}))}}}catch(e){}
 {const QC=typeof PerfilaCal!=='undefined'?PerfilaCal:null,f=QC?QC.frase(P):'';if(f)o.justificacion_por_calidad={explicacion:f,detalle:QC.filas(P).map(r=>({aspecto:r[0],situacion_actual:r[1],exigencia:r[2]||'',respaldo:r[3]||''})),regla:(QC.solo(P)?'El proyecto se justifica por la calidad de lo que existe, no por falta de cantidad: no escribas que faltan recintos, cupos ni capacidad. ':'El proyecto se justifica por cantidad y también por calidad. ')+'No agregues deficiencias que no estén en esta lista.'}}
 // Datos del formulario que los textos citan: sin ellos el analista los daba por inventados.
 {const L=[K.terreno?({propio:'propio de la institución',concesion:'en concesión o comodato',compra:'por comprar',bnup:'bien nacional de uso público'})[K.terreno]:'',K.direccion,K.rol,num(K.supTerreno)];if(L.some(Boolean)&&!PT)o.terreno={condicion:L[0]||null,direccion:L[1]||null,rol:L[2]||null,superficie_m2:L[3]||null};
  if(K.catProy&&K.catProy.n)o.recinto_que_interviene={nombre:K.catProy.n,nota:'Es el recinto del proyecto. No está en el catastro porque este reúne los demás recintos del entorno: no es una contradicción.'}}
 const G2=(typeof PerfilaG2!=='undefined'?PerfilaG2:null);if(G2&&G2.esGen(P)){const C2=G2.calc(P);
  // Cifras cerradas por el motor: el redactor no multiplica ni resta (la población objetivo no es la demanda).
  try{const CF=G2.cifrasDemanda&&G2.cifrasDemanda(P,C2);if(CF){const f=x=>fmt(x),u=CF.unidad;o.cifras_demanda={instruccion:`Usa literalmente estos números; no recalcules, no multipliques ni restes. La demanda proyectada y los déficits los calculó este estudio: cítalos como (elaboración propia), nunca con la fuente del dato base. La población objetivo (${f(CF.poblacion_objetivo_base)} personas) NO es la demanda: la demanda del año base es ${f(CF.demanda_anio_base)} ${u}.`,poblacion_objetivo_base:f(CF.poblacion_objetivo_base)+' personas',...(CF.metodo?{metodo_demanda:CF.metodo}:{coeficiente_demanda:String(CF.coeficiente_demanda).replace('.',',')+' '+u.replace(/ anuales?$/,'')+' por persona al año'}),['demanda_anio_base ('+CF.anio_base+')']:f(CF.demanda_anio_base)+' '+u,['demanda_anio_1 ('+CF.anio_1+')']:f(CF.demanda_anio_1)+' '+u,oferta_actual:f(CF.oferta_actual)+' '+u,['deficit_anio_base ('+CF.anio_base+')']:f(CF.deficit_anio_base)+' '+u,['deficit_anio_1 ('+CF.anio_1+')']:f(CF.deficit_anio_1)+' '+u,['deficit_final ('+CF.anio_final+')']:f(CF.deficit_ultimo_anio)+' '+u}}
   const RC=G2.recintosCat?G2.recintosCat(P):[],TX=typeof PerfilaTxt!=='undefined'?PerfilaTxt:null;if(TX&&TX.reglaOfertaCatastro){o.catastro_recintos_entorno=RC;o.regla_oferta_catastro=TX.reglaOfertaCatastro(RC,CF&&CF.unidad,o.catastro_conteo_oficial?{total:o.catastro_conteo_oficial.total_recintos_entorno,dentro:o.catastro_conteo_oficial.recintos_en_uv_directa,fuera:o.catastro_conteo_oficial.recintos_fuera_uv,radio:o.catastro_conteo_oficial.radio_entorno}:null,CF&&CF.oferta)}}catch(e){}
o.alternativas={horizonte:C2.H,tasa:C2.r,seleccionada:(C2.best||0)+1,lista:(P.g.alts||[]).map((a,i)=>{const A=(C2.alts||[])[i]||{};return {n:i+1,solucion:a.nombre||'',descripcion:String(a.desc||'').slice(0,300),vida_util_obras:G2.vidaObra?G2.vidaObra(a):30,inversion_mercado:Math.round(A.invM||0),inversion_social:Math.round(A.invS||0),costo_anual_social:Math.round(A.coS||0),costo_operacion_mantencion_anual:Math.round(A.coM||0),desglose_operacion:{personal:num(a.pers),bienes_y_servicios:num(a.bys),mantencion:num(a.mant)},valor_residual:Math.round(A.vr||0),VAC:Math.round(A.vac||0),CAE:Math.round(A.cae||0),CAE_por_unidad_de_demanda:A.ind!=null?Math.round(A.ind):null,VAN:A.van!=null?Math.round(A.van):null,TIR:A.tir!=null?A.tir:null}})}}}catch(e){}return o}
/* Cada sección recibe solo los datos que le tocan: la comparación de alternativas va únicamente a su capítulo, para que no se repita en todo el informe. */
function resumenPara(P,C,k){const r=resumen(P,C);if(!/altJust|alts\.\d+\.desc/.test(k||'')){if(r.alternativas){r.alternativas_nota='La comparación de alternativas (inversión, mantención, vida útil, VAC y CAE) se desarrolla solo en el capítulo de evaluación de alternativas. En esta sección no la repitas; como máximo, remítete a ese capítulo en una oración.';delete r.alternativas}}
 if(!/benefJust|situacion|demanda|alcance|poblacion/.test(k||''))delete r.zona_area_influencia;return r}
/* Guardia: el Word no puede criticarse a sí mismo. Las oraciones de autocrítica se sacan del texto y quedan para la Hoja de Revisión Interna. */
const AUTOCRIT=/(no son consistentes|inconsisten|deben? rehacerse|debe(n)? revisarse|poco veros[ií]mil|antes de sustentar|no es cre[ií]ble|carece de respaldo|sin respaldo suficiente|se recomienda (revisar|corregir|verificar)|error en (el|la|los) c[aá]lculo|la herramienta|declarad[oa]s? por el formulador|este (borrador|documento) (no|debe))/i;
/* Limpieza determinística del texto redactado:
   - quita marcadores de datos que el motor ya tiene (tasa, VAC, CAE, población, edades, UTM, montos) o que son anexos (planos, certificados, CIP, fichas, fotos);
   - deja como máximo 2 marcadores por sección (el resto va a la hoja interna);
   - quita números de tabla (la numeración del Word la pone el generador) y las oraciones que anuncian tablas que el texto no trae;
   - en FRIL, Circular 33 y 8% no se habla de ficha IDI. */
const MK_TIENE=/(tasa|descuento|vida útil|\bVAC\b|\bCAE\b|inversi[oó]n|valor residual|horizonte|precios? sociales?|beneficiari|poblaci[oó]n|edad|tramo|censo|UTM|monto|costo total|superficie de la (UV|unidad))/i,
 MK_ANEXO=/(planos?|firmad|certificad|\bCIP\b|informaciones previas|factibilidad|fotograf|ficha|acuerdo de concejo|cotizaci|respaldo documental|presupuesto oficial)/i;
// Población objetivo que es un tramo de edad del Censo en las unidades vecinales (por ejemplo, 0 a 5 años en un jardín infantil).
const TRAMO=[[0,5],[6,13],[14,17],[18,24],[25,44],[45,59],[60,0]];
function edadBenef(P){const b=num(P.v&&P.v.benefDir)||num(P.g&&P.g.pobObj),L=((P.claves||{}).uvInfo||[]).filter(x=>x&&x.h&&x.h.length>=9);if(!b||!L.length)return null;const tot=L.reduce((a,x)=>a+(+x.p||0),0),s=TRAMO.map((_,i)=>L.reduce((a,x)=>a+(+x.h[i+2]||0),0));if(b>=tot)return null;
 for(let i=0;i<7;i++){let q=0;for(let j=i;j<7;j++){q+=s[j];if(q===b)return {txt:TRAMO[j][1]?`de ${TRAMO[i][0]} a ${TRAMO[j][1]} años`:`de ${TRAMO[i][0]} años y más`,tot,b}}}return null}
// "las unidades vecinales suman 747 personas" cuando 747 es solo el tramo de edad: se corrige con el total del Censo.
function totalUV(t,P){const E=edadBenef(P);if(!E)return t;const n=fmt(E.b).replace(/\./g,'\\.');return String(t).replace(new RegExp('((?:unidad|unidades) vecinal(?:es)?[^.]{0,70}?(?:suman?|re[uú]nen?|concentran?|tienen?|registran?|alcanzan?)(?: a)?)\\s+'+n+'\\s+(?:personas|habitantes)','gi'),(m,a)=>a+' '+fmt(E.tot)+' habitantes, de los cuales '+fmt(E.b)+' tienen '+E.txt.replace(/^de (\d+) a (\d+)/,'entre $1 y $2').replace(/^de /,''))}
// Los beneficiarios directos son del Censo solo si coinciden con la población de las unidades vecinales elegidas; si no, son una estimación de quien formula.
function benefCenso(P){const b=num(P.v&&P.v.benefDir)||num(P.g&&P.g.pobObj),L=((P.claves||{}).uvInfo||[]).map(x=>+(x&&x.p)||0),su=L.reduce((a,x)=>a+x,0);if(!b||!su)return true;if(edadBenef(P))return true;const c=x=>x>0&&Math.abs(x-b)<=x*0.005;return c(su)||L.some(c)}
function citaBenef(t,P){const b=num(P.v&&P.v.benefDir)||num(P.g&&P.g.pobObj);if(!b||benefCenso(P))return t;const n=fmt(b).replace(/\./g,'\\.');
 return String(t).replace(new RegExp('(?<![\\d.])('+n+'\\s(?:personas|beneficiari|habitantes|usuari|residentes)[^().\\d]{0,160}?)\\s*\\((?:Instituto Nacional de Estadísticas,\\s*)?(?:INE,\\s*)?Censo(?: de Población y Vivienda)? 2024\\)','g'),'$1')}
function pulir(t,P,k){if(!t)return t;t=totalUV(citaBenef(t,P),P);const notas=[];let n=0;const via=!!(P&&P.v&&P.v.via);
 let s=String(t).replace(/\s*\(?\[(?:DATO PENDIENTE|PENDIENTE|Completar):\s*([^\]]+)\]\)?/g,(m,d)=>{const rr=P&&P.respPend&&P.respPend[d.trim()];if(rr!=null)return rr?' '+rr:' \u0003';if(MK_TIENE.test(d)||MK_ANEXO.test(d)||(P&&P.v&&P.v.terreno&&/propiedad|dominio|tenencia|terreno/i.test(d))){notas.push('Marcador retirado ('+(MK_ANEXO.test(d)?'va como anexo':'el dato ya está en el estudio')+'): '+d.trim());return '\u0002'}n++;if(n>2){notas.push('Dato pendiente (no se marcó en el texto): '+d.trim());return ' \u0003'}return m});
 // Sin el dato (\u0003) se quita la oración completa, nunca solo el marcador.
 if(s.includes('\u0003'))s=LIMP().resolverMarcas(s.replace(/\s*\u0003/g,' [PENDIENTE: \u0003]'),d=>d==='\u0003'?null:undefined);
 // Una oración que perdió su marcador queda trunca ("se acreditará con."): si la oración solo anunciaba el respaldo, se quita entera; si no, solo se quita la cola.
 s=s.split(/\n\s*\n/).map(p=>p.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/).map(o=>{if(!o.includes('\u0002'))return o;const t=o.replace(/\s*\u0002/g,'');if(/(?<!\p{L})(se\s+\p{L}+(á|án)\s+(con|mediante|en|por)\s*([.;]|y\s+con\s*[.;]|$)|se adjunta)/iu.test(t)&&t.length<160)return '';return t.replace(/,?\s*(lo que|esto|como|según)?\s*(se (acreditará|respaldará|documentará|verificará|complementará|precisará|medirá|evaluará))\s+(con|mediante|en)(\s+y\s+con)?\s*(?=[.;])/i,'')}).filter(o=>o.trim()).join(' ')).filter(x=>x.trim()).join('\n\n');
 s=s.replace(/\b(con|mediante|en)\s+y\s+con\s*\./g,'.').replace(/\s+(y|o|e)(\s+con)?\s*(?=[.;])/g,'').replace(/\.\.(?!\.)/g,'.');
 s=s.replace(/\bTablas\s+(N°\s*)?\d+(\s*(?:[–-]|y|a)\s*\d+)?/g,'tablas correspondientes').replace(/\bTabla\s+(N°\s*)?\d+\b/g,'tabla correspondiente');
 s=s.split(/\n\s*\n/).map(p=>p.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/).filter(o=>{if(/(siguiente tabla|tabla siguiente|se presentan? en la tabla|en la tabla de abajo|se detallan? a continuación en la tabla)/i.test(o)){notas.push('Oración retirada (anunciaba una tabla que no existe en el texto): '+o.trim());return false}return true}).join(' ')).filter(x=>x.trim()).join('\n\n');
 if(via)s=s.replace(/\bficha IDI\b/gi,'ficha de postulación').replace(/\s*y en la ficha de postulación\s*(?=[.,;])/g,'');
 {const c=LIMP().sinCortadas(s);if(c.quitadas.length){s=c.texto;c.quitadas.forEach(o=>notas.push('Oración retirada (le faltaba un dato): '+o))}}
 s=LIMP().siglas(s).replace(/\(\s*\)/g,'').replace(/[ \t]{2,}/g,' ').replace(/\s+([.,;:])/g,'$1').trim();
 if(notas.length&&P){P.revNotas=P.revNotas||{};P.revNotas[k]=(P.revNotas[k]||[]).concat(notas).slice(-12)}
 return s}
function sinAutocritica(t,P,k){const ps=String(t||'').split(/\n\s*\n/),fuera=[];const out=ps.map(p=>{const os=p.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡("“\[])/);return os.filter(o=>{if(AUTOCRIT.test(o)){fuera.push(o.trim());return false}return true}).join(' ').trim()}).filter(Boolean).join('\n\n');
 if(fuera.length&&P){P.revNotas=P.revNotas||{};P.revNotas[k]=fuera.slice(0,6)}else if(P&&P.revNotas)delete P.revNotas[k];return out}
function textos(P){const o={};campos(P).forEach(([k,l])=>{o[k]={titulo:l,texto:txt(get(P,k)).slice(0,7000)}});return o}


/* Observaciones reales de analistas MDSF (RATE FI), usadas como guía del auditor IA. Fuente: ficha IDI 40063168-0, El Volcán, Puente Alto, 19-05-2026. */
const OBS_MDSF={general:['Numerar tablas e imágenes y cuidar la presentación','Presentar la política nacional y la ERD actualizadas','Definir bien el proceso (mejoramiento, reposición, ampliación)','Árbol de problemas sin cuadros vacíos ni frases incompletas','Proyectar la población desde el año en curso; la pirámide debe corresponder al área de estudio','Acotar el área de influencia; no sobredimensionar el polígono','La población objetivo corresponde a los usuarios de la alternativa','Oferta con ficha de cada recinto del área de influencia: conservación, programación, uso y oferta efectiva','Optimizar la brecha y presentar el programa como respuesta al déficit','Tabla comparativa entre alternativas y costos bien determinados','Tasa social de descuento vigente, planillas adjuntas, sensibilización y separabilidad si corresponde','Resumen de la alternativa: población objetivo y postergada, impacto en el déficit, costos, indicadores y cronograma','Documentos del terreno (dominio, hipotecas y gravámenes, CIP, factibilidades) con menos de 6 meses y roles coherentes','Comodatos por todo el horizonte de evaluación','TDR y presupuesto de diseño con gestión de RCD (NCh 3562), aprobaciones SERVIU, Vialidad, IMIV y permiso de anteproyecto','Indicar si mitiga o se adapta al cambio climático','Certificado de operación y mantención aprobado por el concejo, con monto','Ficha IDI coherente con el estudio: subsector, indicador y beneficiarios por sexo','Costos de operación y mantención diferenciales: solo lo que agrega el proyecto respecto de la situación base','El costo de obras civiles debe cubrir toda la iniciativa','Justificar el porcentaje de reposición anual y las diferencias de dotación entre alternativas','Flujo coherente con los precios sociales y con los beneficiarios declarados','Adjuntar las tablas de cálculo de demanda, la planilla PCPS y el flujo VAC-CAE','Planimetría firmada o listado de planos firmado por la unidad técnica, y presupuesto de obras firmado por el directivo','Factibilidad de agua potable y alcantarillado cuando corresponda','Montos de la ficha IDI iguales a los del presupuesto y la planilla','El mes de inicio de las obras debe considerar el tiempo de licitación y contratación','Imágenes del área de influencia coherentes con los datos del estudio'],
 deporte:['Usar la ENHAFD 2024 para estimar la población activa y parcialmente activa','Presentar resultados de la encuesta comunal de preferencias deportivas por tramos de edad','Estimar la demanda por frecuencia semanal, con duración, participantes y superficie por actividad','Presentar la visación del IND y unidades equivalentes (UE) y horas por superficie y actividad']};
const esS31=P=>typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P);
/* Guía experta de la tipología (guias.js): cada agente recibe solo lo suyo. */
const GU=()=>(typeof PerfilaGuia!=='undefined'?PerfilaGuia:null);
// Lo que es un documento por adjuntar lo muestra el Normativo: no gasta espacio en el pedido del redactor.
const RX_ADJ=/^(Documentos|Comodatos|TDR|Certificado|Ficha IDI|Adjuntar|Planimetría|Factibilidad|Montos de la ficha|El mes de inicio)/;
const obsGuia=P=>{const via=!!(P.v&&P.v.via)||esS31(P),t=String((P.g&&P.g.tip)||'');return OBS_MDSF.general.filter(x=>!RX_ADJ.test(x)&&(!via||!/IDI|\bRS\b|RATE|SEREMI|MDSF|SNI/.test(x))).concat(!via&&/deport|cancha|multicancha/i.test(t)?OBS_MDSF.deporte:[])};
/* Pedido a Claude con la tarea indicada (el servidor elige modelo y esfuerzo). CORTE separa la parte común del pedido, que se guarda en caché. */
const CORTE='\u0001';
function pide(sample,prompt,tarea){const web=typeof window!=='undefined'&&window.PERFILA_WEB;return sample(web?prompt:prompt.split(CORTE).join(''),{modelTier:'default',tarea})}
/* Parámetros oficiales del sistema: vienen del motor o de la metodología; el analista no los discute. */
function parametrosOficiales(P,C){const o={tasa_social_descuento:'5,5% (MDSF)',precios_sociales:'factores de corrección PCPS 2026 del MDSF',vida_util_normativa:'obras civiles 30 años, equipamiento 15, equipos y vehículos 10',
  tablas_que_genera_el_documento:'cuadro de demanda y déficit año a año del horizonte, proyección de población, pirámide por sexo y edad, tablas VAC/CAE por alternativa, carta Gantt con estados de pago, presupuesto por partida, mapas de ubicación, unidades vecinales y catastro'};
 try{const G2=(typeof PerfilaG2!=='undefined'?PerfilaG2:null);if(G2&&G2.esGen(P)){const CF=G2.cifrasDemanda(P,G2.calc(P));if(CF&&CF.metodo)o.metodo_demanda=CF.metodo;else if(CF){o.coeficiente_demanda=String(CF.coeficiente_demanda).replace('.',',')+' '+CF.unidad.replace(/ anuales?$/,'')+' por habitante al año';}o.tasa_crecimiento_censo=String(num(P.g.crec)).replace('.',',')+'% anual, '+PerfilaCrec.origen(P,num(P.g.crec));o.horizonte_evaluacion=(G2.calc(P).H||10)+' años'}
  const V3=(typeof PerfilaV!=='undefined'?PerfilaV:null);if(V3&&V3.esVia(P)&&V3.evalAlts){const E=V3.evalAlts(P);if(E)o.horizonte_evaluacion=E.H+' años'}}catch(e){}
 if(P.v&&P.v.utm)o.utm=String(P.v.utm);return o}
/* Observaciones sobre parámetros oficiales o metodología del motor: no son del analista de consistencia. */
const FUERA_ALCANCE=/coeficiente de demanda|tasa de crecimiento|tasa social de descuento|horizonte de evaluaci|precios sociales|factores? de correcci|ENHAFD|encuesta (?:comunal )?de preferencias|frecuencia semanal|unidades equivalentes|cuadro de demanda|tabla de (?:demanda|proyecci)|proyecci[oó]n (?:de (?:la )?)?(?:demanda|poblaci[oó]n) (?:a|al|hasta) \d{4}|pir[aá]mide|carta gantt|vida [uú]til normativa/i;
async function auditorIA(sample,P,eng,det,ficha,soloCampos,yaObs){const C=eng.calc(P);
 const fall=det.items.filter(x=>x.ok===false).map(x=>x.t+(x.det?' ('+x.det+')':''));
 const TX=textos(P),AL=Object.fromEntries(altCampos(P).map(([k,l])=>[k,{titulo:l,texto:txt(get(P,k)).slice(0,3000)}])),parcial=Array.isArray(soloCampos);
 const filtra=o=>parcial?Object.fromEntries(Object.entries(o).filter(([k])=>soloCampos.includes(k))):o;
 const prompt=`${esS31(P)?'Actúas como analista de la unidad de evaluación de inversiones del Gobierno Regional que revisa un proyecto menor a 5.000 UTM del Subtítulo 31 (exento del informe del Ministerio de Desarrollo Social y Familia) antes de declararlo admisible; no pidas RS, RATE ni revisión de la SEREMI.':'Actúas como analista del Gobierno Regional y de la SEREMI de Desarrollo Social y Familia que revisa un estudio preinversional chileno antes de recomendarlo (RATE).'}
Tu revisión tiene SOLO estos alcances:
(1) CONSISTENCIA entre DATOS y TEXTOS: nombres, montos, población y beneficiarios, recintos del catastro (cuántos y cuáles), oferta, O&M, vida útil, alternativas, VAC y CAE. Toda cifra o afirmación de los textos que contradiga DATOS o no esté en DATOS es observable.
(2) REQUISITOS FORMALES de la postulación y del documento (notas editoriales o del auditor dentro del texto, tablas en formato Markdown, remisiones a secciones con un nombre que no es el del índice): acuerdo o certificado del Concejo con monto de O&M, dominio vigente, CIP, factibilidades, comodato, y los antecedentes que exige la línea.
${GU()?GU().paraAuditor(P):''}PROHIBIDO: criticar, cuestionar o pedir justificar cualquier valor de PARAMETROS_OFICIALES (son del sistema y de la metodología vigente), pedir tablas o cuadros que el documento ya genera automáticamente (están listados en PARAMETROS_OFICIALES), opinar sobre estilo o pedir más desarrollo si el texto es consistente. Si no hay nada que observar en esos alcances, responde [].
${parcial?`Revisa SOLO las secciones incluidas en TEXTOS y ALTERNATIVAS (son las que cambiaron desde la última revisión). No observes secciones que no aparecen. Ya están abiertas estas observaciones; no las repitas: ${JSON.stringify((yaObs||[]).map(x=>x.t).slice(0,12))}.`:''}
El checklist automático ya detectó: ${fall.length?fall.join(' | '):'nada'}. No repitas esas observaciones.
Responde SOLO un JSON válido: un arreglo de hasta 8 objetos {"campo": una de las claves de TEXTOS o de ALTERNATIVAS, o "" si es un requisito formal sin sección, "gravedad": "error" o "aviso", "tipo": "auto_deterministico" si es una cifra o un nombre que no calza con DATOS (población, beneficiarios, CAE, O&M, vida útil, número de recintos, distancias duplicadas), "auto_ia" si se resuelve reescribiendo la sección con los datos que ya existen, o "accion_usuario" si exige un dato o documento que solo el formulador tiene, "observacion": frase corta como la escribiría el analista, citando la cifra del texto y la de DATOS si aplica, "sugerencia": qué cambiar}.
PARAMETROS_OFICIALES: ${JSON.stringify(parametrosOficiales(P,C))}
DATOS: ${JSON.stringify(resumen(P,C))}
FICHA: ${JSON.stringify(ficha||[])}
TEXTOS: ${JSON.stringify(filtra(TX))}
ALTERNATIVAS: ${JSON.stringify(filtra(AL))}`;
 const r=await pide(sample,prompt,'auditor');const s=String(r&&r.text||'');const j=s.slice(s.indexOf('['),s.lastIndexOf(']')+1);
 let arr=[];try{arr=JSON.parse(j)}catch(e){arr=[]}
 const keys=new Set(campos(P).map(x=>x[0]).concat(altCampos(P).map(x=>x[0])));
 return (Array.isArray(arr)?arr:[]).filter(o=>o&&o.observacion&&!FUERA_ALCANCE.test(String(o.observacion)+' '+String(o.sugerencia||''))).slice(0,8).map(o=>clasificarObs(P,{campo:keys.has(o.campo)?o.campo:'',nivel:o.gravedad==='error'?'error':'aviso',t:String(o.observacion),sug:String(o.sugerencia||''),tipo:TIPOS.includes(o.tipo)?o.tipo:''}))
  .filter(o=>!parcial||!o.campo||soloCampos.includes(o.campo))}
/* ---------- Memoria de la auditoría: huellas por sección y observaciones cerradas ---------- */
const hsh=x=>{const t=String(x==null?'':x);let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return String(h)};
function huellas(P){const o={};campos(P).concat(altCampos(P)).forEach(([k])=>{o[k]=hsh(txt(get(P,k)))});return o}
const huellaCampo=(P,k)=>hsh(txt(get(P,k)));
/* Firma de los DATOS (cifras y parámetros), sin los textos redactados: reescribir una sección no cambia los DATOS. */
function datosSig(P,eng){try{const C=eng.calc(P),r=resumen(P,C);delete r.datos_del_formulador;return hsh(JSON.stringify(r,(k,v)=>/^(descripcion|diferencia|solucion|supuesto|regla_|instruccion)/.test(k)||(typeof v==='string'&&v.length>160)?undefined:v))}catch(e){return ''}}
const idObs=o=>(o.campo||'-')+'|'+hsh(String(o.t||'').toLowerCase().replace(/[^a-záéíóúñ0-9]/g,'').slice(0,80));
/* Cierra una observación: no se reabre mientras la sección y los DATOS sigan iguales. */
function cerrarObs(P,eng,o){P.obsCerradas=(P.obsCerradas||[]).filter(c=>c.id!==idObs(o));P.obsCerradas.push({id:idObs(o),campo:o.campo||'',hash:o.campo?huellaCampo(P,o.campo):'',datos:datosSig(P,eng),t:String(o.t||'').slice(0,200),fecha:new Date().toISOString()});P.obsCerradas=P.obsCerradas.slice(-60)}
function reabrirObs(P,o){P.obsCerradas=(P.obsCerradas||[]).filter(c=>c.id!==idObs(o))}
function cerradaVigente(P,ds,o){return (P.obsCerradas||[]).some(c=>c.datos===ds&&((o.campo&&c.campo===o.campo&&c.hash===huellaCampo(P,o.campo))||c.id===idObs(o)))}
/* ---------- Correcciones accionables: cada observación es sin IA, con IA o del usuario ---------- */
const TIPOS=['auto_deterministico','auto_ia','accion_usuario'];
function altCampos(P){if(P.g&&Array.isArray(P.g.alts))return P.g.alts.map((a,i)=>['g.alts.'+i+'.desc','Descripción de la alternativa '+(i+1)]);if(P.v&&P.v.via)return [['v.alt1.desc','Descripción de la alternativa 1'],['v.alt2.desc','Descripción de la alternativa 2']];return []}
function altKey(P){if(P.v&&P.v.via)return ['v.altJust',altJustCalc];if(P.g)return ['g.altJust',altJustGen];return ['textos.altJust',altJustSar]}
const DOC_USR=/ficha|certificad|acuerdo del concejo|concejo municipal|CIP|dominio|comodato|factibilidad|encuesta|visaci[oó]n|tasaci[oó]n|plano|aval[uú]o|levantar|adjunt|documento|respald(?:ar|o) con planilla|terreno/i;
const DET_RE=/\(\s*\d[\d.]*\s*m\)\s*\(a\s*\d|nombres? duplicad|distancias? duplicad|no coincide con (?:la demanda|los DATOS)|cifra de [\d.]+ no tiene respaldo|se declaran [\d.]+ beneficiarios/i;
/* Campo donde vive el texto observado, si el analista no lo dijo. */
function campoObs(P,t){const ks=new Set(campos(P).map(x=>x[0]).concat(altCampos(P).map(x=>x[0]))),pick=(...L)=>L.find(k=>ks.has(k))||'';
 const m=t.match(/alternativa\s*(\d)/i);
 if(m&&/descri|una sola l[ií]nea|detalle|qu[eé] se repone|compon/i.test(t))return pick(P.g?'g.alts.'+(+m[1]-1)+'.desc':'v.alt'+m[1]+'.desc');
 if(/CAE|VAC|O&M|operaci[oó]n y mantenci|vida [uú]til|valor residual|alternativa/i.test(t))return pick(altKey(P)[0]);
 if(/situaci[oó]n base/i.test(t))return pick('g.situacionBase','textos.alternativaBase');
 if(/[aá]rbol|causa/i.test(t))return pick('problema.causas');if(/efecto/i.test(t))return pick('problema.efectos');
 if(/oferta|recinto|catastro/i.test(t))return pick('g.ofertaDesc','textos.oferta','v.situacion');
 if(/demanda|d[eé]ficit|densidad/i.test(t))return pick('g.demandaDesc','textos.alcance','v.benefJust');
 if(/problema central/i.test(t))return pick('problema.central');if(/objetivo/i.test(t))return pick('objetivos.general');
 if(/beneficiari|[aá]rea de influencia/i.test(t))return pick('v.benefJust','g.demandaDesc','textos.alcance');return ''}
function clasificarObs(P,o){const t=o.t+' '+(o.sug||''),guess=o.campo||campoObs(P,o.t)||campoObs(P,t);
 if(!o.tipo)o.tipo=DET_RE.test(t)?'auto_deterministico':DOC_USR.test(o.sug||'')&&!/redacci|reescrib|describ|explic|justific/i.test(o.sug||'')?'accion_usuario':guess?'auto_ia':'accion_usuario';
 if(!o.campo&&o.tipo!=='accion_usuario')o.campo=guess;if(o.tipo==='auto_ia'&&!o.campo)o.tipo='accion_usuario';return o}
const montos=t=>(String(t||'').match(/\$\s?\d{1,3}(?:\.\d{3})+/g)||[]).map(x=>x.replace(/\D/g,''));
const vidas=t=>(String(t||'').match(/vida [uú]til[^.]{0,50}?\b(\d{1,2}) años/gi)||[]).map(x=>x.match(/(\d{1,2}) años/)[1]);
/* ¿El texto de alternativas cita CAE, VAC, O&M o vida útil que no son los del motor? Devuelve el texto del motor para reemplazarlo. */
function motorDesfasado(P,eng){const [k,fn]=altKey(P),cur=txt(get(P,k));if(!cur.trim())return null;const nuevo=fn(P);if(!nuevo)return null;
 let C={};try{C=eng.calc(P)}catch(e){}const V=vista(P,C),ok=new Set(montos(nuevo).concat([V.monto].filter(Boolean).map(x=>String(Math.round(x)))));
 const malos=montos(cur).filter(m=>+m>=10000&&!ok.has(m)),vOk=new Set(vidas(nuevo)),vMal=vidas(cur).filter(v=>vOk.size&&!vOk.has(v));
 if(!malos.length&&!vMal.length)return null;return {k,nuevo,malos:malos.map(m=>'$'+fmtN(+m)),vidas:vMal}}
/* Corrección guiada por la observación: "indica 2.100 beneficiarios … los DATOS indican 7.202" → cambia 2.100 por 7.202
   en todas las secciones y descripciones de alternativas (también las editadas a mano; queda Deshacer). */
function corregirSegunObs(P,eng,o){let C={};try{C=eng.calc(P)}catch(e){}const V=vista(P,C),ok=cifrasOK(P,V).filter(x=>x>0);
 const nums=(String(o.t||'')+' '+String(o.sug||'')).match(/\d{1,3}(?:\.\d{3})+|\d{3,}/g)||[];const vals=nums.map(x=>({raw:x,n:num(x)})).filter(x=>x.n>=50&&!(x.n>=1990&&x.n<=2100&&!/\./.test(x.raw)));
 const bueno=vals.find(x=>cerca(x.n,V.benef))||vals.find(x=>ok.some(y=>cerca(x.n,y)));if(!bueno)return [];
 const malos=[...new Set(vals.filter(x=>!ok.some(y=>cerca(x.n,y))).map(x=>x.n))];if(!malos.length)return [];
 const L=Object.fromEntries(campos(P).concat(altCampos(P))),log=[];
 Object.keys(L).forEach(k=>{const v0=get(P,k);if(v0==null)return;const t0=txt(v0);let t=t0;
  malos.forEach(n=>{const R=new RegExp('(^|[^\\d.])('+fmtN(n).replace(/\./g,'\\.')+'|'+n+')(?=\\s*(?:\\S+\\s+){0,3}?(?:beneficiari|habitante|persona|usuari'+(cerca(bueno.n,V.benef)?'(?!os?(?:-hora|\\s+anuales))':'')+'|poblaci|vecin))','gi');t=t.replace(R,(m,a)=>a+fmtN(bueno.n))});
  if(t!==t0){setp(P,k,Array.isArray(v0)?t.split('\n'):t);log.push({tipo:'sin IA',campo:k,titulo:L[k]||k,obs:['Cifra '+malos.map(fmtN).join(', ')+' → '+fmtN(bueno.n)+' según la observación del analista'],antes:t0})}});
 return log}
/* Corrige sin IA y deja cada cambio con su texto anterior para poder deshacerlo. */
function corregirSinIA(P,eng,onEdit){const L=Object.fromEntries(campos(P).concat(altCampos(P))),ks=Object.keys(L),ak=altKey(P)[0];if(!ks.includes(ak))ks.push(ak);
 const orig={},mot={},snap=()=>Object.fromEntries(ks.map(k=>[k,JSON.stringify(get(P,k)==null?'':get(P,k))]));ks.forEach(k=>orig[k]=txt(get(P,k)));
 const paso=(m,fn)=>{const a=snap();try{fn()}catch(e){console.warn('corregirSinIA',m,e)}const b=snap();ks.forEach(k=>{if(a[k]!==b[k])(mot[k]=mot[k]||[]).push(typeof m==='function'?m(k):m)})};
 paso('Beneficiarios y marcadores igualados a los datos del estudio',()=>arreglosRapidos(P,eng,null));
 paso('Beneficiarios de las alternativas igualados a los datos del estudio',()=>{let C={};try{C=eng.calc(P)}catch(e){}const V=vista(P,C);if(V.benef>0)benefMalos(P,V,altCampos(P)).forEach(m=>{const t=txt(get(P,m.k));if(t.includes(m.raw))setp(P,m.k,t.split(m.raw).join(m.raw.replace(/^[\d.]+/,fmtN(V.benef))))})});
 paso('Cifras de demanda y oferta igualadas al motor',()=>{if(P.g&&typeof root.fixCifras==='function')root.fixCifras(P)});
 paso('Oferta efectiva igualada a la del catastro',()=>{const O=root.PerfilaOferta&&root.PerfilaOferta.calc(P);if(O&&O.aplica)ks.forEach(k=>{const v=get(P,k);if(typeof v==='string'){const d=root.PerfilaOferta.alinear(v,O);if(d!==v)setp(P,k,d)}})});
 const TX=root.PerfilaTxt;paso('Distancias y nombres duplicados limpiados (ej. «(140 m) (a 140 m)» → «(a 140 m)»)',()=>{if(TX&&TX.limpiarDistanciaDoble)ks.forEach(k=>{const v=get(P,k);if(typeof v==='string'){const d=TX.limpiarDistanciaDoble(v);if(d!==v)setp(P,k,d)}})});
 paso('Recintos del catastro con un solo conteo, notas editoriales y tablas Markdown retiradas',()=>{const Lm=LIMP(),G2c=typeof PerfilaG2!=='undefined'?PerfilaG2:null,TRc=typeof PerfilaTerr!=='undefined'?PerfilaTerr:null;if(!Lm)return;const cc=G2c&&TRc&&TRc.catConteo&&((P.ev||{}).cat||[]).length?TRc.catConteo(G2c.recintosCat(P),P.claves):null;
  ks.forEach(k=>{const v=get(P,k);if(typeof v!=='string'||!v.trim())return;let d=v;if(/causas|efectos/.test(k))d=d.split('\n').filter(l=>!Lm.esMeta(l)).join('\n');else d=Lm.sinMeta(d).texto;if(esCampoCelda(k))d=Lm.sinTablaMd(d);if(cc&&cc.total)d=Lm.corregirConteoRecintos(d,cc).texto;if(d!==v)setp(P,k,d)})});
 const md=motorDesfasado(P,eng);if(md)paso('CAE, VAC, O&M y vida útil sincronizados con el motor de cálculo'+(md.malos.length?' (cifras sin respaldo: '+md.malos.slice(0,4).join(', ')+')':''),()=>setp(P,md.k,md.nuevo));
 const log=[];ks.forEach(k=>{if(mot[k]){log.push({tipo:'sin IA',campo:k,titulo:L[k]||k,obs:mot[k],antes:orig[k]});onEdit&&onEdit(k)}});return log}

/* Observaciones críticas del checklist, sin repetir la misma acción. */
function criticas(P,eng){const vis=new Set();return auditar(P,eng).items.filter(x=>x.ok===false&&x.nivel==='error').filter(x=>{const k=x.accion||x.t;if(vis.has(k))return false;vis.add(k);return true})}
/* Un botón para todo lo que se puede resolver sin IA y sin un dato nuevo: repite hasta que no cambia nada más.
   Devuelve cada texto cambiado con su versión anterior, para deshacer. Si aparece una observación que antes no estaba, deja todo como estaba. */
function corregirTodo(P,eng){const L=Object.fromEntries(campos(P).concat(altCampos(P),[altKey(P)[0],'objetivos.especificos','problema.det'].map(k=>[k,{'objetivos.especificos':'Objetivos específicos','problema.det':'Árbol de problemas desarrollado'}[k]||'Justificación de la alternativa seleccionada'])));(eng.estCampos?eng.estCampos():[]).forEach(k=>L[k]=({'g.alts':'Costos de las alternativas',inv:'Presupuesto de inversión',gantt:'Cronograma'})[k]||'');const ks=Object.keys(L);
 const foto=()=>Object.fromEntries(ks.map(k=>[k,JSON.stringify(get(P,k))])),A0=foto(),antes0=criticas(P,eng);estimarDatos(P,eng).forEach(x=>{L[x.campo]=L[x.campo]||x.titulo});
 const A=foto(),antes=criticas(P,eng); // lo que se deshace si algo empeora son los textos, no los costos estimados
 const pon=j=>ks.forEach(k=>{if(JSON.stringify(get(P,k))!==j[k])setp(P,k,j[k]===undefined?undefined:JSON.parse(j[k]))});
 for(let i=0;i<4;i++){const f=JSON.stringify(foto());corregirSinIA(P,eng,null);corrigeMontosBenef(P,eng);if(JSON.stringify(foto())===f)break}
 let quedan=criticas(P,eng);const ids=new Set(antes.map(x=>x.id.replace(/\d+$/,'')+(/^obs/.test(x.id)?x.t:'')));
 if(quedan.length>antes.length||quedan.some(x=>!ids.has(x.id.replace(/\d+$/,'')+(/^obs/.test(x.id)?x.t:'')))){pon(A);quedan=antes}
 const B=foto(),log=ks.filter(k=>A0[k]!==B[k]).map(k=>({campo:k,titulo:L[k]||k,antes:A0[k]===undefined?undefined:JSON.parse(A0[k])}));
 return {log,antes:antes0,quedan}}
/* Lo que el checklist observa y el estudio ya sabe: beneficiarios y montos citados, y la justificación de la alternativa que falta. */
function corrigeMontosBenef(P,eng){let C={};try{C=eng.calc(P)}catch(e){}const V=vista(P,C),cambia=(k,a,b)=>{const v=get(P,k),t=txt(v);if(!t.includes(a))return;const n=t.split(a).join(b);setp(P,k,Array.isArray(v)?n.split('\n'):n)};
 if(V.benef>0)benefMalos(P,V).forEach(m=>cambia(m.k,m.raw,m.raw.replace(/^[\d.]+/,fmtN(V.benef))));
 const it=auditar(P,eng).items,mal=id=>it.some(x=>x.id===id&&x.ok===false);
 // Solo el monto que la oración presenta como total del proyecto; un costo de operación, un CAE u otra partida no se tocan.
 if(V.monto>0&&mal('montoTxt'))montosMalos(P,V,C).forEach(m=>{const v=get(P,m.k),t=txt(v),n=t.split(/(?<=[.!?])(?=\s)|(?=\n)/).map(o=>o.includes(m.raw)&&/inversi[oó]n|costo total|monto|presupuesto|valor total/i.test(o)&&!/\bCAE\b|\bVAC\b|\bVAN\b|mantenci|operaci|anual|neto|costo directo|alternativa/i.test(o)?o.split(m.raw).join('$'+fmtN(V.monto)):o).join('');if(n!==t)setp(P,m.k,Array.isArray(v)?n.split('\n'):n)});
 if(mal('altJust')){const [k,fn]=altKey(P);if(!escrito(P,k)||!txt(get(P,k)).trim()){const n=fn(P);if(n)setp(P,k,n)}}}

/* Lo que se sabe de cada alternativa para describirla: montos por asignación, partidas del presupuesto oficial (alternativa 1) y la solución de la otra. */
function datosAlternativa(P,campo){const m=/(?:^|\.)alts?\.?(\d+)\.desc$/.exec(campo);if(!m)return null;const via=/^v\./.test(campo),n=via?+m[1]:+m[1]+1,CH=typeof PerfilaCoh!=='undefined'?PerfilaCoh:null;
 const L=via?[P.v&&P.v.alt1,P.v&&P.v.alt2]:(P.g&&P.g.alts)||P.alts||[],a=L[n-1]||{},corta=(x,i)=>{const d=String((x&&x.desc)||'');return CH?CH.descCorta(d,via||P.g?P:null,i):d.slice(0,420)};
 const mo={};[['obra','obras_civiles'],['eqm','equipamiento'],['eq','equipos']].forEach(([k,t])=>{if(num(a[k]))mo[t]='$'+fmt(num(a[k]))});
 return {alternativa:n,nombre:a.nombre||'',proceso_de_la_iniciativa:CH&&(P.g||P.v)?CH.proceso(P):'',solucion_definida:CH&&P.g?CH.altDef(P,n-1):corta(a,n-1),componentes_con_monto:Object.keys(mo).length?mo:undefined,
  partidas_del_presupuesto_oficial:n===1?((P.pptoDet||{}).items||[]).map(x=>x&&x[1]).filter(Boolean).slice(0,40):undefined,
  otras_alternativas:L.map((x,i)=>i===n-1||!x?null:{alternativa:i+1,solucion:corta(x,i),partidas:i===0?((P.pptoDet||{}).items||[]).map(y=>y&&y[1]).filter(Boolean).slice(0,40):undefined}).filter(Boolean)}}
// "Título: explicación": el árbol muestra solo el título y la explicación pasa a su desarrollo. Antes el párrafo entero quedaba como título.
function separaTitulo(l,P,campo){const s=String(l||'').replace(/^[-•*]\s*|^\d+[.)]\s*/,'').trim(),i=s.indexOf(': ');let t=s,d='';if(i>0&&s.slice(0,i).split(/\s+/).length<=22){t=s.slice(0,i).trim();d=s.slice(i+2).trim()}
 if(!d)return t;d=d.charAt(0).toUpperCase()+d.slice(1);if(!/[.!?]$/.test(d))d+='.';
 const k=/causas/.test(campo)?'c':'e',pr=P.problema=P.problema||{},det=pr.det=pr.det||{},L=det[k]=(det[k]||[]).slice(),j=L.findIndex(x=>x&&norma(x.t)===norma(t));if(j>=0)L[j]={...L[j],d};else L.push({t,d});return t}
const norma=x=>String(x||'').replace(/\s+/g,' ').replace(/[.\s]+$/,'').trim().toLowerCase();
async function redactor(sample,P,eng,campo,obs,opt){opt=opt||{};const C=eng.calc(P),V=vista(P,C),L=Object.fromEntries(campos(P).concat(altCampos(P)));
 const cur=txt(get(P,campo));
 const reg=REGLAS.replace('{B}',V.benef?fmt(V.benef):'[DATO PENDIENTE]').replace('{M}',V.monto?'$'+fmt(V.monto):'[DATO PENDIENTE]');
 const forma=/causas|efectos/.test(campo)?'Entrega '+(/causas/.test(campo)?'una causa':'un efecto')+' por línea (entre 4 y 6), sin viñetas ni numeración, con este formato exacto: título de máximo 12 palabras, dos puntos y una explicación de 40 a 90 palabras con su dato y su fuente. Conserva palabra por palabra el título de los que no cambian.':campo==='meta.nombre'?'Entrega solo el nombre en una línea: proceso + objeto + localización (sector y comuna), sin comillas.':'Entrega solo el texto final, en párrafos separados por una línea en blanco, sin títulos.';
 const DA=opt.obligatoria?datosAlternativa(P,campo):null;
 const prompt=`Eres el redactor técnico de un estudio preinversional chileno (Sistema Nacional de Inversiones / Gobierno Regional). Corrige "${L[campo]||campo}" según estas observaciones del analista${opt.obligatoria?' (CORRECCIÓN OBLIGATORIA: el texto nuevo debe resolver cada punto; usa solo las cifras de DATOS, que vienen del motor de cálculo, y si falta un dato, omite esa afirmación)':''}:
${obs.map(o=>'- '+o.t+(o.sug?' → '+o.sug:'')).join('\n')}
${reg}
Un solo mensaje por párrafo, expresado en su primera oración; define las siglas; si una afirmación no tiene respaldo en los datos, suavízala o elimínala.
${forma}
${GU()?GU().paraCampo(P,campo):''}${opt.obligatoria?'No escribas marcas [DATO PENDIENTE] ni anuncies qué dato falta: esta instrucción prevalece sobre la anterior. Escribe solo lo que se puede afirmar con los datos.\n':''}${DA?ESTDE(campo)+' Puedes nombrar las obras propias de ese tipo de intervención, sin inventar cantidades, especificaciones, marcas ni costos.\nALTERNATIVA QUE DEBES DESCRIBIR: '+JSON.stringify(DA)+'\n':''}${PROSA[campo]&&campo!=='problema.central'?planPara(P,campo)+'\n':''}DATOS: ${JSON.stringify(opt.obligatoria&&/alternativ|CAE|VAC|O&M|mantenci|vida/i.test(obs.map(o=>o.t+' '+(o.sug||'')).join(' '))?resumen(P,C):resumenPara(P,C,campo))}
TEXTO ACTUAL: ${cur||'(vacío)'}`;
 const r=await pide(sample,prompt,'corregir');let s=String(r&&r.text||'').trim().replace(/^```\w*\n?|```$/g,'').trim(),faltan=[];
 // Una marca bajaba el checklist y el texto pedido por el usuario se descartaba: lo que falta va a la hoja de revisión interna.
 if(opt.obligatoria&&LIMP()){const q=LIMP().sinPendientes(s);s=q.texto;faltan=q.faltan}
 if(campo==='meta.nombre')s=s.split('\n')[0].replace(/^["“]|["”]$/g,'');else if(/causas|efectos/.test(campo))s=limpio(s).split('\n').map(l=>l.trim()).filter(l=>l&&!esMetaL(l)&&!(/causas/.test(campo)?/^(efectos?|árbol|arbol|fines?|objetivos?)\b/i:/^(causas?|árbol|arbol|objetivos?)\b/i).test(l)).map(l=>separaTitulo(pulir(sinAutocritica(l,P,campo),P,campo),P,campo)).filter(Boolean).join('\n');else s=pulir(sinAutocritica(limpio(s),P,campo),P,campo);
 if(esCampoCelda(campo)&&LIMP())s=LIMP().sinTablaMd(s);
 if(faltan.length){P.revNotas=P.revNotas||{};P.revNotas[campo]=(P.revNotas[campo]||[]).concat(faltan.map(d=>'Dato que faltó al redactar (no se escribió en el texto): '+d)).slice(-12)}
 return s}

/* Ciclo completo: checklist → analista IA → redactor corrige → se repite (máx. rondas). onStep(msg) informa avance. */
/* Ciclo: checklist → analista IA (una vez, y solo si el texto cambió desde la última revisión) → el redactor corrige en paralelo
   solo los campos observados → ronda 2 solo para lo que el checklist aún marca. Las observaciones IA de nivel aviso no se reescriben: van a la hoja interna. */
const firma=P=>{const t=JSON.stringify(textos(P))+JSON.stringify([P.v&&[P.v.benefDir,P.v.montoEst,P.v.alt1,P.v.alt2,P.v.mantCosto],P.g&&[P.g.benef],P.claves&&[P.claves.comuna,P.claves.erd,P.claves.pladeco]]);let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return String(h)};
async function ciclo(sample,P,eng,opts){const o=opts||{};estimarDatos(P,eng);arreglosRapidos(P,eng,o.onEdit);const rondas=o.rondas||2,log=[],antes=auditar(P,eng);let det=antes,ia=[];
 const step=m=>{o.onStep&&o.onStep(m)},L=Object.fromEntries(campos(P));
 for(let r=0;r<rondas;r++){
  if(r===0){const prev=P.auditoria,H=huellas(P),ds=datosSig(P,eng),prevH=prev&&prev.huellas,base=prev&&Array.isArray(prev.iaTodo)?prev.iaTodo:[];
   const cambiados=prevH&&prev.datosSig===ds?Object.keys(H).filter(k=>H[k]!==prevH[k]):null;
   // se conservan las observaciones previas de secciones que no cambiaron (y las corregidas, para poder deshacerlas)
   const quedan=cambiados?base.filter(x=>!x.campo||!cambiados.includes(x.campo)||x.estado==='corregida'):[];
   if(!sample){ia=quedan}
   else if(cambiados&&!cambiados.length){ia=quedan;step('Sin cambios desde la última revisión: no se vuelve a auditar.')}
   else{step(cambiados?`El analista revisa solo lo que cambió (${cambiados.length} sección${cambiados.length>1?'es':''})…`:'El analista revisa el borrador completo…');
    const nuevas=await auditorIA(sample,P,eng,det,o.ficha,cambiados,quedan.filter(x=>x.estado!=='corregida')).catch(()=>[]);
    const ya=new Set(quedan.map(idObs));ia=quedan.concat(nuevas.filter(x=>!ya.has(idObs(x))&&!cerradaVigente(P,ds,x)))}
   ia=ia.map(x=>x.tipo?x:clasificarObs(P,x))}
  const porCampo={};det.items.filter(x=>x.ok===false&&x.quien==='redactor'&&x.campo).forEach(x=>(porCampo[x.campo]=porCampo[x.campo]||[]).push({t:x.t,sug:x.det}));
  const ks=Object.keys(porCampo).filter(k=>!usr(P,k));if(!ks.length||!sample)break;
  step(`Ronda ${r+1}: el redactor corrige ${ks.length} sección${ks.length>1?'es':''} observada${ks.length>1?'s':''}: ${ks.map(k=>'"'+(L[k]||k)+'"').join(', ')}…`);
  const cola=ks.slice();await Promise.all([0,1,2].map(async()=>{while(cola.length){const k=cola.shift();
   try{const nuevo=await redactor(sample,P,eng,k,porCampo[k]);if(nuevo&&nuevo!==txt(get(P,k))){const prev=txt(get(P,k));setp(P,k,Array.isArray(get(P,k))?nuevo.split('\n').filter(Boolean):nuevo);o.onEdit&&o.onEdit(k);log.push({ronda:r+1,campo:k,titulo:L[k]||k,obs:porCampo[k].map(x=>x.t),antes:prev})}}catch(e){log.push({ronda:r+1,campo:k,error:String(e&&e.code||e)})}}}));
  const det2=auditar(P,eng);
  // guardia de convergencia: si la ronda baja el cumplimiento, se deshace
  if(det2.score<det.score){log.filter(l=>l.ronda===r+1&&l.antes!=null&&!l.error).forEach(l=>{setp(P,l.campo,Array.isArray(get(P,l.campo))?l.antes.split('\n'):l.antes);l.error='revertida: bajaba el cumplimiento'});step('La corrección bajaba el cumplimiento: se mantuvo el texto anterior.');break}
  det=det2;
  if(!det.items.some(x=>x.ok===false&&x.quien==='redactor'))break}
 step('Listo');
 return {antes:{score:antes.score,errores:antes.errores},despues:det,ia,iaTodo:ia,huellas:huellas(P),datosSig:datosSig(P,eng),firma:firma(P),correcciones:log,fecha:new Date().toISOString(),conIA:!!sample}}



/* ---------- Redactor: escribe el preinversional ---------- */
const PROSA={'textos.politica':'el marco de política y la pertinencia de la iniciativa (3 a 4 párrafos)','textos.alcance':'el alcance de la iniciativa (2 párrafos)','textos.oferta':'la oferta actual del servicio (2 a 3 párrafos)','textos.localizacion':'la localización y el terreno (2 párrafos)','textos.alternativaBase':'la situación base optimizada y por qué no resuelve el problema (2 párrafos)',
 'g.ofertaDesc':'la descripción de la oferta actual (2 a 3 párrafos)','g.demandaDesc':'la descripción de la demanda y su proyección (2 a 3 párrafos)','g.situacionBase':'la situación base optimizada (2 párrafos)','g.terreno':'el terreno y su disponibilidad (1 a 2 párrafos)','g.gestion':'el modelo de gestión y operación (2 párrafos)','g.finOp':'el financiamiento de la operación y mantención (1 a 2 párrafos)',
 'v.situacion':'la situación actual (3 a 4 párrafos)','v.justificacion':'la justificación de la iniciativa (2 a 3 párrafos)','v.descripcion':'la descripción del proyecto (2 a 3 párrafos)','v.terrenoTxt':'el terreno y su disponibilidad (1 a 2 párrafos)','v.mantTxt':'la operación y mantención (1 a 2 párrafos)','v.difusionTxt':'el plan de difusión (1 a 2 párrafos)','v.altJust':'la justificación técnica y económica de la alternativa seleccionada frente a la descartada (3 a 4 párrafos): qué solución técnica es cada una, diferencias de inversión, mantención, vida útil y valor residual, el VAC y el CAE de cada una, por qué se elige la de menor CAE y qué supuestos se usaron','g.altJust':'la justificación técnica y económica de la alternativa seleccionada frente a la descartada (3 a 4 párrafos): qué solución técnica es cada una, diferencias de inversión, mantención, vida útil y valor residual, el VAC y el CAE de cada una, por qué se elige la de menor CAE y qué supuestos se usaron','textos.altJust':'la justificación técnica y económica de la alternativa seleccionada frente a la descartada (3 a 4 párrafos): qué solución técnica es cada una, diferencias de inversión, mantención, vida útil y valor residual, el costo anual equivalente y el CEA de cada una, por qué se elige la de menor CEA y qué supuestos se usaron','v.benefJust':'el fundamento del área de influencia y de los beneficiarios (2 párrafos): qué zonas o unidades vecinales se eligieron y por qué (distancia, acceso, uso esperado), su población por sexo y edad según el Censo 2024, y por qué los indirectos corresponden a la comuna','problema.central':'el problema central en una sola oración de máximo 35 palabras, como situación negativa que vive la población, sin plantearlo como falta de la solución'};

/* Estructura retórica por sección (adaptada de la habilidad research-paper-writing al preinversional). */
const ESTILO={
 sit:'Estructura: (1) parte de lo general, la importancia del servicio para la población, citando una cifra; (2) baja al caso específico de la comuna y el sector; (3) expone la brecha con evidencia, separándola en puntos: "En primer lugar…", "En segundo lugar…", "Por último…".',
 just:'Estructura: (1) el problema concreto que obliga a intervenir, con su evidencia; (2) por qué las medidas actuales o la situación base optimizada no lo resuelven; (3) qué hace la iniciativa y qué ventaja tiene frente a no hacer nada.',
 desc:'Estructura cada componente del proyecto con tres elementos: motivación (qué problema resuelve), diseño (qué se construye, adquiere o ejecuta, con cantidades) y ventaja (por qué es la mejor opción frente a las alternativas).',
 ofe:'Estructura: (1) qué oferta existe hoy, con cantidades y capacidad; (2) en qué condición está y qué limita su uso; (3) la brecha que deja frente a la demanda.',
 dem:'Estructura: (1) quién demanda el servicio y cuántos son, con fuente y año; (2) cómo se calcula y proyecta la demanda; (3) qué déficit resulta frente a la oferta.',
 gen:'Estructura: una idea por párrafo; abre con la afirmación principal y respáldala con datos; cierra conectando con el problema central.'};
const ES_ALTDESC=/(?:^|\.)alts?\.?\d+\.desc$/;
const ESTDE=k=>k==='problema.central'?'Estructura: una sola oración, sin párrafos adicionales, sin causas, sin efectos, sin la solución y sin citas de fuente entre paréntesis.':ES_ALTDESC.test(k)?'Estructura: un solo párrafo de 60 a 110 palabras con las obras de esta alternativa, sus materiales y en qué se diferencia de la otra. Respeta el proceso de la iniciativa (un mejoramiento interviene lo existente: no es construcción nueva). No repitas inversión, VAC, CAE, déficit, población, catastro, ERD, PLADECO ni cambio climático: tienen su propio capítulo.':/altJust/.test(k)?'Estructura: (1) las dos alternativas y en qué se diferencian técnicamente; (2) la comparación de costos a precios sociales con VAC, CAE y CAE por beneficiario, citando las cifras exactas; (3) la decisión y sus razones (mantención, vida útil, riesgo) y los supuestos y su respaldo. Si los datos traen el costo equivalente por atención (CEA) en lugar del CAE por beneficiario, usa solo el CEA y no hables de CAE por beneficiario.':/benefJust/.test(k)?'Estructura: (1) criterio para delimitar el área de influencia y las zonas elegidas; (2) población directa con su desagregación por sexo y edad, fuente y año; (3) población indirecta y por qué no se sobredimensiona.':/situacion|politica|alcance/.test(k)?ESTILO.sit:/justificacion|alternativaBase|situacionBase|problema/.test(k)?ESTILO.just:/descripcion|desc$|gestion|mantTxt|terreno|localizacion|difusion/.test(k)?ESTILO.desc:/oferta/i.test(k)?ESTILO.ofe:/demanda/i.test(k)?ESTILO.dem:ESTILO.gen;
/* Plan del documento: cada tema y cada cifra tiene un solo capítulo dueño; los demás solo remiten a él. */
const TEMAS=[
 ['diagnostico','el diagnóstico de la situación actual: oferta existente, su estado, la brecha y la evidencia de terreno; pobreza y vulnerabilidad de la comuna',/situacion$|g\.ofertaDesc|textos\.oferta/],
 ['politica','las orientaciones y políticas del sector que respaldan la iniciativa, sin repetir cifras del diagnóstico, la demanda ni el déficit',/textos\.politica/],
 ['poblacion','la población del área de influencia, su desagregación por sexo y edad y los beneficiarios directos e indirectos',/benefJust|g\.demandaDesc|textos\.alcance/],
 ['pertinencia','por qué intervenir: el problema, por qué la situación base no lo resuelve y la coherencia con la ERD y el PLADECO',/justificacion|alternativaBase|situacionBase/],
 ['solucion','qué se construye o adquiere: componentes, cantidades, especificaciones y presupuesto por partida',/descripcion$/],
 ['terreno','la localización, el terreno, su dominio y la normativa del PRC',/terrenoTxt|g\.terreno|localizacion/],
 ['alternativas','la comparación de alternativas: inversión, mantención, vida útil, valor residual, VAC, CAE y CAE por beneficiario, y la elección',/altJust/],
 ['operacion','la operación y mantención: quién la financia, costo anual y modelo de gestión',/mantTxt|g\.gestion|g\.finOp/],
 ['difusion','el plan de difusión',/difusionTxt/]];
function planDoc(P){const ks=campos(P).map(x=>x[0]).filter(k=>PROSA[k]&&k!=='problema.central'),L=Object.fromEntries(campos(P)),due={};
 TEMAS.forEach(([id,d,re])=>{const k=ks.find(x=>re.test(x));if(k)due[id]={campo:k,seccion:L[k],tema:d}});
 const orden=['diagnostico','poblacion','terreno','pertinencia','solucion','alternativas','operacion','difusion'].map(t=>due[t]&&due[t].campo).filter(Boolean);
 return {due,orden:orden.concat(ks.filter(k=>!orden.includes(k)))}}
function planPara(P,k,plan){plan=plan||planDoc(P);const mios=[],otros=[];Object.values(plan.due).forEach(d=>(d.campo===k?mios:otros).push(d));
 return `PLAN DEL DOCUMENTO (el estudio se lee como un todo; cada tema se desarrolla en un solo capítulo):
- Esta sección ("${(Object.fromEntries(campos(P)))[k]||k}") desarrolla: ${mios.length?mios.map(d=>d.tema).join('; '):'solo su propio tema'}.
- No desarrolles lo que corresponde a otras secciones; si lo necesitas, nómbralo en una oración y remite a ellas: ${otros.map(d=>`"${d.seccion}" (${d.tema})`).join('; ')}.
- Cada cifra se explica una vez, en la sección dueña de su tema; en las demás se usa el mismo valor sin volver a explicar su cálculo.`}
const primera=t=>String(t||'').split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean).map(p=>(p.match(/^.*?[.:;](?=\s+[A-ZÁÉÍÓÚÑ¿(]|\s*$)/)||[p])[0].trim().slice(0,220));
function yaEscrito(P,k,hechos){const L=Object.fromEntries(campos(P)),o={};(hechos||[]).filter(x=>x!==k).forEach(x=>{const t=txt(get(P,x));if(t)o[L[x]||x]=primera(t).slice(0,6)});return o}
const LIMP=()=>(typeof PerfilaLimpio!=='undefined'?PerfilaLimpio:null);
// Salida de la IA: sin bloques de código, sin títulos Markdown y sin notas editoriales o del auditor ("Se depuran del árbol…").
const limpio=t=>{let s=String(t||'').replace(/^```\w*\n?|```$/g,'').replace(/\*\*|__|^#+\s*/gm,'').trim();if(typeof PerfilaLimpio!=='undefined'&&PerfilaLimpio.sinListas)s=PerfilaLimpio.sinListas(s);const L=LIMP();if(L)s=L.sinMeta(s).texto.trim();return s};
const esMetaL=l=>{const L=LIMP();return !!(L&&L.esMeta(l))};
// Descripción de una alternativa: va en una celda del Word, así que no puede traer tablas Markdown (los indicadores ya están tabulados).
const esCampoCelda=c=>/(^|\.)alts?\b|alt\d\.desc|\.desc$/.test(String(c||''));
async function redactarCampo(sample,P,eng,k,ctxData){const C=eng.calc(P),V=vista(P,C),cur=txt(get(P,k));
 const reg=REGLAS.replace('{B}',V.benef?fmt(V.benef):'[DATO PENDIENTE]').replace('{M}',V.monto?'$'+fmt(V.monto):'[DATO PENDIENTE]');
 // Parte común a todas las secciones (va primero y se reutiliza desde la caché de la API); lo propio de la sección va después del corte.
 const base=resumen(P,C),extra={};if(base.alternativas){if(/altJust|alts\.\d+\.desc/.test(k))extra.alternativas=base.alternativas;else extra.alternativas_nota='La comparación de alternativas (inversión, mantención, vida útil, VAC y CAE) se desarrolla solo en el capítulo de evaluación de alternativas. En esta sección no la repitas; como máximo, remítete a ese capítulo en una oración.'}
 if(base.zona_area_influencia&&/benefJust|situacion|demanda|alcance|poblacion/.test(k))extra.zona_area_influencia=base.zona_area_influencia;delete base.alternativas;delete base.zona_area_influencia;
 const prompt=`Eres el redactor experto de estudios preinversionales del Sistema Nacional de Inversiones de Chile y de postulaciones al Gobierno Regional (FNDR, FRIL, Circular 33, FNDR 8%). Redactarás una sección del documento (se indica al final), con la profundidad de un formulador profesional: fundamenta cada afirmación con los datos entregados y cita la fuente y el año de cada cifra entre paréntesis, por ejemplo (INE, Censo 2024).
${reg}
Reglas de claridad: un solo mensaje por párrafo y ese mensaje en la primera oración; define cada sigla la primera vez (por ejemplo, Estrategia Regional de Desarrollo, ERD); une las oraciones con conectores de causa, contraste o consecuencia; usa los mismos términos que el resto del estudio. Cada afirmación debe tener respaldo en los datos entregados: si no lo tiene, suavízala o elimínala. Antes de responder, haz mentalmente un esquema inverso (idea de cada párrafo y su evidencia) y corrige el párrafo que no se conecte con el problema central.
Para comparar la pobreza de la comuna con la región usa solo las cifras regionales del mismo método (SAE); nunca pongas la cifra comunal SAE junto a la regional de la Encuesta Casen.
Evita lo que los analistas observan con frecuencia: ${obsGuia(P).join('; ')}.
No uses títulos, viñetas ni markdown. Párrafos separados por una línea en blanco. Si el texto actual trae datos correctos, consérvalos y amplíalos.
${esS31(P)?'Esta postulación es un proyecto menor a 5.000 UTM del Subtítulo 31 del FNDR: está exenta del informe del Ministerio de Desarrollo Social y Familia, se registra en el BIP con ese descriptor y la revisa directamente el Gobierno Regional. No menciones la recomendación RS, el RATE ni la SEREMI.\n':''}${P.v&&P.v.via?'Esta postulación es '+({fril:'un FRIL',c33:'una Circular 33',f8:'un concurso FNDR 8%'}[P.v.via]||'una postulación al Gobierno Regional')+': no requiere evaluación del Ministerio de Desarrollo Social ni ficha IDI ni recomendación RS; no los menciones.\n':''}${P.v&&P.v.via&&typeof PerfilaVia!=='undefined'&&PerfilaVia.guiaIA?PerfilaVia.guiaIA(P.v.via):''}DATOS DEL PROYECTO: ${JSON.stringify(base)}
FICHA TERRITORIAL (dato, valor, fuente, año): ${JSON.stringify((ctxData&&ctxData.ficha)||[])}
${P.ev?'EVIDENCIA DE TERRENO (catastro [recinto, tipo, estado, distancia m, obs], encuesta [pregunta, %], conteos [lugar, fecha, valor, unidad]): '+JSON.stringify(P.ev):''}
${ctxData&&ctxData.erd?'ESTRATEGIA REGIONAL: '+JSON.stringify(ctxData.erd):''}${CORTE}
SECCIÓN QUE DEBES REDACTAR: ${PROSA[k]}.
${ESTDE(k)}
${GU()?GU().paraCampo(P,k):''}${Object.keys(extra).length?'DATOS PROPIOS DE ESTA SECCIÓN: '+JSON.stringify(extra)+'\n':''}${planPara(P,k,ctxData&&ctxData.plan)}
LO QUE YA DICEN LAS OTRAS SECCIONES (idea de cada párrafo; no lo repitas, remite a ellas): ${JSON.stringify(yaEscrito(P,k,(ctxData&&ctxData.hechos)||campos(P).map(x=>x[0]).filter(x=>PROSA[x])))}
TEXTO ACTUAL: ${cur||'(vacío)'}`;
 const r=await pide(sample,prompt,'redactar');const z=pulir(sinAutocritica(limpio(r&&r.text),P,k),P,k);return k==='problema.central'?String(z||'').trim().split(/\n\s*\n/)[0]:z}


/* Árbol desarrollado: 4 a 6 causas y efectos, cada uno con un párrafo con evidencia propia (decisión de Gonzalo, 24-12-2026: menos y mejor respaldadas). Si quien formula ya escribió más de 6, se conservan todas. */
async function arbolDet(sample,P,eng,ctxData){const C=eng.calc(P),L=x=>String(x||'').split('\n').map(s=>s.trim()).filter(Boolean);
 const prompt=`Eres el redactor experto de estudios preinversionales del Sistema Nacional de Inversiones de Chile. Desarrolla el árbol de problemas de esta iniciativa como lo haría un formulador profesional.
Problema central: ${P.problema&&P.problema.central||'[DATO PENDIENTE]'}
Causas ya identificadas: ${JSON.stringify(L(P.problema&&P.problema.causas))}
Efectos ya identificados: ${JSON.stringify(L(P.problema&&P.problema.efectos))}
Tarea: entrega entre 4 y 6 causas (directas e indirectas) y entre 4 y 6 efectos. Conserva las ya identificadas, aunque sean más de 6, y agrega solo las que falten para llegar a ese rango, propias de esta tipología y de este territorio. Prefiere pocas y bien respaldadas: no agregues ninguna que no tenga un dato propio que la sostenga. Cada una lleva un título de máximo 12 palabras y una descripción de 60 a 120 palabras que explique el mecanismo (cómo la causa produce el problema, o cómo el problema produce el efecto) y lo respalde con los datos entregados, citando fuente y año entre paréntesis. Si falta un dato para respaldarla, no escribas esa oración: nunca dejes frases como "Para cuantificar esta causa se requiere…" ni anuncies qué dato falta; respalda la causa o el efecto con los datos que sí están. Toda oración debe quedar completa. No inventes cifras. Las causas no pueden ser la falta del proyecto. Cada elemento es una causa o un efecto del territorio: nunca una nota sobre el proceso de redacción (qué se quitó, depuró, corrigió o carece de respaldo).
Para cada efecto agrega también "f": el fin que corresponde a ESE MISMO efecto en el árbol de objetivos, redactado en positivo (situación lograda), de máximo 12 palabras. Para cada causa agrega "m": el medio que corresponde a ESA MISMA causa, en positivo y de máximo 12 palabras, o "" si es una condición de contexto que el proyecto no modifica (crecimiento de la población, densidad, pobreza).
No atribuyas crecimiento a la población comunal comparando el Censo 2024 con proyecciones del INE de base 2017: son bases distintas. No menciones un componente (por ejemplo, iluminación) como parte del proyecto si no está en el presupuesto.
No afirmes conductas ni usos del sector que los datos no muestran (grupos que se apropian del recinto, conflictos, viajes a otras comunas, deserción, delitos): si no hay encuesta, conteo o registro, explica solo el mecanismo, sin presentarlo como hecho. Cada causa y cada efecto usa una evidencia distinta: no repitas en más de dos de ellos el mismo dato (población, estado de los recintos, pobreza). El estado de recintos sin ficha verificada es preliminar.
${GU()?GU().paraCampo(P,'problema.det'):''}Responde solo JSON válido, sin markdown: {"c":[{"t":"…","d":"…","m":"…"}],"e":[{"t":"…","d":"…","f":"…"}]}
DATOS DEL PROYECTO: ${JSON.stringify(resumenPara(P,C,'arbol'))}
FICHA TERRITORIAL: ${JSON.stringify((ctxData&&ctxData.ficha)||[])}
EVIDENCIA DE TERRENO: ${JSON.stringify(P.ev||{})}`;
 const r=await pide(sample,prompt,'arbol');let t=limpio(r&&r.text);const i=t.indexOf('{'),j=t.lastIndexOf('}');if(i<0||j<i)throw new Error('json');
 const o=JSON.parse(t.slice(i,j+1)),ok=a=>(Array.isArray(a)?a:[]).filter(x=>x&&x.t&&x.d).map(x=>Object.assign({t:String(x.t).trim(),d:limpio(x.d)},x.f?{f:String(x.f).trim()}:{},x.m?{m:String(x.m).trim()}:{}));
 // El fin y el medio quedan junto a su efecto y su causa aunque la IA los entregue corridos.
 const CH=typeof PerfilaCoh!=='undefined'?PerfilaCoh:null,ali=(L,k)=>{if(CH&&L.some(x=>x[k]))CH.alinear(L,k).forEach((v,i)=>{if(v)L[i][k]=v;else delete L[i][k]});return L};
 const det={c:ali(ok(o.c).slice(0,Math.max(6,L(P.problema&&P.problema.causas).length)),'m'),e:ali(ok(o.e).slice(0,Math.max(6,L(P.problema&&P.problema.efectos).length)),'f')};if(det.c.length<3||det.e.length<3)throw new Error('pocas');return det}

/* Pasada final de coherencia: lee el informe completo una vez y elimina repeticiones y contradicciones.
   Detección local primero (oraciones casi iguales entre secciones, cifras de alternativas fuera de su capítulo) para que la IA revise poco y barato. */
const oraciones=t=>String(t||'').replace(/\n+/g,' ').split(/(?<=[.;])\s+(?=[A-ZÁÉÍÓÚÑ¿(])/).map(x=>x.trim()).filter(x=>x.length>30);
const tok=x=>new Set(x.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').match(/[a-z0-9]{4,}/g)||[]);
const jac=(a,b)=>{let i=0;a.forEach(x=>{if(b.has(x))i++});return i/Math.max(1,a.size+b.size-i)};
function repetidos(P,plan){const L=Object.fromEntries(campos(P)),ks=campos(P).map(x=>x[0]).filter(k=>PROSA[k]&&k!=='problema.central'&&txt(get(P,k))),O=[];ks.forEach(k=>oraciones(txt(get(P,k))).forEach(o=>O.push({k,o,t:tok(o)})));
 const out=[],alt=plan&&plan.due.alternativas&&plan.due.alternativas.campo;
 for(let i=0;i<O.length;i++)for(let j=i+1;j<O.length;j++)if(O[i].k!==O[j].k&&O[i].t.size>5&&jac(O[i].t,O[j].t)>0.5)out.push({tipo:'repetida',seccion:L[O[j].k],oracion:O[j].o,igual_a:L[O[i].k]});
 if(alt)O.filter(x=>x.k!==alt&&/\b(VAC|CAE)\b/.test(x.o)&&/\$\s?\d/.test(x.o)).forEach(x=>out.push({tipo:'cifras de alternativas fuera de su capítulo',seccion:L[x.k],oracion:x.o,igual_a:L[alt]}));
 // Una misma cifra (4 o más dígitos) explicada en muchas secciones: se deja en su capítulo y en las demás se remite.
 const N={};O.forEach(x=>(x.o.match(/\d{1,3}(?:\.\d{3})+/g)||[]).forEach(c=>{const m=N[c]=N[c]||{n:0,s:new Map()};m.n++;if(!m.s.has(x.k))m.s.set(x.k,x.o)}));
 Object.entries(N).filter(([,m])=>m.n>=5&&m.s.size>=3).sort((a,b)=>b[1].n-a[1].n).slice(0,6).forEach(([c,m])=>out.unshift({tipo:'cifra repetida',cifra:c,veces:m.n,ejemplos:[...m.s].slice(0,5).map(([k,o])=>({seccion:L[k],oracion:o}))}));
 out.sort((a,b)=>(a.tipo==='repetida')-(b.tipo==='repetida'));return out.slice(0,25)}
async function coherencia(sample,P,eng,opts){const C=eng.calc(P),V=vista(P,C),plan=(opts&&opts.plan)||planDoc(P),L=Object.fromEntries(campos(P)),inv=Object.fromEntries(Object.entries(L).map(([k,v])=>[v,k]));
 const ks=campos(P).map(x=>x[0]).filter(k=>PROSA[k]&&k!=='problema.central'&&txt(get(P,k)));if(ks.length<2)return [];
 const cand=repetidos(P,plan),cifras={beneficiarios_directos:V.benef||null,monto_total:V.monto||null,monto_utm:V.totUTM?Math.round(V.totUTM*10)/10:null,utm:P.v&&P.v.utm||null};const XJ=extraJust(P,C);if(XJ.alternativas)cifras.alternativas=XJ.alternativas;
 const doc=ks.map(k=>`### ${L[k]}\n${txt(get(P,k))}`).join('\n\n');
 const prompt=`Eres el editor final de un estudio preinversional chileno. Lee el informe completo como un todo y deja cada tema y cada cifra explicados una sola vez, en la sección que el plan les asigna.
${Object.values(plan.due).map(d=>`- "${d.seccion}": ${d.tema}`).join('\n')}
Busca: (1) oraciones o párrafos que repiten lo dicho en otra sección; (2) cifras explicadas fuera de su sección dueña (en especial VAC, CAE, inversión y mantención de las alternativas); (3) contradicciones de cifras con CIFRAS OFICIALES o entre secciones; (4) frases que critican el propio estudio.
Para cada problema entrega un cambio: reemplaza la oración por una remisión breve ("como se detalla en la sección X") o por la cifra correcta, o elimínala si sobra. Remite solo a la sección que de verdad desarrolla ese tema; si ninguna lo hace o la oración ya no aporta, elimínala. Nunca uses una remisión como causa o argumento ("porque la pobreza se describe en…") y revisa que la oración siguiente se entienda sin la eliminada ("dentro de ese universo", "en segundo lugar"). No toques la sección dueña del tema salvo para corregir una cifra. No agregues información nueva.
${cand.length?'CANDIDATOS DETECTADOS AUTOMÁTICAMENTE (revísalos primero): '+JSON.stringify(cand):''}
CIFRAS OFICIALES: ${JSON.stringify(cifras)}
Responde SOLO JSON válido: un arreglo de hasta 15 objetos {"seccion": título exacto de la sección, "buscar": la oración exacta copiada del texto, "reemplazo": texto nuevo o "" para eliminarla, "motivo": "repetición" | "cifra fuera de su sección" | "contradicción" | "autocrítica"}. Si el informe está bien, responde [].
INFORME:
${doc}`;
 const r=await pide(sample,prompt,'coherencia');let t=limpio(r&&r.text);const i=t.indexOf('['),j=t.lastIndexOf(']');if(i<0||j<i)return [];
 let arr;try{arr=JSON.parse(t.slice(i,j+1))}catch(e){return []}
 const cambios=[];(Array.isArray(arr)?arr:[]).slice(0,15).forEach(c=>{const k=inv[c&&c.seccion]||ks.find(x=>txt(get(P,x)).includes(c&&c.buscar||'\u0000'));if(!k||!c.buscar||String(c.buscar).length<15)return;
  if(plan.due.alternativas&&k===plan.due.alternativas.campo&&!/contradic/i.test(c.motivo||''))return;const cur=txt(get(P,k));if(!cur.includes(c.buscar))return;const LR=typeof PerfilaLimpio!=='undefined'?PerfilaLimpio:null,rp=(LR&&LR.sinRemisionAjena?LR.sinRemisionAjena(c.reemplazo):String(c.reemplazo||'')).trim();let nuevo=cur.replace(c.buscar,()=>rp).replace(/[ \t]{2,}/g,' ').replace(/\n{3,}/g,'\n\n').replace(/\n\s*\n\s*$/,'').trim();
  if(nuevo.length<cur.length*0.4)return;setp(P,k,nuevo);cambios.push({campo:k,titulo:L[k],motivo:c.motivo||'',antes:c.buscar,despues:c.reemplazo||''})});
 return cambios}

/* ---------- Orquestador: coordina a los agentes y deja un informe ---------- */
async function orquestar(sample,P,eng,opts){const o=opts||{},step=m=>{o.onStep&&o.onStep(m)},pasos=[],t0=Date.now();
 const antes=auditar(P,eng);step('Motor de cálculo: estimando los costos que faltan…');const est=estimarDatos(P,eng),C0=eng.calc(P);
 // 1. Investigador territorial
 step('Investigador territorial: reuniendo datos del territorio…');
 const TRr=(typeof PerfilaTerr!=='undefined'?PerfilaTerr:null),K=P.claves||{};const EC=TRr&&TRr.erdDe(K.region||(P.meta&&P.meta.region));const inv=[];
 if(EC&&!String(K.erd||'').trim()&&EC.ejes&&EC.ejes.length&&EC.estado==='vigente'){const sg=TRr.sugerirEje(EC,o.tema||'general');if(sg){K.erd=sg[0]+' '+sg[1];inv.push(`Eligió el lineamiento ${K.erd} de la ${EC.nombre} (revísalo en el paso 2).`)}}
 if(EC&&EC.estado!=='vigente')inv.push(`La vigencia de la ${EC.nombre} debe confirmarse con el Gobierno Regional.`);
 if(!EC)inv.push('No hay ERD cargada para la región.');
 inv.push(`${(o.ficha||[]).length} datos territoriales con fuente y año listos para el documento.`);
 if(K.uvN&&!(K.uv||[]).length)inv.push('Faltan las unidades vecinales del área de influencia (mapa del paso 2).');
 pasos.push({agente:'Investigador territorial',estado:'ok',items:inv});
 // 2. Normativo
 step('Normativo: revisando anexos y requisitos…');const nor=[];
 if(o.docs&&o.docs.length){const f=o.docs.filter(d=>!d.ok);nor.push(`${o.docs.length-f.length} de ${o.docs.length} anexos marcados como listos.`);f.slice(0,8).forEach(d=>nor.push('Pendiente: '+d.t))}
 if(EC&&EC.requisitos&&EC.requisitos.length)nor.push(`Incluye en el documento los ${EC.requisitos.length} requisitos de entrada del Gobierno Regional (${EC.requisitos.map(r=>r[0]).join(', ')}).`);
 if(P.g&&esS31(P)){const C31=PerfilaS31.calc(P);PerfilaS31.observaciones(P).forEach(o=>nor.push((o.nivel==='error'?'Pendiente: ':'')+o.t));if(C31.monto)nor.push(`Costo: ${Math.round(C31.utmMonto*10)/10} UTM de 5.000 (${C31.R.utmRef||'UTM de referencia'}). Si al adjudicar o reevaluar llega a 5.000 UTM, necesita el RATE del MDSF.`);nor.push('Registro en el BIP con el descriptor "Proyecto menor a 5.000 UTM" y el lineamiento de la ERD; la revisión técnica es del Gobierno Regional'+(C31.R.plazoObs?` y las observaciones se responden en ${C31.R.plazoObs} días corridos.`:'.'))}
 else if(P.g&&tipoP(P)==='sni'){const t=K.terreno||'';nor.push('Terreno: certificado de dominio vigente y de hipotecas y gravámenes con menos de 180 días al responder observaciones'+(t==='compra'?', más compromiso de compraventa ante notario (diseño) o escritura (ejecución) y respaldo del costo del suelo.':t==='concesion'||t==='comodato'?', más comodato o concesión irrevocable por todo el horizonte de evaluación.':'.')+' (MDSF, requisitos de terreno 2026)');
  if(P.g.etapa==='ejecucion')nor.push('Postulación a ejecución: exige diseño terminado. Si solo hay anteproyecto, la vía excepcional es la Ejecución con Diseño Referencial (EDR), que requiere oficio a la DESI y no aplica si el proyecto necesita RCA, mitigaciones SEIM, está en zona típica, tiene posibles hallazgos arqueológicos o requiere expropiación (Instructivo EDR 2026).');
  if(/^(edif-publica|justicia|poder-judicial|justicia-juvenil|penitenciario|carabineros|pdi)$/.test(P.g.tip||'')&&/diseno|ejecucion/.test(P.g.etapa||''))nor.push('Edificación pública: adjunta el acta de consulta a involucrados firmada (2 representantes de funcionarios, 2 del comité paritario y una vocería de género).');
  nor.push('Plazos NIP 2026: primer RATE en 10 días hábiles; 60 días hábiles para responder observaciones o queda OT automático.')}
 // Guía de la tipología: antecedentes que se suelen pedir, con su fuente (sin IA).
 if(GU()){const D=GU().deProyecto(P);GU().requisitos(P).forEach(r=>nor.push(`${r.o==='real'?'Suelen observarlo los analistas':D?'Guía de la tipología ('+D.nombre+')':'Guía de la vía'}: ${r.t} (${r.fuente})`))}
 pasos.push({agente:'Normativo',estado:nor.some(x=>/^Pendiente/.test(x))?'aviso':'ok',items:nor.length?nor:['Sin anexos que revisar para esta vía.']});
 // 3. Cálculo
 const V=vista(P,C0),obsE=(eng.observaciones?eng.observaciones(P,C0):[]).filter(x=>x.nivel==='error');
 pasos.push({agente:'Motor de cálculo',estado:obsE.length?'error':'ok',items:[`Beneficiarios directos: ${V.benef?fmt(V.benef):'sin dato'}.`,`Monto total: ${V.monto?'$'+fmt(V.monto):'sin dato'}${V.totUTM?' ('+fmt(V.totUTM)+' UTM)':''}.`].concat(est.length?est.map(x=>x.t):eng.observaciones(P,C0).filter(x=>/^Perfila estimó/.test(x.t)).map(x=>x.t),obsE.map(x=>'Falta: '+x.t))});
 // 3a. Limpieza determinística de los textos ya redactados (marcadores sobrantes, números de tabla, ficha IDI en vías)
 try{const ed0=P.edit||{};campos(P).map(x=>x[0]).filter(k=>PROSA[k]&&!usr(P,k)).forEach(k=>{const t=txt(get(P,k));if(!t)return;const c=pulir(t,P,k);if(c&&c!==t){setp(P,k,c);o.onEdit&&o.onEdit(k)}});
  ['causas','efectos'].forEach(c=>{if(usr(P,'problema.'+c)||!P.problema||typeof P.problema[c]!=='string')return;const t=P.problema[c],n=t.split('\n').map(l=>l.trim()).filter(l=>l&&!esMetaL(l)&&!(c==='causas'?/^(efectos?|árbol|arbol|fines?|objetivos?)\b/i:/^(causas?|árbol|arbol|objetivos?)\b/i).test(l)).map(l=>pulir(l,P,'problema.'+c)).join('\n');if(n!==t){P.problema[c]=n;o.onEdit&&o.onEdit('problema.'+c)}});const DT=P.problema&&P.problema.det;if(DT&&!usr(P,'problema.det'))['c','e'].forEach(z=>(DT[z]||[]).forEach(x=>{if(x&&x.d)x.d=pulir(x.d,P,'problema.det')}))}catch(e){}
 // 3b. Cifras en UTM desactualizadas en los textos (si cambió el valor de la UTM): se corrigen sin IA
 try{if(P.v&&P.v.via&&V.totUTM){const nu=V.totUTM,f1=x=>x.toLocaleString('es-CL',{minimumFractionDigits:1,maximumFractionDigits:1}),f0=x=>Math.round(x).toLocaleString('es-CL'),pn=x=>parseFloat(String(x).replace(/\./g,'').replace(',','.'));
  campos(P).map(x=>x[0]).filter(k=>PROSA[k]).forEach(k=>{const t=txt(get(P,k));if(!t)return;let c=t.replace(/(\d{1,3}(?:\.\d{3})*(?:,\d+)?)(\s*UTM)/g,(m,x,u)=>{const q=pn(x);return q&&Math.abs(q-nu)/nu<0.12&&Math.abs(q-nu)>=0.5?(/,/.test(x)?f1(nu):f0(nu))+u:m}).replace(/UTM de \$\s?\d{2}\.\d{3}/g,'UTM de $'+f0(num(P.v.utm)));if(c!==t){setp(P,k,c);o.onEdit&&o.onEdit(k)}})}}catch(e){}
try{arreglosRapidos(P,eng,o.onEdit)}catch(e){}
 // 4. Redactor (capítulos en paralelo con el árbol de problemas)
 const red=[];let arbolHecho=false;const arbolP=async()=>{arbolHecho=true;
  try{const d=await arbolDet(sample,P,eng,{ficha:o.ficha});['c','e'].forEach(z=>{d[z]=(d[z]||[]).filter(x=>x&&!esMetaL(x.t)&&!esMetaL(x.d))});P.problema.det=d;P.redactado=P.redactado||{};P.redactado['problema.det']=Date.now();red.push({campo:'problema.det',titulo:'Causas y efectos desarrollados',palabras:d.c.concat(d.e).reduce((a,x)=>a+x.d.split(/\s+/).length,0),antes:''});
   if(!usr(P,'problema.causas')){P.problema.causas=d.c.map(x=>x.t).join('\n');P.redactado['problema.causas']=Date.now();o.onEdit&&o.onEdit('problema.causas')}if(!usr(P,'problema.efectos')){P.problema.efectos=d.e.map(x=>x.t).join('\n');P.redactado['problema.efectos']=Date.now();o.onEdit&&o.onEdit('problema.efectos')}}
  catch(e){red.push({campo:'problema.det',error:String(e&&e.message||e)})}};
 if(sample){const ed=P.edit||{};const b0=Date.parse('2026-12-14T23:15:00Z'),b1=Date.parse('2026-12-15T00:50:00Z');if(P.redactado&&!P.fixCorte){Object.keys(P.redactado).forEach(k=>{const t=P.redactado[k];if(t>=b0&&t<=b1&&PROSA[k])delete P.redactado[k]});P.fixCorte=1}const XJ=extraJust(P,C0),kJ=altKey(P)[0],sigJ={...(kJ!=='v.altJust'?{[kJ]:JSON.stringify(XJ.alternativas||C0.alts||null)}:{}),'v.altJust':JSON.stringify(XJ.alternativas||null),'v.benefJust':JSON.stringify(XJ.zona_area_influencia||null)+String(P.v&&P.v.benefDir)};P.justSig=P.justSig||{};Object.keys(sigJ).forEach(k=>{if(P.redactado&&P.justSig[k]!==sigJ[k])delete P.redactado[k];P.justSig[k]=sigJ[k]});
  const plan=planDoc(P),escritos=campos(P).map(x=>x[0]).filter(k=>PROSA[k]&&txt(get(P,k))&&(ed[k]||(P.redactado||{})[k]));const ks=plan.orden.concat(campos(P).map(x=>x[0])).filter((k,i,a)=>a.indexOf(k)===i).filter(k=>PROSA[k]&&!usr(P,k)&&(o.forzar||!(P.redactado||{})[k]));
  let hechos=0;const uno=async k=>{
   try{const nuevo=await redactarCampo(sample,P,eng,k,{plan,hechos:escritos,ficha:o.ficha,erd:EC?{nombre:EC.nombre,periodo:EC.periodo,lineamiento:K.erd,...(EC.estado!=='vigente'?{vigencia:'Sin confirmar: cita su nombre y período, y no la llames vigente.'}:{})}:null});
    if(nuevo&&nuevo.length>40){const prev=txt(get(P,k));setp(P,k,nuevo);P.redactado=P.redactado||{};P.redactado[k]=Date.now();escritos.push(k);o.onEdit&&o.onEdit(k);red.push({campo:k,titulo:(Object.fromEntries(campos(P))[k])||k,antes:prev.slice(0,1500),palabras:nuevo.split(/\s+/).length})}}
   catch(e){red.push({campo:k,error:String(e&&e.message||e&&e.code||e)})}
   hechos++;step(`Redactor: ${hechos} de ${ks.length} secciones escritas…`)};
  step(`Redactor: escribiendo ${ks.length} secciones del preinversional…`);
  const necArbol=!usr(P,'problema.det')&&(o.forzar||!(P.problema.det&&P.problema.det.c&&P.problema.det.c.length));o.onEst&&o.onEst(Math.ceil(ks.length/3)*35+(ks.length?30:0)+45);const cola=ks.slice();if(cola[0]!=='problema.central'&&cola.includes('problema.central')){cola.splice(cola.indexOf('problema.central'),1);cola.unshift('problema.central')}if(cola[0]==='problema.central')await uno(cola.shift());const pArbol=necArbol?arbolP():null;await Promise.all([0,1,2].map(async()=>{while(cola.length)await uno(cola.shift())}));if(pArbol)await pArbol;
  const sigN=JSON.stringify([V.benef,V.monto,Math.round(V.totUTM||0)]);if(ks.length||(P.cohSig&&P.cohSig!==sigN)){P.cohSig=sigN;step('Redactor: revisando el informe completo (repeticiones y contradicciones)…');try{const co=await coherencia(sample,P,eng,{plan});co.forEach(c=>{o.onEdit&&o.onEdit(c.campo)});P.coherencia={fecha:new Date().toISOString(),cambios:co};red.push(...co.map(c=>({campo:c.campo,titulo:'Coherencia: '+c.titulo,palabras:0,antes:c.antes,coh:c.motivo})))}catch(e){red.push({campo:'coherencia',error:String(e&&e.message||e)})}}}
 if(sample&&!arbolHecho&&!usr(P,'problema.det')&&(o.forzar||!(P.problema.det&&P.problema.det.c&&P.problema.det.c.length))){await arbolP()}
 pasos.push({agente:'Redactor',estado:!sample?'aviso':red.length&&red.every(r=>r.error)?'error':red.some(r=>r.error)?'aviso':'ok',items:sample?(red.length?(()=>{const ok=red.filter(r=>!r.error),co=ok.filter(r=>r.coh!==undefined),rd=ok.filter(r=>r.coh===undefined);return rd.map(r=>`Redactó "${r.titulo}" (${r.palabras} palabras).`).concat(co.length?[`Revisión del informe completo: ${co.length} ajuste${co.length>1?'s':''} (repeticiones o cifras fuera de su sección) en ${[...new Set(co.map(r=>r.titulo.replace(/^Coherencia: /,'')))].join(', ')}; ahora remiten a la sección que corresponde.`]:[]).concat((()=>{const er=red.filter(r=>r.error);if(!er.length)return [];return [`No pudo redactar ${er.length} sección${er.length>1?'es':''}. Motivo: ${er[0].error}`]})())})():['Los textos ya estaban redactados; sin cambios.']):['Necesita permiso para usar Claude.'],red});
 // 4b. Si el fundamento de alternativas no trae las cifras, se completa con el cálculo (sin IA)
 try{const V3=(typeof PerfilaV!=='undefined'?PerfilaV:null);if(P.v&&V3&&V3.esVia(P)&&V3.evalAlts&&!usr(P,'v.altJust')){const E=V3.evalAlts(P),aj=String(P.v.altJust||'');
  if(E&&E.alts&&E.alts.length>1&&!(/CAE/.test(aj)&&/mantenci/i.test(aj)&&/vida/i.test(aj))){
   const par=altJustCalc(P);if(par){P.v.altJust=aj.trim()?aj.trim()+'\n\n'+par:par;o.onEdit&&o.onEdit('v.altJust')}}}}catch(e){}
 // 5. Auditor + correcciones
 const cic=await ciclo(sample,P,eng,{rondas:2,ficha:o.ficha,onStep:m=>step('Auditor: '+m),onEdit:o.onEdit});
 const pend=cic.despues.items.filter(x=>x.ok===false);
 pasos.push({agente:'Auditor',estado:cic.despues.errores?'error':pend.length?'aviso':'ok',items:[`Cumplimiento ${antes.score}% → ${cic.despues.score}%.`].concat(cic.correcciones.filter(c=>!c.error).map(c=>`Corrigió "${c.titulo}".`))});
 step('Listo');
 const rep={fecha:new Date().toISOString(),seg:Math.round((Date.now()-t0)/1000),conIA:!!sample,antes:antes.score,despues:cic.despues.score,errores:cic.despues.errores,pasos,pendientes:pend.filter(x=>x.quien==='usuario'||!sample).map(x=>({t:x.t,det:x.det,accion:x.accion,nivel:x.nivel,id:x.id})),auditoria:cic};
 return rep}

/* Justificación formal de la alternativa elegida, sin IA (botón "Escribir con las cifras calculadas" y ciclo del auditor).
   Párrafos: costo-eficiencia (VAC, CAE, CAE por beneficiario), vida útil y reinversión, mantención y operación, solución técnica (argumentos propios de la tipología), localización y conclusión. */
function altJustCalc(P){try{const V3=(typeof PerfilaV!=='undefined'?PerfilaV:null);if(!P.v||!V3||!V3.evalAlts)return '';const E=V3.evalAlts(P);if(!E||!E.alts||E.alts.length<2)return '';
 const v=P.v,T=V3.tipo(v.tip)||{},a=E.alts,ib=E.best,iz=1-ib,b=a[ib],z=a[iz],$=x=>'$'+fmt(x),lc=s=>String(s||'').charAt(0).toLowerCase()+String(s||'').slice(1),pc=x=>(x*100).toFixed(1).replace('.',',')+'%',nb=i=>`la alternativa ${i+1}`,Nb=i=>`La alternativa ${i+1}`;
 const D=V3.altDef?V3.altDef(T):[],acc=V3.accDe?V3.accDe(P):'',exi=V3.existeDe?V3.existeDe(P):false,obj=lc(T.objeto||'la obra');
 const arg=i=>V3.altArg?V3.altArg(T,a[i].nombre)||{}:{};// argumento de la solución por su nombre, aunque las alternativas se hayan intercambiado
 const out=[];
 // 1. Costo-eficiencia
 const difC=Math.abs(z.cae-b.cae)/Math.max(z.cae,b.cae),invMas=b.inv>z.inv;
 if(E.empate)out.push('Las alternativas se comparan con el enfoque de costo-eficiencia del Sistema Nacional de Inversiones, ya que ambas entregan el mismo servicio a la misma población y sus beneficios no se valorizan en dinero. '+V3.fraseEmpate(E)+` En el horizonte de ${E.H} años, el valor actual de costos (VAC) es de ${$(b.vac)} para ${nb(ib)} y de ${$(z.vac)} para ${nb(iz)}, y el costo anual equivalente (CAE) por beneficiario es de ${$(b.caeB)} y ${$(z.caeB)}, respectivamente.`);
 else out.push(`Las alternativas se comparan con el enfoque de costo-eficiencia del Sistema Nacional de Inversiones, ya que ambas entregan el mismo servicio a la misma población y sus beneficios no se valorizan en dinero. ${Nb(ib)} (${lc(b.nombre)}) requiere una inversión de ${$(b.inv)}, una mantención anual de ${$(b.mant)} y tiene una vida útil de ${b.vida} años; ${nb(iz)} (${lc(z.nombre)}) requiere ${$(z.inv)}, una mantención anual de ${$(z.mant)} y una vida útil de ${z.vida} años. Evaluadas a precios sociales en un horizonte de ${E.H} años con la tasa social de descuento de ${String(E.r*100).replace('.',',')}%, ${nb(ib)} obtiene un valor actual de costos (VAC) de ${$(b.vac)} y un costo anual equivalente (CAE) de ${$(b.cae)}, frente a un VAC de ${$(z.vac)} y un CAE de ${$(z.cae)} de ${nb(iz)}, es decir, un CAE ${pc(difC)} menor.`+(E.benef&&b.caeB?` Por beneficiario directo, el CAE es de ${$(b.caeB)} al año, frente a ${$(z.caeB)} de ${nb(iz)}.`:'')+(invMas?` Aunque ${nb(ib)} exige una inversión inicial ${pc((b.inv-z.inv)/z.inv)} mayor, esa diferencia se recupera con menores costos durante la operación y una mayor duración.`:` Además, ${nb(ib)} tiene la menor inversión inicial, por lo que es superior tanto en el costo de inversión como en el costo total del horizonte.`));
 // 2. Vida útil y reinversiones
 const rein=x=>Object.keys(x.reinv||{}).map(Number).filter(t=>t>0&&t<E.H&&x.vida<E.H&&t%x.vida===0);
 const rb=rein(b),rz=rein(z);
 out.push(`En cuanto a la vida útil, ${nb(ib)} dura ${b.vida} años`+(rb.length?` y debe reponerse en el año ${rb.join(' y ')} del horizonte`:` y no requiere reinversión dentro del horizonte de evaluación`)+(b.VR?`, conservando al año ${E.H} un valor residual de ${$(b.VR)} a precios sociales`:'')+`. ${Nb(iz)} dura ${z.vida} años`+(rz.length?` y obliga a reinvertir en el año ${rz.join(' y ')}, lo que repite la inversión y el periodo sin servicio mientras se ejecutan las obras`:z.vida<b.vida?`, ${b.vida-z.vida} años menos que ${nb(ib)}, por lo que su valor residual es menor`:` y no requiere reinversión dentro del horizonte`)+(z.VR?` (valor residual de ${$(z.VR)})`:'')+'.');
 // 3. Mantención y operación
 const dm=z.mant-b.mant,jb=arg(ib),jz=arg(iz),masMant=dm<0;
 out.push(`En mantención, ${nb(ib)} requiere ${$(b.mant)} al año`+(dm>0?`, ${$(dm)} menos que ${nb(iz)} (${pc(dm/z.mant)} de ahorro anual)`:dm<0?`, ${$(-dm)} más que ${nb(iz)}, diferencia que queda compensada por ${b.vida>z.vida?'su mayor vida útil':'su menor inversión'} y su menor costo total en el horizonte`:', igual que la otra alternativa')+'.'+(jb.op?' '+jb.op:'')+(jz.op?(masMant?' ':' En cambio, ')+(masMant?jz.op.replace(/^./,c=>c.toUpperCase()):lc(jz.op)):'')+(b.mantEst?' Los costos de mantención se estimaron como un porcentaje de la inversión y se ajustarán con el costo real informado por la unidad que opera la obra.':''));
 // 4. Solución técnica y tecnología
 const tb=jb.tec||(b.desc?b.desc.replace(/\.?$/,'.'):''),tz=jz.tec||(z.desc?z.desc.replace(/\.?$/,'.'):'');
 if(tb||tz)out.push(`Desde el punto de vista técnico y tecnológico, ${tb?lc(tb):lc(tz)}${tb&&tz?' Por su parte, '+lc(tz):''}`.trim());
 // 5. Localización
 const ter={propio:'en un terreno de propiedad de la institución',comodato:'en un terreno entregado en comodato o concesión a la institución',bnup:'en un bien nacional de uso público'}[v.terreno]||'en el mismo terreno';
 out.push(exi?`Ambas alternativas intervienen ${V3.unObj?V3.unObj(T.objeto||''):obj} existente${/s$/.test(obj.split(' ')[0])?'s':''}${v.direccion?' en '+v.direccion:''}, ${ter}, por lo que la localización no diferencia las alternativas: se aprovecha un emplazamiento ya destinado a este uso y conocido por la comunidad, sin costos de adquisición de terreno.`:`Ambas alternativas se emplazan ${ter}${v.direccion?', en '+v.direccion:''}, accesible para la población del área de influencia, por lo que la localización no diferencia las alternativas y la comparación descansa en sus costos, su vida útil y su desempeño técnico.`);
 // 6. Conclusión
 out.push(`Por lo anterior, se selecciona ${nb(ib)} ${E.empate?'por contar con un presupuesto detallado y una diferencia de costo anual equivalente que no es concluyente':'por presentar el menor costo anual equivalente'}${!E.empate&&E.dif<0.05?' (la diferencia es acotada, por lo que la decisión se refuerza con los argumentos de vida útil, mantención y desempeño técnico expuestos)':''}, considerando su inversión, su mantención, su vida útil y su desempeño técnico${acc?' para '+(acc==='Construcción'?'la construcción':(/ión$/.test(acc)?'la ':'el ')+acc.toLowerCase())+' '+(V3.deObj?V3.deObj(T.objeto||''):'de '+obj):''}.`);
 return out.join('\n\n')}catch(e){return ''}}

/* Misma justificación para el flujo SNI genérico (gen2) y el SAR (gen.js), sin IA. */
function altJustGen(P){try{const G2=(typeof PerfilaG2!=='undefined'?PerfilaG2:null);if(!P.g||!G2)return '';const C=G2.calc(P),g=P.g,ok=C.alts.map((a,i)=>a.invM>0?i:-1).filter(i=>i>=0);if(ok.length<2)return '';
 const ib=C.best,iz=ok.filter(i=>i!==ib).sort((x,y)=>C.cb?C.alts[y].van-C.alts[x].van:C.alts[x].vac-C.alts[y].vac)[0],b=C.alts[ib],z=C.alts[iz],gb=g.alts[ib],gz=g.alts[iz],$=x=>'$'+fmt(x),pc=x=>(x*100).toFixed(1).replace('.',',')+'%',yL=L=>L.length>1?'los años '+L.slice(0,-1).join(', ')+' y '+L[L.length-1]:'el año '+L[0],lc=s=>String(s||'').charAt(0).toLowerCase()+String(s||'').slice(1);
 const nb=i=>`la alternativa ${i+1}`+(g.alts[i].nombre&&!/^\s*alternativa\s*\d+\s*$/i.test(g.alts[i].nombre)?` (${lc(g.alts[i].nombre)})`:''),Nb=i=>nb(i).replace(/^la/,'La'),u=(C.T.unidad||'usuarios'),V=G2.VIDA||{obra:30,eqm:15,eq:10},T=C.T||{},out=[];
 const vO=i=>G2.vidaObra?G2.vidaObra(g.alts[i]):V.obra,vida=(a,i)=>{const m=[['obra',vO(i)],['eqm',V.eqm],['eq',V.eq]].filter(([k])=>a.inv[k]>0);if(!m.length)return 0;const tot=m.reduce((s,[k])=>s+a.inv[k],0);return Math.round(m.reduce((s,[k,vu])=>s+a.inv[k]*vu,0)/tot)};
 const rein=a=>a.reinv.map((x,t)=>x>0?t:0).filter(Boolean);
 if(C.cb)out.push(`Las alternativas se comparan con el enfoque costo-beneficio de la metodología ${T.nombre?'de '+T.nombre+' ':''}del Sistema Nacional de Inversiones, porque sus beneficios pueden valorizarse. ${Nb(ib)} requiere una inversión de ${$(b.invM)} a precios de mercado (${$(b.invS)} a precios sociales) y costos anuales de operación y mantención de ${$(b.coM)}; ${nb(iz)} requiere ${$(z.invM)} (${$(z.invS)} sociales) y ${$(z.coM)} al año. En un horizonte de ${C.H} años, con la tasa social de descuento de 5,5%, ${nb(ib)} obtiene un VAN social de ${$(b.van)}${b.tir!=null?' y una TIR de '+pc(b.tir):''}, frente a un VAN de ${$(z.van)}${z.tir!=null?' y una TIR de '+pc(z.tir):''} de ${nb(iz)}.`);
 else{const dif=Math.abs(z.cae-b.cae)/Math.max(z.cae,b.cae)||0;
  out.push(`Las alternativas se comparan con el enfoque de costo-eficiencia del Sistema Nacional de Inversiones, ya que ambas entregan el mismo servicio a la misma población y sus beneficios no se valorizan en dinero. ${Nb(ib)} requiere una inversión de ${$(b.invM)} a precios de mercado (${$(b.invS)} a precios sociales) y costos anuales de operación y mantención de ${$(b.coM)}; ${nb(iz)} requiere ${$(z.invM)} (${$(z.invS)} sociales) y ${$(z.coM)} al año. Evaluadas a precios sociales en un horizonte de ${C.H} años con la tasa social de descuento de 5,5%, ${nb(ib)} obtiene un valor actual de costos (VAC) de ${$(b.vac)} y un costo anual equivalente (CAE) de ${$(b.cae)}, frente a un VAC de ${$(z.vac)} y un CAE de ${$(z.cae)} de ${nb(iz)}, es decir, un CAE ${dif>=0.005?(dif*100).toFixed(1).replace('.',',')+'% menor':'prácticamente igual, por lo que la decisión se refuerza con los argumentos de vida útil, operación y localización que siguen'}.`+(b.ind?` Por unidad de demanda, el indicador ${T.indicador?LIMP().siglas('('+T.indicador+')')+' ':''}es de ${$(b.ind)} frente a ${$(z.ind)}.`:''))}
 const vb=vida(b,ib),vz=vida(z,iz),rb=rein(b),rz=rein(z);
 out.push(`En cuanto a la vida útil, las obras civiles se evalúan a ${vO(ib)===vO(iz)?vO(ib)+' años':`${vO(ib)} años en ${nb(ib)} y ${vO(iz)} en ${nb(iz)}`}, el equipamiento a ${V.eqm} y los equipos y vehículos a ${V.eq}. ${Nb(ib)} tiene una vida útil ponderada de ${vb} años`+(rb.length?` y considera reinversiones en ${yL(rb)} del horizonte`:' y no requiere reinversión dentro del horizonte')+(b.vr?`, con un valor residual de ${$(b.vr)} a precios sociales al año ${C.H}`:'')+`. ${Nb(iz)} tiene una vida útil ponderada de ${vz} años`+(rz.length?` y reinversiones en ${yL(rz)}`:' sin reinversiones dentro del horizonte')+(z.vr?` (valor residual de ${$(z.vr)})`:'')+'.');
 const dm=z.coM-b.coM;
 out.push(`En operación y mantención, ${nb(ib)} cuesta ${$(b.coM)} al año (personal ${$(num(gb.pers))}, bienes y servicios ${$(num(gb.bys))} y mantención ${$(num(gb.mant))})`+(dm>0?`, ${$(dm)} menos que ${nb(iz)} (${pc(dm/z.coM)} de ahorro anual)`:dm<0?`, ${$(-dm)} más que ${nb(iz)}, diferencia que se compensa con su menor inversión y su menor costo total en el horizonte`:', igual que la otra alternativa')+'.'+(String(g.gestion||'').trim()?' Estos costos se financian según el modelo de gestión descrito en el estudio.':''));
 const artD=s=>{s=lc(s);return /^(construcci|reposici|ampliaci|habilitaci|conservaci|reconstrucci|normalizaci|restauraci|instalaci|reparaci)/.test(s)?'la '+s:/^mejoramiento/.test(s)?'el '+s:s};
 const CHa=typeof PerfilaCoh!=='undefined'?PerfilaCoh:null,dc=(x,i)=>CHa?CHa.descCorta(x.desc,P,i,260):(x.desc||'').trim(),tb=dc(gb,ib),tz=dc(gz,iz);
 if(tb||tz)out.push(`Desde el punto de vista técnico, ${nb(ib)} consiste en ${artD(tb||gb.nombre||'la solución propuesta').replace(/\.$/,'')}, mientras que ${nb(iz)} consiste en ${artD(tz||gz.nombre||'la otra solución').replace(/\.$/,'')}. Ambas cumplen los estándares de la metodología sectorial y atienden a la misma población objetivo, por lo que la diferencia entre ellas está en sus costos, su vida útil y su operación.`);
 const ter=(g.terreno||'').trim();out.push(ter?`Respecto de la localización, ambas alternativas usan el terreno que se describe en la sección "Terreno". `+((gb.ter>0)!==(gz.ter>0)?`${num(gb.ter)>0?Nb(ib)+' incluye':Nb(iz)+' incluye'} la compra de terreno, costo que se considera en la comparación.`:'La localización no diferencia a las alternativas.'):`Ambas alternativas se emplazan en la misma localización, accesible para la población del área de influencia, por lo que la localización no diferencia a las alternativas.`);
 out.push(`Por lo anterior, se selecciona ${nb(ib)} por presentar ${C.cb?'el mayor VAN social':'el menor costo anual equivalente por unidad de demanda'}, considerando su inversión, sus costos de operación y mantención, su vida útil y su valor residual.`);
 return out.join('\n\n')}catch(e){return ''}}
function altJustSar(P){try{const GS=(typeof PreinvGen!=='undefined'?PreinvGen:null);if(!GS||!P.alts||P.alts.length<2)return '';const C=GS.calc(P);if(!C.alts||C.alts.length<2)return '';
 const ib=C.alts.reduce((m,a,i)=>a.cea<C.alts[m].cea?i:m,0),iz=C.alts.map((a,i)=>i).filter(i=>i!==ib).sort((x,y)=>C.alts[x].cea-C.alts[y].cea)[0],b=C.alts[ib],z=C.alts[iz],ab=P.alts[ib],az=P.alts[iz],$=x=>'$'+fmt(x),pc=x=>Math.round(x*100)+'%',lc=s=>String(s||'').charAt(0).toLowerCase()+String(s||'').slice(1);
 const nb=i=>`la alternativa ${i+1}`+(P.alts[i].nombre&&!/^(a|alternativa )?\d$/i.test(P.alts[i].nombre)?` (${lc(P.alts[i].nombre)})`:''),Nb=i=>nb(i).replace(/^la/,'La'),out=[];
 const dif=Math.abs(z.cea-b.cea)/Math.max(z.cea,b.cea)||0;
 out.push(`Las alternativas se comparan con el enfoque de costo-eficiencia de la metodología de salud del Sistema Nacional de Inversiones, mediante el costo equivalente por atención (CEA), ya que ambas entregan la misma cartera de servicios a la misma población. `+(b.cea>0?`${Nb(ib)} tiene un costo anual equivalente de ${$(b.anual)} y un CEA de ${$(b.cea)} por atención; ${nb(iz)} tiene un costo anual equivalente de ${$(z.anual)} y un CEA de ${$(z.cea)}`:`${Nb(ib)} tiene un costo anual equivalente de ${$(b.anual)} y ${nb(iz)} de ${$(z.anual)}; el CEA por atención se obtiene al dividir por las atenciones esperadas`)+(dif>=0.005?`, es decir, ${nb(ib)} es ${(dif*100).toFixed(1).replace('.',',')}% más eficiente.`:', una diferencia mínima, por lo que la elección se apoya también en el terreno y la localización.'));
 out.push(`Ambas alternativas comparten el programa médico arquitectónico, el equipamiento, los equipos y la dotación de personal, por lo que sus costos anuales de operación (${$(b.comp.co)}) y de mantención (${$(b.comp.cm)}) son iguales. Las obras civiles se anualizan con una vida útil de 30 años, el equipamiento con 15 y los equipos y vehículos con 10, con los factores de recuperación del capital a la tasa social de descuento vigente.`);
 const dt=z.comp.ter-b.comp.ter,emp=dif<0.005,
  ter=(x,otro)=>{const t=String(x.terreno||'').trim(),v=num(x.valorTerreno),co=/compra|adquirir/i.test(t)?'en un terreno que se debe comprar':/propio/i.test(t)?'en el terreno propio del establecimiento':/concesi|comodato/i.test(t)?'en un terreno en concesión o comodato':t?'en '+lc(t).replace(/^en /,'').replace(/\.$/,''):otro;return co+(v?`, valorizado en ${$(v)}`:'')+(x.cambiaLocalizacion?', con cambio de localización respecto de la situación actual':'')};
 out.push(`La diferencia entre ellas está en el terreno y la localización. ${Nb(ib)} se emplaza ${ter(ab,'en el terreno indicado')}; ${nb(iz)} se emplaza ${ter(az,'en otro terreno')}.`+(dt>0?` Esto suma ${$(dt)} al costo anual equivalente de ${nb(iz)}.`:''));
 const pr=/propio|concesi|comodato/i.test(ab.terreno||'')&&/compra|adquirir/i.test(az.terreno||'');
 out.push(emp?`Por lo anterior, se selecciona ${nb(ib)}${pr?', que dispone del terreno y no necesita una compra previa a la obra':''}${!ab.cambiaLocalizacion&&az.cambiaLocalizacion?`${pr?', y':', que'} mantiene la atención en el lugar que la población ya conoce`:''}, con la misma capacidad resolutiva y la misma dotación que la alternativa descartada.`:`Por lo anterior, se selecciona ${nb(ib)} por presentar el menor costo equivalente por atención, con la misma capacidad resolutiva y la misma dotación que la alternativa descartada.`);
 return out.join('\n\n')}catch(e){return ''}}

const API={citaBenef,totalUV,edadBenef,benefCenso,escrito,criticas,corregirTodo,resumen,huellas,huellaCampo,datosSig,cerrarObs,reabrirObs,idObs,parametrosOficiales,FUERA_ALCANCE,corregirSinIA,corregirSegunObs,clasificarObs,altCampos,motorDesfasado,altJustCalc,altJustGen,altJustSar,arreglosRapidos,marcadores,completarMarc,benefMalos,OBS_MDSF,orquestar,planDoc,planPara,coherencia,repetidos,arbolDet,redactarCampo,PROSA,auditar,ciclo,auditorIA,redactor,campos,vista,tipoP};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaAg=API;
})(typeof window!=='undefined'?window:globalThis);
