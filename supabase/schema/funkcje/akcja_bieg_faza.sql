CREATE OR REPLACE FUNCTION public.akcja_bieg_faza(b akcja_biegi, p_dzis date DEFAULT ((now() AT TIME ZONE 'Europe/Warsaw'::text))::date)
 RETURNS text
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when b.status = 'szkic' then 'szkic'
              when b.status = 'zakonczony' or p_dzis > b.wynik_do or (b.koniec_at is not null and (p_dzis > (b.koniec_at at time zone 'Europe/Warsaw')::date or (p_dzis = (now() at time zone 'Europe/Warsaw')::date and now() >= b.koniec_at))) then 'zakonczony'
              when p_dzis < b.dzien_od then 'zapisy'
              when p_dzis <= b.dzien_do then 'trwa'
              else 'wyniki' end;
$function$
