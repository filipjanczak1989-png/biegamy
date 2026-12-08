CREATE OR REPLACE FUNCTION public.uzytkownik_odblokuj(p_athlete_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_ath uuid; n integer;
begin
  select a.id into v_ath from public.athletes a where a.user_id = auth.uid() limit 1;
  if v_ath is null then
    raise exception 'BLOKADA_BRAK_KONTA: konto nie ma profilu zawodnika';
  end if;
  delete from public.blokady where blokujacy_id = v_ath and zablokowany_id = p_athlete_id;
  get diagnostics n = row_count;
  return n > 0;
end $function$
