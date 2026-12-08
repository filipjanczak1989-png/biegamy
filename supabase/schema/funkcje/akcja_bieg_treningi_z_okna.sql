CREATE OR REPLACE FUNCTION public.akcja_bieg_treningi_z_okna(p_slug text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); b public.akcja_biegi;
begin
  if v_ja is null then raise exception 'akcja_bieg_treningi_z_okna: zaloguj się' using errcode = '42501'; end if;
  select * into b from public.akcja_biegi where slug = p_slug;
  if not found then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'dzien', (x.logged_at at time zone 'Europe/Warsaw')::date, 'km', x.distance_km, 'czas_s', public.akcja_bieg_sekundy(x.duration),
                                                       'typ', x.training_type, 'zalicza_km', public.akcja_bieg_dystans_zaliczony(b.dystanse_km, x.distance_km), 'z_zegarka', (x.source is not distinct from 'intervals' or x.external_source is not distinct from 'intervals')) order by x.logged_at)
    from public.training_logs x
   where x.athlete_id = v_ja and x.distance_km > 0 and coalesce(x.training_type, '') not like '\_\_badge\_\_%' and public.akcja_typ_liczy(x.training_type, x.external_type)
     and (x.logged_at at time zone 'Europe/Warsaw')::date between b.dzien_od and b.dzien_do and (b.koniec_at is null or x.logged_at < b.koniec_at)), '[]'::jsonb);
end $function$
