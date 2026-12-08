CREATE OR REPLACE FUNCTION public.uzytkownik_zablokuj(p_athlete_id uuid)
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
  if p_athlete_id is null or p_athlete_id = v_ath then
    raise exception 'BLOKADA_SAMEGO_SIEBIE: nie można zablokować siebie';
  end if;
  if not exists (select 1 from public.athletes a where a.id = p_athlete_id) then
    raise exception 'BLOKADA_NIE_ISTNIEJE: nie ma takiego konta';
  end if;
  insert into public.blokady (blokujacy_id, zablokowany_id) values (v_ath, p_athlete_id) on conflict do nothing;
  get diagnostics n = row_count;
  /* 20261252: blokada kasuje obserwowanie i znajomości (także oczekujące prośby) w obie strony; odblokowanie ich nie przywraca; para trener-zawodnik zostaje nietknięta */
  if p_athlete_id = any (public.kontakt_zablokowani(v_ath)) then
    delete from public.follows f where (f.follower_id = v_ath and f.following_id = p_athlete_id) or (f.follower_id = p_athlete_id and f.following_id = v_ath);
    delete from public.friendships z where (z.requester_id = v_ath and z.addressee_id = p_athlete_id) or (z.requester_id = p_athlete_id and z.addressee_id = v_ath);
  end if;
  return n > 0;
end $function$
