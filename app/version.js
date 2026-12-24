/* Perfila · aviso de versión nueva (window.PerfilaVer).
   Una pestaña abierta sigue con el programa que cargó, aunque Perfila ya se haya actualizado: lo que se genera ahí sale con errores que ya están corregidos.
   Compara la versión de esta pestaña con la publicada, muestra un aviso para recargar y evita gastar créditos de IA con una versión antigua. */
(function(root){
const LEE=/version\.js\?v=([\w.-]+)/;
const mia=((document.currentScript&&document.currentScript.src.match(LEE))||[])[1]||'';
let ult=0,nueva='';
async function mira(){if(!mia||!/^https?:$/.test(location.protocol))return false;ult=Date.now();
 try{const r=await fetch('index.html?ver='+ult,{cache:'no-store'});if(!r.ok)return !!nueva;const v=((await r.text()).match(LEE)||[])[1]||'';nueva=v&&v!==mia?v:''}catch(e){}
 pinta();return !!nueva}
function pinta(){let b=document.getElementById('vernueva');if(!nueva){if(b)b.remove();return}if(b)return;
 b=document.createElement('div');b.id='vernueva';b.setAttribute('role','alert');b.innerHTML='<span><b>Hay una versión nueva de Perfila.</b> Recarga para trabajar con las últimas correcciones. Tu proyecto queda guardado.</span><button type="button" class="btn sm" data-verrec="1">Guardar y recargar</button>';document.body.appendChild(b)}
// Guarda lo pendiente (el guardado normal espera unos milisegundos) y recién entonces recarga.
async function recarga(){try{if(typeof cur!=='undefined'&&cur&&projs[cur])queueSave(cur,projs[cur]);else if(typeof lsSave==='function')lsSave();if(typeof saving!=='undefined')await Promise.race([saving,new Promise(r=>setTimeout(r,5000))])}catch(e){}location.reload()}
// Antes de usar IA: con la versión antigua no se empieza. A mitad de una redacción no se corta, porque solo se vuelve a mirar pasados 20 minutos.
const frena=async ya=>(ya||Date.now()-ult>12e5)?mira():!!nueva&&!!ya;
const TXT='Hay una versión nueva de Perfila. Recarga la página antes de usar la IA, para no gastar créditos con la versión anterior.';
document.addEventListener('click',e=>{if(e.target.closest('[data-verrec]'))recarga()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-ult>6e4)mira()});
setInterval(()=>{if(!document.hidden)mira()},6e5);setTimeout(mira,4000);
root.PerfilaVer={mia,mira,frena,recarga,TXT};
})(window);
