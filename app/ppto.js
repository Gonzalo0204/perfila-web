/* Perfila · Lector de presupuestos por partida (Excel sin IA, PDF con IA).
   Lee el presupuesto del arquitecto o de la SECPLA, detecta las columnas (partida, unidad, cantidad, precio unitario, total),
   los gastos generales y utilidades, el IVA y el valor total declarado, y llena la tabla del paso Presupuesto:
   - FRIL, Circular 33 y 8%: v.partidas [partida, unidad, cantidad, precio unitario] y v.gg (la app suma GG e IVA).
   - SNI genérico y menor a 5.000 UTM: g.partidas [partida, categoría, monto final con IVA, ¿deportiva?] agrupadas por capítulo,
     y los totales de la alternativa 1.
   Navegador: window.PerfilaPpto. Node: globalThis.PerfilaPpto (pruebas). */
(function(root){
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;let s=String(v==null?'':v).replace(/[$\s]/g,'');if(!s)return 0;
 if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');else if(/^-?\d+,\d+$/.test(s))s=s.replace(',','.');else s=s.replace(/,(?=\d{3}\b)/g,'');const n=parseFloat(s);return isFinite(n)?n:0};
const norm=s=>String(s==null?'':s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const CODIGO=/^\d+(\.\d+)*\.?$/;
const esNum=v=>typeof v==='number'||(/^[\d.,\s$-]+$/.test(String(v||''))&&num(v)!==0);

// ---------- Ortografía de las partidas ----------
// Los presupuestos suelen venir sin tildes ("Instalacion electrica"). Solo se corrigen palabras de esta lista, que tienen una única forma correcta.
// Nunca se tocan números, códigos, medidas, unidades ni precios: si un cambio alterara un número, se deja el texto original.
const TILDES=('instalación construcción demolición excavación fundación iluminación señalización demarcación pavimentación compactación nivelación colocación ejecución reparación conservación '+
 'reposición mantención impermeabilización aislación ventilación calefacción climatización evacuación extracción plantación arborización habilitación ampliación canalización '+
 'postación certificación recepción inspección supervisión fiscalización dirección administración preparación nivelación hidratación perforación conexión provisión protección '+
 'terminación tabiquería carpintería albañilería cerrajería quincallería hojalatería cerámica cerámicas cerámico cerámicos grifería cañería cañerías tubería tuberías jardinería mampostería '+
 'eléctrica eléctricas eléctrico eléctricos mecánica mecánico metálica metálicas metálico metálicos plástica plástico plásticos sísmica acústica acústico térmica térmico hidráulica hidráulico '+
 'galvánica topográfico topográfica topografía pública público públicas públicos báscula máquina máquinas básica básico básicos lámina láminas lámpara lámparas árbol árboles césped '+
 'hormigón galvanizado balcón portón jabón sifón cajón escalón buzón cordón tablón adoquín jardín baño baños pañete señalética señal señales caño caños diseño pequeño pequeña peldaño peldaños '+
 'área áreas vía vías tránsito vehículo vehículos móvil móviles difusión fusión presión tensión visión ítem ítems número código perímetro sólido sólidos líquido líquidos '+
 'fábrica prefabricación dilatación contención circulación edificación desinfección sanitización fijación elevación alimentación distribución generación subterránea subterráneo aérea aéreo '+
 'módulo módulos rótula válvula válvulas estándar interés óptica óptico geométrica estabilización imprimación confección remoción decoración dotación tramitación '+
 'capacitación evaluación elaboración coordinación consultoría asesoría auditoría garantía energía fotovoltaica batería baterías '+
 'sintético sintética graderías gradería multipropósito según también técnica técnico técnicos técnicas práctica teórica').split(' ');
const SIN=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
// 'publica' o 'fabrica' también son verbos, pero en el nombre de una partida son sustantivos o adjetivos.
const DIC=new Map();TILDES.forEach(w=>{const k=SIN(w);if(k!==w)DIC.set(k,w)});
[['ano',''],['canos','caños'],['cano',''],['via','vía']].forEach(([k,v])=>v?DIC.set(k,v):DIC.delete(k));
// Faltas de ortografía frecuentes en presupuestos de obra.
[['exavacion','excavación'],['exavaciones','excavaciones'],['escabacion','excavación'],['escavacion','excavación'],['escavaciones','excavaciones'],['hormigon','hormigón'],['ormigon','hormigón'],['ormigón','hormigón'],
 ['demolision','demolición'],['instalasion','instalación'],['luminarea','luminaria'],['luminareas','luminarias'],['señaletica','señalética'],['senaletica','señalética'],['senaletico','señalético'],['senalizacion','señalización'],
 ['soleria','solería'],['moviliario','mobiliario'],['mobilario','mobiliario'],['basurreros','basureros'],['escanos','escaños'],['escano','escaño'],['banos','baños'],['bano','baño'],['pasto sintetico','pasto sintético'],
 ['multiproposito','multipropósito'],['suministo','suministro'],['sumistro','suministro'],['provicion','provisión'],['provición','provisión'],['excedente','excedente'],['exedentes','excedentes'],['exedente','excedente'],
 ['estavilizado','estabilizado'],['estavilizada','estabilizada'],['compactasion','compactación'],['revestimeinto','revestimiento'],['pabimento','pavimento'],['pabimentos','pavimentos'],['albanileria','albañilería'],['albañileria','albañilería'],
 ['carpinteria','carpintería'],['desague','desagüe'],['desagues','desagües'],['cubrepisos','cubrepisos'],['zocalo','zócalo'],['zocalos','zócalos'],['cesped','césped'],['porton','portón'],['dise\u00f1o','diseño'],['diseno','diseño'],['pequeno','pequeño'],['pequena','pequeña'],['peldano','peldaño'],['peldanos','peldaños'],['canerias','cañerías'],['caneria','cañería'],['cañeria','cañería'],['cañerias','cañerías']].forEach(([k,v])=>{if(k!==v)DIC.set(k,v)});
// Plurales en -ciones o -siones no llevan tilde, aunque a veces la traen.
const comoEra=(o,n)=>o===o.toUpperCase()&&o.length>1?n.toUpperCase():o[0]===o[0].toUpperCase()?n[0].toUpperCase()+n.slice(1):n;
// Textos guardados con otra codificación ("Ã³" por "ó").
const MOJI={'Ã¡':'á','Ã©':'é','Ã\u00ad':'í','Ã³':'ó','Ãº':'ú','Ã±':'ñ','Ã‘':'Ñ','Ã“':'Ó','Â°':'°','Âº':'º','Â²':'²'};
const cifras=s=>(String(s).match(/\d+/g)||[]).join('|');
/** Corrige la ortografía del nombre de una partida. No cambia mayúsculas, números, códigos ni medidas. */
function sanitizarDescripcionPartida(s){const o=String(s==null?'':s);let t=o;
 Object.keys(MOJI).forEach(k=>{t=t.split(k).join(MOJI[k])});
 t=t.normalize('NFC').replace(/\s+/g,' ').trim().replace(/ +([,;:])(?= |$)/g,'$1').replace(/\(\s+/g,'(').replace(/\s+\)/g,')').replace(/([,;:.])\1+$/,'$1').replace(/[,;:]$/,'');
 t=t.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g,(w,i)=>{if(/\d/.test((t[i-1]||'')+(t[i+w.length]||'')))return w;const b=w.toLowerCase();let n=DIC.get(b);
  if(!n&&/[cs]iones$/.test(SIN(b))&&b!==SIN(b)&&!/ñ/.test(b))n=SIN(b);
  if(!n&&/^[a-z]{4,}(cion|sion)$/.test(b))n=b.slice(0,-2)+'ón';
  return n?comoEra(w,n):w});
 return cifras(t)===cifras(o)&&t?t:o.trim()}

// ---------- Control de sumas ----------
const pesos=n=>(n<0?'-$':'$')+Math.abs(Math.round(n)).toLocaleString('es-CL');
const cant2=n=>n.toLocaleString('es-CL',{maximumFractionDigits:2});
// Diferencia que explica el redondeo del precio (a pesos) o de la cantidad (a 2 decimales) que muestra el archivo.
const holgura=x=>Math.max(2,Math.min(x.cantidad*0.5+x.pu*0.005,x.total*0.005));
/** Revisa fila por fila, por subtotal y al pie. Devuelve los descuadres; nunca corrige una cifra. */
function auditar(R){const A=[];
 R.items.forEach(x=>{if(!(x.pu>0)||!(x.totArch>0)||x.puDer)return;const c=x.cantidad*x.pu,d=x.totArch-c;if(Math.abs(d)<=holgura({cantidad:x.cantidad,pu:x.pu,total:c}))return;
  A.push({tipo:'fila',codigo:x.codigo,partida:x.partida,calculado:c,archivo:x.totArch,dif:d,t:`La partida "${(x.codigo?x.codigo+' ':'')+x.partida}" no cuadra: ${cant2(x.cantidad)} × ${pesos(x.pu)} da ${pesos(c)}, pero el archivo dice ${pesos(x.totArch)}. Perfila usa ${pesos(c)}.`})});
 const holS=L=>Math.max(2,L.reduce((a,x)=>a+holgura(x),0)),suma=L=>L.reduce((a,x)=>a+x.total,0),sumaA=L=>L.reduce((a,x)=>a+(x.totArch||x.total),0);
 (R.subt||[]).forEach(s=>{const cand=s.cand.map(ix=>ix.map(i=>R.items[i])).filter(L=>L.length);if(!cand.length)return;
  // Un subtotal puede cerrar un capítulo o un subcapítulo: basta con que calce con uno. Si solo falla por una fila ya avisada, no se repite.
  if(cand.some(L=>Math.abs(suma(L)-s.val)<=holS(L)||Math.abs(sumaA(L)-s.val)<=holS(L)))return;const L=cand[0],c=suma(L);
  A.push({tipo:'subtotal',partida:s.nom,calculado:c,archivo:s.val,dif:s.val-c,t:`El subtotal "${s.nom}" no cuadra: sus ${L.length} partidas suman ${pesos(c)}, pero el archivo dice ${pesos(s.val)}. Puede faltar una partida o haber una de más.`})});
 const cd=suma(R.items),h=holS(R.items);
 if(R.neto&&Math.abs(R.neto-cd)>h&&Math.abs(R.neto-sumaA(R.items))>h)A.push({tipo:'neto',calculado:cd,archivo:R.neto,dif:R.neto-cd,t:`El costo directo no cuadra: las partidas suman ${pesos(cd)}, pero el archivo dice ${pesos(R.neto)}.`});
 if(R.totalDecl&&R.cuadra===false&&!A.length)A.push({tipo:'total',calculado:R.total,archivo:R.totalDecl,dif:R.totalDecl-R.total,t:`El total no cuadra: con gastos generales${R.conIVA?' e IVA':''} da ${pesos(R.total)}, pero el archivo dice ${pesos(R.totalDecl)}. Revisa el porcentaje de gastos generales y utilidades${R.conIVA?'':' y si el archivo incluye IVA'}.`});
 return A}
/** Observaciones para el proyecto: los descuadres del archivo que se subió. */
function avisos(P,cap){const A=((P&&P.pptoDet)||{}).aud||[];if(!A.length)return [];const L=A.slice(0,4).map(t=>({nivel:'aviso',cap:cap||0,t:t+' Corrige el archivo y vuelve a subirlo.'}));if(A.length>4)L.push({nivel:'aviso',cap:cap||0,t:`El presupuesto que subiste tiene ${A.length-4} descuadres más. Están en el paso Presupuesto, bajo el botón para subir el archivo.`});return L}

// Encabezado: la fila que tiene unidad, cantidad y precio unitario (o total).
function encabezado(filas){for(let i=0;i<Math.min(filas.length,60);i++){const f=(filas[i]||[]).map(norm),c={};
  f.forEach((t,j)=>{if(!t)return;if(c.un==null&&/^(unidad|unid\.?|un\.?|u\.?|ud\.?)$/.test(t))c.un=j;else if(c.cant==null&&/^cant/.test(t))c.cant=j;
   else if(c.pu==null&&/(unitari|p\.?\s*u\.?$|^pu$|precio)/.test(t))c.pu=j;else if(c.tot==null&&/total|monto|subtotal|valor/.test(t)&&!/unitari/.test(t))c.tot=j;
   else if(c.desc==null&&/(partida|descripci|designaci|item|ítem|detalle)/.test(t))c.desc=j});
  if(c.cant!=null&&(c.pu!=null||c.tot!=null))return Object.assign(c,{fila:i})}return null}

/** filas: matriz de celdas (sheet_to_json con header:1). Devuelve las partidas y los totales que trae el archivo. */
function leerFilas(filas){
 const H=encabezado(filas);if(!H)throw new Error('No encontré la fila de encabezados (Partida, Unidad, Cantidad, Precio unitario).');
 const items=[];
 function subtotal(desc,val){if(!val||!items.length)return;const u=items[items.length-1],nd=norm(desc).replace(/^(sub ?)?total( de| del|es)?( capitulo)?/,'').replace(/[^a-z ]/g,'').trim();
  const cap=ord(x=>x.cap===u.cap&&x.capCod===u.capCod),gr=ord(x=>x.grupo===u.grupo&&x.grupoCod===u.grupoCod),des=ord((x,i)=>i>=desdeSub),nom=nd.length>3?ord(x=>norm(x.cap).replace(/[^a-z ]/g,'').includes(nd)||norm(x.grupo).replace(/[^a-z ]/g,'').includes(nd)):[];
  subt.push({nom:desc.replace(/\s+/g,' ').trim(),val,cand:[nom,des,gr,cap,ord(()=>true)].filter(L=>L.length)});desdeSub=items.length}
 let grupo='',grupoCod='',neto=null,gg=null,ggMonto=null,iva=null,totalDecl=null;
 const titulos=[],caps={},subt=[];let capAct={cod:'',nom:''},desdeSub=0;
 const ord=a=>items.map((x,i)=>i).filter(i=>a(items[i],i));
 // Un título con monto propio ("2 OBRA GRUESA … 12.500.000") anuncia el total de lo que viene debajo.
 const anuncios=[];
 for(let i=H.fila+(H.desc!=null?1:0);i<filas.length;i++){const f=filas[i]||[];if(!f.some(x=>x!==null&&x!==undefined&&String(x).trim()!==''))continue;
  // texto de la fila: la celda de texto más larga a la izquierda de la unidad
  const lim=H.un!=null?H.un:H.cant;let desc='',cod='';
  for(let j=0;j<lim;j++){const v=f[j];if(v==null||v==='')continue;const s=String(v).trim();if(!cod&&CODIGO.test(s)&&s.length<15){cod=s.replace(/\.$/,'');continue}if(typeof v==='number'&&!cod){cod=String(v);continue}if(s.length>desc.length&&!esNum(s))desc=s}
  const t=norm(desc),cant=num(f[H.cant]),pu=H.pu!=null?num(f[H.pu]):0,tot=H.tot!=null?num(f[H.tot]):0,val=tot||[...f].reverse().map(num).find(x=>x)||0;
  if(/gastos generales|utilidad/.test(t)){const m=/(\d+(?:[.,]\d+)?)\s*%/.exec(desc)||/\b(0[.,]\d+)\b/.exec(desc);if(m){const x=num(m[1].replace(',','.'));gg=x<1?x:x/100}ggMonto=val||ggMonto;continue}
  if(/^iva\b|i\.v\.a/.test(t)){iva=val||iva;continue}
  if(/valor total|total general|total con iva|total proyecto|^total$|presupuesto total/.test(t)&&!cant){totalDecl=val||totalDecl;continue}
  if(/costo (neto|directo)|total neto|neto|sub ?total/.test(t)&&!cant){if(/neto|directo/.test(t)){if(neto==null)neto=val}else subtotal(desc,val);continue}
  if(/^total\b/.test(t)&&!cant){subtotal(desc,val);continue} // total de capítulo
  if(cant>0&&(pu>0||tot>0)){const c1=cod?cod.split('.')[0]:'';const cap=c1&&caps[c1]?{cod:c1,nom:caps[c1]}:capAct;items.push({codigo:cod,cap:cap.nom,capCod:cap.cod,grupo,grupoCod,partida:sanitizarDescripcionPartida(desc)||('Partida '+(items.length+1)),original:desc,unidad:H.un!=null?String(f[H.un]==null?'':f[H.un]).trim():'',cantidad:cant,pu:pu||tot/cant,total:pu?cant*pu:tot,totArch:tot,puDer:!pu});continue}
  if(desc&&!cant){const nivel=cod?cod.split('.').length:0;titulos.push(desc);const d=sanitizarDescripcionPartida(desc);{const tv=H.tot!=null?num(f[H.tot]):0;if(cod&&tv>0)anuncios.push({cod,nom:cod+' '+d,val:tv})}if(!cod||nivel<=2){grupo=d;grupoCod=cod}
   if(nivel===1){caps[cod]=d;capAct={cod,nom:d}}else if(!cod&&!Object.keys(caps).length)capAct={cod:'',nom:d}}
 }
 if(!items.length)throw new Error('No encontré partidas con cantidad y precio unitario.');
 anuncios.forEach(a=>{const L=ord(x=>x.codigo.startsWith(a.cod+'.'));if(L.length)subt.push({nom:a.nom,val:a.val,cand:[L]})});
 return completar({items,neto,gg,ggMonto,iva,totalDecl,subt})}

// Completa porcentajes y el total calculado; avisa si no cuadra con lo que declara el archivo.
function completar(R){const cd=R.items.reduce((a,x)=>a+x.total,0);R.cd=cd;
 if(R.gg==null&&R.ggMonto&&cd)R.gg=Math.round(R.ggMonto/cd*10000)/10000;
 if(R.gg==null)R.gg=0;
 R.conIVA=R.iva!=null||R.conIVA===true;const iva=R.conIVA?0.19:0;
 R.total=Math.round(cd*(1+R.gg)*(1+iva));
 R.cuadra=R.totalDecl?Math.abs(R.total-R.totalDecl)<=Math.max(2,R.items.length):null;
 R.corregidas=R.items.filter(x=>x.original!=null&&x.original.replace(/\s+/g,' ').trim()!==x.partida).length;
 R.auditoria=auditar(R);
 return R}

/** Respuesta JSON de la IA (PDF) → mismo formato. */
function desdeIA(texto){const m=/\{[\s\S]*\}/.exec(String(texto||''));if(!m)throw new Error('La IA no devolvió partidas legibles.');const j=JSON.parse(m[0]);
 const items=(j.partidas||[]).map((x,i)=>{const cant=num(x.cantidad),pu=num(x.precio_unitario),tot=num(x.total);return {codigo:String(x.codigo||''),cap:sanitizarDescripcionPartida(x.capitulo),capCod:String(x.codigo||'').split('.')[0],grupo:sanitizarDescripcionPartida(x.capitulo),grupoCod:'',partida:sanitizarDescripcionPartida(x.partida)||'Partida '+(i+1),original:String(x.partida||'Partida '+(i+1)),unidad:String(x.unidad||''),totArch:tot,puDer:!pu||!cant,cantidad:cant||1,pu:pu||(cant?tot/cant:tot),total:cant&&pu?cant*pu:tot}}).filter(x=>x.total>0);
 if(!items.length)throw new Error('No se encontraron partidas en el PDF.');
 const gg=num(j.gastos_generales_pct);return completar({items,gg:gg>1?gg/100:gg||null,ggMonto:num(j.gastos_generales_monto)||null,iva:j.iva_incluido?1:null,totalDecl:num(j.valor_total)||null,neto:num(j.costo_directo)||null})}

const PROMPT_PDF=`Este PDF es el presupuesto de una obra pública chilena. Extrae TODAS las partidas con precio (las que tienen cantidad y precio unitario o total), sin inventar ni omitir ninguna, y los totales del pie.
Responde SOLO con un JSON así, sin texto antes ni después:
{"partidas":[{"codigo":"1.1","capitulo":"OBRAS PROVISIONALES","partida":"Instalación de faenas","unidad":"gl","cantidad":1,"precio_unitario":2218765,"total":2218765}],
 "costo_directo":0,"gastos_generales_pct":25,"gastos_generales_monto":0,"iva_incluido":true,"valor_total":0}
Reglas: números sin puntos de miles (2218765, 12.25 para decimales); "capitulo" es el título del capítulo PRINCIPAL (primer nivel: 1, 2, 3…; por ejemplo OBRAS PROVISIONALES), no el subcapítulo; no incluyas filas de subtotal o total como partidas; si un dato no está, usa 0.`;

// Categoría BIP y enfoque deportivo según el nombre (el usuario los revisa en la tabla).
function categoria(t){t=norm(t);if(/equipamiento/.test(t))return 'equipamiento';if(/\bequipos?\b|vehicul/.test(t))return 'equipos';if(/\bito\b|inspeccion tecnica|asesori|consultori/.test(t))return 'asesorias';if(/gastos? administrativ/.test(t))return 'gastos_administrativos';return 'obras_civiles'}
const DEP=/cancha|multicancha|deport|calistenia|ejercicio|skate|pista atl|gimnasio|arco|tablero|grader/i;

/** Capítulos principales (1, 2, 3…) con su costo directo, como las filas "TOTAL …" del archivo. Sin capítulos: cada partida. */
function capitulos(R){const G=new Map();R.items.forEach(x=>{const k=x.cap?(x.capCod||'')+'|'+x.cap:'p|'+x.partida+'|'+G.size;const g=G.get(k)||{cod:x.cap?x.capCod:x.codigo,nombre:x.cap||x.partida,unidad:x.cap?'gl':x.unidad,base:0,dep:0,n:0,item:x};g.base+=x.total;g.n++;if(DEP.test(x.partida))g.dep+=x.total;G.set(k,g)});
 return [...G.values()].map(g=>{const nom=g.nombre===g.nombre.toUpperCase()?g.nombre.charAt(0)+g.nombre.slice(1).toLowerCase():g.nombre;return {cod:g.cod,nombre:nom,partida:(g.cod?g.cod+' ':'')+nom,base:g.base,dep:g.dep,n:g.n,item:g.n===1&&!g.item.cap?g.item:null}})}

/** Reparte el total entre grupos en proporción a su costo directo (la diferencia de redondeo va al mayor). */
function porGrupo(R){const L=capitulos(R),s=L.reduce((a,g)=>a+g.base,0);L.forEach(g=>g.monto=Math.round(g.base*R.total/s));const d=R.total-L.reduce((a,g)=>a+g.monto,0);if(d)L.reduce((m,g)=>g.monto>m.monto?g:m,L[0]).monto+=d;
 return L.map(g=>[g.partida,categoria(g.nombre),g.monto,g.dep>g.base/2?'si':'no'])}

/** Aplica la lectura al proyecto. Devuelve un resumen para mostrar. */
function aplicar(P,R){
 P.pptoDet={items:R.items.map(x=>[x.codigo||'',x.partida,x.unidad||'',x.cantidad,Math.round(x.pu*100)/100,Math.round(x.total*100)/100,x.cap?((x.capCod?x.capCod+' ':'')+x.cap):'']),gg:R.gg,conIVA:R.conIVA,total:R.total,aud:(R.auditoria||[]).slice(0,60).map(a=>a.t),orto:R.corregidas||0};
 if(P.v&&P.v.via==='f8'){const v=P.v;v.items=capitulos(R).map(c=>c.item?c.item:{partida:c.partida,cantidad:1,pu:c.base}).map(x=>[x.partida,/equip|implement|mobiliar/i.test(x.partida)?'equip':/honorar|monitor|profesor|tallerista/i.test(x.partida)?'honor':/difusi|afiche|pendon|publicidad/i.test(x.partida)?'difusion':'gestion',Math.round(x.cantidad*10000)/10000,Math.round(x.pu*(1+R.gg)*(R.conIVA?1.19:1))]);return {destino:'v.items',filas:v.items.length}}
 if(P.v&&P.v.via){const v=P.v;v.partidas=capitulos(R).map(c=>c.item?[c.partida,c.item.unidad||'gl',Math.round(c.item.cantidad*10000)/10000,Math.round(c.item.pu)]:[c.partida,'gl',1,Math.round(c.base)]);
  v.gg=Math.round(R.gg*10000)/100;v.montoEst=R.totalDecl&&R.cuadra?Math.round(R.totalDecl):0;return {destino:'v.partidas',filas:v.partidas.length}}
 if(P.g){const g=P.g;g.partidas=porGrupo(R);g.gg=Math.round(R.gg*10000)/100;const a=g.alts[0]=g.alts[0]||{};const s=k=>g.partidas.filter(r=>r[1]===k).reduce((t,r)=>t+r[2],0);
  a.obra=s('obras_civiles')+s('asesorias');a.eqm=s('equipamiento');a.eq=s('equipos');a.otros=s('gastos_administrativos')+s('otros');return {destino:'g.partidas',filas:g.partidas.length}}
 throw new Error('Este tipo de proyecto no tiene tabla de partidas.')}

function resumen(R){const f=n=>'$'+Math.round(n).toLocaleString('es-CL');
 const nc=capitulos(R).filter(c=>!c.item).length;
 return `${R.items.length} partidas${nc?' en '+nc+' capítulos':''} · costo directo ${f(R.cd)} · gastos generales y utilidades ${(R.gg*100).toLocaleString('es-CL',{maximumFractionDigits:2})} %${R.conIVA?' · IVA 19 %':' · sin IVA en el archivo (se agrega)'} · total ${f(R.total)}`+
  (R.totalDecl?(R.cuadra?` · cuadra con el total del archivo (${f(R.totalDecl)})`:` · el archivo dice ${f(R.totalDecl)}: revisa la diferencia de ${f(R.total-R.totalDecl)}`):'')}

async function leerArchivo(file,P,sample){
 const nombre=(file&&file.name)||'';
 if(/\.pdf$/i.test(nombre)){if(!sample)throw new Error('La lectura de PDF usa IA y no está disponible en esta sesión.');if(file.size>3.2e6)throw new Error('El PDF pesa más de 3 MB: súbelo en Excel o divide el PDF.');
  const b64=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=ko;r.readAsDataURL(file)});
  const r=await sample(PROMPT_PDF,{modelTier:'default',tarea:'partidas',pdf:b64});const R=desdeIA(r.text);R.conIVA=true;return completar(R)}
 const XLSX=root.XLSX||(root.PerfilaXL&&await root.PerfilaXL.cargar());const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
 let err=null;for(const n of wb.SheetNames){try{const R=leerFilas(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null}));R.hoja=n;return R}catch(e){err=e}}throw err||new Error('El archivo no tiene hojas.')}

const API={sanitizarDescripcionPartida,auditar,avisos,capitulos,leerFilas,desdeIA,aplicar,resumen,leerArchivo,completar,porGrupo,PROMPT_PDF};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaPpto=API;
})(typeof window!=='undefined'?window:globalThis);
