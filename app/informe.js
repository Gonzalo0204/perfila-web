/* Perfila · Informe completo con el motor Core (api/informe + core/).
   1. POST /api/informe {accion:'preparar', web:P}: el servidor traduce el proyecto (core/desde_web.js), corre la QA y cierra la
      matriz numérica (presupuesto, O&M, evaluación, cronograma y estados de pago). No usa IA.
   2. Cada capítulo se pide en paralelo a /api/claude (usa IA).
   3. POST /api/informe {accion:'ensamblar'}: arma el Markdown, revisa montos y [completar] y lo guarda en Supabase.
   4. En el navegador: Word (docx.js) desde el Markdown y Excel (xlsx.mini) desde la matriz, con fórmulas que cuadran al peso. */
(function(root){
const FONDO_S31=/menor a 5\.000 UTM/i;
function soporta(P){if(!P)return false;const f=(P.claves&&P.claves.fondo)||(P.meta&&P.meta.fuente)||'';
 if(P.g&&FONDO_S31.test(f))return true;const v=P.v;return !!(v&&(v.via==='fril'||(v.via==='c33'&&v.tip!=='c33-est')))}

async function api(body){const tk=root.PERFILA_TOKEN;if(!tk)throw new Error('Inicia sesión en Perfila web para usar el motor (no funciona en la vista previa).');
 const pide=t=>fetch('/api/informe',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+t},body:JSON.stringify(body)});
 let r=await pide(tk);if(r.status===401&&root.PERFILA_REFRESCAR&&await root.PERFILA_REFRESCAR())r=await pide(root.PERFILA_TOKEN);
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||('Error '+r.status)),{errores:j.errores||[]});return j}

// ---------- Markdown → Word ----------
const NAVY='1F3864';
function runs(D,t,o={}){const out=[];String(t).split(/(\*\*[^*]+\*\*|\[completar:[^\]]*\]|\[DATO PENDIENTE[^\]]*\]|\*[^*\s][^*]*\*)/).forEach(p=>{if(!p)return;
 if(/^\*\*.*\*\*$/.test(p))out.push(new D.TextRun({text:p.slice(2,-2),bold:true,...o}));
 else if(/^\[(completar|DATO PENDIENTE)/.test(p))out.push(new D.TextRun({text:p,highlight:'yellow',...o}));
 else if(/^\*.*\*$/.test(p))out.push(new D.TextRun({text:p.slice(1,-1),italics:true,...o}));
 else out.push(new D.TextRun({text:p,...o}))});return out}
const celdas=l=>l.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(c=>c.trim());
function tabla(D,filas){const cab=celdas(filas[0]),al=celdas(filas[1]||'').map(c=>/:$/.test(c)?'r':'l'),cuerpo=filas.slice(2).map(celdas);
 const cel=(t,i,head)=>new D.TableCell({shading:head?{fill:NAVY,type:D.ShadingType.CLEAR,color:'auto'}:undefined,margins:{top:40,bottom:40,left:80,right:80},
  children:[new D.Paragraph({alignment:al[i]==='r'&&!head?D.AlignmentType.RIGHT:D.AlignmentType.LEFT,spacing:{after:0},children:runs(D,t,{size:18,color:head?'FFFFFF':undefined,bold:head||undefined})})]});
 return new D.Table({width:{size:100,type:D.WidthType.PERCENTAGE},rows:[new D.TableRow({tableHeader:true,children:cab.map((c,i)=>cel(c,i,true))}),...cuerpo.map(r=>new D.TableRow({cantSplit:true,children:cab.map((_,i)=>cel(r[i]||'',i,false))}))]})}
