-- 20261234_spolecznosc_tablica.sql — tablica Społeczności (E1 przebudowy, plan raporty\okno-2.md 30.11; decyzje Filipa 30.11) i reguła odznak w kaflu.
--
-- spolecznosc_tablica(p_przed, p_przed_klucz, p_ile, p_zakres) oddaje JEDEN obiekt dla strony Społeczność (front w E2):
--   zdarzenia   — najwyżej p_ile (1–50, domyślnie 20) zdarzeń z ostatnich 7 dni, od najnowszych, już złożonych:
--                 trening   — rodzaj (typ) i km treningu, bez odpoczynku i wpisów odznak;
--                 zapis     — zapis na bieg wirtualny akcji: nazwa i slug biegu, wybrany dystans;
--                 ukonczenie — ukończony bieg wirtualny: nazwa i slug biegu, dystans wyniku, BEZ czasu;
--                 odznaki   — odznaki jednej osoby z jednej doby warszawskiej w jednym wierszu (do 5 identyfikatorów + ile);
--                 każde z: rodzaj, klucz (kursor), id profilu, imie, miasto, kiedy;
--   dalej       — {kiedy, klucz} ostatniego zdarzenia, gdy są starsze (następna strona: p_przed = kiedy, p_przed_klucz = klucz), inaczej null;
--   dla_ciebie  — tylko na pierwszej stronie: do 3 osób z profilem publicznym, które w 7 dni zaczęły obserwować pytającego (nikt poza nim tego nie widzi).
--   p_zakres    — 'obserwowani' = tylko osoby, które pytający obserwuje; każda inna wartość = wszyscy.
--
-- ZASADY (decyzje Filipa 30.11 i plan §2):
--   * tylko profile publiczne (athletes.is_public), czytane na żywo: przestawienie na prywatny działa od razu, także w „obserwowanych”;
--   * bez zdarzeń konta, które pyta (auth.uid());
--   * imię = pierwsze słowo full_name; z '@' albo krótsze niż 3 znaki → 'Zawodnik' (ta sama reguła co kafel); nigdy imię z zapisu na bieg;
--   * zapis i ukończenie biegu tylko: rodzaj 'ja' (nigdy dzieci), zgoda na imię, bez wycofanych, bieg nie szkic, akcja nie testowa; bez czasu i numeru;
--   * wpisy organizatora (osoby bez konta, akcja_bieg_wyniki_org) nie mają profilu, więc nigdy się tu nie pojawią;
--   * odznaki: bez 'akcja-sponsor' (deklaracja stawki za km = informacja o pieniądzach, na stałe) i 'pionier_biegamy' (nadawana wszystkim naraz);
--     bez 'bieg-…' (ukończenie biegu ma własny wiersz przy zgodzie na imię);
--   * NIE oddaje: nazwiska, tempa, czasu, tętna, przewyższenia, odczucia, komentarza, linków, identyfikatorów zewnętrznych, awatara, kwot.
-- Ta sama reguła odznak (spolecznosc_odznaka_jawna) wchodzi do spolecznosc_dzis(): kafel bez sponsora i Pioniera; reszta kafla co do znaku jak w bazie.
-- Indeksy po czasie (training_logs.logged_at, achievements.earned_at): tablica stronicuje po czasie.
--
-- DOSTĘP: spolecznosc_tablica SECURITY DEFINER (czyta z pominięciem RLS, oddaje tylko pola wyżej), pusty search_path, EXECUTE tylko authenticated.
--   Pomocniki spolecznosc_imie i spolecznosc_odznaka_jawna bez EXECUTE dla public, anon i authenticated (wołają je tylko funkcje wyżej).
-- STANY: pierwsze uruchomienie → utworzone; ponowne → funkcje podmienione, indeksy bez zmian; komunikat w wyniku (db query nie pokazuje notice).
--   Brak spolecznosc_dzis() (20261228 niewdrożona albo wycofana) → wyjątek, nic nie zmienione. Wyjątek też, gdy asercje uprawnień nie przejdą.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/spolecznosc-tablica-test.sh (przed wdrożeniem z SPT_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261234_spolecznosc_tablica.sql"
-- Wycofanie: 20261234_WYCOFANIE_spolecznosc_tablica.sql (kafel wraca do wersji sprzed tej migracji co do znaku).

begin;

do $$ begin
  if to_regprocedure('public.spolecznosc_dzis()') is null then
    raise exception '20261234: brak spolecznosc_dzis() — najpierw 20261228; nic nie zmienione';
  end if;
end $$;

create temp table if not exists _spol_tablica_komunikat (komunikat text) on commit drop;
truncate _spol_tablica_komunikat;
insert into _spol_tablica_komunikat
select case when to_regprocedure('public.spolecznosc_tablica(timestamptz, text, integer, text)') is null
            then 'utworzono spolecznosc_tablica(); kafel: odznaki bez sponsora i Pioniera; indeksy po czasie: '
                 || case when to_regclass('public.training_logs_logged_at_idx') is null then 'utworzone' else 'już były' end
            else 'spolecznosc_tablica() już była: funkcje podmienione na tę wersję, uprawnienia ustawione na nowo, indeksy bez zmian' end;

create or replace function public.spolecznosc_odznaka_jawna(p_badge text)
returns boolean
language sql immutable parallel safe
set search_path = ''
as $fn$
  select p_badge is not null and p_badge not in ('akcja-sponsor', 'pionier_biegamy')
$fn$;
comment on function public.spolecznosc_odznaka_jawna(text) is 'Społeczność (20261234): odznaka do pokazania innym; bez akcja-sponsor (pieniądze) i pionier_biegamy (nadawana wszystkim naraz).';
revoke all on function public.spolecznosc_odznaka_jawna(text) from public, anon, authenticated;

create or replace function public.spolecznosc_imie(p_pelne text)
returns text
language sql immutable parallel safe
set search_path = ''
as $fn$
  select case when position('@' in coalesce(p_pelne, '')) > 0
                or char_length(coalesce((regexp_split_to_array(regexp_replace(coalesce(p_pelne, ''), '^\s+|\s+$', '', 'g'), '\s+'))[1], '')) < 3
              then 'Zawodnik'
              else left((regexp_split_to_array(regexp_replace(p_pelne, '^\s+|\s+$', '', 'g'), '\s+'))[1], 30) end
$fn$;
comment on function public.spolecznosc_imie(text) is 'Społeczność (20261234): pierwsze imię do pokazania innym, ta sama reguła co spolecznosc_dzis().';
revoke all on function public.spolecznosc_imie(text) from public, anon, authenticated;

create or replace function public.spolecznosc_tablica(p_przed timestamptz default null, p_przed_klucz text default null,
                                                      p_ile integer default 20, p_zakres text default 'wszyscy')
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $fn$
declare
  v_ile integer := least(50, greatest(1, coalesce(p_ile, 20)));
  v_obserwowani boolean := p_zakres is not distinct from 'obserwowani';
  v_od timestamptz := now() - interval '7 days';
  v_ja uuid;
  v_lista jsonb;
  v_dalej jsonb;
  v_dla jsonb;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;

  with osoby as (
    select a.id, public.spolecznosc_imie(a.full_name) as imie, nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto
      from public.athletes a
     where a.is_public is true
       and a.user_id is distinct from auth.uid()
       and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))
  ),
  zdarzenia as (
    select 'trening'::text as rodzaj, 't:' || l.id::text as klucz, l.athlete_id as id, l.logged_at as kiedy,
           jsonb_build_object('typ', left(btrim(l.training_type), 40),
                              'km', case when l.distance_km > 0 then round(l.distance_km::numeric, 2) end) as dane
      from public.training_logs l
      join osoby o on o.id = l.athlete_id
     where l.logged_at > v_od and l.logged_at <= now()
       and l.training_type is not null
       and l.training_type not like '\_\_badge\_\_%'
       and lower(btrim(l.training_type)) <> 'odpoczynek'
    union all
    select 'zapis', 'z:' || u.id::text, u.konto_id, u.utworzono,
           jsonb_build_object('bieg', left(b.nazwa, 80), 'slug', b.slug, 'km', coalesce(u.dystans_km::numeric, u.dystans_wlasny_km))
      from public.akcja_bieg_uczestnicy u
      join osoby o on o.id = u.konto_id
      join public.akcja_biegi b on b.id = u.bieg_id
      join public.akcje ak on ak.slug = b.akcja_slug
     where u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null
       and b.status <> 'szkic' and ak.testowa is not true
       and u.utworzono > v_od and u.utworzono <= now()
    union all
    select 'ukonczenie', 'u:' || u.id::text, u.konto_id, u.ukonczony_at,
           jsonb_build_object('bieg', left(b.nazwa, 80), 'slug', b.slug, 'km', coalesce(u.wynik_dystans_km::numeric, u.dystans_wlasny_km))
      from public.akcja_bieg_uczestnicy u
      join osoby o on o.id = u.konto_id
      join public.akcja_biegi b on b.id = u.bieg_id
      join public.akcje ak on ak.slug = b.akcja_slug
     where u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null
       and b.status <> 'szkic' and ak.testowa is not true
       and u.ukonczony_at > v_od and u.ukonczony_at <= now()
    union all
    select 'odznaki', 'o:' || ac.athlete_id::text || ':' || ((ac.earned_at at time zone 'Europe/Warsaw')::date)::text, ac.athlete_id, max(ac.earned_at),
           jsonb_build_object('odznaki', to_jsonb((array_agg(ac.badge_id order by ac.earned_at desc, ac.badge_id))[1:5]), 'ile', count(*))
      from public.achievements ac
      join osoby o on o.id = ac.athlete_id
     where ac.earned_at > v_od and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
       and ac.badge_id not like 'bieg-%'
     group by ac.athlete_id, (ac.earned_at at time zone 'Europe/Warsaw')::date
  )
  select jsonb_agg(jsonb_build_object('rodzaj', s.rodzaj, 'klucz', s.klucz, 'id', s.id, 'imie', o.imie, 'miasto', o.miasto, 'kiedy', s.kiedy) || s.dane
                   order by s.kiedy desc, s.klucz collate "C" desc)
    into v_lista
    from (select z.* from zdarzenia z
           where p_przed is null or z.kiedy < p_przed or (z.kiedy = p_przed and z.klucz collate "C" < coalesce(p_przed_klucz, '') collate "C")
           order by z.kiedy desc, z.klucz collate "C" desc
           limit v_ile + 1) s
    join osoby o on o.id = s.id;

  v_lista := coalesce(v_lista, '[]'::jsonb);
  if jsonb_array_length(v_lista) > v_ile then
    v_dalej := jsonb_build_object('kiedy', v_lista->(v_ile - 1)->'kiedy', 'klucz', v_lista->(v_ile - 1)->'klucz');
    v_lista := v_lista - v_ile;
  end if;

  if p_przed is null then
    v_dla := '[]'::jsonb;
    if v_ja is not null then
      select coalesce(jsonb_agg(jsonb_build_object('rodzaj', 'obserwuje', 'id', x.id, 'imie', x.imie, 'kiedy', x.kiedy) order by x.kiedy desc), '[]'::jsonb)
        into v_dla
        from (select a.id, public.spolecznosc_imie(a.full_name) as imie, f.created_at as kiedy
                from public.follows f
                join public.athletes a on a.id = f.follower_id
               where f.following_id = v_ja and a.is_public is true
                 and f.created_at > v_od and f.created_at <= now()
               order by f.created_at desc
               limit 3) x;
    end if;
  end if;

  return jsonb_build_object('zdarzenia', v_lista, 'dalej', v_dalej, 'dla_ciebie', v_dla);
