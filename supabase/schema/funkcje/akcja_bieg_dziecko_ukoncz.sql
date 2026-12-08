CREATE OR REPLACE FUNCTION public.akcja_bieg_dziecko_ukoncz(p_id uuid, p_dystans_km numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); u public.akcja_bieg_uczestnicy; b public.akcja_biegi; v_faza text;
begin
  if v_ja is null then raise exception 'akcja_bieg_dziecko_ukoncz: zaloguj się' using errcode = '42501'; end if;
  select * into u from public.akcja_bieg_uczestnicy where id = p_id for update;
  if not found or u.konto_id <> v_ja or u.rodzaj <> 'dziecko' or u.wycofany_at is not null then return jsonb_build_object('ok', false, 'powod', 'nie_twoj'); end if;
  select * into b from public.akcja_biegi where id = u.bieg_id;
  v_faza := public.akcja_bieg_faza(b);
  if u.wynik_usuniety_at is not null then return jsonb_build_object('ok', false, 'powod', 'usuniety'); end if; if v_faza not in ('trwa', 'wyniki') then return jsonb_build_object('ok', false, 'powod', 'poza_oknem', 'faza', v_faza); end if;
  if p_dystans_km is null or p_dystans_km < 0.1 or p_dystans_km > 100 then return jsonb_build_object('ok', false, 'powod', 'dystans'); end if;
  update public.akcja_bieg_uczestnicy set dystans_wlasny_km = round(p_dystans_km, 2), ukonczony_at = coalesce(ukonczony_at, now()), zaliczony_przez = null,
         odznaka = case when odznaka = 'zlota' then 'zlota' else 'zwykla' end where id = u.id;
  perform public.akcja_bieg_odznaka(u.id);
  return jsonb_build_object('ok', true, 'dystans_wlasny_km', round(p_dystans_km, 2));
end $function$
