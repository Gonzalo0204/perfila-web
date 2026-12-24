window.__correr=function(nombre,P,max){ // no guarda nada: ni en la cuenta ni en el navegador
 DB=null;window.lsSave=()=>{};window.queueSave=()=>{};clearTimeout(saveT);
 const L=[],real=window.__real||(window.__real=SAMPLE);
 SAMPLE=async(p,o)=>{if(L.length>=(max||30))throw new Error('tope de llamadas de la prueba');const r={tarea:(o||{}).tarea||'',in:p.length,t0:Date.now()};L.push(r);try{const x=await real(p,o);r.out=x.text.length;r.ms=Date.now()-r.t0;return x}catch(e){r.err=String(e.message||e);r.ms=Date.now()-r.t0;throw e}};
 const id='prueba_'+nombre;projs[id]=P;cur=id;useP(P);
 window.__R={nombre,estado:'corriendo',L};
 orqRun(P,m=>{window.__R.msg=m}).then(rep=>{Object.assign(window.__R,{estado:rep?'listo':'fallo',rep});}).catch(e=>{window.__R.estado='error '+e.message});return 'partió'};
