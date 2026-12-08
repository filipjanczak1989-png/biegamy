CREATE OR REPLACE FUNCTION public.akcja_bieg_po_usunieciu(u akcja_bieg_uczestnicy)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(u.rodzaj = 'ja' and u.ukonczony_at is not null and u.zaliczony_przez is null and cardinality(u.wynik_usuniete_treningi) > 0, false);
$function$
