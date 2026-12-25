/* Avra · justificación por calidad (window.PerfilaCal). Vale para el SNI, el menor a 5.000 UTM, el FRIL y la Circular 33.
   Un mejoramiento, una reposición o una conservación pueden fundarse en el mal estado o el bajo estándar de lo que existe, sin déficit de cantidad:
   Metodología General MDSF 2025, págs. 17 a 19 (procesos y tipos de problema) y 28 a 31 (déficit cualitativo).
   P.cal={modo:'cap'|'cal'|'ambas',filas:[[aspecto, cómo está hoy, qué se exige, respaldo]]}. Sin P.cal rige el déficit de cantidad, como antes. */
(function(root){
const G=()=>root.PerfilaG2,V=()=>root.PerfilaV;
const esVia=P=>!!(P&&P.v&&P.v.via);
function es(P){if(esVia(P)){const T=V()&&V().tipo(P.v.tip);return !!(T&&P.v.via!=='f8'&&['obra','cons','vial'].includes(T.kind))}return !!(P&&P.g&&P.g.tip&&P.tipologia!=='sar')}
// Procesos del SNI que resuelven calidad y los que resuelven cobertura (Metodología General 2025, pág. 17).
const CALIDAD=/^\s*(mejoramiento|reposici[oó]n|normalizaci[oó]n|conservaci[oó]n|restauraci[oó]n|habilitaci[oó]n|reparaci[oó]n|recuperaci[oó]n)/i,COBERTURA=/^\s*(construcci[oó]n|ampliaci[oó]n)/i;
const proceso=P=>{const n=String((esVia(P)&&P.v.accion)||(P.meta||{}).nombre||'').trim();return (n.match(/^\S+/)||[''])[0].replace(/[.,:;]+$/,'')};
const sugiere=P=>{const p=proceso(P);return CALIDAD.test(p)?'cal':COBERTURA.test(p)?'cap':''};
const modo=P=>es(P)&&P.cal&&['cap','cal','ambas'].includes(P.cal.modo)?P.cal.modo:'';
const activa=P=>['cal','ambas'].includes(modo(P)),solo=P=>modo(P)==='cal';
const filas=P=>(((P||{}).cal||{}).filas||[]).filter(r=>r&&String(r[0]||'').trim()&&String(r[1]||'').trim());
const PRE=[
 ['Estado de conservación','Infraestructura en buen estado y segura para el uso','Informe técnico de estado y fotografías'],
 ['Iluminación','Nivel de iluminación que permita el uso seguro en horario vespertino','Medición de iluminación o informe eléctrico'],
 ['Accesibilidad universal','Ley 20.422 y artículo 4.1.7 de la Ordenanza General de Urbanismo y Construcciones','Informe de accesibilidad'],
 ['Seguridad de los usuarios','Recinto sin riesgos de caída, estructurales ni eléctricos','Informe técnico de un profesional competente'],
 ['Servicios higiénicos y redes','Servicios higiénicos y redes en funcionamiento y con la normativa sanitaria','Informe sanitario'],
 ['Dimensiones y estándar','Medidas y estándar que fija la norma del recinto','Levantamiento de arquitectura']];
const lista=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+(/^h?i(?!e)/i.test(L[L.length-1])?' e ':' y ')+L[L.length-1],low=s=>String(s||'').replace(/^.(?![A-ZÁÉÍÓÚÑ])/,c=>c.toLowerCase());
const aspectos=P=>lista(filas(P).map(r=>low(String(r[0]).trim())));
// Lo que se declara malo tiene que estar en la obra. Solo se revisan los aspectos que dejan una huella clara en las partidas, y solo con presupuesto detallado.
const OBRA=[[/ilumin|luz/i,/ilumin|luminaria|proyector|reflector|alumbrado|\bfocos?\b|\bled\b|postaci[oó]n|el[eé]ctric/i],[/higi[eé]nic|sanitari|\bba[ñn]os?\b|camar[ií]n/i,/ba[ñn]o|sanitari|artefacto|alcantarill|agua potable|camar[ií]n|ducha|lavamanos|\bWC\b/i],[/accesib/i,/accesib|rampa|podot[aá]ctil|pasamano|baranda|huella|circulaci|acceso|vereda|solera|radier|pavimento/i]];
function sinObra(P){if(!activa(P))return [];const it=((P.pptoDet||{}).items||[]).map(x=>x&&x[1]).filter(Boolean);if(it.length<5)return [];const s=it.join(' · ');return filas(P).map(r=>String(r[0]).trim()).filter(a=>{const x=OBRA.find(([q])=>q.test(a));return x&&!x[1].test(s)})}
// Al quitar un aspecto, las oraciones que solo lo declaran como deficiencia salen de los textos que no se vuelven a redactar.
function sinAspecto(t,asp,otros){const raiz=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z]+/).filter(w=>w.length>5&&!/^(estado|usuarios|servicios)$/.test(w)).map(w=>w.slice(0,7)),A=raiz(asp),B=[].concat(...(otros||[]).map(raiz)),pl=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(!A.length)return t;let n=0;
 const r=String(t||'').split(/\n/).map(p=>{const O=p.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/),Q=O.filter(o=>{const s=pl(o),v=A.some(w=>s.includes(w))&&!B.some(w=>s.includes(w))&&/\b(no|sin|falta|ausencia|carece|deficien\w*|insuficien\w*)\b/.test(s);if(v)n++;return !v});return Q.length===O.length?p:Q.join(' ').replace(/\bEn primer lugar, (\p{L})/u,(m,c)=>c.toUpperCase())}).join('\n');return n?r:t}
