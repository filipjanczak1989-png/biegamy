CREATE OR REPLACE FUNCTION public.akcja_bieg_czas_rankingu(u akcja_bieg_uczestnicy, b akcja_biegi)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when u.rodzaj = 'ja' and u.ranking_zgoda_at is not null and u.wycofany_at is null and u.ukonczony_at is not null
                   and u.wynik_s is not null and u.wynik_dystans_km is not null and u.wynik_dystans_km = any(b.dystanse_km)
                   and public.akcja_bieg_wynik_do_rankingu(u) and not public.akcja_bieg_niepelnoletni(u.konto_id, b.dzien_od)
              then public.akcja_bieg_czas_biegu(u, b) end;
$function$
