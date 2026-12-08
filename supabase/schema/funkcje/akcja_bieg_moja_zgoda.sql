CREATE OR REPLACE FUNCTION public.akcja_bieg_moja_zgoda(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); b public.akcja_biegi;
begin
  if v_ja is null then raise exception 'akcja_bieg_moja_zgoda: zaloguj się' using errcode = '42501'; end if;
  select * into b from public.akcja_biegi where slug = p_slug;
  if not found then return jsonb_build_object('zgoda_email', false, 'ma_zapis', false); end if;
  return jsonb_build_object(
    'zgoda_email', coalesce((select z.zgoda_email from public.akcja_bieg_zgody z where z.bieg_id = b.id and z.konto_id = v_ja), false),
    'ma_zapis', exists (select 1 from public.akcja_bieg_uczestnicy u where u.bieg_id = b.id and u.konto_id = v_ja and u.wycofany_at is null));
end $function$
