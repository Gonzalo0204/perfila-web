/* Perfila · Coherencia entre capítulos del Word (genérica: vale para todas las vías).
   - fines y medios: el árbol de objetivos es el reflejo positivo del árbol de problemas. Un fin corrido de su efecto se realinea
     y nunca se imprime un efecto negativo como fin.
   - proceso: las alternativas se describen según el proceso SNI (un mejoramiento no es "construcción de nueva infraestructura").
   - descCorta: la celda de la tabla de alternativas lleva solo la solución; lo que ya está en otro capítulo no se repite.
   - refsTema: una remisión sobre la demanda, la oferta o la ERD apunta al capítulo que de verdad trata ese tema.
   - iluminacion: si el presupuesto detallado no trae iluminación, el texto no la promete.
   Navegador (window.PerfilaCoh) y Node. */
(function(root){
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9ñ ]+/g,' ').replace(/\s+/g,' ').trim();
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1),low1=s=>s.charAt(0).toLowerCase()+s.slice(1);
const lineas=t=>String(t||'').split('\n').map(x=>x.replace(/^[-•\s]+/,'').trim()).filter(Boolean);
const dato=x=>{const s=String(x==null?'':x).trim();return /^(null|undefined|ninguno|no aplica|n\/a|-+)?\.?$/i.test(s)?'':s};

/* ---------- Árbol de objetivos ---------- */
const VAC=new Set(['para','sobre','entre','desde','hacia','como','mayor','mayores','menor','menores','poblacion','comuna','territorio']);
const raices=s=>new Set(norm(s).split(' ').filter(w=>w.length>3&&!VAC.has(w)).map(w=>w.slice(0,5)));
const parecido=(a,b)=>{const A=raices(a),B=raices(b);let n=0;A.forEach(w=>{if(B.has(w))n++});return A.size?n/A.size:0};
// La IA a veces entrega el fin (o el medio) de cada elemento en el elemento siguiente: se detecta por las palabras comunes y se corrige.
const mismaL=(a,b)=>{const q=x=>String(x==null?'':x).replace(/\s+/g,' ').replace(/[.\s]+$/,'').trim().toLowerCase();return q(a)===q(b)}; // el punto final no hace distinta una línea del árbol
function alinear(L,k){const V=(L||[]).map(x=>dato(x&&x[k])),n=V.length;if(n<3||V.filter(Boolean).length<2)return V;
 const suma=d=>V.reduce((a,v,i)=>a+(v&&L[i-d]?parecido(v,L[i-d].t):0),0),s0=suma(0),s1=suma(1),s2=suma(-1);
 if(s1>=0.5&&s1>s0*1.5&&s1>s2)return V.map((_,i)=>V[i+1]||'');
 if(s2>=0.5&&s2>s0*1.5)return V.map((_,i)=>V[i-1]||'');
 return V}
// Causas y efectos del catálogo de Perfila cuyo reflejo no sale bien por regla: frase exacta.
const EXACTO=Object.fromEntries([
 ['Pérdida de valor y abandono del espacio público','Espacio público valorado y en uso permanente'],['Riesgos sanitarios','Menores riesgos sanitarios'],['Pérdida de identidad local','Identidad local fortalecida'],['Pérdida de la identidad cultural del territorio','Identidad cultural del territorio fortalecida'],
 ['Menores oportunidades de desarrollo en la primera infancia','Más oportunidades de desarrollo en la primera infancia'],['Menos opciones de trabajo y estudio para quienes cuidan','Más opciones de trabajo y estudio para quienes cuidan'],['Oferta de cupos concentrada fuera del sector','Cupos disponibles cerca del hogar'],
 ['Mayores tiempos de espera y congestión de la red','Menores tiempos de espera y red descongestionada'],['Daños a viviendas, enfermedades respiratorias y dificultad para transitar','Viviendas protegidas, menos enfermedades respiratorias y tránsito expedito'],
 ['Temor, menor uso de los espacios públicos y victimización','Mayor percepción de seguridad y uso de los espacios públicos'],['Riesgos sanitarios y deterioro del entorno','Menores riesgos sanitarios y entorno recuperado'],['Mayor prevalencia de obesidad y enfermedades crónicas','Menor prevalencia de obesidad y enfermedades crónicas'],
 ['Derivación de patologías de baja complejidad a centros de mayor complejidad por falta de exámenes','Resolución local de patologías de baja complejidad'],['Derivación de patologías de baja complejidad a centros de mayor complejidad por falta de diagnóstico','Resolución local de patologías de baja complejidad'],
 ['Largos tiempos de espera e insatisfacción usuaria','Menores tiempos de espera y mayor satisfacción usuaria'],['Atenciones con tiempos de espera prolongados','Atenciones con tiempos de espera oportunos'],
 ['Congestión de las urgencias hospitalarias y uso de recursos caros para patologías de baja complejidad','Descongestión de las urgencias hospitalarias y uso eficiente de los recursos'],
 ['Traslados por medios propios a hospitales de alta complejidad, con mayor costo en tiempo y movilización para los usuarios','Menor necesidad de traslados a hospitales de alta complejidad'],['Traslados por medios propios a hospitales de alta complejidad, con mayor costo en tiempo y movilización','Menor necesidad de traslados a hospitales de alta complejidad'],
 ['Matrícula concentrada en pocos establecimientos','Matrícula distribuida entre los establecimientos'],['Entornos urbanos que facilitan el delito','Entornos urbanos seguros, con vigilancia natural'],
 ['Deterioro de la infraestructura existente por uso y antigüedad, sin conservación oportuna','Infraestructura existente recuperada y con conservación oportuna'],['Daños a la infraestructura producto de un evento declarado zona de catástrofe o emergencia','Infraestructura dañada reparada y operativa'],
 ['Oferta escasa o lejana de actividades culturales, deportivas y recreativas','Oferta suficiente y cercana de actividades culturales, deportivas y recreativas'],['Espacios sin vigilancia natural, sin iluminación y escasa organización vecinal en seguridad','Espacios con vigilancia natural e iluminación, y organización vecinal en seguridad'],
 ['Microbasurales, manejo inadecuado de residuos y tenencia irresponsable de mascotas','Manejo adecuado de residuos y tenencia responsable de mascotas'],['Escasa transmisión de tradiciones, oficios y patrimonio local','Mayor transmisión de tradiciones, oficios y patrimonio local'],
 ['Infraestructura inadecuada, con espacios pequeños y disfuncionales que no cumplen los estándares de recintos sanitarios','Infraestructura que cumple los estándares de recintos sanitarios'],['Equipamiento médico obsoleto o insuficiente','Equipamiento médico renovado y suficiente'],
 ['Unidades de emergencia hospitalaria orientadas a pacientes graves, que reciben consultas de baja complejidad','Consultas de baja complejidad resueltas en la atención primaria'],
 ['Insuficiente personal de atención para la demanda','Dotación de personal acorde a la demanda'],['Insuficiente personal de atención','Dotación de personal suficiente'],['Baja cobertura de vehículos para traslados, crítica en otoño e invierno','Cobertura suficiente de vehículos para traslados'],
 ['Fuentes de agua insuficientes o vulnerables','Fuentes de agua suficientes y seguras']].map(([a,b])=>[norm(a),b]));
