-- Test tools/wpisy-zgloszenia-raport.sql na znanych danych (runner: tools/wpisy-zgloszenia-raport-test.sh, transakcja zawsze wycofana).
-- Zgłoszenia czyszczone i wypełniane w tej samej transakcji; konta = 4 najstarsze profile z user_id (ich id nie wychodzą poza transakcję).
create temp table _zr_id (k text primary key, v uuid) on commit drop;
do $$
declare a uuid; a_u uuid; b uuid; c uuid; d uuid; w1 uuid; w2 uuid; w3 uuid; k1 uuid;
begin
  select q.id, q.user_id into a, a_u from public.athletes q where q.user_id is not null order by q.created_at, q.id limit 1 offset 0;
  select q.id into b from public.athletes q where q.user_id is not null order by q.created_at, q.id limit 1 offset 1;
  select q.id into c from public.athletes q where q.user_id is not null order by q.created_at, q.id limit 1 offset 2;
  select q.id into d from public.athletes q where q.user_id is not null order by q.created_at, q.id limit 1 offset 3;
  if d is null then raise exception 'FAIL przygotowanie: potrzebne 4 profile'; end if;
  delete from public.zgloszenia; delete from public.komentarze_zgloszenia;
  insert into public.wpisy (athlete_id, tresc, zdjecie_sciezka, zdjecie_status, zdjecie_ocenil, zdjecie_ocena_at)
  values (a, 'Początek' || E'\n\t  ' || rtrim(repeat('długi tekst ', 20)), a_u::text || '/' || gen_random_uuid()::text || '.jpg', 'zatwierdzone', 'admin', now()) returning id into w1;
  insert into public.wpisy (athlete_id, tresc) values (a, 'krótki') returning id into w2;
  insert into public.wpisy (athlete_id, tresc, ukryty_at) values (a, 'ukryty po trzech', now()) returning id into w3;
  insert into public.wpisy_komentarze (wpis_id, athlete_id, tresc, ukryty_at) values (w2, b, 'komentarz z adresem', now()) returning id into k1;
  insert into public.zgloszenia (zglaszajacy_id, wpis_id, powod, created_at) values
    (b, w1, 'spam', now() - interval '1 day'), (c, w1, 'obraza', now() - interval '2 days'), (d, w1, 'spam', now() - interval '10 days'),
    (b, w2, 'spam', now() - interval '12 days'),
    (b, w3, 'nieodpowiednie', now() - interval '3 hours'), (c, w3, 'nieodpowiednie', now() - interval '2 hours'), (d, w3, 'inne', now() - interval '1 hour');
  insert into public.komentarze_zgloszenia (zglaszajacy_id, komentarz_id, powod, created_at) values (c, k1, 'prywatnosc', now() - interval '5 hours');
  insert into _zr_id values ('w1', w1), ('w2', w2), ('w3', w3), ('k1', k1), ('a', a), ('a_u', a_u), ('b', b);
end $$;
