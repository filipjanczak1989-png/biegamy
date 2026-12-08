-- Wpisy E1b: test migracji 20261255 (runner: tools/wpisy-e1b-test.sh), jedna transakcja, zawsze wycofana.
-- Część „przed” zapisała odczyty spolecznosc_tablica / wpisy_osoby / wpis_szczegol dla kont a–e, trenera t i anon w 5 sytuacjach. Tu te same odczyty po migracji:
--   R: bez pola zdjecie_sciezka identyczne jak przed (reszta funkcji nietknięta);
--   P: w KAŻDYM obiekcie z polem zdjecie_sciezka wartość = ścieżka wtedy i tylko wtedy, gdy wpis ma zatwierdzone zdjęcie i pytający może odczytać plik z kubełka
--      (ten sam SELECT na storage.objects, który Storage API sprawdza przy podpisywaniu adresu), inaczej null;
--   S: przypadki nazwane wprost (admin zdjął, odrzucone, ukryty, prywatny z trenerem, blokady, autor).
create or replace function pg_temp.widzi(p_uid uuid, p_nazwa text) returns integer language plpgsql as $f$
declare w text;
begin
  if p_uid is null or p_nazwa is null then return 0; end if;
  w := pg_temp.wartosc(p_uid, format('select count(*)::text from storage.objects o where o.bucket_id = ''wpisy-zdjecia'' and o.name = %L', p_nazwa));
  if w like 'ERR%' then raise exception 'FAIL odczyt storage.objects: %', w; end if;
  return w::integer;
end $f$;
create or replace function pg_temp.pole(p_syt integer, p_kto text, p_sql text, p_wpis text) returns jsonb language plpgsql as $f$
declare w text;
begin
  perform pg_temp.sytuacja(p_syt);
  w := pg_temp.wartosc((select uid from _e1b_konta where lit = p_kto), p_sql);
  if w like 'ERR%' or w = 'NULL' then return jsonb_build_object('brak', true); end if;
  return coalesce(jsonb_path_query_first(w::jsonb, 'strict $.** ? (@.klucz == $k)', jsonb_build_object('k', 'p:' || (select id from _e1b_w where nazwa = p_wpis))), jsonb_build_object('brak', true));
end $f$;

do $T$
declare
  r record; e jsonb; nowe text; oczek text; v_uid uuid; n_pol integer := 0; n_sciezek integer := 0; j jsonb;
  q_tab text := 'select public.spolecznosc_tablica(null::timestamptz, null::text, 50)::text';
  q_osa text := format('select public.wpisy_osoby(%L, 50)::text', (select ath from _e1b_konta where lit = 'a'));
  q_w1 text := format('select public.wpis_szczegol(%L)::text', (select id from _e1b_w where nazwa = 'W1'));
  p1 text := (select sciezka from _e1b_w where nazwa = 'W1');