const POS=[
 [/^(poblaci[oó]n|vecinos|familias|personas|comunidad\s*\p{L}*|sectores[^,]*?)\s+sin\s+/iu,(m,a)=>a+' con '],[/^la poblaci[oó]n no accede al servicio.*$/i,()=>'La población accede al servicio en su territorio'],
 [/^los vecinos deben desplazarse a otros sectores o no acceden al servicio$/i,()=>'Los vecinos acceden al servicio en su sector'],
 [/^el servicio se presta en forma parcial.*$/i,()=>'El servicio se presta en forma completa'],
 [/^parte de la poblaci[oó]n no accede/i,()=>'La población accede'],
 [/^mayores\s/i,()=>'Menores '],[/^mayor\s+(costo|gasto|riesgo|tiempo|congesti|temor|percepci|victimiz|vulnerab|exposici|carga|presi|demanda|deterioro|contamin|morbil|mortal|desgaste)/iu,(m,a)=>'Menor '+a],
 [/^menores\s+(tiempos|costos|riesgos|gastos)/i,m=>m],[/^menores\s/i,()=>'Mejores '],[/^menor\s+(costo|riesgo|tiempo|gasto)/i,m=>m],[/^menor\s/i,()=>'Mayor '],
 [/^m[aá]s\s+(riesgo|costos?|gastos?)/i,(m,a)=>'Menos '+a],[/^aumento\s+de/i,()=>'Disminución de'],[/^(disminuci[oó]n|reducci[oó]n|baja|ca[ií]da)\s+de/i,()=>'Aumento de'],
 [/^debilitamiento/i,()=>'Fortalecimiento'],[/^deterioro\s+(acelerado\s+)?/i,()=>'Recuperación '],[/^imposibilidad\s+de/i,()=>'Posibilidad de'],
 [/^da[ñn]os\s+a/i,()=>'Menor riesgo de daños a'],[/^enfermedades/i,()=>'Menos enfermedades'],[/^exposici[oó]n/i,()=>'Menor exposición'],[/^riesgos?\s/i,()=>'Menor riesgo '],
 [/^p[eé]rdida\s+de(l)?\s/i,(m,l)=>'Recuperación de'+(l||'')+' '],[/^baj[oa]\s/i,()=>'Mayor '],[/^largos\s+tiempos/i,()=>'Menores tiempos'],[/^congesti[oó]n/i,()=>'Descongestión'],
 [/^insatisfacci[oó]n/i,()=>'Satisfacción'],[/^desconfianza/i,()=>'Mayor confianza'],[/^subutilizaci[oó]n/i,()=>'Uso pleno'],[/^sobreuso(\s+y\s+deterioro\s+acelerado)?/i,()=>'Uso equilibrado'],
 [/^(dificultad|dificultades)\s+(para|de|en)/i,(m,a,b)=>'Facilidades '+(b.toLowerCase()==='de'?'de':'para')],[/^exclusi[oó]n/i,()=>'Inclusión'],[/^interrupciones/i,()=>'Continuidad'],
 [/^respuesta\s+tard[ií]a/i,()=>'Respuesta oportuna'],[/^percepci[oó]n\s+de\s+inseguridad(\s+y\s+abandono)?/i,(m,a)=>a?'Mayor percepción de seguridad y uso':'Mayor percepción de seguridad'],[/^inseguridad/i,()=>'Seguridad'],
 [/^derivaci[oó]n\s+de/i,()=>'Resolución local de'],[/^traslados\s+por\s+medios\s+propios/i,()=>'Traslados oportunos y seguros'],[/^atenciones\s+que\s+no\s+cumplen/i,()=>'Atenciones que cumplen'],
 [/^abastecimiento\s+discontinuo.*$/i,()=>'Abastecimiento continuo por red'],[/^costos\s+sociales\s+del\s/i,()=>'Menores costos sociales del '],[/^decisiones\s+de\s+inversi[oó]n\s+sin\s/i,()=>'Decisiones de inversión con '],
 [/^gasto\s+(.*?)\s+ineficiente/i,(m,a)=>'Gasto '+a+' eficiente'],[/^uso\s+restringido.*$/i,()=>'Uso oportuno del espacio, sin listas de espera'],[/^espacio\s+(p[uú]blico\s+)?subutilizado/i,(m,a)=>'Espacio '+(a||'')+'en uso permanente'],
 [/^incumplimiento/i,()=>'Cumplimiento'],[/^restricci[oó]n(es)?\s+(de|al?|del?)\s/i,()=>'Mayor acceso a '],[/^aislamiento/i,()=>'Integración']];
function positivo(t){const s=String(t||'').trim().replace(/\.$/,'');if(!s)return '';if(EXACTO[norm(s)])return EXACTO[norm(s)];
 for(const [r,f] of POS)if(r.test(s)){let x=s.replace(r,f);
  x=x.replace(/\bcon acceso oportuno(?:\s+al servicio)?\s+o\s+que\s+debe\s+desplazarse.*$/i,'con acceso oportuno en su territorio').replace(/\s+y\s+(menor|mayor|aumento de|deterioro de|baja|riesgo)\b/gi,(m,a)=>' y '+({menor:'mayor',mayor:'menor','aumento de':'disminución de','deterioro de':'recuperación de',baja:'mayor',riesgo:/^Menor/.test(x)?'riesgo':'menor riesgo'})[a.toLowerCase()]).replace(/\bRecuperación de la calidad de vida/,'Mejoramiento de la calidad de vida').replace(/\by\s+menor\s+(calidad|uso|acceso)/i,'y mayor $1');return cap1(x)}
 return ''}
// Un fin o un medio redactado en negativo, o que habla de otro elemento del árbol, no sirve: se deriva del propio efecto o causa.
const NEGA=/^(mayor(es)?\s+(costo|gasto|riesgo|tiempo|congesti|temor|inseguridad|victimiz|exposici|deterioro|contamin|morbil|mortal|desgaste)|(aumento|incremento)\s+del?\s+(la\s+|los\s+|las\s+)?(sedentar|riesgo|costo|gasto|delito|inseguridad|obesidad|enfermedad|deterioro|tiempo|contamin|accident)|p[eé]rdida\s|deterioro\s|falta\s|ausencia\s|carencia\s|d[eé]ficit\s|baj[oa]\s|escas[oa]\s|insuficien|incumplimiento|infraestructura\s+(deteriorada|inadecuada|insuficiente))/i;
const ajeno=(L,i,v)=>{const p=parecido(v,L[i].t);return L.some((x,j)=>j!==i&&x&&x.t&&parecido(v,x.t)>=0.4&&parecido(v,x.t)>p*1.5)};
const sirve=(L,i,v)=>v&&!NEGA.test(v)&&!ajeno(L,i,v)?v:'';
function fines(P){const pr=P.problema||{},E=((pr.det||{}).e)||[],A=alinear(E,'f'),out=[];
 lineas(pr.efectos).forEach(t=>{const i=E.findIndex(x=>x&&mismaL(x.t,t));let f=i>=0?sirve(E,i,A[i]):'';if(f&&E.some(x=>x&&norm(x.t)===norm(f)))f='';f=f||positivo(t);if(f&&!out.includes(f))out.push(f)});return out}
