-- 20261267_usuwanie_konta_ulubione.sql: delete_my_account kasuje też pozycje z przepisy_ulubione (blizna 581).
-- Dlaczego jawny DELETE, skoro przepisy_ulubione.user_id ma FK z kaskadą do auth.users: delete_my_account konta w auth.users NIE usuwa
-- (anonimizuje: zmienia e-mail, banuje), więc kaskada się nie odpala; tak samo jak przy 20261105. Jedna linia obok recipe_favorites.
-- Strażnik: md5 definicji funkcji musi być tym, pod którym robiono zmianę (stan 10.12.2026: a72c401b22cbe5d5839084e4fe59474c, 6775 znaków); inna definicja = migracja staje bez zmian.
-- Uprawnienia i właściciel funkcji bez zmian (create or replace; sprawdzane po zmianie). Wycofanie: 20261267_WYCOFANIE_usuwanie_konta_ulubione.sql.
-- Ręcznie: supabase db query --linked --workdir ~/.cache/sb-audit -f "C:/Users/ja/biegamy-usuwanie-ulubione/supabase/migrations/20261267_usuwanie_konta_ulubione.sql"
begin;

do $$
declare
  v_def text := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  v_wzor text := $r$(DELETE FROM public\.recipe_favorites\s+WHERE athlete_id = v_uid\s+OR athlete_id = v_athlete_id;[^\n]*\n)$r$;
  v_nowe text := $n$\1  DELETE FROM public.przepisy_ulubione   WHERE user_id = v_uid;
$n$;
  v_acl_przed text := (select p.proacl::text from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure);
  v_wlasc_przed text := (select p.proowner::regrole::text from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure);
  v_po text;
begin
  if to_regclass('public.przepisy_ulubione') is null then
    raise exception '20261267: brak tabeli przepisy_ulubione (migracja 20261265); nic nie zmienione';
  end if;
  if md5(v_def) <> 'a72c401b22cbe5d5839084e4fe59474c' then
    raise exception '20261267: definicja delete_my_account inna niż ta, pod którą robiono zmianę (md5 %); nic nie zmienione', md5(v_def);
  end if;
  if position('public.przepisy_ulubione' in v_def) > 0 then
    raise exception '20261267: funkcja już kasuje przepisy_ulubione; nic nie zmienione';
  end if;
  if (select count(*) from regexp_matches(v_def, v_wzor, 'g')) <> 1 then
    raise exception '20261267: nie znaleziono dokładnie jednego miejsca po DELETE z recipe_favorites; nic nie zmienione';
  end if;
  execute regexp_replace(v_def, v_wzor, v_nowe);
  v_po := pg_get_functiondef('public.delete_my_account()'::regprocedure);
  if (length(v_po) - length(replace(v_po, 'public.przepisy_ulubione', ''))) / length('public.przepisy_ulubione') <> 1 then
    raise exception '20261267: po zmianie funkcja nie ma dokładnie jednego DELETE z przepisy_ulubione';
  end if;
  if (select p.proacl::text from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure) is distinct from v_acl_przed
     or (select p.proowner::regrole::text from pg_proc p where p.oid = 'public.delete_my_account()'::regprocedure) is distinct from v_wlasc_przed then
    raise exception '20261267: zmieniły się uprawnienia albo właściciel funkcji';
  end if;
  if length(v_po) <> length(v_def) + length(E'  DELETE FROM public.przepisy_ulubione   WHERE user_id = v_uid;\n') then
    raise exception '20261267: funkcja zmieniła się o coś więcej niż jedna linia';
  end if;
end $$;

notify pgrst, 'reload schema';

commit;
