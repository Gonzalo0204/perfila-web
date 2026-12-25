-- Perfila: solicitudes de demo y cotización que llegan desde la página de inicio. Pegar completo en Supabase > SQL Editor > Run
-- (después de admin.sql). Se puede correr varias veces. Solo el administrador las lee, en Administrar > Solicitudes.
create table if not exists public.solicitudes (
  id          bigint generated always as identity primary key,
  creado      timestamptz not null default now(),
  tipo        text not null default 'demo' check (tipo in ('demo', 'municipal')),
  nombre      text not null,
  correo      text not null,
  institucion text,
  atendida    timestamptz
);
create index if not exists solicitudes_creado on public.solicitudes (creado);
alter table public.solicitudes enable row level security;
revoke all on public.solicitudes from anon, authenticated;

-- La página la llama sin sesión: por eso valida los datos y tiene tope (30 por hora en total y 3 por día por correo).
create or replace function public.enviar_solicitud(p_tipo text, p_nombre text, p_correo text, p_institucion text) returns text
language plpgsql security definer set search_path = public as $$
declare n text := trim(coalesce(p_nombre, '')); c text := lower(trim(coalesce(p_correo, '')));
begin
  if length(n) not between 2 and 120 or length(c) > 160 or c !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then return 'invalida'; end if;
  perform pg_advisory_xact_lock(hashtextextended('perfila_solicitudes', 0));
  if (select count(*) from solicitudes where correo = c and creado > now() - interval '1 day') >= 3 then return 'ok'; end if; -- ya está registrada
  if (select count(*) from solicitudes where creado > now() - interval '1 hour') >= 30 then return 'espera'; end if;
  insert into solicitudes (tipo, nombre, correo, institucion)
  values (case when p_tipo = 'municipal' then 'municipal' else 'demo' end, n, c, left(trim(coalesce(p_institucion, '')), 120));
  return 'ok';
end $$;

create or replace function public.admin_solicitudes() returns setof public.solicitudes
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo para administradores'; end if;
  return query select * from solicitudes order by atendida is not null, creado desc limit 500;
end $$;

create or replace function public.admin_atender(p_id bigint, lista boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo para administradores'; end if;
  update solicitudes set atendida = case when lista then now() end where id = p_id;
end $$;

revoke all on function public.enviar_solicitud(text, text, text, text), public.admin_solicitudes(), public.admin_atender(bigint, boolean) from public, anon, authenticated;
grant execute on function public.enviar_solicitud(text, text, text, text) to anon, authenticated;
grant execute on function public.admin_solicitudes(), public.admin_atender(bigint, boolean) to authenticated;