// Condiciones de contexto: el proyecto no las modifica, así que no originan un medio.
const CONTEXTO=/crecimiento|envejecimiento|densidad|vulnerabilidad\s+socio|pobreza|aumento del parque|demograf|condici[oó]n(es)? geogr|clim[aá]tic|alta demanda|territorio extenso|ingresos de los hogares/i;
const MED=[
 [/^capacidad\s+(.*?)\s*insuficiente\s+para/i,(m,a)=>'Capacidad '+(a?a+' ':'')+'suficiente para'],[/^capacidad de la infraestructura actual menor que la demanda/i,()=>'Capacidad de la infraestructura acorde a la demanda'],
 [/^infraestructura\s+deteriorada.*$/i,()=>'Infraestructura renovada y en buen estado'],[/^deterioro\s+(de\s+|del\s+)/i,(m,a)=>'Recuperación '+a],[/^superficies\s+sin\s+pavimento.*$/i,()=>'Superficies pavimentadas y con drenaje adecuado'],
 [/\bque\s+no\s+cumplen?\b/i,m=>/cumplen/i.test(m)?'que cumplen':'que cumple'],[/\bsin\s+cumplimiento\s+de\b/i,()=>'con cumplimiento de'],[/^(inexistencia|ausencia|falta|carencia)\s+de(l)?\s/i,(m,a,l)=>'Disponibilidad de'+(l||'')+' '],
 [/^d[eé]ficit\s+de\s/i,()=>'Mayor dotación de '],[/^distancias\s+y\s+tiempos\s+de\s+traslado\s+elevados/i,()=>'Distancias y tiempos de traslado reducidos'],[/^exposici[oó]n\s+a\s/i,()=>'Menor exposición a '],
 [/^baj[oa]s?\s/i,()=>'Mayor '],[/^escas[oa]s?\s+(.*)$/i,(m,a)=>'Mayor disponibilidad de '+a],[/^recursos\s.*insuficientes?$/i,()=>'Financiamiento disponible para la inversión'],[/^insuficientes?\s+(.*)$/i,(m,a)=>'Mayor '+a],
 [/^cobertura\s+(.*?)\s*insuficiente/i,(m,a)=>'Cobertura '+(a?a+' ':'')+'suficiente'],[/^est[aá]ndar\s+(\p{L}+)\s+insuficiente/iu,(m,a)=>'Estándar '+a+' adecuado'],[/^brechas\s+de\s/i,()=>'Cierre de brechas de '],
 [/^la instituci[oó]n no dispone/i,()=>'La institución dispone'],[/^infraestructura\s+inadecuada.*$/i,()=>'Infraestructura adecuada y funcional'],[/^equipamiento\s+(.*?)\s*obsoleto/i,(m,a)=>'Equipamiento '+(a?a+' ':'')+'renovado'],
 [/^costos\s+de\s+mantenci[oó]n.*crecientes.*$/i,()=>'Costos de mantención controlados'],[/^activos\s+que\s+superaron.*$/i,()=>'Activos renovados y confiables'],[/^viviendas\s+sin\s/i,()=>'Viviendas con '],[/iluminaci[oó]n\s+deficiente.*$/i,()=>'iluminación adecuada y vigilancia natural'],
 [/^da[ñn]os\s+a\s/i,()=>'Reparación de '],[/^redes\s+y\s+obras\s+con\s+vida\s+[uú]til\s+cumplida/i,()=>'Redes y obras renovadas'],[/^fuentes\s+de\s+agua\s+insuficientes.*$/i,()=>'Fuentes de agua suficientes y seguras']];
function medioDe(t){const s=String(t||'').trim().replace(/\.$/,'');if(!s)return '';if(EXACTO[norm(s)])return EXACTO[norm(s)];if(CONTEXTO.test(s))return '';for(const [r,f] of MED)if(r.test(s))return cap1(s.replace(r,f));return ''}
// Medios: uno por cada causa que el proyecto puede modificar; si no se logra derivar al menos la mitad, quedan los objetivos específicos.
function medios(P){const pr=P.problema||{},Cs=((pr.det||{}).c)||[],A=alinear(Cs,'m'),L=lineas(pr.causas),out=[];let base=0;
 L.forEach(t=>{if(CONTEXTO.test(t))return;base++;const i=Cs.findIndex(x=>x&&mismaL(x.t,t)),m=(i>=0&&sirve(Cs,i,A[i]))||medioDe(t);if(m&&!out.includes(m))out.push(m)});
 const es=lineas((P.objetivos||{}).especificos);return out.length>=2&&out.length>=base/2?out:es}

/* ---------- Proceso y alternativas ---------- */
const PROCS=['Mejoramiento','Ampliación','Reposición','Conservación','Normalización','Habilitación','Restauración','Reconstrucción'];
function proceso(P){const o=P.v||P.g||{},n=norm((P.meta||{}).nombre);const p=PROCS.concat('Construcción').find(x=>x===o.accion)||PROCS.find(x=>n.startsWith(norm(x)));return p||'Construcción'}
const existe=P=>PROCS.includes(proceso(P));
const ALT0=['Construcción de nueva infraestructura','Reposición o ampliación de la infraestructura existente'];
// En una obra nueva la segunda opción no puede ser reponer algo que no existe.
const ALT_NUEVA=['Construcción de nueva infraestructura','Construcción por etapas de la nueva infraestructura'];
function altDef(P,i){const p=proceso(P);if(!PROCS.includes(p))return ALT_NUEVA[i]||'';return i===0?p+' de la infraestructura existente en su emplazamiento actual':p==='Reposición'||p==='Reconstrucción'?'Mejoramiento parcial de la infraestructura existente, con reemplazo de los elementos dañados':'Reposición completa de la infraestructura existente'}
// Frases del texto que contradicen el proceso (solo cuando el servicio ya existe).
function textoProceso(t,P){let s=String(t==null?'':t);if(!s||!existe(P))return s;const p=proceso(P),pl=low1(p),a=/ión$/.test(p)?'la':'el';if(!/nueva infraestructura|reposici[oó]n o ampliaci[oó]n|ampl[ií]a la oferta/i.test(s))return s;
 s=s.replace(/\b((?:la|una)\s+)?construcci[oó]n de (?:una\s+)?nueva infraestructura(\s+(?:deportiva|educacional|vial|sanitaria|comunitaria|cultural|p[uú]blica|urbana))?(?:\s+existente)?/gi,(m,ar,ad,off,all)=>{const r=(ar?(/^una/i.test(ar)?(a==='la'?'una ':'un '):a+' '):'')+pl+' de la infraestructura'+(ad||'')+' existente';return /^[A-ZÁÉÍÓÚ]/.test(m)?cap1(r):r});
 // "consiste en el mejoramiento de la multicancha…, mediante el mejoramiento de la infraestructura existente": la segunda parte sobra.
 s=s.replace(new RegExp('(\\b'+pl+' de [^.;]{5,220}?),?\\s+mediante\\s+(?:el|la)\\s+'+pl+' de la infraestructura(?:\\s+\\p{L}+)?\\s+existente','giu'),'$1');
 const r2=low1(altDef(P,1));s=s.replace(/reposici[oó]n o ampliaci[oó]n de la infraestructura(\s+\p{L}+)?\s+existente/giu,(m)=>/^[A-Z]/.test(m)?cap1(r2):r2);
 if(p!=='Ampliación')s=s.replace(/\bampl[ií]a la oferta de (recintos|espacios)/gi,'mejora la oferta de $1');return s}
