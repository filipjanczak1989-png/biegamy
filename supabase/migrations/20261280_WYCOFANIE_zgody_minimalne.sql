-- 20261280_WYCOFANIE_zgody_minimalne.sql (blizna 634, paczka 627z): cofa migrację 20261280 (tabela zgody i trzy funkcje).
-- ODMAWIA, gdy w tabeli są jakiekolwiek wiersze: to oświadczenia osób (dowód zgody i jej wycofania), nie dane do skasowania jednym ruchem.
-- Wtedy najpierw decyzja właściciela, co z nimi zrobić; usunięcie wierszy to osobne, świadome zapytanie, nie ten plik.
-- Bez wierszy: usuwa funkcje ma_zgode, zgody_wycofaj, zgody_wyraz i tabelę zgody. Ponowne uruchomienie nic nie zmienia.
-- Uwaga: strona profilu po wycofaniu chowa przełącznik „Analiza Czesława” (odczyt tabeli kończy się błędem), a maZgode w funkcjach Edge rzuca wyjątek (kod zgody-baza).
begin;

do $$
declare
  v_ile bigint;
begin
  if to_regclass('public.zgody') is not null then
    execute 'select count(*) from public.zgody' into v_ile;
    if v_ile > 0 then
      raise exception '20261280 WYCOFANIE: w tabeli zgody są wiersze (%); nic nie zmienione', v_ile;
    end if;
  end if;
end $$;

drop function if exists public.ma_zgode(uuid, integer);
drop function if exists public.zgody_wycofaj(integer[]);
drop function if exists public.zgody_wyraz(integer[], text);
drop table if exists public.zgody;

commit;

select 'WYCOFANO 20261280: tabela zgody ' || case when to_regclass('public.zgody') is null then 'usunięta' else 'NADAL JEST' end
       || ', funkcje zgód ' || (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('ma_zgode', 'zgody_wyraz', 'zgody_wycofaj')) as wynik;
