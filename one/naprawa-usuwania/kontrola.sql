-- Tylko odczyt, bez treści i bez nazw: ile wierszy zostało po kontach usuniętych wcześniej i które tabele liczą na kaskadę, która nigdy nie zadziała.
with usuniete as (
  select a.id as athlete, d.uid from public.account_deletions_audit d left join public.athletes a on a.user_id = d.uid
)
select 'konta usunięte' as co, (select count(distinct uid) from usuniete) as ile
union all select 'wpisy', (select count(*) from public.wpisy w join usuniete u on u.athlete = w.athlete_id)
union all select 'komentarze pod cudzymi wpisami (zostają)', (select count(*) from public.wpisy_komentarze k join usuniete u on u.athlete = k.athlete_id join public.wpisy w on w.id = k.wpis_id and w.athlete_id <> k.athlete_id)
union all select 'powiadomienia u innych osób', (select count(*) from public.notifications n join usuniete u on u.athlete = n.from_athlete_id)
union all select 'brawa', (select count(*) from public.spolecznosc_brawa b where b.kto in (select athlete from usuniete) or b.komu in (select athlete from usuniete))
union all select 'blokady', (select count(*) from public.blokady b where b.blokujacy_id in (select athlete from usuniete) or b.zablokowany_id in (select athlete from usuniete))
union all select 'prośby do trenera', (select count(*) from public.prosby_trenera p join usuniete u on u.athlete = p.athlete_id)
union all select 'uprawnienia moderatora', (select count(*) from public.moderatorzy m join usuniete u on u.athlete = m.athlete_id)
union all select 'dziennik sprawdzania zdjęć', (select count(*) from public.wpisy_zdjecia_log l join usuniete u on u.athlete = l.athlete_id)
union all select 'zgłoszenia testerów Czesława', (select count(*) from public.czeslaw_zgloszenia z join usuniete u on u.uid = z.kto)
union all select 'testerzy Czesława', (select count(*) from public.czeslaw_testerzy t join usuniete u on u.uid = t.user_id)
union all
-- Klucz obcy z kaskadą do konta, a nazwy tabeli nie ma ani w delete_my_account, ani w usun_slady_spolecznosci. Każdy taki wiersz wymaga decyzji.
select 'bez obsługi: ' || c.conrelid::regclass::text, null
  from pg_constraint c
 where c.contype = 'f' and c.confdeltype = 'c' and c.confrelid in ('public.athletes'::regclass, 'auth.users'::regclass)
   and c.connamespace = 'public'::regnamespace
   and not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('delete_my_account', 'usun_slady_spolecznosci')
                    and p.prosrc ~* ('public\.' || (select relname from pg_class where oid = c.conrelid) || '\M'))
 group by c.conrelid
order by 1;
