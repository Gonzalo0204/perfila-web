// Oferta cercana del mismo servicio desde OpenStreetMap (Overpass), para el catastro de la evidencia de terreno.
// No es un proxy abierto: solo arma consultas fijas por tema alrededor de un punto, con radio acotado.
// Robustez: consulta varios servidores Overpass en paralelo (gana el primero que responde bien),
// reintenta una vez, guarda en memoria del servidor y deja la respuesta en la caché de Vercel por 1 día.
const FILTROS = {
  deporte: 'nwr[leisure~"^(pitch|sports_centre|fitness_station|track|stadium)$"]',
  espacio: 'nwr[leisure~"^(park|playground|garden|dog_park)$"]',
  comunitario: 'nwr[amenity~"^(community_centre|social_centre)$"]',
  cultura: 'nwr[amenity~"^(arts_centre|library|theatre|community_centre)$"]',
};
const SERVIDORES = [
  'https://overpass-api.de/api/interpreter',
  'https://lz4.overpass-api.de/api/interpreter',
  'https://z.overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const espera = ms => new Promise(r => setTimeout(r, ms));
const CACHE = new Map(); // vive mientras la instancia del servidor siga activa

async function consultar(url, q, ms) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'perfila-web/1.0 (formulador de proyectos)', Accept: 'application/json' },
      body: 'data=' + encodeURIComponent(q),
      signal: ac.signal,
    });
    if (!resp.ok) throw new Error(url + ' ' + resp.status);
    const txt = await resp.text();
    if (txt[0] !== '{') { const e = new Error(url + ' ' + txt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(-120)); e.roto = /No such file|osm3s_osm_base/.test(txt); throw e; }
    const j = JSON.parse(txt);
    if (!Array.isArray(j.elements)) throw new Error(url + ' sin datos');
    if (j.remark && /runtime error|timed out/i.test(j.remark) && !j.elements.length) throw new Error(url + ' ' + j.remark);
    return j;
  } finally { clearTimeout(t); }
}

export default async function handler(req, res) {
  const lat = Math.round(Number(req.query.lat) * 1000) / 1000, lon = Math.round(Number(req.query.lon) * 1000) / 1000;
  const r = Math.round(Math.min(3000, Math.max(200, Number(req.query.r) || 1500)) / 100) * 100;
  const tema = String(req.query.tema || '');
  if (!isFinite(lat) || !isFinite(lon) || lat > -17 || lat < -56 || lon > -66 || lon < -110 || !FILTROS[tema]) {
    res.status(400).json({ error: 'Parámetros inválidos' });
    return;
  }
  const key = [tema, lat, lon, r].join('|');
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.t < 864e5) {
    res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
    res.status(200).json(hit.d);
    return;
  }
  // Segunda parte: calles con nombre del entorno, para ubicar los recintos sin nombre ("cerca de calle X").
  const q = `[out:json][timeout:25];${FILTROS[tema]}(around:${r},${lat},${lon});out center tags 200;way[highway~"^(primary|secondary|tertiary|residential|living_street|unclassified|pedestrian)$"][name](around:${r + 150},${lat},${lon});out tags geom;`;
  // Cada servidor reintenta con pausas hasta el plazo total; gana el primero que entrega datos.
  // Un servidor con la base de datos caída ("No such file") se descarta de inmediato.
  const fin = Date.now() + 45000, errs = [];
  let listo = false;
  const intentar = async u => {
    for (let k = 0; !listo; k++) {
      const queda = fin - Date.now();
      if (queda < 3000) break;
      try { return await consultar(u, q, Math.min(25000, queda)); }
      catch (e) { errs.push(String(e.message || e)); if (e.roto) break; await espera(Math.min(1500 * (k + 1), 5000)); }
    }
    throw new Error(u + ' sin respuesta');
  };
  let j = null;
  try { j = await Promise.any(SERVIDORES.map(intentar)); } catch (e) { /* todos fallaron */ }
  listo = true;
  if (!j) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'OpenStreetMap no respondió. Intenta de nuevo en unos minutos.', detalle: errs.slice(-6) });
    return;
  }
  // Calle más cercana: distancia punto-segmento en un plano local (suficiente a escala de barrio).
  const kx = Math.cos(lat * Math.PI / 180) * 111320, ky = 110540;
  const calles = j.elements.filter(e => e.type === 'way' && e.tags && e.tags.highway && e.geometry).map(e => ({ n: e.tags.name, g: e.geometry.map(p => [p.lon * kx, p.lat * ky]) }));
  const calleDe = (la, lo) => {
    const x = lo * kx, y = la * ky; let mejor = null, dm = 1e9;
    for (const c of calles) for (let i = 1; i < c.g.length; i++) {
      const [x1, y1] = c.g[i - 1], [x2, y2] = c.g[i], dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / L)) : 0, d = Math.hypot(x - x1 - t * dx, y - y1 - t * dy);
      if (d < dm) { dm = d; mejor = c.n; }
    }
    return dm < 250 ? mejor : '';
  };
  const lista = j.elements.filter(e => !(e.tags && e.tags.highway)).map(e => {
    const g = e.center || e, tg = e.tags || {};
    return {
      id: e.type + '/' + e.id, lat: g.lat, lon: g.lon,
      nombre: tg.name || '', tipo: tg.leisure || tg.amenity || '', deporte: tg.sport || '',
      superficie: tg.surface || '', acceso: tg.access || '', iluminado: tg.lit || '',
      calle: isFinite(g.lat) ? calleDe(g.lat, g.lon) : '',
    };
  }).filter(x => isFinite(x.lat) && isFinite(x.lon));
  const d = { fuente: 'OpenStreetMap', lista };
  CACHE.set(key, { t: Date.now(), d });
  if (CACHE.size > 500) CACHE.delete(CACHE.keys().next().value);
  res.setHeader('Cache-Control', 'public, s-maxage=86400, stale-while-revalidate=604800');
  res.status(200).json(d);
}
