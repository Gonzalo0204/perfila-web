/* Perfila · puntos de intervención (window.PerfilaPuntos).
   Un proyecto tiene siempre un punto principal (P1) y puede sumar otros recintos del mismo sector (P2, P3…) bajo una sola unidad de proyecto.
   P1 usa los campos de siempre (claves.ubic, direccion, rol, supTerreno, terreno; en las vías v.direccion y v.terreno). Los demás van en claves.puntos.
   Con un solo punto nada de lo que sale de aquí cambia el estudio. Funciones puras: sirven igual en el navegador y en Node. */
(function(root){
const num=v=>{const n=typeof v==='number'?v:parseFloat(String(v==null?'':v).replace(/\./g,'').replace(',','.'));return isFinite(n)?n:0};
const nf=(n,d=0)=>num(n).toLocaleString('de-DE',{maximumFractionDigits:d});
const S=v=>String(v==null?'':v).trim();
const enum_=L=>L.length>1?L.slice(0,-1).join(', ')+' y '+L[L.length-1]:L[0]||'';
const DIST=1.5; // km al centro del conjunto; editable por proyecto (claves.distMax)
const TEN=[['municipal','Municipal'],['fiscal','Fiscal'],['bnup','BNUP'],['comodato','Comodato']];
const TENP={municipal:'terreno municipal',fiscal:'terreno fiscal',bnup:'bien nacional de uso público',comodato:'terreno entregado en comodato o concesión',compra:'terreno por adquirir'};
const TENN=Object.assign(Object.fromEntries(TEN),{compra:'Por comprar'});
const AVISO='Este equipamiento podría no compartir área de influencia común. Verifica la unidad de proyecto o evalúa separarlo en otro código BIP.';

const via=P=>P&&P.v&&P.v.via?P.v:null;
// Hay obras en un lugar: FRIL, obras de Circular 33, SNI genérico y menor a 5.000 UTM. No aplica a 8%, adquisiciones, estudios ni SAR.
function aplica(P){if(!P||!P.claves)return false;const v=via(P);
 if(!v)return !!P.g;
 if(v.via==='f8')return false;const V=root.PerfilaV,k=((V&&V.tipo&&V.tipo(v.tip))||{}).kind;return k!=='anf'&&k!=='estudio'}
const coord=u=>Array.isArray(u)&&u.length>1&&isFinite(u[0])&&isFinite(u[1])&&u[0]!==null&&u[1]!==null?[+u[0],+u[1]]:null;
// Tenencia de P1: la detallada (p1Ten) mientras calce con la pregunta "¿Dónde se construye?".
const T_VIA={municipal:'propio',fiscal:'comodato',comodato:'comodato',bnup:'bnup'},T_GEN={municipal:'propio',fiscal:'concesion',comodato:'concesion',bnup:'bnup',compra:'compra'};
function ten1(P){const K=P.claves,v=via(P),t=(v?v.terreno:K.terreno)||'propio',M=v?T_VIA:T_GEN;
 return K.p1Ten&&M[K.p1Ten]===t?K.p1Ten:({propio:'municipal',comodato:'comodato',concesion:'comodato',bnup:'bnup',compra:'compra'})[t]||'municipal'}
/** Todos los puntos, normalizados y en orden: [{i,id,cod:'P1',nom,dir,rol,sup,ubic:[lat,lon]|null,ten,zona,uv}] */
function lista(P){const K=(P&&P.claves)||{},v=via(P),lug=S(v?v.lugar:(P&&P.g||{}).lugar);
 const L=[{id:'p1',nom:S(K.p1Nom)||lug,dir:S(v?v.direccion:K.direccion),rol:S(K.rol),sup:num(K.supTerreno),ubic:coord(K.ubic),ten:ten1(P||{claves:{}}),zona:S(K.prcZona)||S(K.p1Zona),uv:S(K.p1Uv)}];
 if(aplica(P))(K.puntos||[]).forEach(p=>L.push({id:p.id,nom:S(p.nom),dir:S(p.dir),rol:S(p.rol),sup:num(p.sup),ubic:coord(p.ubic),ten:p.ten||'municipal',zona:S(p.zona),uv:S(p.uv)}));
 return L.map((p,i)=>Object.assign(p,{i,cod:'P'+(i+1)}))}
const multi=P=>aplica(P)&&((P.claves.puntos||[]).length>0);
/** Escribe un campo del punto i (0 = P1) donde corresponde. */
function poner(P,i,c,val){const K=P.claves,v=via(P);
 if(i>0){const p=(K.puntos||[])[i-1];if(p)p[c]=val;return}
 if(c==='nom')K.p1Nom=val;else if(c==='dir'){if(v)v.direccion=val;else K.direccion=val}else if(c==='rol')K.rol=val;else if(c==='sup')K.supTerreno=val;
 else if(c==='zona')K.prcZona=val;else if(c==='ubic')K.ubic=val;else if(c==='ten'){K.p1Ten=val;const t=(v?T_VIA:T_GEN)[val];if(t){if(v)v.terreno=t;else K.terreno=t}}}
function agregar(P){const K=P.claves,ids=new Set((K.puntos=K.puntos||[]).map(p=>p.id));let n=2;while(ids.has('p'+n))n++;const p={id:'p'+n,nom:'',dir:'',rol:'',sup:0,ubic:null,ten:lista(P)[0].ten==='compra'?'municipal':lista(P)[0].ten,zona:'',uv:''};K.puntos.push(p);return p}
/** Quita un punto agregado; las partidas que tenía asignadas quedan comunes a todos los recintos. */
function quitar(P,i){const K=P.claves,p=(K.puntos||[])[i-1];if(!p)return;K.puntos.splice(i-1,1);[(P.v||{}).partidas,(P.g||{}).partidas].forEach(L=>(L||[]).forEach(r=>{if(Array.isArray(r)&&r[4]===p.id)r[4]=''}))}

// ---------- territorio ----------
const pip=(x,y,rings)=>{let d=false;for(const r of rings)for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)d=!d}return d};
const km=(a,b)=>{const r=Math.PI/180,h=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742*Math.asin(Math.sqrt(h))};
/** Unidad vecinal que contiene un punto [lat,lon], o null. D: {u:[{c,n,k,p:[anillos],h:[población,…]}]} (territorio.js uv). */
function uvDe(D,u){const c=coord(u);if(!c||!D||!D.u)return null;return D.u.find(x=>pip(c[1],c[0],x.p))||null}
/** Códigos de las unidades vecinales donde caen los puntos, cada una una sola vez. */
function uvUnion(D,L){return [...new Set(L.map(p=>uvDe(D,p.ubic)).filter(Boolean).map(u=>String(u.c)))]}
/** Población Censo 2024 de un conjunto de unidades vecinales: una UV repetida se cuenta una vez. */
function poblacion(D,cods){const s=new Set((cods||[]).map(String));return ((D&&D.u)||[]).reduce((a,u)=>{if(!s.has(String(u.c)))return a;s.delete(String(u.c));return a+(u.h?num(u.h[0]):0)},0)}
const vert=u=>{if(!u._v)Object.defineProperty(u,'_v',{value:new Set(u.p.flatMap(r=>r.map(([x,y])=>x.toFixed(4)+','+y.toFixed(4)))),writable:true});return u._v};
const colindan=(a,b)=>a===b||[...vert(a)].some(z=>vert(b).has(z));
/** Guarda la UV de cada punto y deja marcada en el área de influencia la unión de ellas, sin tocar las que se marcaron a mano. */
function sincronizar(P,D){const K=P.claves,pts=[K].concat(aplica(P)?K.puntos||[]:[]);
 pts.forEach((p,i)=>{const u=uvDe(D,p.ubic);p[i?'uv':'p1Uv']=u?String(u.c):''});
 const nu=uvUnion(D,lista(P)),antes=new Set((K.uvPts||[]).map(String)),mano=new Set((K.uv||[]).map(String).filter(c=>!antes.has(c)));
 K.uv=(K.uv||[]).map(String).filter((c,i,A)=>A.indexOf(c)===i&&(mano.has(c)||nu.includes(c)));nu.forEach(c=>{if(!K.uv.includes(c))K.uv.push(c)});
 K.uvPts=nu.filter(c=>!mano.has(c));return K.uv}
