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

// Encabezado: la fila que tiene unidad, cantidad y precio unitario (o total).
function encabezado(filas){for(let i=0;i<Math.min(filas.length,60);i++){const f=(filas[i]||[]).map(norm),c={};
  f.forEach((t,j)=>{if(!t)return;if(c.un==null&&/^(unidad|unid\.?|un\.?|u\.?|ud\.?)$/.test(t))c.un=j;else if(c.cant==null&&/^cant/.test(t))c.cant=j;
   else if(c.pu==null&&/(unitari|p\.?\s*u\.?$|^pu$|precio)/.test(t))c.pu=j;else if(c.tot==null&&/total|monto|subtotal|valor/.test(t)&&!/unitari/.test(t))c.tot=j;
   else if(c.desc==null&&/(partida|descripci|designaci|item|ítem|detalle)/.test(t))c.desc=j});
  if(c.cant!=null&&(c.pu!=null||c.tot!=null))return Object.assign(c,{fila:i})}return null}

/** filas: matriz de celdas (sheet_to_json con header:1). Devuelve las partidas y los totales que trae el archivo. */
function leerFilas(filas){
 const H=encabezado(filas);if(!H)throw new Error('No encontré la fila de encabezados (Partida, Unidad, Cantidad, Precio unitario).');
 const items=[];let grupo='',grupoCod='',neto=null,gg=null,ggMonto=null,iva=null,totalDecl=null;
 const titulos=[];
 for(let i=H.fila+(H.desc!=null?1:0);i<filas.length;i++){const f=filas[i]||[];if(!f.some(x=>x!==null&&x!==undefined&&String(x).trim()!==''))continue;
  // texto de la fila: la celda de texto más larga a la izquierda de la unidad
  const lim=H.un!=null?H.un:H.cant;let desc='',cod='';
  for(let j=0;j<lim;j++){const v=f[j];if(v==null||v==='')continue;const s=String(v).trim();if(!cod&&CODIGO.test(s)&&s.length<15){cod=s.replace(/\.$/,'');continue}if(typeof v==='number'&&!cod){cod=String(v);continue}if(s.length>desc.length&&!esNum(s))desc=s}
  const t=norm(desc),cant=num(f[H.cant]),pu=H.pu!=null?num(f[H.pu]):0,tot=H.tot!=null?num(f[H.tot]):0,val=tot||[...f].reverse().map(num).find(x=>x)||0;
  if(/gastos generales|utilidad/.test(t)){const m=/(\d+(?:[.,]\d+)?)\s*%/.exec(desc)||/\b(0[.,]\d+)\b/.exec(desc);if(m){const x=num(m[1].replace(',','.'));gg=x<1?x:x/100}ggMonto=val||ggMonto;continue}
  if(/^iva\b|i\.v\.a/.test(t)){iva=val||iva;continue}
  if(/valor total|total general|total con iva|total proyecto|^total$|presupuesto total/.test(t)&&!cant){totalDecl=val||totalDecl;continue}
  if(/costo (neto|directo)|total neto|neto|sub ?total/.test(t)&&!cant){if(neto==null&&/neto|directo/.test(t))neto=val;continue}
  if(/^total\b/.test(t)&&!cant)continue; // total de capítulo
  if(cant>0&&(pu>0||tot>0)){items.push({codigo:cod,grupo,grupoCod,partida:desc||('Partida '+(items.length+1)),unidad:H.un!=null?String(f[H.un]==null?'':f[H.un]).trim():'',cantidad:cant,pu:pu||tot/cant,total:pu?cant*pu:tot});continue}
  if(desc&&!cant){const nivel=cod?cod.split('.').length:0;titulos.push(desc);if(!cod||nivel<=2){grupo=desc.replace(/\s+/g,' ').trim();grupoCod=cod}}
 }
 if(!items.length)throw new Error('No encontré partidas con cantidad y precio unitario.');
 return completar({items,neto,gg,ggMonto,iva,totalDecl})}

