CREATE OR REPLACE FUNCTION public.akcja_bieg_sprzatanie()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare b public.akcja_biegi; n integer := 0; v_dzis date := (now() at time zone 'Europe/Warsaw')::date;
begin
  for b in select * from public.akcja_biegi x where x.wynik_do + 90 < v_dzis
            and (x.podsumowanie is null or exists (select 1 from public.akcja_bieg_uczestnicy u where u.bieg_id = x.id)
                 or exists (select 1 from public.akcja_bieg_wyniki_org o where o.bieg_id = x.id)) loop
    update public.akcja_biegi set podsumowanie = coalesce(podsumowanie, public.akcja_bieg_liczby(b.id)) where id = b.id;
    delete from public.akcja_bieg_maile where bieg_id = b.id;
    delete from public.akcja_bieg_zgody where bieg_id = b.id;
    delete from public.akcja_bieg_uczestnicy where bieg_id = b.id;   -- zgłoszenia cegiełek: bieg_uczestnik_id → NULL (on delete set null); odznaki zostają w achievements
    delete from public.akcja_bieg_wyniki_org where bieg_id = b.id;   -- 20261233: wyniki wpisane przez organizatora (imiona) po 90 dniach też znikają
    n := n + 1;
  end loop;
  return n;
end $function$
