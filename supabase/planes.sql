-- Perfila: límites por plan. Pegar completo en Supabase > SQL Editor > Run (después de schema.sql y admin.sql).
-- Se puede correr varias veces: no borra datos ni cambia los valores ya editados en la tabla planes.
-- Los límites parten APAGADOS: se registra el uso, pero no se detiene a nadie hasta activarlos en Administrar > Planes.
--
-- Qué se cuenta: un "preinversional con IA" es un proyecto en el que se usó la IA. Se descuenta una sola vez, la primera vez,
-- e incluye 100 usos de IA (unas 7 redacciones completas), aunque se siga trabajando en él otro mes. Desde el uso 101 descuenta otro.
-- Una llamada que falla no descuenta: el cupo queda reservado 15 minutos y solo se confirma cuando la IA responde.

-- 1. Planes. cupo null = sin límite; vias null = todas; periodo 'mes' (mes calendario) o 'total'; dias = duración de la prueba.
create table if not exists public.planes (
  plan     text primary key,
  nombre   text not null,
  cupo     int,
  periodo  text not null default 'mes' check (periodo in ('mes', 'total')),
  vias     text[],
  dias     int,
  usuarios int not null default 1,
  orden    int not null default 0
);
insert into public.planes (plan, nombre, cupo, periodo, vias, dias, usuarios, orden) values
  ('prueba',        'Prueba',        1,    'total', null,                     7,    1, 1),
  ('basico',        'Inicial',       2,    'mes',   array['fril','c33','f8'], null, 1, 2),
  ('profesional',   'Profesional',   4,    'mes',   null,                     null, 1, 3),
  ('municipal',     'Municipal',     25,   'mes',   null,                     null, 5, 4),
  ('administrador', 'Administrador', null, 'mes',   null,                     null, 1, 5)
on conflict (plan) do nothing;

-- 2. Interruptor general. desde = momento en que se activaron: lo usado antes no cuenta.
create table if not exists public.ajustes (
  id      boolean primary key default true check (id),
  limites boolean not null default false,
  desde   timestamptz not null default now()
);
insert into public.ajustes (id) values (true) on conflict do nothing;

-- 3. Cuentas: preinversionales adicionales comprados y equipo (titular = cuenta que paga y reparte el cupo).
alter table public.cuentas add column if not exists extras int not null default 0;
alter table public.cuentas add column if not exists titular uuid references auth.users on delete set null;

-- 4. Consumo: una fila por cada preinversional descontado (bloque 0 = primeros 100 usos del proyecto, 1 = los 100 siguientes…).
create table if not exists public.consumos (
  user_id    uuid not null references auth.users on delete cascade,
  proyecto   text not null,
  bloque     int  not null default 0,
  titular    uuid not null references auth.users on delete cascade,
  via        text,
  tipo       text not null default 'plan' check (tipo in ('plan', 'extra')),
  confirmado boolean not null default false,
  creado     timestamptz not null default now(),
  primary key (user_id, proyecto, bloque)
);
create index if not exists consumos_titular on public.consumos (titular, creado);
create table if not exists public.uso_proyecto (
  user_id  uuid not null references auth.users on delete cascade,
  proyecto text not null,
  llamadas int  not null default 0,
  primary key (user_id, proyecto)
);

-- Nadie lee ni escribe estas tablas directamente: solo las funciones de abajo.
alter table public.planes enable row level security;
alter table public.ajustes enable row level security;
alter table public.consumos enable row level security;
alter table public.uso_proyecto enable row level security;
revoke all on public.planes, public.ajustes, public.consumos, public.uso_proyecto from anon, authenticated;

