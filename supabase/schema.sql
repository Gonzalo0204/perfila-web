-- Perfila: tablas por usuario. Pegar completo en Supabase > SQL Editor > Run.
-- Cada usuario solo puede leer y escribir sus propias filas (Row Level Security).

create table if not exists public.perfiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  json    text   not null,
  upd     bigint
);

create table if not exists public.proyectos (
  user_id uuid   not null default auth.uid() references auth.users on delete cascade,
  id      text   not null,
  json    text   not null,
  nombre  text,
  upd     bigint,
  primary key (user_id, id)
);

alter table public.perfiles  enable row level security;
alter table public.proyectos enable row level security;

drop policy if exists "perfil propio"    on public.perfiles;
drop policy if exists "proyectos propios" on public.proyectos;
create policy "perfil propio"     on public.perfiles  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "proyectos propios" on public.proyectos for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Permisos para usuarios con sesión (los proyectos nuevos de Supabase no los dan solos).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.perfiles, public.proyectos to authenticated;

-- Uso diario de los agentes (lo descuenta el servidor antes de cada llamada a Claude).
create table if not exists public.uso (
  user_id  uuid not null references auth.users on delete cascade,
  dia      date not null default current_date,
  llamadas int  not null default 0,
  primary key (user_id, dia)
);
alter table public.uso enable row level security;
drop policy if exists "ver mi uso" on public.uso;
create policy "ver mi uso" on public.uso for select to authenticated using (user_id = auth.uid());
grant select on public.uso to authenticated;

-- Límite diario de llamadas a Claude por usuario. Cámbialo aquí cuando haya planes.
create or replace function public.consumir_llamada()
returns boolean
language plpgsql security definer set search_path = public
as $$
declare n int; limite constant int := 400;
begin
  if auth.uid() is null then return false; end if;
  insert into uso (user_id, dia, llamadas) values (auth.uid(), current_date, 1)
  on conflict (user_id, dia) do update set llamadas = uso.llamadas + 1
  returning llamadas into n;
  return n <= limite;
end $$;
revoke all on function public.consumir_llamada() from public, anon;
grant execute on function public.consumir_llamada() to authenticated;
