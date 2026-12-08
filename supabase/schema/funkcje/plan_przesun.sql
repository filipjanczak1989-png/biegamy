CREATE OR REPLACE FUNCTION public.plan_przesun(p_training uuid, p_na date, p_zrodlo text DEFAULT 'plan'::text, p_potwierdzam boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare t public.trainings; v jsonb; zm uuid; odp jsonb := '[]'::jsonb; r record;
begin
  if p_zrodlo is null or p_zrodlo not in ('plan', 'dzis', 'okienko') then return jsonb_build_object('ok', false, 'blokada', 'zrodlo'); end if;
  perform 1 from public.trainings where id = p_training for update;
  v := public.plan_przesun_podglad(p_training, p_na);
  if not (v->>'ok')::boolean then return v; end if;
  if (v->>'potwierdz')::boolean and p_potwierdzam is not true then return v || jsonb_build_object('ok', false, 'wymaga_potwierdzenia', true); end if;
  select * into t from public.trainings where id = p_training;

  if (v->>'zamiana_odpoczynku')::boolean then
    for r in select x.id from public.trainings x where x.athlete_id = t.athlete_id and x.date = p_na and x.id <> t.id and x.status = 'planned' and lower(btrim(x.type)) = 'odpoczynek' for update loop
      update public.trainings set date = t.date where id = r.id;
      odp := odp || to_jsonb(r.id);
    end loop;
  end if;
  update public.trainings set date = p_na where id = t.id;
  insert into public.plan_zmiany (training_id, athlete_id, kto, rodzaj, zrodlo, trenerski, przed, po)
    values (t.id, t.athlete_id, auth.uid(), 'przesuniecie', p_zrodlo, t.coach_id is not null,
            jsonb_build_object('date', t.date), jsonb_build_object('date', p_na, 'odpoczynki', odp, 'ostrzezenia', v->'ostrzezenia')) returning id into zm;
  if t.coach_id is not null and v->>'rola' = 'zawodnik' then
    perform public.plan__powiadom(t.athlete_id, t.coach_id, 'trening „' || left(t.type, 40) || '” przesunięty z ' || public.plan__dzien(t.date) || ' na ' || public.plan__dzien(p_na) || '.');
  end if;
  return v || jsonb_build_object('ok', true, 'zmiana', zm);
end $function$
