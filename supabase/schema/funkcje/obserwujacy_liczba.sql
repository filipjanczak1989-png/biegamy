CREATE OR REPLACE FUNCTION public.obserwujacy_liczba(p_athlete uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select case when exists (select 1 from public.athletes a
                            where a.id = p_athlete
                              and (a.is_public is true or a.user_id = (select auth.uid()) or a.coach_id = (select auth.uid()))
                              and not (a.id = any (((select public.kontakt_zablokowani_moje())::uuid[]))))   -- 20261252: profil osoby zablokowanej w którąkolwiek stronę (poza parą trener-zawodnik) nie istnieje
              then (select count(*)::integer from public.follows f where f.following_id = p_athlete and not (f.follower_id = any (((select public.kontakt_zablokowani_moje())::uuid[])))) end
$function$