const punto=s=>String(s||'').trim().replace(/[.\s]+$/,'');
// Explicación para el Word, la pantalla y los agentes. '' si no se eligió justificar por calidad o falta el detalle.
function frase(P){if(!activa(P)||!filas(P).length)return '';return `La iniciativa se fundamenta ${solo(P)?'en un déficit de calidad':'también en un déficit de calidad'}: lo que existe presta el servicio, pero no alcanza el nivel exigido en ${aspectos(P)}. La Metodología General de Preparación y Evaluación de Proyectos del MDSF (2025) reconoce este déficit cualitativo, que se obtiene al comparar la calidad esperada con la efectiva.`}
function word(E,P){const f=frase(P);if(!f)return [];const {H2,P_,T:TB,CAP}=E,o=[H2('Déficit de calidad'),P_(f)];
 o.push(TB(['Aspecto','Situación actual','Nivel exigido','Respaldo'],filas(P).map(r=>[punto(r[0]),punto(r[1]),punto(r[2])||'Estándar vigente del sector',punto(r[3])||'Informe técnico']),[1700,2900,2438,1800],{num:false,izq:[1,2,3]}));o.push(CAP('Déficit de calidad de la infraestructura existente','elaboración propia'));
 if(solo(P))o.push(P_('El análisis se centra en la población que usa y usará la infraestructura. El proyecto no redistribuye demanda ni busca aumentar la capacidad, sino recuperar el nivel de servicio exigido.'));return o}
// of: oferta actual (undefined si no corresponde revisarla).
function avisos(P,of){const out=[],a=(nivel,t,decide)=>out.push(decide?{nivel,t,decide:1}:{nivel,t});if(!es(P))return out;const p=proceso(P),s=sugiere(P),m=modo(P);
 if(!m&&s==='cal')a('aviso',`El nombre dice "${p}". Eso normalmente se justifica porque lo que existe está malo o no cumple la norma, no porque falte cantidad. Responde la pregunta "¿Qué problema resuelve el proyecto?" para que el estudio lo explique así.`,1);
 if(m==='cap'&&s==='cal')a('aviso',`El nombre dice "${p}", pero elegiste que el problema es falta de capacidad. Revisa cuál de los dos corresponde: para aumentar capacidad, la metodología usa "Construcción" o "Ampliación".`);
 if(m==='cal'&&s==='cap')a('aviso',`El nombre dice "${p}", que es para aumentar capacidad, pero elegiste justificar por calidad. Revisa si corresponde "Mejoramiento", "Reposición" o "Normalización".`);
 if(activa(P)){const F=filas(P);if(!F.length)a('error','Falta decir qué está malo o qué no se cumple hoy. Anota al menos un aspecto y cómo está.');
  else{const n=F.filter(r=>!String(r[3]||'').trim()).length;if(n)a('aviso',`${n===1?'Un aspecto de calidad no tiene':n+' aspectos de calidad no tienen'} respaldo. La metodología pide un informe técnico hecho por un profesional competente.`)}
  sinObra(P).forEach(asp=>out.push({nivel:'aviso',decide:1,fix:'cal',asp,t:`Dijiste que un problema es "${asp}", pero tu presupuesto detallado no trae ninguna partida que lo arregle. El analista lo va a notar: el estudio promete algo que la obra no hace. Agrega esas partidas al presupuesto o, si no son parte de este proyecto, quita "${asp}" de la lista.`}));
  if(solo(P)&&of!==undefined&&!(of>0))a('aviso','La oferta actual está en 0, pero lo que vas a mejorar ya presta servicio. En un proyecto de calidad la oferta no puede ser 0: anota la capacidad de lo que existe hoy.',1)}
 return out}
