CREATE OR REPLACE FUNCTION public.trasa_mapa(p_log uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  m record;
  a record;
  v_swoj boolean;
begin
  if auth.uid() is null or p_log is null then return null; end if;
  select t.log_id, t.athlete_id, t.linia into m from public.trasy_mapa t where t.log_id = p_log;
  if not found then return null; end if;
  select x.user_id, x.coach_id, x.is_public, x.trasy_publiczne into a from public.athletes x where x.id = m.athlete_id;
  if not found then return null; end if;
  v_swoj := a.user_id is not distinct from auth.uid() or a.coach_id is not distinct from auth.uid();
  /* zgoda i profil publiczny sprawdzane na żywo także dla właściciela: bez zgody linii i tak nie ma (wyzwalacz), to drugi zamek */
  if a.is_public is not true or a.trasy_publiczne is not true then return null; end if;
  return jsonb_build_object('linia', m.linia, 'swoj', v_swoj,
                            'ksztalt', (select t.ksztalt_pub from public.trasy t where t.log_id = m.log_id));
end $function$
