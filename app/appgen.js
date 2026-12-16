/* Perfila · interfaz de la formulación genérica (todas las tipologías SNI) y catálogo de iniciativas.
   Se carga antes del script principal de index.html y usa sus funciones globales (F, TB, card, esc, fmt, num, projs, cur…). */
const SECS_GEN=[
 {t:'Identificación',d:'Portada y cap. 1',caps:[0]},
 {t:'Presentación y objetivos',d:'Cap. 2 y 3',caps:[1,2]},
 {t:'Antecedentes comunales',d:'Cap. 4',caps:[3]},
 {t:'Problema',d:'Cap. 5',caps:[4]},
 {t:'Población y demanda',d:'Cap. 6 y 7',caps:[5,6]},
 {t:'Alternativas y evaluación',d:'Cap. 8 y 9',caps:[7,8]},
 {t:'Carta Gantt',d:'Cap. 10',caps:[9]},
 {t:'Operación y RIS',d:'Cap. 11 y 12',caps:[10,11]},
 {t:'Revisión y descarga',d:'Documento final',caps:[]}
];
const ENF={CE:'Costo-eficiencia',CB:'Costo-beneficio',MIX:'Costo-eficiencia o costo-beneficio'};
function tipoNom(P){if(!P||!P.tipologia||P.tipologia==='sar')return 'SAR';const T=PerfilaG2.tipo(P.tipologia);return T?T.nombre.split(':')[0].split(' (')[0]:P.tipologia}
function tipoPicker(K){
 if(!CAT){catReady.then(()=>{if(cur&&tab===0)pintaSec($('sec'))});return '<p class="st">Cargando el catálogo de tipologías SNI…</p>'}
 const sel=K.tipo,T=sel&&CAT.tipologias[sel];
 let h=`<div class="f wide"><label for="tsearch">Busca la tipología</label><input id="tsearch" type="search" placeholder="Ej.: jardín infantil, APR, gimnasio, cuartel de bomberos, pavimentación" autocomplete="off"></div>`;
 if(T)h+=`<div class="alert" style="background:var(--okbg);color:var(--ok)">Elegiste <b>${esc(T.nombre)}</b> (${esc(T.sector)} › ${esc(T.sub)}). ${sel==='sar'?'Tiene formulación completa con el formato del preinversional SAR.':'Se formula con la RIS 2026 y '+esc(ENF[T.enfoque].toLowerCase())+'.'}</div>`;
 const s31=typeof PerfilaS31!=='undefined'&&PerfilaS31.es({claves:K});if(s31)h+=`<p class="st">El SAR no aparece: su costo supera las 5.000 UTM y va por el SNI.</p>`;
 h+=`<div id="tlist">`+CAT.sectores.map(S=>{const ids=S.subsectores.flatMap(s=>s.tipologias).filter(id=>!(s31&&id==='sar'));if(!ids.length)return '';return `<details class="tsec"${ids.includes(sel)?' open':''}><summary><b>${esc(S.nombre)}</b> <span class="st">${ids.length} tipologías</span></summary><div class="opt" style="margin-top:8px">${ids.map(id=>{const t=CAT.tipologias[id];return `<button type="button" class="oc${sel===id?' on':''}" data-tipo="${id}" aria-pressed="${sel===id}" data-txt="${esc((t.nombre+' '+t.sub+' '+t.sector).toLowerCase())}"><b>${esc(t.nombre)}</b><span>${esc(t.sub)} · ${esc(ENF[t.enfoque])}${id==='sar'?' · formulación completa':''}</span></button>`}).join('')}</div></details>`}).join('')+`</div>`;
 return h}
