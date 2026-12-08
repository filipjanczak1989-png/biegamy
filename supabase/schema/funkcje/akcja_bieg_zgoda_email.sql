CREATE OR REPLACE FUNCTION public.akcja_bieg_zgoda_email(p_slug text, p_zgoda boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); b public.akcja_biegi; v boolean := coalesce(p_zgoda, false);
begin
  if v_ja is null then raise exception 'akcja_bieg_zgoda_email: zaloguj się' using errcode = '42501'; end if;
  select * into b from public.akcja_biegi where slug = p_slug;
  if not found then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
  if public.akcja_bieg_faza(b) not in ('zapisy', 'trwa', 'wyniki') then return jsonb_build_object('ok', false, 'powod', 'zamkniete'); end if;
  if not exists (select 1 from public.akcja_bieg_uczestnicy u where u.bieg_id = b.id and u.konto_id = v_ja and u.wycofany_at is null) then
    return jsonb_build_object('ok', false, 'powod', 'brak_zapisu');
  end if;
  insert into public.akcja_bieg_zgody (bieg_id, konto_id, zgoda_email) values (b.id, v_ja, v)
    on conflict (bieg_id, konto_id) do update set zgoda_email = excluded.zgoda_email, zmieniono_at = now();
  update public.akcja_bieg_uczestnicy set zgoda_email = v where bieg_id = b.id and konto_id = v_ja and rodzaj = 'ja';
  return jsonb_build_object('ok', true, 'zgoda_email', v);
end $function$
