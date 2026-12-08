CREATE OR REPLACE FUNCTION public.akcja_bieg_trening_zmieniony()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare r record; v jsonb;
begin
  for r in select u.id, u.wynik_wskazany from public.akcja_bieg_uczestnicy u
            where u.wynik_log_id = new.id and u.rodzaj = 'ja' and u.wycofany_at is null and not public.akcja_bieg_po_koncu(u.bieg_id) loop
    v := public.akcja_bieg_wynik_z_treningu(r.id, new.id);   -- ten sam trening z nowymi danymi; decyzję o weryfikacji przy zmianie wyniku kasuje trigger z 20261206
    if not coalesce((v->>'ok')::boolean, false) then perform public.akcja_bieg_wynik_wyczysc(r.id);
    elsif not r.wynik_wskazany then update public.akcja_bieg_uczestnicy set wynik_wskazany = false where id = r.id;   -- p_log_id ustawia „wskazany”: wynik z automatu zostaje automatowi
    end if;
  end loop;
  insert into public.akcja_bieg_treningi_po_koncu (log_id, bieg_id) select new.id, u.bieg_id from public.akcja_bieg_uczestnicy u join public.akcja_biegi b on b.id = u.bieg_id where auth.uid() is not null and u.konto_id = new.athlete_id and u.rodzaj = 'ja' and u.wycofany_at is null and public.akcja_bieg_faza(b) = 'zakonczony' and (now() at time zone 'Europe/Warsaw')::date <= coalesce(b.zalicz_do, b.wynik_do + 7) on conflict do nothing; return null;
end $function$
