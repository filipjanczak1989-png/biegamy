CREATE OR REPLACE FUNCTION public.akcja_bieg_do_weryfikacji(u akcja_bieg_uczestnicy)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(u.rodzaj = 'ja' and u.wynik_s > 0 and k.km > 0 and (u.wynik_s < k.km * 180 or u.wynik_s > k.km * 2160 or (k.km > 42.2 and public.akcja_bieg_wersja_od((select b.regulamin_wersja from public.akcja_biegi b where b.id = u.bieg_id), 6)) or public.akcja_bieg_po_usunieciu(u)), false)
    from (select public.akcja_bieg_km_wyniku(u) as km) k;
$function$
