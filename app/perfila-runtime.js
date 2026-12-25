// Perfila fuera de Claude: reemplaza window.claude.use(...) del artifact
// con servicios propios (descargas en el navegador, agentes vía /api/claude).
// Si la app corre dentro de Claude (window.claude existe), no hace nada.
(function () {
  if (window.claude) return;
  window.PERFILA_WEB = true;

  function token() { return window.PERFILA_TOKEN || null; }
  // Si el reloj del computador va atrasado, el token puede vencer en el servidor antes de que Supabase lo renueve:
  // ante un 401 se renueva la sesión una vez y se reintenta.
  window.PERFILA_REFRESCAR = async function () {
    try { const sb = window.PERFILA_SB; if (!sb) return false; const { data } = await sb.auth.refreshSession(); if (data && data.session) { window.PERFILA_TOKEN = data.session.access_token; return true; } } catch (e) {}
    return false;
  };

  const downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename || 'archivo';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      return { ok: true };
    }
  };

  // sample(prompt, {modelTier, tarea, onText}) -> {text}; tarea le dice al servidor qué modelo usar; errores con .code como en el artifact
  async function sample(prompt, opts) {
    opts = opts || {};
    if (window.PerfilaVer && await window.PerfilaVer.frena()) { const e = new Error(window.PerfilaVer.TXT); e.code = 'version'; throw e; }
    const headers = { 'Content-Type': 'application/json' };
    const t = token(); if (t) headers.Authorization = 'Bearer ' + t;
    const pl = window.PerfilaPlan ? window.PerfilaPlan.datos(opts.P) : {}; // proyecto y vía, para el cupo del plan
    const body = JSON.stringify({ prompt, ...pl, modelTier: opts.modelTier || 'default', tarea: opts.tarea || '', ...(opts.pdf ? { pdf: opts.pdf } : {}) });
    let r = await fetch('/api/claude', { method: 'POST', headers, body });
    if (r.status === 401 && await window.PERFILA_REFRESCAR()) { headers.Authorization = 'Bearer ' + token(); r = await fetch('/api/claude', { method: 'POST', headers, body }); }
    if (!r.ok) {
      let m = '', motivo = ''; try { const j = await r.json(); m = j.error || ''; motivo = j.motivo || ''; } catch (x) {}
      const e = new Error(m || ('No se pudo usar Claude (' + r.status + ')'));
      if (r.status === 402 && window.PerfilaPlan) window.PerfilaPlan.avisa(motivo, opts.P);
      e.code = r.status === 402 ? 'plan' : r.status === 429 ? 'rate_limited' : (r.status === 401 || r.status === 403) ? 'not_granted' : 'error';
      throw e;
    }
    if (window.PerfilaPlan) window.PerfilaPlan.usado();
    const rd = r.body.getReader(), dec = new TextDecoder();
    let text = '';
    for (;;) {
      const { value, done } = await rd.read();
      if (done) break;
      text += dec.decode(value, { stream: true });
      if (opts.onText) try { opts.onText({ text }); } catch (e) {}
    }
    text += dec.decode();
    const marca = text.lastIndexOf('\u0000ERROR:');
    if (marca >= 0) { const e = new Error(text.slice(marca + 7)); e.code = 'error'; throw e; }
    return { text };
  }

  // db y user llegan con el login propio; mientras, la app guarda en el navegador.
  const servicios = { downloads, sample, db: null, user: null };
  window.claude = { use: async (k) => {
    if ((k === 'db' || k === 'user') && window.PERFILA_LISTO) await window.PERFILA_LISTO;
    return (window.PERFILA_SERVICIOS && window.PERFILA_SERVICIOS[k]) || servicios[k] || null;
  } };
})();
