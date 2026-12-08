CREATE OR REPLACE FUNCTION public.akcja_bieg_sekundy(p_tekst text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case
    when p_tekst ~ '^\s*\d{1,6}\s*$' then nullif(btrim(p_tekst)::integer, 0)
    when p_tekst ~ '^\s*\d{1,2}:[0-5]\d:[0-5]\d\s*$' then split_part(btrim(p_tekst), ':', 1)::integer * 3600 + split_part(btrim(p_tekst), ':', 2)::integer * 60 + split_part(btrim(p_tekst), ':', 3)::integer
    when p_tekst ~ '^\s*\d{1,3}:[0-5]\d\s*$' then split_part(btrim(p_tekst), ':', 1)::integer * 60 + split_part(btrim(p_tekst), ':', 2)::integer
    else null end;
$function$
