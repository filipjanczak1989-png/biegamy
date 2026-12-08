CREATE OR REPLACE FUNCTION public.akcja_bieg_zalicz_recznie(p_id uuid, p_dystans_km numeric, p_wynik_s integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare u public.akcja_bieg_uczestnicy; b public.akcja_biegi;
begin
  if auth.uid() is null or not public.auth_is_coach() then raise exception 'akcja_bieg_zalicz_recznie: tylko trener' using errcode = '42501'; end if;
  select * into u from public.akcja_bieg_uczestnicy where id = p_id for update;
  if not found or u.wycofany_at is not null then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
  select * into b from public.akcja_biegi where id = u.bieg_id;
  if public.akcja_bieg_faza(b) in ('szkic', 'zapisy') then return jsonb_build_object('ok', false, 'powod', 'przed_biegiem'); end if;
  if (now() at time zone 'Europe/Warsaw')::date > coalesce(b.zalicz_do, b.wynik_do + 7) then return jsonb_build_object('ok', false, 'powod', 'za_pozno'); end if;
  if p_wynik_s is not null and (u.rodzaj = 'dziecko' or p_wynik_s not between 60 and 86400) then return jsonb_build_object('ok', false, 'powod', 'czas'); end if;
  if u.rodzaj = 'ja' then
    if p_dystans_km is null or p_dystans_km <> trunc(p_dystans_km) or not (p_dystans_km::integer = any(b.dystanse_km)) then return jsonb_build_object('ok', false, 'powod', 'dystans'); end if;
    update public.akcja_bieg_uczestnicy set wynik_dystans_km = p_dystans_km::integer, wynik_s = p_wynik_s, wynik_log_id = null, ukonczony_at = coalesce(ukonczony_at, now()),
           zaliczony_przez = auth.uid(), odznaka = case when odznaka = 'zlota' then 'zlota' else 'zwykla' end where id = u.id;
  else
    if p_dystans_km is null or p_dystans_km < 0.1 or p_dystans_km > 100 then return jsonb_build_object('ok', false, 'powod', 'dystans'); end if;
    update public.akcja_bieg_uczestnicy set dystans_wlasny_km = round(p_dystans_km, 2), ukonczony_at = coalesce(ukonczony_at, now()), zaliczony_przez = auth.uid(),
           odznaka = case when odznaka = 'zlota' then 'zlota' else 'zwykla' end where id = u.id;
  end if;
  update public.akcja_bieg_uczestnicy set wynik_usuniety_at = null, wynik_usuniety_powod = null, wynik_usuniety_przez = null where id = u.id and wynik_usuniety_at is not null; perform public.akcja_bieg_wynik_powiadom(u); perform public.akcja_bieg_odznaka(u.id);
  return jsonb_build_object('ok', true);
end $function$