/** Guardia territorial: puntos a más de `max` km del centro del conjunto (el centroide de los que están juntos) o cuya UV no colinda con las del grupo principal. */
function guardia(D,L,max){const Q=L.filter(p=>p.ubic),out=[];max=num(max)||DIST;if(L.length<2||Q.length<2)return out;
 const con=!!(D&&D.u&&D.u.length),U=Q.map(p=>con?uvDe(D,p.ubic):null);
 // Grupos de puntos unidos por la misma UV o por UV colindantes; el principal es el mayor (en empate, el de P1).
 const g=Q.map((_,i)=>i),raiz=i=>g[i]===i?i:raiz(g[i]);
 U.forEach((a,i)=>U.forEach((b,j)=>{if(j<i&&a&&b&&colindan(a,b))g[Math.max(raiz(i),raiz(j))]=Math.min(raiz(i),raiz(j))}));
 const tam={};U.forEach((u,i)=>{if(u)tam[raiz(i)]=(tam[raiz(i)]||0)+1});const pri=+Object.keys(tam).sort((a,b)=>tam[b]-tam[a]||a-b)[0];
 // El centro se mide sobre el grupo principal: así un punto lejano no arrastra el centro ni marca a los que sí están juntos.
 const G=Q.filter((_,i)=>!con||(U[i]&&raiz(i)===pri)),B=G.length?G:Q,c=[0,1].map(k=>B.reduce((a,p)=>a+p.ubic[k],0)/B.length);
 Q.forEach((p,i)=>{const d=km(c,p.ubic),mot=[];if(d>max)mot.push(`a ${nf(d,d<max+.1?2:1)} km del centro del conjunto (máximo ${nf(max,1)} km)`);
  if(con&&!U[i])mot.push('fuera de las unidades vecinales de la comuna');else if(con&&raiz(i)!==pri)mot.push(`en la UV ${U[i].c}, que no colinda con las de los demás puntos`);
  if(mot.length)out.push({i:p.i,cod:p.cod,nom:p.nom,km:d,motivos:mot,aviso:AVISO})});
 return out}

