-- 20261257_moderacja_spolecznosci.sql — moderacja Społeczności, część bazy: moderator może usunąć cudzy wpis albo komentarz.
--
-- 1. moderatorzy (athlete_id): lista moderatorów, pusta. Bez polityk i bez uprawnień dla przeglądarki (anon, authenticated) ani EF; czytają ją
--    tylko funkcje security definer. Filip dopisuje się sam jedną linią SQL (w repo żadnego id ani e-maila).
-- 2. moderacja_dziennik: kto (moderator), co (wpis / komentarz, id, wpis nadrzędny, czy było zdjęcie), kiedy, powód tekstowy (opcjonalny,
--    do 200 znaków). Wiersz powstaje TYLKO przy usunięciu przez moderatora; usunięcie przez autora działa jak dotąd, bez wpisu.
-- 3. wpis_usun(p_wpis_id, p_powod default null): autor albo moderator. Dla autora wynik i komunikaty bez zmian ({ ok, zdjecie_sciezka }).
--    Dla moderatora { ok, moderacja: true, zdjecie_w_kolejce } (bez ścieżki cudzego pliku). Zdjęcie usuniętego wpisu trafia do kolejki
--    pliki_do_usuniecia istniejącym wyzwalaczem wpisy_zdjecie_do_kolejki (20261254).
-- 4. wpis_komentarz_usun(p_komentarz_id, p_powod default null): jak dotąd autor komentarza albo autor wpisu, do tego moderator.
--    p_powod ma wartość domyślną, więc dotychczasowe wywołania { p_wpis_id } / { p_komentarz_id } działają bez zmian.
--    Nowa sygnatura wymaga drop + create (stare wersje jednoargumentowe znikają, uprawnienia nadane od nowa: authenticated i service_role).
-- 5. wpisy_uprawnienia_dla(uid) (a przez nią wpisy_uprawnienia()) oddaje dodatkowo pole moderator: true/false — aplikacja pokazuje wtedy
--    „Usuń (moderacja)”. Reszta pól bez zmian.
-- Test po skutku (wycofana transakcja): tools/moderacja-test.sh (przed wdrożeniem z MOD_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-moderacja-spol/supabase/migrations/20261257_moderacja_spolecznosci.sql" ; echo "kod: $?"
-- Dopisanie moderatora (Filip, ręcznie; <id profilu> = athletes.id):
--   supabase db query --linked --workdir ~/.cache/sb-audit "insert into public.moderatorzy (athlete_id) values ('<id profilu>')"
-- Wycofanie: 20261257_WYCOFANIE_moderacja_spolecznosci.sql.

begin;

do $$
begin
  if to_regclass('public.wpisy') is null or to_regclass('public.wpisy_komentarze') is null
     or to_regprocedure('public.wpisy_uprawnienia_dla(uuid)') is null or to_regprocedure('public.wpisy_zdjecie_do_kolejki()') is null
     or not exists (select 1 from pg_trigger t where t.tgrelid = 'public.wpisy'::regclass and t.tgname = 'wpisy_zdjecie_do_kolejki' and not t.tgisinternal) then
    raise exception '20261257: brak obiektów z 20261251, 20261253 albo 20261254; nic nie zmienione';
  end if;
end $$;

create table if not exists public.moderatorzy (
  athlete_id uuid primary key references public.athletes (id) on delete cascade,
  dodany_at timestamptz not null default now()
);
alter table public.moderatorzy enable row level security;
revoke all on table public.moderatorzy from public, anon, authenticated, service_role;
comment on table public.moderatorzy is 'Moderacja Społeczności (20261257): profile z prawem usuwania cudzych wpisów i komentarzy. Bez polityk; tylko funkcje security definer.';

create table if not exists public.moderacja_dziennik (
  id bigint generated always as identity primary key,
  kiedy timestamptz not null default now(),
  moderator_id uuid references public.athletes (id) on delete set null,
  rodzaj text not null,
  obiekt_id uuid not null,
  wpis_id uuid not null,
  bylo_zdjecie boolean not null default false,
  powod text,
  constraint moderacja_dziennik_rodzaj_check check (rodzaj in ('wpis', 'komentarz')),
  constraint moderacja_dziennik_powod_check check (powod is null or char_length(powod) between 1 and 200)
);
create index if not exists moderacja_dziennik_kiedy_idx on public.moderacja_dziennik (kiedy desc);
alter table public.moderacja_dziennik enable row level security;
revoke all on table public.moderacja_dziennik from public, anon, authenticated, service_role;
comment on table public.moderacja_dziennik is 'Moderacja Społeczności (20261257): usunięcia przez moderatora (kto, co, kiedy, powód). Usunięcia przez autora tu nie trafiają.';

create or replace function public.wpisy_moderator_dla(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_uid is not null and exists (
    select 1 from public.moderatorzy m join public.athletes a on a.id = m.athlete_id where a.user_id = p_uid);
$$;
comment on function public.wpisy_moderator_dla(uuid) is 'Moderacja Społeczności (20261257): czy konto (auth uid) ma którykolwiek profil na liście moderatorów. Tylko dla innych funkcji.';
revoke all on function public.wpisy_moderator_dla(uuid) from public, anon, authenticated, service_role;

create or replace function public.wpisy_uprawnienia_dla(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ath uuid; v_utw timestamptz; v_dni integer := 0; v_wiek integer := 0;
begin
  /* 20261257: dodane pole moderator; reszta jak w 20261254 */
  if p_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id, a.created_at into v_ath, v_utw from public.athletes a where a.user_id = p_uid limit 1;
  if v_ath is not null then
    select count(distinct (t.logged_at at time zone 'Europe/Warsaw')::date) into v_dni
      from public.training_logs t
     where t.athlete_id = v_ath
       and t.logged_at is not null
       and t.distance_km >= 1
       and coalesce(btrim(t.training_type), '') <> 'odpoczynek'
       and coalesce(t.training_type, '') not like '\_\_badge\_\_%';
    v_wiek := greatest(0, floor(extract(epoch from (now() - v_utw)) / 86400))::integer;
  end if;
  return jsonb_build_object('dni_treningowe', v_dni, 'wiek_konta_dni', v_wiek, 'moze_tekst', v_dni >= 1, 'moze_zdjecie', v_dni >= 3 and v_wiek >= 3,
                            'moderator', public.wpisy_moderator_dla(p_uid));
end $$;

drop function if exists public.wpis_usun(uuid);
create or replace function public.wpis_usun(p_wpis_id uuid, p_powod text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ja uuid; v_autor uuid; v_zdj text; v_powod text;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then
    raise exception 'WPIS_USUN_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  select w.athlete_id, w.zdjecie_sciezka into v_autor, v_zdj from public.wpisy w where w.id = p_wpis_id for update;
  if v_autor is null or (v_autor <> v_ja and not public.wpisy_moderator_dla(auth.uid())) then
    raise exception 'WPIS_USUN_BRAK: nie ma takiego wpisu albo nie jest Twój';
  end if;
  if v_autor <> v_ja then
    v_powod := nullif(btrim(p_powod), '');
    if char_length(v_powod) > 200 then
      raise exception 'MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków';
    end if;
  end if;
  delete from public.spolecznosc_brawa b where b.klucz = 'p:' || p_wpis_id::text;
  delete from public.notifications n where n.type = 'brawa' and n.klucz = 'p:' || p_wpis_id::text;
  delete from public.wpisy w where w.id = p_wpis_id;
  if v_autor = v_ja then
    return jsonb_build_object('ok', true, 'zdjecie_sciezka', v_zdj);
  end if;
  insert into public.moderacja_dziennik (moderator_id, rodzaj, obiekt_id, wpis_id, bylo_zdjecie, powod)
  values (v_ja, 'wpis', p_wpis_id, p_wpis_id, v_zdj is not null, v_powod);
  return jsonb_build_object('ok', true, 'moderacja', true, 'zdjecie_w_kolejce', v_zdj is not null);
end $$;
comment on function public.wpis_usun(uuid, text) is 'Wpisy (20261257): usuwa wpis autora albo, dla moderatora, dowolny wpis z wierszem w moderacja_dziennik. p_powod tylko dla moderatora.';
revoke all on function public.wpis_usun(uuid, text) from public, anon;
grant execute on function public.wpis_usun(uuid, text) to authenticated, service_role;

drop function if exists public.wpis_komentarz_usun(uuid);
create or replace function public.wpis_komentarz_usun(p_komentarz_id uuid, p_powod text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_ja uuid; v_autor uuid; v_wpis uuid; v_autor_wpisu uuid; v_powod text;
begin
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;
  if v_ja is null then raise exception 'KOMENTARZ_USUN_BRAK_KONTA: konto nie ma profilu zawodnika'; end if;
  select c.athlete_id, c.wpis_id, w.athlete_id into v_autor, v_wpis, v_autor_wpisu
    from public.wpisy_komentarze c join public.wpisy w on w.id = c.wpis_id
   where c.id = p_komentarz_id for update of c;
  if v_autor is null or (v_ja <> v_autor and v_ja <> v_autor_wpisu and not public.wpisy_moderator_dla(auth.uid())) then
    raise exception 'KOMENTARZ_USUN_BRAK: nie ma takiego komentarza albo nie możesz go usunąć';
  end if;
  if v_ja = v_autor or v_ja = v_autor_wpisu then
    delete from public.wpisy_komentarze c where c.id = p_komentarz_id;
    return jsonb_build_object('ok', true);
  end if;
  v_powod := nullif(btrim(p_powod), '');
  if char_length(v_powod) > 200 then
    raise exception 'MODERACJA_POWOD_ZA_DLUGI: powód najwyżej 200 znaków';
  end if;
  delete from public.wpisy_komentarze c where c.id = p_komentarz_id;
  insert into public.moderacja_dziennik (moderator_id, rodzaj, obiekt_id, wpis_id, powod)
  values (v_ja, 'komentarz', p_komentarz_id, v_wpis, v_powod);
  return jsonb_build_object('ok', true, 'moderacja', true);
end $$;
comment on function public.wpis_komentarz_usun(uuid, text) is 'Wpisy (20261257): autor komentarza albo autor wpisu jak dotąd; moderator dowolny komentarz z wierszem w moderacja_dziennik.';
revoke all on function public.wpis_komentarz_usun(uuid, text) from public, anon;
grant execute on function public.wpis_komentarz_usun(uuid, text) to authenticated, service_role;

notify pgrst, 'reload schema';

do $$
declare f text; r text; t text;
begin
  foreach f in array array['public.wpis_usun(uuid,text)', 'public.wpis_komentarz_usun(uuid,text)'] loop
    if has_function_privilege('anon', f, 'EXECUTE') or not has_function_privilege('authenticated', f, 'EXECUTE') then
      raise exception 'moderacja: złe uprawnienia %', f;
    end if;
  end loop;
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    if has_function_privilege(r, 'public.wpisy_moderator_dla(uuid)', 'EXECUTE') then raise exception 'moderacja: wpisy_moderator_dla wykonywalna przez %', r; end if;
    foreach t in array array['public.moderatorzy', 'public.moderacja_dziennik'] loop
      if has_table_privilege(r, t, 'SELECT, INSERT, UPDATE, DELETE') then raise exception 'moderacja: % ma dostęp do %', r, t; end if;
    end loop;
  end loop;
  if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in ('wpis_usun', 'wpis_komentarz_usun', 'wpisy_moderator_dla', 'wpisy_uprawnienia_dla')
         and p.prosecdef and 'search_path=""' = any (coalesce(p.proconfig, array[]::text[]))) <> 4
     or (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('wpis_usun', 'wpis_komentarz_usun')) <> 2 then
    raise exception 'moderacja: funkcje bez security definer, bez pustego search_path albo z drugą wersją';
  end if;
  if exists (select 1 from pg_class c where c.oid in ('public.moderatorzy'::regclass, 'public.moderacja_dziennik'::regclass) and not c.relrowsecurity)
     or exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('moderatorzy', 'moderacja_dziennik')) then
    raise exception 'moderacja: tabele bez RLS albo z polityką';
  end if;
end $$;

select 'moderacja: moderatorzy (pusta), moderacja_dziennik, wpis_usun i wpis_komentarz_usun dla autora albo moderatora (p_powod), wpisy_uprawnienia.moderator' as komunikat;
commit;
