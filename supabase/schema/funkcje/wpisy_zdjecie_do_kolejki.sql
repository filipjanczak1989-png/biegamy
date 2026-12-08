CREATE OR REPLACE FUNCTION public.wpisy_zdjecie_do_kolejki()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if tg_op = 'DELETE' then
    if old.zdjecie_sciezka is not null then
      insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values ('wpisy-zdjecia', old.zdjecie_sciezka, 'wpis_usuniety') on conflict (kubelek, sciezka) do nothing;
    end if;
  elsif old.zdjecie_sciezka is not null and new.zdjecie_sciezka is distinct from old.zdjecie_sciezka then
    insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values ('wpisy-zdjecia', old.zdjecie_sciezka, 'zdjecie_zdjete') on conflict (kubelek, sciezka) do nothing;
  end if;
  return null;
end $function$
