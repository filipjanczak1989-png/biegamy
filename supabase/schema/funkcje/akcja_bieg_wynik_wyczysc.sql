CREATE OR REPLACE FUNCTION public.akcja_bieg_wynik_wyczysc(p_uczestnik uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  update public.akcja_bieg_uczestnicy
     set ukonczony_at = null, wynik_log_id = null, wynik_s = null, wynik_dystans_km = null, wynik_wskazany = false,
         weryfikacja = null, weryfikacja_at = null, weryfikacja_przez = null
   where id = p_uczestnik and rodzaj = 'ja' and zaliczony_przez is null;
$function$
