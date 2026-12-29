-- Ile czego jest w starej bazie, zanim zapadnie decyzja o przejściu. Same liczby, bez osób, dat i treści. Tylko odczyt.
begin transaction read only;
select case when coalesce(source,'')||' '||coalesce(external_source,'') ~* 'strava' then 'Strava'
            when source='intervals' or external_source='intervals' then 'zegarek' else 'wpis z reki' end as zrodlo,
       count(*) as treningi, count(distinct athlete_id) as osoby, round(coalesce(sum(distance_km),0)) as km,
       count(*) filter (where nullif(trim(comment),'') is not null) as notatki, count(*) filter (where nullif(trim(feel::text),'') is not null) as samopoczucie,
       count(*) filter (where nullif(trim(coach_comment),'') is not null) as odpowiedzi_trenera, count(*) filter (where heart_rate is not null) as tetno,
       count(*) filter (where calories is not null) as kalorie, count(*) filter (where nullif(trim(attachment_url),'') is not null) as zalaczniki,
       count(*) filter (where splits is not null and splits::text not in ('[]','{}','null','')) as miedzyczasy
  from public.training_logs where training_type not like '\_\_badge\_\_%' group by 1 order by 2 desc;
commit;
