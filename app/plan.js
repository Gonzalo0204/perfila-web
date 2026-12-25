/* Perfila · límites por plan en la app (window.PerfilaPlan). Solo en la web, con cuenta.
   La regla vive en supabase/planes.sql y la aplica el servidor (api/claude.js); aquí solo se identifica el proyecto, se avisa antes
   de empezar y se muestra el cupo. Los valores (cupo, vías, días) nunca se escriben aquí: vienen de mi_cuenta().
   Usa en ejecución los globales del script principal (projs, cur, viaV, VNOM). */
(function(root){
if(!root.PERFILA_WEB)return;
const cta=()=>root.PERFILA_CUENTA||{};
const fecha=f=>{const [a,m,d]=String(f).split('-');return `${d}-${m}-${a}`};
const pl=(n,a,b)=>+n===1?a:b;
const nomVia=v=>(typeof VNOM!=='undefined'&&VNOM[v])||v;
const h=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Identificador del proyecto: el que está guardado con este objeto; si no se indica, el que está abierto.
function idDe(P){if(typeof projs==='undefined')return '';if(P)for(const k in projs)if(projs[k]===P)return k;return (typeof cur!=='undefined'&&cur)||''}
function datos(P){const id=idDe(P),p=P||(id&&projs[id]);let via='';try{if(p&&typeof viaV==='function')via=viaV(p)||''}catch(e){}return {proyecto:id,via}}
const ia=(sample,P)=>(prompt,o)=>sample(prompt,Object.assign({},o,{P}));

async function refresca(){const sb=root.PERFILA_SB;if(!sb)return;try{const {data}=await sb.rpc('mi_cuenta');if(data){root.PERFILA_CUENTA=data;pinta()}}catch(e){}}
let tR=0;const usado=()=>{clearTimeout(tR);tR=setTimeout(refresca,3000)};
// Motivo por el que la IA no se puede usar en este proyecto, o '' si se puede. Si no hay respuesta, decide el servidor.
async function motivo(P){const sb=root.PERFILA_SB;if(!sb)return '';const d=datos(P);
 try{const {data,error}=await sb.rpc('revisar_ia',{p_proyecto:d.proyecto,p_via:d.via});if(error||!data||data==='ok')return '';await refresca();return MOT.includes(data)?data:''}catch(e){return ''}}
const MOT=['cupo','via','vencido'];

const total=c=>(+c.cupo||0)+(+c.extras||0),usados=c=>(+c.usados||0)+(+c.extras_usados||0);
const cuenta=c=>`${usados(c)} de ${total(c)} ${pl(total(c),'preinversional','preinversionales')} con IA${c.periodo==='total'?'':' este mes'}`;
function cuerpo(m,P){const c=cta(),nom=h(c.nombre||'');
 const sigue='<p>El modo manual no tiene límite: puedes completar los textos tú y descargar el Word y las planillas sin IA.</p>';
 if(m==='vencido')return `<h2>${c.plan==='prueba'?'Tu prueba gratis terminó':'Tu plan venció'}</h2><p>${c.vence?`Venció el ${h(fecha(c.vence))}. `:''}Tus proyectos siguen guardados. Para volver a usar la IA, ${c.plan==='prueba'?'elige un plan':'renueva tu plan'}.</p>${sigue}`;
 if(m==='via')return `<h2>Tu plan no incluye la IA para ${h(nomVia(datos(P).via))}</h2><p>El plan ${nom} usa la IA en ${h((c.vias||[]).map(nomVia).join(', ').replace(/, ([^,]*)$/,' y $1'))}. Para usarla en esta línea necesitas un plan con todas las vías.</p>${sigue}`;
 return `<h2>Ya usaste los preinversionales con IA de tu plan</h2><p>Plan ${nom}: ${h(cuenta(c))}. Puedes seguir usando la IA en los proyectos que ya empezaste. Cada uno incluye 100 usos de IA, unas 7 redacciones completas.</p><p>${c.periodo==='total'?'Para empezar otro con IA, elige un plan.':'El cupo se renueva el primer día del mes. También puedes sumar uno adicional o cambiar de plan.'}</p>${sigue}`}
const boton=()=>'<a class="btn sec" href="/#planes" target="_blank" rel="noopener">Ver planes</a>';
// Aviso cuando el servidor rechaza una llamada a mitad de camino: una sola ventana, aunque se rechacen varias a la vez.
let avisando=false;
async function avisa(m,P){if(avisando||!MOT.includes(m)||document.querySelector('dialog.prev')||typeof preguntaPrevia!=='function')return;avisando=true;
 try{await refresca();if(!document.querySelector('dialog.prev'))await preguntaPrevia(cuerpo(m,P),boton()+'<button type="button" class="btn ghost" data-prev="no">Cerrar</button>')}finally{avisando=false}}

function tarjeta(){const c=cta();if(!c.limites)return '';const n=usados(c),t=total(c),q=t?Math.min(100,Math.round(100*n/t)):100;
 return `<div class="card" id="miplan" style="margin-top:18px;display:grid;gap:10px;padding:20px"><b>Plan ${h(c.nombre)}${c.equipo?' (equipo)':''}</b><p style="margin:0">${h(cuenta(c))}</p><div role="img" aria-label="${q} % del cupo usado" style="height:8px;border-radius:4px;background:var(--bg-app);border:1px solid var(--border-subtle);overflow:hidden"><i style="display:block;height:100%;width:${q}%;background:var(--accent)"></i></div>
<p class="sub" style="margin:0">Un proyecto se cuenta una sola vez, la primera vez que usas la IA en él, e incluye 100 usos. El modo manual no tiene límite.${c.vias?` La IA de tu plan cubre ${h(c.vias.map(nomVia).join(', ').replace(/, ([^,]*)$/,' y $1'))}.`:''}${c.vence?` Vigente hasta el ${h(fecha(c.vence))}.`:''}</p><div>${boton()}</div></div>`}
function pinta(){const c=cta(),me=document.getElementById('me');let el=document.getElementById('plan-l');
 const v=document.getElementById('miplan');if(v){const t=document.createElement('div');t.innerHTML=tarjeta();v.replaceWith(...t.childNodes)}
 if(!me||!c.limites){if(el)el.remove();return}
 if(!el){el=document.createElement('a');el.id='plan-l';el.href='#perfil';el.className='planl';me.parentNode.insertBefore(el,me)}
 el.title='Ver mi plan';el.innerHTML=`<b>Plan ${h(c.nombre)}</b><span>${h(cuenta(c))}</span>`}
document.addEventListener('perfila-cuenta',()=>{pinta();if(location.hash==='#perfil'&&!document.getElementById('miplan')&&typeof route==='function'&&cta().limites)route()});
root.PerfilaPlan={datos,ia,motivo,cuerpo,boton,avisa,usado,tarjeta,refresca};
})(window);
