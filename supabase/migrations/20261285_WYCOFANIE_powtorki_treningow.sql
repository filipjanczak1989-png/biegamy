-- 20261285_WYCOFANIE_powtorki_treningow.sql (blizna 641): wyłącza pytania „czy to ten sam trening” (cofa migrację 20261285).
-- Usuwa funkcje. Strona chowa kartę sama, bo wywołanie kończy się błędem. Treningów nie zmienia: odpowiedzi, których już udzielono, zostają.
-- Tabele znikają tylko wtedy, gdy nie ma w nich kopii do cofnięcia. Są kopie = tabele zostają, a wynik mówi ile. To treningi osób: o ich usunięciu decyduje właściciel.
-- Ponowne uruchomienie nic nie zmienia. Ponowna migracja 20261285 włącza pytania z powrotem, z tą samą datą, o ile tabele zostały.
begin;

drop function if exists public.powtorka_cofnij(uuid);
drop function if exists public.powtorka_odpowiedz(uuid, uuid);
drop function if exists public.powtorki_moje();
drop function if exists public.powtorki_sporne();
drop function if exists public.powtorki__zapisz(uuid, jsonb);
drop function if exists public.powtorki__pola(jsonb);
drop function if exists public.powtorki__pary(uuid);

do $$
declare
  v_kopie bigint := 0;
begin
  if to_regclass('public.powtorki_decyzje') is not null then
    execute 'select count(*) from public.powtorki_decyzje where kopia is not null' into v_kopie;
  end if;
  if v_kopie = 0 then
    drop table if exists public.powtorki_decyzje;
    drop table if exists public.powtorki_ustawienia;
  end if;
  perform set_config('powtorki.kopie', v_kopie::text, true);
end $$;

notify pgrst, 'reload schema';

select 'WYCOFANO 20261285: funkcje ' || (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'powtork%')
       || ', tabele ' || case when to_regclass('public.powtorki_decyzje') is null then 'usunięte' else 'zostały, kopii do cofnięcia: ' || current_setting('powtorki.kopie') end as wynik;

commit;
