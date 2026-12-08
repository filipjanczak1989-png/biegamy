CREATE OR REPLACE FUNCTION public.plan_usun(p_training uuid, p_zrodlo text DEFAULT 'plan'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare t public.trainings; rola text; zm uuid;
begin
  if p_zrodlo is null or p_zrodlo not in ('plan', 'dzis', 'okienko') then return jsonb_build_object('ok', false, 'blokada', 'zrodlo'); end if;
  select * into t from public.trainings where id = p_training for update;
  if found then rola := public.plan__rola(t.athlete_id, t.coach_id); end if;
  if rola is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if rola = 'zawodnik' and t.coach_id is not null then return jsonb_build_object('ok', false, 'blokada', 'trenerski'); end if;
  if t.status is distinct from 'planned' then return jsonb_build_object('ok', false, 'blokada', 'nie_zaplanowany'); end if;
  insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)
    values (t.id, t.athlete_id, auth.uid(), 'usuniecie', p_zrodlo, t.coach_id is not null, to_jsonb(t), null) returning id into zm;
  delete from public.trainings where id = t.id;
  return jsonb_build_object('ok', true, 'zmiana', zm);
end $function$
