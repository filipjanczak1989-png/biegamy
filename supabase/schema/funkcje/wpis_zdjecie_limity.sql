CREATE OR REPLACE FUNCTION public.wpis_zdjecie_limity(p_uid uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_ath uuid; v_up jsonb; v_proby integer := 0; v_zdj integer := 0; v_rzad integer := 0; v_powod text;
  v_od timestamptz := (date_trunc('day', now() at time zone 'Europe/Warsaw')) at time zone 'Europe/Warsaw';
begin
  if p_uid is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  select a.id into v_ath from public.athletes a where a.user_id = p_uid order by a.created_at limit 1;
  if v_ath is null then
    raise exception 'WPIS_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  v_up := public.wpisy_uprawnienia_dla(p_uid);
  select count(*) into v_proby from public.wpisy_zdjecia_log l
   where l.athlete_id = v_ath and l.kiedy >= v_od and l.wynik in ('zatwierdzone', 'odrzucone', 'blad');
  select count(*) into v_zdj from public.wpisy w
   where w.athlete_id = v_ath and w.zdjecie_sciezka is not null and w.created_at >= v_od;
  select count(*) into v_rzad from public.wpisy_zdjecia_log l
   where l.athlete_id = v_ath and l.kiedy >= v_od and l.wynik = 'odrzucone'
     and l.kiedy > coalesce((select max(z.kiedy) from public.wpisy_zdjecia_log z where z.athlete_id = v_ath and z.kiedy >= v_od and z.wynik = 'zatwierdzone'), '-infinity'::timestamptz);
  v_powod := case
    when not (v_up ->> 'moze_zdjecie')::boolean then 'uprawnienia'
    when v_zdj >= 3 then 'zdjecia_dzis'
    when v_proby >= 5 then 'proby_dzis'
    when v_rzad >= 3 then 'odrzucone_z_rzedu'
  end;
  return jsonb_build_object('mozna', v_powod is null, 'powod', v_powod, 'proby_dzis', v_proby, 'zdjecia_dzis', v_zdj, 'odrzucone_z_rzedu', v_rzad,
                            'limit_prob', 5, 'limit_zdjec', 3, 'limit_odrzucen', 3);
end $function$
