/* Perfila · Limpieza del texto antes del Word, de las figuras y de lo que guarda la IA.
   Reglas genéricas para cualquier proyecto (no dependen de un caso):
   - sinMeta: quita las notas editoriales o del auditor ("Se depuran del árbol…", "según la observación del analista…").
   - Tablas Markdown: partirTablas las separa del texto (el Word las vuelve tabla nativa) y sinTablaMd las quita de celdas.
   - refsIndice: una remisión entre comillas a una sección con nombre antiguo pasa al título exacto del índice ("7.1. Oferta actual").
   - corregirConteoRecintos: el número de recintos del catastro es uno solo (total del entorno y los que caen dentro de la UV).
   - resolverMarcas y sinCortadas: si falta un dato se quita la oración completa, nunca una parte.
   - siglas: sin paréntesis anidados y con la sigla en mayúsculas ("(Costo Anual Equivalente, CAE)").
   Navegador (window.PerfilaLimpio) y Node (module.exports o globalThis). */
(function(root){
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9ñ ]+/g,' ').replace(/\s+/g,' ').trim();
const ORAC=/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(«"“\u0002])/;
const parrafos=(t,f)=>String(t==null?'':t).split(/(\n+)/).map((p,i)=>i%2?p:f(p)).join('');

/* ---------- Notas editoriales o del auditor ---------- */
const META=[
 /\bse\s+depura(n|ron|r[aá]n)?\s+(del|de\s+los|de\s+las|de\s+la|el|los|las)\b/i,
 /\bcarece(n)?\s+de\s+respaldo\s+en\s+el\s+diagn[oó]stico/i,
 /\b(se\s+)?(elimina|retira|quita|descarta|depura|suprime)(n|ron|do|dos|da|das)?\s+(del|de\s+los|de\s+las|de\s+la)\s+([aá]rbol|listado|lista|texto|secci[oó]n|documento|cap[ií]tulo)\b/i,
 /\b(observaci[oó]n(es)?|comentario(s)?|indicaci[oó]n(es)?)\s+(del?|de\s+la)\s+(auditor|analista|revisor(a)?|redactor|agente|IA)\b/i,
 /\b(a\s+solicitud|seg[uú]n\s+lo\s+(solicitado|indicado|observado)|conforme\s+a\s+lo\s+(observado|solicitado))\s+(del|por\s+el)\s+(auditor|analista|revisor|redactor)\b/i,
 /\bnota\s+(del|para\s+el|al)\s+(redactor|editor|auditor|formulador|revisor)\b/i,
 /\b(en\s+esta|la\s+presente)\s+(versi[oó]n|iteraci[oó]n|correcci[oó]n|reescritura)\s+(del|de\s+la|se)\b/i,
 /\b(se\s+)?(reescribi[oó]|reformul[oó]|corrigi[oó])\s+(la|el|esta|este)\s+(secci[oó]n|texto|p[aá]rrafo|redacci[oó]n)\b/i,
 /\b(texto|secci[oó]n|p[aá]rrafo)\s+(corregid[oa]|reescrit[oa]|ajustad[oa])\s+(seg[uú]n|conforme\s+a)\b/i,
 /\bversi[oó]n\s+(anterior|previa)\s+del\s+(texto|documento|[aá]rbol)\b/i,
];
const esMeta=s=>{const x=String(s||'');return META.some(r=>r.test(x))};
function sinMeta(t){const q=[];const out=filtraOraciones(String(t==null?'':t),esMeta,q);return {texto:out.replace(/\n{3,}/g,'\n\n'),quitadas:q}}

/* ---------- Tablas Markdown ---------- */
const SEP=/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/,FILA=/^\s*\|.*\|\s*$/;
const celdas=l=>l.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>c.trim().replace(/\*\*|__/g,''));
// Una tabla aplanada en una línea ("| A | B | |---|---| | x | y |") se vuelve a partir en filas.
const desaplana=t=>String(t==null?'':t).split('\n').map(l=>/\|\s*:?-{3,}/.test(l)&&(l.match(/\|/g)||[]).length>=6?l.replace(/\|\s+\|(?=\s*\S)/g,'|\n|').replace(/([^\n|])\s*(\|\s*[^|\n]+\|)/,(m,a,b)=>a+'\n'+b):l).join('\n');
function partirTablas(t){const L=desaplana(t).split('\n'),out=[];let buf=[];
 const pushTxt=s=>{const u=out[out.length-1];if(u&&u.t==='txt')u.s+='\n'+s;else out.push({t:'txt',s})};
 const flush=()=>{if(!buf.length)return;const conSep=buf.some(l=>SEP.test(l));
  if(buf.length>=2&&(conSep||buf.length>=3)){const filas=buf.filter(l=>!SEP.test(l)).map(celdas);const head=filas.shift()||[];const n=head.length;out.push({t:'tabla',head,rows:filas.map(r=>r.slice(0,n).concat(Array(Math.max(0,n-r.length)).fill('')))})}
  else buf.forEach(pushTxt);buf=[]};
 L.forEach(l=>{if(FILA.test(l)||(buf.length&&SEP.test(l)))buf.push(l);else{flush();pushTxt(l)}});flush();
 return out.filter(x=>x.t==='tabla'||x.s.trim())}
