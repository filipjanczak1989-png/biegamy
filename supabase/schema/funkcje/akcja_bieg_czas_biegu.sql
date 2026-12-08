CREATE OR REPLACE FUNCTION public.akcja_bieg_czas_biegu(u akcja_bieg_uczestnicy, b akcja_biegi)
 RETURNS integer
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when u.rodzaj = 'ja' and u.wycofany_at is null and u.ukonczony_at is not null and u.wynik_s is not null
                   and u.wynik_dystans_km > 0 and u.wynik_dystans_km = any(b.dystanse_km)
              then public.akcja_bieg_czas_wersji(u.wynik_s, public.akcja_bieg_km_wyniku(u), u.wynik_dystans_km, b.regulamin_wersja) end;
$function$
