CREATE OR REPLACE FUNCTION public.akcja_bieg_wynik_ustal(p_id uuid, p_log_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); u public.akcja_bieg_uczestnicy; b public.akcja_biegi; v_faza text;
begin
  if v_ja is null then raise exception 'akcja_bieg_wynik_ustal: zaloguj się' using errcode = '42501'; end if;
  select * into u from public.akcja_bieg_uczestnicy where id = p_id;
  if not found or u.konto_id <> v_ja or u.rodzaj <> 'ja' or u.wycofany_at is not null then return jsonb_build_object('ok', false, 'powod', 'nie_twoj'); end if;
  select * into b from public.akcja_biegi where id = u.bieg_id;
  v_faza := public.akcja_bieg_faza(b);
  if v_faza not in ('trwa', 'wyniki') then return jsonb_build_object('ok', false, 'powod', 'poza_oknem', 'faza', v_faza); end if;
  return public.akcja_bieg_wynik_z_treningu(u.id, p_log_id);
end $function$