const YA=/\b(VAC|CAE|VAN|TIR|d[eé]ficit|catastro|usuarios-hora|Estrategia Regional|ERD|PLADECO|cambio clim[aá]tico|mitigaci[oó]n|tasa de descuento|poblaci[oó]n objetivo|beneficiarios?|beneficia\s+directamente)\b/i;
const CLIMA=/cambio clim[aá]tico|emisiones de gases|mitigaci[oó]n de emisiones|adaptaci[oó]n al cambio/i;
const orac=t=>String(t||'').split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡(])/).map(x=>x.trim()).filter(Boolean);
function descCorta(desc,P,i,max){max=max||420;let d=String(desc||'').trim();if(P&&!existe(P)&&i===1&&norm(d)===norm(ALT0[1]))d=ALT_NUEVA[1];if(P&&(!d||(existe(P)&&(ALT0.some(x=>norm(x)===norm(d))||(i===1&&norm(d)===norm(altDef(P,0)))))))d=altDef(P,i)||d;if(P)d=textoProceso(d,P);if(d.length<=max)return d;
 d=d.replace(/,?\s*(con|y) una inversi[oó]n total de \$\s?\d+(?:\.\d{3})*(?=[.,;\s]|$)/gi,'');d=d.split(/\n\s*\n/).filter((x,k)=>!k||!CLIMA.test(x)).join(' ');const O=orac(d.replace(/\s*\n+\s*/g,' ')),bien=O.filter(o=>!YA.test(o)&&!/\bse (selecciona|elige|recomienda)\b/i.test(o));const U=(bien.length?bien:O.slice(0,1)),out=[];let n=0;
 for(const o of U){if(out.length&&n+o.length>max)break;out.push(o);n+=o.length+1}return out.join(' ')}
// Párrafo del formulador sobre cambio climático que venía dentro de la descripción de la alternativa: va en su propia sección.
function clima(desc){const p=String(desc||'').split(/\n\s*\n/).filter(x=>CLIMA.test(x)&&x.length>60);return p.length?p.join('\n\n').trim():''}

/* ---------- Partidas de iluminación ---------- */
function iluminacion(P){const it=((P.pptoDet||{}).items||[]).map(x=>x&&x[1]).filter(Boolean);if(it.length<5)return null;return /ilumin|luminaria|proyector|reflector|alumbrado|\bfocos?\b|\bled\b|postaci[oó]n|el[eé]ctric/i.test(it.join(' · '))}
function sinLuz(t){return String(t||'').replace(/,\s*iluminados\s+y\s+accesibles/gi,' y accesibles').replace(/,\s*los est[aá]ndares ni la iluminaci[oó]n,/gi,' ni los estándares,').replace(/,\s*cierres e iluminaci[oó]n/gi,' y cierres').replace(/,\s*juegos ni iluminaci[oó]n,/gi,' ni juegos,').replace(/,\s*mobiliario antivand[aá]lico e iluminaci[oó]n LED peatonal/gi,' y mobiliario antivandálico').replace(/,\s*iluminaci[oó]n y mantenci[oó]n/gi,' y mantención').replace(/por la iluminaci[oó]n y el uso/gi,'por el uso')}

// ¿El proyecto trae iluminación? Con partidas manda el presupuesto; sin ellas, solo si el formulador la nombra. Lo que no consta no se afirma en el Word.
function conLuz(P){const r=iluminacion(P);if(r!==null)return r;const v=P.v||{},g=P.g||{},QC=typeof PerfilaCal!=='undefined'?PerfilaCal:null,L=[(P.meta||{}).nombre,g.tip,v.tip,v.descripcion].concat((g.alts||[]).slice(0,1).map(a=>a&&(a.nombre+' '+a.desc)),((P.pptoDet||{}).items||[]).map(x=>x&&x[1]),(g.partidas||[]).concat(v.partidas||[]).map(x=>x&&x[0]),QC&&QC.activa(P)?QC.filas(P).map(r=>r[0]):[]);
 return /ilumin|luminaria|proyector|reflector|alumbrado|\bled\b/i.test(L.filter(Boolean).join(' · '))}

/* ---------- Datos de identificación que no son reales ---------- */
// Un código BIP hecho solo de ceros es un relleno: no se imprime.
const bip=x=>{const s=String(x==null?'':x).trim();return /[1-9]/.test(s)?s:''};

/* ---------- Ajustes de todo el Word ---------- */
// Etiqueta antigua del formulario que se copiaba entera en el texto: nombraba tres unidades posibles en vez de una.
const UNIDADES=/,?\s*(?:a trav[eé]s de|por medio de)\s+(?:la unidad municipal competente,\s*)?(?:ya sea\s+)?(?:la\s+|su\s+)?Direcci[oó]n de Aseo y Ornato,\s*(?:la\s+)?(?:Direcci[oó]n de Desarrollo Comunitario\s*\(DIDECO\)|DIDECO)\s+[ou]\s+(?:la\s+)?oficina de Deportes,?/gi;
function pulirDoc(t,P){let s=String(t==null?'':t);if(!s)return s;
 if(/Aseo y Ornato/i.test(s)){const u=String((((P||{}).g||{}).op||{}).unidad||'').trim(),fem=/^(direcci|subdirecci|oficina|secretar|unidad|corporaci|coordinaci|delegaci|secci|divisi)/i.test(u);
  const por=!u?'a través de su unidad competente':/^(la|su)\s/i.test(u)?'a través de '+low1(u):fem?'a través de la '+u:'a través del '+u.replace(/^el\s+/i,'');s=s.replace(UNIDADES,', '+por+',').replace(/,+\s*([.;)])/g,'$1')}
 // "6 recintos …, de los cuales 6 se ubican dentro de la UV": si son todos, se dice así.
 s=s.replace(/(\b\d+) (recintos[^.;]{0,120}?), de los cuales \1 se ubican (dentro de)/g,'$1 $2, todos $3');
 // Sin ninguna ficha verificada, el catastro es de escritorio.
 if(/catastro de terreno/i.test(s)&&!((P||{}).ev||{cat:[]}).cat?.some(r=>r&&r[6]&&r[6].o==='ver'))s=s.replace(/catastro de terreno/gi,m=>m[0]==='C'?'Catastro de escritorio':'catastro de escritorio');
 if(!P||!P.g||!((P.g.op||{}).unidad))s=s.replace(/\b(mediante|por|a trav[eé]s de) las unidades municipales (?:señaladas|indicadas|mencionadas)/gi,'$1 sus unidades competentes');
 return porCalidad(s,P)}
