CREATE OR REPLACE FUNCTION public.akcja_bieg_po_koncu(p_bieg uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce((select public.akcja_bieg_faza(b) = 'zakonczony' from public.akcja_biegi b where b.id = p_bieg), false);
$function$
