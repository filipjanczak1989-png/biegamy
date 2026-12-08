CREATE OR REPLACE FUNCTION public.plan__powiadom(p_athlete uuid, p_coach uuid, p_tresc text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare odbiorca uuid; imie text;
begin
  if p_coach is null then return; end if;
  select c.id into odbiorca from public.athletes c where c.user_id = p_coach order by c.created_at limit 1;
  if odbiorca is null then return; end if;
  select coalesce(nullif(split_part(btrim(a.full_name), ' ', 1), ''), 'Zawodnik') into imie from public.athletes a where a.id = p_athlete;
  insert into public.notifications (athlete_id, from_athlete_id, type, message, read) values (odbiorca, p_athlete, 'plan_zmiana', left(imie || ': ' || p_tresc, 300), false);
end $function$
