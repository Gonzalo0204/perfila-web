// Panel de administrador de Perfila web (solo cuentas marcadas en la tabla admins de Supabase).
// Aparece como "Usuarios" en el menú; lista cuentas, plan, estado, uso de IA y permite activar, suspender o cambiar el plan.
(function () {
  if (!window.PERFILA_WEB) return;
  const PLANES = [['prueba', 'Prueba'], ['basico', 'Inicial'], ['profesional', 'Profesional'], ['municipal', 'Municipal'], ['administrador', 'Administrador']];
  const PRECIO = { in: 4, out: 20 }; // US$ por millón de tokens (claude-opus-5-5)
  let cupos = null; // límites por plan (supabase/planes.sql); null si aún no se ha instalado
  let sol = null; // solicitudes de la página de inicio (supabase/solicitudes.sql); null si aún no se ha instalado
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
  const PRECIOS = { prueba: 'Gratis', basico: '$29.990 + IVA', profesional: '$49.990 + IVA', municipal: 'UF 10 + IVA' };
  const VIAS = { fril: 'FRIL', c33: 'Circular 33', f8: 'FNDR 8%', s31: 'Menor a 5.000 UTM', sni: 'SNI' };
  const cupoDe = (id) => ((cupos && cupos.cuentas) || []).find((x) => x.user_id === id);
  const correoDe = (id) => ((datos || []).find((u) => u.user_id === id) || {}).email || '';
  const VISTAS = { '#usuarios': 'Usuarios', '#adm-ia': 'Uso de IA', '#adm-planes': 'Planes', '#adm-sol': 'Solicitudes' };
  const esAdm = () => location.hash in VISTAS;
  const ICO = {
    '#usuarios': '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.7c2 .6 3.2 2.4 3.5 5.3"/>',
    '#adm-ia': '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    '#adm-planes': '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/>',
    '#adm-sol': '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  };
  function nav() {
    if (document.getElementById('adm-modo')) return;
    const menu = document.querySelector('aside.side .menu');
    if (!menu) return;
    const sw = document.createElement('div'); sw.className = 'admsw'; sw.id = 'adm-modo'; sw.setAttribute('role', 'tablist'); sw.setAttribute('aria-label', 'Modo');
    sw.innerHTML = '<a href="#inicio" id="adm-m-f" role="tab">Formular</a><a href="#usuarios" id="adm-m-a" role="tab">Administrar</a>';
    menu.insertBefore(sw, menu.firstChild);
    let ref = sw;
    const h = document.createElement('h3'); h.className = 'adm'; h.textContent = 'Administración'; ref.parentNode.insertBefore(h, ref.nextSibling); ref = h;
    for (const k in VISTAS) {
      const a = document.createElement('a'); a.className = 'navl adm'; a.href = k; a.dataset.v = k;
      a.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + ICO[k] + '</svg><span>' + VISTAS[k] + '</span>';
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

  // Solicitudes sin atender: el número se ve en "Administrar" desde que se ingresa.
  async function cargarSol() {
    const { data, error } = await window.PERFILA_SB.rpc('admin_solicitudes');
    sol = error ? null : data || [];
    const k = (sol || []).filter((x) => !x.atendida).length, t = k ? ` (${k})` : '';
    const a = document.getElementById('adm-m-a'), b = document.querySelector('.side .navl.adm[data-v="#adm-sol"] span');
    if (a) a.textContent = 'Administrar' + t; if (b) b.textContent = 'Solicitudes' + t;
  }
  function pintarSol(cab) {
    const fila = (x) => `<tr data-s="${n(x.id).replace(/\D/g, '')}"><td>${f(x.creado)}</td><td><b>${e(x.nombre)}</b><br><a href="mailto:${encodeURIComponent(x.correo).replace('%40', '@')}">${e(x.correo)}</a></td><td>${e(x.institucion || '–')}</td><td>${x.tipo === 'municipal' ? 'Cotización plan Municipal' : 'Demo'}</td><td>${x.atendida ? `<span class="tag ok">Atendida</span>` : '<span class="tag aviso">Por responder</span>'}</td><td><button class="btn sm sec" type="button" data-adm="atender" data-l="${x.atendida ? 0 : 1}">${x.atendida ? 'Volver a pendiente' : 'Marcar atendida'}</button></td></tr>`;
    return cab('Solicitudes', 'Personas que pidieron una demo o una cotización en la página de inicio. Perfila no les responde: escríbeles a su correo.') +
      (!sol ? '<div class="alert">No se pudieron leer las solicitudes. Si es la primera vez, falta correr <b>supabase/solicitudes.sql</b> en Supabase.</div>'
        : `<section class="card"><div class="scroll"><table><thead><tr><th>Fecha</th><th>Persona</th><th>Institución</th><th>Pide</th><th>Estado</th><th></th></tr></thead><tbody>${sol.map(fila).join('') || '<tr><td colspan="6" class="st">Todavía no hay solicitudes.</td></tr>'}</tbody></table></div><span class="st" id="adm-sol-m" role="status"></span></section>`);
  }

  async function cargar() {
    cargando = true; pintar();
    const [{ data, error }, q] = await Promise.all([window.PERFILA_SB.rpc('admin_usuarios'), window.PERFILA_SB.rpc('admin_cupos'), cargarSol()]);
    cupos = q && !q.error && q.data || null;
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
    // Cupo usado, adicionales comprados y equipo (correo de la cuenta que paga).
    const celdaCupo = (u) => {
      const x = cupoDe(u.user_id), q = (x && x.cupo) || {}, plan = q.cupo == null ? 'Sin límite' : `${n(q.usados)} de ${n(q.cupo)}${q.periodo === 'total' ? '' : ' este mes'}`;
      return `<td><b>${plan}</b>${q.vence && !u.vence ? `<br><span class="st">Prueba hasta el ${e(q.vence.split('-').reverse().join('-'))}</span>` : ''}
<label class="st" style="display:block;margin-top:6px">Adicionales comprados<input type="number" min="0" step="1" data-a="extras" style="width:80px;display:block" value="${n(q.equipo ? 0 : q.extras)}"${q.equipo ? ' disabled' : ''}></label>${q.extras && !q.equipo ? `<span class="st">${n(q.extras_usados)} usados</span>` : ''}
<label class="st" style="display:block;margin-top:6px">Equipo de (correo)<input type="email" data-a="titular" style="width:140px;display:block" placeholder="Sin equipo" value="${e(x && x.titular ? correoDe(x.titular) : '')}"></label></td>`;
    };
    const fila = (u) => {
      const [et, ec] = estadoDe(u), id = e(u.user_id), yo = u.es_admin;
      return `<tr data-u="${id}"><td><b>${e(u.nombre || '(sin nombre)')}</b>${yo ? ' <span class="tag">Admin</span>' : ''}<br><span class="st">${e(u.email)}</span></td>
<td>${e(u.institucion || '–')}${u.region ? `<br><span class="st">${e(u.region)}</span>` : ''}</td>
<td>${f(u.registro)}<br><span class="st">Último ingreso: ${hace(u.ultimo_ingreso)}</span></td>
<td class="n">${n(u.proyectos)}${u.ultimo_proyecto ? `<br><span class="st">${hace(+u.ultimo_proyecto)}</span>` : ''}</td>
<td class="n" style="white-space:nowrap">${n(u.llamadas_hoy)} hoy<br><span class="st">${n(u.llamadas_30d)} en 30 días<br>≈ US$ ${usd(u.tok_in_30d, u.tok_out_30d).toFixed(2).replace('.', ',')}</span></td>
<td><select data-a="plan" style="min-width:120px;width:auto" aria-label="Plan de ${e(u.email)}">${PLANES.map(([k, t]) => `<option value="${k}"${k === u.plan ? ' selected' : ''}>${t}</option>`).join('')}${PLANES.some(([k]) => k === u.plan) ? '' : `<option selected value="${e(u.plan)}">${e(u.plan)}</option>`}</select><label class="st" style="display:block;margin-top:6px">Vence<input type="date" data-a="vence" style="width:auto;min-width:140px;display:block" value="${e(u.vence || '')}" aria-label="Vencimiento de ${e(u.email)}"></label></td>
${cupos ? celdaCupo(u) : ''}
<td><span class="tag ${ec}">${et}</span><div style="margin-top:6px;display:flex;flex-direction:column;gap:6px;align-items:flex-start"><button class="btn sm" type="button" data-adm="guardar">Guardar</button> ${yo ? '' : u.estado === 'suspendido' ? '<button class="btn sm sec" type="button" data-adm="activar">Activar</button>' : '<button class="btn sm sec" type="button" data-adm="suspender" style="color:var(--bad)">Suspender</button>'}</div></td></tr>`;
    };
    const tabla = cargando && !datos ? '<p class="st">Cargando usuarios…</p>' : (msg ? `<p style="color:var(--bad)" role="alert">${e(msg)}</p>` : '') +
      `<div class="scroll"><table style="min-width:1000px"><thead><tr><th>Usuario</th><th>Institución</th><th>Registro</th><th class="n">Proyectos</th><th class="n">Uso de IA</th><th>Plan</th>${cupos ? '<th>Preinversionales con IA</th>' : ''}<th>Estado</th></tr></thead><tbody>${L.map(fila).join('') || '<tr><td colspan="8" class="st">Sin resultados</td></tr>'}</tbody></table></div>`;
    const foco = document.activeElement && document.activeElement.id === 'adm-q';
    main.innerHTML = `<div class="shd"><div><div class="st">Consola de administración</div><h2>Usuarios</h2></div><div class="row" style="gap:8px"><input id="adm-q" type="search" placeholder="Buscar por nombre, correo o institución" value="${e(filtro)}" style="width:300px"><button class="btn sec sm" type="button" data-adm="recargar">${cargando ? 'Actualizando…' : 'Actualizar'}</button></div></div>${kp}
<section class="card"><h2>Cuentas</h2><p class="sub">Suspender corta el acceso a la app y a los agentes; los proyectos quedan guardados. Una cuenta con fecha de vencimiento pasada no puede usar los agentes hasta que la renueves. El costo es aproximado (tokens × precio de Claude Opus 5.5).</p>${tabla}</section>`;
    if (foco) { const q = document.getElementById('adm-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  }

  function pintarOtra(main) {
    const T = datos || [], cab = (t, sub) => `<div class="shd"><div><div class="st">Consola de administración</div><h2>${t}</h2></div><button class="btn sec sm" type="button" data-adm="recargar">${cargando ? 'Actualizando…' : 'Actualizar'}</button></div>${sub ? `<p class="sub" style="margin-bottom:12px">${sub}</p>` : ''}`;
    if (cargando && !datos) { main.innerHTML = cab(VISTAS[location.hash]) + '<p class="st">Cargando…</p>'; return; }
    if (location.hash === '#adm-sol') { main.innerHTML = pintarSol(cab); return; }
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
    const Pl = (k) => ((cupos && cupos.planes) || []).find((x) => x.plan === k), on = !!(cupos && cupos.limites);
    const filas = PLANES.map(([k, t]) => {
      const U = T.filter((u) => u.plan === k), p = Pl(k);
      const cupo = !p ? '—' : p.cupo == null ? 'Sin límite' : `${p.cupo}${p.periodo === 'total' ? ' en total' : ' al mes'}${p.dias ? `, ${p.dias} días` : ''}${p.usuarios > 1 ? ` (${p.usuarios} usuarios)` : ''}`;
      return `<tr><td><b>${t}</b></td><td>${PRECIOS[k] || '—'}</td><td>${cupo}</td><td>${!p ? '—' : p.vias ? e(p.vias.map((v) => VIAS[v] || v).join(', ')) : 'Todas'}</td><td class="n">${U.length}</td><td class="n">${U.filter((u) => u.estado !== 'suspendido' && !vencido(u)).length}</td><td class="n">${U.filter((u) => vencido(u)).length}</td><td class="n">${U.filter((u) => u.estado === 'suspendido').length}</td></tr>`;
    }).join('');
    const llave = !cupos ? '<div class="alert" style="margin-bottom:12px">Falta instalar los límites por plan: corre <b>supabase/planes.sql</b> en Supabase.</div>'
      : `<section class="card"><h2>Límites por plan: ${on ? 'activados' : 'apagados'}</h2><p class="sub">${on ? `Activos desde el ${f(cupos.desde)}. Lo usado antes de esa fecha no cuenta. Al apagarlos nadie se detiene, pero el uso se sigue registrando.` : 'Hoy ningún plan detiene a nadie. Al activarlos, el uso anterior no cuenta y las pruebas gratis parten ese día. Tu cuenta de administrador no tiene límite.'}</p><button class="btn sm${on ? ' sec' : ''}" type="button" data-adm="limites">${on ? 'Apagar los límites' : 'Activar los límites'}</button> <span class="st" id="adm-lim" role="status"></span></section>`;
    main.innerHTML = cab('Planes', 'Cuántas cuentas hay en cada plan y qué incluye cada uno. Los precios son los publicados en la página de inicio. Todavía no hay cobro automático: el plan y el vencimiento de cada cuenta se cambian en Usuarios.') + llave +
      `<section class="card"><div class="scroll"><table><thead><tr><th>Plan</th><th>Precio mensual</th><th>Preinversionales con IA</th><th>Vías con IA</th><th class="n">Cuentas</th><th class="n">Activas</th><th class="n">Vencidas</th><th class="n">Suspendidas</th></tr></thead><tbody>${filas}</tbody></table></div><p class="sub">Un proyecto se cuenta una sola vez, la primera vez que se usa la IA en él, e incluye 100 usos de IA (unas 7 redacciones completas). Desde el uso 101 se cuenta otro.</p></section>`;
  }

  async function diag() {
    const box = document.getElementById('adm-diag'); if (!box) return;
    box.innerHTML = '<p class="st">Llamando a Claude…</p>';
    try {
      const r = await fetch('/api/claude', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (window.PERFILA_TOKEN || '') }, body: JSON.stringify({ tarea: 'diag', prompt: 'diag' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { box.innerHTML = `<p style="color:var(--bad)">El servidor respondió ${r.status}: ${e(j.error || '')}</p>`; return; }
      box.innerHTML = `<p class="st">Clave de Vercel: ${e(j.clave)}. Compárala con la lista de claves de Claude Console (debe ser de la misma organización donde tienes el saldo).</p><div class="scroll"><table><thead><tr><th>Agente</th><th>Modelo</th><th>Resultado</th><th class="n">Tokens (entrada / salida)</th><th class="n">Tiempo</th></tr></thead><tbody>${(j.pruebas || []).map((p) => `<tr><td>${p.tarea === 'redactar' ? 'Redactor' : 'Auditor'}</td><td>${e(p.modelo)}</td><td>${p.ok ? '<span class="tag ok">Funciona</span>' : `<span class="tag error">Falla</span><br><span class="st">${e(p.error)}</span>`}</td><td class="n">${p.ok ? n(p.entrada) + ' / ' + n(p.salida) : '–'}</td><td class="n">${(p.ms / 1000).toFixed(1).replace('.', ',')} s</td></tr>`).join('')}</tbody></table></div>`;
    } catch (x) { box.innerHTML = `<p style="color:var(--bad)">No se pudo llamar al servidor: ${e(x.message)}</p>`; }
  }

  async function guardar(tr, estado) {
    const u = (datos || []).find((x) => x.user_id === tr.dataset.u); if (!u) return;
    const plan = tr.querySelector('[data-a="plan"]').value, vence = tr.querySelector('[data-a="vence"]').value || null;
    tr.querySelectorAll('button').forEach((b) => (b.disabled = true));
    const { error } = await window.PERFILA_SB.rpc('admin_cambiar', { uid: u.user_id, n_plan: plan, n_estado: estado || u.estado, n_vence: vence, n_nota: u.nota || null });
    let mal = error, ex = tr.querySelector('[data-a="extras"]'), ti = tr.querySelector('[data-a="titular"]');
    if (!mal && ex && ti) ({ error: mal } = await window.PERFILA_SB.rpc('admin_cupo_cuenta', { uid: u.user_id, n_extras: Math.max(0, Math.round(+ex.value || 0)), n_titular: ti.value.trim() }));
    if (mal) { msg = 'No se pudo guardar: ' + mal.message; pintar(); msg = ''; return; }
    if (cupos) return cargar();
    Object.assign(u, { plan, vence, estado: estado || u.estado }); pintar();
  }

  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-adm]'); if (!b) return;
    const a = b.dataset.adm;
    if (a === 'recargar') return cargar();
    if (a === 'diag') return diag();
    if (a === 'limites') {
      const on = !!(cupos && cupos.limites);
      if (b.dataset.ok !== '1') { b.dataset.ok = '1'; const t = b.textContent; b.textContent = '¿Confirmas?'; setTimeout(() => { if (b.isConnected) { b.dataset.ok = ''; b.textContent = t; } }, 4000); return; }
      b.disabled = true;
      return window.PERFILA_SB.rpc('admin_limites', { activar: !on }).then(({ error }) => { if (error) { b.disabled = false; document.getElementById('adm-lim').textContent = 'No se pudo cambiar: ' + error.message; } else cargar(); });
    }
    if (a === 'atender') {
      b.disabled = true;
      return window.PERFILA_SB.rpc('admin_atender', { p_id: +b.closest('tr').dataset.s, lista: b.dataset.l === '1' }).then(async ({ error }) => {
        if (!error) await cargarSol();
        pintar(); if (error) document.getElementById('adm-sol-m').textContent = 'No se pudo guardar: ' + error.message;
      });
    }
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
    const intenta = () => { if (typeof window.route !== 'function' || !document.getElementById('main')) return setTimeout(intenta, 300); nav(); enganchar(); marcar(); cargarSol().catch(() => {}); if (esAdm()) window.route(); };
    intenta();
  }
  document.addEventListener('perfila-cuenta', (ev) => activar(ev.detail));
  if (window.PERFILA_CUENTA) activar(window.PERFILA_CUENTA);
})();
