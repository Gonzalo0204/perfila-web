// Panel de administrador de Perfila web (solo cuentas marcadas en la tabla admins de Supabase).
// Aparece como "Usuarios" en el menú; lista cuentas, plan, estado, uso de IA y permite activar, suspender o cambiar el plan.
(function () {
  if (!window.PERFILA_WEB) return;
  const PLANES = [['prueba', 'Prueba'], ['basico', 'Básico'], ['profesional', 'Profesional'], ['municipal', 'Municipal'], ['administrador', 'Administrador']];
  const PRECIO = { in: 4, out: 20 }; // US$ por millón de tokens (claude-opus-5-5)
  let datos = null, filtro = '', cargando = false, msg = '';
  const e = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n = (x) => Math.round(+x || 0).toLocaleString('es-CL');
  const usd = (i, o) => (((+i || 0) * PRECIO.in + (+o || 0) * PRECIO.out) / 1e6);
  const f = (t) => (t ? new Date(t).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' }) : '–');
  const hace = (t) => { if (!t) return 'Nunca'; const d = Math.floor((Date.now() - new Date(t)) / 864e5); return d <= 0 ? 'Hoy' : d === 1 ? 'Ayer' : 'Hace ' + d + ' días'; };
  const hoy = () => new Date().toISOString().slice(0, 10);
  const vencido = (u) => u.vence && u.vence < hoy();
  const estadoDe = (u) => (u.estado === 'suspendido' ? ['Suspendida', 'error'] : vencido(u) ? ['Vencida', 'aviso'] : ['Activa', 'ok']);

  function nav() {
    if (document.getElementById('nav-usr')) return;
    const ref = document.getElementById('nav-adm') || document.querySelector('.navl');
    if (!ref) return;
    const a = document.createElement('a'); a.className = 'navl'; a.href = '#usuarios'; a.id = 'nav-usr';
    a.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.7c2 .6 3.2 2.4 3.5 5.3"/></svg>Usuarios';
    ref.parentNode.insertBefore(a, ref.nextSibling);
  }
  function marcar() { const a = document.getElementById('nav-usr'); if (a) a.classList.toggle('on', location.hash === '#usuarios'); }

  async function cargar() {
    cargando = true; pintar();
    const { data, error } = await window.PERFILA_SB.rpc('admin_usuarios');
    cargando = false; datos = error ? [] : data || []; msg = error ? 'No se pudo leer la lista de usuarios: ' + error.message : '';
    pintar();
  }

  function pintar() {
    const main = document.getElementById('main'); if (!main || location.hash !== '#usuarios') return;
    const L = (datos || []).filter((u) => !filtro || [u.nombre, u.email, u.institucion, u.region, u.plan].join(' ').toLowerCase().includes(filtro));
    const T = datos || [], d7 = Date.now() - 7 * 864e5;
    const act7 = T.filter((u) => u.ultimo_ingreso && new Date(u.ultimo_ingreso) > d7).length;
    const bloq = T.filter((u) => u.estado === 'suspendido' || vencido(u)).length;
    const ll30 = T.reduce((a, u) => a + (+u.llamadas_30d || 0), 0), c30 = T.reduce((a, u) => a + usd(u.tok_in_30d, u.tok_out_30d), 0);
    const kp = `<div class="kp"><div><span class="sub">Usuarios registrados</span><b>${T.length}</b><span class="sub">${T.filter((u) => !u.confirmado).length} sin confirmar el correo</span></div>
<div><span class="sub">Activos en 7 días</span><b>${act7}</b><span class="sub">ingresaron a Perfila</span></div>
<div><span class="sub">Suspendidas o vencidas</span><b>${bloq}</b><span class="sub">sin acceso a los agentes</span></div>
<div><span class="sub">Uso de IA en 30 días</span><b>${n(ll30)}</b><span class="sub">llamadas · ≈ US$ ${c30.toFixed(2).replace('.', ',')}</span></div></div>`;
    const fila = (u) => {
      const [et, ec] = estadoDe(u), id = e(u.user_id), yo = u.es_admin;
      return `<tr data-u="${id}"><td><b>${e(u.nombre || '(sin nombre)')}</b>${yo ? ' <span class="tag">Admin</span>' : ''}<br><span class="st">${e(u.email)}</span></td>
<td>${e(u.institucion || '–')}${u.region ? `<br><span class="st">${e(u.region)}</span>` : ''}</td>
<td style="white-space:nowrap">${f(u.registro)}<br><span class="st">Último ingreso: ${hace(u.ultimo_ingreso)}</span></td>
<td class="n">${n(u.proyectos)}${u.ultimo_proyecto ? `<br><span class="st">${hace(+u.ultimo_proyecto)}</span>` : ''}</td>
<td class="n" style="white-space:nowrap">${n(u.llamadas_hoy)} hoy<br><span class="st">${n(u.llamadas_30d)} en 30 días<br>≈ US$ ${usd(u.tok_in_30d, u.tok_out_30d).toFixed(2).replace('.', ',')}</span></td>
<td><select data-a="plan" style="min-width:120px;width:auto" aria-label="Plan de ${e(u.email)}">${PLANES.map(([k, t]) => `<option value="${k}"${k === u.plan ? ' selected' : ''}>${t}</option>`).join('')}${PLANES.some(([k]) => k === u.plan) ? '' : `<option selected value="${e(u.plan)}">${e(u.plan)}</option>`}</select></td>
<td><input type="date" data-a="vence" style="width:auto;min-width:140px" value="${e(u.vence || '')}" aria-label="Vencimiento de ${e(u.email)}"></td>
<td><span class="tag ${ec}">${et}</span><div style="margin-top:6px;display:flex;flex-direction:column;gap:6px;align-items:flex-start"><button class="btn sm" type="button" data-adm="guardar">Guardar</button> ${yo ? '' : u.estado === 'suspendido' ? '<button class="btn sm sec" type="button" data-adm="activar">Activar</button>' : '<button class="btn sm sec" type="button" data-adm="suspender" style="color:#b42318">Suspender</button>'}</div></td></tr>`;
    };
    const tabla = cargando && !datos ? '<p class="st">Cargando usuarios…</p>' : msg ? `<p style="color:#b42318">${e(msg)}</p>` :
      `<div class="scroll"><table style="min-width:1000px"><thead><tr><th>Usuario</th><th>Institución</th><th>Registro</th><th class="n">Proyectos</th><th class="n">Uso de IA</th><th>Plan</th><th>Vence</th><th>Estado</th></tr></thead><tbody>${L.map(fila).join('') || '<tr><td colspan="8" class="st">Sin resultados</td></tr>'}</tbody></table></div>`;
    const foco = document.activeElement && document.activeElement.id === 'adm-q';
    main.innerHTML = `<div class="shd"><div><div class="st">Administración</div><h2>Usuarios</h2></div><div class="row" style="gap:8px"><input id="adm-q" type="search" placeholder="Buscar por nombre, correo o institución" value="${e(filtro)}" style="width:300px"><button class="btn sec sm" type="button" data-adm="recargar">${cargando ? 'Actualizando…' : 'Actualizar'}</button></div></div>${kp}
<section class="card"><h2>Cuentas</h2><p class="sub">Suspender corta el acceso a la app y a los agentes; los proyectos quedan guardados. Una cuenta con fecha de vencimiento pasada no puede usar los agentes hasta que la renueves. El costo es aproximado (tokens × precio de Claude Opus 5.5).</p>${tabla}</section>`;
    if (foco) { const q = document.getElementById('adm-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }

  async function guardar(tr, estado) {
    const u = (datos || []).find((x) => x.user_id === tr.dataset.u); if (!u) return;
    const plan = tr.querySelector('[data-a="plan"]').value, vence = tr.querySelector('[data-a="vence"]').value || null;
    tr.querySelectorAll('button').forEach((b) => (b.disabled = true));
    const { error } = await window.PERFILA_SB.rpc('admin_cambiar', { uid: u.user_id, n_plan: plan, n_estado: estado || u.estado, n_vence: vence, n_nota: u.nota || null });
    if (error) { msg = 'No se pudo guardar: ' + error.message; pintar(); msg = ''; return; }
    Object.assign(u, { plan, vence, estado: estado || u.estado }); pintar();
  }

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-adm]'); if (!b) return;
    const a = b.dataset.adm;
    if (a === 'recargar') return cargar();
    const tr = b.closest('tr[data-u]'); if (!tr) return;
    if (a === 'guardar') guardar(tr);
    else if (a === 'activar') guardar(tr, 'activo');
    else if (a === 'suspender') {
      if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = '¿Confirmas?'; setTimeout(() => { if (b.isConnected) { b.dataset.ok = ''; b.textContent = 'Suspender'; } }, 4000); return; }
      guardar(tr, 'suspendido');
    }
  });
  document.addEventListener('input', (ev) => { if (ev.target.id === 'adm-q') { filtro = ev.target.value.trim().toLowerCase(); pintar(); } });

  function enganchar() {
    if (window.__admRoute || typeof window.route !== 'function') return;
    const r0 = window.route; window.__admRoute = true;
    window.route = function () {
      if (location.hash === '#usuarios' && window.PERFILA_CUENTA && window.PERFILA_CUENTA.admin) {
        r0.call(this); // deja que la app ordene menú y sesión; luego dibuja el panel
        if (location.hash === '#usuarios') { const ni = document.getElementById('nav-inicio'); if (ni) ni.classList.remove('on'); pintar(); if (!datos && !cargando) cargar(); }
        marcar(); return;
      }
      r0.apply(this, arguments); marcar();
    };
    window.addEventListener('hashchange', marcar);
  }
  function activar(c) {
    if (!c || !c.admin) return;
    const intenta = () => { if (typeof window.route !== 'function' || !document.getElementById('main')) return setTimeout(intenta, 300); nav(); enganchar(); marcar(); if (location.hash === '#usuarios') window.route(); };
    intenta();
  }
  document.addEventListener('perfila-cuenta', (ev) => activar(ev.detail));
  if (window.PERFILA_CUENTA) activar(window.PERFILA_CUENTA);
})();
