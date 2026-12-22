-- Projekt testowy One służy wyłącznie do logowania. One trzyma dane w swoich bazach, więc ta baza ma być pusta i zamknięta.
-- Można uruchamiać wielokrotnie. Na projekcie z danymi odmawia i niczego nie zmienia.
begin;
do $pusty$
begin
  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f')) then
    raise exception 'To nie jest pusty projekt testowy: w schemacie public są tabele. Niczego nie zmieniam.';
  end if;
  if exists (select 1 from auth.users u where coalesce(u.email, '') !~* '@example\.(test|com|net|org)$') then
    raise exception 'To nie jest pusty projekt testowy: są w nim konta spoza domeny próbnej. Niczego nie zmieniam.';
  end if;
end $pusty$;

-- Bez wejścia do schematu przez API, dziś i dla wszystkiego, co kiedyś w nim powstanie.
revoke all on schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated, service_role;

-- Każda nowa tabela dostaje RLS bez polityk, czyli zakaz, nawet gdy ktoś o tym zapomni.
create schema if not exists one_straz;
revoke all on schema one_straz from public, anon, authenticated, service_role;
create or replace function one_straz.wlacz_rls() returns event_trigger
language plpgsql security definer set search_path = pg_catalog as $fn$
declare
  t record;
begin
  for t in select object_identity from pg_event_trigger_ddl_commands() where object_type in ('table', 'partitioned table') and schema_name = 'public' loop
    execute format('alter table %s enable row level security', t.object_identity);
    execute format('revoke all on table %s from anon, authenticated, service_role', t.object_identity);
  end loop;
end $fn$;
revoke all on function one_straz.wlacz_rls() from public, anon, authenticated, service_role;
drop event trigger if exists one_wlacz_rls;
create event trigger one_wlacz_rls on ddl_command_end when tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO') execute function one_straz.wlacz_rls();
commit;
