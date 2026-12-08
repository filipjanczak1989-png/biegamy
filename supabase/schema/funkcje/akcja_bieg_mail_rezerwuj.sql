CREATE OR REPLACE FUNCTION public.akcja_bieg_mail_rezerwuj(p_bieg_id uuid, p_konto_id uuid, p_teraz timestamp with time zone DEFAULT now())
 RETURNS integer
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  insert into public.akcja_bieg_maile as m (bieg_id, konto_id, stan, proby, wyslano_at, zmieniono_at)
  select p_bieg_id, p_konto_id, 'wysylam', 1, p_teraz, p_teraz
   where exists (select 1 from public.akcja_bieg_zgody z where z.bieg_id = p_bieg_id and z.konto_id = p_konto_id and z.zgoda_email)
  on conflict (bieg_id, konto_id, rodzaj) do update set stan = 'wysylam', proby = m.proby + 1, wyslano_at = p_teraz, zmieniono_at = p_teraz
   where m.stan = 'blad' and m.proby < 3 and m.zmieniono_at <= p_teraz - interval '15 minutes'
  returning m.proby;
$function$
