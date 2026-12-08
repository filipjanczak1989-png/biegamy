CREATE OR REPLACE FUNCTION public.trasy_pytanie()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  a record;
  v_zegarek boolean;
begin
  if auth.uid() is null then return null; end if;
  select t.id, t.is_public, t.trasy_publiczne, t.trasy_odpowiedz, t.trasy_odpowiedz_at, t.intervals_token_dead_at into a
    from public.athletes t where t.user_id = auth.uid() order by t.created_at limit 1;
  if not found then return jsonb_build_object('pytac', false, 'powod', 'konto', 'ponownie_od', null); end if;
  if a.trasy_publiczne then return jsonb_build_object('pytac', false, 'powod', 'zgoda_jest', 'ponownie_od', null); end if;
  if a.is_public is not true then return jsonb_build_object('pytac', false, 'powod', 'profil_prywatny', 'ponownie_od', null); end if;
  v_zegarek := a.intervals_token_dead_at is null
               and exists (select 1 from public.intervals_credentials c where c.athlete_id = a.id and (c.access_token is not null or c.api_key is not null));
  if not v_zegarek then return jsonb_build_object('pytac', false, 'powod', 'bez_zegarka', 'ponownie_od', null); end if;
  if a.trasy_odpowiedz is null then return jsonb_build_object('pytac', true, 'powod', 'bez_odpowiedzi', 'ponownie_od', null); end if;
  if a.trasy_odpowiedz = 'nie_teraz' then
    if a.trasy_odpowiedz_at is null or a.trasy_odpowiedz_at <= now() - interval '30 days' then return jsonb_build_object('pytac', true, 'powod', 'po_30_dniach', 'ponownie_od', null); end if;
    return jsonb_build_object('pytac', false, 'powod', 'nie_teraz', 'ponownie_od', a.trasy_odpowiedz_at + interval '30 days');
  end if;
  return jsonb_build_object('pytac', false, 'powod', 'odpowiedziano', 'ponownie_od', null);
end $function$
