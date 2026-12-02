-- 20261244_trasy_mapa.sql — MAPKI (b): linia trasy na mapie dla innych osób, tylko przy zgodzie (decyzja Filipa 2.12.2026).
--
-- Mapę własnego treningu widzi właściciel i jego trener ze śladu pobieranego na żywo, bez zapisu (blizna-465). Innym osobom mapę wolno
-- pokazać tylko przy zgodzie autora i profilu publicznym, zawsze bez początku i końca trasy. Do tego potrzebna jest zapisana linia:
--
--   trasy_mapa                — jedna linia na trening: współrzędne JUŻ UCIĘTE (400–500 m wokół startu i mety, ten sam promień co publiczny
--                               kształt), uproszczone, zakodowane. Bez czasu, tempa i punktów ze strefy ucięcia.
--   Zapis                     — tylko rolą serwera (import i dociąganie), a wyzwalacz trasy_mapa_tylko_ze_zgoda odrzuca po cichu wiersz
--                               konta bez zgody albo z profilem prywatnym (także gdy zgoda zniknęła w trakcie dociągania).
--   Kasowanie                 — wyzwalacz athletes_trasy_mapa_kasuj: cofnięcie zgody albo przejście na profil prywatny usuwa OD RAZU
--                               wszystkie linie konta. Usunięcie treningu albo konta usuwa je przez powiązanie (on delete cascade).
--   Odczyt                    — klient nie czyta tabeli (RLS włączone, zero polityk, zero uprawnień). Jedyna droga: trasa_mapa(p_log),
--                               która za KAŻDYM razem sprawdza: pytający to właściciel albo jego trener, albo autor ma profil publiczny
--                               i włączoną zgodę. Inaczej null. Oddaje linię i publiczny kształt (linia zapasowa, gdy mapa nie dojdzie).
--
-- Test po skutku (w transakcji, zawsze wycofanej): tools/trasy-mapa-test.sh (przed wdrożeniem z TM_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261244_trasy_mapa.sql"
-- Wycofanie: 20261244_WYCOFANIE_trasy_mapa.sql.

begin;

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'trasy_publiczne') then
    raise exception '20261244: brak athletes.trasy_publiczne (najpierw 20261238): nic nie zmienione'; end if;
  if to_regclass('public.trasy') is null then raise exception '20261244: brak tabeli trasy (najpierw 20261232): nic nie zmienione'; end if;
  if to_regclass('public.trasy_mapa') is not null and (select string_agg(column_name, ',' order by column_name) from information_schema.columns where table_schema = 'public' and table_name = 'trasy_mapa')
       is distinct from 'athlete_id,linia,log_id,utworzono,wersja' then
    raise exception '20261244: istniejąca tabela trasy_mapa ma inne kolumny: stan częściowy, nic nie zmienione'; end if;
end $$;

create temp table if not exists _trasy_mapa_komunikat (komunikat text) on commit drop;
truncate _trasy_mapa_komunikat;
insert into _trasy_mapa_komunikat
select case when to_regclass('public.trasy_mapa') is not null then 'trasy_mapa już była: uprawnienia, wyzwalacze i funkcja ustawione od nowa, wiersze bez zmian'
            else 'trasy_mapa: nowa tabela (pusta), wyzwalacze i funkcja odczytu; nikomu nie włączono zgody' end;

create table if not exists public.trasy_mapa (
  log_id      uuid primary key references public.training_logs(id) on delete cascade,
  athlete_id  uuid not null references public.athletes(id) on delete cascade,
  linia       text not null check (char_length(linia) between 4 and 6000),
  wersja      smallint not null default 1,
  utworzono   timestamptz not null default now()
);
create index if not exists trasy_mapa_athlete_idx on public.trasy_mapa (athlete_id);
comment on table public.trasy_mapa is 'Linia trasy do pokazania innym na mapie (20261244): współrzędne już ucięte wokół startu i mety. Tylko przy zgodzie i profilu publicznym; odczyt wyłącznie funkcją trasa_mapa().';

alter table public.trasy_mapa enable row level security;
revoke all on table public.trasy_mapa from public, anon, authenticated;

