CREATE OR REPLACE FUNCTION public.akcja_progi_zapisz()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare a public.akcje; v_suma numeric; v_n integer := 0; v_k integer;
begin
  for a in select * from public.akcje where wystartowala_at is not null order by created_at, id loop
    begin
      v_suma := (public.akcja_licznik(a.slug)->>'suma_km')::numeric;
      if v_suma is null then continue; end if;
      if a.testowa then delete from public.akcja_progi where akcja_id = a.id and prog_km > v_suma; end if;
      insert into public.akcja_progi (akcja_id, prog_km) select a.id, p from public.akcja_progi_lista(a.cel_km, v_suma) p
        on conflict (akcja_id, prog_km) do nothing;
      get diagnostics v_k = row_count;
      v_n := v_n + v_k;
    exception when others then
      raise warning 'akcja_progi_zapisz %: %', a.slug, sqlerrm;   -- jedna akcja nie blokuje drugiej; ślad w cron.job_run_details
    end;
  end loop;
  return v_n;
end $function$
