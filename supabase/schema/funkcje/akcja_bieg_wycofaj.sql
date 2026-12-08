CREATE OR REPLACE FUNCTION public.akcja_bieg_wycofaj(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_ja uuid := public.auth_my_athlete_id(); u public.akcja_bieg_uczestnicy;
begin
  if v_ja is null then raise exception 'akcja_bieg_wycofaj: zaloguj się' using errcode = '42501'; end if;
  select * into u from public.akcja_bieg_uczestnicy where id = p_id for update;
  if not found or u.konto_id <> v_ja then return jsonb_build_object('ok', false, 'powod', 'nie_twoj'); end if;
  if u.wycofany_at is not null then return jsonb_build_object('ok', false, 'powod', 'juz_wycofany'); end if;
  if u.ukonczony_at is not null then return jsonb_build_object('ok', false, 'powod', 'ukonczony'); end if;
  update public.akcja_bieg_uczestnicy set wycofany_at = now() where id = u.id;
  return jsonb_build_object('ok', true);
end $function$
