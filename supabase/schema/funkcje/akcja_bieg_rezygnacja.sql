CREATE OR REPLACE FUNCTION public.akcja_bieg_rezygnacja(p_token uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare z public.akcja_bieg_zgody; v_nazwa text;
begin
  if p_token is null then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
  update public.akcja_bieg_zgody set zgoda_email = false, zmieniono_at = now() where token = p_token returning * into z;
  if not found then return jsonb_build_object('ok', false, 'powod', 'nie_ma'); end if;
  update public.akcja_bieg_uczestnicy set zgoda_email = false where bieg_id = z.bieg_id and konto_id = z.konto_id and rodzaj = 'ja';
  select b.nazwa into v_nazwa from public.akcja_biegi b where b.id = z.bieg_id;
  return jsonb_build_object('ok', true, 'nazwa', v_nazwa);
end $function$
