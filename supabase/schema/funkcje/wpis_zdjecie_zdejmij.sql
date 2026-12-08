CREATE OR REPLACE FUNCTION public.wpis_zdjecie_zdejmij(p_wpis_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_sciezka text; v_jest boolean;
begin
  select true, w.zdjecie_sciezka into v_jest, v_sciezka from public.wpisy w where w.id = p_wpis_id for update;
  if v_jest is null then
    raise exception 'WPIS_NIE_ISTNIEJE: nie ma wpisu o tym id';
  end if;
  if v_sciezka is null then
    raise exception 'WPIS_BEZ_ZDJECIA: ten wpis nie ma zdjęcia do zdjęcia';
  end if;
  update public.wpisy
     set zdjecie_sciezka = null, zdjecie_status = 'odrzucone', zdjecie_ocenil = 'admin', zdjecie_ocena_at = now()
   where id = p_wpis_id;
  return jsonb_build_object('wpis_id', p_wpis_id, 'zdjecie_zdjete', true, 'plik_w_kolejce', exists (
    select 1 from public.pliki_do_usuniecia q where q.kubelek = 'wpisy-zdjecia' and q.sciezka = v_sciezka));
end $function$
