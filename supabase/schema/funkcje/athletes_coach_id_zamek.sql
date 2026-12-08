CREATE OR REPLACE FUNCTION public.athletes_coach_id_zamek()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if new.coach_id is null then return new; end if;
  if tg_op = 'UPDATE' and new.coach_id is not distinct from old.coach_id then return new; end if;
  raise exception 'Trenera nie ustawia się wprost — wyślij prośbę, trener ją potwierdzi' using errcode = '42501';
end $function$
