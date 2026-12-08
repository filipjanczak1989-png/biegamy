CREATE OR REPLACE FUNCTION public.akcja_bieg_czas_wersji(p_s integer, p_km numeric, p_d integer, p_wersja text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when public.akcja_bieg_wersja_od(p_wersja, 6) and p_s is not null and p_d > 0 and p_km > p_d + 0.49 then round(p_s * p_d / p_km)::integer
              else public.akcja_bieg_czas_na_dystans(p_s, p_km, p_d, public.akcja_bieg_wersja_od(p_wersja, 5)) end;
$function$