function filtrarTipos(q){q=norm(q);document.querySelectorAll('#tlist .oc').forEach(b=>{b.hidden=q&&!norm(b.dataset.txt).includes(q)});document.querySelectorAll('#tlist details').forEach(d=>{const vis=[...d.querySelectorAll('.oc')].some(b=>!b.hidden);d.hidden=!vis;if(q)d.open=vis})}
function elegirTipo(P,id){P.claves.tipo=id;P.tipologia=id;if(id==='sar'){delete P.g}else if(!P.g||P.g.tip!==id){P.g=PerfilaG2.nuevoG(id)}}
function pobUIGen(P){return pobUI(P,'claves').replace('Inscrita del establecimiento','Definida por ti').replace('La ingresas tú (FONASA validada)','La ingresas tú, con respaldo').replace('Población inscrita validada FONASA del área de influencia','Habitantes que atenderá el proyecto. La demanda se calcula con el coeficiente de la tipología').replace('% beneficiario del sistema público','% de la población que usará el servicio').replace('Parte de la población que se atiende en FONASA. Deja 100 si el SAR atiende a todos','Deja 100 si el servicio atiende a toda la población del área')}
function asistGen(P,n,q){const K=P.claves,g=P.g,T=PerfilaG2.tipo(g.tip)||{},u=T.unidad||'usuarios';
 if(n===3)return card('3. Preguntas clave',`<div class="grid">
  ${q('comuna','¿En qué comuna? *',{list:'dl-com',ph:'Escribe y elige de la lista'})}${q('region','Región',{sel:[['','Se completa con la comuna']].concat(REGIONES.map(r=>[r,r]))})}
  ${q('institucion','¿Qué institución postula? *',{list:'dl-inst',ph:'Ej.: Municipalidad de …'})}${F('g.lugar','¿Dónde o en qué establecimiento? ',{ph:'Ej.: Escuela Los Aromos, sector El Bosque'})}
  ${F('g.etapa','¿A qué etapa postula?',{sel:PerfilaG2.ETAPAS.filter(([k])=>!T.etapas||!T.etapas.length||T.etapas.includes(k)||k==='perfil')})}
  ${F('g.ofertaActual','Capacidad actual ('+u+' al año)',{n:'',h:'0 si hoy no existe el servicio'})}
  ${pobUIGen(P)}</div>${dl('dl-com',COMUNAS.map(c=>c[0]))}${dl('dl-inst',sugInst({meta:{comuna:K.comuna,region:K.region}}))}`,'Los campos con * son obligatorios para seguir.');
 if(n===4)return card('4. Terreno',`<div class="grid">${q('terreno','¿Dónde se construye?',{sel:[['propio','En terreno propio'],['concesion','En terreno en concesión o comodato'],['compra','En un terreno que hay que comprar'],['bnup','En un bien nacional de uso público']]})}${q('direccion','Dirección o ubicación *',{ph:'Calle y número, o sector'})}${q('rol','Rol de avalúo')}${q('supTerreno','Superficie del terreno',{n:'m²'})}${q('valorTerreno','Valor del terreno (si se compra)',{n:'$'})}</div>`,'Va en el capítulo 8.3 del documento.');
 if(n===5)return card('5. ¿Qué problemas tiene hoy la situación actual?',`<div class="chips">${Object.entries(PerfilaG2.PROB).map(([k,v])=>`<label><input type="checkbox" data-probg="${k}"${(g.problemas||[]).includes(k)?' checked':''}> ${esc(v.t)}</label>`).join('')}</div>`,'Con ellos se escribe el árbol de problemas (capítulo 5).');
 if(n===6)return card('6. Costos estimados',`<div class="grid">${F('g.invEstimada','Inversión total estimada',{n:'$',h:'Con IVA. Se reparte en obras, equipamiento, equipos y otros, y la puedes ajustar después'})}${F('g.opEstimada','Costo anual de operación y mantención',{n:'$',h:'Personal, consumos y mantención'})}${T.enfoque==='MIX'?F('g.enfoque','Enfoque de evaluación',{sel:[['CE','Costo-eficiencia (VAC, CAE)'],['CB','Costo-beneficio (VAN, TIR)']],h:'La metodología admite ambos según el caso'}):''}</div>`,'Metodología: '+((T.met||[]).map(m=>m.archivo.replace(/\.pdf$/i,'')).join(', ')||'Metodología General')+'. Indicador: '+(T.indicador||'')+'.');
 return ''}
