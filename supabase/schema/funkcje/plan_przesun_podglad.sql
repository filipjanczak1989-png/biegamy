CREATE OR REPLACE FUNCTION public.plan_przesun_podglad(p_training uuid, p_na date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare t public.trainings; rola text; dzis date := (now() at time zone 'Europe/Warsaw')::date; blokada text; ostrz text[] := '{}'; potw boolean := false;
        odpoczynki integer; inne integer;
begin
  select * into t from public.trainings where id = p_training;
  if found then rola := public.plan__rola(t.athlete_id, t.coach_id); end if;
  if rola is null or p_na is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;

  if t.status is distinct from 'planned' then blokada := 'nie_zaplanowany';
  elsif t.date < dzis then blokada := 'przeszly';
  elsif p_na = t.date then blokada := 'ten_sam_dzien';
  elsif p_na < dzis then blokada := 'cel_przeszly';
  elsif date_trunc('week', p_na::timestamp) is distinct from date_trunc('week', t.date::timestamp) then blokada := 'inny_tydzien';
  elsif exists (select 1 from public.plan__starty(t.athlete_id, p_na, p_na)) and lower(btrim(t.type)) not in ('start', 'wyścig') then blokada := 'dzien_startu';
  end if;

  if blokada is null then
    select count(*) filter (where lower(btrim(x.type)) = 'odpoczynek'), count(*) filter (where lower(btrim(x.type)) <> 'odpoczynek')
      into odpoczynki, inne from public.trainings x where x.athlete_id = t.athlete_id and x.date = p_na and x.id <> t.id and x.status = 'planned';
    if inne > 0 then ostrz := array_append(ostrz, 'dwa_treningi'); end if;
    if public.plan_akcent(t.type) then
      if exists (select 1 from public.trainings x where x.athlete_id = t.athlete_id and x.id <> t.id and x.date in (p_na - 1, p_na + 1) and x.status is distinct from 'missed' and public.plan_akcent(x.type) and lower(btrim(x.type)) not in ('start', 'wyścig')) then   -- start ma własne ostrzeżenie
        ostrz := array_append(ostrz, 'akcent_obok'); potw := true; end if;
      if lower(btrim(t.type)) not in ('start', 'wyścig') and exists (select 1 from public.plan__starty(t.athlete_id, p_na + 1, p_na + 2)) then
        ostrz := array_append(ostrz, 'przed_startem'); potw := true; end if;
    end if;
  end if;

  return jsonb_build_object('ok', blokada is null, 'blokada', blokada, 'ostrzezenia', to_jsonb(ostrz), 'potwierdz', potw,
    'zamiana_odpoczynku', blokada is null and coalesce(odpoczynki, 0) > 0 and coalesce(inne, 0) = 0,
    'trening', jsonb_build_object('id', t.id, 'typ', left(t.type, 40), 'km', t.distance_km, 'z', t.date, 'na', p_na, 'trenerski', t.coach_id is not null), 'rola', rola);
end $function$