const tieneTablaMd=t=>/\|\s*:?-{3,}:?\s*\|/.test(String(t||''))||partirTablas(t).some(x=>x.t==='tabla');
// Para celdas y textos cortos: la tabla se quita (sus datos ya están en las tablas del documento) y también la frase que la anunciaba.
function sinTablaMd(t){const s=String(t==null?'':t);if(s.indexOf('|')<0)return s;
 const P=partirTablas(s);let r=P.map((x,i)=>{if(x.t!=='txt')return '';let v=x.s;if(P[i+1]&&P[i+1].t==='tabla')v=v.replace(/(^|[.!?]\s+)[^.!?]*:\s*$/,'$1');return v}).filter(v=>v.trim()).join('\n');
 // Restos sueltos: filas con 3 o más barras y separadores de guiones.
 r=r.replace(/(\|\s*:?-{3,}:?\s*)+\|?/g,' ').replace(/(?:\|[^|\n]*){2,}\|/g,' ').replace(/[ \t]{2,}/g,' ').replace(/ +([.,;:])/g,'$1').replace(/[ \t]*\n[ \t]*/g,'\n');
 return r.trim()}

// Lista con guiones dentro de un párrafo: el Word la mostraba corrida ("lineamientos: - con el 2.2…; - con el 2.1…"). Pasa a prosa.
const sinListas=t=>String(t==null?'':t).replace(/([:;,.])[ \t]*(?:\n[ \t]*)*[-•*][ \t]+(?=\S)/g,(m,p)=>p+' ').replace(/;\s+((?:con|en|de|para|por|el|la|los|las)\s[^;\n]*\.)(?=\s*(?:\n|$))/g,'; y $1').replace(/; y y /g,'; y ');

