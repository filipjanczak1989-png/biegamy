-- usuwanie_konta_wpisy.sql: usunięcie konta kasuje też wpisy, brawa, blokady i inne ślady w Społeczności. PROJEKT, numer nadaje osoba wdrażająca.
-- PO CO: polityka prywatności (sekcja 9) obiecuje trwałe usunięcie postów. delete_my_account nie usuwa wiersza athletes ani auth.users, tylko je
--   anonimizuje, więc kaskady z tych tabel nigdy nie zadziałają (ta sama przyczyna co w 20261267, 20261268 i 20261281). Po usunięciu konta zostawała
--   treść wpisów, a u innych osób powiadomienia z imieniem i początkiem komentarza.
-- ZOSTAJE CELOWO: komentarze pod cudzymi wpisami, podpisane „Usunięty użytkownik” (tak mówi polityka), oraz zgłoszenia złożone przez tę osobę
--   (chronią innych, nie zawierają treści ani nazwy).
-- JAK: jedna funkcja wewnętrzna i jedno jej wywołanie w delete_my_account. Treść funkcji brana z bazy, kotwica dokładnie raz, bez przepisywania z pamięci.
--   Pliki zdjęć zabiera istniejący wyzwalacz wpisy_zdjecie_do_kolejki. Ponowne uruchomienie nic nie zmienia.
-- Test: python3 one/naprawa-usuwania/proba.py (syntetyczna baza na tym komputerze). Na bazie połączonej: test w transakcji zawsze wycofanej, jak 20261281.
-- Kolejność: kontrola.sql (tylko odczyt), ten plik, zaleglosci.sql (konta usunięte wcześniej).
begin;
set local lock_timeout = '5s';

create or replace function public.usun_slady_spolecznosci(p_athlete uuid, p_uid uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $fn$
begin
  if p_athlete is not null then
    -- Dzwonek innych osób: zbiorcze brawa mogą nieść imię tej osoby także wtedy, gdy ostatni klaskał ktoś inny.
    delete from public.notifications n using public.spolecznosc_brawa b
     where b.kto = p_athlete and n.athlete_id = b.komu and n.type = 'brawa' and n.klucz = b.klucz;
    delete from public.notifications n where n.from_athlete_id = p_athlete;
    delete from public.spolecznosc_brawa b where b.kto = p_athlete or b.komu = p_athlete;
    -- Z wpisem znikają komentarze pod nim, zgłoszenia i udział w konkursie, a plik zdjęcia trafia do kolejki kasowania.
    delete from public.wpisy w where w.athlete_id = p_athlete;
    delete from public.blokady b where b.blokujacy_id = p_athlete or b.zablokowany_id = p_athlete;
    delete from public.prosby_trenera p where p.athlete_id = p_athlete;
    delete from public.moderatorzy m where m.athlete_id = p_athlete;
    delete from public.wpisy_zdjecia_log l where l.athlete_id = p_athlete;
  end if;
  if p_uid is not null then
    delete from public.czeslaw_zgloszenia z where z.kto = p_uid;
    delete from public.czeslaw_testerzy t where t.user_id = p_uid;
  end if;
end $fn$;
comment on function public.usun_slady_spolecznosci(uuid, uuid) is 'Wewnętrzna, wołana przez delete_my_account: wpisy, brawa, blokady i inne ślady usuniętego konta w Społeczności.';
revoke all on function public.usun_slady_spolecznosci(uuid, uuid) from public, anon, authenticated, service_role;

do $uw$
declare
  def text;
  po text;
  ile integer;
  kotwica text := 'UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;';
  linia text := E'PERFORM public.usun_slady_spolecznosci(v_athlete_id, v_uid);\n  ';
  acl_przed text := (select p.proacl::text from pg_proc p where p.oid = to_regprocedure('public.delete_my_account()'));
begin
  select replace(pg_get_functiondef(p.oid), E'\r\n', E'\n') into def from pg_proc p where p.oid = to_regprocedure('public.delete_my_account()');
  if def is null then
    raise exception 'usuwanie_konta_wpisy: brak funkcji delete_my_account; nic nie zapisane';
  end if;
  if position('public.usun_slady_spolecznosci' in def) = 0 then
    ile := (length(def) - length(replace(def, kotwica, ''))) / length(kotwica);
    if ile is distinct from 1 then
      raise exception 'usuwanie_konta_wpisy: delete_my_account ma inną treść niż znana (kotwica % razy); nic nie zapisane', ile;
    end if;
    execute replace(def, kotwica, linia || kotwica);
    po := pg_get_functiondef('public.delete_my_account()'::regprocedure);
    if length(po) is distinct from length(def) + length(linia) then
      raise exception 'usuwanie_konta_wpisy: funkcja zmieniła się o coś więcej niż jedna linia; nic nie zapisane';
    end if;
  end if;
  if (select not p.prosecdef or p.proconfig is distinct from array['search_path=pg_catalog, public'] or p.proacl::text is distinct from acl_przed
        from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure) then
    raise exception 'usuwanie_konta_wpisy: delete_my_account ma inne uprawnienia niż przed zmianą; nic nie zapisane';
  end if;
end $uw$;

commit;

select 'ZASTOSOWANO usuwanie_konta_wpisy: usunięcie konta kasuje ślady w Społeczności' as wynik;