-- 5. Situación de una cuenta: plan vigente (el del titular, si es de un equipo), vencimiento y cupo usado.
create or replace function public.cupo_de(uid uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare c cuentas; t cuentas; p planes; a ajustes; ini timestamptz; v date; n_plan int; n_extra int;
begin
  select * into a from ajustes;
  select * into c from cuentas where user_id = uid;
  if not found then return null; end if;
  t := c;
  if c.titular is not null then select * into t from cuentas where user_id = c.titular; end if;
  select * into p from planes where plan = t.plan;
  ini := a.desde;
  if coalesce(p.periodo, 'mes') = 'mes' then
    ini := greatest(ini, date_trunc('month', now() at time zone 'America/Santiago') at time zone 'America/Santiago');
  end if;
  -- La prueba vence a los días del plan, contados desde el registro o desde que se activaron los límites (lo último).
  v := coalesce(t.vence, case when a.limites and p.dias is not null
    then (greatest(t.creado, a.desde) at time zone 'America/Santiago')::date + p.dias end);
  select count(*) filter (where x.tipo = 'plan' and x.creado >= ini), count(*) filter (where x.tipo = 'extra') into n_plan, n_extra
  from consumos x where x.titular = t.user_id and (x.confirmado or x.creado > now() - interval '15 minutes');
  return json_build_object('titular', t.user_id, 'plan', t.plan, 'nombre', coalesce(p.nombre, t.plan),
    'estado', case when c.estado = 'suspendido' then c.estado else t.estado end,
    'vence', v, 'limites', a.limites and p.cupo is not null, 'cupo', p.cupo, 'periodo', p.periodo, 'usados', n_plan,
    'extras', t.extras, 'extras_usados', n_extra, 'vias', p.vias, 'equipo', c.titular is not null);
end $$;

-- Decide sin descontar nada. ok_plan y ok_extra = descontaría uno; ok = no descuenta; el resto son motivos de rechazo.
create or replace function public.evaluar_ia(uid uuid, p_proyecto text, p_via text) returns text
language plpgsql stable security definer set search_path = public as $$
declare q json; b int; hoy date := (now() at time zone 'America/Santiago')::date;
begin
  q := cupo_de(uid);
  if q is null then return 'ok'; end if;
  if q->>'estado' = 'suspendido' then return 'suspendido'; end if;
  if (q->>'vence')::date < hoy then return 'vencido'; end if;
  if coalesce(p_proyecto, '') <> '' then
    select coalesce((select llamadas from uso_proyecto where user_id = uid and proyecto = p_proyecto), 0) / 100 into b;
  end if;
  if not (q->>'limites')::boolean or exists (select 1 from admins where user_id = uid) then
    return case when b is null then 'ok' else 'ok_plan' end;
  end if;
  if b is null then return 'sin_proyecto'; end if;
  if json_typeof(q->'vias') = 'array' and not exists (select 1 from json_array_elements_text(q->'vias') x where x = p_via) then return 'via'; end if;
  if exists (select 1 from consumos where user_id = uid and proyecto = p_proyecto and bloque = b
    and (confirmado or creado > now() - interval '15 minutes')) then return 'ok'; end if;
  if (q->>'usados')::int < (q->>'cupo')::int then return 'ok_plan'; end if;
  if (q->>'extras_usados')::int < (q->>'extras')::int then return 'ok_extra'; end if;
  return 'cupo';
end $$;

-- 6. Lo que usa la app: consultar antes de empezar (no descuenta).
create or replace function public.revisar_ia(p_proyecto text, p_via text) returns text
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then 'sesion' else regexp_replace(evaluar_ia(auth.uid(), left(p_proyecto, 100), p_via), '^ok_.*', 'ok') end $$;

-- 7. Lo que usa el servidor (api/claude.js): permiso con reserva del cupo, y confirmación cuando la IA respondió.
create or replace function public.permiso_ia(p_proyecto text, p_via text) returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); r text; d text; t uuid; b int;
begin
  if uid is null then return 'sesion'; end if;
  p_proyecto := left(p_proyecto, 100);
  select coalesce(titular, user_id) into t from cuentas where user_id = uid;
  t := coalesce(t, uid);
  perform pg_advisory_xact_lock(hashtextextended(t::text, 0)); -- dos proyectos a la vez no pasan con el mismo cupo
  r := evaluar_ia(uid, p_proyecto, p_via);
  if r not like 'ok%' then return r; end if;
  d := permiso_llamada(); -- suspensión, vencimiento y tope diario de llamadas (admin.sql)
  if d <> 'ok' then return d; end if;
  if r <> 'ok' then
    select coalesce((select llamadas from uso_proyecto where user_id = uid and proyecto = p_proyecto), 0) / 100 into b;
    insert into consumos (user_id, proyecto, bloque, titular, via, tipo)
    values (uid, p_proyecto, b, t, left(p_via, 20), case when r = 'ok_extra' then 'extra' else 'plan' end)
    on conflict (user_id, proyecto, bloque) do update
      set titular = excluded.titular, via = excluded.via, tipo = excluded.tipo, creado = now()
      where not consumos.confirmado and consumos.creado <= now() - interval '15 minutes';
  end if;
  return 'ok';
