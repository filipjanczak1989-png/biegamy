CREATE OR REPLACE FUNCTION public.wpisy_uprawnienia()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  /* 20261254: logika w wpisy_uprawnienia_dla(uid), wynik bez zmian */
  if auth.uid() is null then
    raise exception 'WPIS_NIEZALOGOWANY: brak zalogowanego konta';
  end if;
  return public.wpisy_uprawnienia_dla(auth.uid());
end $function$