// Proyecto fundado solo en calidad: ninguna frase puede apoyarlo en una falta de oferta. Las que la niegan ("no responde a un déficit de cantidad") quedan igual.
const NIEGA=/\b(no|ni|sin|tampoco|nunca)\b/i,CALEX='déficit de calidad de la infraestructura existente',FALTA_OF='(?:oferta|capacidad|cobertura|cantidad|recintos|servicio(?:\\s+[^.,;"“«]{1,60}?)?)(?=\\s*[,.;)]|\\s+(?:cuy[oa]s?|que|en|del?)\\b|\\s*$)';
const RX_FALTA=new RegExp('\\b(?:(del?\\s+la|del|a\\s+la|al|la|el|una|un)\\s+)?(?:brecha|d[eé]ficit)\\s+de\\s+'+FALTA_OF.replace('(?=','(?:\\s+y\\s+(?:de\\s+)?(?:el|la|del|un|una)?\\s*(?:brecha|d[eé]ficit)\\s+de\\s+'+FALTA_OF+')?(?='),'gi');
function porCalidad(t,P){const s=String(t==null?'':t),QC=typeof PerfilaCal!=='undefined'?PerfilaCal:null;if(!s||s.length<40||!/brecha|d[eé]ficit/i.test(s)||!QC||!P||!QC.solo(P))return s;
 return s.split(/(?<=[.!?])(\s+)(?=[A-ZÁÉÍÓÚÑ¿¡(])/).map(o=>{if(NIEGA.test(o))return o;const x=o.replace(RX_FALTA,(m,a)=>{const q=String(a||'').toLowerCase().replace(/\s+/g,' '),y=(q==='de la'||q==='del'?'del ':q==='a la'||q==='al'?'al ':q==='la'||q==='el'?'el ':q?'un ':'')+CALEX;return /^[A-ZÁÉÍÓÚ]/.test(m)?cap1(y):y}).replace(/(infraestructura existente) de proximidad/g,'$1');
  return x===o?o:x.replace(/((?:cuyo detalle )?se (?:presenta|detalla|desarrolla|describe)n?) en las? secci(?:[oó]n|ones) ["“«][^"”»]+["”»](?:\s+y\s+["“«][^"”»]+["”»])?/i,'$1 en la sección "Déficit de calidad"')}).join('')}

// La justificación repetía el capítulo del terreno entero cuando la localización no diferencia a las alternativas.
const altBreve=t=>String(t==null?'':t).replace(/Respecto de la localizaci[oó]n, [\s\S]{400,}?La localizaci[oó]n no diferencia a las alternativas\./,'Respecto de la localización, ambas alternativas usan el terreno que se describe en la sección "Terreno". La localización no diferencia a las alternativas.');