begin
  if position('20261255' in pg_get_functiondef('public.spolecznosc_tablica(timestamptz,text,integer,text)'::regprocedure)) = 0
     or position('20261255' in pg_get_functiondef('public.wpisy_osoby(uuid,integer,timestamptz)'::regprocedure)) = 0
     or position('20261255' in pg_get_functiondef('public.wpis_szczegol(uuid)'::regprocedure)) = 0 then
    raise exception 'FAIL 0: odczyty bez zmiany 20261255 (bez wdrożenia: WE1B_Z_MIGRACJA=1)';
  end if;

  for r in select * from _e1b_przed order by syt, kto, sql loop
    perform pg_temp.sytuacja(r.syt);
    v_uid := (select uid from _e1b_konta where lit = r.kto);
    nowe := pg_temp.wartosc(v_uid, r.sql);
    if r.wynik like 'ERR%' or r.wynik = 'NULL' then
      perform pg_temp.zakladam(nowe = r.wynik, format('R1: ten sam wynik bez danych (sytuacja %s, %s, %s: %s)', r.syt, r.kto, left(r.sql, 40), left(nowe, 80)));
      continue;
    end if;
    perform pg_temp.zakladam(pg_temp.bez_zdj(nowe::jsonb) = pg_temp.bez_zdj(r.wynik::jsonb), format('R2: odczyt poza zdjęciem bez zmian (sytuacja %s, %s, %s)', r.syt, r.kto, left(r.sql, 40)));
    for e in select x from jsonb_path_query(nowe::jsonb, 'strict $.** ? (exists(@.zdjecie_sciezka))') x loop
      select case when w.sciezka is not null and pg_temp.widzi(v_uid, wp.zdjecie_sciezka) = 1 and wp.zdjecie_status = 'zatwierdzone' then wp.zdjecie_sciezka end into oczek
        from _e1b_w w join public.wpisy wp on wp.id = w.id where 'p:' || w.id::text = e ->> 'klucz';
      perform pg_temp.zakladam((e ->> 'zdjecie_sciezka') is not distinct from oczek and e ? 'klucz',
        format('P1: zdjęcie w odczycie ⇔ plik do odczytu dla pytającego (sytuacja %s, %s, %s, wpis %s, jest %s)', r.syt, r.kto, left(r.sql, 40),
               (select nazwa from _e1b_w where 'p:' || id::text = e ->> 'klucz'), coalesce(e ->> 'zdjecie_sciezka', 'null')));
      n_pol := n_pol + 1;
      if e ->> 'zdjecie_sciezka' is not null then n_sciezek := n_sciezek + 1; end if;
    end loop;
  end loop;
  perform pg_temp.zakladam(n_pol >= 150 and n_sciezek >= 40, format('P2: sprawdzone pola %s, w tym ze ścieżką %s (test nie jest pusty)', n_pol, n_sciezek));

  /* S: przypadki wprost */
  for r in select unnest(array['b', 'c', 'd', 'e']) kto loop
    perform pg_temp.zakladam((pg_temp.pole(1, r.kto, q_tab, 'W1') ->> 'zdjecie_sciezka') = p1 and (pg_temp.pole(1, r.kto, q_osa, 'W1') ->> 'zdjecie_sciezka') = p1
      and (pg_temp.pole(1, r.kto, q_w1, 'W1') ->> 'zdjecie_sciezka') = p1, 'S1: zwykła sytuacja: konto ' || r.kto || ' dostaje ścieżkę W1 w tablicy, profilu i szczególe');
  end loop;
  perform pg_temp.zakladam((pg_temp.pole(1, 'a', q_tab, 'W5') ->> 'zdjecie_sciezka') = (select sciezka from _e1b_w where nazwa = 'W5'), 'S2: zdjęcie innej osoby (W5) w tablicy konta a');
  for r in select k.lit, s.nr from _e1b_konta k cross join generate_series(1, 5) s(nr) where k.lit <> 't' loop
    j := pg_temp.pole(r.nr, r.lit, format('select public.wpis_szczegol(%L)::text', (select id from _e1b_w where nazwa = 'W3')), 'W3');
    perform pg_temp.zakladam(j ? 'brak' or (j ? 'zdjecie_sciezka' and j ->> 'zdjecie_sciezka' is null), format('S3: zdjęcie zdjęte przez admina = null (sytuacja %s, konto %s)', r.nr, r.lit));
    j := pg_temp.pole(r.nr, r.lit, format('select public.wpis_szczegol(%L)::text', (select id from _e1b_w where nazwa = 'W4')), 'W4');
    perform pg_temp.zakladam(j ? 'brak' or (j ? 'zdjecie_sciezka' and j ->> 'zdjecie_sciezka' is null), format('S4: zdjęcie odrzucone = null (sytuacja %s, konto %s)', r.nr, r.lit));
  end loop;
  j := pg_temp.pole(1, 'a', format('select public.wpis_szczegol(%L)::text', (select id from _e1b_w where nazwa = 'W3')), 'W3');
  perform pg_temp.zakladam(j ->> 'tresc' = 'Wpis W3' and j ? 'zdjecie_sciezka' and j ->> 'zdjecie_sciezka' is null, 'S3b: wpis W3 dalej widoczny, tylko bez zdjęcia (' || left(j::text, 80) || ')');
  perform pg_temp.zakladam((pg_temp.pole(2, 'e', q_w1, 'W1') ? 'brak') and (pg_temp.pole(2, 'e', q_tab, 'W1') ? 'brak') and (pg_temp.pole(2, 'd', q_osa, 'W1') ? 'brak')
    and (pg_temp.pole(2, 'b', q_w1, 'W1') ->> 'zdjecie_sciezka') = p1, 'S5: blokada w obie strony: e i d bez W1, b ze ścieżką');
  perform pg_temp.zakladam((pg_temp.pole(3, 'a', q_osa, 'W1') ->> 'zdjecie_sciezka') = p1 and (pg_temp.pole(3, 'a', q_w1, 'W1') ->> 'zdjecie_sciezka') = p1
    and (pg_temp.pole(3, 'b', q_w1, 'W1') ? 'brak') and (pg_temp.pole(3, 'b', q_tab, 'W1') ? 'brak'), 'S6: ukryty: autor widzi swoje zdjęcie, inni nic');
  j := pg_temp.pole(4, 't', q_osa, 'W1');
  perform pg_temp.zakladam(j ->> 'tresc' = 'Wpis W1' and j ? 'zdjecie_sciezka' and j ->> 'zdjecie_sciezka' is null and pg_temp.widzi((select uid from _e1b_konta where lit = 't'), p1) = 0,
    'S7: profil prywatny: trener widzi tekst wpisu, ale bez zdjęcia, i nie odczyta pliku (' || left(j::text, 60) || ')');
  perform pg_temp.zakladam((pg_temp.pole(4, 'a', q_osa, 'W1') ->> 'zdjecie_sciezka') = p1 and (pg_temp.pole(4, 'b', q_osa, 'W1') ? 'brak') and (pg_temp.pole(4, 'b', q_w1, 'W1') ? 'brak'),
    'S8: profil prywatny: autor ze zdjęciem, obcy bez wpisu');
  for r in select lit from _e1b_konta where lit in ('a', 'b', 'c') loop
    j := pg_temp.pole(5, r.lit, q_w1, 'W1');
    perform pg_temp.zakladam(j ->> 'tresc' = 'Wpis W1' and j ? 'zdjecie_sciezka' and j ->> 'zdjecie_sciezka' is null and (pg_temp.pole(5, r.lit, q_tab, 'W1') ->> 'zdjecie_sciezka') is null,
      'S9: admin zdjął zdjęcie W1: null także dla autora (konto ' || r.lit || ')');
  end loop;
  perform pg_temp.zakladam(pg_temp.wartosc(null, q_tab) like 'ERR 42501%' and pg_temp.wartosc(null, q_w1) like 'ERR 42501%' and pg_temp.wartosc(null, q_osa) like 'ERR 42501%', 'S10: anon bez dostępu do odczytów');

  perform pg_temp.zakladam(position('''zdjecie_sciezka'', null::text' in pg_get_functiondef('public.spolecznosc_tablica(timestamptz,text,integer,text)'::regprocedure)
    || pg_get_functiondef('public.wpisy_osoby(uuid,integer,timestamptz)'::regprocedure) || pg_get_functiondef('public.wpis_szczegol(uuid)'::regprocedure)) = 0, 'X1: żaden odczyt nie ma już stałego null');
end $T$;

create temp table _we1b_wynik on commit drop as select 'TESTY WPISOW E1B ZIELONE: ' || current_setting('test.n') || ' asercji (odczyty bez zmian poza zdjęciem, zdjęcie ⇔ plik do odczytu w 5 sytuacjach, admin, odrzucone, trener, blokady, anon)' as komunikat;
select komunikat from _we1b_wynik;