// ---------- presupuesto ----------
/** Inversión por recinto. filas: [recinto, monto]; total: el consolidado, que se reparte en proporción y cuadra al peso. */
function porRecinto(P,filas,total){const L=lista(P),R=L.map(p=>({id:p.id,cod:p.cod,nom:p.nom,base:0,n:[]})),com={id:'',cod:'',nom:'Común a todos los recintos',base:0,n:[]};
 filas.forEach(([id,m,nom])=>{if(!num(m))return;const r=R.find(x=>x.id===id)||com;r.base+=num(m);r.n.push([nom,num(m)])});
 const T=R.concat(com).filter(r=>r.base),s=T.reduce((a,r)=>a+r.base,0);if(!s)return [];const t=Math.round(total==null?s:total);
 T.forEach(r=>{r.monto=Math.round(t*r.base/s);r.pct=r.base/s;r.n=r.n.map(([n,m])=>[n,Math.round(m*t/s)])});const mx=T.reduce((a,r)=>r.monto>a.monto?r:a);mx.monto+=t-T.reduce((a,r)=>a+r.monto,0);return T}
/** Lee las partidas del proyecto (vías: cantidad × precio más GG e IVA; SNI: monto final) y las agrupa por recinto. */
function inversion(P,C){const v=via(P);if(!multi(P))return [];
 return v?porRecinto(P,(v.partidas||[]).map(r=>[r[4]||'',num(r[2])*num(r[3]),r[0]]),C&&C.total):porRecinto(P,((P.g||{}).partidas||[]).map(r=>[r[4]||'',num(r[2]),r[0]]))}
const asignado=P=>multi(P)&&[((P.v||{}).partidas),((P.g||{}).partidas)].some(L=>(L||[]).some(r=>Array.isArray(r)&&r[4]));

