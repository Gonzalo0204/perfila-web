-- Perfila: cuentas, planes y panel de administrador.
-- Pegar completo en Supabase > SQL Editor > Run (después de schema.sql). Se puede correr varias veces.
-- Si lo vuelves a correr, corre después planes.sql: ahí mi_cuenta() agrega el cupo del plan.
-- Al final hay UNA línea para marcar tu cuenta como administrador: cambia el correo antes de correrla.

-- 1. Cuenta de cada usuario: plan, estado y vencimiento.
create table if not exists public.cuentas (
  user_id uuid primary key references auth.users on delete cascade,
  plan    text not null default 'prueba',
  estado  text not null default 'activo' check (estado in ('activo', 'suspendido')),
  vence   date,
  nota    text,
  creado  timestamptz not null default now()
);
alter table public.cuentas enable row level security;
drop policy if exists "ver mi cuenta" on public.cuentas;
create policy "ver mi cuenta" on public.cuentas for select to authenticated using (user_id = auth.uid());
grant select on public.cuentas to authenticated;

-- Cuentas para los usuarios que ya existen, y una nueva por cada registro.
insert into public.cuentas (user_id, creado) select id, created_at from auth.users on conflict do nothing;
create or replace function public.cuenta_nueva() returns trigger
language plpgsql security definer set search_path = public as $$
begin insert into cuentas (user_id) values (new.id) on conflict do nothing; return new; end $$;
drop trigger if exists perfila_cuenta_nueva on auth.users;
create trigger perfila_cuenta_nueva after insert on auth.users for each row execute function public.cuenta_nueva();

-- 2. Administradores (solo se agregan desde aquí, nunca desde la app).
create table if not exists public.admins (user_id uuid primary key references auth.users on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid()) $$;

-- 3. Uso de IA: tokens además de llamadas.
alter table public.uso add column if not exists tok_in  bigint not null default 0;
alter table public.uso add column if not exists tok_out bigint not null default 0;

-- Permiso antes de cada llamada a Claude: 'ok', 'suspendido', 'vencido' o 'limite'.
create or replace function public.permiso_llamada() returns text
language plpgsql security definer set search_path = public as $$
declare c cuentas; n int; limite int;
begin
  if auth.uid() is null then return 'sesion'; end if;
  select * into c from cuentas where user_id = auth.uid();
  if found and c.estado = 'suspendido' then return 'suspendido'; end if;
  if found and c.vence is not null and c.vence < current_date then return 'vencido'; end if;
  limite := 400; -- llamadas diarias por usuario; se podrá variar por plan
  insert into uso (user_id, dia, llamadas) values (auth.uid(), current_date, 1)
  on conflict (user_id, dia) do update set llamadas = uso.llamadas + 1 returning llamadas into n;
  if n > limite then return 'limite'; end if;
  return 'ok';
end $$;

create or replace function public.registrar_tokens(t_in bigint, t_out bigint) returns void
language sql security definer set search_path = public as $$
  insert into uso (user_id, dia, tok_in, tok_out) values (auth.uid(), current_date, greatest(t_in, 0), greatest(t_out, 0))
  on conflict (user_id, dia) do update set tok_in = uso.tok_in + excluded.tok_in, tok_out = uso.tok_out + excluded.tok_out $$;

-- Estado de la propia cuenta (la app avisa si está suspendida o vencida).
create or replace function public.mi_cuenta() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('plan', plan, 'estado', estado, 'vence', vence, 'admin', es_admin())
  from cuentas where user_id = auth.uid() $$;

-- 4. Funciones del panel (fallan si quien llama no es administrador).
create or replace function public.admin_usuarios()
returns table (user_id uuid, email text, nombre text, institucion text, cargo text, region text,
  registro timestamptz, ultimo_ingreso timestamptz, confirmado boolean, plan text, estado text, vence date, nota text,
  proyectos bigint, ultimo_proyecto bigint, llamadas_hoy bigint, llamadas_30d bigint, tok_in_30d bigint, tok_out_30d bigint,
  llamadas_total bigint, tok_in_total bigint, tok_out_total bigint, es_admin boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo para administradores'; end if;
  return query
  select u.id, u.email::text,
    coalesce(nullif(pj.j->>'nombre', ''), u.raw_user_meta_data->>'nombre'), pj.j->>'institucion', pj.j->>'cargo', pj.j->>'region',
    u.created_at, u.last_sign_in_at, u.email_confirmed_at is not null,
    coalesce(c.plan, 'prueba'), coalesce(c.estado, 'activo'), c.vence, c.nota,
    (select count(*) from proyectos p where p.user_id = u.id),
    (select max(p.upd) from proyectos p where p.user_id = u.id),
    coalesce((select sum(x.llamadas) from uso x where x.user_id = u.id and x.dia = current_date), 0)::bigint,
    coalesce((select sum(x.llamadas) from uso x where x.user_id = u.id and x.dia > current_date - 30), 0)::bigint,
    coalesce((select sum(x.tok_in) from uso x where x.user_id = u.id and x.dia > current_date - 30), 0)::bigint,
    coalesce((select sum(x.tok_out) from uso x where x.user_id = u.id and x.dia > current_date - 30), 0)::bigint,
    coalesce((select sum(x.llamadas) from uso x where x.user_id = u.id), 0)::bigint,
    coalesce((select sum(x.tok_in) from uso x where x.user_id = u.id), 0)::bigint,
    coalesce((select sum(x.tok_out) from uso x where x.user_id = u.id), 0)::bigint,
    exists (select 1 from admins a where a.user_id = u.id)
  from auth.users u
  left join cuentas c on c.user_id = u.id
  left join lateral (select (case when f.json ~ '^\s*\{' then f.json::jsonb else '{}'::jsonb end) as j from perfiles f where f.user_id = u.id) pj on true
  order by u.created_at desc;
end $$;

create or replace function public.admin_cambiar(uid uuid, n_plan text, n_estado text, n_vence date, n_nota text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo para administradores'; end if;
  if n_estado not in ('activo', 'suspendido') then raise exception 'Estado inválido'; end if;
  if uid = auth.uid() and n_estado = 'suspendido' then raise exception 'No puedes suspender tu propia cuenta'; end if;
  insert into cuentas (user_id, plan, estado, vence, nota) values (uid, coalesce(nullif(n_plan, ''), 'prueba'), n_estado, n_vence, n_nota)
  on conflict (user_id) do update set plan = excluded.plan, estado = excluded.estado, vence = excluded.vence, nota = excluded.nota;
end $$;

revoke all on function public.es_admin(), public.permiso_llamada(), public.registrar_tokens(bigint, bigint), public.mi_cuenta(),
  public.admin_usuarios(), public.admin_cambiar(uuid, text, text, date, text), public.cuenta_nueva() from public, anon;
grant execute on function public.es_admin(), public.permiso_llamada(), public.registrar_tokens(bigint, bigint), public.mi_cuenta(),
  public.admin_usuarios(), public.admin_cambiar(uuid, text, text, date, text) to authenticated;

-- 5. Tu cuenta como administrador y con plan sin vencimiento. CAMBIA EL CORREO por el tuyo:
insert into public.admins (user_id) select id from auth.users where email = 'TU_CORREO@ejemplo.cl' on conflict do nothing;
update public.cuentas set plan = 'administrador' where user_id in (select user_id from public.admins);
