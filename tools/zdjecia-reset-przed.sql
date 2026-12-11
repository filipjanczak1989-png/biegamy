insert into public.recipes (id, title, kcal, zdjecie_proby, zdjecie_proba_at, zdjecie_blad) values
  ('0bbbbbbb-0000-4000-8000-0000000000a1', 'TEST A wyczerpany', 1, 3, now(), 'plik ponad limit'),
  ('0bbbbbbb-0000-4000-8000-0000000000a2', 'TEST B w trakcie', 1, 2, now(), 'inny blad'),
  ('0bbbbbbb-0000-4000-8000-0000000000a4', 'TEST D bez prob', 1, 0, null, null);
insert into public.recipes (id, title, kcal, zdjecie_sciezka, zdjecie_proby, zdjecie_proba_at, zdjecie_blad) values
  ('0bbbbbbb-0000-4000-8000-0000000000a3', 'TEST C ze zdjeciem', 1, 'biblioteka/0bbbbbbb-0000-4000-8000-0000000000a3.jpg', 3, now(), 'stary blad');
