-- 20261248_spolecznosc_dla_ciebie_48h.sql — karta „Dla Ciebie”, „Ktoś z BiegaMy” i e-mail w powiadomieniu o rejestracji (decyzje Filipa 2.12.2026 19:30–19:40).
--
-- Karta „Dla Ciebie” (spolecznosc_tablica, pierwsza strona): brawa za własne zdarzenia biorą się z NIEPRZECZYTANYCH wpisów „brawa” w dzwonku (ten sam
--   klucz zdarzenia), więc przeczytane w dzwonku znika z karty, a dotknięcie wiersza w karcie oznacza wpis jako przeczytany (strona, RLS własnych
--   powiadomień). Wpis znika też po 48 h od ostatniego brawa (w dzwonku zostaje). Jeden wiersz na zdarzenie: najnowsze imię i liczba braw.
--   „Obserwuje Cię” znika po 48 h (bez stanu przeczytane). Pusta karta = brak sekcji (strona).
-- spolecznosc_imie: „Ktoś z BiegaMy” zamiast „Zawodnik” (e-mail albo pierwszy wyraz krótszy niż 3 znaki): tablica, karta, dzwonek, push, lista braw.
--   spolecznosc_dzis (kafel Społeczność w Dziś) przestaje mieć własną kopię tej reguły i woła spolecznosc_imie: jedno miejsce.
-- notify_filip_new_athlete: e-mail w polu imienia skrócony do dwóch pierwszych znaków i „…@…” (np. „fi…@…”), bez domeny. Funkcja ma w sobie
--   identyfikatory kont, więc NIE jest tu przepisana: blok DO podmienia w niej jedną linię w bazie (strażnik skrótu przed i po). Stare wpisy
--   w dzwonku zostają bez zmian (decyzja Filipa: wycofanie musiałoby trzymać e-mail w repo).
-- Test po skutku (wycofana transakcja): tools/spolecznosc-dla-ciebie-test.sh (przed wdrożeniem z SDC_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-dla-ciebie/supabase/migrations/20261248_spolecznosc_dla_ciebie_48h.sql"
-- Wycofanie: 20261248_WYCOFANIE_spolecznosc_dla_ciebie_48h.sql.

begin;

do $$ begin
  if to_regprocedure('public.spolecznosc_imie(text)') is null then raise exception '20261248: brak imie; nic nie zmienione'; end if;
  if md5(pg_get_functiondef('public.spolecznosc_imie(text)'::regprocedure)) not in ('cf0dcfd3594fbc0c68b511459c0f552e', '5ec32753c24011d25cae482de3689a2b') then raise exception '20261248: public.spolecznosc_imie w nieznanej wersji (md5 %): nic nie zmienione', md5(pg_get_functiondef('public.spolecznosc_imie(text)'::regprocedure)); end if;
  if to_regprocedure('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)') is null then raise exception '20261248: brak tab; nic nie zmienione'; end if;
  if md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) not in ('addcbd74524c9bd0c58d15cd4e5c7357', '49e60dfa9426439ae8b93e0dcd502b07') then raise exception '20261248: public.spolecznosc_tablica w nieznanej wersji (md5 %): nic nie zmienione', md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)); end if;
  if to_regprocedure('public.spolecznosc_dzis()') is null then raise exception '20261248: brak dzis; nic nie zmienione'; end if;
  if md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) not in ('e8f645df048e178d7929403ff488cf7d', '958af6f2e2e46fa7594ad5a8ca8eaeb5') then raise exception '20261248: public.spolecznosc_dzis w nieznanej wersji (md5 %): nic nie zmienione', md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)); end if;
  if to_regprocedure('public.notify_filip_new_athlete()') is null then raise exception '20261248: brak rej; nic nie zmienione'; end if;
  if md5(pg_get_functiondef('public.notify_filip_new_athlete()'::regprocedure)) not in ('448343386c6426495e6e375604ff0a21', 'ccd843a5dd2126826f538c991b64f783') then raise exception '20261248: public.notify_filip_new_athlete w nieznanej wersji (md5 %): nic nie zmienione', md5(pg_get_functiondef('public.notify_filip_new_athlete()'::regprocedure)); end if;
  if to_regclass('public.notifications') is null or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'notifications' and column_name = 'klucz') then
    raise exception '20261248: dzwonek bez kolumny klucz (najpierw 20261247); nic nie zmienione'; end if;
end $$;