/* zapis tylko dla kont ze zgodą i profilem publicznym; inaczej wiersz po cichu nie powstaje (nie przerywamy importu treningu) */
create or replace function public.trasy_mapa_tylko_ze_zgoda() returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $f$
begin
  if not exists (select 1 from public.athletes a where a.id = new.athlete_id and a.is_public is true and a.trasy_publiczne is true) then return null; end if;
  if not exists (select 1 from public.training_logs l where l.id = new.log_id and l.athlete_id = new.athlete_id) then return null; end if;
  return new;
end $f$;
revoke all on function public.trasy_mapa_tylko_ze_zgoda() from public, anon, authenticated;
drop trigger if exists trasy_mapa_tylko_ze_zgoda on public.trasy_mapa;
create trigger trasy_mapa_tylko_ze_zgoda before insert or update on public.trasy_mapa
  for each row execute function public.trasy_mapa_tylko_ze_zgoda();

/* cofnięcie zgody albo profil prywatny: linie konta znikają od razu */
create or replace function public.athletes_trasy_mapa_kasuj() returns trigger
language plpgsql security definer
set search_path = public, pg_temp
as $f$
begin
  if new.trasy_publiczne is not true or new.is_public is not true then
    delete from public.trasy_mapa where athlete_id = new.id;
  end if;
  return null;
end $f$;
revoke all on function public.athletes_trasy_mapa_kasuj() from public, anon, authenticated;
drop trigger if exists athletes_trasy_mapa_kasuj on public.athletes;
create trigger athletes_trasy_mapa_kasuj after update of trasy_publiczne, is_public on public.athletes
  for each row when (old.trasy_publiczne is distinct from new.trasy_publiczne or old.is_public is distinct from new.is_public)
  execute function public.athletes_trasy_mapa_kasuj();

create or replace function public.trasa_mapa(p_log uuid) returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $f$
declare
  m record;
  a record;
  v_swoj boolean;
begin
  if auth.uid() is null or p_log is null then return null; end if;
  select t.log_id, t.athlete_id, t.linia into m from public.trasy_mapa t where t.log_id = p_log;
  if not found then return null; end if;
  select x.user_id, x.coach_id, x.is_public, x.trasy_publiczne into a from public.athletes x where x.id = m.athlete_id;
  if not found then return null; end if;
  v_swoj := a.user_id is not distinct from auth.uid() or a.coach_id is not distinct from auth.uid();
  /* zgoda i profil publiczny sprawdzane na żywo także dla właściciela: bez zgody linii i tak nie ma (wyzwalacz), to drugi zamek */
  if a.is_public is not true or a.trasy_publiczne is not true then return null; end if;
  return jsonb_build_object('linia', m.linia, 'swoj', v_swoj,
                            'ksztalt', (select t.ksztalt_pub from public.trasy t where t.log_id = m.log_id));
end $f$;
revoke all on function public.trasa_mapa(uuid) from public, anon;
grant execute on function public.trasa_mapa(uuid) to authenticated;

do $$ begin
  if has_table_privilege('anon', 'public.trasy_mapa', 'SELECT') or has_table_privilege('authenticated', 'public.trasy_mapa', 'SELECT')
     or has_table_privilege('authenticated', 'public.trasy_mapa', 'INSERT') or has_table_privilege('authenticated', 'public.trasy_mapa', 'DELETE') then
    raise exception '20261244: klient ma uprawnienia do tabeli trasy_mapa'; end if;
  if not (select relrowsecurity from pg_class where oid = 'public.trasy_mapa'::regclass) then raise exception '20261244: RLS wyłączone'; end if;
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'trasy_mapa') then raise exception '20261244: tabela ma politykę (ma nie mieć żadnej)'; end if;
  if has_function_privilege('anon', 'public.trasa_mapa(uuid)', 'EXECUTE') then raise exception '20261244: anon może wykonać trasa_mapa'; end if;
  if not has_function_privilege('authenticated', 'public.trasa_mapa(uuid)', 'EXECUTE') then raise exception '20261244: zalogowany nie może wykonać trasa_mapa'; end if;
  if exists (select 1 from public.trasy_mapa m join public.athletes a on a.id = m.athlete_id where a.is_public is not true or a.trasy_publiczne is not true) then
    raise exception '20261244: w tabeli są linie kont bez zgody'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _trasy_mapa_komunikat;
commit;
