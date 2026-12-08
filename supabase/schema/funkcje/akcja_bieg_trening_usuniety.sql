CREATE OR REPLACE FUNCTION public.akcja_bieg_trening_usuniety()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r record;
begin
  for r in select u.id from public.akcja_bieg_uczestnicy u where u.wynik_log_id = old.id and u.rodzaj = 'ja' and not public.akcja_bieg_po_koncu(u.bieg_id) loop
    perform public.akcja_bieg_wynik_wyczysc(r.id);
  end loop;
  update public.akcja_bieg_uczestnicy u set wynik_zamrozony = jsonb_build_object('km', old.distance_km, 'zegarek', coalesce(old.source = 'intervals' or (u.wynik_wskazany and old.external_source = 'intervals'), false)) where u.wynik_log_id = old.id and u.rodzaj = 'ja' and u.ukonczony_at is not null and u.zaliczony_przez is null and public.akcja_bieg_po_koncu(u.bieg_id); return old;
end $function$