function mdADocx(md,D){const L=String(md).replace(/\r/g,'').split('\n'),X=[];let par=[];
 const flush=()=>{if(par.length){X.push(new D.Paragraph({alignment:D.AlignmentType.JUSTIFIED,spacing:{after:120},children:runs(D,par.join(' '))}));par=[]}};
 for(let i=0;i<L.length;i++){const l=L[i],t=l.trim();
  if(!t){flush();continue}
  if(/^\|/.test(t)){flush();const f=[];while(i<L.length&&/^\|/.test(L[i].trim()))f.push(L[i++].trim());i--;if(f.length>=2&&/^\|?\s*:?-{2,}/.test(f[1]))X.push(tabla(D,f),new D.Paragraph({spacing:{after:120},children:[]}));else f.forEach(x=>par.push(x));continue}
  const h=/^(#{1,4})\s+(.*)$/.exec(t);
  if(h){flush();const n=h[1].length;X.push(new D.Paragraph({heading:n===1?D.HeadingLevel.TITLE:n===2?D.HeadingLevel.HEADING_1:n===3?D.HeadingLevel.HEADING_2:D.HeadingLevel.HEADING_3,spacing:{before:n<=2?240:160,after:120},children:runs(D,h[2],{color:NAVY,bold:true})}));continue}
  if(/^(-{3,}|\*{3,})$/.test(t)){flush();continue}
  const b=/^[-*•]\s+(.*)$/.exec(t);if(b){flush();X.push(new D.Paragraph({bullet:{level:/^\s{2,}/.test(l)?1:0},spacing:{after:60},children:runs(D,b[1])}));continue}
  const nl=/^(\d+[.)])\s+(.*)$/.exec(t);if(nl){flush();X.push(new D.Paragraph({indent:{left:360,hanging:360},spacing:{after:60},children:runs(D,nl[1]+' '+nl[2])}));continue}
  if(/ {2}$/.test(l)){par.push(t);flush();continue}
  par.push(t)}
 flush();
 return new D.Document({styles:{default:{document:{run:{font:'Calibri',size:22}}}},
  sections:[{properties:{page:{margin:{top:1134,bottom:1134,left:1418,right:1134}}},
   footers:{default:new D.Footer({children:[new D.Paragraph({alignment:D.AlignmentType.RIGHT,children:[new D.TextRun({children:[D.PageNumber.CURRENT],size:18})]})]})},children:X}]})}

// ---------- Matriz → Excel (fórmulas vivas; los totales cuadran al peso con el informe) ----------
const CAT={obras_civiles:'Obras civiles',equipamiento:'Equipamiento',equipos:'Equipos',asesorias:'Consultorías y asesorías',gastos_administrativos:'Gastos administrativos',terreno:'Terreno',otros:'Otros'};
const col=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
const Z0='#,##0',Z2='#,##0.00',ZP='0.00%',Z6='0.000000';
function hoja(filas,anchos){const ws={};let maxC=0;
 filas.forEach((r,i)=>(r||[]).forEach((c,j)=>{if(c===null||c===undefined||c==='')return;const ref=col(j)+(i+1);maxC=Math.max(maxC,j);
  if(typeof c==='object'){const o={};if(c.f){o.f=c.f;o.t='n'}else{o.v=c.v;o.t=typeof c.v==='number'?'n':'s'}if(c.z)o.z=c.z;ws[ref]=o}else ws[ref]={v:c,t:typeof c==='number'?'n':'s'}}));
 ws['!ref']='A1:'+col(Math.max(maxC,1))+Math.max(filas.length,1);ws['!cols']=(anchos||[]).map(w=>({wch:w}));return ws}