function asistErrGen(P,n){const K=P.claves;
 if(n===3){const f=[];if(!findCom(K.comuna))f.push('la comuna (elígela de la lista)');if(!String(K.institucion||'').trim())f.push('la institución que postula');if((K.alcance||'inscrita')==='inscrita'&&!num(K.pobObj))f.push('la población objetivo');if(K.alcance==='intercomunal'&&!(K.zona||[]).length)f.push('al menos otra comuna del área de influencia');return f.length?'Falta: '+f.join(', ')+'.':''}
 if(n===4&&!String(K.direccion||'').trim())return 'Falta la dirección o ubicación.';
 if(n===5&&!(P.g.problemas||[]).length)return 'Marca al menos un problema.';
 return ''}
function generarGen(P){const K=P.claves,g=P.g,T=PerfilaG2.tipo(g.tip)||{},soloV=!!g.generado;
 Object.assign(P.meta,{comuna:K.comuna||P.meta.comuna,region:K.region||P.meta.region,institucion:K.institucion||P.meta.institucion,fuente:K.fondo||P.meta.fuente});
 if(!P.meta.unidadTecnica&&K.comuna)P.meta.unidadTecnica='SECPLA, Municipalidad de '+K.comuna;
 if(!P.meta.nombre||!soloV)P.meta.nombre=P.meta.nombre||((g.accion?g.accion+' ':g.etapa==='diseno'?'Diseño ':'Construcción ')+T.nombre.split(':')[0].split(' (')[0].replace(/^./,c=>c.toLowerCase())+(g.lugar?' '+g.lugar:'')+', '+(K.comuna||'')).replace(/^./,c=>c.toUpperCase());
 g.pobObj=num(K.pobObj)||g.pobObj;g.pobRef=num(K.pobArea)||num(K.pobObj)||g.pobRef;
 {const cr=crecReg(K.region||P.meta.region||'');if(cr)g.crec=cr[1]}
 if(!String(P.diag.influencia||'').trim())P.diag.influencia=K.alcance==='intercomunal'?'El área de influencia es intercomunal y comprende las comunas de '+(K.zonaPob||[]).map(r=>r[0]).join(', ')+'.':K.alcance==='regional'?'El área de influencia es regional.':K.alcance==='comunal'?'El área de influencia corresponde a toda la comuna de '+K.comuna+'.':'';
 g.terreno=g.terreno||[K.terreno==='compra'?'El proyecto requiere la compra de un terreno':K.terreno==='concesion'?'El proyecto se emplaza en un terreno en concesión o comodato':K.terreno==='bnup'?'El proyecto se emplaza en un bien nacional de uso público':'El proyecto se emplaza en un terreno propio de la institución',K.direccion?'ubicado en '+K.direccion:'',K.rol?'rol de avalúo '+K.rol:'',num(K.supTerreno)?'con una superficie de '+fmt(num(K.supTerreno))+' m²':''].filter(Boolean).join(', ')+'.';
 if(K.terreno==='compra'&&num(K.valorTerreno))g.alts.forEach(a=>{if(!num(a.ter))a.ter=num(K.valorTerreno)});
 PerfilaG2.generar(P,soloV);
 if(P.meta.comuna)autoComuna(P,P.meta.comuna);
 K.generado=true;P.paso=Math.max(pasoDe(P),1);touch();renderLista();location.hash='#p/'+cur+'/0'}
