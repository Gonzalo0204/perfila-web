-- Prueba de los límites por plan en un Postgres vacío (no en Supabase). La corre tests/test_planes.js.
create role anon; create role authenticated;
create schema auth;
create table auth.users (id uuid primary key, email text, created_at timestamptz default now(), last_sign_in_at timestamptz, email_confirmed_at timestamptz, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
grant usage on schema auth, public to authenticated;
\ir ../supabase/schema.sql
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'TU_CORREO@ejemplo.cl');
\ir ../supabase/admin.sql
\ir ../supabase/planes.sql
\ir ../supabase/planes.sql
insert into auth.users (id, email, created_at) select ('00000000-0000-0000-0000-0000000000' || lpad(i::text, 2, '0'))::uuid, 'u' || i || '@ejemplo.cl', now() from generate_series(1, 9) i;

create function u(i text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000000' || lpad(i, 2, '0'))::uuid $$;
create function soy(i text) returns void language sql as $$ select set_config('t.uid', u(i)::text, false) $$;
create function es(que text, a text, b text) returns void language plpgsql as $$ begin
  if a is distinct from b then raise exception 'FALLA %: salió %, se esperaba %', que, a, b; end if; raise notice 'ok %', que; end $$;
create function uso(p text, v text default 'fril') returns text language plpgsql as $$ declare r text; begin r := permiso_ia(p, v); if r = 'ok' then perform confirmar_ia(p); end if; return r; end $$;
-- mi_cuenta() es STABLE: esta envoltura la hace ver lo que cambió antes en la misma consulta.
create function mia(k text) returns text language plpgsql as $$ declare r text; begin r := mi_cuenta()->>k; return r; end $$;
create function rev(p text, v text) returns text language plpgsql as $$ declare r text; begin r := revisar_ia(p, v); return r; end $$;

-- Con los límites apagados nadie se detiene, pero el uso queda registrado.
select soy('1'); update cuentas set plan = 'basico' where user_id = u('1');
select es('apagado: tercer proyecto pasa', uso('p1') || uso('p2') || uso('p3', 'sni'), 'okokok');
select es('apagado: sin proyecto pasa', permiso_ia(null, null), 'ok');
select es('apagado: la app no muestra límites', mia('limites'), 'false');
-- Una prueba antigua, registrada hace un mes, no nace vencida al activar.
update cuentas set creado = now() - interval '30 days' where user_id = u('2');

select soy('0a'); select admin_limites(true);
select es('administrador sin límite', uso('a1', 'sni') || uso('a2', 'sni') || permiso_ia(null, null), 'okokok');
select es('administrador no ve límites', mia('limites'), 'false');

select soy('1');
select es('lo usado antes de activar no cuenta', mia('usados'), '0');
select es('un proyecto ya empezado sigue sin descontar', uso('p1') || mia('usados'), 'ok0');
select es('Inicial no cubre SNI', permiso_ia('n0', 'sni') || permiso_ia('n0', 's31') || permiso_ia('n0', null), 'viaviavia');
select es('sin proyecto se rechaza', permiso_ia('', 'fril'), 'sin_proyecto');
select es('dos proyectos del mes', uso('n1') || uso('n1') || uso('n2', 'c33') || mia('usados'), 'okokok2');
select es('el tercero se detiene', uso('n3') || rev('n3', 'fril'), 'cupocupo');
select es('los empezados siguen', uso('n1') || rev('n2', 'f8'), 'okok');
-- Uso 101 de un proyecto descuenta otro.
update uso_proyecto set llamadas = 100 where user_id = u('1') and proyecto = 'n1';
select es('uso 101 necesita otro cupo', uso('n1'), 'cupo');
-- Adicional comprado.
select soy('0a'); select admin_cupo_cuenta(u('1'), 1, '');
select soy('1'); select es('adicional: uno más y no dos', uso('n3') || uso('n4') || mia('extras_usados'), 'okcupo1');
-- Mes siguiente: vuelve el cupo del plan, no el adicional.
update consumos set creado = creado - interval '32 days'; update ajustes set desde = desde - interval '40 days';
select es('mes nuevo', mia('usados') || uso('n5') || uso('n6') || uso('n7'), '0okokcupo');
update ajustes set desde = now();

-- Una llamada que falla no descuenta: la reserva se libera a los 15 minutos.
select soy('2');
select es('prueba antigua no nace vencida', permiso_ia('q1', 'sni'), 'ok');
select es('reservado: otro proyecto espera', permiso_ia('q2', 'sni'), 'cupo');
update consumos set creado = now() - interval '16 minutes' where user_id = u('2');
select es('reserva liberada', mia('usados') || uso('q2', 'sni'), '0ok');
select es('prueba: 1 en total', uso('q3', 'sni') || uso('q1', 'sni'), 'cupocupo');
update ajustes set desde = now() - interval '9 days'; update cuentas set creado = now() - interval '9 days' where user_id = u('2');
select es('prueba vence a los 7 días', permiso_ia('q2', 'sni'), 'vencido');
update cuentas set plan = 'profesional' where user_id = u('2');
select es('al pagar sigue de inmediato', permiso_ia('q2', 'sni'), 'ok');
update cuentas set vence = current_date - 2 where user_id = u('2');
select es('plan vencido', permiso_ia('q2', 'sni'), 'vencido');
update cuentas set vence = null, estado = 'suspendido' where user_id = u('2');
select es('suspendido', permiso_ia('q2', 'sni'), 'suspendido');

-- Equipo municipal: 5 usuarios comparten el cupo del titular.
update cuentas set plan = 'municipal' where user_id = u('3'); update planes set cupo = 2 where plan = 'municipal';
select soy('0a'); select admin_cupo_cuenta(u(i::text), 0, 'U3@ejemplo.cl') from generate_series(4, 7) i;
do $$ begin perform admin_cupo_cuenta(u('8'), 0, 'u3@ejemplo.cl'); raise exception 'FALLA sexto usuario'; exception when others then if sqlerrm like 'FALLA%' then raise; end if; raise notice 'ok sexto usuario: %', sqlerrm; end $$;
do $$ begin perform admin_cupo_cuenta(u('3'), 0, 'u4@ejemplo.cl'); raise exception 'FALLA equipo circular'; exception when others then if sqlerrm like 'FALLA%' then raise; end if; raise notice 'ok circular: %', sqlerrm; end $$;
select soy('4'); select es('equipo usa el plan del titular', uso('m1', 'sni') || mia('nombre'), 'okMunicipal');
select soy('5'); select es('mismo id en otra cuenta descuenta aparte', uso('m1', 'sni'), 'ok');
select soy('6'); select es('cupo del equipo agotado', uso('m9', 'sni') || mia('usados'), 'cupo2');
select soy('0a'); update cuentas set estado = 'suspendido' where user_id = u('3');
select soy('4'); select es('titular suspendido detiene al equipo', permiso_ia('m1', 'sni'), 'suspendido');

-- Seguridad: un usuario no toca las tablas ni las funciones internas ni las del panel.
do $$ declare q text; begin foreach q in array array['update public.cuentas set extras = 9', 'delete from public.consumos', 'select * from public.planes', 'update public.ajustes set limites = false',
  'select public.cupo_de(auth.uid())', 'select public.evaluar_ia(auth.uid(), ''x'', ''sni'')', 'select public.admin_limites(false)', 'select public.admin_cupos()', 'select public.admin_cupo_cuenta(auth.uid(), 9, '''')'] loop
  begin set local role authenticated; execute q; raise exception 'FALLA permiso: %', q; exception when others then if sqlerrm like 'FALLA%' then raise; end if; end; reset role; end loop; raise notice 'ok permisos'; end $$;
select soy('8'); set role authenticated;
select permiso_ia('z1', 'sni'), confirmar_ia('z1'), revisar_ia('z1', 'sni'), mi_cuenta(); reset role;
-- Al apagarlos, todo vuelve a pasar, también una prueba terminada.
select soy('0a'); select admin_limites(false);
select soy('8'); update cuentas set creado = now() - interval '60 days' where user_id = u('8');
select es('apagar libera', permiso_ia('z9', 'sni'), 'ok');
select soy('0a'); select es('panel', json_array_length(admin_cupos()->'cuentas')::text, '10');
-- Solicitudes de la página de inicio (solicitudes.sql): se envían sin sesión y solo las lee el administrador.
\ir ../supabase/solicitudes.sql
\ir ../supabase/solicitudes.sql
grant usage on schema public to anon;
select set_config('t.uid', '', false); set role anon;
select enviar_solicitud('municipal', 'Persona Ficticia', 'Persona@Ejemplo.cl', 'SECPLA'), enviar_solicitud('x', 'A', 'a@b.cl', ''), enviar_solicitud('demo', 'Persona', 'sin correo', '');
do $$ begin perform * from solicitudes; raise exception 'FALLA anon lee'; exception when insufficient_privilege then null; end $$;
do $$ begin perform admin_solicitudes(); raise exception 'FALLA anon panel'; exception when insufficient_privilege then null; end $$;
reset role;
select es('una guardada y dos rechazadas', (select count(*) || min(tipo) || min(correo) from solicitudes), '1municipalpersona@ejemplo.cl');
create function llena() returns text language plpgsql as $$ declare r text; begin for i in 1..40 loop r := enviar_solicitud('demo', 'Prueba', 'p' || i || '@ejemplo.cl', ''); end loop; return r; end $$;
select es('tope por hora', llena(), 'espera'); select es('no pasa de 30', (select count(*)::text from solicitudes), '30');
select soy('8'); do $$ begin perform admin_solicitudes(); raise exception 'FALLA usuario panel'; exception when others then if sqlerrm like 'FALLA%' then raise; end if; end $$;
select soy('0a'); select admin_atender(1, true); select es('atendida queda al final', (select max(id)::text from (select id from admin_solicitudes() offset 29) x), '1');
\echo TODO_OK