/* ---------- Remisiones a otras secciones ---------- */
// Nombres antiguos o informales → nombre de la sección del índice (se usa solo si esa sección existe en el documento).
const ALIAS={
 'descripcion de la oferta':'oferta actual','descripcion de la oferta actual':'oferta actual','oferta existente':'oferta actual','analisis de la oferta':'oferta actual','oferta':'oferta actual',
 'marco de politica':'politica sectorial','marco de politicas':'politica sectorial','politicas sectoriales':'politica sectorial','marco normativo y de politica':'politica sectorial','politica':'politica sectorial','orientaciones sectoriales':'politica sectorial',
 'alcance':'alcance de la iniciativa','alcance del proyecto':'alcance de la iniciativa',
 'descripcion del proyecto':'descripcion de las obras','evaluacion de alternativas':'analisis y evaluacion de alternativas','comparacion de alternativas':'analisis y evaluacion de alternativas',
 'terreno':'localizacion y terreno','localizacion':'localizacion y terreno','emplazamiento':'localizacion y terreno','localizacion del proyecto':'localizacion y terreno',
 'modelo de gestion':'modelo de gestion','gestion':'modelo de gestion','modelo de operacion':'modelo de gestion',
 'analisis de la demanda':'demanda','descripcion de la demanda':'demanda','demanda actual':'demanda','estimacion de la demanda':'demanda','balance oferta demanda':'deficit','balance':'deficit',
 'problema central':'problema','arbol de problemas':'problema','plan de difusion':'difusion',
 'alternativas':'alternativas analizadas','alternativas de solucion':'alternativas analizadas',
 'cronograma':'carta gantt','carta gantt':'carta gantt','presupuesto':'presupuesto de la alternativa seleccionada',
 'area de influencia':'area de estudio y de influencia','poblacion objetivo':'poblacion de referencia potencial y objetivo',
 'evaluacion social':'indicadores','operacion y mantencion':'costos anuales de operacion y mantencion',
};
// Secciones que en algunos Word llevan otro título (el del SAR sigue la guía de salud): solo valen si ese título está en el índice.
const ALIAS_WORD={'alcance':'alcance dispositivos sar','localizacion':'estado y condiciones del terreno','terreno':'estado y condiciones del terreno','situacion base optimizada':'proyecto definitivo','justificacion de la alternativa seleccionada':'fundamento de la eleccion entre alternativas'};
// Una línea del árbol y su párrafo son la misma aunque cambie el punto final o los espacios.
const mismaLinea=(a,b)=>{const q=x=>String(x==null?'':x).replace(/^[-•*]\s*/,'').replace(/\s+/g,' ').replace(/[.\s]+$/,'').trim().toLowerCase();return q(a)===q(b)};
const CTX=/(secci[oó]n|secciones|cap[ií]tulo|apartado|ac[aá]pite|punto|t[ií]tulo|v[eé]ase|ver|remite|remitirse)\b[^.;]{0,25}$/i;
function indiceDe(toc){const m=[];(toc||[]).forEach(e=>{const s=String(e&&e.title||e||'').trim(),k=s.match(/^(\d+(?:\.\d+)*)\.?\s+(.*)$/);if(k)m.push({num:k[1],tit:k[2].trim(),n:norm(e&&e.al||k[2]),full:k[1]+'. '+k[2].trim()})});return m}
function resolverRef(txt,idx,conCtx){const n=norm(String(txt).replace(/^\s*\d+(\.\d+)*\.?\s*/,''));if(!n||!idx.length)return null;
 const v0=ALIAS_WORD[n];if(v0){const t=idx.filter(x=>x.n===v0);if(t.length===1)return t[0]}
 const ex=idx.filter(x=>x.n===n);if(ex.length===1)return ex[0];
 const a=ALIAS[n];if(a&&(conCtx||n.split(' ').length>1||/^\s*[A-ZÁÉÍÓÚÑ]/.test(txt))){const t=idx.filter(x=>x.n===a);if(t.length)return t[0]}
 if(conCtx){const tk=n.split(' ').filter(w=>w.length>=4);if(tk.length){const c=idx.filter(x=>tk.every(w=>x.n.split(' ').some(v=>v.startsWith(w.slice(0,Math.max(4,w.length-2))))));if(c.length===1)return c[0]}}
 return null}