end $fn$;
comment on function public.spolecznosc_tablica(timestamptz, text, integer, text) is 'Tablica Społeczności (20261234): zdarzenia profili publicznych z 7 dni (treningi, zapisy i ukończenia biegu wirtualnego przy zgodzie na imię, odznaki bez sponsora i Pioniera), kursor po czasie, „obserwowani”, „dla Ciebie”.';
revoke all on function public.spolecznosc_tablica(timestamptz, text, integer, text) from public, anon;
grant execute on function public.spolecznosc_tablica(timestamptz, text, integer, text) to authenticated;

-- ── kafel: ta sama reguła odznak (sponsor i Pionier nigdy), reszta co do znaku jak w bazie 30.11 ──
CREATE OR REPLACE FUNCTION public.spolecznosc_dzis()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with osoby as (
    select a.id,
           case when position('@' in coalesce(a.full_name, '')) > 0
                  or char_length(coalesce((regexp_split_to_array(regexp_replace(coalesce(a.full_name, ''), '^\s+|\s+$', '', 'g'), '\s+'))[1], '')) < 3
                then 'Zawodnik'
                else left((regexp_split_to_array(regexp_replace(a.full_name, '^\s+|\s+$', '', 'g'), '\s+'))[1], 30) end as imie,
           nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto
      from public.athletes a
     where a.is_public is true
       and a.user_id is distinct from auth.uid()
  ),
  biegi as (
    select l.athlete_id, l.training_type, l.distance_km, l.logged_at
      from public.training_logs l
      join osoby o on o.id = l.athlete_id
     where l.logged_at > now() - interval '24 hours'
       and l.logged_at <= now()
       and l.training_type not like '\_\_badge\_\_%'
       and public.is_run_type(l.training_type)
  ),
  ostatnie as (
    select b.athlete_id, b.training_type, b.distance_km, b.logged_at
      from (select distinct on (x.athlete_id) x.athlete_id, x.training_type, x.distance_km, x.logged_at
              from biegi x
             order by x.athlete_id, x.logged_at desc) b
     order by b.logged_at desc
     limit 2
  ),
  miasta as (
    select o.miasto, count(distinct b.athlete_id) as n
      from biegi b
      join osoby o on o.id = b.athlete_id
     where o.miasto is not null
     group by o.miasto
     order by n desc, o.miasto
     limit 3
  ),
  odznaka as (
    select ac.athlete_id, ac.badge_id, ac.earned_at,
           (ac.badge_id like 'akcja-%' or ac.badge_id like 'bieg-%') as akcji
      from public.achievements ac
      join osoby o on o.id = ac.athlete_id
     where ac.earned_at > now() - interval '7 days'
       and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
     order by akcji, ac.earned_at desc
     limit 1
  )
  select jsonb_build_object(
    'osob', (select count(distinct b.athlete_id) from biegi b),
    'km', (select round(coalesce(sum(b.distance_km), 0)::numeric, 1) from biegi b),
    'miasta', coalesce((select jsonb_agg(m.miasto order by m.n desc, m.miasto) from miasta m), '[]'::jsonb),
    'od_polnocy', coalesce((select min(b.logged_at) from biegi b) >= (date_trunc('day', now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw'), true),
    'biegi', coalesce((select jsonb_agg(jsonb_build_object('id', s.athlete_id, 'imie', o.imie, 'miasto', o.miasto, 'rodzaj', left(s.training_type, 40),
                                                           'km', round(s.distance_km::numeric, 2), 'kiedy', s.logged_at) order by s.logged_at desc)
                         from ostatnie s join osoby o on o.id = s.athlete_id), '[]'::jsonb),
    'odznaka', (select jsonb_build_object('id', z.athlete_id, 'imie', o.imie, 'odznaka', z.badge_id, 'akcji', z.akcji, 'kiedy', z.earned_at)
                  from odznaka z join osoby o on o.id = z.athlete_id)
  )
$function$;
revoke all on function public.spolecznosc_dzis() from public, anon;
grant execute on function public.spolecznosc_dzis() to authenticated;

create index if not exists training_logs_logged_at_idx on public.training_logs (logged_at desc);
create index if not exists achievements_earned_at_idx on public.achievements (earned_at desc);

-- ── asercje: przy błędzie wyjątek i nic nie zmienione ──
do $$
declare p oid := to_regprocedure('public.spolecznosc_tablica(timestamptz, text, integer, text)'); d oid := to_regprocedure('public.spolecznosc_dzis()'); f oid;
begin
  if has_function_privilege('anon', p, 'EXECUTE') then raise exception 'spolecznosc_tablica: anon może wołać — nie wdrażamy'; end if;
  if exists (select 1 from pg_proc, aclexplode(proacl) x where pg_proc.oid = p and x.grantee = 0 and x.privilege_type = 'EXECUTE') then
    raise exception 'spolecznosc_tablica: PUBLIC ma EXECUTE — nie wdrażamy'; end if;
  if not has_function_privilege('authenticated', p, 'EXECUTE') then raise exception 'spolecznosc_tablica: authenticated nie może wołać'; end if;
  if not (select prosecdef and provolatile = 's' and 'search_path=""' = any (proconfig) from pg_proc where oid = p) then
    raise exception 'spolecznosc_tablica: nie jest SECURITY DEFINER, STABLE ze stałym search_path'; end if;
  foreach f in array array[to_regprocedure('public.spolecznosc_odznaka_jawna(text)'), to_regprocedure('public.spolecznosc_imie(text)')] loop
    if has_function_privilege('anon', f, 'EXECUTE') or has_function_privilege('authenticated', f, 'EXECUTE')
       or exists (select 1 from pg_proc, aclexplode(proacl) x where pg_proc.oid = f and x.grantee = 0 and x.privilege_type = 'EXECUTE') then
      raise exception 'pomocnik % ma EXECUTE dla public/anon/authenticated — nie wdrażamy', f::regprocedure; end if;
  end loop;
  if has_function_privilege('anon', d, 'EXECUTE') or not has_function_privilege('authenticated', d, 'EXECUTE') then raise exception 'spolecznosc_dzis: uprawnienia'; end if;
  if position('public.spolecznosc_odznaka_jawna(ac.badge_id)' in pg_get_functiondef(d)) = 0 then raise exception 'spolecznosc_dzis: bez reguły odznak'; end if;
  if public.spolecznosc_odznaka_jawna('akcja-sponsor') or public.spolecznosc_odznaka_jawna('pionier_biegamy') or not public.spolecznosc_odznaka_jawna('akcja-100') then
    raise exception 'spolecznosc_odznaka_jawna: reguła'; end if;
  if to_regclass('public.training_logs_logged_at_idx') is null or to_regclass('public.achievements_earned_at_idx') is null then raise exception 'brak indeksów po czasie'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _spol_tablica_komunikat;
commit;
