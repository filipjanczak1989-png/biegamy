CREATE OR REPLACE FUNCTION public.akcja_bieg_wynik_do_rankingu(u akcja_bieg_uczestnicy)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select u.rodzaj = 'ja' and u.wynik_s is not null and u.wynik_dystans_km is not null and public.akcja_bieg_km_wyniku(u) <= public.akcja_bieg_gorna_rankingu(u) and coalesce(u.weryfikacja = 'zatwierdzony', not public.akcja_bieg_do_weryfikacji(u))
         and u.wynik_dystans_km > 0;
$function$
