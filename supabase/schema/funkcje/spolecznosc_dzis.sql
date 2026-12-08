CREATE OR REPLACE FUNCTION public.spolecznosc_dzis()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  with osoby as (
    select a.id,
           public.spolecznosc_imie(a.full_name) as imie,   -- 20261248: jedna reguła imienia dla całej Społeczności
           nullif(left(btrim(coalesce(a.city, '')), 40), '') as miasto
      from public.athletes a
     where a.is_public is true
       and a.user_id is distinct from auth.uid()
       and not (a.id = any (public.spolecznosc_zablokowani((select me.id from public.athletes me where me.user_id = auth.uid() order by me.created_at limit 1))))   -- 20261251: blokada w obie strony
  ),
  biegi as (
    select l.id as log_id, l.athlete_id, l.training_type, l.distance_km, l.logged_at
      from public.training_logs l
      join osoby o on o.id = l.athlete_id
     where l.logged_at > now() - interval '24 hours'
       and l.logged_at <= now()
       and l.training_type not like '\_\_badge\_\_%'
       and public.is_run_type(l.training_type)
  ),
  ostatnie as (
    select b.log_id, b.athlete_id, b.training_type, b.distance_km, b.logged_at
      from (select distinct on (x.athlete_id) x.log_id, x.athlete_id, x.training_type, x.distance_km, x.logged_at
              from biegi x
             order by x.athlete_id, x.logged_at desc) b
     order by b.logged_at desc
     limit 2
  ),
  miasta as (
    select o.miasto, count(distinct b.athlete_id) as n
      from biegi b
      join osoby o on o.id = b.athlete_id
     where o.miasto is not null
     group by o.miasto
     order by n desc, o.miasto
     limit 3
  ),
  odznaka as (
    select ac.athlete_id, ac.badge_id, ac.earned_at,
           (ac.badge_id like 'akcja-%' or ac.badge_id like 'bieg-%') as akcji
      from public.achievements ac
      join osoby o on o.id = ac.athlete_id
     where ac.earned_at > now() - interval '7 days'
       and ac.earned_at <= now()
       and public.spolecznosc_odznaka_jawna(ac.badge_id)
     order by akcji, ac.earned_at desc
     limit 1
  )
  select jsonb_build_object(
    'osob', (select count(distinct b.athlete_id) from biegi b),
    'km', (select round(coalesce(sum(b.distance_km), 0)::numeric, 1) from biegi b),
    'miasta', coalesce((select jsonb_agg(m.miasto order by m.n desc, m.miasto) from miasta m), '[]'::jsonb),
    'od_polnocy', coalesce((select min(b.logged_at) from biegi b) >= (date_trunc('day', now() at time zone 'Europe/Warsaw') at time zone 'Europe/Warsaw'), true),
    'biegi', coalesce((select jsonb_agg(jsonb_build_object('id', s.athlete_id, 'imie', o.imie, 'miasto', o.miasto, 'rodzaj', left(s.training_type, 40),
                                                           'km', round(s.distance_km::numeric, 2), 'kiedy', s.logged_at,
                                                           'ksztalt', (select t.ksztalt_pub from public.trasy t join public.athletes az on az.id = t.athlete_id
                                                                        where t.log_id = s.log_id and t.athlete_id = s.athlete_id and az.is_public is true and az.trasy_publiczne is true),
                                                           'awatar', (select extract(epoch from max(so.updated_at))::bigint from storage.objects so where so.bucket_id = 'biegamy-assets' and so.name = 'avatars/' || s.athlete_id::text || '.jpg.mini')) order by s.logged_at desc)
                         from ostatnie s join osoby o on o.id = s.athlete_id), '[]'::jsonb),
    'odznaka', (select jsonb_build_object('id', z.athlete_id, 'imie', o.imie, 'odznaka', z.badge_id, 'akcji', z.akcji, 'kiedy', z.earned_at,
                                      'awatar', (select extract(epoch from max(so.updated_at))::bigint from storage.objects so where so.bucket_id = 'biegamy-assets' and so.name = 'avatars/' || z.athlete_id::text || '.jpg.mini'))
                    || (select jsonb_build_object('odznaki', to_jsonb((array_agg(x.badge_id order by x.earned_at desc, x.badge_id))[1:5]), 'ile', count(*))
                          from public.achievements x
                         where x.athlete_id = z.athlete_id
                           and x.earned_at > now() - interval '7 days'
                           and x.earned_at <= now()
                           and (x.earned_at at time zone 'Europe/Warsaw')::date = (z.earned_at at time zone 'Europe/Warsaw')::date
                           and public.spolecznosc_odznaka_jawna(x.badge_id))
                  from odznaka z join osoby o on o.id = z.athlete_id)
  )
$function$
