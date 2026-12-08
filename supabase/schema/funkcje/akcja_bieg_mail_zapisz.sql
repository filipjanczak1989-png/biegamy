CREATE OR REPLACE FUNCTION public.akcja_bieg_mail_zapisz(p_bieg_id uuid, p_konto_id uuid, p_blad text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  insert into public.akcja_bieg_maile (bieg_id, konto_id, blad, stan) values (p_bieg_id, p_konto_id, left(p_blad, 300), case when p_blad is null then 'wyslany' else 'niepewny' end)
    on conflict (bieg_id, konto_id, rodzaj) do update set wyslano_at = now(), zmieniono_at = now(), blad = excluded.blad, stan = excluded.stan;
$function$
