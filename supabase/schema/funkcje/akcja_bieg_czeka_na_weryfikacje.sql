CREATE OR REPLACE FUNCTION public.akcja_bieg_czeka_na_weryfikacje(u akcja_bieg_uczestnicy)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(u.ukonczony_at is not null and u.wycofany_at is null and u.wynik_dystans_km is not null
                  and public.akcja_bieg_km_wyniku(u) <= public.akcja_bieg_gorna_rankingu(u) and public.akcja_bieg_do_weryfikacji(u), false);
$function$