function secGen(i,P,C){const g=P.g,T=C.T||{},u=T.unidad||'usuarios';
 switch(i){
 case 0:return card('Datos de la iniciativa',`<div class="grid">${F('meta.nombre','Nombre de la iniciativa',{wide:1,h:'Como aparecerá en el BIP: acción + objeto + localización'})}${F('meta.idi','Código IDI (BIP)',{h:'Déjalo vacío si aún no tiene'})}${F('g.etapa','Etapa',{sel:PerfilaG2.ETAPAS})}${F('meta.comuna','Comuna',{list:'dl-com',ph:'Escribe y elige de la lista'})}${F('meta.region','Región',{sel:[['','Elige una región']].concat(REGIONES.map(r=>[r,r]))})}${F('meta.institucion','Institución responsable',{list:'dl-inst'})}${F('meta.unidadTecnica','Unidad técnica',{list:'dl-ut'})}${F('meta.fuente','Fuente de financiamiento',{selg:FUENTES})}${F('meta.fecha','Fecha del estudio',{h:'Ej.: Enero 2027'})}</div>${dl('dl-com',comList(P))}${dl('dl-inst',sugInst(P))}${dl('dl-ut',sugUT(P))}`,`Tipología: ${T.sector||''} › ${T.sub||''} › ${T.nombre||''}. ${ENF[g.enfoque]||''}, indicador ${T.indicador||''}.`)+fichaTipo(T,true);
 case 1:return card('2. Presentación',`<div class="grid">${F('textos.politica','Política sectorial',{area:1,rows:8,h:'Se completa con las orientaciones de la RIS 2026; agrega PLADECO y Estrategia Regional'})}${F('textos.alcance','Alcance de la iniciativa',{area:1,rows:4})}</div>`)+card('3. Objetivos',`<div class="grid">${F('objetivos.general','Objetivo general',{area:1,rows:2})}${F('objetivos.especificos','Objetivos específicos',{area:1,rows:6,h:'Uno por línea'})}</div>`);
 case 2:return resumenDC(P)+card('6.1 Área de influencia',`<div class="grid">${F('diag.influencia','Área de estudio e influencia',{area:1,rows:5,h:'Sectores, localidades o comunas que atiende el proyecto, y por qué'})}</div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px"><button class="btn sm sec" type="button" id="inflcalc">Escribir el fundamento con los datos</button><span class="st">Sin IA: usa las zonas del mapa, la población y la comuna.</span></div>`,'Los capítulos 4.1 a 4.7 se escriben solos con la base comunal.');
 case 3:return card('5. Árbol de problemas',`<div class="grid">${F('problema.central','Problema central',{area:1,rows:3})}${F('problema.causas','Causas',{area:1,rows:6,h:'Una por línea'})}${F('problema.efectos','Efectos',{area:1,rows:5,h:'Uno por línea'})}</div>`);
 case 4:return card('6. Población',`<div class="grid">${F('g.pobRef','Población de referencia',{n:'hab.',h:'Habitantes del área de influencia (Censo 2024)'})}${F('g.pobObj','Población objetivo',{n:'hab.'})}${F('g.base','Año base',{n:''})}${F('g.crec','Crecimiento anual',{n:'%'})}</div>`)+
  card('7. Oferta y demanda',`<div class="grid">${F('g.coef',u.replace(/^./,c=>c.toUpperCase())+' por habitante al año',{n:'',h:'Coeficiente de demanda. Valor sugerido por la tipología; ajústalo con datos del sector'})}${F('g.ofertaActual','Capacidad actual',{n:u})}${F('g.ofertaDesc','Oferta actual',{area:1,rows:3,h:'Infraestructura existente, capacidad y estado'})}${F('g.demandaDesc','Método de estimación de la demanda',{area:1,rows:3})}</div><div class="kp" id="live-gen" style="margin-top:12px"></div>`);
 case 5:{const cb=g.enfoque==='CB';
  return card('8. Situación base y terreno',`<div class="grid">${T.enfoque==='MIX'?F('g.enfoque','Enfoque de evaluación',{sel:[['CE','Costo-eficiencia (VAC, CAE)'],['CB','Costo-beneficio (VAN, TIR)']]}):''}${F('g.situacionBase','Situación base optimizada',{area:1,rows:3})}${F('g.terreno','Localización y terreno',{area:1,rows:3})}</div>`)+
  g.alts.map((a,j)=>card('Alternativa '+(j+1)+(a.nombre?': '+a.nombre:''),`<div class="grid">${F(`g.alts.${j}.nombre`,'Nombre corto')}${F(`g.alts.${j}.desc`,'Descripción',{wide:1})}${F(`g.alts.${j}.obra`,'Obras civiles (incluye diseño e ITO)',{n:'$'})}${F(`g.alts.${j}.eqm`,'Equipamiento',{n:'$'})}${F(`g.alts.${j}.eq`,'Equipos y vehículos',{n:'$'})}${F(`g.alts.${j}.otros`,'Gastos administrativos y otros',{n:'$'})}${F(`g.alts.${j}.ter`,'Terreno',{n:'$',h:'Solo si se compra'})}${F(`g.alts.${j}.pers`,'Personal anual',{n:'$'})}${F(`g.alts.${j}.bys`,'Bienes y servicios anuales',{n:'$'})}${F(`g.alts.${j}.mant`,'Mantención anual',{n:'$'})}${cb?F(`g.alts.${j}.ben`,'Beneficios sociales del año 1',{n:'$',h:'Ahorros de costos, tiempo u otros beneficios valorados según la metodología'}):''}</div>`,'Valores de mercado con IVA; el cálculo los lleva a precios sociales 2026.')).join('')+`<div class="kp" id="live-gen"></div>`+card('Fundamento de la elección entre alternativas',`<div class="grid">${F('g.altJust','¿Por qué se elige esta alternativa?',{area:1,rows:12,h:'El SNI pide justificarla: diferencias técnicas, VAC y CAE (o VAN), costos de operación, vida útil y valor residual. Puedes escribirla tú o generarla con las cifras de arriba.'})}</div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px"><button class="btn sm sec" type="button" data-altcalc="g.altJust">Escribir con las cifras calculadas</button><span class="st">Sin IA: no usa agentes ni saldo.</span></div>`)}
 case 6:return card('10.2 Carta Gantt',TB('gantt',[{t:'Actividad',w:260},{t:'Mes inicio',n:1},{t:'Mes término',n:1}])+`<button type="button" class="btn sec sm" data-add="gantt" style="margin-top:10px">+ Agregar actividad</button>`);
 case 7:{
  return card('11. Operación',`<div class="grid">${F('g.gestion','Modelo de gestión',{area:1,rows:3,h:'Quién opera, horarios, dotación y tarifas si corresponde'})}${F('g.finOp','Financiamiento de la operación',{area:1,rows:3,h:'Institución que se compromete y documento que lo respalda'})}</div>`)+
  card('Antecedentes RIS 2026 que se adjuntan · etapa de '+PerfilaG2.etapaNom(g.etapa).toLowerCase(),docsTabla(P),`Fuente: ${(T.ris||[]).join(', ')}. No van en el preinversional: se entregan aparte y quedan en la hoja de revisión interna. Cambia la etapa en Identificación.`)}
 case 8:return revisionGen(P,C);
 }}
