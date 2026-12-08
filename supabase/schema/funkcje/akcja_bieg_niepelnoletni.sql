CREATE OR REPLACE FUNCTION public.akcja_bieg_niepelnoletni(p_konto uuid, p_dzien date)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (select 1 from public.athletes a where a.id = p_konto and a.date_of_birth is not null and a.date_of_birth > (p_dzien - interval '18 years')::date);
$function$
