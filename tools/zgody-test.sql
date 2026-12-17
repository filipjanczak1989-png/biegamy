-- Testy po skutku migracji 20261280 (blizna 634, paczka 627z): minimalne zgody. Jedna transakcja, zawsze wycofana.
-- Konta do prób są wybierane z bazy w chwili testu (dwa dowolne konta). Ich prawdziwe zgody znikają tylko w tej transakcji; nic po teście nie zostaje.
do $T$
declare
  n int := 0; u1 uuid; u2 uuid; w text; c bigint; d text; f text;
begin
  if to_regclass('public.zgody') is null or to_regprocedure('public.zgody_wyraz(integer[], text)') is null
     or to_regprocedure('public.zgody_wycofaj(integer[])') is null or to_regprocedure('public.ma_zgode(uuid, integer)') is null then
    raise exception 'FAIL 0: brak tabeli albo funkcji zgód (migracja 20261280 niewdrożona albo wycofana)';
  end if;
  select u.id into u1 from auth.users u order by u.created_at limit 1;
  select u.id into u2 from auth.users u where u.id is distinct from u1 order by u.created_at desc limit 1;
  if u1 is null or u2 is null then raise exception 'FAIL 0: brak kont do testu'; end if;
  delete from public.zgody where konto in (u1, u2);

  -- 1. zalogowany: karta zapisuje 1 i 2 jednym wywołaniem, w jednej chwili; widzi tylko swoje; wersja przycięta, czas z zegara bazy; ta sama wersja drugi raz nic nie dodaje
  perform set_config('request.jwt.claims', json_build_object('sub', u1, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  w := public.zgody_wyraz(array[1, 2], '  analiza-czeslawa-1  ');
  if w is distinct from 'zapisane' then raise exception 'FAIL 1a: zapis zgód: %', w; end if;
  select count(*) into c from public.zgody;
  if c is distinct from 2 then raise exception 'FAIL 1b: zalogowany widzi % wierszy zamiast 2 swoich', c; end if;
  if exists (select 1 from public.zgody z where z.konto is distinct from u1) then raise exception 'FAIL 1c: zalogowany widzi cudze zgody'; end if;
  if exists (select 1 from public.zgody z where z.wersja is distinct from 'analiza-czeslawa-1' or z.wycofana is not null or z.wyrazona is null or z.wyrazona < now() or z.wyrazona > clock_timestamp()) then raise exception 'FAIL 1d: wersja, stan albo czas zapisu'; end if;
  select count(distinct z.wyrazona) into c from public.zgody z;
  if c is distinct from 1 then raise exception 'FAIL 1g: zgody z jednego kliknięcia mają różne chwile (%)', c; end if;
  if public.zgody_wyraz(array[2, 1], 'analiza-czeslawa-1') is distinct from 'zapisane' then raise exception 'FAIL 1e: ponowny zapis tej samej wersji'; end if;
  select count(*) into c from public.zgody;
  if c is distinct from 2 then raise exception 'FAIL 1f: ponowny zapis tej samej wersji dodał wiersze (%)', c; end if;
  n := n + 7;

  -- 2. złe dane: odpowiedź zle-dane i tabela bez zmian
  if public.zgody_wyraz(null, 'w') is distinct from 'zle-dane' then raise exception 'FAIL 2a: brak listy'; end if;
  if public.zgody_wyraz(array[]::integer[], 'w') is distinct from 'zle-dane' then raise exception 'FAIL 2b: pusta lista'; end if;
  if public.zgody_wyraz(array[0], 'w') is distinct from 'zle-dane' then raise exception 'FAIL 2c: numer 0'; end if;
  if public.zgody_wyraz(array[8], 'w') is distinct from 'zle-dane' then raise exception 'FAIL 2d: numer 8'; end if;
  if public.zgody_wyraz(array[1, 1], 'w') is distinct from 'zle-dane' then raise exception 'FAIL 2e: powtórzony numer'; end if;
  if public.zgody_wyraz(array[1, null], 'w') is distinct from 'zle-dane' then raise exception 'FAIL 2f: numer null'; end if;
  if public.zgody_wyraz(array[1, 2, 3, 4, 5, 6, 7, 1], 'w') is distinct from 'zle-dane' then raise exception 'FAIL 2g: osiem numerów'; end if;
  if public.zgody_wyraz(array[3], null) is distinct from 'zle-dane' then raise exception 'FAIL 2h: brak wersji'; end if;
  if public.zgody_wyraz(array[3], '   ') is distinct from 'zle-dane' then raise exception 'FAIL 2i: pusta wersja'; end if;
  if public.zgody_wyraz(array[3], repeat('w', 61)) is distinct from 'zle-dane' then raise exception 'FAIL 2j: za długa wersja'; end if;
  if public.zgody_wycofaj(null) is distinct from 'zle-dane' then raise exception 'FAIL 2k: wycofanie bez listy'; end if;
  if public.zgody_wycofaj(array[0]) is distinct from 'zle-dane' then raise exception 'FAIL 2l: wycofanie numeru 0'; end if;
  if public.zgody_wycofaj(array[2, 2]) is distinct from 'zle-dane' then raise exception 'FAIL 2m: wycofanie z powtórzonym numerem'; end if;
  if public.zgody_wycofaj(array[2, null]) is distinct from 'zle-dane' then raise exception 'FAIL 2n: wycofanie numeru null'; end if;
  select count(*) into c from public.zgody where wycofana is null;
  if c is distinct from 2 then raise exception 'FAIL 2o: złe dane zmieniły zgody (%)', c; end if;
  n := n + 15;

  -- 3. zapis, zmiana i usuwanie wprost oraz ma_zgode: zalogowany dostaje odmowę uprawnień
  begin insert into public.zgody (konto, nr, wersja) values (u1, 3, 'w'); raise exception 'FAIL 3a: zapis wprost'; exception when insufficient_privilege then null; end;
  begin update public.zgody set wyrazona = now() - interval '1 year'; raise exception 'FAIL 3b: zmiana daty wprost'; exception when insufficient_privilege then null; end;
  begin delete from public.zgody; raise exception 'FAIL 3c: usuwanie wprost'; exception when insufficient_privilege then null; end;
  begin perform public.ma_zgode(u1, 1); raise exception 'FAIL 3d: zalogowany woła ma_zgode'; exception when insufficient_privilege then null; end;
  n := n + 4;

  -- 4. wycofanie jednej zgody; ma_zgode tylko dla service role; ponowne wycofanie bez zmian; ponowna zgoda = nowy wiersz, historia zostaje
  if public.zgody_wycofaj(array[2]) is distinct from 'wycofane' then raise exception 'FAIL 4a: wycofanie zgody 2'; end if;
  execute 'set local role service_role';
  if public.ma_zgode(u1, 2) is distinct from false then raise exception 'FAIL 4b: zgoda 2 po wycofaniu'; end if;
  if public.ma_zgode(u1, 1) is distinct from true then raise exception 'FAIL 4c: zgoda 1 po wycofaniu zgody 2'; end if;
  if public.ma_zgode(u2, 1) is distinct from false then raise exception 'FAIL 4d: konto bez zgód'; end if;
  if public.ma_zgode(u1, 3) is distinct from false then raise exception 'FAIL 4e: zgoda niewyrażona'; end if;
  if public.ma_zgode(null, 1) is distinct from false then raise exception 'FAIL 4f: konto null'; end if;
  reset role;
  if not exists (select 1 from public.zgody z where z.konto = u1 and z.nr = 2 and z.wycofana >= now() and z.wycofana <= clock_timestamp() and z.wycofana >= z.wyrazona) then raise exception 'FAIL 4g: data wycofania z zegara bazy'; end if;
  execute 'set local role authenticated';
  if public.zgody_wycofaj(array[2]) is distinct from 'wycofane' then raise exception 'FAIL 4h: ponowne wycofanie'; end if;
  if public.zgody_wyraz(array[1, 2], 'analiza-czeslawa-1') is distinct from 'zapisane' then raise exception 'FAIL 4i: ponowna zgoda po wycofaniu'; end if;
  select count(*) into c from public.zgody z where z.nr = 2;
  if c is distinct from 2 then raise exception 'FAIL 4j: historia zgody 2 (% wierszy)', c; end if;
  select count(*) into c from public.zgody z where z.wycofana is null;
  if c is distinct from 2 then raise exception 'FAIL 4k: aktywne po ponownej zgodzie (%)', c; end if;
  if not exists (select 1 from public.zgody a join public.zgody b on b.konto = a.konto and b.nr = a.nr
                 where a.konto = u1 and a.nr = 2 and a.wycofana is not null and b.wycofana is null and b.wyrazona >= a.wycofana) then
    raise exception 'FAIL 4l: ponowna zgoda z datą wcześniejszą niż wycofanie poprzedniej';
  end if;
  n := n + 12;

  -- 5. nowa wersja tekstu zastępuje starą; wycofanie obu jednym wywołaniem (przełącznik w profilu); wartości na granicy
  if public.zgody_wyraz(array[1, 2], 'analiza-czeslawa-2') is distinct from 'zapisane' then raise exception 'FAIL 5a: zapis nowej wersji'; end if;
  select count(*) into c from public.zgody z where z.wycofana is null and z.wersja = 'analiza-czeslawa-2';
  if c is distinct from 2 then raise exception 'FAIL 5b: aktywne w nowej wersji (%)', c; end if;
  select count(*) into c from public.zgody z where z.wycofana is null;
  if c is distinct from 2 then raise exception 'FAIL 5c: stara wersja nadal aktywna (%)', c; end if;
  if (select count(*) from public.zgody a join public.zgody b on b.konto = a.konto and b.nr = a.nr
      where a.wersja = 'analiza-czeslawa-1' and b.wersja = 'analiza-czeslawa-2' and a.wycofana = b.wyrazona) is distinct from 2::bigint then
    raise exception 'FAIL 5h: stara wersja nie zamknięta w chwili otwarcia nowej';
  end if;
  if public.zgody_wycofaj(array[1, 2]) is distinct from 'wycofane' then raise exception 'FAIL 5d: wycofanie obu'; end if;
  select count(*) into c from public.zgody z where z.wycofana is null;
  if c is distinct from 0 then raise exception 'FAIL 5e: aktywne po wycofaniu obu (%)', c; end if;
  if public.zgody_wyraz(array[1, 2, 3, 4, 5, 6, 7], repeat('w', 60)) is distinct from 'zapisane' then raise exception 'FAIL 5f: wartości na granicy'; end if;
  select count(*) into c from public.zgody z where z.wycofana is null;
  if c is distinct from 7 then raise exception 'FAIL 5g: siedem aktywnych (%)', c; end if;
  n := n + 8;

  -- 6. drugie konto nie widzi i nie wycofuje cudzych zgód
  perform set_config('request.jwt.claims', json_build_object('sub', u2, 'role', 'authenticated')::text, true);
  select count(*) into c from public.zgody;
  if c is distinct from 0 then raise exception 'FAIL 6a: drugie konto widzi cudze zgody (%)', c; end if;
  if public.zgody_wycofaj(array[1, 2, 3, 4, 5, 6, 7]) is distinct from 'wycofane' then raise exception 'FAIL 6b: wycofanie drugiego konta'; end if;
  reset role;
  select count(*) into c from public.zgody z where z.konto = u1 and z.wycofana is null;
  if c is distinct from 7 then raise exception 'FAIL 6c: drugie konto wycofało cudze zgody (%)', c; end if;
  if exists (select 1 from public.zgody z where z.konto = u2) then raise exception 'FAIL 6d: wiersz drugiego konta'; end if;
  n := n + 4;

  -- 7. anon nie czyta i nie woła niczego; zalogowany bez konta (brak sub) dostaje odmowę
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  execute 'set local role anon';
  begin perform count(*) from public.zgody; raise exception 'FAIL 7a: anon czyta zgody'; exception when insufficient_privilege then null; end;
  begin perform public.zgody_wyraz(array[1], 'w'); raise exception 'FAIL 7b: anon woła zgody_wyraz'; exception when insufficient_privilege then null; end;
  begin perform public.zgody_wycofaj(array[1]); raise exception 'FAIL 7c: anon woła zgody_wycofaj'; exception when insufficient_privilege then null; end;
  begin perform public.ma_zgode(u1, 1); raise exception 'FAIL 7d: anon woła ma_zgode'; exception when insufficient_privilege then null; end;
  reset role;
  perform set_config('request.jwt.claims', json_build_object('role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  if public.zgody_wyraz(array[1], 'w') is distinct from 'odmowa' then raise exception 'FAIL 7e: zapis bez konta'; end if;
  if public.zgody_wycofaj(array[1]) is distinct from 'odmowa' then raise exception 'FAIL 7f: wycofanie bez konta'; end if;
  reset role;
  n := n + 6;

  -- 8. ograniczenia tabeli (wprost, z uprawnieniami właściciela)
  begin insert into public.zgody (konto, nr, wersja) values (u2, 0, 'w'); raise exception 'FAIL 8a: numer 0 w tabeli'; exception when check_violation then null; end;
  begin insert into public.zgody (konto, nr, wersja) values (u2, 8, 'w'); raise exception 'FAIL 8b: numer 8 w tabeli'; exception when check_violation then null; end;
  begin insert into public.zgody (konto, nr, wersja) values (u2, 1, ''); raise exception 'FAIL 8c: pusta wersja w tabeli'; exception when check_violation then null; end;
  begin insert into public.zgody (konto, nr, wersja, wyrazona, wycofana) values (u2, 1, 'w', now(), now() - interval '1 second'); raise exception 'FAIL 8d: wycofana przed wyrażoną'; exception when check_violation then null; end;
  insert into public.zgody (konto, nr, wersja) values (u2, 1, 'w');
  begin insert into public.zgody (konto, nr, wersja) values (u2, 1, 'w2'); raise exception 'FAIL 8e: dwie aktywne zgody o tym samym numerze'; exception when unique_violation then null; end;
  begin insert into public.zgody (konto, nr, wersja) values ('00000000-0000-0000-0000-000000000000', 1, 'w'); raise exception 'FAIL 8f: konto spoza auth.users'; exception when foreign_key_violation then null; end;
  n := n + 6;

  -- 9. funkcje z uprawnieniami właściciela i pustym search_path; jedna polityka (odczyt swoich); ma_zgode tylko dla service role
  foreach f in array array['public.zgody_wyraz(integer[], text)', 'public.zgody_wycofaj(integer[])', 'public.ma_zgode(uuid, integer)'] loop
    if (select p.prosecdef from pg_proc p where p.oid = f::regprocedure) is distinct from true then raise exception 'FAIL 9a: % bez uprawnień właściciela', f; end if;
    select coalesce(array_to_string(p.proconfig, ','), '') into d from pg_proc p where p.oid = f::regprocedure;
    if d is null or d not in ('search_path=', 'search_path=""') then raise exception 'FAIL 9b: % ma search_path %', f, d; end if;
  end loop;
  if (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = 'zgody') is distinct from 1::bigint then raise exception 'FAIL 9c: liczba polityk tabeli zgody'; end if;
  if has_function_privilege('authenticated', 'public.ma_zgode(uuid, integer)', 'execute') or not has_function_privilege('service_role', 'public.ma_zgode(uuid, integer)', 'execute') then raise exception 'FAIL 9d: uprawnienia ma_zgode'; end if;
  n := n + 8;

  raise exception 'TESTY ZGOD ZIELONE: % asercji (transakcja wycofana)', n;
end $T$;
