// Datos públicos que el navegador necesita para conectarse a Supabase.
// La anon key es pública por diseño: la seguridad la dan las políticas RLS.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const url = process.env.SUPABASE_URL, anon = process.env.SUPABASE_ANON_KEY;
  res.status(200).json(url && anon ? { supabaseUrl: url, supabaseAnonKey: anon } : {});
}