create temp table if not exists _dla_ciebie_komunikat (komunikat text) on commit drop;
truncate _dla_ciebie_komunikat;
insert into _dla_ciebie_komunikat
select case when md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) = 'addcbd74524c9bd0c58d15cd4e5c7357' then 'Dla Ciebie: brawa z nieprzeczytanych wpisów dzwonka, 48 h; Ktoś z BiegaMy; skrót e-maila w rejestracji' else 'Dla Ciebie: już w tej wersji, funkcje podmienione na ten sam tekst' end;

CREATE OR REPLACE FUNCTION public.spolecznosc_imie(p_pelne text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO ''
AS $function$
  select case when position('@' in coalesce(p_pelne, '')) > 0
                or char_length(coalesce((regexp_split_to_array(regexp_replace(coalesce(p_pelne, ''), '^\s+|\s+$', '', 'g'), '\s+'))[1], '')) < 3
              then 'Ktoś z BiegaMy'
              else left((regexp_split_to_array(regexp_replace(p_pelne, '^\s+|\s+$', '', 'g'), '\s+'))[1], 30) end
$function$
;

CREATE OR REPLACE FUNCTION public.spolecznosc_dzis()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with osoby as (
    select a.id,
           public.spolecznosc_imie(a.full_name) as imie,   -- 20261248: jedna reguła imienia dla całej Społeczności
           nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto
      from public.athletes a
     where a.is_public is true
       and a.user_id is distinct from auth.uid()
  ),
  biegi as (
    select l.id as log_id, l.athlete_id, l.training_type, l.distance_km, l.logged_at
      from public.training_logs l
      join osoby o on o.id = l.athlete_id
     where l.logged_at > now() - interval '24 hours'
       and l.logged_at <= now()
       and l.training_type not like '\_\_badge\_\_%'
       and public.is_run_type(l.training_type)
  ),
  ostatnie as (
    select b.log_id, b.athlete_id, b.training_type, b.distance_km, b.logged_at
      from (select distinct on (x.athlete_id) x.log_id, x.athlete_id, x.training_type, x.distance_km, x.logged_at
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
                                                           'km', round(s.distance_km::numeric, 2), 'kiedy', s.logged_at,
                                                           'ksztalt', (select t.ksztalt_pub from public.trasy t join public.athletes az on az.id = t.athlete_id
                                                                        where t.log_id = s.log_id and t.athlete_id = s.athlete_id and az.is_public is true and az.trasy_publiczne is true),
                                                           'awatar', (select extract(epoch from max(so.updated_at))::bigint from storage.objects so where so.bucket_id = 'biegamy-assets' and so.name = 'avatars/' || s.athlete_id::text || '.jpg.mini')) order by s.logged_at desc)
                         from ostatnie s join osoby o on o.id = s.athlete_id), '[]'::jsonb),
    'odznaka', (select jsonb_build_object('id', z.athlete_id, 'imie', o.imie, 'odznaka', z.badge_id, 'akcji', z.akcji, 'kiedy', z.earned_at,
                                      'awatar', (select extract(epoch from max(so.updated_at))::bigint from storage.objects so where so.bucket_id = 'biegamy-assets' and so.name = 'avatars/' || z.athlete_id::text || '.jpg.mini'))
                    || (select jsonb_build_object('odznaki', to_jsonb((array_agg(x.badge_id order by x.earned_at desc, x.badge_id))[1:5]), 'ile', count(*))
                          from public.achievements x
                         where x.athlete_id = z.athlete_id
                           and x.earned_at > now() - interval '7 days'
                           and x.earned_at <= now()
                           and (x.earned_at at time zone 'Europe/Warsaw')::date = (z.earned_at at time zone 'Europe/Warsaw')::date
                           and public.spolecznosc_odznaka_jawna(x.badge_id))
                  from odznaka z join osoby o on o.id = z.athlete_id)
  )
$function$
;