const API={sinObra,sinAspecto,es,modo,activa,solo,sugiere,proceso,filas,aspectos,frase,word,avisos,PRE};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaCal=API;

/* ---------- pantalla ---------- */
if(typeof document==='undefined'||typeof document.addEventListener!=='function')return;
const P_=()=>typeof cur!=='undefined'&&cur?projs[cur]:null;
function tarjeta(P){if(!es(P))return '';if(typeof NEWROW!=='undefined')NEWROW['cal.filas']=()=>['','','',''];const m=modo(P),s=sugiere(P),b=(k,t)=>`<button type="button" data-calmodo="${k}" aria-pressed="${m===k}">${t}</button>`;
 const ya=new Set((((P.cal||{}).filas)||[]).map(r=>String(r[0]||'').trim()));
 return card('¿Qué problema resuelve el proyecto?',`<div id="cal" tabindex="-1"><div class="modo" role="group" aria-label="Problema que resuelve">${b('cap','Falta capacidad')}${b('cal','Lo que existe está malo o no cumple')}${b('ambas','Las dos cosas')}</div>
 ${!m?`<p class="st" style="margin:10px 0 0">${s==='cal'?`Por el nombre ("${esc(proceso(P))}"), lo más probable es "Lo que existe está malo o no cumple".`:s==='cap'?`Por el nombre ("${esc(proceso(P))}"), lo más probable es "Falta capacidad".`:'Si vas a arreglar o reponer algo que ya existe, elige la segunda opción: no necesitas demostrar que falta cantidad.'}</p>`:''}
 ${activa(P)?`<p class="st" style="margin:10px 0">Anota qué está malo, cómo está hoy y qué se exige. La metodología del MDSF (2025) pide respaldarlo con un informe técnico. Toca un aspecto para agregarlo:</p><div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:10px">${PRE.map((x,i)=>ya.has(x[0])?'':`<button type="button" class="btn sec sm" data-caladd="${i}">+ ${esc(x[0])}</button>`).join('')}</div>${((P.cal||{}).filas||[]).length?TB('cal.filas',[{t:'Aspecto',w:170},{t:'¿Cómo está hoy?',w:240},{t:'¿Qué se exige?',w:220},{t:'Respaldo',w:180}]):''}`:''}</div>`)}
API.tarjeta=tarjeta;
// Los textos automáticos que hablan de déficit se vuelven a escribir; los del usuario y los del redactor no se tocan.
function textos(P){if(!P.g||esVia(P)||!P.g.generado)return;const li=k=>!(P.edit||{})[k]&&!(P.redactado||{})[k];if(li('objetivos.especificos'))P.objetivos.especificos='';['central','causas','efectos'].forEach(k=>{if(li('problema.'+k))P.problema[k]=''});PerfilaG2.generar(P,true)}
document.addEventListener('click',e=>{const t=e.target.closest('[data-calmodo],[data-caladd]'),P=P_();if(!t||!P||!es(P))return;P.cal=P.cal||{modo:'',filas:[]};P.cal.filas=P.cal.filas||[];
 if(t.dataset.calmodo){P.cal.modo=t.dataset.calmodo;textos(P)}else{const x=PRE[+t.dataset.caladd];P.cal.filas.push([x[0],'',x[1],x[2]])}
 markEdit(P,'cal');touch();rerenderSec();if(t.dataset.caladd){const q=document.querySelectorAll('[data-tk^="cal.filas|"][data-tk$="|1"]');if(q.length)q[q.length-1].focus()}});
})(typeof window!=='undefined'?window:globalThis);
