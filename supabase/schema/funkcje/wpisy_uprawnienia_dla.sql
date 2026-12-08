CREATE OR REPLACE FUNCTION public.wpisy_uprawnienia_dla(p_uid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ath uuid; v_utw timestamptz; v_dni integer := 0; v_wiek integer := 0;
begin
  /* 20261257: dodane pole moderator; reszta jak w 20261254 */
  if p_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id, a.created_at into v_ath, v_utw from public.athletes a where a.user_id = p_uid limit 1;
  if v_ath is not null then
    select count(distinct (t.logged_at at time zone 'Europe/Warsaw')::date) into v_dni
      from public.training_logs t
     where t.athlete_id = v_ath
       and t.logged_at is not null
       and t.distance_km >= 1
       and coalesce(btrim(t.training_type), '') <> 'odpoczynek'
       and coalesce(t.training_type, '') not like '\_\_badge\_\_%';
    v_wiek := greatest(0, floor(extract(epoch from (now() - v_utw)) / 86400))::integer;
  end if;
  return jsonb_build_object('dni_treningowe', v_dni, 'wiek_konta_dni', v_wiek, 'moze_tekst', v_dni >= 1, 'moze_zdjecie', v_dni >= 3 and v_wiek >= 3,
                            'moderator', public.wpisy_moderator_dla(p_uid));
end $function$
