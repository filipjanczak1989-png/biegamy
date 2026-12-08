CREATE OR REPLACE FUNCTION public.akcja_bieg_wynik_z_zegarka(u akcja_bieg_uczestnicy)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select (u.rodzaj = 'ja' and u.zaliczony_przez is null and u.wynik_log_id is null and coalesce((u.wynik_zamrozony ->> 'zegarek')::boolean, false)) or u.rodzaj = 'ja' and u.wynik_log_id is not null and u.zaliczony_przez is null
         and exists (select 1 from public.training_logs l where l.id = u.wynik_log_id and l.athlete_id = u.konto_id
                        and (l.source = 'intervals' or (u.wynik_wskazany and l.external_source = 'intervals')));
$function$
