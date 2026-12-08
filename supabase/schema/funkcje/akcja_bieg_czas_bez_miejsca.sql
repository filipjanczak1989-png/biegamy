CREATE OR REPLACE FUNCTION public.akcja_bieg_czas_bez_miejsca(u akcja_bieg_uczestnicy, b akcja_biegi)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when u.rodzaj = 'ja' and u.ranking_zgoda_at is not null and u.wycofany_at is null and u.ukonczony_at is not null
                   and u.wynik_s is not null and u.wynik_dystans_km is not null and u.wynik_dystans_km = any(b.dystanse_km)
                   and public.akcja_bieg_km_wyniku(u) > u.wynik_dystans_km + 0.49
                   and coalesce(u.weryfikacja = 'zatwierdzony', not public.akcja_bieg_do_weryfikacji(u))
                   and not public.akcja_bieg_niepelnoletni(u.konto_id, b.dzien_od)
                   and public.akcja_bieg_wersja_od(b.regulamin_wersja, 4) and not public.akcja_bieg_wersja_od(b.regulamin_wersja, 5)
              then u.wynik_s end;
$function$
