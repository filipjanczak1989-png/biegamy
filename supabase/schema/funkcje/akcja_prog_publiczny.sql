CREATE OR REPLACE FUNCTION public.akcja_prog_publiczny(p_akcja_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case when p.przekroczony_at > now() - interval '48 hours'
              then jsonb_build_object('km', p.prog_km, 'at', p.przekroczony_at, 'cel', p.prog_km >= a.cel_km) end
    from public.akcja_progi p join public.akcje a on a.id = p.akcja_id
   where p.akcja_id = p_akcja_id
   order by p.prog_km desc
   limit 1
$function$
