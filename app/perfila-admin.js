// Panel de administrador de Perfila web (solo cuentas marcadas en la tabla admins de Supabase).
// Aparece como "Usuarios" en el menú; lista cuentas, plan, estado, uso de IA y permite activar, suspender o cambiar el plan.
(function () {
  if (!window.PERFILA_WEB) return;
  const PLANES = [['prueba', 'Prueba'], ['basico', 'Inicial'], ['profesional', 'Profesional'], ['municipal', 'Municipal'], ['administrador', 'Administrador']];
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

  // Modo Administrar: selector "Formular | Administrar" arriba del menú; en modo admin el menú y el fondo cambian.
  const PRECIOS = { prueba: ['Gratis, 7 días', '1'], basico: ['$29.990 + IVA', '2'], profesional: ['$49.990 + IVA', '4'], municipal: ['UF 10 + IVA', '25 (5 usuarios)'], administrador: ['—', 'Sin límite'] };
  const VISTAS = { '#usuarios': 'Usuarios', '#adm-ia': 'Uso de IA', '#adm-planes': 'Planes' };
  const esAdm = () => location.hash in VISTAS;
  const ICO = {
    '#usuarios': '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.7c2 .6 3.2 2.4 3.5 5.3"/>',
    '#adm-ia': '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    '#adm-planes': '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/>',
  };
  function nav() {
    if (document.getElementById('adm-modo')) return;
    const side = document.querySelector('aside.side'), brand = side && side.querySelector('.brand');
    if (!brand) return;
    const st = document.createElement('style'); st.textContent = `
.admsw{display:grid;grid-template-columns:1fr 1fr;background:#e2e8f0;border-radius:10px;padding:4px;margin:10px 0 4px}
.admsw a{text-align:center;padding:7px 4px;border-radius:8px;color:#475569;text-decoration:none;font-weight:500;font-size:14px}
.admsw a.on{background:#0f172a;color:#fff;font-weight:600}
.admsw a:focus-visible{outline:2px solid #0369a1;outline-offset:1px}
.side .adm{display:none}
body.madm .side{background:#1e3a5f;border-right-color:#1e3a5f;color:#dbe4f0}
body.madm .side .brand,body.madm .side .brand small,body.madm .side h3.adm{color:#c7d3e3}body.madm #bname{color:#fff}
body.madm .side .adm{display:flex}body.madm .side h3.adm{display:block}
body.madm .side>h3:not(.adm),body.madm .side>.navl:not(.adm),body.madm #nuevo,body.madm #lista{display:none}
body.madm .admsw{background:#ffffff26}body.madm .admsw a{color:#dbe4f0}body.madm .admsw a.on{background:#fff;color:#1e3a5f}
body.madm .admsw a:focus-visible,body.madm .side .navl.adm:focus-visible{outline:2px solid #fff;outline-offset:1px}
body.madm .side .navl.adm{color:#e6edf6}body.madm .side .navl.adm:hover{background:#ffffff1a}
body.madm .side .navl.adm.on{background:#fff;color:#1e3a5f;font-weight:600}
body.madm .me{background:#ffffff14;border-color:#ffffff33;color:#fff}body.madm .me *{color:#fff}body.madm #almac{color:#c7d3e3}
body.madm main{background:#e8eef6;border-top:4px solid #1e3a5f;min-height:100vh;max-width:none}
body.madm main .card,body.madm main .kp>div{background:#fff;border-color:#d3dce8}`;
    document.head.appendChild(st);
    const sw = document.createElement('div'); sw.className = 'admsw'; sw.id = 'adm-modo'; sw.setAttribute('role', 'tablist'); sw.setAttribute('aria-label', 'Modo');
    sw.innerHTML = '<a href="#inicio" id="adm-m-f" role="tab">Formular</a><a href="#usuarios" id="adm-m-a" role="tab">Administrar</a>';
    brand.parentNode.insertBefore(sw, brand.nextSibling);
    let ref = sw;
    const h = document.createElement('h3'); h.className = 'adm'; h.textContent = 'Administración'; ref.parentNode.insertBefore(h, ref.nextSibling); ref = h;
    for (const k in VISTAS) {
      const a = document.createElement('a'); a.className = 'navl adm'; a.href = k; a.dataset.v = k;
      a.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + ICO[k] + '</svg>' + VISTAS[k];
      ref.parentNode.insertBefore(a, ref.nextSibling); ref = a;
    }
  }
  function marcar() {
    const m = esAdm() && window.PERFILA_CUENTA && window.PERFILA_CUENTA.admin;
    document.body.classList.toggle('madm', !!m);
    const f = document.getElementById('adm-m-f'), a = document.getElementById('adm-m-a');
    if (f) { f.classList.toggle('on', !m); f.setAttribute('aria-selected', !m); }
    if (a) { a.classList.toggle('on', !!m); a.setAttribute('aria-selected', !!m); }
    document.querySelectorAll('.side .navl.adm').forEach((x) => x.classList.toggle('on', x.dataset.v === location.hash));
  }

  async function cargar() {
    cargando = true; pintar();
    const { data, error } = await window.PERFILA_SB.rpc('admin_usuarios');
    cargando = false; datos = error ? [] : data || []; msg = error ? 'No se pudo leer la lista de usuarios: ' + error.message : '';
    pintar();
  }

  function pintar() {
    const main = document.getElementById('main'); if (!main || !esAdm()) return;
    if (location.hash !== '#usuarios') return pintarOtra(main);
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
    main.innerHTML = `<div class="shd"><div><div class="st">Consola de administración</div><h2>Usuarios</h2></div><div class="row" style="gap:8px"><input id="adm-q" type="search" placeholder="Buscar por nombre, correo o institución" value="${e(filtro)}" style="width:300px"><button class="btn sec sm" type="button" data-adm="recargar">${cargando ? 'Actualizando…' : 'Actualizar'}</button></div></div>${kp}
<section class="card"><h2>Cuentas</h2><p class="sub">Suspender corta el acceso a la app y a los agentes; los proyectos quedan guardados. Una cuenta con fecha de vencimiento pasada no puede usar los agentes hasta que la renueves. El costo es aproximado (tokens × precio de Claude Opus 5.5).</p>${tabla}</section>`;
    if (foco) { const q = document.getElementById('adm-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }

  function pintarOtra(main) {
    const T = datos || [], cab = (t, sub) => `<div class="shd"><div><div class="st">Consola de administración</div><h2>${t}</h2></div><button class="btn sec sm" type="button" data-adm="recargar">${cargando ? 'Actualizando…' : 'Actualizar'}</button></div>${sub ? `<p class="sub" style="margin-bottom:12px">${sub}</p>` : ''}`;
    if (cargando && !datos) { main.innerHTML = cab(VISTAS[location.hash]) + '<p class="st">Cargando…</p>'; return; }
    if (location.hash === '#adm-ia') {
      const L = T.map((u) => ({ u, c: usd(u.tok_in_30d, u.tok_out_30d), ct: usd(u.tok_in_total, u.tok_out_total) })).sort((a, b) => b.c - a.c || (+b.u.llamadas_30d || 0) - (+a.u.llamadas_30d || 0));
      const s = (k) => T.reduce((a, u) => a + (+u[k] || 0), 0), c30 = L.reduce((a, x) => a + x.c, 0), ct = L.reduce((a, x) => a + x.ct, 0);
      main.innerHTML = cab('Uso de IA', 'Llamadas a los agentes y costo aproximado por cuenta (tokens × precio de Claude Opus 5.5: US$ 4 por millón de entrada y US$ 20 por millón de salida). Tope diario por cuenta: 400 llamadas.') +
        `<div class="kp"><div><span class="sub">Llamadas hoy</span><b>${n(s('llamadas_hoy'))}</b></div><div><span class="sub">Llamadas en 30 días</span><b>${n(s('llamadas_30d'))}</b></div><div><span class="sub">Costo en 30 días</span><b>≈ US$ ${c30.toFixed(2).replace('.', ',')}</b></div><div><span class="sub">Costo total registrado</span><b>≈ US$ ${ct.toFixed(2).replace('.', ',')}</b></div></div>
${s('llamadas_30d') && !s('tok_out_30d') ? '<div class="alert bad" style="margin:12px 0"><b>Hay llamadas sin tokens registrados.</b> Cuando una llamada falla (clave inválida, saldo, modelo), se cuenta como llamada pero no consume tokens ni aparece en Claude Console. Usa la prueba de conexión de abajo para ver el error exacto.</div>' : ''}
<section class="card"><h2>Prueba de conexión con Claude</h2><p class="sub">Hace una llamada mínima a cada modelo que usan los agentes (Opus 5.5 para redactar, Sonnet 5.5 para revisar) con la clave configurada en Vercel. Cuesta menos de US$ 0,01.</p><button class="btn sm" type="button" data-adm="diag">Probar conexión</button><div id="adm-diag" style="margin-top:10px"></div></section>
<section class="card"><h2>Por cuenta</h2><div class="scroll"><table><thead><tr><th>Usuario</th><th>Plan</th><th class="n">Hoy</th><th class="n">30 días</th><th class="n">Tokens 30 días (entrada / salida)</th><th class="n">Costo 30 días</th></tr></thead><tbody>${L.map(({ u, c }) => `<tr><td><b>${e(u.nombre || '(sin nombre)')}</b><br><span class="st">${e(u.email)}</span></td><td>${e((PLANES.find(([k]) => k === u.plan) || [0, u.plan])[1])}</td><td class="n">${n(u.llamadas_hoy)}</td><td class="n">${n(u.llamadas_30d)}</td><td class="n">${n(u.tok_in_30d)} / ${n(u.tok_out_30d)}</td><td class="n">US$ ${c.toFixed(2).replace('.', ',')}</td></tr>`).join('') || '<tr><td colspan="6" class="st">Sin cuentas</td></tr>'}</tbody></table></div></section>`;
      return;
    }
    const filas = PLANES.map(([k, t]) => { const U = T.filter((u) => u.plan === k); const P = PRECIOS[k] || ['—', '—']; return `<tr><td><b>${t}</b></td><td>${P[0]}</td><td class="n">${P[1]}</td><td class="n">${U.length}</td><td class="n">${U.filter((u) => u.estado !== 'suspendido' && !vencido(u)).length}</td><td class="n">${U.filter((u) => vencido(u)).length}</td><td class="n">${U.filter((u) => u.estado === 'suspendido').length}</td></tr>`; }).join('');
    main.innerHTML = cab('Planes', 'Cuántas cuentas hay en cada plan. Precios publicados en la página de inicio. Todavía no hay cobro automático ni límite por plan: el plan es una etiqueta. El plan y el vencimiento de cada cuenta se cambian en Usuarios.') +
      `<section class="card"><div class="scroll"><table><thead><tr><th>Plan</th><th>Precio mensual</th><th class="n">Preinversionales con IA al mes</th><th class="n">Cuentas</th><th class="n">Activas</th><th class="n">Vencidas</th><th class="n">Suspendidas</th></tr></thead><tbody>${filas}</tbody></table></div></section>`;
  }

  async function diag() {
    const box = document.getElementById('adm-diag'); if (!box) return;
    box.innerHTML = '<p class="st">Llamando a Claude…</p>';
    try {
      const r = await fetch('/api/claude', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (window.PERFILA_TOKEN || '') }, body: JSON.stringify({ tarea: 'diag', prompt: 'diag' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { box.innerHTML = `<p style="color:#b42318">El servidor respondió ${r.status}: ${e(j.error || '')}</p>`; return; }
      box.innerHTML = `<p class="st">Clave de Vercel: ${e(j.clave)}. Compárala con la lista de claves de Claude Console (debe ser de la misma organización donde tienes el saldo).</p><div class="scroll"><table><thead><tr><th>Agente</th><th>Modelo</th><th>Resultado</th><th class="n">Tokens (entrada / salida)</th><th class="n">Tiempo</th></tr></thead><tbody>${(j.pruebas || []).map((p) => `<tr><td>${p.tarea === 'redactar' ? 'Redactor' : 'Auditor'}</td><td>${e(p.modelo)}</td><td>${p.ok ? '<span class="tag ok">Funciona</span>' : `<span class="tag error">Falla</span><br><span class="st">${e(p.error)}</span>`}</td><td class="n">${p.ok ? n(p.entrada) + ' / ' + n(p.salida) : '–'}</td><td class="n">${(p.ms / 1000).toFixed(1).replace('.', ',')} s</td></tr>`).join('')}</tbody></table></div>`;
    } catch (x) { box.innerHTML = `<p style="color:#b42318">No se pudo llamar al servidor: ${e(x.message)}</p>`; }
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
    if (a === 'diag') return diag();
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
      if (esAdm() && window.PERFILA_CUENTA && window.PERFILA_CUENTA.admin) {
        r0.call(this); // deja que la app ordene menú y sesión; luego dibuja el panel
        if (esAdm()) { document.querySelectorAll('.side .navl:not(.adm)').forEach((x) => x.classList.remove('on')); marcar(); pintar(); if (!datos && !cargando) cargar(); }
        marcar(); return;
      }
      r0.apply(this, arguments); marcar();
    };
    window.addEventListener('hashchange', marcar);
  }
  function activar(c) {
    if (!c || !c.admin) return;
    const intenta = () => { if (typeof window.route !== 'function' || !document.getElementById('main')) return setTimeout(intenta, 300); nav(); enganchar(); marcar(); if (esAdm()) window.route(); };
    intenta();
  }
  document.addEventListener('perfila-cuenta', (ev) => activar(ev.detail));
  if (window.PERFILA_CUENTA) activar(window.PERFILA_CUENTA);
})();
