do $$
declare r jsonb := (select raport from wynik_raportu); t jsonb := r -> 'tydzien'; s jsonb := r -> 'serie';
  sprawdz text[][] := array[
    ['M1: koszt miesiąca (ceny, nieznany model 10/50, bez wierszy sprzed miesiąca i spoza prób)', r ->> 'koszt_usd', '9.1000'],
    ['M2: próby miesiąca bez limit/budzet/budzet80 i bez starych', r ->> 'proby_miesiaca', '8'],
    ['M3: tokeny wejścia', r ->> 'tok_we', '3350000'],
    ['M4: tokeny wyjścia', r ->> 'tok_wy', '50000'],
    ['M5: ostrzeżenie 80 % tylko z bieżącego miesiąca (stare budzet80 i wiersz budzet się nie liczą)', r ->> 'ostrzezenie_80_w_miesiacu', 'false'],
    ['T1: zatwierdzone 7 dni', t ->> 'zatwierdzone', '1'],
    ['T2: odrzucone (co najmniej jedno tak)', t ->> 'odrzucone', '4'],
    ['T3: niepewne (odrzucone tylko przez niepewne)', t ->> 'niepewne', '2'],
    ['T4: błąd', t ->> 'blad', '1'],
    ['T5: limit doby', t ->> 'limit_doby', '2'],
    ['T6: budżet', t ->> 'budzet', '1'],
    ['T7: konta z próbą (bez kont z samymi odmowami limitu)', t ->> 'konta', '3'],
    ['K1: kategorie tygodnia bez starych', ((r -> 'kategorie_tygodnia') = '{"dzieci:tak": 1, "przemoc:tak": 1, "nagosc:tak": 1, "dzieci:niepewne": 1, "reklama:niepewne": 1, "dokumenty_i_dane:tak": 1, "tablice_rejestracyjne:niepewne": 1}'::jsonb)::text, 'true'],
    ['S1: konta z serią 1', s ->> 's1', '1'],
    ['S2: konta z serią 2', s ->> 's2', '0'],
    ['S3: konta z serią 3+ (stare odrzucone po starym zatwierdzonym liczą się)', s ->> 's3', '2'],
    ['S4: najdłuższa seria', s ->> 'najdluzsza', '4'],
    ['S5: zablokowane dziś jak wpis_zdjecie_limity (seria z wczoraj nie blokuje)', s ->> 'zablokowane_dzis', '1']];
  i int;
begin
  for i in 1 .. array_length(sprawdz, 1) loop
    if sprawdz[i][2] is distinct from sprawdz[i][3] then
      raise exception 'FAIL %: jest %, ma być %', sprawdz[i][1], sprawdz[i][2], sprawdz[i][3];
    end if;
  end loop;
  if r::text ~* '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' then raise exception 'FAIL U1: id konta w wyniku'; end if;
  if (select count(*) from jsonb_object_keys(r)) <> 9 then raise exception 'FAIL U2: inne klucze raportu: %', (select array_agg(k) from jsonb_object_keys(r) k); end if;
end $$;
select 'TESTY RAPORTU MODERACJI ZIELONE: 20 asercji' as wynik;
