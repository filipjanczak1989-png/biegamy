CREATE OR REPLACE FUNCTION public.akcja_firmy_usun(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare f public.akcja_firmy; v_pliki jsonb;
begin
  if auth.uid() is null or not public.auth_is_coach() then raise exception 'akcja_firmy_usun: tylko trener' using errcode = '42501'; end if;
  if p_id is null then raise exception 'akcja_firmy_usun: brak id' using errcode = '22004'; end if;
  select * into f from public.akcja_firmy where id = p_id for update;
  if not found then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
  if f.usunieta_at is not null then return jsonb_build_object('ok', false, 'powod', 'juz_usunieta'); end if;
  -- do skasowania z kubełka: logo i plakat, ale tylko gdy żaden inny wiersz (łącznie z firmami próby) ich nie używa
  select coalesce(jsonb_agg(distinct regexp_replace(u, '^.*/akcja-firmy-logo/', '')), '[]'::jsonb) into v_pliki
    from unnest(array[f.logo_url, f.plakat_url]) u
   where u is not null and not exists (select 1 from public.akcja_firmy i where i.id <> f.id and (i.logo_url = u or i.plakat_url = u));
  update public.akcja_firmy
     set usunieta_at = now(), usunal = auth.uid(), ukryta = true, nazwa = '[usunięta]', link = null, logo_url = null, plakat_url = null, plakat_tekst = null
   where id = f.id;
  update public.akcja_firmy_zgloszenia set nazwa = '[usunięta]', link = null, email = null where firma_id = f.id;
  return jsonb_build_object('ok', true, 'pliki', v_pliki);
end $function$