// ---------- textos y tabla del Word ----------
const nomP=p=>p.nom?`${p.nom} (${p.cod})`:p.cod;
/** Frases de tenencia agrupadas: "P1 y P3 se emplazan en terreno municipal; P2, en un bien nacional de uso público". */
function tenencias(L){const m={};L.forEach(p=>(m[p.ten]=m[p.ten]||[]).push(p.cod));return Object.entries(m).map(([t,c],i)=>`${enum_(c)}${i?',':c.length>1?' se emplazan':' se emplaza'} en ${t==='bnup'?(c.length>1?'bienes nacionales de uso público':'un bien nacional de uso público'):TENP[t]||TENP.municipal}`).join('; ')}
function textoTerreno(P){const L=lista(P),s=L.every(p=>p.sup)?L.reduce((a,p)=>a+p.sup,0):0;
 return `El proyecto interviene ${L.length} recintos que se formulan como una sola unidad de proyecto: ${enum_(L.map(nomP))}. ${tenencias(L)}.${s?` La superficie total de los recintos es de ${nf(s)} m².`:''}`}
const zonaCod=z=>S(z).replace(/\s*\(.*$/,'');
function filas(L){return L.map(p=>[p.cod,p.nom||'–',p.dir||'–',p.rol||(p.ten==='bnup'?'No aplica':'–'),p.sup?nf(p.sup):'–',p.uv||'–',zonaCod(p.zona)||'–',TENN[p.ten]||'–'])}
const COLS=['Punto','Nombre','Dirección','Rol SII','Superficie m²','UV','Zona PRC','Tenencia'];
/** Tabla compacta de recintos para el Word; vacía con un solo punto. */
function tablaWord(E,P,tit){if(!multi(P))return [];const {T,CAP}=E;return [T(COLS,filas(lista(P)),[700,1700,1838,1000,1050,650,800,1100],{num:false}),CAP(tit||'Recintos que interviene el proyecto','elaboración propia; unidades vecinales MDSF')]}
function tablaInversion(E,P,C){if(!asignado(P))return [];const R=inversion(P,C),{T,CAP,bold}=E;if(!R.length)return [];const t=R.reduce((a,r)=>a+r.monto,0);
 const rows=R.map(r=>[r.cod||'–',r.nom||r.cod,nf(r.monto),nf(r.pct*100,1)+'%']),tot=['','Total',nf(t),'100,0%'];
 return [T(['Punto','Recinto','Inversión $','%'],rows.concat([bold?bold(tot):tot]),[900,4438,2200,1300],{izq:[1]}),CAP('Inversión por recinto','elaboración propia, valores con IVA. El presupuesto es uno solo y consolidado')]}
/** Nota de la carpeta digital: antecedentes de propiedad por cada predio. */
function notaPredios(P){if(!multi(P))return '';const L=lista(P),b=L.filter(p=>p.ten==='bnup').map(p=>p.cod);
 return `Adjuntar por cada uno de los ${L.length} predios intervenidos (${enum_(L.map(p=>p.cod))})`+(b.length?`; en ${enum_(b)}, por ser bien nacional de uso público, corresponde el certificado de la Dirección de Obras Municipales`:'')}
const RX_PRED=/dominio vigente|hipotecas|grav[aá]menes|informaciones previas|\bCIP\b|situaci[oó]n legal del terreno|propiedad del terreno|acredita.{0,30}terreno/i;
/** ¿Este antecedente se pide por predio? Devuelve la nota o ''. */
const notaDoc=(P,t)=>multi(P)&&RX_PRED.test(t||'')?notaPredios(P):'';
/** Datos que faltan de cada punto (solo multi-punto): van como observación y a la hoja de revisión, no al Word. */
function faltan(P){if(!multi(P))return [];return lista(P).map(p=>({cod:p.cod,i:p.i,f:[[p.nom,'nombre'],[p.dir,'dirección'],[p.rol||p.ten==='bnup','rol SII'],[p.sup,'superficie'],[p.ubic,'ubicación en el mapa'],[p.zona,'zona PRC']].filter(x=>!x[0]).map(x=>x[1])})).filter(x=>x.f.length).map(x=>Object.assign(x,{t:`Al punto ${x.cod} le falta: ${enum_(x.f)}.`}))}

const API={DIST,TEN,TENN,AVISO,aplica,lista,multi,poner,agregar,quitar,uvDe,uvUnion,poblacion,colindan,sincronizar,guardia,km,inversion,asignado,tenencias,textoTerreno,filas,COLS,tablaWord,tablaInversion,notaPredios,notaDoc,faltan,enum_,zonaCod};
root.PerfilaPuntos=API;if(typeof module!=='undefined'&&module.exports)module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
