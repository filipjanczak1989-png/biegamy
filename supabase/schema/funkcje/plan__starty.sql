CREATE OR REPLACE FUNCTION public.plan__starty(p_athlete uuid, p_od date, p_do date)
 RETURNS SETOF date
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare cele text; e jsonb;
begin
  return query select t.date from public.trainings t where t.athlete_id = p_athlete and t.date between p_od and p_do and lower(btrim(t.type)) in ('start', 'wyścig');
  select a.race_goals into cele from public.athletes a where a.id = p_athlete;
  if cele is null or btrim(cele) = '' then return; end if;
  begin
    for e in select * from jsonb_array_elements(cele::jsonb) loop
      if jsonb_typeof(e) = 'object' and (e->>'date') ~ '^\d{4}-\d{2}-\d{2}$' and (e->>'date')::date between p_od and p_do then return next (e->>'date')::date; end if;
    end loop;
  exception when others then return;
  end;
end $function$
