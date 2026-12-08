CREATE OR REPLACE FUNCTION public.plan_edytuj(p_training uuid, p_pola jsonb, p_zrodlo text DEFAULT 'plan'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare t public.trainings; n public.trainings; rola text; dzis date := (now() at time zone 'Europe/Warsaw')::date; k text; przed jsonb := '{}'::jsonb; po jsonb := '{}'::jsonb; zm uuid;
        wolne text[] := array['type', 'distance_km', 'duration_min', 'pace', 'heart_rate', 'description', 'steps', 'steps_version']; stary jsonb; nowy jsonb;
begin
  if p_zrodlo is null or p_zrodlo not in ('plan', 'dzis', 'okienko') then return jsonb_build_object('ok', false, 'blokada', 'zrodlo'); end if;
  select * into t from public.trainings where id = p_training for update;
  if found then rola := public.plan__rola(t.athlete_id, t.coach_id); end if;
  if rola is null or p_pola is null or jsonb_typeof(p_pola) <> 'object' then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if t.status is distinct from 'planned' then return jsonb_build_object('ok', false, 'blokada', 'nie_zaplanowany'); end if;
  if t.date < dzis then return jsonb_build_object('ok', false, 'blokada', 'przeszly'); end if;
  if rola = 'zawodnik' and t.coach_id is not null then wolne := array['distance_km', 'duration_min', 'pace', 'heart_rate']; end if;
  for k in select jsonb_object_keys(p_pola) loop
    if not (k = any (wolne)) then return jsonb_build_object('ok', false, 'blokada', 'pole', 'pole', left(k, 30)); end if;
  end loop;
  begin
    n := jsonb_populate_record(t, p_pola);
  exception when others then return jsonb_build_object('ok', false, 'blokada', 'wartosc');
  end;
  if n.type is null or btrim(n.type) = '' or char_length(n.type) > 40 or n.distance_km < 0 or n.distance_km > 500 or n.duration_min < 0 or n.duration_min > 3000
     or char_length(n.pace) > 20 or char_length(n.heart_rate) > 20 or char_length(n.description) > 4000 or pg_column_size(n.steps) > 20000 then
    return jsonb_build_object('ok', false, 'blokada', 'wartosc'); end if;
  stary := to_jsonb(t); nowy := to_jsonb(n);
  for k in select jsonb_object_keys(p_pola) loop
    if (stary->k) is distinct from (nowy->k) then przed := przed || jsonb_build_object(k, stary->k); po := po || jsonb_build_object(k, nowy->k); end if;
  end loop;
  if po = '{}'::jsonb then return jsonb_build_object('ok', true, 'bez_zmian', true); end if;
  update public.trainings set type = n.type, distance_km = n.distance_km, duration_min = n.duration_min, pace = n.pace, heart_rate = n.heart_rate,
         description = n.description, steps = n.steps, steps_version = n.steps_version where id = t.id;
  insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)
    values (t.id, t.athlete_id, auth.uid(), 'edycja', p_zrodlo, t.coach_id is not null, przed, po) returning id into zm;
  if t.coach_id is not null and rola = 'zawodnik' then
    perform public.plan__powiadom(t.athlete_id, t.coach_id, 'zmiana w treningu „' || left(t.type, 40) || '” na ' || public.plan__dzien(t.date)
      || case when po ? 'distance_km' then ': ' || coalesce(przed->>'distance_km', '—') || ' → ' || coalesce(po->>'distance_km', '—') || ' km' else '' end || '.');
  end if;
  return jsonb_build_object('ok', true, 'zmiana', zm, 'zmienione', (select jsonb_agg(x) from jsonb_object_keys(po) x));
end $function$