CREATE OR REPLACE FUNCTION public.spolecznosc_tablica(p_przed timestamp with time zone DEFAULT NULL::timestamp with time zone, p_przed_klucz text DEFAULT NULL::text, p_ile integer DEFAULT 20, p_zakres text DEFAULT 'wszyscy'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ile integer := least(50, greatest(1, coalesce(p_ile, 20)));
  v_obserwowani boolean := p_zakres is not distinct from 'obserwowani';
  v_od timestamptz := now() - interval '7 days';
  v_ja uuid;
  v_lista jsonb;
  v_dalej jsonb;
  v_dla jsonb;
  v_tydz jsonb;
begin
  if auth.uid() is null then return null; end if;
  select a.id into v_ja from public.athletes a where a.user_id = auth.uid() order by a.created_at limit 1;

  with osoby as (
    select a.id, public.spolecznosc_imie(a.full_name) as imie, nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto,
           (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') as awatar
      from public.athletes a
     where a.is_public is true   -- 20261242: własne wpisy też (pole "ja"); w zakresie „obserwowani” siebie nie ma, bo siebie się nie obserwuje
       and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))
  ),
  zdarzenia as (
    select 'trening'::text as rodzaj, 't:' || l.id::text as klucz, l.athlete_id as id, l.logged_at as kiedy,
           jsonb_build_object('typ', left(btrim(l.training_type), 40),
                              'km', case when l.distance_km > 0 then round(l.distance_km::numeric, 2) end)
           /* 20261246: publiczny kształt trasy (bez współrzędnych, początek i koniec ucięte) TYLKO przy zgodzie autora; bez zgody pola nie ma wcale.
              Profil publiczny zapewnia już „osoby”; zgodę sprawdzamy tu, na żywo, jak w spolecznosc_dzis (20261240). */
           || coalesce((select jsonb_build_object('ksztalt', t.ksztalt_pub) from public.trasy t join public.athletes az on az.id = t.athlete_id
                         where t.log_id = l.id and t.athlete_id = l.athlete_id and az.is_public is true and az.trasy_publiczne is true and t.ksztalt_pub is not null), '{}'::jsonb) as dane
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
  select jsonb_agg(jsonb_build_object('rodzaj', s.rodzaj, 'klucz', s.klucz, 'id', s.id, 'imie', o.imie, 'miasto', o.miasto, 'awatar', o.awatar, 'kiedy', s.kiedy,
                                      'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = s.klucz),
                                      'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = s.klucz and b.kto = v_ja),
                                      'ja', coalesce(s.id = v_ja, false)) || s.dane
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
      select coalesce(jsonb_agg(jsonb_build_object('rodzaj', 'obserwuje', 'id', x.id, 'imie', x.imie, 'awatar', x.awatar, 'kiedy', x.kiedy) order by x.kiedy desc), '[]'::jsonb)
        into v_dla
        from (select a.id, public.spolecznosc_imie(a.full_name) as imie, f.created_at as kiedy,
                     (select extract(epoch from max(o.updated_at))::bigint from storage.objects o where o.bucket_id = 'biegamy-assets' and o.name = 'avatars/' || a.id::text || '.jpg.mini') as awatar
                from public.follows f
                join public.athletes a on a.id = f.follower_id
               where f.following_id = v_ja and a.is_public is true
                 and f.created_at > now() - interval '48 hours' and f.created_at <= now()   -- 20261248: „obserwuje Cię” 48 h
               order by f.created_at desc
               limit 3) x;
      -- brawa za WŁASNE zdarzenia (20261236; 20261248, decyzja Filipa 2.12): tylko NIEPRZECZYTANE wpisy „brawa” z dzwonka (wspólny stan z dzwonkiem),
      -- do 48 h od ostatniego brawa (każde nowe brawo przesuwa czas wpisu); jeden wiersz na zdarzenie: najnowsze imię i liczba wszystkich braw.
      -- Imiona widzi tylko autor (to jego „dla Ciebie”), także osób z profilem prywatnym; id tylko przy profilu publicznym.
      v_dla := v_dla || coalesce((
        select jsonb_agg(jsonb_build_object('rodzaj', 'brawa', 'klucz', g.klucz, 'kiedy', g.kiedy, 'ile', g.ile, 'osoby', g.osoby, 'co', g.co) order by g.kiedy desc)
          from (select n.klucz, n.created_at as kiedy,
                       (select count(*) from public.spolecznosc_brawa b where b.klucz = n.klucz and b.komu = v_ja) as ile,
                       (select jsonb_agg(jsonb_build_object('id', case when a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name)))
                          from (select b2.kto from public.spolecznosc_brawa b2 where b2.klucz = n.klucz and b2.komu = v_ja order by b2.utworzono desc, b2.id desc limit 1) o
                          join public.athletes a on a.id = o.kto) as osoby,
                       (select z.opis from public.spolecznosc_zdarzenie(n.klucz) z) as co
                  from public.notifications n
                 where n.athlete_id = v_ja and n.type = 'brawa' and n.read is not true and n.klucz is not null
                   and n.created_at > now() - interval '48 hours' and n.created_at <= now()
                 order by n.created_at desc
                 limit 3) g
         where g.co is not null and g.ile > 0), '[]'::jsonb);
    end if;
  end if;

  -- tydzień (20261235, tylko pierwsza strona): te same osoby i reguły co zdarzenia, PLUS własne treningi i odznaki pytającego (decyzja Filipa 30.11)
  if p_przed is null then
    -- km razem: tylko aktywności na nogach (rodzaje biegowe z is_run_type + spacer, marsz, nordic walking); rower, siłownia, pływanie i inne
    -- liczą się do treningów i osób, ale nie do kilometrów (decyzja Filipa 30.11)
    select jsonb_build_object('km', round(coalesce(sum(l.distance_km) filter (where l.distance_km > 0
                                and (public.is_run_type(l.training_type) or lower(btrim(l.training_type)) in ('spacer', 'marsz', 'nordic walking'))), 0)::numeric, 1),
                              'osob', count(distinct l.athlete_id), 'treningow', count(*))
      into v_tydz
      from public.training_logs l
      join public.athletes a on a.id = l.athlete_id
     where l.logged_at > v_od and l.logged_at <= now()
       and l.training_type is not null
       and l.training_type not like '\_\_badge\_\_%'
       and lower(btrim(l.training_type)) <> 'odpoczynek'
       and (a.id = v_ja or (a.is_public is true and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))));
    v_tydz := v_tydz || jsonb_build_object('odznak', (
      select count(*) from public.achievements ac
        join public.athletes a on a.id = ac.athlete_id
       where ac.earned_at > v_od and ac.earned_at <= now()
         and public.spolecznosc_odznaka_jawna(ac.badge_id)
         and ac.badge_id not like 'bieg-%'
         and (a.id = v_ja or (a.is_public is true and (not v_obserwowani or exists (select 1 from public.follows f where f.follower_id = v_ja and f.following_id = a.id))))));
  end if;

  return jsonb_build_object('zdarzenia', v_lista, 'dalej', v_dalej, 'dla_ciebie', v_dla, 'tydzien', v_tydz);
