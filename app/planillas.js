/* Perfila · Planillas de cálculo en Excel (parámetros, demanda, PCPS, costos anuales y flujo VAC-CAE) con fórmulas vivas.
   El MDSF las pide en casi todos los RATE ("adjuntar tablas de cálculo de demanda, PCPS y flujo").
   Navegador: window.PerfilaXL (carga xlsx.mini.min.js a pedido). Node: module.exports. */
(function(root){
const num=v=>{const x=typeof v==='string'?parseFloat(v.replace(/\./g,'').replace(',','.')):v;return isFinite(x)?x:0};
const col=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
const Z0='#,##0',Z4='0.0000',ZP='0.00%';
// Celdas: valor simple, {v,z} o {f:'fórmula',z}
function hoja(filas,anchos){const ws={};let maxC=0;
 filas.forEach((r,i)=>{(r||[]).forEach((c,j)=>{if(c===null||c===undefined||c==='')return;const ref=col(j)+(i+1);maxC=Math.max(maxC,j);
  if(typeof c==='object'){const o={};if(c.f){o.f=c.f;o.t='n'}else{o.v=c.v;o.t=typeof c.v==='number'?'n':'s'}if(c.z)o.z=c.z;ws[ref]=o}
  else ws[ref]={v:c,t:typeof c==='number'?'n':'s'}})});
 ws['!ref']='A1:'+col(Math.max(maxC,1))+Math.max(filas.length,1);ws['!cols']=(anchos||[]).map(w=>({wch:w}));return ws}

// ---------- SNI genérico: mismo formato que la planilla PCPS del MDSF y la planilla "Cálculo de Indicadores VAC-CAE V4 2026" ----------
// Diferencia deliberada con la V4: la operación y mantención se mantiene constante en términos reales (la V4 la sube 2% al año).
function libro(XLSX,P,G2){
 const C=G2.calc(P),g=P.g,K=G2.PCPS,wb=XLSX.utils.book_new(),nom=((P.meta&&P.meta.nombre)||'Iniciativa').toUpperCase(),ad=(rows,w,n)=>XLSX.utils.book_append_sheet(wb,hoja(rows,w),n);
 const alts=g.alts.map((a,i)=>({a,A:C.alts[i],i})).filter(x=>x.A&&x.A.invM),TP="'Tasas y Parametros'!";
 // 1. Tasas y Parametros (C2..C10 y tabla de categorías M1:Q17, igual que la planilla del MDSF)
 const CATS=[[1,'10% - 20% - 70%',.1,.2,.7],[2,'25% - 25% - 50%',.25,.25,.5],[3,'50% - 20% - 30%',.5,.2,.3],[4,'75% - 15% - 10%',.75,.15,.1],[5,'100% - 0% - 0%',1,0,0],[6,'30% - 0% - 70%',.3,0,.7],[7,'25% - 25% - 50%',.25,.25,.5],[8,'20% - 50% - 30%',.2,.5,.3],[9,'15% - 75% - 10%',.15,.75,.1],[10,'0% - 100% - 0%',0,1,0],[11,'30% - 50% - 20%',.3,.5,.2],[12,'40% - 40% - 20%',.4,.4,.2],[13,'20% - 30% - 50%',.2,.3,.5],[14,'30% - 10% - 60%',.3,.1,.6],[15,'10% - 10% - 80%',.1,.1,.8],[16,'0% - 0% - 100%',0,0,1]];
 const tp=[['','Tasas y Parámetros']];const L=[['Tasa social de descuento',{v:C.r,z:ZP}],['Factor ajuste tasa de cambio',{v:K.ftc,z:'0.00'}],['Tasa arancelaria promedio',{v:K.arancel,z:ZP}],['Impuesto valor agregado',{v:K.iva,z:ZP}],['Factor corrección MOC',{v:K.mo.c,z:'0.00'}],['Factor corrección MOSC',{v:K.mo.sc,z:'0.00'}],['Factor corrección MONC',{v:K.mo.nc,z:'0.00'}],[],['Costo Social Carbono Equivalente ($/ton)',{v:71801,z:Z0}],[],[],['INICIATIVA DE INVERSIÓN'],['Código IDI',(P.meta&&P.meta.bip)||''],['Nombre Proyecto',nom]].concat(alts.map(x=>['Alternativa '+(x.i+1),String(x.a.nombre||'').toUpperCase()])).concat([[],['Fecha obtención de los datos',new Date().toLocaleDateString('es-CL')],['Horizonte de evaluación (años)',C.H],[],['Fuente: estructura de la planilla de conversión a precios sociales del MDSF; parámetros de precios sociales 2026.']]);
 for(let r=1;r<=Math.max(L.length,17);r++){const row=['',...(L[r-1]||[])];while(row.length<12)row.push('');if(CATS[r-1]){const c=CATS[r-1];row.push(c[0],c[1],{v:c[2],z:'0%'},{v:c[3],z:'0%'},{v:c[4],z:'0%'})}tp.push(row)}
 tp[0]=['','Tasas y Parámetros','','','','','','','','','','','Indice','Categorias','MONC','MOSC','MOC'];
 ad(tp,[2,44,58,2,2,2,2,2,2,2,2,2,8,18,8,8,8],'Tasas y Parametros');
 const R=TP+'$C$2',FTC=TP+'$C$3',AR=TP+'$C$4',IVA=TP+'$C$5',MOC=TP+'$C$6',MOSC=TP+'$C$7',MONC=TP+'$C$8',HZ=TP+'$C$'+(1+L.findIndex(x=>x[0]==='Horizonte de evaluación (años)')+1);
 // 2. P. Mercado
 const pm=[['Consolidado Precios de Mercado'],['Tipo','Asignaciones Presupuestarias'].concat(alts.map(x=>'Alternativa '+(x.i+1))).concat(['U.M.'])];
 const asig=[['OOCC','obra'],['Equipos','eq'],['Equipamiento','eqm'],['Terreno','ter'],['Plan de Contingencia',null],['Vehículos',null],['Consultorías','otros']];
 asig.forEach(([n,k],j)=>pm.push([j?'':'Inversión',n].concat(alts.map(x=>({v:k?num(x.a[k]):0,z:Z0}))).concat([j?'':'$'])));
 pm.push(['Anuales','Operación anual'].concat(alts.map(x=>({v:num(x.a.pers)+num(x.a.bys),z:Z0}))).concat(['$/año']));
 pm.push(['','Mantención anual'].concat(alts.map(x=>({v:num(x.a.mant),z:Z0}))));
 pm.push([]);pm.push(['','Operación anual = remuneraciones del personal + bienes y servicios de consumo. Consultorías incluye gastos administrativos y otros.']);
 ad(pm,[12,30].concat(alts.map(()=>18)).concat([8]),'P. Mercado');
 const PMc=(ai,row)=>"'P. Mercado'!$"+col(2+ai)+'$'+row; // filas: OOCC 3, Equipos 4, Equipamiento 5, Terreno 6, Contingencia 7, Vehículos 8, Consultorías 9, Operación 10, Mantención 11
 // 3. Costos inversion Alt.N (tres bloques: obras civiles A, equipos F, equipamiento K)
 const ciRef={};
 alts.forEach((x,ai)=>{const rows=Array.from({length:26},()=>Array(15).fill(''));const put=(r,c,v)=>{rows[r-1][c]=v};
  [['Obras Civiles','obra',3,'Costo Social de las Obras Civiles'],['Equipos','eq',4,'Costo Social de los Equipos'],['Equipamiento','eqm',5,'Costo Social del Equipamiento']].forEach(([nm,k,pr],b)=>{
   const o=b*5,E=K.est[k],cA=col(o),cB=col(o+1),cC=col(o+2),cD=col(o+3);
   put(1,o,'Asignación de '+nm);put(2,o,'Monto Privado');put(2,o+1,{f:PMc(ai,pr),z:Z0});
   put(3,o,'Monto sin IVA');put(3,o+1,{f:cB+'2/(1+'+IVA+')',z:Z0});put(3,o+2,'Materiales');put(3,o+3,'Mano de Obra');put(4,o+2,{v:E.mat,z:'0%'});put(4,o+3,{f:'1-'+cC+'4',z:'0%'});
   put(6,o,'Costo social de los Materiales');put(7,o,'Monto');put(7,o+1,{f:cC+'4*'+cB+'3',z:Z0});put(7,o+2,'Nacional');put(7,o+3,'Importado');put(8,o+2,{v:E.nac,z:'0%'});put(8,o+3,{f:'1-'+cC+'8',z:'0%'});
   put(9,o,'Para Materiales nacionales');put(9,o+2,'Transable');put(9,o+3,'No Transable');put(10,o+2,{v:E.tr,z:'0%'});put(10,o+3,{f:'1-'+cC+'10',z:'0%'});
   put(11,o,'Montos resultantes');put(11,o+2,{f:cB+'7*'+cC+'8*'+cC+'10*'+FTC+'/(1+'+AR+')',z:Z0});put(11,o+3,{f:cB+'7*'+cC+'8*'+cD+'10',z:Z0});
   put(12,o,'Costo Social Materiales');put(12,o+2,{f:cC+'11+'+cD+'11+'+cB+'7*'+cD+'8*'+FTC+'/(1+'+AR+')',z:Z0});
   put(14,o,'Costo social de la Mano de Obra');put(15,o,'Participación mano de obra');put(16,o,'Categorías');put(16,o+2,'%');put(16,o+3,'$');
   const LK=n=>'VLOOKUP('+cB+'24,'+TP+'$M$2:$Q$17,'+n+')';
   put(17,o,'Mano de Obra No Calificada');put(17,o+2,{f:LK(3),z:'0%'});put(17,o+3,{f:cC+'17*'+cD+'4*'+cB+'3*'+MONC,z:Z0});
   put(18,o,'Mano de Obra Semi Calificada');put(18,o+2,{f:LK(4),z:'0%'});put(18,o+3,{f:cC+'18*'+cD+'4*'+cB+'3*'+MOSC,z:Z0});
   put(19,o,'Mano de Obra Calificada');put(19,o+2,{f:LK(5),z:'0%'});put(19,o+3,{f:cC+'19*'+cD+'4*'+cB+'3*'+MOC,z:Z0});
   put(20,o,'Costo Social Mano de Obra');put(20,o+2,{f:'SUM('+cD+'17:'+cD+'19)',z:Z0});
   put(22,o,nm==='Obras Civiles'?'Costo Social de las Obras Civiles':nm==='Equipos'?'Costo Social de los Equipos':'Costo Social del Equipamiento');put(22,o+3,{f:cC+'20+'+cC+'12',z:Z0});
   put(24,o,'Índice de categoría de mano de obra');put(24,o+1,E.cat);
   put(25,o,'Factor resultante');put(25,o+3,{f:'IF('+cB+'2=0,0,'+cD+'22/'+cB+'2)',z:Z4});
   ciRef[ai+'|'+k]="'Costos inversion Alt."+(x.i+1)+"'!$"+cD+'$22'});
  rows.push(['Los porcentajes de materiales, origen y transabilidad y el índice de categoría son los de referencia de la planilla del MDSF. Ajústalos si el presupuesto detallado muestra otra composición.']);
  ad(rows,[30,16,14,14,2,30,16,14,14,2,30,16,14,14],'Costos inversion Alt.'+(x.i+1))});
 // 4. Costos anuales Alt.N
 const caRef={};
 alts.forEach((x,ai)=>{const a=x.a,ca=[['Costos anuales alternativa '+(x.i+1)],[],['Operación anual','Precio de mercado $','Factor','Precio social $'],
   ['Remuneraciones del personal (mano de obra calificada)',{v:num(a.pers),z:Z0},{f:MOC,z:Z4},{f:'B4*C4',z:Z0}],['Bienes y servicios de consumo (sin IVA)',{v:num(a.bys),z:Z0},{f:'1/(1+'+IVA+')',z:Z4},{f:'B5*C5',z:Z0}],
   ['Total operación anual',{f:'B4+B5',z:Z0},{f:'IF(B6=0,0,D6/B6)',z:Z4},{f:'D4+D5',z:Z0}],[],['Mantención anual','Precio de mercado $','Factor','Precio social $'],
   ['Mantención de obras, equipos y equipamiento (sin IVA)',{v:num(a.mant),z:Z0},{f:'1/(1+'+IVA+')',z:Z4},{f:'B9*C9',z:Z0}],['Total mantención anual',{f:'B9',z:Z0},{f:'IF(B10=0,0,D10/B10)',z:Z4},{f:'D9',z:Z0}],
   [],['Los costos anuales se mantienen constantes en términos reales durante el horizonte de evaluación.']];
  caRef[ai]={op:"'Costos anuales Alt."+(x.i+1)+"'!$D$6",mt:"'Costos anuales Alt."+(x.i+1)+"'!$D$10"};
  ad(ca,[52,18,10,18],'Costos anuales Alt.'+(x.i+1))});
 // 5. Consolidado Precios sociales
 const cs=[['Consolidado de Precios Sociales'],['Tipo','Asignaciones Presupuestarias'].concat([].concat(...alts.map(x=>['Alternativa '+(x.i+1),'']))).concat(['U.M.']),['',''].concat([].concat(...alts.map(()=>['P. Mercado','P. Social'])))];
 const socF={obra:ai=>ciRef[ai+'|obra'],eq:ai=>ciRef[ai+'|eq'],eqm:ai=>ciRef[ai+'|eqm']};
 asig.forEach(([n,k],j)=>{const r=cs.length+1;cs.push([j?'':'Inversión',n].concat([].concat(...alts.map((x,ai)=>{const m=PMc(ai,3+j),cm=col(2+ai*2)+r;
   const s=k==='ter'?cm:k==='otros'?cm+'/(1+'+IVA+')':socF[k]?socF[k](ai):n==='Vehículos'?cm+'/(1+'+IVA+')/(1+'+AR+')':'IF('+col(2+ai*2)+'4=0,'+cm+'*0.79,'+cm+'*'+col(3+ai*2)+'4/'+col(2+ai*2)+'4)';
   return [{f:m,z:Z0},{f:s,z:Z0}]}))).concat([j?'':'$']))});
 [['Operación anual',10,'op'],['Mantención anual',11,'mt']].forEach(([n,pr,kk],j)=>cs.push([j?'':'Anuales',n].concat([].concat(...alts.map((x,ai)=>[{f:PMc(ai,pr),z:Z0},{f:caRef[ai][kk],z:Z0}]))).concat([j?'':'$/año'])));
 cs.push(['','Ahorro o Costo Co2eq'].concat([].concat(...alts.map(()=>['',0]))));cs.push(['','Costo Usuario'].concat([].concat(...alts.map(()=>['',0]))));
 ad(cs,[12,30].concat([].concat(...alts.map(()=>[18,18]))).concat([8]),'Consolidado Precios sociales');
 const CS=(ai,r)=>"'Consolidado Precios sociales'!$"+col(3+ai*2)+'$'+r; // filas: OOCC 4, Equipos 5, Equipamiento 6, Terreno 7, Contingencia 8, Vehículos 9, Consultorías 10, Operación 11, Mantención 12
 // 6. Demanda (no está en las planillas del MDSF; el flujo la usa para el CAE por unidad)
 const dem=[['Proyección de población, demanda, oferta y déficit'],['Año','t','Población objetivo','Coeficiente de demanda','Demanda','Oferta actual','Déficit']];
 C.proy.forEach((p,t)=>{const i=dem.length+1;dem.push([p[0],t,t===0?{v:num(g.pobObj),z:Z0}:{f:'C'+(i-1)+'*(1+'+(num(g.crec)/100)+')',z:Z0},{v:G2.coefDe(P),z:'0.0000'},C.crecDem===num(g.crec)||!t?{f:'C'+i+'*D'+i,z:Z0}:{f:'E'+(i-1)+'*(1+'+(C.crecDem/100)+')',z:Z0},{v:C.of,z:Z0},{f:'E'+i+'-F'+i,z:Z0}])});
 const dr=dem.length+2;dem.push([]);dem.push(['Demanda promedio del horizonte (años 1 a '+C.H+')','','','',{f:(a=>'IF('+a+'>=10,ROUND('+a+',0),'+a+')')('AVERAGE(E4:E'+(C.H+3)+')'),z:Z0}]);
 ad(dem,[8,5,18,20,14,14,14],'Demanda');
 // 7. VAC-CAE ALT N (formato de la planilla V4 2026)
 alts.forEach((x,ai)=>{const A=x.A,cb=C.cb,rows=Array.from({length:12},()=>[]),H=C.H,yr0=12,yrH=yr0+H;
  rows[1]=[cb?'INDICADORES DE RENTABILIDAD SOCIAL VAN / TIR':'INDICADORES DE RENTABILIDAD SOCIAL VAC / CAE'];
  rows[4]=['ALTERNATIVA DE PROYECTO','','',x.i+1,String(x.a.nombre||'')];
  rows[7]=['',cb?'CALCULO VALOR ACTUAL NETO':'CALCULO VALOR ACTUAL DE LOS COSTOS'];rows[8]=['','( VALORES EN $ )','','','','','','','Tasa =',{f:R,z:ZP}];
  rows[9]=['','AÑO','BENEFICIOS IDENTIFICADOS Y VALORADOS','INVERSION TERRENO','INVERSION OOCC','INVERSION EQUIPOS','INVERSIÓN EQUIPAMIENTO','COSTO MANTENCIÓN','COSTO OPERACIÓN',cb?'FLUJO NETO':'FLUJO NETO (COSTOS)','OTRAS INVERSIONES (CONSULTORÍAS Y OTROS)'];
  const vrRow=yrH+14; // fila de la tabla de valores residuales (Obras civiles); Equipos +1, Equipamiento +2
  const reEq=t=>t>0&&t<H&&A.inv.eq&&t%G2.VIDA.eq===0,reEqm=t=>t>0&&t<H&&A.inv.eqm&&t%G2.VIDA.eqm===0,reOb=t=>t>0&&t<H&&A.inv.obra&&t%G2.vidaObra(x.a)===0;
  for(let t=0;t<=H;t++){const i=yr0+t,ben=cb&&t?{v:Math.round(A.flujo[t-1][1]),z:Z0}:'';
   const ter=t===0?{f:CS(ai,7),z:Z0}:'';
   const oc=t===0?{f:CS(ai,4),z:Z0}:reOb(t)?{f:CS(ai,4),z:Z0}:t===H?{f:'I'+vrRow,z:Z0}:'';
   const eq=t===0?{f:CS(ai,5),z:Z0}:reEq(t)?{f:CS(ai,5),z:Z0}:t===H?{f:'I'+(vrRow+1),z:Z0}:'';
   const em=t===0?{f:CS(ai,6),z:Z0}:reEqm(t)?{f:CS(ai,6),z:Z0}:t===H?{f:'I'+(vrRow+2)+(A.inv.ter?'-D'+yr0:''),z:Z0}:'';
   const mt=t?{f:CS(ai,12),z:Z0}:'',op=t?{f:CS(ai,11),z:Z0}:'',ot=t===0?{f:CS(ai,8)+'+'+CS(ai,9)+'+'+CS(ai,10),z:Z0}:'';
   const net=cb?{f:'C'+i+'-SUM(D'+i+':I'+i+')-K'+i,z:Z0}:{f:'SUM(C'+i+':I'+i+')+K'+i,z:Z0};
   rows[i-1]=['',t,ben,ter,oc,eq,em,mt,op,net,ot]}
  const r0=yrH+2;rows[r0-1]=[];
  if(cb){rows[r0]=['',cb?'CALCULO INDICADORES':'', '','','','','','','VAN =',{f:'J'+yr0+'+NPV(J9,J'+(yr0+1)+':J'+yrH+')',z:Z0}];rows[r0+1]=['','','','','','','','','TIR =',{f:'IFERROR(IRR(J'+yr0+':J'+yrH+'),"")',z:ZP}]}
  else{rows[r0]=['','CALCULO COSTO ANUAL EQUIVALENTE','','','','','','','VAC =',{f:'J'+yr0+'+NPV(J9,J'+(yr0+1)+':J'+yrH+')',z:Z0}];
   rows[r0+1]=['','VAC =',{f:'J'+(r0+1),z:Z0},'','','','','','CAE =',{f:'C'+(r0+3),z:Z0}];
   rows[r0+2]=['','CAE =',{f:'-PMT(J9,B'+yrH+',C'+(r0+2)+')',z:Z0},'','','','','','BENF =',{f:'D'+(r0+6),z:Z0}];
   rows[r0+3]=['','CALCULO COSTO ANUAL EQUIVALENTE POR BENEFICIARIO','','','','','','','CAE/B =',{f:'D'+(r0+7),z:Z0}];
   rows[r0+4]=['','CAE / B = CAE / N° Benef.'];rows[r0+5]=['','N° Benef. =','',{f:'Demanda!$E$'+dr,z:Z0},'(demanda promedio del horizonte, hoja Demanda)'];rows[r0+6]=['','CAE / B =','',{f:'IF(D'+(r0+6)+'=0,0,C'+(r0+3)+'/D'+(r0+6)+')',z:Z0}]}
  // tabla de valores residuales (método MDSF)
  rows[vrRow-3]=['','','CÁLCULO DE VALORES RESIDUALES'];rows[vrRow-2]=['','','Asignacion Pres.','Costo','Vida útil (años)','CAE','CONDICIÓN','AÑOS RESIDUALES','V. RESIDUAL'];
  [['Obras civiles',4,G2.vidaObra(x.a)],['Equipos',5,G2.VIDA.eq],['Equipamiento',6,G2.VIDA.eqm]].forEach(([n,r,vu],j)=>{const i=vrRow+j;
   rows[i-1]=['','',n,{f:CS(ai,r),z:Z0},vu,{f:'IF(D'+i+'=0,0,-PMT($J$9,E'+i+',D'+i+'))',z:Z0},{f:'IF(E'+i+'>$B$'+yrH+',"MAYOR","MENOR")'},{f:'IF(G'+i+'="MAYOR",E'+i+'-$B$'+yrH+',IF(MOD($B$'+yrH+',E'+i+')=0,0,E'+i+'-MOD($B$'+yrH+',E'+i+')))'},{f:'IF(D'+i+'=0,0,PV($J$9,H'+i+',-PMT($J$9,E'+i+',D'+i+')))',z:Z0}]});
  rows[vrRow+2]=['','','','','','','V. RESIDUAL TOTAL','',{f:'SUM(I'+vrRow+':I'+(vrRow+2)+')',z:Z0}];
  rows[vrRow+4]=['','','Notas:'];rows[vrRow+5]=['','','El valor residual se calcula como valor actual de los CAE de la asignación (resultado negativo) y se suma en el último año, igual que en la planilla V4. El terreno se recupera completo en el último año.'];
  rows[vrRow+6]=['','','Reinversiones al cumplirse la vida útil (obras '+G2.vidaObra(x.a)+', equipamiento '+G2.VIDA.eqm+', equipos '+G2.VIDA.eq+' años). Operación y mantención constantes en términos reales (sin el 2% anual de la planilla V4).'];
  ad(rows,[5,7,18,17,17,16,17,18,15,18,18],'VAC-CAE ALT'+(x.i+1))});
 // 8. Resumen
 const rs=[['Resumen de indicadores'],['Alternativa','Inversión mercado $','Inversión social $','O&M social anual $','Valor residual $',C.cb?'VAN $':'VAC $',C.cb?'TIR':'CAE $',C.cb?'':'CAE por unidad $']];
 alts.forEach(({a,A})=>rs.push([a.nombre,{v:Math.round(A.invM),z:Z0},{v:Math.round(A.invS),z:Z0},{v:Math.round(A.coS),z:Z0},{v:Math.round(A.vr),z:Z0},{v:Math.round(C.cb?A.van:A.vac),z:Z0},C.cb?{v:A.tir==null?'':A.tir,z:ZP}:{v:Math.round(A.cae),z:Z0},C.cb?'':{v:Math.round(A.ind),z:Z0}]));
 rs.push([]);rs.push(['Alternativa seleccionada: '+((g.alts[C.best]||{}).nombre||'')]);rs.push(['Valores calculados del estudio; las hojas VAC-CAE recalculan lo mismo con fórmulas.']);
 add0(wb,hoja(rs,[26,18,18,18,16,18,16,18]),'Resumen');
 return wb}
function add0(wb,ws,n){wb.SheetNames.unshift(n);wb.Sheets[n]=ws}

// ---------- SAR (costo anual equivalente por atención, Metodología APS 2025) ----------
function libroSAR(XLSX,P,G){
 const C=G.calc(P),wb=XLSX.utils.book_new(),nom=(P.meta&&P.meta.nombre)||'SAR',D=P.demanda,ad=(rows,w,n)=>XLSX.utils.book_append_sheet(wb,hoja(rows,w),n);
 ad([['Parámetros de evaluación social'],[nom],['Tasa social de descuento',{v:0.055,z:ZP}],['IVA',{v:0.19,z:ZP}],['Vida útil obras civiles (años)',30],['Vida útil equipamiento (años)',15],['Vida útil equipos (años)',10],
  ['Factor de recuperación de capital terreno',{f:'B3',z:'0.00000'}],['Factor mano de obra calificada (personal)',{v:num(P.op.fPers)||0.97,z:'0.00'}],[],['Fuente: Metodología de Atención Primaria de Salud 2025 (MDSF) y precios sociales 2026. FRC = r(1+r)^n/((1+r)^n−1).']],[46,18],'Parámetros');
 const FR=n=>'Parámetros!$B$3*(1+Parámetros!$B$3)^'+n+'/((1+Parámetros!$B$3)^'+n+'-1)',VU={obra:'Parámetros!$B$5',eqm:'Parámetros!$B$6',eq:'Parámetros!$B$7'};
 const dem=[['Proyección de población y atenciones'],['Año','t','Población objetivo','Atenciones por habitante','Atenciones']];
 C.proy.forEach((p,t)=>{const i=dem.length+1;dem.push([p[0],t,t===0?{v:num(D.pobObj),z:Z0}:{f:'C'+(i-1)+'*(1+'+(num(D.crec)/100)+')',z:Z0},{v:num(D.coef),z:'0.000'},{f:'C'+i+'*D'+i,z:Z0}])});
 const j=dem.length+2;dem.push([]);dem.push(['Atenciones año 1','','',{f:'E3',z:Z0}]);dem.push(['Atenciones año 10','','',{f:'E12',z:Z0}]);dem.push(['Atenciones para el CEA (menor valor entre el año 10 y la capacidad máxima de un SAR, Guía SAR)','','',{f:'MIN(E12,'+G.SAR.capMax+')',z:Z0}]);
 ad(dem,[8,5,18,22,16],'Demanda');const DEN='Demanda!$D$'+(j+2);
 const iv=[['Inversión a precios de mercado y sociales'],['Ítem','Clase','Precio de mercado $','Precio social $','Factor','FRC','Costo anual equivalente $']];const i0=iv.length+1;
 C.inv.forEach(r=>{const i=iv.length+1;iv.push([r.item,{obra:'Obras civiles',eqm:'Equipamiento',eq:'Equipos'}[r.clase]||r.clase,{v:r.mercado,z:Z0},{v:Math.round(r.social),z:Z0},{f:'IF(C'+i+'=0,0,D'+i+'/C'+i+')',z:Z4},{f:VU[r.clase]?FR(VU[r.clase]):'0',z:'0.00000'},{f:'D'+i+'*F'+i,z:Z0}])});
 const it=iv.length+1;iv.push(['Total','',{f:'SUM(C'+i0+':C'+(it-1)+')',z:Z0},{f:'SUM(D'+i0+':D'+(it-1)+')',z:Z0},{f:'D'+it+'/C'+it,z:Z4},'',{f:'SUM(G'+i0+':G'+(it-1)+')',z:Z0}]);
 iv.push([]);iv.push(['Los valores sociales vienen de la planilla PCPS del proyecto; si un ítem no lo tenía, se estimó con el factor promedio de su clase.']);
 ad(iv,[40,16,18,18,9,10,20],'Inversión');
 const co=[['Costos anuales de operación y mantención'],['Ítem','Precio de mercado $','Factor','Precio social $'],
  ['Recursos humanos',{v:C.COm.pers,z:Z0},{f:'Parámetros!$B$9',z:Z4},{f:'B3*C3',z:Z0}],['Bienes y servicios de consumo',{v:C.COm.bys,z:Z0},{f:P.op.ivaBys?'1/(1+Parámetros!$B$4)':'1',z:Z4},{f:'B4*C4',z:Z0}],
  ['Mantención (obras, equipos y equipamiento)',{v:Math.round(C.CMm),z:Z0},{f:'1/(1+Parámetros!$B$4)',z:Z4},{f:'B5*C5',z:Z0}],['Total anual',{f:'SUM(B3:B5)',z:Z0},'',{f:'SUM(D3:D5)',z:Z0}]];
 ad(co,[40,18,9,18],'Costos_anuales');
 const ce=[['Costo anual equivalente (CEA) por alternativa'],['Componente'].concat(P.alts.map(a=>a.nombre||'Alternativa'))];
 const S=c=>"SUMIF(Inversión!$B$"+i0+":$B$"+(it-1)+',"'+c+'",Inversión!$D$'+i0+':$D$'+(it-1)+')';
 const rows=[['Terreno (valor × FRC terreno)',a=>({f:num(a.valorTerreno)+'*Parámetros!$B$8',z:Z0})],['Obras civiles',()=>({f:S('Obras civiles')+'*'+FR(VU.obra),z:Z0})],['Equipamiento',()=>({f:S('Equipamiento')+'*'+FR(VU.eqm),z:Z0})],['Equipos',()=>({f:S('Equipos')+'*'+FR(VU.eq),z:Z0})],['Operación (personal y bienes y servicios)',()=>({f:'Costos_anuales!$D$3+Costos_anuales!$D$4',z:Z0})],['Mantención',()=>({f:'Costos_anuales!$D$5',z:Z0})]];
 rows.forEach(([n,f])=>ce.push([n].concat(P.alts.map(f))));
 const r0=3,r1=ce.length;ce.push(['Costo anual total $'].concat(P.alts.map((a,k)=>({f:'SUM('+col(k+1)+r0+':'+col(k+1)+r1+')',z:Z0}))));
 ce.push(['Atenciones esperadas'].concat(P.alts.map(()=>({f:DEN,z:Z0}))));
 const rt=ce.length;ce.push(['CEA por atención $'].concat(P.alts.map((a,k)=>({f:col(k+1)+(rt-1)+'/'+col(k+1)+rt,z:Z0}))));
 ce.push([]);ce.push(['Alternativa seleccionada: '+((P.alts[C.best]||{}).nombre||'')+' (menor CEA).']);
 ad(ce,[40].concat(P.alts.map(()=>20)),'CEA');
 const se=[['Sensibilidad de la alternativa seleccionada'],['Escenario','Costo anual $','CEA por atención $']].concat(C.sens.map(([n,r])=>[n,{v:Math.round(r.anual),z:Z0},{v:Math.round(r.cea),z:Z0}]));
 ad(se,[34,18,18],'Sensibilidad');
 return wb}

// ---------- FRIL, Circular 33 y FNDR 8% ----------
function libroVia(XLSX,P,V){
 const C=V.calc(P),v=P.v,T=C.T||{},k=T.kind,wb=XLSX.utils.book_new(),nom=(P.meta&&P.meta.nombre)||T.nombre||'Iniciativa',ad=(rows,w,n)=>XLSX.utils.book_append_sheet(wb,hoja(rows,w),n);
 const viaN={fril:'FRIL',c33:'Circular 33',f8:'FNDR 8%'}[v.via]||v.via;
 ad([['Parámetros'],[nom],['Vía de financiamiento',viaN],['Tipología',T.nombre||''],['Valor UTM $',{v:num(v.utm)||0,z:Z0}],['IVA',{v:0.19,z:ZP}],['Tasa social de descuento',{v:V.TSD,z:ZP}]].concat(
  (k==='cons'||k==='vial')?[['Costo de reposición del activo $',{v:num(v.costoRepo),z:Z0}],['Límite de conservación (% del costo de reposición)',{v:0.3,z:ZP}]]:k==='anf'?[['Cantidad de unidades',C.cant],['Factor social de la inversión',{v:V.factAnf(T),z:'0.0000'}],['Factor social de la operación y mantención (sin IVA)',{f:'1/(1+B6)',z:'0.0000'}]]:[]),[46,22],'Parámetros');
 if(k==='anf'){
  const cz=[['Comparación de cotizaciones a precios sociales, por todas las unidades (VAC si las vidas útiles son iguales, CAE si difieren)'],['Proveedor','Precio unitario $','Vida útil (años)','Operación y mantención anual por unidad $','VAC social $','CAE social $']];
  (v.cotiz||[]).filter(c=>num(c[1])>0).forEach(c=>{const i=cz.length+1;cz.push([c[0]||'',{v:num(c[1]),z:Z0},num(c[2])||num(v.vida)||1,{v:num(c[3]),z:Z0},{f:'B'+i+'*Parámetros!$B$8*Parámetros!$B$9+PV(Parámetros!$B$7,C'+i+',-D'+i+'*Parámetros!$B$8*Parámetros!$B$10)',z:Z0},{f:'-PMT(Parámetros!$B$7,C'+i+',E'+i+')',z:Z0}])});
  const n=cz.length;cz.push([]);cz.push(['Criterio',C.igual?'VAC (vidas útiles iguales)':'CAE (vidas útiles distintas)']);
  cz.push(['Menor valor',{f:n>2?(C.igual?'MIN(E3:E'+n+')':'MIN(F3:F'+n+')'):'0',z:Z0}]);
  cz.push(['Cantidad',Math.max(1,num(v.cant)||1)]);cz.push(['Total solicitado $ (precio unitario elegido × cantidad)',{v:Math.round(C.total),z:Z0}]);cz.push(['Total en UTM',{f:'B'+(cz.length)+'/Parámetros!$B$5',z:'#,##0.0'}]);
  ad(cz,[34,18,14,22,18,18],'Cotizaciones');
 }else if(k==='f8'){
  const CAT={equip:'Equipamiento',gestion:'Gestión y producción',honor:'Honorarios',difusion:'Difusión'};
  const it=[['Presupuesto por ítem'],['Ítem','Categoría','Cantidad','Precio unitario $','Total $']];
  (v.items||[]).forEach(r=>{const i=it.length+1;it.push([r[0]||'',CAT[r[1]]||r[1]||'',num(r[2]),{v:num(r[3]),z:Z0},{f:'C'+i+'*D'+i,z:Z0}])});
  const n=it.length;it.push([]);const t=it.length+1;it.push(['Total del proyecto $','','','',{f:'SUM(E3:E'+n+')',z:Z0}]);
  Object.entries(CAT).forEach(([kk,nn])=>{const i=it.length+1;it.push([nn,'','','',{f:'SUMIF(B3:B'+n+',"'+nn+'",E3:E'+n+')',z:Z0},{f:'IF(E'+t+'=0,0,E'+i+'/E'+t+')',z:ZP}])});
  it.push(['Aporte propio $','','','',{v:num(v.aporte),z:Z0}]);const a=it.length;it.push(['Monto solicitado al GORE $','','','',{f:'MAX(0,E'+t+'-E'+a+')',z:Z0}]);
  ad(it,[44,22,10,16,18,10],'Presupuesto');
 }else{
  const pa=[['Presupuesto por partida'],['Partida','Unidad','Cantidad','Precio unitario $','Total $']];
  (v.partidas||[]).forEach(r=>{const i=pa.length+1;pa.push([r[0]||'',r[1]||'',num(r[2]),{v:num(r[3]),z:Z0},{f:'C'+i+'*D'+i,z:Z0}])});
  const n=pa.length;pa.push([]);const cd=pa.length+1;pa.push(['Costo directo $','','','',{f:'SUM(E3:E'+n+')',z:Z0}]);
  const est=k==='estudio';pa.push(['Gastos generales y utilidades %','','',{v:est?0:num(v.gg)/100,z:ZP},{f:'E'+cd+'*D'+(cd+1),z:Z0}]);
  pa.push(['Neto $','','','',{f:'E'+cd+'+E'+(cd+1),z:Z0}]);pa.push(['IVA $','','','',{f:est?'0':'E'+(cd+2)+'*Parámetros!$B$6',z:Z0}]);
  const tt=pa.length+1;pa.push(['Total $','','','',{f:'E'+(cd+2)+'+E'+(cd+3),z:Z0}]);pa.push(['Total en UTM','','','',{f:'IF(Parámetros!$B$5=0,0,E'+tt+'/Parámetros!$B$5)',z:'#,##0.0'}]);
  if(k==='cons'||k==='vial'){pa.push(['% del costo de reposición','','','',{f:'IF(Parámetros!$B$8=0,0,E'+tt+'/Parámetros!$B$8)',z:ZP}]);pa.push(['¿Cumple el límite de conservación?','','','',{f:'IF(Parámetros!$B$8=0,"Falta el costo de reposición",IF(E'+tt+'/Parámetros!$B$8<=Parámetros!$B$9,"Sí","No: debe ir al SNI"))'}])}
  if(k==='cons'&&C.total&&typeof PerfilaVia!=='undefined'){const q=PerfilaVia.equip20(C.pa);if(q.ob>0)pa.push(['Equipamiento y equipos / obras civiles (máx. 20%)','','','',{v:q.pct,z:ZP}])}
  ad(pa,[44,10,10,16,18],'Presupuesto');
 }
 return wb}

/* Hoja "Respaldo": las tablas que llenó el usuario, con el subtotal de cada fila y el total como fórmulas. Los subtotales de pma y exist son m². */
function hojaRespaldo(XLSX,P,wb){const R=root.PerfilaResp;if(!R)return wb;const E=R.estado(P).filter(e=>e.n);if(!E.length)return wb;const F=[['TABLAS DE RESPALDO'],[]];
 // Factores de cada subtotal: columnas de la fila. La dotación se multiplica además por las 52 semanas del año.
 const FAC={exist:[1,2],pma:[2,3],dot:[3,4,5],eq:[3,5],obra:[3,4],mant:[1,2,3],hon:[2,3]};
 E.forEach(e=>{const cols=R.colsDe(P,e.k,e.c),fac=e.k==='exist'&&e.c.lineal?null:FAC[e.k],n=cols.length,C=R.calcDe(e.k,e.c),tit=C.length?C[C.length-1][1]:'';F.push([e.t.toUpperCase()+(e.est?' '+R.MK_R:'')],cols.map(c=>c.t).concat(fac?[tit]:[]));const i0=F.length+1;
  R.filas(P,e.k).forEach(r=>{const f=F.length+1,falta=fac&&fac.some(i=>R.vacia(r[i]));F.push(cols.map((c,i)=>R.vacia(r[i])?R.MK_P:c.n?{v:R.num(r[i]),z:'#,##0.##'}:e.k==='eq'&&i===2?R.nomClase(R.claseEq(r)):String(r[i])).concat(fac?[falta?R.MK_P:{f:fac.map(i=>col(i)+f).join('*')+(e.k==='dot'?'*'+R.SEM:''),z:Z0+(e.k==='pma'||e.k==='exist'?'.##':'')}]:[]))});
  const j=fac?n:e.k==='cons'?2:-1;if(j>0){const t=Array(j).fill('');t[0]='Total';t[j]={f:`SUM(${col(j)}${i0}:${col(j)}${F.length})`,z:Z0};F.push(t)}F.push([])});
 XLSX.utils.book_append_sheet(wb,hoja(F,[34,30,16,16,26,18,18,18]),'Respaldo');return wb}
function libroDe(XLSX,P){const W=root;
 return hojaRespaldo(XLSX,P,W.PerfilaV&&W.PerfilaV.esVia(P)?libroVia(XLSX,P,W.PerfilaV):W.PerfilaG2&&W.PerfilaG2.esGen(P)?libro(XLSX,P,W.PerfilaG2):libroSAR(XLSX,P,W.PreinvGen))}

// ---------- Planilla oficial "Cálculo de Indicadores VAC-CAE" (Serplac Metropolitana / MDSF) ----------
// Se rellena la planilla original (plantillas/vac_cae_mdsf.xlsx) conservando su formato: una hoja "VAC-CAE ALTn" por alternativa.
// Sirve para enfoque costo-eficiencia con horizonte de hasta 20 años. Diferencia deliberada: la operación no crece 2% al año.
const xesc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function setC(x,ref,val){const re=new RegExp('<c r="'+ref+'"([^>]*?)(/>|>[\\s\\S]*?</c>)');const m=x.match(re);if(!m)return x;
 const st=(m[1].match(/\ss="\d+"/)||[''])[0];let el;
 if(val===null||val===undefined||val==='')el='<c r="'+ref+'"'+st+'/>';
 else if(typeof val==='number')el='<c r="'+ref+'"'+st+'><v>'+(Math.round(val*1e6)/1e6)+'</v></c>';
 else if(typeof val==='object'&&val.f)el='<c r="'+ref+'"'+st+'><f>'+xesc(val.f)+'</f></c>';
 else el='<c r="'+ref+'"'+st+' t="inlineStr"><is><t>'+xesc(val)+'</t></is></c>';
 return x.replace(m[0],el)}
// Datos de evaluación normalizados para la planilla oficial, para cualquier vía.
// Cada alternativa: {nombre,H,benef,ben:[t]→$ (beneficios, se anotan negativos como en la planilla),D0,E:{t:$},F:{t:$},mt,op,vr:[[etiqueta,costo,vida]]}
function evalOficial(P){const W=root,V=W.PerfilaV,G2=W.PerfilaG2,G=W.PreinvGen,r=0.055,IVA=1.19;
 const FS=G2?G2.FSOC:{obra:0.8225,eqm:0.8309,eq:0.8318,otros:1/1.19},VI=G2?G2.VIDA:{obra:30,eqm:15,eq:10};
 const vrStd=(ob,eq,em,ot,vo)=>[['Obras civiles',ob,vo||VI.obra],['Obras civiles B',0,VI.obra],['Equipos',eq,VI.eq],['Equipos B',0,VI.eq],['Equipamiento',em,VI.eqm],['Equipamiento B',0,VI.eqm],['Otros A',ot||0,10],['Otros B',0,10]];
 const reinv=(H,items)=>{const o={};items.forEach(([v,vu])=>{if(!v||!vu)return;for(let t=vu;t<H;t+=vu)o[t]=(o[t]||0)+v});return o};
 if(V&&V.esVia(P)){const v=P.v,C=V.calc(P),T=C.T||{},k=T.kind,nom=(P.meta&&P.meta.nombre)||T.nombre||'Proyecto',benef=num(v.benefDir)||0;
  if(k==='anf'){if(!C.cot.length)return null;const cant=C.cant,veh=/veh|ambul|cami/i.test((T.nombre||'')+' '+(T.objeto||''));
   return {r,nota:'Comparación de cotizaciones: una hoja por proveedor, con la vida útil de cada oferta. Inversión a precio social: '+(veh?'vehículos sin IVA ni arancel.':'equipos con el factor de la planilla PCPS.'),
    alts:C.cot.map(c=>{const inv=c.precio*cant*V.factAnf(T),H=Math.min(20,Math.max(1,Math.round(c.vida)));
     return {nombre:(c.prov||'Proveedor')+' ('+fmtN(c.precio)+' c/u)',H,benef,D0:0,E:{},F:Object.assign({0:inv},reinv(H,[[inv,Math.round(c.vida)]])),mt:0,op:c.op*cant/IVA,vr:[['Obras civiles',0,30],['Obras civiles B',0,30],['Equipos',inv,Math.max(1,Math.round(c.vida))],['Equipos B',0,10],['Equipamiento',0,15],['Equipamiento B',0,15],['Otros A',0,10],['Otros B',0,10]]}})}}
  if(k==='f8'){const c=C.cats||{},eqS=num(c.equip)*FS.eqm,opS=num(c.gestion)/IVA+num(c.difusion)/IVA+num(c.honor);if(!C.total)return null;
   return {r,nota:'FNDR 8%: equipamiento como inversión; gestión, honorarios y difusión como costo de operación del año de ejecución.',alts:[{nombre:nom,H:1,benef,D0:0,E:{},F:{0:eqS},mt:0,op:opS,vr:vrStd(0,0,eqS,0)}]}}
  if(!C.total)return null;
  if(k==='estudio'){const s=C.total/IVA;return {r,nota:'Estudio: el costo se registra como inversión en el año 0.',alts:[{nombre:nom,H:1,benef,D0:0,E:{0:s},F:{},mt:0,op:0,vr:vrStd(0,0,0,0)}]}}
  if(V.evalAlts){const EA=V.evalAlts(P,C);if(EA)return {r,nota:'Dos alternativas técnicas, horizonte de 10 años como pide el GORE para iniciativas menores. Inversión a precio social con los factores de la planilla PCPS; mantención anual sin IVA. Se elige la de menor CAE (alternativa '+(EA.best+1)+').',
   alts:EA.alts.map(a=>{const E={0:a.obS},F={0:a.emS};Object.keys(a.reinv).forEach(t=>{const n=+t;let o=0;for(let x=a.vida;x<EA.H;x+=a.vida)if(x===n)o=a.obS;if(o)E[n]=(E[n]||0)+o;const e=a.reinv[t]-o;if(e>0.5)F[n]=(F[n]||0)+e});
    return {nombre:'Alternativa '+(a.i+1)+': '+a.nombre,H:EA.H,benef,D0:0,E,F,mt:a.mtS,op:0,vr:[['Obras civiles',a.obS,a.vida],['Obras civiles B',0,30],['Equipos',0,10],['Equipos B',0,10],['Equipamiento',a.emS,15],['Equipamiento B',0,15],['Otros A',0,10],['Otros B',0,10]]}})}}
  const H=10,em=C.cd?C.total*C.eqp/C.cd:0,ob=C.total-em,obS=ob*FS.obra,emS=em*FS.eqm;
  return {r,nota:'Horizonte de 10 años, como pide el GORE para iniciativas menores. Inversión a precio social con los factores de la planilla PCPS; mantención anual sin IVA.',
   alts:[{nombre:nom,H,benef,D0:0,E:{0:obS},F:Object.assign({0:emS},reinv(H,[[emS,VI.eqm]])),mt:num(v.mantCosto)/IVA,op:0,vr:vrStd(obS,0,emS,0)}]}}
 if(G2&&G2.esGen(P)){const C=G2.calc(P);if(C.H>20)return null;const g=P.g;
  const alts=g.alts.map((a,ai)=>{const A=C.alts[ai];if(!A||!A.invM)return null;const ob=A.inv.obra*FS.obra,eq=A.inv.eq*FS.eq,em=A.inv.eqm*FS.eqm,ot=A.inv.otros*FS.otros;
   const ben={};if(C.cb)A.flujo.forEach((f,i)=>{ben[i+1]=f[1]});
   return {nombre:a.nombre||('Alternativa '+(ai+1)),H:C.H,benef:C.demAvg,ben,D0:A.inv.ter,E:Object.assign({0:ob+ot},reinv(C.H,[[ob,G2.vidaObra(a)]])),F:Object.assign({0:eq+em},reinv(C.H,[[eq,VI.eq],[em,VI.eqm]])),mt:num(a.mant)/IVA,op:num(a.pers)*0.97+num(a.bys)/IVA,vr:vrStd(ob,eq,em,0,G2.vidaObra(a))}}).filter(Boolean);
  return alts.length?{r:C.r,cb:C.cb,nota:C.cb?'Costo-beneficio: los beneficios van con signo negativo, por lo que el VAC de la planilla es igual al VAN social con signo contrario.':'',alts}:null}
 if(G){const C=G.calc(P);if(!C.invM)return null;const H=10,sum=c=>C.inv.filter(x=>x.clase===c).reduce((s,x)=>s+x.social,0),ob=sum('obra'),em=sum('eqm'),eq=sum('eq');
  return {r,nota:'SAR: horizonte de 10 años (proyección de atenciones). N° Benef. = atenciones esperadas (año 10, con tope de capacidad del SAR). La CEA del documento usa la anualidad de cada activo, por lo que puede diferir levemente del CAE/B.',
   alts:P.alts.map((a,ai)=>({nombre:a.nombre||('Alternativa '+(ai+1)),H,benef:Math.round(C.den),D0:num(a.valorTerreno),E:{0:ob},F:Object.assign({0:eq+em},reinv(H,[[eq,10],[em,15]])),mt:C.CMs,op:C.COs.pers+C.COs.bys,vr:[['Obras civiles',ob,30],['Obras civiles B',0,30],['Equipos',eq,10],['Equipos B',0,10],['Equipamiento',em,15],['Equipamiento B',0,15],['Otros A',0,10],['Otros B',0,10]]}))}}
 return null}
const fmtN=n=>'$'+Math.round(n).toLocaleString('de-DE');
function oficialAplica(P){try{return !!evalOficial(P)}catch(e){return false}}
function hojaOficial(x,A,ai,ev){const H=A.H,yH=12+H,cb=!!ev.cb;
 x=setC(x,'D5',ai+1);x=setC(x,'E5',A.nombre);x=setC(x,'J9',ev.r);
 for(let t=0;t<=20;t++){const r=12+t,on=t<=H,g=o=>on&&o&&o[t]?o[t]:'';
  x=setC(x,'B'+r,on?t:'');x=setC(x,'C'+r,on&&A.ben&&A.ben[t]?-A.ben[t]:'');
  x=setC(x,'D'+r,on&&t===0&&A.D0?A.D0:'');x=setC(x,'E'+r,g(A.E));x=setC(x,'F'+r,g(A.F));
  x=setC(x,'G'+r,on&&t===H?{f:'-D12+I54'}:'');
  x=setC(x,'H'+r,on&&t>0&&A.mt?A.mt:'');x=setC(x,'I'+r,on&&t>0&&A.op?A.op:'');
  x=setC(x,'J'+r,on?{f:'SUM(C'+r+':I'+r+')'}:'')}
 // fórmulas que apuntan al último año (la plantilla trae B32 y J13:J32 para 20 años)
 x=x.replace(/\+NPV\(\+J9,J13:J32\)\+J12/,'+NPV(+J9,J13:J'+yH+')+J12').replace(/\$B\$32/g,'$B$'+yH).replace(/-PMT\(J9,B32,C35\)/,'-PMT(J9,B'+yH+',C35)');
 x=setC(x,'D41',A.benef||0);
 A.vr.forEach(([l,c,vu],j)=>{x=setC(x,'C'+(46+j),l);x=setC(x,'D'+(46+j),c||0);x=setC(x,'E'+(46+j),vu||1)});
 x=setC(x,'C59','El valor residual se calcula como Valor Actual de los CAE de la asignación. Operación y mantención constantes en términos reales.'+(ev.nota?' '+ev.nota:''));
 x=x.replace(/(<f[^>]*>[^<]*<\/f>)<v>[^<]*<\/v>/g,'$1');
 // guarda el resultado de cada fórmula (Excel no recalcula en vista protegida)
 const cells={};x.replace(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,(m,r,at,body)=>{body=body||'';const f=body.match(/<f[^>]*>([^<]*)<\/f>/),v=body.match(/<v>([^<]*)<\/v>/),is=body.match(/<t[^>]*>([^<]*)<\/t>/);
  cells[r]=f?{f:f[1].replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')}:v?{v:/t="s"/.test(at)?'texto':parseFloat(v[1])}:is?{v:is[1]}:undefined;return m});
 const E=evaluador((sh,a)=>cells[a]);
 return x.replace(/<c r="([A-Z]+\d+)"([^>]*?)>(<f[^>]*>[^<]*<\/f>)<\/c>/g,(m,r,at,f)=>{const v=E.cell('S',r);at=at.replace(/\st="[^"]*"/,'');
  if(v&&v.err)return '<c r="'+r+'"'+at+' t="e">'+f+'<v>'+v.err+'</v></c>';
  if(typeof v==='string')return '<c r="'+r+'"'+at+' t="str">'+f+'<v>'+xesc(v)+'</v></c>';
  if(typeof v==='boolean')return '<c r="'+r+'"'+at+' t="b">'+f+'<v>'+(v?1:0)+'</v></c>';
  return '<c r="'+r+'"'+at+'>'+f+'<v>'+(Math.round((v||0)*1e6)/1e6)+'</v></c>'})}
async function oficialBytes(P){const XLSX=await cargar();
 if(!root.PERFILA_TPL_VAC)await new Promise((ok,ko)=>{const s=document.createElement('script');s.src='plantillas/vac_cae_mdsf.js';s.onload=ok;s.onerror=()=>ko(new Error('No se pudo cargar la planilla oficial'));document.head.appendChild(s)});
 const b=atob(root.PERFILA_TPL_VAC),buf=new Uint8Array(b.length);for(let i=0;i<b.length;i++)buf[i]=b.charCodeAt(i);return oficialDe(XLSX,buf,P)}
function oficialDe(XLSX,buf,P){const ev=evalOficial(P);if(!ev)throw new Error('Faltan los montos de inversión para llenar la planilla');const CFB=XLSX.CFB,cfb=CFB.read(buf,{type:'array'}),dec=new TextDecoder(),enc=new TextEncoder();
 const get=p=>dec.decode(CFB.find(cfb,p).content),put=(p,s)=>{const f=CFB.find(cfb,p);if(f)f.content=enc.encode(s);else CFB.utils.cfb_add(cfb,p,enc.encode(s))};
 const base=get('/xl/worksheets/sheet2.xml'),rel=get('/xl/worksheets/_rels/sheet2.xml.rels'),drw=get('/xl/drawings/drawing2.xml'),drel=get('/xl/drawings/_rels/drawing2.xml.rels');
 let wb=get('/xl/workbook.xml'),wrel=get('/xl/_rels/workbook.xml.rels'),ct=get('/[Content_Types].xml');
 const SH=[];ev.alts.forEach((A,k)=>{const n=k+2,xs=hojaOficial(base,A,k,ev);SH.push(xs);
  if(k===0){put('/xl/worksheets/sheet2.xml',xs);return}
  put('/xl/worksheets/sheet'+n+'.xml',xs);put('/xl/worksheets/_rels/sheet'+n+'.xml.rels',rel.replace('drawing2.xml','drawing'+n+'.xml'));put('/xl/drawings/drawing'+n+'.xml',drw);put('/xl/drawings/_rels/drawing'+n+'.xml.rels',drel);
  wrel=wrel.replace('</Relationships>','<Relationship Id="rIdP'+n+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+n+'.xml"/></Relationships>');
  wb=wb.replace('</sheets>','<sheet name="VAC-CAE ALT'+(k+1)+'" sheetId="'+(n+10)+'" r:id="rIdP'+n+'"/></sheets>');
  ct=ct.replace('</Types>','<Override PartName="/xl/worksheets/sheet'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/drawings/drawing'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>')});
 if(ev.alts.length>1){const n=ev.alts.length+2,xe=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const vals=ev.alts.map((A,k)=>{const xs=SH[k],g=a=>{const m=xs.match(new RegExp('<c r="'+a+'"[^>]*>(?:<f[^>]*>[^<]*</f>)?<v>([^<]*)</v>'));return m?parseFloat(m[1]):0};return {vac:g('J34'),cae:g('J35'),b:g('J36'),cb:g('J37')}});
  const minC=Math.min(...vals.map(v=>Math.round(v.cae))),last=4+ev.alts.length;
  const S=(r,t)=>'<c r="'+r+'" t="inlineStr"><is><t>'+xe(t)+'</t></is></c>',N=(r,f,v)=>'<c r="'+r+'"><f>'+xe(f)+'</f><v>'+v+'</v></c>',FS_=(r,f,v)=>'<c r="'+r+'" t="str"><f>'+xe(f)+'</f><v>'+xe(v)+'</v></c>';
  let rows='<row r="1">'+S('A1','COMPARACIÓN DE ALTERNATIVAS (COSTO-EFICIENCIA)')+'</row><row r="2">'+S('A2',(P.meta&&P.meta.nombre)||'')+'</row>';
  rows+='<row r="4">'+['Alternativa','Descripción','VAC ($)','CAE ($/año)','N° Benef.','CAE/B ($/año)','Seleccionada'].map((h,j)=>S(String.fromCharCode(65+j)+'4',h)).join('')+'</row>';
  ev.alts.forEach((A,k)=>{const r=5+k,sh="'VAC-CAE ALT"+(k+1)+"'!",v=vals[k];
   rows+='<row r="'+r+'"><c r="A'+r+'"><v>'+(k+1)+'</v></c>'+S('B'+r,A.nombre)+N('C'+r,'ROUND('+sh+'J34,0)',Math.round(v.vac))+N('D'+r,'ROUND('+sh+'J35,0)',Math.round(v.cae))+N('E'+r,sh+'J36',v.b)+N('F'+r,'ROUND('+sh+'J37,0)',Math.round(v.cb))+FS_('G'+r,'IF(D'+r+'=MIN($D$5:$D$'+last+'),"Sí","No")',Math.round(v.cae)===minC?'Sí':'No')+'</row>'});
  rows+='<row r="'+(last+2)+'">'+S('A'+(last+2),(ev.cb?'Costo-beneficio: los beneficios van con signo negativo, así que la de menor VAC y CAE es la de mayor VAN social.':'Se elige la alternativa de menor CAE: las alternativas entregan el mismo servicio a los mismos beneficiarios.')+' Tasa social de descuento '+String(ev.r*100).replace('.',',')+'%. Los valores vienen de cada hoja VAC-CAE ALT.')+'</row>';
  const xs='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:G'+(last+2)+'"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="2" width="70" customWidth="1"/><col min="3" max="6" width="16" customWidth="1"/><col min="7" max="7" width="13" customWidth="1"/></cols><sheetData>'+rows+'</sheetData><pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>';
  put('/xl/worksheets/sheet'+n+'.xml',xs);
  wrel=wrel.replace('</Relationships>','<Relationship Id="rIdP'+n+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+n+'.xml"/></Relationships>');
  wb=wb.replace('</sheets>','<sheet name="Comparación" sheetId="'+(n+10)+'" r:id="rIdP'+n+'"/></sheets>');
  ct=ct.replace('</Types>','<Override PartName="/xl/worksheets/sheet'+n+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>')}
 put('/xl/workbook.xml',wb);put('/xl/_rels/workbook.xml.rels',wrel);put('/[Content_Types].xml',ct);
 return new Uint8Array(CFB.write(cfb,{fileType:'zip',type:'array',compression:true}))}

// ---------- Evaluador de fórmulas: guarda el resultado de cada fórmula en el archivo ----------
// Excel no recalcula en "Vista protegida", así que cada celda con fórmula debe traer su valor ya calculado.
const XE={err:e=>({err:e})};
function tokens(s){const out=[];let i=0;const re=/^(?:'([^']+)'|([^\s!(),+\-*/^=<>&:'"]+))!(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?/;
 while(i<s.length){const c=s[i],r=s.slice(i);
  if(/\s/.test(c)){i++;continue}
  let m=r.match(re);if(m){out.push({k:'ref',sh:m[1]||m[2],a:m[3].replace(/\$/g,''),b:m[4]&&m[4].replace(/\$/g,'')});i+=m[0].length;continue}
  m=r.match(/^(\$?[A-Z]{1,3}\$?\d+)(?::(\$?[A-Z]{1,3}\$?\d+))?(?![\w(])/);if(m){out.push({k:'ref',sh:null,a:m[1].replace(/\$/g,''),b:m[2]&&m[2].replace(/\$/g,'')});i+=m[0].length;continue}
  m=r.match(/^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);if(m){out.push({k:'num',v:parseFloat(m[0])});i+=m[0].length;continue}
  m=r.match(/^"((?:[^"]|"")*)"/);if(m){out.push({k:'str',v:m[1].replace(/""/g,'"')});i+=m[0].length;continue}
  m=r.match(/^[A-Za-z_][\w.]*(?=\()/);if(m){out.push({k:'fn',v:m[0].toUpperCase()});i+=m[0].length;continue}
  m=r.match(/^(<=|>=|<>|[-+*/^=<>&(),%])/);if(m){out.push({k:'op',v:m[0]});i+=m[0].length;continue}
  throw new Error('fórmula no reconocida: '+s)}
 return out}
const cIdx=a=>{const m=a.match(/^([A-Z]+)(\d+)$/);let c=0;for(const ch of m[1])c=c*26+ch.charCodeAt(0)-64;return [c-1,+m[2]-1]};
function evaluador(get){ // get(sheet,addr) -> {f:string}|{v:any}|undefined
 const memo={},busy={};
 function cell(sh,a){const key=sh+'!'+a;if(key in memo)return memo[key];if(busy[key])return 0;const c=get(sh,a);let v;
  if(!c)v=null;else if(c.f!=null){busy[key]=1;try{v=calc(c.f,sh)}catch(e){v=e&&e.err?e:XE.err('#VALUE!')}busy[key]=0}else v=c.v;return memo[key]=v}
 function rng(sh,a,b){const [c1,r1]=cIdx(a),[c2,r2]=cIdx(b||a),rows=[];for(let r=Math.min(r1,r2);r<=Math.max(r1,r2);r++){const row=[];for(let c=Math.min(c1,c2);c<=Math.max(c1,c2);c++)row.push(cell(sh,col(c)+(r+1)));rows.push(row)}return rows}
 const N=v=>{if(v&&v.err)throw v;if(v==null||v==='')return 0;if(typeof v==='boolean')return v?1:0;if(typeof v==='number')return v;const x=parseFloat(v);if(isNaN(x))throw XE.err('#VALUE!');return x};
 const flat=args=>[].concat(...args.map(a=>Array.isArray(a)?[].concat(...a):[a]));
 const nums=args=>flat(args).filter(v=>{if(v&&v.err)throw v;return typeof v==='number'});
 const pmt=(r,n,pv,fv=0,t=0)=>r===0?-(pv+fv)/n:-(r*(pv*Math.pow(1+r,n)+fv))/((1+r*t)*(Math.pow(1+r,n)-1));
 const pv=(r,n,p,fv=0,t=0)=>r===0?-(p*n+fv):-(p*(1+r*t)*(Math.pow(1+r,n)-1)/r+fv)/Math.pow(1+r,n);
 const F={SUM:a=>nums(a).reduce((x,y)=>x+y,0),AVERAGE:a=>{const v=nums(a);if(!v.length)throw XE.err('#DIV/0!');return v.reduce((x,y)=>x+y,0)/v.length},
  MIN:a=>Math.min(...nums(a)),MAX:a=>Math.max(...nums(a)),MOD:a=>{const n=N(a[0]),d=N(a[1]);if(!d)throw XE.err('#DIV/0!');return n-d*Math.floor(n/d)},
  PMT:a=>{const n=N(a[1]);if(!n)throw XE.err('#NUM!');return pmt(N(a[0]),n,N(a[2]),a[3]!=null?N(a[3]):0,a[4]!=null?N(a[4]):0)},
  PV:a=>pv(N(a[0]),N(a[1]),N(a[2]),a[3]!=null?N(a[3]):0,a[4]!=null?N(a[4]):0),
  NPV:a=>{const r=N(a[0]);return nums(a.slice(1)).reduce((s,v,i)=>s+v/Math.pow(1+r,i+1),0)},
  IRR:a=>{const v=nums(a);const f=x=>v.reduce((s,c,i)=>s+c/Math.pow(1+x,i),0);let lo=-0.99,hi=10;if(f(lo)*f(hi)>0)throw XE.err('#NUM!');for(let k=0;k<200;k++){const m=(lo+hi)/2;if(f(lo)*f(m)<=0)hi=m;else lo=m}return (lo+hi)/2},
  VLOOKUP:a=>{const x=N(a[0]),t=a[1],c=N(a[2])-1;let best=null;for(const row of t){const k=row[0];if(typeof k==='number'&&k<=x&&(best===null||k>=best[0]))best=row}if(!best)throw XE.err('#N/A');return best[c]},
  SUMIF:a=>{const R=flat([a[0]]),S=flat([a[2]||a[0]]),cr=a[1];let s=0;R.forEach((v,i)=>{if(String(v)===String(cr)&&typeof S[i]==='number')s+=S[i]});return s},
  ABS:a=>Math.abs(N(a[0])),ROUND:a=>{const p=Math.pow(10,N(a[1]||0));return Math.round(N(a[0])*p)/p}};
 function calc(f,sh){const T=tokens(String(f).replace(/^=/,''));let p=0;const pk=()=>T[p],nx=()=>T[p++];
  const val=v=>Array.isArray(v)?v[0][0]:v;
  function prim(){const t=nx();if(!t)throw XE.err('#VALUE!');
   if(t.k==='num'||t.k==='str')return t.v;
   if(t.k==='ref'){const s=t.sh||sh;return t.b?rng(s,t.a,t.b):cell(s,t.a)}
   if(t.k==='fn'){nx();const args=[];if(!(pk()&&pk().v===')')){args.push(cmp());while(pk()&&pk().v===','){nx();args.push(cmp())}}nx();
    if(t.v==='IF'){const c=val(args[0]);if(c&&c.err)throw c;return (c&&c!==0)?(args[1]===undefined?true:val(args[1])):(args[2]===undefined?false:val(args[2]))}
    if(t.v==='IFERROR'){const v=val(args[0]);return v&&v.err?val(args[1]):v}
    if(!F[t.v])throw XE.err('#NAME?');return F[t.v](args)}
   if(t.v==='('){const v=cmp();nx();return v}
   if(t.v==='-')return -N(val(un()));if(t.v==='+')return val(un());throw XE.err('#VALUE!')}
  function un(){const t=pk();if(t&&t.k==='op'&&(t.v==='-'||t.v==='+')){nx();const v=N(val(un()));return t.v==='-'?-v:v}return prim()}
  function pw(){let v=un();while(pk()&&pk().v==='^'){nx();v=Math.pow(N(val(v)),N(val(un())))}return v}
  function term(){let v=pw();while(pk()&&(pk().v==='*'||pk().v==='/')){const o=nx().v,b=N(val(pw()));const a=N(val(v));if(o==='/'&&b===0)throw XE.err('#DIV/0!');v=o==='*'?a*b:a/b}return v}
  function add(){let v=term();while(pk()&&(pk().v==='+'||pk().v==='-')){const o=nx().v,b=N(val(term())),a=N(val(v));v=o==='+'?a+b:a-b}return v}
  function cat(){let v=add();while(pk()&&pk().v==='&'){nx();v=String(val(v)??'')+String(val(add())??'')}return v}
  function cmp(){let v=cat();while(pk()&&['=','<>','<','>','<=','>='].includes(pk().v)){const o=nx().v;let a=val(v),b=val(cat());if(typeof a!=='string')a=N(a);if(typeof b!=='string')b=N(b);
   v=o==='='?a===b:o==='<>'?a!==b:o==='<'?a<b:o==='>'?a>b:o==='<='?a<=b:a>=b}return v}
  const r=val(cmp());return r==null?0:r}
 return {cell}}
// Calcula y guarda el valor de cada fórmula de un libro armado con SheetJS.
function cachear(wb){const E=evaluador((sh,a)=>{const ws=wb.Sheets[sh];const c=ws&&ws[a];if(!c)return undefined;return c.f!=null?{f:c.f}:{v:c.v}});
 wb.SheetNames.forEach(sh=>{const ws=wb.Sheets[sh];Object.keys(ws).forEach(a=>{if(a[0]==='!')return;const c=ws[a];if(c.f==null)return;const v=E.cell(sh,a);
  if(v&&v.err){c.t='e';c.v=0;c.w=v.err}else if(typeof v==='string'){c.t='s';c.v=v}else if(typeof v==='boolean'){c.t='b';c.v=v}else{c.t='n';c.v=v}})});return wb}

let cargando=null;
function cargar(){if(root.XLSX)return Promise.resolve(root.XLSX);if(cargando)return cargando;cargando=new Promise((ok,ko)=>{const s=document.createElement('script');s.src='xlsx.mini.min.js';s.onload=()=>ok(root.XLSX);s.onerror=()=>{cargando=null;ko(new Error('No se pudo cargar el generador de Excel'))};document.head.appendChild(s)});return cargando}
async function bytes(P){const XLSX=await cargar();return XLSX.write(cachear(libroDe(XLSX,P)),{type:'array',bookType:'xlsx'})}
const API={evalOficial,cachear,evaluador,libro,libroSAR,libroVia,libroDe,bytes,cargar,oficialAplica,oficialBytes,oficialDe};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.PerfilaXL=API;
})(typeof window!=='undefined'?window:globalThis);