end $$;

create or replace function public.confirmar_ia(p_proyecto text) returns void
language plpgsql security definer set search_path = public as $$
declare b int;
begin
  if auth.uid() is null or coalesce(p_proyecto, '') = '' then return; end if;
  insert into uso_proyecto (user_id, proyecto, llamadas) values (auth.uid(), left(p_proyecto, 100), 1)
  on conflict (user_id, proyecto) do update set llamadas = uso_proyecto.llamadas + 1 returning (llamadas - 1) / 100 into b;
  update consumos set confirmado = true where user_id = auth.uid() and proyecto = left(p_proyecto, 100) and bloque = b and not confirmado;
end $$;

-- Estado de la propia cuenta: lo de siempre más el cupo del plan.
create or replace function public.mi_cuenta() returns json
language sql stable security definer set search_path = public as $$
  select (cupo_de(user_id)::jsonb - 'titular' || jsonb_build_object('admin', es_admin(),
    'limites', (cupo_de(user_id)->>'limites')::boolean and not es_admin()))::json
  from cuentas where user_id = auth.uid() $$;

-- 8. Panel de administración.
create or replace function public.admin_cupos() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo para administradores'; end if;
  return json_build_object(
    'limites', (select limites from ajustes), 'desde', (select desde from ajustes),
    'planes', (select json_agg(p order by p.orden) from planes p),
    'cuentas', (select json_agg(json_build_object('user_id', c.user_id, 'titular', c.titular, 'cupo', cupo_de(c.user_id))) from cuentas c));
end $$;

create or replace function public.admin_limites(activar boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo para administradores'; end if;
  update ajustes set desde = case when activar and not limites then now() else desde end, limites = activar where id;
end $$;

-- Preinversionales adicionales (n_extras = total comprado) y equipo (n_titular = correo de la cuenta que paga, vacío = ninguna).
create or replace function public.admin_cupo_cuenta(uid uuid, n_extras int, n_titular text) returns void
language plpgsql security definer set search_path = public as $$
declare t uuid; m int;
begin
  if not es_admin() then raise exception 'Solo para administradores'; end if;
  if coalesce(n_extras, 0) < 0 then raise exception 'Los adicionales no pueden ser negativos'; end if;
  if coalesce(trim(n_titular), '') <> '' then
    select id into t from auth.users where lower(email) = lower(trim(n_titular));
    if t is null then raise exception 'No hay una cuenta con el correo %', trim(n_titular); end if;
    if t = uid then raise exception 'Una cuenta no puede ser su propio titular'; end if;
    if exists (select 1 from cuentas where user_id = t and titular is not null) then raise exception 'Esa cuenta ya pertenece a otro equipo'; end if;
    if exists (select 1 from cuentas where titular = uid) then raise exception 'Esta cuenta ya es titular de un equipo'; end if;
    select p.usuarios into m from cuentas c join planes p on p.plan = c.plan where c.user_id = t;
    if (select count(*) from cuentas where titular = t and user_id <> uid) + 2 > coalesce(m, 1) then
      raise exception 'El plan de esa cuenta admite % usuario(s)', coalesce(m, 1); end if;
  end if;
  update cuentas set extras = coalesce(n_extras, 0), titular = t where user_id = uid;
end $$;

revoke all on function public.cupo_de(uuid), public.evaluar_ia(uuid, text, text), public.revisar_ia(text, text), public.permiso_ia(text, text),
  public.confirmar_ia(text), public.mi_cuenta(), public.admin_cupos(), public.admin_limites(boolean), public.admin_cupo_cuenta(uuid, int, text)
  from public, anon, authenticated;
grant execute on function public.revisar_ia(text, text), public.permiso_ia(text, text), public.confirmar_ia(text), public.mi_cuenta(),
  public.admin_cupos(), public.admin_limites(boolean), public.admin_cupo_cuenta(uuid, int, text) to authenticated;