end $function$
;

do $do$ begin
  if md5(pg_get_functiondef('public.notify_filip_new_athlete()'::regprocedure)) = '448343386c6426495e6e375604ff0a21' then
    execute replace(pg_get_functiondef('public.notify_filip_new_athlete()'::regprocedure), $a$  _kto := COALESCE(NULLIF(TRIM(NEW.full_name), ''), 'Nowy użytkownik');$a$, $b$  _kto := COALESCE(NULLIF(TRIM(regexp_replace(NEW.full_name, '([^[:space:]@]{1,2})[^[:space:]@]*@[^[:space:]@]+', '\1…@…', 'g')), ''), 'Nowy użytkownik');   -- 20261248: e-mail w imieniu skrócony do „fi…@…” (push widać na zablokowanym ekranie)$b$);
  end if;
end $do$;

do $$ begin
  if md5(pg_get_functiondef('public.spolecznosc_imie(text)'::regprocedure)) is distinct from '5ec32753c24011d25cae482de3689a2b' then raise exception 'public.spolecznosc_imie: po zmianie inny tekst niż oczekiwany (md5 %)', md5(pg_get_functiondef('public.spolecznosc_imie(text)'::regprocedure)); end if;
  if md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)) is distinct from '49e60dfa9426439ae8b93e0dcd502b07' then raise exception 'public.spolecznosc_tablica: po zmianie inny tekst niż oczekiwany (md5 %)', md5(pg_get_functiondef('public.spolecznosc_tablica(timestamp with time zone, text, integer, text)'::regprocedure)); end if;
  if md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) is distinct from '958af6f2e2e46fa7594ad5a8ca8eaeb5' then raise exception 'public.spolecznosc_dzis: po zmianie inny tekst niż oczekiwany (md5 %)', md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)); end if;
  if md5(pg_get_functiondef('public.notify_filip_new_athlete()'::regprocedure)) is distinct from 'ccd843a5dd2126826f538c991b64f783' then raise exception 'public.notify_filip_new_athlete: po zmianie inny tekst niż oczekiwany (md5 %)', md5(pg_get_functiondef('public.notify_filip_new_athlete()'::regprocedure)); end if;
  if has_function_privilege('anon', 'public.spolecznosc_tablica(timestamp with time zone, text, integer, text)', 'EXECUTE') or not has_function_privilege('authenticated', 'public.spolecznosc_tablica(timestamp with time zone, text, integer, text)', 'EXECUTE') then raise exception 'spolecznosc_tablica(): uprawnienia zmienione'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _dla_ciebie_komunikat;
commit;
