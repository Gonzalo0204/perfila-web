/* Perfila · Observaciones GORE: qué cambia según la vía (window.PerfilaObsVia).
   Un bloque por vía: quién revisa, qué plazo hay para responder, cómo se le explica la vía a la IA y qué términos son de otra vía.
   El motor (observaciones.js) y la pantalla (obsui.js) solo leen el bloque de la vía activa. Un plazo sin fuente no se supone: lo escribe el usuario.
   Navegador y Node (pruebas). */
(function(root){
const RS=[/\bRATE\b/,'el RATE'],SAT=[/recomendaci[oó]n satisfactoria|\bRS\b/i,'la recomendación satisfactoria (RS)'],IDI=[/ficha\s+IDI/i,'la ficha IDI'],SER=[/\bSEREMI\b/i,'la SEREMI'];
const FRIL=[/\bFRIL\b/,'el FRIL'],C33=[/circular\s*(n\s*[°º.]*\s*)?33\b/i,'la Circular 33'],F8=[/FNDR\s*(del\s*)?8\s*%/i,'el FNDR 8 %'],S31=[/menor(es)?\s+a\s+5\.000\s+UTM/i,'la vía menor a 5.000 UTM'],CON=[/bases\s+del\s+concurso/i,'las bases del concurso'];
const GORE='Gobierno Regional';
const VIAS={
 sni:{quien:'el Ministerio de Desarrollo Social y Familia, por medio del RATE',plazo:60,habil:true,fuente:'Normas, Instrucciones y Procedimientos del SNI (NIP) 2026, pág. 42',
  nota:'Si no se responde a tiempo, el BIP carga un RATE OT automático y hay que contestar con un oficio de la institución financiera.',
  ia:'estudio preinversional del Sistema Nacional de Inversiones, revisado por el Ministerio de Desarrollo Social y Familia',ajenos:[FRIL,C33,F8,S31,CON]},
 s31:{quien:`la unidad del ${GORE} a cargo de los proyectos menores a 5.000 UTM`,plazo:P=>{try{return +root.PerfilaS31.reglas(P).plazoObs||0}catch(e){return 0}},habil:false,fuente:'instructivo regional de proyectos menores a 5.000 UTM',
  nota:'Si no se responde a tiempo, la iniciativa se devuelve a la unidad financiera.',
  ia:`proyecto menor a 5.000 UTM del Subtítulo 31, revisado por el ${GORE}; no menciones RS, RATE ni SEREMI`,ajenos:[RS,SAT,SER,FRIL,C33,F8,CON]},
 fril:{quien:`el ${GORE}, en la admisibilidad y la elegibilidad FRIL`,plazo:0,habil:false,fuente:'',nota:'',
  ia:`FRIL, revisado por el ${GORE}; no menciones RS, RATE ni ficha IDI`,ajenos:[RS,SAT,IDI,SER,C33,F8,S31,CON]},
 c33:{quien:`el ${GORE}, según la Circular N° 33 de Hacienda`,plazo:0,habil:false,fuente:'',nota:'',
  ia:`iniciativa de la Circular N° 33 de Hacienda, revisada por el ${GORE}; sí lleva ficha IDI, pero no menciones RS ni RATE`,ajenos:[RS,SAT,FRIL,F8,S31,CON]},
 f8:{carpeta:'Carpeta del concurso',quien:`la comisión evaluadora del concurso FNDR 8 % del ${GORE}`,plazo:0,habil:false,fuente:'',nota:'Los concursos suelen dar plazos cortos: míralo en las bases o en el correo de la observación.',
  ia:`actividad del FNDR 8%, revisada por el ${GORE} según las bases del concurso; no menciones RS, RATE, ficha IDI, VAC ni CAE`,ajenos:[RS,SAT,IDI,SER,FRIL,C33,S31,[/\bVAC\b|\bCAE\b/,'la evaluación social (VAC o CAE)']]}};
const idDe=P=>{try{if(root.PerfilaS31&&root.PerfilaS31.es(P))return 's31'}catch(e){}return P&&P.v&&VIAS[P.v.via]?P.v.via:'sni'};
function de(P){const id=idDe(P),V=VIAS[id];return Object.assign({id,carpeta:'Carpeta BIP'},V,{plazo:typeof V.plazo==='function'?V.plazo(P):V.plazo})}
/** Términos de otra vía que aparecen en el texto nuevo y no estaban en el texto anterior ni los nombró el analista. */
function ajenos(P,nuevo,previo){const L=[];de(P).ajenos.forEach(([re,n])=>{if(!re.test(nuevo)||re.test(previo||''))return;
  const or=String(nuevo).split(/(?<=[.!?])\s+/).filter(o=>re.test(o));if(or.every(o=>/exent|no\s+(requiere|necesita|corresponde|aplica|pasa)/i.test(o)))return;L.push(n)});return L}

// ---------- antecedente de la vía que pide la observación ----------
const VACIAS=new Set('oficio adjunt certif docume vigent falta proyec inicia presen antece firmad copia respal inform corres segun estado munici region gobier public postul comuna propie inmueb emitid incluy acompa solici requie debe deben cuando sobre fecha entre desde'.split(' '));
const raices=s=>[...new Set(String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>3).map(w=>w.slice(0,6)).filter(w=>!VACIAS.has(w)))];
/** items: antecedentes de la vía activa [{k,t,st}]. Devuelve el que calza con la observación, o null. */
function docDe(items,texto){const T=raices(texto);if(!T.length)return null;const R=(items||[]).map(x=>raices(x.t)),fr={};R.flat().forEach(w=>fr[w]=(fr[w]||0)+1);let m=null,mp=0,emp=false;
 R.forEach((r,i)=>{const p=r.filter(w=>T.includes(w)).reduce((a,w)=>a+1/fr[w],0);if(p>mp+1e-9){mp=p;m=items[i];emp=false}else if(p&&Math.abs(p-mp)<1e-9)emp=true});return mp>=.5&&!emp?m:null}

// ---------- días hábiles ----------
// Feriados legales de Chile (Ley N° 2.977 y sus modificaciones; Leyes N° 19.668 y 20.299 para los que se trasladan). No incluye feriados locales ni de elecciones.
function feriados(a){const d=(m,x)=>Date.UTC(a,m-1,x)/864e5,ds=n=>new Date(n*864e5).getUTCDay(),F=[d(1,1),d(5,1),d(5,21),d(6,a%4<2?20:21),d(7,16),d(8,15),d(9,18),d(9,19),d(11,1),d(12,8),d(12,25)];
 [d(6,29),d(10,12)].forEach(n=>{const w=ds(n);F.push(w>=2&&w<=4?n-(w-1):w===5?n+3:n)});{const n=d(10,31),w=ds(n);F.push(w===2?n-4:w===3?n+2:n)}
 const g=a%19,c=Math.floor(a/100),h=(c-Math.floor(c/4)-Math.floor((8*c+13)/25)+19*g+15)%30,i=h-Math.floor(h/28)*(1-Math.floor(29/(h+1))*Math.floor((21-g)/11)),j=(a+Math.floor(a/4)+i+2-c+Math.floor(c/4))%7,l=i-j,m=3+Math.floor((l+40)/44),x=l+28-31*Math.floor(m/4),pas=d(m,x);
 F.push(pas-2,pas-1);return new Set(F)}
const CF={};const habil=n=>{const f=new Date(n*864e5),w=f.getUTCDay(),a=f.getUTCFullYear();return w>0&&w<6&&!(CF[a]=CF[a]||feriados(a)).has(n)};
/** Día (número) en que vence un plazo de n días hábiles contado desde el día hábil siguiente a ini. */
function sumaHabiles(ini,n){let x=ini;while(n>0){x++;if(habil(x))n--}return x}
/** Días hábiles que hay después de a y hasta b (negativo si b es anterior). */
function cuentaHabiles(a,b){if(b<a)return -cuentaHabiles(b,a);let n=0;for(let x=a+1;x<=b;x++)if(habil(x))n++;return n}
const API={VIAS,idDe,de,ajenos,docDe,feriados,sumaHabiles,cuentaHabiles};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaObsVia=API;
})(typeof window!=='undefined'?window:globalThis);
