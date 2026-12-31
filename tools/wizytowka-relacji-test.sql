-- Wizytówka relacji (blizna-642): test migracji 20261285 (runner: tools/wizytowka-relacji-test.sh), jedna transakcja, zawsze wycofana.
-- Dane: cztery istniejące konta (A, B, C, D) z user_id, bez relacji trener-zawodnik między nimi; ich wiersze w friendships i blokady kasujemy i zakładamy własne
-- (wszystko ginie przy rollback). Sprawdzane na prawdziwym RPC jako rola authenticated z tokenem, nie na kopii logiki.
-- Pary: A-B pending (A→B), A-C accepted (C→A), C-D dwa wiersze (C→D rejected, D→C pending), B-C tylko rejected (B→C), A-D brak wiersza.
create or replace function pg_temp.zakladam(p_ok boolean, p_opis text) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception 'FAIL %', p_opis; end if;
  perform set_config('test.n', (coalesce(nullif(current_setting('test.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create or replace function pg_temp.jako(p_uid uuid) returns void language plpgsql as $f$
begin
  if p_uid is null then execute 'set local role anon';
  else
    perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
    execute 'set local role authenticated';
  end if;
end $f$;
/* ile wierszy oddaje wizytowka_relacji(p_ids) dla pytającego; błąd = tekst ERR … */
create or replace function pg_temp.ile(p_uid uuid, p_ids uuid[]) returns text language plpgsql as $f$
declare w text;
begin
  perform pg_temp.jako(p_uid);
  begin select count(*)::text into w from public.wizytowka_relacji(p_ids);
  exception when others then w := 'ERR ' || sqlstate || '|' || sqlerrm; end;
  execute 'reset role';
  return w;
end $f$;
do $T$
declare
  a uuid; b uuid; c uuid; d uuid; a_u uuid; b_u uuid; c_u uuid; d_u uuid; w text; kolumny text; imie text;
begin
  if to_regprocedure('public.wizytowka_relacji(uuid[])') is null then raise exception 'FAIL 0: brak funkcji wizytowka_relacji (bez wdrożenia: WWR_Z_MIGRACJA=1)'; end if;

  select s.i[1], s.u[1], s.i[2], s.u[2], s.i[3], s.u[3], s.i[4], s.u[4] into a, a_u, b, b_u, c, c_u, d, d_u
    from (select array_agg(x.id order by x.created_at) as i, array_agg(x.user_id order by x.created_at) as u
            from (select p.id, p.user_id, p.created_at from public.athletes p
                   where p.user_id is not null and p.coach_id is null order by p.created_at limit 4) x) s;
  if d is null then raise exception 'FAIL 0: brak czterech kont z user_id i bez trenera'; end if;

  delete from public.blokady where blokujacy_id in (a, b, c, d) or zablokowany_id in (a, b, c, d);
  delete from public.friendships where requester_id in (a, b, c, d) or addressee_id in (a, b, c, d);
  insert into public.friendships (requester_id, addressee_id, status) values
    (a, b, 'pending'), (c, a, 'accepted'), (c, d, 'rejected'), (d, c, 'pending'), (b, c, 'rejected');

  /* 1. zaproszenie pending: wiersz w obie strony */
  perform pg_temp.zakladam(pg_temp.ile(a_u, array[b]) = '1', 'W1a: nadawca pending widzi adresata (' || pg_temp.ile(a_u, array[b]) || ')');
  perform pg_temp.zakladam(pg_temp.ile(b_u, array[a]) = '1', 'W1b: adresat pending widzi nadawcę (' || pg_temp.ile(b_u, array[a]) || ')');

  /* 2. znajomość accepted: wiersz w obie strony */
  perform pg_temp.zakladam(pg_temp.ile(a_u, array[c]) = '1', 'W2a: accepted, widok od strony adresata (' || pg_temp.ile(a_u, array[c]) || ')');
  perform pg_temp.zakladam(pg_temp.ile(c_u, array[a]) = '1', 'W2b: accepted, widok od strony zapraszającego (' || pg_temp.ile(c_u, array[a]) || ')');

  /* 3. brak wiersza friendships: pusto */
  perform pg_temp.zakladam(pg_temp.ile(a_u, array[d]) = '0', 'W3a: brak relacji A-D, A pyta o D (' || pg_temp.ile(a_u, array[d]) || ')');
  perform pg_temp.zakladam(pg_temp.ile(d_u, array[a]) = '0', 'W3b: brak relacji A-D, D pyta o A (' || pg_temp.ile(d_u, array[a]) || ')');

  /* 4. status rejected (CHECK dopuszcza pending, accepted, rejected): pusto w obie strony */
  perform pg_temp.zakladam(pg_temp.ile(b_u, array[c]) = '0', 'W4a: rejected B→C, B pyta o C (' || pg_temp.ile(b_u, array[c]) || ')');
  perform pg_temp.zakladam(pg_temp.ile(c_u, array[b]) = '0', 'W4b: rejected B→C, C pyta o B (' || pg_temp.ile(c_u, array[b]) || ')');

  /* 5. para z dwoma wierszami (C→D rejected, D→C pending): wiersz, bo istnieje aktywny pending */
  perform pg_temp.zakladam(pg_temp.ile(c_u, array[d]) = '1', 'W5a: C→D rejected i D→C pending, C pyta o D (' || pg_temp.ile(c_u, array[d]) || ')');
  perform pg_temp.zakladam(pg_temp.ile(d_u, array[c]) = '1', 'W5b: C→D rejected i D→C pending, D pyta o C (' || pg_temp.ile(d_u, array[c]) || ')');

  /* 6. kilka id naraz: tylko te z relacją */
  perform pg_temp.zakladam(pg_temp.ile(a_u, array[b, c, d]) = '2', 'W6: A pyta o B, C, D: relacje są z B i C (' || pg_temp.ile(a_u, array[b, c, d]) || ')');

  /* 7. dokładnie trzy kolumny, z właściwymi kluczami, imię i awatar zgodne z tabelą */
  perform pg_temp.jako(a_u);
  select string_agg(k, ',' order by k) into kolumny from (select jsonb_object_keys(to_jsonb(t)) as k from public.wizytowka_relacji(array[b]) t) q;
  execute 'reset role';
  perform pg_temp.zakladam(kolumny = 'avatar_url,full_name,id', 'W7a: wynik ma dokładnie trzy kolumny (' || coalesce(kolumny, 'NULL') || ')');
  select p.full_name into imie from public.athletes p where p.id = b;
  perform pg_temp.jako(a_u);
  select t.full_name into w from public.wizytowka_relacji(array[b]) t;
  execute 'reset role';
  perform pg_temp.zakladam(w is not distinct from imie, 'W7b: imię z wizytówki zgodne z athletes');

  /* 8. uprawnienia: anon bez EXECUTE, authenticated ma, PUBLIC nie */
  perform pg_temp.zakladam(not has_function_privilege('anon', 'public.wizytowka_relacji(uuid[])', 'execute'), 'U1: anon nie ma EXECUTE');
  perform pg_temp.zakladam(has_function_privilege('authenticated', 'public.wizytowka_relacji(uuid[])', 'execute'), 'U2: authenticated ma EXECUTE');
  w := pg_temp.ile(null, array[b]);
  perform pg_temp.zakladam(w like 'ERR 42501%', 'U3: anon wołający funkcję dostaje odmowę (' || left(w, 80) || ')');

  /* 9. blokada w którąkolwiek stronę zeruje wynik także przy aktywnej relacji (A-B pending, A-C accepted) */
  insert into public.blokady (blokujacy_id, zablokowany_id) values (b, a);
  perform pg_temp.zakladam(pg_temp.ile(a_u, array[b]) = '0', 'B1: B zablokował A, A pyta o B (' || pg_temp.ile(a_u, array[b]) || ')');
  perform pg_temp.zakladam(pg_temp.ile(b_u, array[a]) = '0', 'B2: B zablokował A, B pyta o A (' || pg_temp.ile(b_u, array[a]) || ')');
  insert into public.blokady (blokujacy_id, zablokowany_id) values (a, c);
  perform pg_temp.zakladam(pg_temp.ile(a_u, array[c]) = '0', 'B3: A zablokował C, A pyta o C (' || pg_temp.ile(a_u, array[c]) || ')');
  perform pg_temp.zakladam(pg_temp.ile(c_u, array[a]) = '0', 'B4: A zablokował C, C pyta o A (' || pg_temp.ile(c_u, array[a]) || ')');
  /* blokada jednej pary nie dotyka innych: C-D (pending) dalej widoczne */
  perform pg_temp.zakladam(pg_temp.ile(c_u, array[d]) = '1', 'B5: blokady A-B i A-C nie dotykają pary C-D (' || pg_temp.ile(c_u, array[d]) || ')');

  perform set_config('test.wynik', 'TESTY WIZYTOWKI RELACJI ZIELONE ' || current_setting('test.n') || '/' || current_setting('test.n'), true);
end $T$;
select current_setting('test.wynik', true) as wynik;
