CREATE OR REPLACE FUNCTION public.achievements_sezonowe()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$   -- BEZ security definer: current_user ma mówić, czy pisze przeglądarka; własne treningi zawodnik i tak czyta
declare v_mmdd text[];
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if new.badge_id is null or new.badge_id !~ '^(swiateczny|nowy_rok|letnia_forma|zimowy_wojownik)$' then return new; end if;
  select array_agg(distinct to_char(l.logged_at at time zone 'Europe/Warsaw', 'MM-DD')) into v_mmdd
    from public.training_logs l
   where l.athlete_id = new.athlete_id and l.logged_at is not null and l.training_type not like '\_\_badge\_\_%';
  if v_mmdd is null then return null; end if;
  if new.badge_id = 'swiateczny' and exists (select 1 from unnest(v_mmdd) d where d between '12-24' and '12-26') then return new; end if;
  if new.badge_id = 'nowy_rok' and '01-01' = any (v_mmdd) then return new; end if;
  if new.badge_id = 'letnia_forma' and exists (select 1 from unnest(v_mmdd) d where left(d, 2) ~ '^(06|07|08)$') then return new; end if;
  if new.badge_id = 'zimowy_wojownik' and exists (select 1 from unnest(v_mmdd) d where left(d, 2) ~ '^(12|01|02)$') then return new; end if;
  return null;   -- odznaka sezonowa bez treningu w jej okresie: pomijamy po cichu
end $function$
