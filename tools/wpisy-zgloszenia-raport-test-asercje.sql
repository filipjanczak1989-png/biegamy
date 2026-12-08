do $$
declare r jsonb := (select raport from wynik_raportu); p jsonb := r -> 'pozycje'; id jsonb := (select jsonb_object_agg(k, v) from _zr_id);
  p1 jsonb := p -> 0; p2 jsonb := p -> 1; p3 jsonb := p -> 2; t text;
  sprawdz text[][];
  i int;
begin
  sprawdz := array[
    ['Z1: trzy pozycje (wpis spoza 7 dni pominięty)', jsonb_array_length(p)::text, '3'],
    ['Z2: kolejność: najwięcej zgłoszeń z 7 dni pierwsze', p1 ->> 'wpis', left(id ->> 'w3', 8)],
    ['Z3: ukryty', p1 ->> 'ukryty', 'true'],
    ['Z4: powody z liczbami', (p1 -> 'powody')::text, '{"inne": 1, "nieodpowiednie": 2}'],
    ['Z5: zgłoszenia 7 dni', p1 ->> 'zgloszen_7_dni', '3'],
    ['Z6: drugi: wpis z dwoma zgłoszeniami z 7 dni', p2 ->> 'wpis', left(id ->> 'w1', 8)],
    ['Z7: łącznie z zgłoszeniem sprzed 7 dni', p2 ->> 'zgloszen_lacznie', '3'],
    ['Z8: powody tylko z 7 dni', (p2 -> 'powody')::text, '{"spam": 1, "obraza": 1}'],
    ['Z9: widoczny', p2 ->> 'ukryty', 'false'],
    ['Z10: zdjęcie', p2 ->> 'zdjecie', 'true'],
    ['Z11: treść skrócona do 140 znaków z wielokropkiem', char_length(p2 ->> 'tresc')::text, '140'],
    ['Z12: białe znaki zwinięte', left(p2 ->> 'tresc', 22), 'Początek długi tekst d'],
    ['Z13: komentarz', p3 ->> 'rodzaj', 'komentarz'],
    ['Z14: komentarz: wpis nadrzędny skrócony', p3 ->> 'wpis', left(id ->> 'w2', 8)],
    ['Z15: komentarz: id skrócone', p3 ->> 'komentarz', left(id ->> 'k1', 8)],
    ['Z16: komentarz: treść komentarza, nie wpisu', p3 ->> 'tresc', 'komentarz z adresem'],
    ['Z17: wpis bez zdjęcia', p3 ->> 'zdjecie', 'false'],
    ['Z17b: status komentarza z komentarza (ukryty pod widocznym wpisem)', p3 ->> 'ukryty', 'true'],
    ['Z18: ostatnie w czasie Warszawy', p1 ->> 'ostatnie', to_char((now() - interval '1 hour') at time zone 'Europe/Warsaw', 'YYYY-MM-DD HH24:MI')]];
  for i in 1 .. array_length(sprawdz, 1) loop
    if sprawdz[i][2] is distinct from sprawdz[i][3] then raise exception 'FAIL %: jest %, ma być %', sprawdz[i][1], sprawdz[i][2], sprawdz[i][3]; end if;
  end loop;
  t := r::text;
  if t ~* '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}' then raise exception 'FAIL U1: pełny UUID w wyniku'; end if;
  if position(left(id ->> 'a', 8) in t) > 0 or position(left(id ->> 'b', 8) in t) > 0 or position(left(id ->> 'a_u', 8) in t) > 0 then raise exception 'FAIL U2: początek id konta w wyniku'; end if;
  if exists (select 1 from jsonb_array_elements(p) e, jsonb_object_keys(e) k where k not in ('rodzaj', 'wpis', 'komentarz', 'tresc', 'powody', 'zgloszen_7_dni', 'zgloszen_lacznie', 'ukryty', 'zdjecie', 'ostatnie')) then
    raise exception 'FAIL U3: inne pola pozycji';
  end if;
end $$;
select 'TESTY RAPORTU ZGLOSZEN ZIELONE: 22 asercji' as wynik;
