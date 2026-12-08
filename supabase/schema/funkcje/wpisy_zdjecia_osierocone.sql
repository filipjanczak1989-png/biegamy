CREATE OR REPLACE FUNCTION public.wpisy_zdjecia_osierocone()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ile integer;
begin
  insert into public.pliki_do_usuniecia (kubelek, sciezka, powod)
  select 'wpisy-zdjecia', o.name, 'osierocony'
    from storage.objects o
   where o.bucket_id = 'wpisy-zdjecia'
     and o.created_at < now() - interval '1 hour'
     and not exists (select 1 from public.wpisy w where w.zdjecie_sciezka = o.name)
  on conflict (kubelek, sciezka) do nothing;
  get diagnostics v_ile = row_count;
  return v_ile;
end $function$