/* ---------- Años de las cifras de demanda ---------- */
// pr: [[año, demanda, déficit]…], la misma proyección de las tablas. Si una oración da las cifras correctas corridas de año (quedó escrita con otro año base), se corrige el año.
const NO_ANIO=/(censo|encuesta|casen|metodolog[ií]a|ley|decreto|erd|pladeco|estrategia|plan|ris|nip)\b[^,;.]{0,40}$/i;
function aniosCifras(t,pr){const s=String(t==null?'':t);if(s.length<40||!(pr||[]).length||!/demanda|d[eé]ficit|balance|super[aá]vit|holgura|usuari/i.test(s))return s;
 const M=new Map();pr.forEach(r=>{new Set([r[1],Math.abs(r[2])].map(x=>Math.round(x)).filter(x=>x>=1000)).forEach(v=>M.set(v,M.has(v)&&M.get(v)!==r[0]?0:r[0]))});
 return s.split(/(?<=[.!?])(\s+)(?=[A-ZÁÉÍÓÚÑ¿¡(])/).map(o=>{const re=new Set((o.match(/(?<![\d.,$])\d{1,3}(?:\.\d{3})+(?![\d.]*\d)/g)||[]).map(x=>M.get(+x.replace(/\./g,''))).filter(Boolean));if(!re.size)return o;
  const RY=/(\b(?:en|de|al?|para|hacia|hasta|desde|años?|y|entre)\s+|\()(20\d\d)(?!\d|\s*,?\s*(?:MDSF|INE))/gi,Y=[];let m;while((m=RY.exec(o)))if(!NO_ANIO.test(o.slice(0,m.index)))Y.push([m.index+m[1].length,+m[2]]);
  const ys=new Set(Y.map(y=>y[1]));if(!ys.size||[...re].every(y=>ys.has(y)))return o;
  const d=[-1,1,-2,2,-3,3].find(k=>[...re].every(y=>ys.has(y+k)));if(!d)return o;
  let x=o;Y.slice().reverse().forEach(([i,y])=>{if(re.has(y-d))x=x.slice(0,i)+(y-d)+x.slice(i+4)});return x}).join('')}
// Distancias que los textos repiten del catastro, cuando el punto del proyecto se mueve. M: {antes: ahora} en metros.
function textoDist(t,M){return String(t==null?'':t).replace(/(\b(?:a|hasta)\s+)(\d{1,3}(?:\.\d{3})*|\d+)(?=\s+(?:y a\s+[\d.]+\s+)?m(?:etros)?\b)/gi,(m,a,n)=>{const v=M[+n.replace(/\./g,'')];return v?a+milesTxt(v):m})}
// Lleva el punto del proyecto al recinto que el formulador marcó como propio: distancias del catastro y las que citan los textos.
function moverPunto(P,campos){const K=P.claves||{},x=K.catProy;if(!x||!Array.isArray(x.p)||!Array.isArray(K.ubic))return 0;const F=()=>((P.ev||{}).cat||[]).filter(r=>r&&Array.isArray(r[5])),radio=()=>{const L=F().map(r=>nume(r[3]));return L.length?Math.ceil(Math.max(...L)/100)*100:0},a=F().map(r=>nume(r[3])),r0=radio();
 redistancia(P,K.ubic,x.p);const M={};F().forEach((r,i)=>{if(a[i])M[a[i]]=nume(r[3])});if(r0&&!M[r0])M[r0]=radio();K.ubic=[+x.p[0],+x.p[1]];let n=0;(campos||[]).forEach(([v,put])=>{if(typeof v!=='string')return;const w=textoDist(v,M);if(w!==v){put(w);n++}});return n}

/* ---------- Comparaciones territoriales ---------- */
// v: [año, valor, mínimo, máximo] de una estimación comunal; ref: valor regional. Si la referencia cae en el intervalo, no hay diferencia que afirmar.
const enMargen=(v,ref)=>!!(v&&isFinite(+v[2])&&isFinite(+v[3])&&+v[3]>0&&ref>=+v[2]&&ref<=+v[3]);
const pc1=x=>(+x).toFixed(1).replace('.',',')+'%';
// Permisos de edificación [[año, viviendas]]: un período alto que viene cayendo no permite anunciar crecimiento de la población.
function permisos(perm,hog,sirve){const L=(perm||[]).filter(r=>r&&isFinite(+r[0])&&isFinite(+r[1])).slice().sort((a,b)=>a[0]-b[0]);if(!L.length)return '';const t=L.reduce((a,r)=>a+ +r[1],0),q=hog?t/hog:0,m=a=>a.reduce((x,r)=>x+ +r[1],0)/a.length;
 const n=Math.floor(L.length/2),a=L.slice(0,n),b=L.slice(-n),baja=L.length>=4&&m(b)<m(a)*.6;
 return `equivale${sirve.uno?'':'n'} al ${hog?pc1(q*100):'–'} de los hogares censados en 2024`+(q>.05&&baja?`, pero la autorización de viviendas bajó: de un promedio de ${milesTxt(m(a))} al año entre ${a[0][0]} y ${a[a.length-1][0]} a ${milesTxt(m(b))} entre ${b[0][0]} y ${b[b.length-1][0]}. Por eso el crecimiento de la población se proyecta con la tasa oficial y no con los permisos`:`, lo que da cuenta de ${q>.05?'un crecimiento habitacional relevante que '+sirve.t:'un crecimiento habitacional moderado'}`)}

/* ---------- Remisiones ---------- */
function refsTema(t,idx){const s=String(t==null?'':t);if(!idx||!idx.length||!/["“«]/.test(s))return s;const b=n=>idx.find(x=>x.n===n),OD=b('oferta demanda y deficit')||b('oferta demanda y deficit proyectado')||b('oferta actual'),ER=b('coherencia con la estrategia regional de desarrollo'),LO=b('localizacion'),AL=b('analisis y evaluacion de alternativas'),PT=idx.find(x=>/^presupuesto/.test(x.n));
 return s.split(/(?<=[.!?])(?<!["“«]\d+(?:\.\d+)*\.)(\s+)(?=[A-ZÁÉÍÓÚÑ¿¡(])/).map(o=>!/detall|desarroll|describ|present|fundament/i.test(o)?o:o.replace(/(["“«])([^"”»\n]{3,70})(["”»])/g,(m,a,x,c)=>{const n=norm(x.replace(/^\s*\d+(\.\d+)*\.?\s*/,''));
  if(/^(marco de politicas?|politica sectorial)$/.test(n)){if(OD&&/\b(demanda|oferta|d[eé]ficit|brecha|balance|recintos)\b/i.test(o))return a+OD.full+c;if(LO&&/\b(densa|densidad)\b/i.test(o))return a+LO.full+c}
  if(AL&&n==='justificacion de la alternativa seleccionada'&&/\b(comparaci[oó]n|costos de mantenci[oó]n entre)\b/i.test(o))return a+AL.full+c;
  if(PT&&/^descripcion de (las obras|la obra|los bienes)$/.test(n)&&!/componente/i.test(o)&&o.indexOf(PT.full)<0&&/(presupuesto|monto de (la )?inversi[oó]n|costo total)[^"“«]{0,90}$/i.test(o.slice(0,o.indexOf(m))))return a+PT.full+c;
  if(ER&&n==='situacion base optimizada'&&/\b(coherencia|se vincula|aporta)\b/i.test(o)&&/Estrategia Regional|\bERD\b|PLADECO/i.test(o))return a+ER.full+c;return m})).join('')}

/* ---------- Metodologías con su nombre formal ---------- */
const METS=[[/^Metodologia_APS/i,'Metodología de Proyectos de Atención Primaria de Salud'],[/Guia-Metodologica_SAR/i,'Guía Metodológica SAR'],[/Guia-Metodologica-CECOSF/i,'Guía Metodológica CECOSF'],[/COSAM/i,'Metodología de Centros de Salud Mental Comunitaria (COSAM)'],[/SAMU/i,'Metodología SAMU'],
 [/^Infraestructura-Educacional/i,'Metodología de Infraestructura Educacional'],[/Educ_Parvularia/i,'Metodología de Educación Parvularia'],[/educacion-superior/i,'Guía de Proyectos de Educación Superior'],[/^Metodologia-Patrimonio/i,'Metodología de Proyectos Patrimoniales'],[/aguas-servidas/i,'Metodología de Aguas Servidas'],[/campamentos/i,'Metodología de Campamentos'],[/PQMB/i,'Metodología del Programa Quiero Mi Barrio'],
 [/Metodologia-APR/i,'Metodología de Agua Potable Rural'],[/Saneamiento_Sanitario_Rural/i,'Manual de Saneamiento Sanitario Rural'],[/aguas-lluvias/i,'Metodología de Evacuación y Drenaje de Aguas Lluvias'],[/Defensas-fluviales/i,'Metodología de Defensas Fluviales'],[/metodologia-riego/i,'Metodología de Riego'],[/GIRS/i,'Metodología de Gestión Integral de Residuos Sólidos'],[/Caletas/i,'Metodología de Caletas Pesqueras'],[/Bomberos/i,'Metodología de Cuarteles de Bomberos'],
 [/vigilancia-Policial/i,'Metodología de Vigilancia Policial'],[/Equipamiento-Carabineros/i,'Metodología de Equipamiento de Carabineros'],[/Edif-Publica/i,'Metodología de Edificación Pública'],[/JUSTICIA_JUVENIL/i,'Metodología de Justicia Juvenil'],[/Reemplazo-Alumbrado/i,'Metodología de Reemplazo de Alumbrado Público'],[/Electrificacion_Rural/i,'Metodología de Electrificación Rural'],[/ACS_Hogares/i,'Metodología de Agua Caliente Sanitaria en Hogares'],[/ACS_Establec/i,'Metodología de Agua Caliente Sanitaria en Establecimientos Públicos'],[/Energia_Distrital/i,'Metodología de Proyectos de Energía Distrital'],
 [/Telecomunicaciones/i,'Metodología de Telecomunicaciones'],[/^Informatica/i,'Metodología de Proyectos Informáticos'],[/Instalaciones_Turisticas/i,'Metodología de Instalaciones Turísticas'],[/Areas_Silvestres/i,'Metodología de Áreas Silvestres Protegidas'],[/^Interurbano/i,'Metodología de Vialidad Interurbana'],[/Transito-Generado/i,'Instructivo de Tránsito Generado'],[/Caminos_Bajo_Estandar/i,'Metodología de Caminos de Bajo Estándar'],[/Mejoramiento_Caminos_Rurales/i,'Instructivo de Mejoramiento de Caminos Rurales'],
 [/mespivu/i,'Manual de Evaluación Social de Proyectos de Vialidad Urbana (MESPIVU)'],[/Vialidad-Intermedia/i,'Metodología de Vialidad Intermedia'],[/Vialidad-Local/i,'Metodología de Vialidad Local'],[/Ciclo-Rutas/i,'Metodología de Ciclorrutas'],[/Aerodromos/i,'Metodología de Pequeños Aeródromos'],[/Aeropuertos/i,'Metodología de Aeropuertos'],[/Transporte-Ferroviario/i,'Metodología de Transporte Ferroviario'],
 [/deportes[-_ ]*(\d{4})/i,'Metodología de Formulación y Evaluación de Proyectos de Infraestructura Deportiva'],[/^METODOLOGIA-GENERAL/i,'Metodología General de Preparación y Evaluación de Proyectos']];
function metodologia(archivo){const a=String(archivo||'').replace(/\.pdf$/i,'').replace(/^\d+wpdm_/,'');const y=/^[^A-Za-z]*(2[0-9])\d{4}_/.test(a)&&!/20[0-3]\d(?=\D|$)/.test(a.replace(/^\d+/,''))?'20'+/^(\d\d)/.exec(a)[1]:(a.match(/(?:^|\D)0?[1-9]?(20[12]\d)(?=\D|$)/)||[])[1]||(a.match(/(?:^|\D)(20[0-3]\d)(?=\D|$)/)||[])[1]||(a.match(/\d{2}(20[0-3]\d)$/)||[])[1]||(a.match(/(20[12]\d)(?:0\d|1[0-2])[0-3]\d$/)||[])[1]||'';const f=METS.find(([r])=>r.test(a));
 if(f)return f[1]+(y?' ('+y+')':'');return a.replace(/^[\d_]+/,'').replace(/[-_]+/g,' ').replace(/\s+(final|vf|v\d[\d.]*)\b/gi,'').replace(/\bMetodologi?I?a\b/gi,'Metodología').trim()}

/* ---------- Avisos de coherencia entre pasos (todas las vías) ---------- */
const nume=x=>{const v=typeof x==='number'?x:parseFloat(String(x==null?'':x).replace(/\./g,'').replace(',','.'));return isFinite(v)?v:0};
const milesTxt=n=>Math.round(n).toLocaleString('de-DE');
// Partidas que se miden sobre el suelo: no pueden superar la superficie del terreno. Muros, pinturas y cierres no cuentan.
const EN_SUELO=/escarpe|trazado|replant|nivelaci|limpieza|carpeta|pavimento|radier|base\s+(granular|estabiliz)|estabilizad|sub\s*-?\s*base|c[eé]sped|pasto|maicillo|baldosa|adoqu[ií]n|asfalto|caucho/i,NO_SUELO=/muro|fachada|cielo|cubierta|techumbre|estuco|pintura|moldaje|cierre|reja/i;
function supTerreno(P){const K=P.claves||{},PT=typeof PerfilaPuntos!=='undefined'?PerfilaPuntos:null;if(PT&&PT.multi(P)){const L=PT.lista(P).map(p=>nume(p.sup));return L.every(x=>x>0)?L.reduce((a,b)=>a+b,0):0}return nume(K.supTerreno)}
function supExcedida(P){const sup=supTerreno(P);if(!sup)return null;let m=null;((P.pptoDet||{}).items||[]).forEach(x=>{if(!x||!/^m(2|²|ts?2)\.?$/i.test(String(x[2]||'').trim()))return;const q=nume(x[3]),t=String(x[1]||'');if(q>sup*1.02&&EN_SUELO.test(t)&&!NO_SUELO.test(t)&&(!m||q>m.q))m={q,t:t.trim(),sup}});return m}
// Primer año de operación: el del mes siguiente al término de la última actividad de la carta Gantt.
function anioOperacion(P){const c=P.crono||{},m=/^(\d{4})-(\d{1,2})/.exec(String(c.inicio||''));if(!m||!(P.gantt||[]).length)return 0;let fin=0;const PC=typeof PerfilaCore!=='undefined'?PerfilaCore:null;
 try{if(PC&&PC.calcularCronograma)fin=Math.max(0,...PC.calcularCronograma({inicio:c.inicio,plazo_dias:nume(c.dias)||null,actividades:P.gantt.map(g=>({actividad:String(g[0]||''),mes_inicio:nume(g[1]),mes_termino:nume(g[2])}))},1).actividades.map(a=>a.mes_termino))}catch(e){}
 if(!fin)fin=Math.max(0,...P.gantt.map(g=>nume(g[2])));return fin?+m[1]+Math.floor((+m[2]-1+fin)/12):0}
// Recintos de la base de Perfila que están dentro del radio del catastro y no figuran en él. La app los carga en segundo plano.
const FALTAN=new WeakMap();
const metros=(a,b)=>{const r=Math.PI/180,x=(b[1]-a[1])*r*Math.cos((a[0]+b[0])/2*r),y=(b[0]-a[0])*r;return Math.sqrt(x*x+y*y)*6371000};
function radioCat(P){const ds=((P.ev||{}).cat||[]).filter(r=>r&&r[0]).map(r=>nume(r[3])).filter(x=>x>0);return ds.length?Math.min(1000,Math.max(400,Math.ceil(Math.max(...ds)/100)*100)):500}
// Dos registros son el mismo recinto si vienen de fuentes distintas y casi coinciden, o si están uno sobre otro. Canchas vecinas de una misma fuente son distintas.
const mismo=(a,b)=>{if(String(a.id)===String(b.id))return true;if((a.tipo||'')!==(b.tipo||''))return false;const d=metros([+a.lat,+a.lon],[+b.lat,+b.lon]);return d<(String(a.fuente||'')!==String(b.fuente||'')?20:8)};
const sinRepetir=L=>(L||[]).reduce((o,x)=>{if(!o.some(y=>mismo(x,y)))o.push(x);return o},[]);
// Decisiones del formulador: claves.catRev guarda ids o "@lat,lon" (filas que quitó de la tabla) y claves.catProy, el recinto del propio proyecto.
const decidido=(K,x,p)=>(K.catRev||[]).some(v=>{v=String(v);if(v===String(x.id))return true;if(v[0]!=='@')return false;const q=v.slice(1).split(',').map(Number);return metros(q,p)<8})||!!(K.catProy&&(String(K.catProy.id)===String(x.id)||(Array.isArray(K.catProy.p)&&metros(K.catProy.p,p)<20)));
function faltantes(P,base){const K=P.claves||{},PT=typeof PerfilaPuntos!=='undefined'?PerfilaPuntos:null,u=Array.isArray(K.ubic)&&isFinite(+K.ubic[0])&&isFinite(+K.ubic[1])?[+K.ubic[0],+K.ubic[1]]:null;if(!u)return [];
 const cen=PT&&PT.multi(P)?PT.lista(P).filter(p=>p.ubic).map(p=>[+p.ubic[0],+p.ubic[1]]):[u],R=radioCat(P),cat=((P.ev||{}).cat||[]).filter(r=>r&&r[0]),out=[];
 sinRepetir(base).forEach(x=>{const p=[+x.lat,+x.lon],d=Math.min(...cen.map(c=>metros(c,p)));if(d>R||decidido(K,x,p))return;
  if(cat.some(r=>Array.isArray(r[5])&&metros([+r[5][0],+r[5][1]],p)<20)||(x.nombre&&cat.some(r=>!Array.isArray(r[5])&&norm(r[0])===norm(x.nombre))))return;const n=x.nombre||(x.calle?'recinto en '+x.calle:'recinto sin nombre');
  // Si la tabla ya tiene uno con el mismo nombre, se dice cuál y a qué distancia está: suelen ser dos recintos de la misma calle.
  let ig=null;((P.ev||{}).cat||[]).forEach((r,i)=>{if(!r||!Array.isArray(r[5])||norm(String(r[0]).replace(/\s*\([\d.]+ m\)$/,''))!==norm(n))return;const m=Math.round(metros([+r[5][0],+r[5][1]],p));if(!ig||m<ig.m)ig={fila:i+1,m}});
  out.push({id:String(x.id),p,d:Math.round(d),n,ig,x})});
 return out.sort((a,b)=>a.d-b.d)}
const setFaltan=(P,L)=>{FALTAN.set(P,L||[])},getFaltan=P=>FALTAN.get(P)||[];
// Una obra sobre algo que ya existe puede tener ese mismo recinto en el catastro (misma calle que la dirección del proyecto). Se pregunta; nunca se decide solo.
const GEN=/^(calle|pasaje|psje|avenida|avda|camino|ruta|sector|villa|poblacion|block|lote|sitio|norte|sur|oriente|poniente|numero|esquina|entre|cancha|multicancha|plaza|parque|sede)$/;
function propio(P){const K=P.claves||{},PT=typeof PerfilaPuntos!=='undefined'?PerfilaPuntos:null;if(K.catProy||!existe(P)||(PT&&PT.multi(P)))return null;
 const tk=norm(K.direccion||(P.v||{}).direccion||'').split(/[^a-z0-9ñ]+/).filter(w=>w.length>3&&!/^\d/.test(w)&&!GEN.test(w)).filter(w=>!norm([K.comuna,(P.meta||{}).comuna].join(' ')).includes(w));if(!tk.length)return null;
 let r=null;((P.ev||{}).cat||[]).forEach((c,i)=>{if(!c||!c[0]||(K.catOtra||[]).includes(c[0]))return;const w=norm(c[0]).split(/[^a-z0-9ñ]+/),d=nume(c[3]);if(d>300||!tk.every(t=>w.includes(t)))return;if(!r||d<r.d)r={fila:i,d,n:c[0],p:Array.isArray(c[5])?c[5]:null}});return r}
// El recinto marcado como propio debe estar donde está el punto del proyecto.
function proyLejos(P){const K=P.claves||{},x=K.catProy,PT=typeof PerfilaPuntos!=='undefined'?PerfilaPuntos:null;if(!x||!Array.isArray(x.p))return null;
 const L=(PT&&PT.multi(P)?PT.lista(P).map(p=>p.ubic):[K.ubic]).filter(u=>Array.isArray(u)&&isFinite(+u[0]));if(!L.length)return null;const d=Math.round(Math.min(...L.map(u=>metros([+u[0],+u[1]],x.p))));return d>60?{d,n:x.n}:null}
// Al mover el punto del proyecto se actualizan las distancias medidas desde el punto anterior; las que escribió el formulador no se tocan.
function redistancia(P,antes,ahora){let n=0;if(!Array.isArray(antes)||!Array.isArray(ahora))return n;((P.ev||{}).cat||[]).forEach(r=>{if(!r||!Array.isArray(r[5]))return;const p=[+r[5][0],+r[5][1]];if(Math.abs(nume(r[3])-metros([+antes[0],+antes[1]],p))>5)return;r[3]=Math.round(metros([+ahora[0],+ahora[1]],p));n++});return n}
// Cambia el año base y lo que los textos dicen de él: "año base (2026)" y el horizonte "2027-2036".
function textoBase(t,b,a,H){let s=String(t==null?'':t);if(!s||b===a)return s;const f=b+H;
 s=s.replace(new RegExp('(años?\\s+base\\s*(?:\\(|,\\s*|es\\s+(?:el\\s+)?|de\\s+|:\\s*)?)'+b+'(?!\\d)','gi'),'$1'+a);
 return H?s.replace(new RegExp('(?<!\\d)'+(b+1)+'(\\s*(?:-|–|a|al|y|hasta)\\s*(?:el\\s+)?(?:año\\s+)?)'+f+'(?!\\d)','g'),(m,x)=>(a+1)+x+(a+H)):s}
// c: capítulo de cada aviso en la vía {oferta, terreno, base}; los que no aplican a la vía se omiten.
function avisos(P,c){const O=[],F=c.oferta==null?[]:getFaltan(P);
 if(F.length){const n=F.length,u=n===1;O.push({cap:c.oferta,nivel:'aviso',fix:'cat',t:`${u?'Hay 1 recinto cercano que no está':`Hay ${n} recintos cercanos que no están`} en tu tabla del catastro. Los que ya pusiste están bien: ${u?'este es otro, que aparece':'estos son otros, que aparecen'} en el mapa a menos de ${milesTxt(radioCat(P))} m del proyecto. ${u?'Decide si lo agregas':'Decide si agregas cada uno'} o no corresponde.`})}
 const mio=c.oferta==null?null:propio(P);if(mio)O.push({cap:c.oferta,nivel:'aviso',decide:1,fix:'propio',fila:mio.fila,t:`"${mio.n}" está en la misma calle que tu proyecto, a ${milesTxt(mio.d)} m del punto que marcaste, y hoy se cuenta como otro recinto del sector. ¿Es el que vas a intervenir?`});
 const pr=c.terreno==null?null:proyLejos(P);if(pr){const multi=typeof PerfilaPuntos!=='undefined'&&PerfilaPuntos.multi(P);O.push(Object.assign({cap:c.terreno,nivel:'aviso',decide:1,t:`El punto del proyecto en el mapa está a ${milesTxt(pr.d)} m de "${pr.n}", que marcaste como el recinto de tu proyecto. Uno de los dos está mal ubicado. Las distancias a los demás recintos se miden desde ese punto, así que hoy salen de otro lugar.`},multi?{}:{fix:'mover'}))}
 const pl=/\b(multicanchas|canchas|plazas|sedes|gimnasios|parques|juntas)\b/i.exec(String((P.meta||{}).nombre||'')),PTn=typeof PerfilaPuntos!=='undefined'?PerfilaPuntos:null;if(pl&&PTn&&!PTn.multi(P)&&Array.isArray((P.claves||{}).ubic))O.push({cap:0,nivel:'aviso',t:`El nombre de la iniciativa dice "${pl[1]}", en plural, pero el proyecto tiene un solo punto en el mapa. Si es una sola, escríbelo en singular. Si son varias en lugares distintos, agrega cada punto. Si están todas en el mismo terreno, déjalo así.`});
 const s=c.terreno==null?null:supExcedida(P);if(s)O.push({cap:c.terreno,nivel:'aviso',t:`La superficie del terreno (${milesTxt(s.sup)} m²) es menor que la partida "${s.t}" (${milesTxt(s.q)} m²). Corrige la superficie o la cubicación: el analista compara ambas.`});
 if(c.base!=null&&P.g){const a=anioOperacion(P),b=nume(P.g.base);if(a&&b&&a>b+1)O.push({cap:c.base,nivel:'aviso',fix:'base',anio:a-1,t:`El año base debería ser ${a-1}, no ${b}. Con ${b}, la evaluación cuenta usuarios desde ${b+1}, pero según tu carta Gantt la obra recién empieza a funcionar en ${a}. Cambiarlo no altera los costos (VAC y CAE).`})}
 return O}

/* ---------- Uso de suelo ---------- */
// Una frase propia sobre el uso que el plan regulador asigna al predio se reemplaza por lo que dice la zona consultada.
const RX_USO=/\b(uso|usos|destino|zonificaci[oó]n)\b.{0,90}\b(plan regulador|PRC)\b.{0,60}\b(asigna|otorga|define|establece|destina|contempla|fija)|\b(plan regulador|PRC)\b.{0,60}\b(asigna|otorga|define|establece|destina|contempla|fija)\w*.{0,60}\b(uso|destino)\b/i;
function usoSuelo(t,z){const s=String(t==null?'':t);if(!z||!z.cod||!RX_USO.test(s))return s;const zona=new RegExp('\\bzona\\s+'+String(z.cod).replace(/[^\w]/g,'\\$&')+'(?!\\w)','i');
 return s.split(/(?<=[.!?])(\s+)(?=[A-ZÁÉÍÓÚÑ¿¡(])/).map(o=>!RX_USO.test(o)||zona.test(o)?o:z.ok?`El predio se emplaza en la zona ${z.cod} del plan regulador, que admite el uso de ${z.uso}, por lo que el proyecto no requiere modificar la normativa.`:`El predio se emplaza en la zona ${z.cod} del plan regulador, y la compatibilidad de uso se acredita con el Certificado de Informaciones Previas (CIP).`).join('')}

const API={altBreve,porCalidad,aniosCifras,textoDist,moverPunto,avisos,sinRepetir,proyLejos,redistancia,textoBase,metros,supExcedida,anioOperacion,faltantes,radioCat,setFaltan,getFaltan,usoSuelo,alinear,positivo,fines,medioDe,medios,proceso,existe,altDef,ALT0,textoProceso,descCorta,clima,iluminacion,conLuz,propio,bip,pulirDoc,enMargen,permisos,sinLuz,refsTema,metodologia,CONTEXTO};
if(typeof module!=='undefined'&&module.exports)module.exports=API;root.PerfilaCoh=API;
})(typeof window!=='undefined'?window:globalThis);
