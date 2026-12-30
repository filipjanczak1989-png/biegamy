-- Prototyp odczytu dla laboratorium, nie migracja. Sesja authenticated z RLS.
-- Nie uruchamiać jako właściciel tabel ani service_role.
-- Docelowo pojedynczy RPC SECURITY INVOKER, bez dowolnego parametru coach_id.
-- Dla każdego podopiecznego zachowaj także brak wiadomości.
select a.id, a.full_name, c.unread,
       case when m.sent_at is null then null
            else jsonb_build_object('body',m.body,'sent_at',m.sent_at,'sender',m.sender)
       end as last_message
from public.athletes a
cross join lateral (
  select count(*) as unread from public.messages x
  where x.athlete_id=a.id and x.sender='athlete' and x.read=false
) c
left join lateral (
  select y.body,y.sent_at,y.sender from public.messages y
  where y.athlete_id=a.id
  order by y.sent_at desc nulls last, y.id desc limit 1
) m on true
where a.coach_id=auth.uid()
order by a.id;
