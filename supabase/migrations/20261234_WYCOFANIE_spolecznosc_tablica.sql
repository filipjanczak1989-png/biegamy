-- 20261234_WYCOFANIE_spolecznosc_tablica.sql — wycofanie 20261234_spolecznosc_tablica.sql.
-- Usuwa spolecznosc_tablica(), pomocniki spolecznosc_imie i spolecznosc_odznaka_jawna oraz indeksy po czasie;
-- spolecznosc_dzis() wraca do wersji sprzed 20261234 CO DO ZNAKU (tekst z bazy 30.11; md5 pg_get_functiondef sprawdzane niżej).
-- Funkcje nie mają tabel ani danych: wycofanie niczego nie gubi. Kafel znowu może pokazać odznakę sponsora albo Pioniera (stan sprzed 20261234).
-- STANY: 20261234 wdrożona → wycofana; niewdrożona → kafel podmieniony na ten sam tekst, reszty nie było; komunikat w wyniku.
--   Wyjątek (nic nie zmienione), gdy po przywróceniu kafel różni się od wersji z 30.11 (np. późniejsza migracja go zmieniła: najpierw ją wycofać).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261234_WYCOFANIE_spolecznosc_tablica.sql"

begin;

create temp table if not exists _spol_tablica_komunikat (komunikat text) on commit drop;
truncate _spol_tablica_komunikat;
insert into _spol_tablica_komunikat
select case when to_regprocedure('public.spolecznosc_tablica(timestamptz, text, integer, text)') is null
            then 'bez zmian: spolecznosc_tablica() nie było (kafel ustawiony na wersję sprzed 20261234)'
            else 'wycofano 20261234: bez spolecznosc_tablica(), pomocników i indeksów; kafel jak przed 20261234' end;

-- ── kafel: wersja sprzed 20261234, z bazy 30.11 ──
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

drop function if exists public.spolecznosc_tablica(timestamptz, text, integer, text);
drop function if exists public.spolecznosc_odznaka_jawna(text);
drop function if exists public.spolecznosc_imie(text);
drop index if exists public.training_logs_logged_at_idx;
drop index if exists public.achievements_earned_at_idx;

do $$ begin
  if md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) <> '4c852982e10e523fcc9ba6d780508fb2' then
    raise exception 'kafel po przywróceniu różni się od wersji sprzed 20261234; nic nie zmienione'; end if;
  if to_regprocedure('public.spolecznosc_tablica(timestamptz, text, integer, text)') is not null
     or to_regprocedure('public.spolecznosc_odznaka_jawna(text)') is not null or to_regprocedure('public.spolecznosc_imie(text)') is not null then
    raise exception 'funkcje 20261234 dalej są'; end if;
  if has_function_privilege('anon', 'public.spolecznosc_dzis()'::regprocedure, 'EXECUTE') or not has_function_privilege('authenticated', 'public.spolecznosc_dzis()'::regprocedure, 'EXECUTE') then
    raise exception 'spolecznosc_dzis: uprawnienia'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _spol_tablica_komunikat;
commit;
