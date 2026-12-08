CREATE OR REPLACE FUNCTION public.plan_odpusc(p_training uuid, p_powod text DEFAULT NULL::text, p_zrodlo text DEFAULT 'plan'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare t public.trainings; rola text; zm uuid; powod text := nullif(left(btrim(coalesce(p_powod, '')), 200), '');
begin
  if p_zrodlo is null or p_zrodlo not in ('plan', 'dzis', 'okienko') then return jsonb_build_object('ok', false, 'blokada', 'zrodlo'); end if;
  select * into t from public.trainings where id = p_training for update;
  if found then rola := public.plan__rola(t.athlete_id, t.coach_id); end if;
  if rola is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if t.status is distinct from 'planned' then return jsonb_build_object('ok', false, 'blokada', 'nie_zaplanowany'); end if;
  update public.trainings set status = 'missed' where id = t.id;
  insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)
    values (t.id, t.athlete_id, auth.uid(), 'odpuszczenie', p_zrodlo, t.coach_id is not null, jsonb_build_object('status', t.status), jsonb_build_object('status', 'missed', 'powod', powod)) returning id into zm;
  if t.coach_id is not null and rola = 'zawodnik' then
    perform public.plan__powiadom(t.athlete_id, t.coach_id, 'trening „' || left(t.type, 40) || '” z ' || public.plan__dzien(t.date) || ' odpuszczony' || coalesce(' (' || powod || ')', '') || '.');
  end if;
  return jsonb_build_object('ok', true, 'zmiana', zm);
end $function$
