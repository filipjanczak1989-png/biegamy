-- 20261240_spolecznosc_dzis_ksztalt.sql — kształt trasy w kaflu „Społeczność” w Dziś (MAPKI, T4c; zgoda: 20261238).
--
-- spolecznosc_dzis() dokłada do każdego z dwóch ostatnich biegów pole "ksztalt": publiczny kształt trasy tego biegu (trasy.ksztalt_pub: sam bieg,
--   z uciętym początkiem i końcem, bez współrzędnych) ALBO null. Niepusty TYLKO, gdy autor ma profil publiczny ORAZ sam włączył zgodę
--   athletes.trasy_publiczne; brak trasy, brak zgody albo profil prywatny dają null i kafel rysuje się jak dotąd.
--   Pełny kształt (trasy.ksztalt) nie wychodzi tą drogą nigdy. Reszta odpowiedzi bez zmian (stary front ignoruje nowe pole).
-- Funkcja wchodzi pełnym tekstem zbudowanym z wersji w bazie; strażnik sprawdza skrót wersji przed zmianą (znana stara albo już nowa),
--   inaczej wyjątek i nic nie zmienione. Uprawnienia wykonania zostają (create or replace ich nie rusza); asercja na końcu to sprawdza.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/spolecznosc-dzis-ksztalt-test.sh (przed wdrożeniem z SK_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261240_spolecznosc_dzis_ksztalt.sql"
-- Wycofanie: 20261240_WYCOFANIE_spolecznosc_dzis_ksztalt.sql.

begin;

do $$ begin
  if to_regprocedure('public.spolecznosc_dzis()') is null or to_regclass('public.trasy') is null then
    raise exception '20261240: brak spolecznosc_dzis() albo tabeli trasy; nic nie zmienione';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'trasy_publiczne') then
    raise exception '20261240: brak kolumny zgody athletes.trasy_publiczne (najpierw 20261238); nic nie zmienione';
  end if;
  if md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) not in ('9f85444a2bfd2b1371012d2eba981b4e', 'e8f645df048e178d7929403ff488cf7d') then
    raise exception '20261240: spolecznosc_dzis() w nieznanej wersji (md5 %): nic nie zmienione', md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure));
  end if;
end $$;

create temp table if not exists _spol_ksztalt_komunikat (komunikat text) on commit drop;
truncate _spol_ksztalt_komunikat;
insert into _spol_ksztalt_komunikat
select case when md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) = '9f85444a2bfd2b1371012d2eba981b4e'
            then 'spolecznosc_dzis(): dodano pole ksztalt (tylko przy zgodzie i profilu publicznym)' else 'spolecznosc_dzis() była już w tej wersji: podmieniona na ten sam tekst' end;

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

do $$ begin
  if md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) is distinct from 'e8f645df048e178d7929403ff488cf7d' then
    raise exception 'spolecznosc_dzis(): po zmianie inny tekst niż oczekiwany (md5 %)', md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)); end if;
  if has_function_privilege('anon', 'public.spolecznosc_dzis()', 'EXECUTE') then raise exception 'spolecznosc_dzis(): anon może wykonać'; end if;
  if not has_function_privilege('authenticated', 'public.spolecznosc_dzis()', 'EXECUTE') then raise exception 'spolecznosc_dzis(): zalogowany nie może wykonać'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _spol_ksztalt_komunikat;
commit;
