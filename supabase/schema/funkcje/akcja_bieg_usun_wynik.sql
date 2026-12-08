CREATE OR REPLACE FUNCTION public.akcja_bieg_usun_wynik(p_id uuid, p_powod text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare u public.akcja_bieg_uczestnicy; b public.akcja_biegi; v_powod text := btrim(coalesce(p_powod, ''));
begin
  if auth.uid() is null or not public.auth_is_coach() then raise exception 'akcja_bieg_usun_wynik: tylko trener' using errcode = '42501'; end if;
  select * into u from public.akcja_bieg_uczestnicy where id = p_id for update;
  if not found or u.wycofany_at is not null then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
  select * into b from public.akcja_biegi where id = u.bieg_id;
  if public.akcja_bieg_faza(b) in ('szkic', 'zapisy') then return jsonb_build_object('ok', false, 'powod', 'przed_biegiem'); end if;
  if (now() at time zone 'Europe/Warsaw')::date > coalesce(b.zalicz_do, b.wynik_do + 7) then return jsonb_build_object('ok', false, 'powod', 'za_pozno'); end if;
  if char_length(v_powod) not between 3 and 200 or v_powod ~ '[[:cntrl:]]' then return jsonb_build_object('ok', false, 'powod', 'zly_powod'); end if;
  if u.ukonczony_at is null then return jsonb_build_object('ok', false, 'powod', 'bez_wyniku'); end if;
  update public.akcja_bieg_uczestnicy
     set wynik_usuniete_treningi = wynik_usuniete_treningi || coalesce((select l.id::text || ':' || public.akcja_bieg_slad(l) from public.training_logs l where l.id = u.wynik_log_id), 'bez_treningu:' || to_char(now() at time zone 'UTC', 'YYYYMMDDHH24MISS')), ukonczony_at = null, wynik_log_id = null, wynik_s = null, wynik_dystans_km = null, wynik_wskazany = false, zaliczony_przez = null, dystans_wlasny_km = null,
         wynik_usuniety_at = now(), wynik_usuniety_powod = v_powod, wynik_usuniety_przez = auth.uid()
   where id = u.id;
  perform public.akcja_bieg_wynik_powiadom(u);
  return jsonb_build_object('ok', true);
end $function$
