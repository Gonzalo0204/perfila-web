// Login propio de Perfila (Supabase): correo y contraseña, registro y recuperación.
// Solo corre fuera de Claude (perfila-runtime.js marca PERFILA_WEB).
// Mientras no haya sesión, una pantalla cubre la app; con sesión entrega a la app
// los servicios db y user que antes daba Claude, guardando en Supabase.
(function () {
  if (!window.PERFILA_WEB) return;
  // Oculta la app hasta saber si hay sesión (evita ver la pantalla antigua un instante).
  const raiz = document.documentElement; raiz.classList.add('pa-esp');
  const st0 = document.createElement('style'); st0.textContent = '.pa-esp #shell,.pa-esp #loginv{visibility:hidden}'; document.head.appendChild(st0);
  // Aviso de carga mientras bajan los scripts de la app (tardan unos segundos la primera vez).
  const carga = document.createElement('div'); carga.id = 'pcarga';
  carga.style.cssText = 'position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;gap:12px;background:var(--bg-app);font:600 15px Inter,system-ui,sans-serif;color:var(--text-secondary)';
  carga.innerHTML = '<span style="width:18px;height:18px;border:3px solid var(--border-strong);border-top-color:var(--accent);border-radius:50%;animation:pgira .8s linear infinite"></span>Cargando Perfila…<style>@keyframes pgira{to{transform:rotate(360deg)}}</style>';
  (document.body || document.documentElement).appendChild(carga);
  const sinCarga = () => { const c = document.getElementById('pcarga'); if (c) c.remove(); };
  let listo0; window.PERFILA_LISTO = new Promise((r) => { listo0 = r; });
  const listo = () => { sinCarga(); raiz.classList.remove('pa-esp'); listo0(); };
  let sb = null, sesion = null, entregado = false;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = (id) => document.getElementById(id);

  // ---------- servicios para la app (misma forma que window.claude db/user) ----------
  function ruta(path) {
    const p = path.split('/'); // data/users/<uid>/perfil/datos  |  data/users/<uid>/proyectos[/<id>]
    return { tabla: p[3] === 'perfil' ? 'perfiles' : 'proyectos', id: p[3] === 'proyectos' ? p[4] : null };
  }
  function fallo(error) { if (error) throw error; }
  const db = {
    doc(path) {
      const { tabla, id } = ruta(path);
      const filtro = (q) => (tabla === 'proyectos' ? q.eq('id', id) : q);
      return {
        async get() {
          const { data, error } = await filtro(sb.from(tabla).select('json,upd')).maybeSingle(); fallo(error);
          let x = data;
          if (!x && tabla === 'perfiles') { // cuenta nueva: perfil inicial con el nombre del registro
            const nom = sesion && sesion.user.user_metadata && sesion.user.user_metadata.nombre;
            if (nom) x = { json: JSON.stringify({ nombre: nom, institucion: '', cargo: '', region: '' }) };
          }
          return { exists: !!x, data: () => x || undefined };
        },
        async set(obj) {
          const fila = { user_id: sesion.user.id, json: obj.json, upd: obj.upd || Date.now() };
          if (tabla === 'proyectos') { fila.id = id; fila.nombre = obj.nombre || ''; }
          const { error } = await sb.from(tabla).upsert(fila, { onConflict: tabla === 'proyectos' ? 'user_id,id' : 'user_id' }); fallo(error);
        },
        async delete() {
          const { error } = await filtro(sb.from(tabla).delete()); fallo(error);
        },
      };
    },
    collection() {
      return {
        async get() {
          const { data, error } = await sb.from('proyectos').select('id,json'); fallo(error);
          return { metadata: { fromCache: false }, docs: (data || []).map((r) => ({ id: r.id, data: () => ({ json: r.json }) })) };
        },
      };
    },
  };
  function avatar(nombre) {
    const l = esc((nombre || '?').trim().charAt(0).toUpperCase());
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="32" fill="#0f172a"/><text x="32" y="42" font-family="Inter,Arial" font-size="28" font-weight="700" fill="#fff" text-anchor="middle">${l}</text></svg>`);
  }
  const user = {
    async id() { return sesion && sesion.user.id; },
    async me() {
      const u = sesion && sesion.user; if (!u) return null;
      const name = (u.user_metadata && u.user_metadata.nombre) || u.email;
      return { id: u.id, name, email: u.email, avatarUrl: avatar(name) };
    },
  };

  // ---------- pantalla de acceso ----------
  const CSS = `#pauth{position:fixed;inset:0;z-index:9999;display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);background:var(--bg-app);font-family:Inter,system-ui,sans-serif;color:var(--text-primary)}
#pauth .pa1{background:radial-gradient(900px 500px at 15% 0%,var(--accent-soft),transparent 70%),var(--bg-surface);border-right:1px solid var(--border-subtle);color:var(--text-primary);padding:48px;display:flex;flex-direction:column;justify-content:space-between;}
#pauth .pa1 h1{font-size:36px;line-height:1.12;margin:28px 0 14px;max-width:480px;letter-spacing:-.02em}
#pauth .pa1 .hl{color:var(--accent)}
#pauth .pa1 p{color:var(--text-secondary);max-width:480px}
#pauth .pa2{display:flex;align-items:center;justify-content:center;padding:40px}
#pauth form{width:100%;max-width:400px;display:grid;gap:14px}
#pauth h2{font-size:28px;margin:0}#pauth .sub{color:var(--text-secondary);margin:6px 0 0;font-size:14px}
#pauth label{font-size:13px;font-weight:600;display:block;margin-bottom:6px}
#pauth input{width:100%;box-sizing:border-box;border:1px solid var(--border-subtle);border-radius:8px;background:var(--bg-surface);padding:12px 14px;font:inherit;font-size:15px}
#pauth input:focus{outline:2px solid var(--accent);outline-offset:1px;border-color:var(--accent)}
#pauth .pbtn{background:var(--accent);color:var(--on-accent);border:0;border-radius:8px;min-height:44px;font:inherit;font-weight:600;font-size:15px;cursor:pointer}
#pauth .pbtn[disabled]{opacity:.6;cursor:wait}
#pauth .plinks{display:flex;justify-content:space-between;gap:10px;font-size:14px}
#pauth .plinks a{color:var(--accent);text-decoration:none;cursor:pointer}#pauth .plinks a:hover{text-decoration:underline}
#pauth .pmsg{font-size:14px;border-radius:10px;padding:10px 12px}#pauth .pmsg.err{background:var(--badbg);color:var(--bad)}#pauth .pmsg.ok{background:var(--okbg);color:var(--ok)}
#pauth .logo{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:700;color:inherit;text-decoration:none;width:max-content}
@media (max-width:820px){#pauth{grid-template-columns:1fr;overflow:auto}#pauth .pa1{padding:28px;border-radius:0}#pauth .pa1 .big{display:none}}`;
  const LOGO = '<svg width="30" height="30" viewBox="0 0 34 34" aria-hidden="true"><rect class="lg0" width="34" height="34" rx="8"/><path class="lg1" d="M10 26V8h8a5 5 0 0 1 0 10h-8" fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path class="lg2" d="M18 24.5l2.8 2.8 5.7-6.3" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  let modo = 'entrar', aviso = null;
  const TXT = {
    entrar: ['Ingresa a Perfila', 'Con tu correo y contraseña.', 'Entrar'],
    registro: ['Crea tu cuenta', 'Tus postulaciones quedan guardadas en tu cuenta y solo tú las ves.', 'Crear cuenta'],
    olvido: ['Recupera tu contraseña', 'Te enviamos un enlace a tu correo para crear una nueva.', 'Enviar enlace'],
    nueva: ['Nueva contraseña', 'Escribe la contraseña que usarás desde ahora.', 'Guardar contraseña'],
  };
  function pintar() {
    let el = $('pauth');
    if (!el) {
      const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      el = document.createElement('div'); el.id = 'pauth'; document.body.appendChild(el);
    }
    sinCarga();
    const [tit, sub, btn] = TXT[modo];
    const campos = [];
    if (modo === 'registro') campos.push('<div><label for="pa-n">Nombre</label><input id="pa-n" required autocomplete="name" placeholder="Tu nombre"></div>');
    if (modo !== 'nueva') campos.push('<div><label for="pa-e">Correo</label><input id="pa-e" type="email" required autocomplete="email" placeholder="nombre@municipalidad.cl"></div>');
    if (modo !== 'olvido') campos.push(`<div><label for="pa-p">Contraseña</label><input id="pa-p" type="password" required minlength="8" autocomplete="${modo === 'entrar' ? 'current-password' : 'new-password'}" placeholder="${modo === 'entrar' ? 'Tu contraseña' : 'Mínimo 8 caracteres'}"></div>`);
    const links = modo === 'entrar'
      ? '<a data-pm="registro">Crear cuenta</a><a data-pm="olvido">Olvidé mi contraseña</a>'
      : modo === 'nueva' ? '' : '<a data-pm="entrar">Ya tengo cuenta</a>';
    el.innerHTML = `<div class="pa1"><a class="logo" href="/" title="Ir a la página principal de Perfila">${LOGO}<span>Perfila</span></a>
<div class="big"><h1>Formula y fundamenta<br><span class="hl">tu proyecto de inversión pública</span></h1><p>Respondes las preguntas clave y Perfila redacta el preinversional, calcula VAC y CAE con precios sociales y revisa el estudio como lo haría el analista del Gobierno Regional.</p></div>
<p style="font-size:13px;color:var(--text-muted);margin:0">FNDR · FRIL · Circular 33 · FNDR 8% · Sistema Nacional de Inversiones</p></div>
<div class="pa2"><form id="pa-f" novalidate><div><h2>${tit}</h2><p class="sub">${sub}</p></div>
${aviso ? `<div class="pmsg ${aviso[0]}" role="${aviso[0] === 'err' ? 'alert' : 'status'}">${esc(aviso[1])}</div>` : ''}
${campos.join('')}<button class="pbtn" type="submit">${btn}</button><div class="plinks">${links}</div>
<p style="text-align:center;margin:0;color:var(--text-muted);font-size:12px">© 2026 Perfila · Formulación de proyectos de inversión pública</p></form></div>`;
    const f = el.querySelector('input'); if (f) f.focus();
  }
  function cambiar(m, a) { modo = m; aviso = a || null; pintar(); }
  const ERR = {
    'Invalid login credentials': 'Correo o contraseña incorrectos.',
    'Email not confirmed': 'Falta confirmar tu correo. Revisa tu bandeja de entrada.',
    'User already registered': 'Ese correo ya tiene cuenta. Ingresa o recupera tu contraseña.',
  };
  const msgErr = (e) => ERR[e && e.message] || (e && /rate limit/i.test(e.message) ? 'Demasiados intentos. Espera unos minutos.' : 'No se pudo completar. Revisa los datos e intenta de nuevo.');

  async function enviar(ev) {
    if (!ev.target || ev.target.id !== 'pa-f') return;
    ev.preventDefault(); ev.stopPropagation();
    const v = (id) => ($(id) ? $(id).value.trim() : '');
    const correo = v('pa-e'), clave = $('pa-p') ? $('pa-p').value : '', nombre = v('pa-n');
    if (modo !== 'nueva' && !/^\S+@\S+\.\S+$/.test(correo)) return cambiar(modo, ['err', 'Escribe un correo válido.']);
    if (modo !== 'olvido' && clave.length < 8 && modo !== 'entrar') return cambiar(modo, ['err', 'La contraseña debe tener al menos 8 caracteres.']);
    if (modo === 'registro' && !nombre) return cambiar(modo, ['err', 'Escribe tu nombre.']);
    const b = ev.target.querySelector('.pbtn'); b.disabled = true; b.textContent = 'Un momento…';
    const vuelta = location.origin + '/app/';
    try {
      if (modo === 'entrar') {
        const { error } = await sb.auth.signInWithPassword({ email: correo, password: clave }); if (error) throw error;
      } else if (modo === 'registro') {
        const { data, error } = await sb.auth.signUp({ email: correo, password: clave, options: { data: { nombre }, emailRedirectTo: vuelta } });
        if (error) throw error;
        if (!data.session) return cambiar('entrar', ['ok', 'Te enviamos un correo para confirmar tu cuenta. Ábrelo y luego ingresa aquí.']);
      } else if (modo === 'olvido') {
        const { error } = await sb.auth.resetPasswordForEmail(correo, { redirectTo: vuelta }); if (error) throw error;
        return cambiar('entrar', ['ok', 'Si el correo tiene cuenta, te llegará un enlace para crear una contraseña nueva.']);
      } else if (modo === 'nueva') {
        const { error } = await sb.auth.updateUser({ password: clave }); if (error) throw error;
        modo = 'entrar'; aviso = null; entrar();
      }
    } catch (e) { cambiar(modo, ['err', msgErr(e)]); }
  }

  function entrar() {
    const el = $('pauth'); if (el) el.remove();
    if (entregado) return;
    entregado = true;
    window.PERFILA_SERVICIOS = { db, user };
    listo();
    window.PERFILA_SB = sb;
    // Estado de la cuenta (admin.sql): bloquea si está suspendida y avisa al panel de administración.
    if (typeof sb.rpc === 'function') sb.rpc('mi_cuenta').then(({ data, error }) => {
      if (error || !data) return;
      window.PERFILA_CUENTA = data;
      document.dispatchEvent(new CustomEvent('perfila-cuenta', { detail: data }));
      if (data.estado === 'suspendido') {
        const d = document.createElement('div'); d.id = 'pbloq';
        d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:var(--bg-app);color:var(--text-primary);display:flex;align-items:center;justify-content:center;font:15px Inter,system-ui,sans-serif;padding:24px';
        d.innerHTML = '<div style="max-width:440px"><h1 style="font-size:24px;margin:0 0 10px">Tu cuenta está suspendida</h1><p style="color:var(--text-secondary);line-height:1.5">Tus proyectos siguen guardados. Para reactivar la cuenta, escribe al administrador de Perfila.</p><button id="salir" type="button" style="margin-top:14px;padding:10px 18px;border-radius:10px;border:0;background:var(--accent);color:var(--on-accent);font-weight:600;cursor:pointer">Salir</button></div>';
        document.body.appendChild(d);
      }
    });
    // El ingreso real ya ocurrió: la app no debe pedir el nombre de nuevo si ya existe perfil.
    try { sessionStorage.setItem('formuladorSNI.sesion', 'dentro'); } catch (e) {}
  }

  document.addEventListener('submit', enviar, true);
  document.addEventListener('click', async (e) => {
    const a = e.target.closest && e.target.closest('[data-pm]');
    if (a) { e.preventDefault(); cambiar(a.dataset.pm); return; }
    const s = e.target.closest && e.target.closest('#salir');
    if (s && sb) { // "Salir" cierra la sesión de verdad
      e.preventDefault(); e.stopImmediatePropagation();
      await sb.auth.signOut();
      try { localStorage.removeItem('formuladorSNI.mvp.v1'); localStorage.removeItem('formuladorSNI.perfil.v1'); sessionStorage.clear(); } catch (x) {}
      location.replace('/app/');
    }
  }, true);

  async function iniciar() {
    let cfg = {};
    try { cfg = await (await fetch('/api/config', { cache: 'no-store' })).json(); } catch (e) {}
    if (!cfg.supabaseUrl || !window.supabase) { listo(); return; } // sin backend: modo local
    sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    sb.auth.onAuthStateChange((evento, s) => {
      sesion = s; window.PERFILA_TOKEN = s ? s.access_token : null;
      if (evento === 'PASSWORD_RECOVERY') { cambiar('nueva'); return; }
      if (s && modo !== 'nueva') entrar();
    });
    const { data } = await sb.auth.getSession();
    sesion = data.session; window.PERFILA_TOKEN = sesion ? sesion.access_token : null;
    if (!sesion && !entregado) pintar();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
