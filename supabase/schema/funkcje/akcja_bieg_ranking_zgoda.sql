CREATE OR REPLACE FUNCTION public.akcja_bieg_ranking_zgoda(p_slug text, p_zgoda boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); b public.akcja_biegi; v_id uuid;
begin
  if v_ja is null then raise exception 'akcja_bieg_ranking_zgoda: zaloguj się' using errcode = '42501'; end if;
  select * into b from public.akcja_biegi where slug = p_slug;
  if not found then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
  if coalesce(p_zgoda, false) and public.akcja_bieg_niepelnoletni(v_ja, b.dzien_od) then return jsonb_build_object('ok', false, 'powod', 'ranking_wiek'); end if;
  update public.akcja_bieg_uczestnicy set ranking_zgoda_at = case when coalesce(p_zgoda, false) then coalesce(ranking_zgoda_at, now()) end
   where bieg_id = b.id and konto_id = v_ja and rodzaj = 'ja' and wycofany_at is null
  returning id into v_id;
  if v_id is null then return jsonb_build_object('ok', false, 'powod', 'brak_zapisu'); end if;
  return jsonb_build_object('ok', true, 'ranking', coalesce(p_zgoda, false));
end $function$