function revisionGen(P,C){const O=PerfilaG2.observaciones(P,C),errs=O.filter(o=>o.nivel==='error').length,A=C.alts[C.best],g=P.g;
 const caps=SECS.slice(0,-1).map((S,i)=>{const os=O.filter(o=>S.caps.includes(o.cap)),lv=os.some(o=>o.nivel==='error')?'error':os.length?'aviso':'ok';return `<tr><td>${i+1}</td><td><a href="#p/${cur}/${i}" style="color:var(--pri)">${esc(S.t)}</a></td><td>${esc(S.d)}</td><td><span class="tag ${lv}">${lv==='ok'?'Listo':lv==='error'?'Falta información':'Con observaciones'}</span></td></tr>`}).join('');
 const s31=typeof PerfilaS31!=='undefined'&&PerfilaS31.es(P)?(()=>{const C3=PerfilaS31.calc(P),R=C3.R;return card('Tramitación como proyecto menor a 5.000 UTM',`<p class="st" style="margin:0 0 8px">${C3.admisible?'Calza en la modalidad':'<b style="color:var(--bad)">Revisa la admisibilidad en el paso 1</b>'} · ${C3.monto?(Math.round(C3.utmMonto*10)/10).toLocaleString('es-CL')+' UTM de 5.000':'sin costo todavía'} · ${esc(R.nombre)}${R.plazoObs?' · '+R.plazoObs+' días corridos para responder observaciones':''}</p><ol style="margin:0;padding-left:20px">${PerfilaS31.RUTA.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`)})():'';
 return `<div class="kp">${kpGen(P,C)}</div>`+
 dlCard(errs)+s31+orqCard(P)+agCard(P)+obsCard(O)+
 card('Estado por paso',`<div class="scroll"><table><thead><tr><th>Paso</th><th>Sección</th><th>Capítulos del documento</th><th>Estado</th></tr></thead><tbody>${caps}</tbody></table></div>`)+
 `<div class="row"><button class="btn ghost sm" type="button" id="borrar">Eliminar esta postulación</button></div>`}