function libro(XLSX,M,nombre){const wb=XLSX.utils.book_new(),ad=(f,w,n)=>XLSX.utils.book_append_sheet(wb,hoja(f,w),n);
 const P=M.presupuesto,E=M.evaluacion,C=M.cronograma;
 // Presupuesto: B4 = UTM
 {const f=[[nombre],['Presupuesto por partida (montos finales con IVA)'],[],['UTM de valorización',{v:M.utm.valor,z:Z0},M.utm.fecha],[],['Cód.','Partida','Categoría','Monto ($)','UTM','% del total']];const r0=f.length+1;
  P.filas.forEach((x,i)=>{const r=r0+i;f.push([x.codigo,x.partida,CAT[x.categoria]||x.categoria,{v:x.monto_clp,z:Z0},{f:`D${r}/$B$4`,z:Z2},{f:`D${r}/$D$${r0+P.filas.length}`,z:ZP}])});
  const rt=r0+P.filas.length;f.push(['','Total','',{f:`SUM(D${r0}:D${rt-1})`,z:Z0},{f:`D${rt}/$B$4`,z:Z2},{f:`SUM(F${r0}:F${rt-1})`,z:ZP}]);
  if(M.tope){f.push([],['Tope (UTM)',{v:M.tope.utm,z:Z0}],['Tope ($)',{f:`B${rt+2}*B4`,z:Z0}],['Holgura ($)',{f:`B${rt+3}-D${rt}`,z:Z0}],['Holgura (UTM)',{f:`B${rt+4}/B4`,z:Z2}])}
  ad(f,[10,48,22,16,12,10],'Presupuesto')}
 if(M.om.filas.length){const f=[['Costos anuales de operación y mantención (con IVA)'],[],['Componente','Costo anual ($)']];M.om.filas.forEach(x=>f.push([x.componente,{v:x.monto_anual_clp,z:Z0}]));f.push(['Total anual',{f:`SUM(B4:B${3+M.om.filas.length})`,z:Z0}]);ad(f,[50,16],'O&M')}
 if(E){const f=[['Evaluación costo-eficiencia a precios sociales'],[],['Tasa social de descuento',{v:E.tsd,z:ZP}],['Horizonte (años)',{v:E.horizonte,z:'0'}],[],
   ['Categoría','Monto mercado ($)','Factor social','Monto social ($)','Vida útil (años)','Valor residual ($)']];const c0=f.length+1;
  E.por_categoria.forEach((c,i)=>f.push([c.nombre,{v:c.monto_clp,z:Z0},{v:c.factor_social,z:'0.0000'},{v:c.monto_social,z:Z0},c.vida_util||'-',{v:c.valor_residual,z:Z0}]));
  f.push([],['Año','Inversión social ($)','O&M social sin IVA ($)','Valor residual ($)','Flujo ($)','Factor de descuento','Valor actual ($)']);const r0=f.length+1;
  E.flujo.forEach((x,i)=>{const r=r0+i,ex=x.exacto||[x.inversion,x.om,x.valor_residual];f.push([x.anio,{v:ex[0],z:Z0},{v:ex[1],z:Z0},{v:ex[2],z:Z0},{f:`B${r}+C${r}+D${r}`,z:Z0},{f:`1/(1+$B$3)^A${r}`,z:Z6},{f:`E${r}*F${r}`,z:Z0}])});
  const rt=r0+E.flujo.length;f.push([],['VAC ($)','','','','','',{f:`SUM(G${r0}:G${rt-1})`,z:Z0}],['CAE ($/año)','','','','','',{f:`G${rt+1}*$B$3/(1-(1+$B$3)^-$B$4)`,z:Z0}]);
  if(E.cae_por_ue)f.push(['Unidades equivalentes por año',{v:E.ue_anuales,z:Z0}],['CAE por unidad ($)','','','','','',{f:`G${rt+2}/B${rt+3}`,z:Z0}]);
  ad(f,[26,18,18,18,16,14,18],'Evaluación')}
 if(C&&(C.actividades.length||C.estados_pago.length)){const f=[['Cronograma'],[],['Inicio (mes 1)',C.inicio||'[completar]'],['Plazo de obras (días corridos)',C.plazo_dias||'[completar]'],['Término estimado de obras',C.termino_obras_txt||''],[],['Actividad','Mes inicio','Mes término','Meses','Desde','Hasta']];
  C.actividades.forEach((a,i)=>{const r=f.length+1;f.push([a.actividad,a.mes_inicio,a.mes_termino,{f:`C${r}-B${r}+1`,z:'0'},a.desde||'',a.hasta||''])});
  if(C.estados_pago.length){f.push([],['Estado de pago','Mes','Período','Avance físico','Avance acumulado','Monto ($)','Acumulado ($)']);const r0=f.length+1,n=C.estados_pago.length;
   const rTot=r0;f.push(['Monto total a programar ($)','','','','',{v:M.monto_clp,z:Z0}]);
   C.estados_pago.forEach((e,i)=>{const r=r0+1+i;f.push(['EP '+e.n,e.mes,e.periodo||'',{v:e.avance_pct/100,z:ZP},{f:i?`E${r-1}+D${r}`:`D${r}`,z:ZP},
    i===n-1?{f:`$F$${rTot}-SUM(F${r0+1}:F${r-1})`,z:Z0}:{f:`ROUND($F$${rTot}*E${r},0)-${i?`G${r-1}`:'0'}`,z:Z0},{f:i?`G${r-1}+F${r}`:`F${r}`,z:Z0}])});
   f.push(['Total','','',{f:`SUM(D${r0+1}:D${r0+n})`,z:ZP},'',{f:`SUM(F${r0+1}:F${r0+n})`,z:Z0}])}
  ad(f,[40,12,12,14,16,16,16],'Cronograma')}
 return wb}