// Remisión a una sección que no trata ese tema ("la pobreza regional se describe en «Oferta actual»"): se quita la frase, porque el lector va y no encuentra el dato.
const TEMAS_REM=[[/estrategia regional|\bERD\b|PLADECO|ambos instrumentos|orientaciones sectoriales/i,/estrateg|politica|coherencia|alinea|planifica|pladeco|vincul|alcance/],[/pobreza|vulnerabilidad socio/i,/pobreza|vulnerab|socioecon|problem|comunal|diagnost|territori/]];
const REM=/\b(?:se\s+)?(?:describen?|detallan?|desarrollan?|abordan?|exponen?|presentan?|analizan?|explican?)\s+en\s+(?:(?:la|el)\s+)?(?:secci[oó]n\s+|cap[ií]tulo\s+|apartado\s+)?["“«]([^"”»\n]{3,90})["”»]/i;
function sinRemisionAjena(t){const s=String(t==null?'':t);if(!REM.test(s))return s;
 return s.split('\n').map(p=>{if(!REM.test(p))return p;
  return p.replace(/(["“«]\d+(?:\.\d+)*)\.\s/g,'$1\u0002 ').split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿"“«])/).map(o=>{const m=REM.exec(o);if(!m)return o;const pre=o.slice(0,m.index),i=pre.search(/,\s+(?:porque|ya que|puesto que|cuy[oa]s?|lo que|que)\b[^,]*$/i),suj=i>=0?pre.slice(i):pre,dest=norm(m[1].replace(/\u0002/g,''));
   if(!TEMAS_REM.some(([a,b])=>a.test(suj)&&!b.test(dest)))return o;
   if(i<0)return /,/.test(suj)?o:'';return pre.slice(0,i)+o.slice(m.index+m[0].length)}).filter(Boolean).join(' ').replace(/\u0002/g,'.')}).join('\n')}
// "tres aspectos" con solo dos desarrollados: el número sigue a la enumeración, y los ordinales van corridos.
const CARD=['','uno','dos','tres','cuatro','cinco','seis'],ORD=['primer','segundo','tercer','cuarto','quinto','sexto'];
function enumeracion(t){return String(t==null?'':t).split('\n').map(p=>{const os=p.match(/\ben (primer|segundo|tercer|cuarto|quinto|sexto) lugar\b/gi);if(!os||!/en primer lugar/i.test(os[0])||(p.match(/en primer lugar/gi)||[]).length>1)return p;
  let k=0;const q=p.replace(/\b(en) (primer|segundo|tercer|cuarto|quinto|sexto) (lugar)\b/gi,(m,a,b,c)=>a+' '+ORD[k++]+' '+c),n=os.length+(/\b(Por último|Finalmente),/.test(p)?1:0);if(n<2)return q;
  return q.replace(/\b(tres|cuatro|cinco|seis)(\s+(?:aspectos|razones|motivos|factores|elementos|condiciones|puntos|ámbitos|argumentos|fundamentos|dimensiones|causas|efectos)\b)/i,(m,a,b)=>CARD.indexOf(a.toLowerCase())>n?CARD[n]+b:m)}).join('\n')}
function refsIndice(t0,toc){const t=enumeracion(sinRemisionAjena(t0));const idx=Array.isArray(toc)&&toc.length&&toc[0].full?toc:indiceDe(toc);const s=String(t==null?'':t);if(!idx.length||!/["“«‘]/.test(s))return s;
 return s.replace(/(["“«‘])([^"”»’\n]{3,70})(["”»’])/g,(m,a,x,b,off,all)=>{if(/^\s*\d+(\.\d+)*\.\s/.test(x)&&idx.some(e=>e.full===x.trim()))return m;const r=resolverRef(x,idx,CTX.test(all.slice(Math.max(0,off-40),off)));if(!r)return m;const ar=/(^|\s)(la|el)\s$/i.exec(all.slice(Math.max(0,off-4),off));return (ar?(/el/i.test(ar[2])?'capítulo ':'sección '):'')+a+r.full+b})}

/* ---------- Conteo de recintos del catastro ---------- */
const NUMREC=/\b(\d{1,3})\s+(recintos?|espacios(?:\s+deportivos|\s+p[uú]blicos)?|equipamientos?|instalaciones)\b/gi;
const CTXREC=/catastr|identific|registr|entorno|existen|cuenta con|se ubican|emplazad|levantad|oferta/i;
const SUB=/^.{0,45}?(a menos de|en (mal|regular|buen) estado|m[aá]s cercan|con (iluminaci|cierre|camarines))/i;
function corregirConteoRecintos(t,cc){const cambios=[],s=String(t==null?'':t);if(!cc||!cc.total||!/recinto|espacio|equipamiento|instalaci/i.test(s))return {texto:s,cambios};
 const fuera=cc.dentro!=null?cc.total-cc.dentro:null,ok=new Set([cc.total,cc.dentro,fuera].filter(x=>x!=null));
 const out=parrafos(s,p=>p.split(ORAC).filter(o=>{
   // No se excluyen recintos del conteo por distancia: esa oración se quita (el total es uno solo).
   if(/\b(se\s+)?(excluy\w*|descart\w*|omit\w*|no\s+se\s+consider\w*|se\s+dejan?\s+fuera)\b[^.]*\b(recintos?|espacios|equipamientos?)\b/i.test(o)&&/\d\s*(m|km|metros)\b|distancia/i.test(o)){cambios.push('Se quitó: '+o.trim().slice(0,120));return false}return true})
  .map(o=>{if(!CTXREC.test(o))return o;return o.replace(NUMREC,(m,n,w,off,all)=>{const k=+n;
   // Cada cifra se compara con la que le corresponde: dentro de la UV, fuera de ella ("los otros N") o el total del entorno.
   const pre=all.slice(0,off),antes=pre.slice(-30),despues=all.slice(off+m.length,off+m.length+60);let v;
   if(cc.dentro!=null&&(/^[^.]{0,40}\bdentro de (la|las|los) (unidad|UV|[aá]rea de influencia directa)/i.test(despues)||/\bdentro de (la|las|los) (unidad|UV|[aá]rea de influencia directa)[^,;]*$/i.test(pre)))v=cc.dentro;
   else if(fuera!=null&&(/\b(otros|restantes|dem[aá]s)\s*$/i.test(antes)||/^[^.]{0,40}\b(fuera de|en otras? unidad)/i.test(despues)))v=fuera;
   else if(/\b(de los cuales|de ellos|de estos)\b[^,;]*$/i.test(pre)||SUB.test(despues))return m;
   else if(k===cc.total||(k===cc.dentro||k===fuera)&&/unidad(es)? vecinal|\bUV\b|influencia directa/i.test(all))return m;else v=cc.total;
   if(v===k)return m;cambios.push(`"${m}" → "${v} ${w}" en: ${o.trim().slice(0,90)}`);return v+' '+w})}).join(' '));
 return {texto:out,cambios}}


/* ---------- Puntuación ---------- */
// ".." → "." (sin tocar los puntos suspensivos "..."), ",." → ".", y sin espacios antes de , ; : .
// Un monto con coma en lugar del último punto de miles ("$94.954,027") es error de escritura de la IA: los pesos no llevan decimales.
const milesMonto=t=>String(t==null?'':t).replace(/(\$\s?\d{1,3}(?:\.\d{3})+),(\d{3})(?!\d|,\d)/g,"$1.$2");
const puntuacion=t=>milesMonto(t).replace(/(?<!\.)\.[ \t]*\.(?!\.)/g,'.').replace(/,[ \t]*\./g,'.').replace(/[ \t]+([,;:]|\.(?!\.|\d))/g,'$1');

/* ---------- Datos faltantes: se quita la oración completa ---------- */
// resolver(dato, i): texto → se inserta en lugar del marcador; null → no hay dato y se quita la oración entera; undefined → el marcador queda.
// Nunca se borra solo el marcador: dejaba oraciones cortadas ("Para cuantificar esta causa se requiere y.").
// Texto que la IA entregó con marcas de dato faltante: se quita la cola que lleva la marca (", con [DATO PENDIENTE: …].") o, si la marca va en medio, la oración.
// Devuelve el texto sin marcas y la lista de datos que faltaban. Si todas las oraciones tenían marca, conserva lo que se entiende sin ella.
const MARCA_G=/\(?\[(?:DATO PENDIENTE|PENDIENTE|Completar)\s*:?\s*([^\]]*)\]\)?/gi;
function sinPendientes(t){const s=String(t==null?'':t),faltan=[];if(!/\[(?:DATO PENDIENTE|PENDIENTE|Completar)/i.test(s))return {texto:s,faltan};
 const M=()=>new RegExp(MARCA_G.source,'i'),COLA=new RegExp(',\\s*(?:(?!'+MARCA_G.source+')[^,;.])*'+MARCA_G.source+'\\s*(?=[.;]?\\s*$)','i'),FIN=new RegExp('\\s+(?:con|en|de|del|por|para|mediante|según|a|al|y|sobre)?\\s*(?:el|la|los|las|un|una)?\\s*'+MARCA_G.source+'\\s*(?=[.;]?\\s*$)','i');
 s.replace(MARCA_G,(m,d)=>{const x=String(d||'').trim();if(x&&!faltan.includes(x))faltan.push(x);return m});
 const pasa=laxo=>s.split(/\n\s*\n/).map(p=>p.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/).map(o=>{if(!M().test(o))return o;let r=o.replace(COLA,'');if(M().test(r)&&laxo)r=r.replace(FIN,'');
   if(M().test(r)||r.trim().split(/\s+/).length<5||/\s(es|son|está|están|alcanza|equivale|asciende|cuenta|considera|incluye|tiene|corresponde|consiste)\.?$/i.test(r.trim()))return '';return r.trim().replace(/[;,]?$/,x=>x?'.':'')}).filter(Boolean).join(' ')).filter(Boolean).join('\n\n').trim();
 return {texto:pasa(false)||pasa(true),faltan}}
function resolverMarcas(t,resolver){let i=0;const s=String(t==null?'':t).replace(/[ \t]*\(?\[(?:DATO PENDIENTE|PENDIENTE|Completar)\s*:\s*([^\]]+)\]\)?/gi,(m,d)=>{const r=resolver(d.trim(),i++);return r===undefined?m:r?' '+r:' \u0002'});
 if(s.indexOf('\u0002')<0)return s;
 return filtraOraciones(s,o=>o.includes('\u0002'),[]).replace(/\u0002/g,'').replace(/\n{3,}/g,'\n\n').trim()}
// Respaldo antes de exportar: oración que termina en "se requiere.", "se requiere y.", "se necesita." o "se necesita y.".
// Se exigen 4 palabras para no vaciar una celda de tabla que solo dice "Se requiere".
const CORTADA=/(^|\s)se\s+(requiere|necesita)n?(\s+(y|e|o))?\s*\.\s*$/i;
const esCortada=o=>CORTADA.test(String(o||''))&&String(o).trim().split(/\s+/).length>=4;
function sinCortadas(t){const q=[],s=String(t==null?'':t);if(!/se\s+(requiere|necesita)n?(\s+(y|e|o))?\s*\./i.test(s))return {texto:s,quitadas:q};
 return {texto:filtraOraciones(s,esCortada,q),quitadas:q}}

/* ---------- Siglas y paréntesis ---------- */
// "(costo anual equivalente (cae))" → "(Costo Anual Equivalente, CAE)"; "(cae)" → "(CAE)"; "((x))" → "(x)".
const SIGLA='cae|vac|van|tir|cea|caa';
const siglas=t=>String(t==null?'':t).replace(new RegExp('\\(\\s*([^()]+?)\\s*\\(\\s*('+SIGLA+')\\s*\\)\\s*\\)','gi'),(m,a,s)=>'('+(/^costo anual equivalente$/i.test(a)?'Costo Anual Equivalente':a)+', '+s.toUpperCase()+')')
 .replace(new RegExp('\\(\\s*('+SIGLA+')\\s*\\)','g'),(m,s)=>'('+s.toUpperCase()+')').replace(/\(\s*\(([^()]*)\)\s*\)/g,'($1)');

/* ---------- Problema central dentro de una oración ("El problema … es …") ---------- */
// Si el problema es una oración con verbo conjugado ("Los vecinos tienen…"), va como "es que los vecinos tienen…";
// si es un sintagma nominal ("Déficit de espacios…"), va como "es déficit de espacios…". El verbo de una subordinada ("… que están …") no cuenta.
const VERBO=/(^|\s)(tiene|tienen|presenta|presentan|carece|carecen|cuenta|cuentan|existe|existen|es|son|est[aá]|est[aá]n|enfrenta|enfrentan|sufre|sufren|dispone|disponen|accede|acceden|requiere|requieren|ha|han|hay|debe|deben|puede|pueden|utiliza|utilizan|usa|usan|practica|practican|vive|viven|registra|registran|recibe|reciben|obtiene|obtienen|padece|padecen|muestra|muestran|alcanza|alcanzan|ve|ven|queda|quedan|mantiene|mantienen|necesita|necesitan|se\s+\p{L}+(?:a|e|an|en))(?=\s|[,.;]|$)/iu;
const NO_VERBO=/^(bien|también|gran|tan|plan|pan|orden|examen|margen|origen|imagen|volumen|joven|virgen|quien|alguien|cien|tren|desorden|resumen|régimen|almacén)[,.;]?$/;
const PERSONAS=/^(los|las)?\s*([\d.]+\s+)?(habitantes|vecin[oa]s|personas|usuari[oa]s|familias|niñ[oa]s|jóvenes|estudiantes|residentes|poblador[ea]s|deportistas|trabajador[ea]s|comunidades|hogares)\b/i;
function esOracion(t){const s=String(t||'').trim();if(!s)return false;const sinSub=s.replace(/\b(que|quienes|donde|cuando|cuyo|cuya|cuyos|cuyas|el cual|la cual|los cuales|las cuales)\b[^,;]*/gi,' ');if(VERBO.test(sinSub))return true;
 // Sujeto plural ("Los…", "Las…", "7.202 habitantes…"): también vale otro verbo en tercera persona plural ("limitan", "recorren").
 if(!/^(los|las|\d)/i.test(s))return false;const plural=x=>x.split(/\s+/).slice(2).some(w=>/^\p{Ll}{2,}(an|en)[,.;]?$/u.test(w)&&!NO_VERBO.test(w));
 // Con personas como sujeto, el verbo principal puede venir después de una subordinada sin coma ("Los vecinos que usan la cancha ven limitada…").
 return plural(sinSub)||PERSONAS.test(s)&&(VERBO.test(s)||plural(s))}
const minus=t=>String(t||'').replace(/^(\s*)(\p{Lu})(?!\p{Lu})/u,(m,a,c)=>a+c.toLowerCase());
function fraseProblema(t){const s=String(t||'').trim().replace(/\.$/,'');return esOracion(s)?'que '+minus(s):minus(s)}
// Con el verbo incluido: "es que los vecinos tienen…", "son las malas condiciones…", "es déficit de…". Nunca "es los" ni "es las".
function esProblema(t){const f=fraseProblema(t);return (/^(los|las|unos|unas)\s/i.test(f)?'son ':'es ')+f}

/* ---------- Oraciones que niegan recintos que el catastro sí tiene ---------- */
// Oración que niega recintos que el catastro sí registra (misma regla en app/limpieza.js y core/textos.js; la prueba compara ambas).
// Cubre tiempos y formas ("no identifica", "no identificó", "no se han registrado", "no existen", "no hay", "ningún recinto", "carece de recintos")
// y exige que hable del catastro, la oferta o la prestación del servicio, para no tocar el problema ni las causas.
const NIEGA_RX = /(\bno\s+(se\s+)?(ha(n|bría|brían)?\s+)?(sido\s+)?(identific|registr|observ|encontr|detect|reconoc|catastr|levant|exist|hay\b|cuenta|dispone|presta)\p{L}*\s+(con\s+|de\s+)?((ning[uú]n|otros?|actualmente|hoy|a\s+la\s+fecha)\s+)*|\bcarece(n)?\s+de\s+|\bning[uú]n(a)?\s+)(\p{L}+\s+){0,2}?(recintos?|espacios?\s+(deportivos?|p[uú]blicos?|comunitarios?|recreativos?)|instalaciones|equipamientos?|canchas?|infraestructura\s+(deportiva|comunitaria))\b(?![^.]*\b(en\s+buen\s+estado|habilitad|certificad|adecuad|en\s+condiciones))/iu;
const NIEGA_CTX = /catastr|oferta|identific|registr|exist|\bhay\b|prest|levant|entorno|[aá]rea de influencia/i;
// "registra 5 recintos, todos dentro de la unidad vecinal, por lo que no hay recintos fuera de ella" no niega el catastro: lo afirma.
const SI_HAY=/recintos?\s+fuera\s+de\s+(ella|la\s+unidad|esa\s+unidad|dicha\s+unidad)/i;
const niegaRecintos=t=>{const x=String(t||'');return NIEGA_RX.test(x)&&NIEGA_CTX.test(x)&&!SI_HAY.test(x)};
// Al quitar una oración, la siguiente no puede quedar remitiendo a ella ("Por lo anterior, …"): se le quita el conector.
const CONECTOR=/^(Por lo anterior|Por ello|Por esto|Por tanto|Por lo tanto|En consecuencia|De este modo|As[ií]|Dado lo anterior|Considerando lo anterior)\s*,\s*/i;
const sinConector=o=>o.replace(CONECTOR,'').replace(/^\p{Ll}/u,c=>c.toUpperCase());
function filtraOraciones(s,malo,q){return parrafos(s,p=>{let quit=false;return p.split(ORAC).filter(o=>{if(malo(o)){q.push(o.trim());quit=true;return false}return true}).map(o=>{if(quit&&CONECTOR.test(o)){quit=false;return sinConector(o)}quit=false;return o}).join(' ')})}
// Siempre se quita la oración completa, nunca una parte: así no quedan oraciones truncas sin verbo.
function sinNegacionCatastro(t,total){const q=[],s=String(t==null?'':t);if(!total||!niegaRecintos(s))return {texto:s,quitadas:q};
 return {texto:filtraOraciones(s,niegaRecintos,q),quitadas:q}}

/* ---------- Detector para pruebas y para la hoja de revisión ---------- */
const VIEJAS=['Marco de política','Descripción de la oferta','Descripción de la demanda'];
function problemasTexto(t){const s=String(t||''),p=[];
 if(/\|\s*:?-{3,}:?\s*\|/.test(s)||/\|\s*Indicador\s*\|/i.test(s))p.push('tabla Markdown');
 const m=s.split(/\n+/).flatMap(x=>x.split(ORAC)).filter(esMeta);if(m.length)p.push('nota editorial: '+m[0].slice(0,80));
 if(/\[(DATO PENDIENTE|Completar|PENDIENTE)\b/i.test(s))p.push('marcador [DATO PENDIENTE]');
 VIEJAS.forEach(v=>{if(new RegExp('["“«‘]'+v,'i').test(s))p.push('remisión antigua: '+v)});
 return p}

const API={sinRemisionAjena,enumeracion,mismaLinea,sinListas,NIEGA_RX,NIEGA_CTX,puntuacion,esOracion,fraseProblema,esProblema,sinPendientes,resolverMarcas,esCortada,sinCortadas,siglas,niegaRecintos,sinNegacionCatastro,norm,esMeta,sinMeta,partirTablas,tieneTablaMd,sinTablaMd,indiceDe,resolverRef,refsIndice,corregirConteoRecintos,problemasTexto,ALIAS};
if(typeof module!=='undefined'&&module.exports)module.exports=API;
root.PerfilaLimpio=API;
})(typeof window!=='undefined'?window:globalThis);
