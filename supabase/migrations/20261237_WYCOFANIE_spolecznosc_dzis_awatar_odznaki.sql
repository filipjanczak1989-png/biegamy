-- 20261237_WYCOFANIE_spolecznosc_dzis_awatar_odznaki.sql — wycofanie 20261237: spolecznosc_dzis() wraca do tekstu z bazy 1.12 CO DO ZNAKU
-- (= wersja z 20261234, md5 aeca24aeb2c3b2ac6453e8b9181ae6db; sprawdzane niżej). Nic nie ginie: migracja nie dodała tabel, kolumn ani plików.
-- Front bez pól „awatar”, „odznaki” i „ile” pokazuje kółko z literą i jedną odznakę (jej miniaturę z identyfikatora „odznaka”).
-- STANY: 20261237 wdrożona → wycofana; niewdrożona → funkcja podmieniona na ten sam tekst; w innej wersji (późniejsza migracja) → wyjątek,
--   nic nie zmienione (najpierw wycofać późniejszą). Komunikat w wyniku.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261237_WYCOFANIE_spolecznosc_dzis_awatar_odznaki.sql"

begin;

do $$ begin
  if to_regprocedure('public.spolecznosc_dzis()') is null or to_regprocedure('public.spolecznosc_odznaka_jawna(text)') is null then
    raise exception 'wycofanie 20261237: brak spolecznosc_dzis() albo spolecznosc_odznaka_jawna() — nie ma czego wycofywać; nic nie zmienione';
  end if;
  if md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) not in ('aeca24aeb2c3b2ac6453e8b9181ae6db', '9f85444a2bfd2b1371012d2eba981b4e') then
    raise exception 'wycofanie 20261237: spolecznosc_dzis() w nieznanej wersji (md5 %): najpierw wycofaj późniejszą migrację; nic nie zmienione',
      md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure));
  end if;
end $$;

create temp table if not exists _spol_dzis_komunikat (komunikat text) on commit drop;
truncate _spol_dzis_komunikat;
insert into _spol_dzis_komunikat
select case when md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) = '9f85444a2bfd2b1371012d2eba981b4e'
            then 'wycofano 20261237: spolecznosc_dzis() bez awatara i listy odznak, jak w bazie 1.12'
            else 'bez zmian: spolecznosc_dzis() była już w wersji z bazy 1.12' end;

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

do $$
declare d oid := to_regprocedure('public.spolecznosc_dzis()');
begin
  if md5(pg_get_functiondef(d)) <> 'aeca24aeb2c3b2ac6453e8b9181ae6db' then raise exception 'spolecznosc_dzis: tekst po wycofaniu inny niż oczekiwany (md5 %) — nic nie zmienione', md5(pg_get_functiondef(d)); end if;
  if has_function_privilege('anon', d, 'EXECUTE') then raise exception 'spolecznosc_dzis: anon może wołać — nic nie zmienione'; end if;
  if exists (select 1 from pg_proc, aclexplode(proacl) x where pg_proc.oid = d and x.grantee = 0 and x.privilege_type = 'EXECUTE') then
    raise exception 'spolecznosc_dzis: PUBLIC ma EXECUTE — nic nie zmienione'; end if;
  if not has_function_privilege('authenticated', d, 'EXECUTE') then raise exception 'spolecznosc_dzis: authenticated nie może wołać — nic nie zmienione'; end if;
  if not (select prosecdef and provolatile = 's' and 'search_path=""' = any (proconfig) from pg_proc where oid = d) then
    raise exception 'spolecznosc_dzis: nie jest SECURITY DEFINER, STABLE ze stałym search_path — nic nie zmienione'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _spol_dzis_komunikat;
commit;
