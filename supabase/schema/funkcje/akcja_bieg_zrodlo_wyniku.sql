CREATE OR REPLACE FUNCTION public.akcja_bieg_zrodlo_wyniku(u akcja_bieg_uczestnicy)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when u.rodzaj <> 'ja' or u.ukonczony_at is null then null
              when u.zaliczony_przez is not null then 'organizator'
              when public.akcja_bieg_wynik_z_zegarka(u) then 'zegarek'
              else 'wpis ręczny' end;
$function$
