// Genera supabase/core.sql con los parámetros de core/sni_master_params.json.
// Uso: node tools/core_sql.mjs   (correrlo de nuevo cada vez que cambie el JSON)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const params = fs.readFileSync(path.join(raiz, 'core', 'sni_master_params.json'), 'utf8').trim();
JSON.parse(params);
if (params.includes('$PARAMS$')) throw new Error('El JSON no puede contener $PARAMS$');

const sql = `-- Perfila · motor Core: parámetros normativos, informes generados y archivos.
-- Pegar completo en Supabase > SQL Editor > Run (después de schema.sql y admin.sql). Se puede correr varias veces.
-- Archivo generado por tools/core_sql.mjs desde core/sni_master_params.json: no editar a mano.

-- 1. Parámetros normativos (TSD, UTM de enero, topes FRIL y menor a 5.000 UTM, prohibiciones, checklist BIP).
--    Todos los usuarios con sesión los leen; solo el administrador los cambia. /api/informe usa esta tabla
--    y, si está vacía, el archivo core/sni_master_params.json del repositorio.
create table if not exists public.parametros (
  clave         text primary key,
  json          jsonb not null,
  fuente        text,
  vigente_desde date,
  upd           timestamptz not null default now()
);
alter table public.parametros enable row level security;
drop policy if exists "leer parametros" on public.parametros;
drop policy if exists "admin parametros" on public.parametros;
create policy "leer parametros" on public.parametros for select to authenticated using (true);
create policy "admin parametros" on public.parametros for all to authenticated using (public.es_admin()) with check (public.es_admin());
grant select, insert, update, delete on public.parametros to authenticated;

insert into public.parametros (clave, json, fuente, vigente_desde) values (
  'sni_master_params',
  $PARAMS$${params}$PARAMS$::jsonb,
  'core/sni_master_params.json (Res. Ex. N° 694/2026 FRIL, Res. Ex. N° 453/2026 menor a 5.000 UTM, PCPS MDSF 2026)',
  date '2026-01-01'
) on conflict (clave) do update set json = excluded.json, fuente = excluded.fuente, vigente_desde = excluded.vigente_desde, upd = now();

-- 2. Informes generados por el motor (uno por versión). Cada usuario ve solo los suyos.
create table if not exists public.informes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  proyecto_id text,
  nombre      text,
  linea       text,
  estado      text not null default 'completo' check (estado in ('completo', 'con_observaciones')),
  qa          jsonb,
  matriz      jsonb,
  archivo_md   text,
  archivo_docx text,
  archivo_xlsx text,
  creado      timestamptz not null default now()
);
create index if not exists informes_user on public.informes (user_id, creado desc);
alter table public.informes enable row level security;
drop policy if exists "informes propios" on public.informes;
create policy "informes propios" on public.informes for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.informes to authenticated;

-- 3. Archivos de los informes (.md, .docx, .xlsx) en Storage, privados, en una carpeta por usuario: <user_id>/<archivo>.
insert into storage.buckets (id, name, public) values ('informes', 'informes', false) on conflict (id) do nothing;
drop policy if exists "informes: leer propios" on storage.objects;
drop policy if exists "informes: subir propios" on storage.objects;
drop policy if exists "informes: cambiar propios" on storage.objects;
drop policy if exists "informes: borrar propios" on storage.objects;
create policy "informes: leer propios" on storage.objects for select to authenticated
  using (bucket_id = 'informes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "informes: subir propios" on storage.objects for insert to authenticated
  with check (bucket_id = 'informes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "informes: cambiar propios" on storage.objects for update to authenticated
  using (bucket_id = 'informes' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "informes: borrar propios" on storage.objects for delete to authenticated
  using (bucket_id = 'informes' and (storage.foldername(name))[1] = auth.uid()::text);
`;
fs.writeFileSync(path.join(raiz, 'supabase', 'core.sql'), sql);
console.log('supabase/core.sql listo');