// Completa porcentajes y el total calculado; avisa si no cuadra con lo que declara el archivo.
function completar(R){const cd=R.items.reduce((a,x)=>a+x.total,0);R.cd=cd;
 if(R.gg==null&&R.ggMonto&&cd)R.gg=Math.round(R.ggMonto/cd*10000)/10000;
 if(R.gg==null)R.gg=0;
 R.conIVA=R.iva!=null||R.conIVA===true;const iva=R.conIVA?0.19:0;
 R.total=Math.round(cd*(1+R.gg)*(1+iva));
 R.cuadra=R.totalDecl?Math.abs(R.total-R.totalDecl)<=Math.max(2,R.items.length):null;
 return R}

/** Respuesta JSON de la IA (PDF) → mismo formato. */
function desdeIA(texto){const m=/\{[\s\S]*\}/.exec(String(texto||''));if(!m)throw new Error('La IA no devolvió partidas legibles.');const j=JSON.parse(m[0]);
 const items=(j.partidas||[]).map((x,i)=>{const cant=num(x.cantidad),pu=num(x.precio_unitario),tot=num(x.total);return {codigo:String(x.codigo||''),grupo:String(x.capitulo||''),grupoCod:'',partida:String(x.partida||'Partida '+(i+1)),unidad:String(x.unidad||''),cantidad:cant||1,pu:pu||(cant?tot/cant:tot),total:cant&&pu?cant*pu:tot}}).filter(x=>x.total>0);
 if(!items.length)throw new Error('No se encontraron partidas en el PDF.');
 const gg=num(j.gastos_generales_pct);return completar({items,gg:gg>1?gg/100:gg||null,ggMonto:num(j.gastos_generales_monto)||null,iva:j.iva_incluido?1:null,totalDecl:num(j.valor_total)||null,neto:num(j.costo_directo)||null})}

const PROMPT_PDF=`Este PDF es el presupuesto de una obra pública chilena. Extrae TODAS las partidas con precio (las que tienen cantidad y precio unitario o total), sin inventar ni omitir ninguna, y los totales del pie.
Responde SOLO con un JSON así, sin texto antes ni después:
{"partidas":[{"codigo":"1.1","capitulo":"OBRAS PROVISIONALES","partida":"Instalación de faenas","unidad":"gl","cantidad":1,"precio_unitario":2218765,"total":2218765}],
 "costo_directo":0,"gastos_generales_pct":25,"gastos_generales_monto":0,"iva_incluido":true,"valor_total":0}
Reglas: números sin puntos de miles (2218765, 12.25 para decimales); "capitulo" es el título del capítulo o subcapítulo al que pertenece la partida; no incluyas filas de subtotal o total como partidas; si un dato no está, usa 0.`;

// Categoría BIP y enfoque deportivo según el nombre (el usuario los revisa en la tabla).
function categoria(t){t=norm(t);if(/equipamiento/.test(t))return 'equipamiento';if(/\bequipos?\b|vehicul/.test(t))return 'equipos';if(/\bito\b|inspeccion tecnica|asesori|consultori/.test(t))return 'asesorias';if(/gastos? administrativ/.test(t))return 'gastos_administrativos';return 'obras_civiles'}
const DEP=/cancha|multicancha|deport|calistenia|ejercicio|skate|pista atl|gimnasio|arco|tablero|grader/i;

/** Reparte el total entre grupos en proporción a su costo directo (la diferencia de redondeo va al mayor). */
function porGrupo(R){const G=new Map();R.items.forEach(x=>{const k=x.grupo||x.partida;const g=G.get(k)||{partida:k,base:0,dep:0,nombres:[]};g.base+=x.total;g.nombres.push(x.partida);if(DEP.test(x.partida))g.dep+=x.total;G.set(k,g)});
 const L=[...G.values()],s=L.reduce((a,g)=>a+g.base,0);L.forEach(g=>g.monto=Math.round(g.base*R.total/s));const d=R.total-L.reduce((a,g)=>a+g.monto,0);if(d)L.reduce((m,g)=>g.monto>m.monto?g:m,L[0]).monto+=d;
 return L.map(g=>{const p=g.partida.charAt(0)+g.partida.slice(1).toLowerCase();return [g.partida===g.partida.toUpperCase()?p:g.partida,categoria(g.partida),g.monto,g.dep>g.base/2?'si':'no']})}

