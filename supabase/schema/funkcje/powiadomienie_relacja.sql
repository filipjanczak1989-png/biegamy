CREATE OR REPLACE FUNCTION public.powiadomienie_relacja(p_od uuid, p_do uuid, p_typ text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(
    p_od is not null and p_do is not null and p_od <> p_do
    and exists (select 1 from public.athletes ja where ja.id = p_od and ja.user_id = (select auth.uid()))
    and not (p_do = any (public.kontakt_zablokowani(p_od)))   -- 20261252: żadne powiadomienie (ani push) między zablokowanymi, poza parą trener-zawodnik
    and case p_typ
      when 'follow' then exists (select 1 from public.follows f where f.follower_id = p_od and f.following_id = p_do)
      when 'friend_request' then exists (select 1 from public.friendships z where (z.requester_id = p_od and z.addressee_id = p_do) or (z.requester_id = p_do and z.addressee_id = p_od))
      when 'friend_accepted' then exists (select 1 from public.friendships z where (z.requester_id = p_od and z.addressee_id = p_do) or (z.requester_id = p_do and z.addressee_id = p_od))
      when 'chat' then exists (select 1 from public.peer_messages m where m.from_id = p_od and m.to_id = p_do)
      when 'comment' then exists (select 1 from public.log_comments c join public.training_logs l on l.id = c.log_id where c.athlete_id = p_od and l.athlete_id = p_do)
      when 'duel' then exists (select 1 from public.duels d where (d.challenger_id = p_od and d.opponent_id = p_do) or (d.challenger_id = p_do and d.opponent_id = p_od))
      when 'athlete_message' then exists (select 1 from public.athletes ja join public.athletes t on t.user_id = ja.coach_id where ja.id = p_od and t.id = p_do)
      else false
    end, false)
$function$
