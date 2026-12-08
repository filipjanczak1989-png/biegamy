CREATE OR REPLACE FUNCTION public.popros_o_trenera(p_coach_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ath uuid; v_obecny uuid; v_id uuid; v_do uuid;
begin
  if auth.uid() is null then raise exception 'Zaloguj się, żeby poprosić o trenera' using errcode = '42501'; end if;
  select a.id, a.coach_id into v_ath, v_obecny from public.athletes a where a.user_id = auth.uid() for update;
  if v_ath is null then raise exception 'Najpierw dokończ profil zawodnika' using errcode = 'P0002'; end if;
  if p_coach_id is null or not exists (select 1 from public.coaches c where c.id = p_coach_id) then raise exception 'Nie ma takiego trenera' using errcode = 'P0002'; end if;
  if v_obecny is not distinct from p_coach_id then
    update public.prosby_trenera set status = 'wycofana', rozpatrzono = now() where athlete_id = v_ath and status = 'oczekuje';
    return null;
  end if;
  select p.id, p.coach_id into v_id, v_do from public.prosby_trenera p where p.athlete_id = v_ath and p.status = 'oczekuje';
  if v_id is not null and v_do = p_coach_id then return v_id; end if;
  update public.prosby_trenera set status = 'wycofana', rozpatrzono = now() where athlete_id = v_ath and status = 'oczekuje';
  insert into public.prosby_trenera (athlete_id, coach_id) values (v_ath, p_coach_id) returning id into v_id;
  return v_id;
end $function$