function kpGen(P,C){const A=C.alts[C.best],an=P.g.alts[C.best],T=C.T||{},u=T.unidad||'usuarios';
 return `<div><span class="sub">Demanda año 1</span><b>${fmt(C.dem1)}</b><span class="sub">${esc(u)}</span></div><div><span class="sub">Déficit año 1</span><b>${fmt(C.def1)}</b><span class="sub">oferta ${fmt(C.of)}</span></div>`+
 (A&&A.invM?(C.cb?`<div><span class="sub">VAN social ${esc(an.nombre)}</span><b>$${fmt(A.van)}</b><span class="sub">TIR ${A.tir==null?'–':(A.tir*100).toFixed(1).replace('.',',')+'%'}</span></div>`:`<div><span class="sub">${esc(T.indicador||'CAE por unidad')} · ${esc(an.nombre)}</span><b>$${fmt(A.ind)}</b><span class="sub">CAE $${fmt(A.cae)}</span></div>`)+`<div><span class="sub">Inversión</span><b>$${fmt(A.invM)}</b><span class="sub">precios de mercado</span></div>`:'<div><span class="sub">Evaluación</span><b>–</b><span class="sub">ingresa la inversión</span></div>')}
function liveGen(P){const C=PerfilaG2.calc(P);document.querySelectorAll('#live-gen').forEach(el=>el.innerHTML=kpGen(P,C))}
function fichaTipo(T,compacta){if(!T)return '';const R=(T.ris||[]).map(f=>CAT&&CAT.ris[f]).filter(Boolean);
 return card(compacta?'Ficha de la tipología':'Metodología y requisitos de información sectorial',`<div class="kp"><div><span class="sub">Sector</span><b style="font-size:16px">${esc(T.sector)}</b><span class="sub">${esc(T.sub)}</span></div><div><span class="sub">Enfoque</span><b style="font-size:16px">${esc(ENF[T.enfoque])}</b><span class="sub">horizonte ${T.horizonte} años</span></div><div><span class="sub">Indicador</span><b style="font-size:16px">${esc(T.indicador)}</b><span class="sub">${esc(T.criterio||'')}</span></div></div>
 ${(T.claves||[]).length?`<h4 style="margin:14px 0 6px">Claves del formulador</h4><ul>${T.claves.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>`:''}
 <h4 style="margin:14px 0 6px">Documentos</h4><ul>${R.map(r=>`<li>RIS: ${esc(r.archivo)} (${r.paginas} págs.)</li>`).join('')}${(T.met||[]).map(m=>`<li>Metodología: ${esc(m.archivo)}${m.paginas?' ('+m.paginas+' págs.)':''}</li>`).join('')}</ul>
 ${compacta?'':R.map(r=>`${r.alcance?`<h4 style="margin:14px 0 6px">Alcance</h4><p class="st">${esc(r.alcance)}</p>`:''}${r.etapas.map(e=>`<details style="margin-top:8px"><summary style="cursor:pointer;color:var(--pri)"><b>${esc(PerfilaG2.etapaNom(e.etapa))}</b>: ${esc(e.titulo)} (${e.items.length} antecedentes)</summary>${e.nota?`<p class="st">${esc(e.nota.slice(0,600))}</p>`:''}<div class="scroll"><table><thead><tr><th>Antecedente requerido</th><th>Observación</th></tr></thead><tbody>${e.items.map(it=>`<tr><td>${esc(it.req)}</td><td class="st" style="white-space:pre-line">${esc(it.obs||'')}</td></tr>`).join('')}</tbody></table></div></details>`).join('')}`).join('')}`,compacta?'':'Fuente: '+R.map(r=>r.archivo).join(', ')+' (MDSF, SNI 2026).')}
let catQ='';
function renderCatalogoSNI(id){
 if(!CAT){$('main').innerHTML='<p class="st">Cargando el catálogo…</p>';catReady.then(()=>{if(location.hash.startsWith('#catalogo'))renderCatalogo(id)});return}
 if(id&&CAT.tipologias[id]){const T=CAT.tipologias[id];
  $('main').innerHTML=`<div class="top"><div><p class="sub"><a href="#catalogo" style="color:var(--pri)">← Catálogo SNI</a></p><h1>${esc(T.nombre)}</h1><p class="sub">${esc(T.sector)} › ${esc(T.sub)}</p></div><button class="btn" type="button" data-newtip="${id}">Formular esta iniciativa →</button></div>`+fichaTipo(T,false);return}
 const nT=Object.keys(CAT.tipologias).length,nR=Object.keys(CAT.ris).length;
 $('main').innerHTML=`<div class="top"><div><h1>Catálogo de iniciativas SNI</h1><p class="sub">${nT} tipologías de ${CAT.sectores.length} sectores, con ${nR} RIS 2026 y las metodologías sectoriales del MDSF.</p></div></div>
 <div class="card"><label for="csearch" style="font-weight:600">Buscar</label><input id="csearch" type="search" value="${esc(catQ)}" placeholder="Ej.: escuela, agua potable, gimnasio, ciclovía" style="width:100%;margin-top:6px;border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px" autocomplete="off"></div><div id="clist"></div>`;
 listaCat()}
function listaCat(){const q=norm(catQ);const el=$('clist');if(!el)return;
 el.innerHTML=CAT.sectores.map(S=>{const rows=S.subsectores.flatMap(s=>s.tipologias.map(id=>CAT.tipologias[id])).filter(t=>!q||norm(t.nombre+' '+t.sub+' '+S.nombre+' '+t.indicador).includes(q));if(!rows.length)return '';
  return card(S.nombre,`<div class="scroll"><table><thead><tr><th>Tipología</th><th>Subsector</th><th>Enfoque e indicador</th><th>Etapas RIS</th></tr></thead><tbody>${rows.map(t=>`<tr><td><a href="#catalogo/${t.id}" style="color:var(--pri)">${esc(t.nombre)}</a></td><td>${esc(t.sub)}</td><td>${esc(ENF[t.enfoque])}<br><span class="st">${esc(t.indicador)}</span></td><td class="st">${(t.etapas||[]).map(e=>PerfilaG2.etapaNom(e)).join(', ')||'NIP genéricas'}</td></tr>`).join('')}</tbody></table></div>`)}).join('')||'<p class="st">Sin resultados.</p>'}
document.addEventListener('input',e=>{const el=e.target;
 if(el.id==='tsearch'){filtrarTipos(el.value);return}
 if(el.id==='csearch'){catQ=el.value;listaCat();return}
 if(cur&&projs[cur]&&projs[cur].g&&el.dataset.k&&/^g\./.test(el.dataset.k))liveGen(projs[cur]);
});
document.addEventListener('change',e=>{const el=e.target;if(!cur||!projs[cur])return;const P=projs[cur];
 if(el.dataset.probg){const g=P.g;g.problemas=(g.problemas||[]).filter(x=>x!==el.dataset.probg);if(el.checked)g.problemas.push(el.dataset.probg);touch();return}
 if(el.dataset.ris){P.g.ris[el.dataset.ris]=el.value;touch();return}
 if(el.dataset.k==='g.etapa'||el.dataset.k==='g.enfoque'){touch();pintaSec($('sec'))}
});
document.addEventListener('click',e=>{const t=e.target.closest('[data-newtip]');if(!t)return;const id=t.dataset.newtip;nuevoProyecto('blanco',id)});
