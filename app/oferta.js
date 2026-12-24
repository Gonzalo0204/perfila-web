/* Perfila · oferta efectiva desde el catastro (window.PerfilaOferta).
   Cada recinto (fila de P.ev.cat) puede tener capacidad en r[6]: {v, o:'est'|'ver', m:1 si la escribió el usuario, p:[supuestos]}.
   Modos (P.ev.ofModo): 'cons' suma solo recintos con ficha verificada; 'ref' suma también lo ingresado o estimado;
   'man' usa el total que el usuario escribió (g.ofertaActual o v.ofertaBuena). Sin modo elegido: el total escrito si existe; si no, conservador.
   Lo usan los motores (gen2, gen3), las pantallas, los agentes y el Word: es la única fuente de la cifra de oferta. */
(function(root){
const num=x=>{if(typeof x==='number')return isFinite(x)?x:0;const n=parseFloat(String(x??'').replace(/\./g,'').replace(',','.'));return isFinite(n)?n:0};
const fmt=x=>Math.round(num(x)).toLocaleString('de-DE');
const FACTOR={'Bueno':1,'Regular':.6,'Malo':.25,'Muy malo':0,'No existe':0};
const F_SIN=.6; // estado aún no visitado: se trata como Regular, por prudencia
const ESTADOS=['Bueno','Regular','Malo','Muy malo','No existe'];
// Supuestos referenciales de Perfila, editables recinto por recinto: usuarios a la vez, horas efectivas de uso al día, días al año y superficie (m²).
const TIPOS=[
 [/futbolito|baby\s*f|futsal/i,'Futbolito o futsal',14,4,240,1000],
 [/multi\s*cancha|multideporte/i,'Multicancha',10,4,240,600],
 [/estadio|f[uú]tbol/i,'Cancha de fútbol',22,3,240,4050],
 [/b[aá]squet|basket/i,'Cancha de básquetbol',10,4,240,420],
 [/v[oó]lei|volley|balonmano|hockey/i,'Cancha de vóleibol o similar',12,4,240,400],
 [/tenis|p[aá]del/i,'Cancha de tenis o pádel',4,6,240,260],
 [/skate/i,'Pista de skate',10,4,300,400],
 [/gimnasio|polideportivo|centro deportivo/i,'Gimnasio o centro deportivo',20,8,300,800],
 [/atl[eé]ti/i,'Pista atlética',20,4,240,3000],
 [/plaza activa|m[aá]quinas de ejercicio|calistenia|acondicionamiento/i,'Plaza activa',8,4,300,150],
 [/plaza|parque|[aá]rea verde|jard[ií]n|juegos/i,'Plaza o área verde',8,4,300,1000],
 [/cancha|recinto deportivo|deport/i,'Otro recinto deportivo',10,4,240,600]];
const existe=n=>typeof root[n]!=='undefined'?root[n]:null;
const esVia=P=>!!(P&&P.v&&P.v.via);
const esGen=P=>{const G=existe('PerfilaG2');return !!(P&&P.g&&P.g.tip&&!esVia(P)&&(!G||!G.esGen||G.esGen(P)))};
const uvDe=r=>(String((r||[])[4]||'').match(/\bUV\s+([\w-]+)/i)||[])[1]||'';
// ¿La oferta de este proyecto se mide con el catastro? Devuelve la unidad y qué se puede estimar.
function base(P){
 if(esVia(P)){const V=existe('PerfilaV'),T=V&&V.tipo?V.tipo(P.v.tip)||{}:{},u=T.unidad||P.v.unidad||'unidades',ok=!T.kind||['obra','cons','vial'].includes(T.kind);
  return {ok:ok&&P.v.via!=='f8',u,est:/^m²$/.test(u)?'m2':'',campo:'v.ofertaBuena',manual:P.v.ofertaBuena}}
 if(esGen(P)){const G=existe('PerfilaG2'),T=G&&G.tipo?G.tipo(P.g.tip)||{}:{},u=T.unidad||'usuarios anuales';
  return {ok:!/^(cesfam|cecosf|posta)$/.test(P.g.tip),u,est:/hora/i.test(u)?'hora':/^(espacio-publico|parque-nuevo|parque-mejora)$/.test(P.g.tip)?'hab':'',campo:'g.ofertaActual',manual:P.g.ofertaActual}}
 return {ok:false,u:'',est:'',campo:'',manual:''}}
function tipoDe(r){const t=String((r||[])[1]||''),n=String((r||[])[0]||'');return TIPOS.find(x=>x[0].test(t)&&x[1]!=='Otro recinto deportivo')||TIPOS.find(x=>x[0].test(n))||TIPOS.find(x=>x[0].test(t))||null}
const factor=e=>{e=String(e||'').trim();return e in FACTOR?FACTOR[e]:F_SIN};
// Estimación referencial de un recinto. est: 'hora' (usuarios × horas × días × factor de estado) o 'm2' (superficie × factor). Sin tipo reconocido: null.
// est 'hab': habitantes que atiende un área verde según el estándar de 10 m² por habitante (RIS Espacios Públicos 2026, pág. 9).
const M2HAB=10;
function estimar(r,est,p){const T=tipoDe(r);if(!est||(!T&&!p))return null;if(est==='hab'&&!(p&&p.length)&&!/plaza|[aá]rea verde/i.test(T[1]))return null;p=(p&&p.length?p:est==='hora'?T.slice(2,5):[T[5]]).map(num);const f=factor(r[2]);
 return {v:Math.round(p.reduce((a,x)=>a*x,1)*f/(est==='hab'?M2HAB:1)),p,f,tipo:T?T[1]:String(r[1]||'Recinto')}}
const cap=r=>{const c=r&&r[6];return c&&typeof c==='object'&&!Array.isArray(c)&&c.v!==''&&c.v!=null?c:null};
// Valor vigente de una fila: la estimación automática sigue al estado y al tipo; lo escrito o verificado no se recalcula.
function valor(r,est){const c=cap(r);if(!c)return null;if(/^no existe$/i.test(String(r[2]||'').trim()))return 0;
 if(c.o!=='ver'&&!c.m){const e=estimar(r,est,c.p);if(e)return e.v}return num(c.v)}
function modoDe(P,B){const m=(P.ev||{}).ofModo;return m==='cons'||m==='ref'||m==='man'?m:num(B.manual)?'man':'cons'}
function calc(P){const B=base(P),cat=((P&&P.ev)||{}).cat||[],K=(P&&P.claves)||{},modo=modoDe(P,B);
 const TR=existe('PerfilaTerr');let of=null;if(TR&&TR.catOficial&&B.ok){const G=existe('PerfilaG2'),PF=existe('PerfilaProf');let tema='';try{if(esGen(P)&&PF){const T=G.tipo(P.g.tip)||{};tema=PF.temaDe(P.g.tip,T.nombre,T.sector)}}catch(e){}
  try{const c=TR.catOficial(cat,tema);of=new Set(c.todos||c)}catch(e){}}
 const con=cat.map((r,i)=>({r,i})).filter(x=>Array.isArray(x.r)&&String(x.r[0]||x.r[1]||'').trim()),sel=new Set((K.uv||[]).map(String)),
  sinUV=!sel.size; // sin zona marcada en el mapa no hay área directa que separar: cuentan todos
 const filas=con.map(({r,i})=>{const c=cap(r),v=valor(r,B.est),dir=sinUV||sel.has(uvDe(r)),dup=!!(of&&of.size&&!of.has(r)),org=c?(c.o==='ver'?'ver':'est'):'';
  return {i,nombre:String(r[0]||r[1]).trim(),tipo:String(r[1]||''),estado:String(r[2]||''),uv:uvDe(r),v,org,m:!!(c&&c.m),p:c&&c.p||null,dir,dup,suma:dir&&!dup&&v!=null&&modo!=='man'&&(org==='ver'||modo==='ref')}});
 const D=filas.filter(f=>f.dir&&!f.dup),S=(L,k)=>L.filter(k).reduce((a,f)=>a+num(f.v),0),ver=S(D,f=>f.org==='ver'),todo=S(D,f=>f.org),
  ap=filas.filter(f=>f.suma),manual=num(B.manual),v=modo==='man'?manual:modo==='ref'?todo:ver;
 return {aplica:B.ok,campo:B.campo,u:B.u,est:B.est,modo,elegido:!!(P&&P.ev&&P.ev.ofModo),v,ver,todo,manual,filas,sinUV,
  // Hay una cifra respaldada por el catastro o por el usuario (0 también vale cuando se eligió el modo).
  definida:modo==='man'||!!((P&&P.ev)||{}).ofModo||ap.length>0,
  total:filas.filter(f=>!f.dup).length,directos:D.length,aportan:ap.filter(f=>f.v>0).length,nVer:ap.filter(f=>f.org==='ver'&&f.v>0).length,nEst:ap.filter(f=>f.org==='est'&&f.v>0).length,
  conCap:D.filter(f=>f.org).length,estimada:ap.some(f=>f.org==='est'&&f.v>0)}}
const n1=(k,s,p)=>k+' '+(k===1?s:p);
const unid=u=>u+(/anual|m²|lineal|\bml\b|luminaria|refugio|al año/i.test(u)?'':' al año');
// Oración oficial de la oferta: la misma en pantalla, agentes y Word. '' cuando rige la regla de siempre (0 o total del formulador).
function frase(O){if(!O||!O.aplica||O.modo==='man'||!O.v)return '';const z=O.sinUV?'del entorno del proyecto':'del área de influencia directa',k=O.nVer+O.nEst;
 if(O.modo==='ref'&&O.nEst){const man=O.filas.filter(x=>x.suma&&x.v>0&&x.org==='est'&&x.m).length,aut=O.nEst-man,
  de=[O.nVer?n1(O.nVer,'verificado','verificados')+' en terreno':'',aut?n1(aut,'estimado','estimados')+' según su tipo y estado':'',man?n1(man,'informado','informados')+' por el formulador sin ficha':''].filter(Boolean);
  return `La oferta efectiva se cuantifica en forma referencial en ${fmt(O.v)} ${unid(O.u)}, como suma de la capacidad de ${n1(k,'recinto','recintos')} ${z} (${de.length>1?de.slice(0,-1).join(', ')+' y '+de[de.length-1]:de[0]}), y debe confirmarse con fichas de terreno.`}
 return `La oferta efectiva se cuantifica en ${fmt(O.v)} ${unid(O.u)}, según la capacidad verificada en terreno de ${n1(k,'recinto','recintos')} ${z}; los recintos sin ficha no se suman.`}
const RX_EST=/estimaci[oó]n\s+referencial|(?:capacidad|oferta)\s+(?:\p{L}+\s+){0,2}estimad/iu;
// Modo conservador con oferta 0: qué significa el estado Bueno, Regular o Malo del catastro y por qué no descuenta déficit. '' si no corresponde.
function fraseCero(O){if(!O||!O.aplica||O.modo==='man'||O.v||!O.total)return '';const D=O.filas.filter(f=>f.dir&&!f.dup),ver=O.filas.some(f=>f.org==='ver');
 if(D.length&&D.every(f=>f.org==='ver'))return '';const u=String(O.u||'').replace(/\s+(anuales?|al año)$/i,''),est=['Bueno','Regular','Malo','Muy malo'].filter(e=>O.filas.some(f=>f.org!=='ver'&&f.estado===e)),de=ver?'los recintos sin ficha':'los recintos del catastro';
 return `${est.length?`La clasificación de estado (${est.join(' / ')}) de ${de}`:`La identificación de ${de}`} es preliminar de escritorio, sin verificación en terreno ni medición de capacidad efectiva en ${u}, por lo que su capacidad no se descuenta del déficit hasta su levantamiento formal.`}
const fraseManual=O=>`La oferta efectiva se cuantifica en ${fmt(O.v)} ${unid(O.u)}, según la capacidad informada por el formulador.`;
// Datos que core/textos.js necesita para redactar o corregir (sin dependencias de la app).
const info=O=>({valor:O?O.v:0,modo:O?O.modo:'cons',estimada:!!(O&&O.estimada),frase:frase(O)});

/* ---------- textos ya redactados ---------- */
const FR_CERO='Para efectos del balance, la oferta efectiva cuantificada se considera 0 hasta su verificación en terreno.';
const RX_OF=/La oferta efectiva se cuantifica en [^\n]*?(?:fichas de terreno|sin ficha no se suman)\./g;
const CERO=/oferta\s+(?:efectiva|actual|disponible|cuantificada|existente)[^.;\n]{0,90}?(?:\b(?:es|de|en|a|considera|como)\s+(?:de\s+)?(?:0|cero|nula|inexistente)(?![\d.,]*\d))/i;
const SINCAP=/(?:no\s+cuentan?|sin|carecen?\s+de)\s+(?:con\s+)?capacidad\s+(?:efectiva\s+)?cuantificada/i;
const orac=p=>p.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/);
// Deja una sola afirmación sobre la oferta: la vigente. Solo toca la parte de la oración que dice "oferta 0" o una oración oficial anterior.
function alinear(texto,O){let t=String(texto||'');if(!t.trim()||!O||!O.aplica||O.modo==='man'&&!O.fraseFija)return t;const f=O.fraseFija||frase(O);
 if(t.match(RX_OF)){let k=0;t=t.replace(RX_OF,()=>k++?'':(f||FR_CERO)).replace(/[ \t]{2,}/g,' ').replace(/ +(\n|$)/g,'$1')}
 if(!f)return t;let ya=t.includes(f);
 return t.split(/(\n\s*\n|\n)/).map(p=>/^\s*$/.test(p)?p:orac(p).map(o=>{const a=o.search(CERO),b=o.search(SINCAP);if(a<0&&b<0||o.includes(f))return o;
   const i=Math.min(a<0?1e9:a,b<0?1e9:b);let pre=o.slice(0,i).replace(/[,;:]?\s*(?:(?:estos?|los)\s+recintos?|que|los\s+cuales|pero|aunque|y|por\s+lo\s+que|por\s+eso|para\s+efectos\s+del\s+balance|la|una|frente\s+a|con|,|\s)*$/i,'').trim();
   if(pre.split(/\s+/).length<8)pre='';const add=ya?'':f;ya=true;return [pre?pre.replace(/[.,;]$/,'')+'.':'',add].filter(Boolean).join(' ')}).filter(Boolean).join(' ')).join('').replace(/\n{3,}/g,'\n\n').trim()}
/* Deja un texto coherente con el modo activo y el origen del dato (secciones 2.2, 7.1 y las que hablan de la oferta).
   - Con cifra (estimada, verificada o escrita por el formulador): esa cifra, nunca "oferta 0".
   - En 0 por falta de fichas: no se habla de capacidad "estimada" y, con aclara, se explica que el estado del catastro es preliminar. */
function coherente(texto,O,aclara){let t=String(texto||'');if(!t.trim()||!O||!O.aplica)return t;
 if(O.modo==='man')return O.v?alinear(t,Object.assign({},O,{fraseFija:fraseManual(O)})):t;
 t=alinear(t,O);const f=fraseCero(O);if(!f)return t;let ya=t.includes(f);
 t=t.split(/(\n+)/).map((p,i)=>i%2?p:orac(p).map(o=>{if(!RX_EST.test(o)||!/recint|catastr|oferta|capacidad/i.test(o)||/demanda\s+estimad/i.test(o))return o;if(ya)return '';ya=true;return f}).filter(Boolean).join(' ')).join('').replace(/\n{3,}/g,'\n\n');
 if(ya||!aclara||!(CERO.test(t)||SINCAP.test(t)||/catastr|\brecintos?\b[^.]*\bestado\b/i.test(t)))return t;
 // Va después de la última oración que informa el estado de un recinto; si no hay, después de la que declara la oferta en 0.
 const P=t.split(/(\n+)/).map((p,i)=>i%2?p:orac(p)),pos=[];P.forEach((L,i)=>{if(Array.isArray(L))L.forEach((o,j)=>pos.push([i,j,o]))});
 const est=pos.filter(x=>/\bestado\s+(?:de\s+conservaci[oó]n\s+)?(?:bueno|regular|malo|muy malo)\b|\ben\s+(?:buen|mal|muy mal)\s+estado\b/i.test(x[2])&&/\ba\s+[\d.]+\s*m\b|catastr/i.test(x[2])).pop()||pos.find(x=>CERO.test(x[2])||SINCAP.test(x[2]));
 if(!est)return t;P[est[0]].splice(est[1]+1,0,f);return P.map(x=>Array.isArray(x)?x.join(' '):x).join('')}
// Cifras de oferta y déficit escritas con el valor anterior: se cambian por el vigente. a y b: {oferta, deficit:[…]} en el mismo orden.
function reCifras(texto,a,b){let t=String(texto||'');if(!t.trim()||!a||!b)return t;const M=[];
 (a.deficit||[]).forEach((x,i)=>{const y=b.deficit[i];if(y!=null&&Math.round(x)!==Math.round(y))M.push(['d',fmt(x),fmt(y)])});
 if(Math.round(a.oferta)!==Math.round(b.oferta))M.push(['o',fmt(a.oferta),fmt(b.oferta)]);if(!M.length)return t;
 return t.split(/(\n)/).map(p=>orac(p).map(o=>o.replace(/(d[ée]ficit|oferta)((?:(?!d[ée]ficit|oferta|demanda)[^\d;]|\(?\b20\d\d\b\)?)*)(\d{1,3}(?:\.\d{3})+|\d+)(?![\d.,]*\d|\s*%)/gi,(m,k,mid,n)=>{const h=M.find(x=>x[0]===(/^d/i.test(k)?'d':'o')&&x[1]===n);return h?k+mid+h[2]:m})).join(' ')).join('')}
// Aviso en pantalla para la capacidad calculada por Perfila: dice que se puede seguir y cómo confirmarla.
const avisoEst=O=>`${O.nEst===1?'1 recinto del catastro tiene':O.nEst+' recintos del catastro tienen'} una capacidad estimada por Perfila según su tipo y estado, no medida. Puedes seguir y descargar el Word, que lo declara así. Antes de postular, pregunta a quien administra cada recinto cuántas personas y horas lo usan, y marca "Verificado en terreno".`;
const API={avisoEst,FACTOR,F_SIN,ESTADOS,TIPOS,base,tipoDe,factor,estimar,cap,valor,calc,frase,fraseCero,coherente,info,alinear,reCifras,uvDe,unid,fmt};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaOferta=API;
})(typeof window!=='undefined'?window:globalThis);
