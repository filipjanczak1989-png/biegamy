-- 20261268_usuwanie_konta_reszta.sql: delete_my_account kasuje też akcja_filmy_obejrzane, akcja_ukryte i dzis_nowe_konta (blizna 583).
-- Te trzy tabele mają user_id z FK kaskadowym do auth.users, ale delete_my_account konta w auth.users NIE usuwa (anonimizuje), więc kaskada się nie odpala
-- i po „usunięciu” konta zostawały wiersze (stan 10.12.2026: 127, 7 i 1). Trzy linie DELETE po user_id konta, tuż za przepisy_ulubione (20261267).
-- WDRAŻAĆ PO 20261267. Strażnik: md5 definicji funkcji po 20261267 (8c87a6e02621f87d72e2a1571422b662, 6839 znaków); inna definicja = migracja staje bez zmian.
-- Uprawnienia i właściciel funkcji bez zmian (sprawdzane). Wycofanie: 20261268_WYCOFANIE_usuwanie_konta_reszta.sql (zdejmuje te trzy linie).
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-usuwanie-reszta/supabase/migrations/20261268_usuwanie_konta_reszta.sql"
begin;

do $$
declare
  v_def text := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  v_wzor text := $r$(DELETE FROM public\.przepisy_ulubione\s+WHERE user_id = v_uid;[^\n]*\n)$r$;
  v_linie text := E'  DELETE FROM public.akcja_filmy_obejrzane WHERE user_id = v_uid;\n  DELETE FROM public.akcja_ukryte          WHERE user_id = v_uid;\n  DELETE FROM public.dzis_nowe_konta       WHERE user_id = v_uid;\n';
  v_nowe text := '\1' || v_linie;
  v_acl_przed text := (select p.proacl::text from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure);
  v_wlasc_przed text := (select p.proowner::regrole::text from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure);
  v_po text;
begin
  if to_regclass('public.akcja_filmy_obejrzane') is null or to_regclass('public.akcja_ukryte') is null or to_regclass('public.dzis_nowe_konta') is null then
    raise exception '20261268: brak jednej z trzech tabel; nic nie zmienione';
  end if;
  if md5(v_def) <> '8c87a6e02621f87d72e2a1571422b662' then
    raise exception '20261268: definicja delete_my_account inna niż po 20261267 (md5 %); nic nie zmienione', md5(v_def);
  end if;
  if position('public.akcja_ukryte' in v_def) > 0 or position('public.dzis_nowe_konta' in v_def) > 0 or position('public.akcja_filmy_obejrzane' in v_def) > 0 then
    raise exception '20261268: funkcja już kasuje te tabele; nic nie zmienione';
  end if;
  if (select count(*) from regexp_matches(v_def, v_wzor, 'g')) <> 1 then
    raise exception '20261268: nie znaleziono dokładnie jednego miejsca po DELETE z przepisy_ulubione; nic nie zmienione';
  end if;
  execute regexp_replace(v_def, v_wzor, v_nowe);
  v_po := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  if length(v_po) <> length(v_def) + length(v_linie)
     or position(v_linie in v_po) = 0 then
    raise exception '20261268: funkcja zmieniła się o coś więcej niż trzy linie';
  end if;
  if (select p.proacl::text from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure) is distinct from v_acl_przed
     or (select p.proowner::regrole::text from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure) is distinct from v_wlasc_przed then
    raise exception '20261268: zmieniły się uprawnienia albo właściciel funkcji';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
