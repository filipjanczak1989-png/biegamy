CREATE OR REPLACE FUNCTION public.akcja_bieg_panel(p_slug text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare b public.akcja_biegi;
begin
  if auth.uid() is null or not public.auth_is_coach() then raise exception 'akcja_bieg_panel: tylko trener' using errcode = '42501'; end if;
  if p_slug is null then select * into b from public.akcja_biegi order by dzien_od desc, utworzono desc limit 1;
  else select * into b from public.akcja_biegi where slug = p_slug; end if;
  if not found then return jsonb_build_object('biegi', '[]'::jsonb, 'bieg', null, 'uczestnicy', '[]'::jsonb); end if;
  return jsonb_build_object(
    'biegi', coalesce((select jsonb_agg(jsonb_build_object('slug', x.slug, 'nazwa', x.nazwa, 'dzien_od', x.dzien_od, 'faza', public.akcja_bieg_faza(x)) order by x.dzien_od desc) from public.akcja_biegi x), '[]'::jsonb),
    'bieg', jsonb_build_object('slug', b.slug, 'nazwa', b.nazwa, 'dzien_od', b.dzien_od, 'dzien_do', b.dzien_do, 'wynik_do', b.wynik_do, 'dystanse_km', to_jsonb(b.dystanse_km),
                               'faza', public.akcja_bieg_faza(b), 'status', b.status, 'regulamin_wersja', b.regulamin_wersja, 'zalicz_do', coalesce(b.zalicz_do, b.wynik_do + 7), 'koniec_at', b.koniec_at, 'posprzatany', b.podsumowanie is not null,
                               'zgody_email', (select count(*) from public.akcja_bieg_zgody z where z.bieg_id = b.id and z.zgoda_email), 'maile_na_dobe', 90, 'maile_dob', 2),
    'uczestnicy', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'numer', u.numer, 'imie', u.imie, 'rodzaj', u.rodzaj, 'dystans_km', u.dystans_km,
        'dystans_wlasny_km', u.dystans_wlasny_km, 'wynik_dystans_km', u.wynik_dystans_km, 'ukonczony', u.ukonczony_at is not null, 'zaliczony_recznie', u.zaliczony_przez is not null,
        'z_treningu', u.wynik_log_id is not null, 'odznaka', u.odznaka, 'wycofany', u.wycofany_at is not null, 'wynik_usuniety', u.wynik_usuniety_at is not null, 'wynik_usuniety_powod', u.wynik_usuniety_powod, 'do_sprawdzenia', to_jsonb(public.akcja_bieg_do_sprawdzenia(u)), 'do_weryfikacji', public.akcja_bieg_czeka_na_weryfikacje(u), 'weryfikacja', u.weryfikacja, 'wynik_s', case when u.ukonczony_at is not null then u.wynik_s end, 'trening_km', case when u.rodzaj = 'ja' and u.ukonczony_at is not null then round(public.akcja_bieg_km_wyniku(u), 2) end, 'zrodlo', public.akcja_bieg_zrodlo_wyniku(u)) order by u.numer)
      from public.akcja_bieg_uczestnicy u where u.bieg_id = b.id), '[]'::jsonb));
end $function$
