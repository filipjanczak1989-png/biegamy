CREATE OR REPLACE FUNCTION public.akcja_bieg_moi(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); b public.akcja_biegi;
begin
  if v_ja is null then raise exception 'akcja_bieg_moi: zaloguj się' using errcode = '42501'; end if;
  select * into b from public.akcja_biegi where slug = p_slug;
  if not found then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'rodzaj', u.rodzaj, 'imie', u.imie, 'zgoda_imie', u.zgoda_imie, 'numer', u.numer, 'dystans_km', u.dystans_km,
                                                        'dystans_wlasny_km', u.dystans_wlasny_km, 'zgoda_email', u.zgoda_email, 'wynik_s', u.wynik_s, 'wynik_dystans_km', u.wynik_dystans_km,
                                                        'ukonczony_at', u.ukonczony_at, 'odznaka', u.odznaka, 'regulamin_wersja', u.regulamin_wersja,
                                                        'ranking_zgoda', u.ranking_zgoda_at is not null, 'wynik_reczny', (u.rodzaj = 'ja' and u.ukonczony_at is not null and not public.akcja_bieg_wynik_z_zegarka(u)), 'wynik_trening_km', coalesce((select l.distance_km from public.training_logs l where l.id = u.wynik_log_id and l.athlete_id = u.konto_id), (u.wynik_zamrozony ->> 'km')::numeric), 'czas_biegu_s', public.akcja_bieg_czas_biegu(u, b), 'z_tempa', public.akcja_bieg_z_tempa(u, b), 'wynik_usuniety', u.wynik_usuniety_at is not null, 'wynik_usuniety_powod', u.wynik_usuniety_powod, 'do_weryfikacji', public.akcja_bieg_czeka_na_weryfikacje(u), 'weryfikacja', u.weryfikacja, 'po_usunieciu', public.akcja_bieg_po_usunieciu(u)) order by u.numer)
                     from public.akcja_bieg_uczestnicy u where u.bieg_id = b.id and u.konto_id = v_ja and u.wycofany_at is null), '[]'::jsonb);
end $function$