// ---------- flujo completo ----------
const limpio=s=>String(s||'informe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w]+/g,'_').slice(0,60);
async function guardarArchivo(nombre,blob){let DL=null;try{DL=await root.claude?.use('downloads')}catch(e){}
 if(DL){await DL.save({filename:nombre,data:blob});return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nombre;document.body.appendChild(a);a.click();a.remove()}

async function generar(P,msg){msg=msg||(()=>{});
 msg('Cerrando las cifras con el motor (sin IA)…');
 const prep=await api({accion:'preparar',web:P});
 if(!prep.listo){const e=new Error('El proyecto no pasa la revisión normativa del motor.');e.errores=prep.errores||[];throw e}
 const sample0=await root.claude?.use('sample'),sample=sample0&&root.PerfilaPlan?root.PerfilaPlan.ia(sample0,P):sample0;if(!sample)throw new Error('La redacción con IA no está disponible en esta sesión.');
 let listos=0;const n=prep.capitulos.length,t0=Date.now();
 msg(`Redactando ${n} capítulos en paralelo con IA (1 a 2 minutos)…`);
 const textos=await Promise.all(prep.capitulos.map(async c=>{const r=await sample(c.prompt,{modelTier:'default',tarea:'redactar'});listos++;msg(`Capítulos listos: ${listos} de ${n}…`);return r.text}));
 msg('Revisando montos y armando el documento…');
 const ens=await api({accion:'ensamblar',web:P,textos});
 const D=root.docx,base=limpio((P.meta&&P.meta.nombre)||prep.proyecto.nombre);
 const doc=mdADocx(ens.markdown,D);await guardarArchivo('Informe_'+base+'.docx',await D.Packer.toBlob(doc));
 const XL=root.PerfilaXL;const XLSX=await XL.cargar();const wb=XL.cachear(libro(XLSX,ens.matriz||prep.matriz,(P.meta&&P.meta.nombre)||''));
 await guardarArchivo('Cifras_motor_'+base+'.xlsx',new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const pend=(ens.markdown.match(/\[completar[^\]]*\]/g)||[]).length;
 P.informeCore={fecha:new Date().toISOString(),id:ens.guardado||null,completar:pend,segundos:Math.round((Date.now()-t0)/1000),hallazgos:(ens.revision&&ens.revision.hallazgos)||[]};
 return {pend,ens,prep}}

const API={soporta,generar,mdADocx,libro};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaInforme=API;
})(typeof window!=='undefined'?window:globalThis);
