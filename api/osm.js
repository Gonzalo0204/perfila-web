// Oferta cercana del mismo servicio desde OpenStreetMap (Overpass), para el catastro de la evidencia de terreno.
// No es un proxy abierto: solo arma consultas fijas por tema alrededor de un punto, con radio acotado.
const FILTROS = {
  deporte: ['nwr[leisure~"^(pitch|sports_centre|fitness_station|track|stadium)$"]'],
  espacio: ['nwr[leisure~"^(park|playground|garden|dog_park)$"]'],
  comunitario: ['nwr[amenity~"^(community_centre|social_centre)$"]'],
  cultura: ['nwr[amenity~"^(arts_centre|library|theatre|community_centre)$"]'],
};
const SERVIDORES = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

export default async function handler(req, res) {
  const lat = Number(req.query.lat), lon = Number(req.query.lon);
  const r = Math.min(3000, Math.max(200, Number(req.query.r) || 1500));
  const tema = String(req.query.tema || '');
  if (!isFinite(lat) || !isFinite(lon) || lat > -17 || lat < -56 || lon > -66 || lon < -110 || !FILTROS[tema]) {
    res.status(400).json({ error: 'Parámetros inválidos' });
    return;
  }
  const q = `[out:json][timeout:20];(${FILTROS[tema].map(f => `${f}(around:${r},${lat},${lon});`).join('')});out center tags 150;`;
  for (const url of SERVIDORES) {
    try {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), 22000);
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'perfila-web/1.0' },
        body: 'data=' + encodeURIComponent(q),
        signal: ac.signal,
      });
      clearTimeout(t);
      if (!resp.ok) continue;
      const j = await resp.json();
      const lista = (j.elements || []).map(e => {
        const g = e.center || e, tg = e.tags || {};
        return {
          id: e.type + '/' + e.id,
          lat: g.lat, lon: g.lon,
          nombre: tg.name || '',
          tipo: tg.leisure || tg.amenity || '',
          deporte: tg.sport || '',
          superficie: tg.surface || '',
          acceso: tg.access || '',
          iluminado: tg.lit || '',
        };
      }).filter(x => isFinite(x.lat) && isFinite(x.lon));
      res.setHeader('Cache-Control', 'public, s-maxage=86400');
      res.status(200).json({ fuente: 'OpenStreetMap', lista });
      return;
    } catch (e) { /* prueba el siguiente servidor */ }
  }
  res.status(502).json({ error: 'OpenStreetMap no respondió. Intenta de nuevo en unos minutos.' });
}