/** Aplica la lectura al proyecto. Devuelve un resumen para mostrar. */
function aplicar(P,R){
 if(P.v&&P.v.via==='f8'){const v=P.v;v.items=R.items.map(x=>[x.partida,/equip|implement|mobiliar/i.test(x.partida)?'equip':/honorar|monitor|profesor|tallerista/i.test(x.partida)?'honor':/difusi|afiche|pendon|publicidad/i.test(x.partida)?'difusion':'gestion',Math.round(x.cantidad*10000)/10000,Math.round(x.pu*(1+R.gg)*(R.conIVA?1.19:1))]);return {destino:'v.items',filas:v.items.length}}
 if(P.v){const v=P.v;v.partidas=R.items.map(x=>[x.codigo?x.codigo+' '+x.partida:x.partida,x.unidad||'gl',Math.round(x.cantidad*10000)/10000,Math.round(x.pu)]);
  v.gg=Math.round(R.gg*10000)/100;v.montoEst=R.totalDecl&&R.cuadra?Math.round(R.totalDecl):0;return {destino:'v.partidas',filas:v.partidas.length}}
 if(P.g){const g=P.g;g.partidas=porGrupo(R);const a=g.alts[0]=g.alts[0]||{};const s=k=>g.partidas.filter(r=>r[1]===k).reduce((t,r)=>t+r[2],0);
  a.obra=s('obras_civiles')+s('asesorias');a.eqm=s('equipamiento');a.eq=s('equipos');a.otros=s('gastos_administrativos')+s('otros');return {destino:'g.partidas',filas:g.partidas.length}}
 throw new Error('Este tipo de proyecto no tiene tabla de partidas.')}

function resumen(R){const f=n=>'$'+Math.round(n).toLocaleString('es-CL');
 return `${R.items.length} partidas · costo directo ${f(R.cd)} · gastos generales y utilidades ${(R.gg*100).toLocaleString('es-CL',{maximumFractionDigits:2})} %${R.conIVA?' · IVA 19 %':' · sin IVA en el archivo (se agrega)'} · total ${f(R.total)}`+
  (R.totalDecl?(R.cuadra?` · cuadra con el total del archivo (${f(R.totalDecl)})`:` · el archivo dice ${f(R.totalDecl)}: revisa la diferencia de ${f(R.total-R.totalDecl)}`):'')}

async function leerArchivo(file,P,sample){
 const nombre=(file&&file.name)||'';
 if(/\.pdf$/i.test(nombre)){if(!sample)throw new Error('La lectura de PDF usa IA y no está disponible en esta sesión.');if(file.size>3.2e6)throw new Error('El PDF pesa más de 3 MB: súbelo en Excel o divide el PDF.');
  const b64=await new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=ko;r.readAsDataURL(file)});
  const r=await sample(PROMPT_PDF,{modelTier:'default',tarea:'partidas',pdf:b64});const R=desdeIA(r.text);R.conIVA=true;return completar(R)}
 const XLSX=root.XLSX||(root.PerfilaXL&&await root.PerfilaXL.cargar());const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
 let err=null;for(const n of wb.SheetNames){try{const R=leerFilas(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null}));R.hoja=n;return R}catch(e){err=e}}throw err||new Error('El archivo no tiene hojas.')}

const API={leerFilas,desdeIA,aplicar,resumen,leerArchivo,completar,porGrupo,PROMPT_PDF};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaPpto=API;
})(typeof window!=='undefined'?window:globalThis);
