CREATE OR REPLACE FUNCTION public.plan_cofnij(p_zmiana uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare z public.plan_zmiany; t public.trainings; uid uuid := auth.uid(); wlasciciel boolean; trener boolean; k text; teraz jsonb; r jsonb; s public.trainings;
begin
  if uid is null then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  select * into z from public.plan_zmiany where id = p_zmiana for update;
  if not found then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  select exists (select 1 from public.athletes a where a.id = z.athlete_id and a.user_id = uid), exists (select 1 from public.athletes a where a.id = z.athlete_id and a.coach_id = uid) into wlasciciel, trener;
  -- zawodnik cofa tylko własne zmiany; trener cofa zmiany w swoich treningach (także te zrobione przez zawodnika) i własne
  if not ((wlasciciel and z.kto = uid) or (trener and (z.trenerski or z.kto = uid))) then return jsonb_build_object('ok', false, 'blokada', 'brak'); end if;
  if z.cofnieto_at is not null then return jsonb_build_object('ok', false, 'blokada', 'juz_cofniete'); end if;

  if z.rodzaj = 'usuniecie' then
    if exists (select 1 from public.trainings where id = z.training_id) then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
    s := jsonb_populate_record(null::public.trainings, z.przed);
    insert into public.trainings select s.*;
  else
    select * into t from public.trainings where id = z.training_id for update;
    if not found then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
    teraz := to_jsonb(t);
    if z.rodzaj = 'przesuniecie' then
      if t.status is distinct from 'planned' or (teraz->>'date') is distinct from (z.po->>'date') then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
      update public.trainings set date = (z.przed->>'date')::date where id = t.id;
      for r in select * from jsonb_array_elements(coalesce(z.po->'odpoczynki', '[]'::jsonb)) loop
        update public.trainings set date = (z.po->>'date')::date where id = (r #>> '{}')::uuid and date = (z.przed->>'date')::date and status = 'planned';
      end loop;
    elsif z.rodzaj = 'odpuszczenie' then
      if t.status is distinct from 'missed' then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
      update public.trainings set status = z.przed->>'status' where id = t.id;
    else
      for k in select jsonb_object_keys(z.po) loop
        if (teraz->k) is distinct from (z.po->k) then return jsonb_build_object('ok', false, 'blokada', 'zmieniony'); end if;
      end loop;
      s := jsonb_populate_record(t, z.przed);
      update public.trainings set type = s.type, distance_km = s.distance_km, duration_min = s.duration_min, pace = s.pace, heart_rate = s.heart_rate,
             description = s.description, steps = s.steps, steps_version = s.steps_version where id = t.id;
    end if;
  end if;
  update public.plan_zmiany set cofnieto_at = now() where id = z.id;
  if z.trenerski and wlasciciel and not trener then
    perform public.plan__powiadom(z.athlete_id, (select x.coach_id from public.trainings x where x.id = z.training_id),
      'cofnięta zmiana w treningu „' || coalesce((select left(x.type, 40) from public.trainings x where x.id = z.training_id), 'trening') || '”.');
  end if;
  return jsonb_build_object('ok', true, 'rodzaj', z.rodzaj, 'trening', z.training_id);
end $function$
