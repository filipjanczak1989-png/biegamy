-- 20261280_zgody_minimalne.sql (blizna 634, paczka 627z): minimalne zgody konta.
--
-- 1) zgody: jeden wiersz na każde wyrażenie zgody: konto, numer zgody 1-7, wersja tekstu, na który osoba się zgodziła, kiedy wyrażona, kiedy wycofana.
--    Aktywna zgoda = wiersz bez daty wycofania; najwyżej jeden taki na konto i numer. Historia zostaje: wycofanie tylko wpisuje datę.
--    Numery: 1 = dane o zdrowiu, 2 = AI z danymi o zdrowiu (oba zapisuje karta „Analiza Czesława” jednym kliknięciem); 3-7 dla 627a/b/c.
--    konto = auth.users.id (to samo co athletes.user_id), NIE athletes.id.
-- 2) RLS: zalogowany widzi tylko swoje wiersze. Zapisu wprost nie ma (żadnej polityki insert/update/delete i żadnych uprawnień do zapisu):
--    swoje wiersze zmienia tylko przez zgody_wyraz i zgody_wycofaj, które biorą konto z auth.uid(), a czas z zegara bazy,
--    więc z przeglądarki nie da się wpisać cudzego konta ani daty. Czas = zegar w chwili zapisu, po blokadzie konta (clock_timestamp, nie now()):
--    dwa równoczesne wywołania jednego konta idą po kolei i kolejność dat zgadza się z kolejnością zmian (z now() starsza transakcja
--    mogłaby wpisać wycofanie wcześniejsze niż wyrażenie i warunek tabeli odrzuciłby zapis).
-- 3) zgody_wyraz(p_numery, p_wersja): zgody z listy numerów jednym wywołaniem. Ta sama wersja już aktywna = bez zmian;
--    inna wersja = stary wiersz zamknięty i nowy otwarty w tej samej chwili. Zwraca 'zapisane' | 'odmowa' | 'zle-dane'.
-- 4) zgody_wycofaj(p_numery): wpisuje datę wycofania aktywnym zgodom z listy. Zwraca 'wycofane' | 'odmowa' | 'zle-dane'.
--    Lista numerów w obu funkcjach: od 1 do 7 różnych liczb z zakresu 1-7.
-- 5) ma_zgode(p_konto, p_nr): czy konto ma aktywną zgodę o tym numerze. Woła ją tylko service role (funkcje Edge przez
--    supabase/functions/_shared/zgody.mjs, maZgode); zalogowany i anon nie mają do niej dostępu.
-- Nic nie usuwa i nie zmienia istniejących tabel. Ponowne zastosowanie nic nie zmienia.
-- Test po skutku (wycofana transakcja): tools/zgody-test.sh (przed wdrożeniem z ZGODY_Z_MIGRACJA=1).
-- Wycofanie: 20261280_WYCOFANIE_zgody_minimalne.sql (odmawia, gdy w tabeli są zgody).
begin;

create table if not exists public.zgody (
  id bigint generated always as identity primary key,
  konto uuid not null references auth.users(id) on delete cascade,
  nr smallint not null check (nr between 1 and 7),
  wersja text not null check (char_length(wersja) between 1 and 60),
  wyrazona timestamptz not null default now(),
  wycofana timestamptz,
  constraint zgody_wycofana_po_wyrazonej check (wycofana is null or wycofana >= wyrazona)
);
create unique index if not exists zgody_aktywna on public.zgody (konto, nr) where wycofana is null;
alter table public.zgody enable row level security;
revoke all on table public.zgody from public, anon, authenticated;
grant select on table public.zgody to authenticated;
grant select on table public.zgody to service_role;
drop policy if exists zgody_swoje on public.zgody;
create policy zgody_swoje on public.zgody for select to authenticated using (konto = (select auth.uid()));

create or replace function public.zgody_wyraz(p_numery integer[], p_wersja text)
returns text
language plpgsql
security definer
set search_path = ''
as $f$
declare
  v_konto uuid := auth.uid();
  v_wersja text := btrim(coalesce(p_wersja, ''));
  v_nr integer;
  v_teraz timestamptz;
begin
  if v_konto is null then
    return 'odmowa';
  end if;
  if p_numery is null or cardinality(p_numery) not between 1 and 7
     or array_position(p_numery, null) is not null
     or exists (select 1 from unnest(p_numery) as u(n) where u.n not between 1 and 7)
     or (select count(distinct u.n) from unnest(p_numery) as u(n)) <> cardinality(p_numery)
     or char_length(v_wersja) not between 1 and 60 then
    return 'zle-dane';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('zgody:' || v_konto::text, 0));
  v_teraz := clock_timestamp();
  foreach v_nr in array p_numery loop
    if not exists (select 1 from public.zgody z where z.konto = v_konto and z.nr = v_nr and z.wycofana is null and z.wersja = v_wersja) then
      update public.zgody z set wycofana = v_teraz where z.konto = v_konto and z.nr = v_nr and z.wycofana is null;
      insert into public.zgody (konto, nr, wersja, wyrazona) values (v_konto, v_nr, v_wersja, v_teraz);
    end if;
  end loop;
  return 'zapisane';
end;
$f$;
revoke all on function public.zgody_wyraz(integer[], text) from public, anon;
grant execute on function public.zgody_wyraz(integer[], text) to authenticated;

create or replace function public.zgody_wycofaj(p_numery integer[])
returns text
language plpgsql
security definer
set search_path = ''
as $f$
declare
  v_konto uuid := auth.uid();
  v_teraz timestamptz;
begin
  if v_konto is null then
    return 'odmowa';
  end if;
  if p_numery is null or cardinality(p_numery) not between 1 and 7
     or array_position(p_numery, null) is not null
     or exists (select 1 from unnest(p_numery) as u(n) where u.n not between 1 and 7)
     or (select count(distinct u.n) from unnest(p_numery) as u(n)) <> cardinality(p_numery) then
    return 'zle-dane';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('zgody:' || v_konto::text, 0));
  v_teraz := clock_timestamp();
  update public.zgody z set wycofana = v_teraz where z.konto = v_konto and z.nr = any (p_numery) and z.wycofana is null;
  return 'wycofane';
end;
$f$;
revoke all on function public.zgody_wycofaj(integer[]) from public, anon;
grant execute on function public.zgody_wycofaj(integer[]) to authenticated;

create or replace function public.ma_zgode(p_konto uuid, p_nr integer)
returns boolean
language sql
stable
security definer
set search_path = ''
as $f$
  select exists (select 1 from public.zgody z where z.konto = p_konto and z.nr = p_nr and z.wycofana is null);
$f$;
revoke all on function public.ma_zgode(uuid, integer) from public, anon, authenticated;
grant execute on function public.ma_zgode(uuid, integer) to service_role;

do $$
declare
  f text;
  d text;
begin
  if not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'zgody' and c.relrowsecurity) then
    raise exception '20261280: tabela zgody bez zabezpieczenia wierszy; nic nie zapisane';
  end if;
  if exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'zgody' and (p.policyname <> 'zgody_swoje' or p.cmd <> 'SELECT')) then
    raise exception '20261280: tabela zgody ma politykę inną niż odczyt swoich wierszy; nic nie zapisane';
  end if;
  if not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = 'zgody' and p.policyname = 'zgody_swoje' and p.cmd = 'SELECT' and p.roles = array['authenticated']::name[]) then
    raise exception '20261280: brak polityki odczytu swoich zgód dla zalogowanych; nic nie zapisane';
  end if;
  if has_table_privilege('anon', 'public.zgody', 'select') or has_any_column_privilege('anon', 'public.zgody', 'insert')
     or has_any_column_privilege('authenticated', 'public.zgody', 'insert') or has_any_column_privilege('authenticated', 'public.zgody', 'update')
     or has_table_privilege('authenticated', 'public.zgody', 'delete') or has_table_privilege('authenticated', 'public.zgody', 'truncate') then
    raise exception '20261280: tabela zgody widoczna dla anon albo zapisywalna wprost; nic nie zapisane';
  end if;
  if not has_table_privilege('authenticated', 'public.zgody', 'select') then
    raise exception '20261280: zalogowany nie czyta swoich zgód; nic nie zapisane';
  end if;
  if has_function_privilege('anon', 'public.zgody_wyraz(integer[], text)', 'execute') or has_function_privilege('anon', 'public.zgody_wycofaj(integer[])', 'execute')
     or has_function_privilege('anon', 'public.ma_zgode(uuid, integer)', 'execute') or has_function_privilege('authenticated', 'public.ma_zgode(uuid, integer)', 'execute') then
    raise exception '20261280: funkcja zgód dostępna dla anon albo ma_zgode dla zalogowanych; nic nie zapisane';
  end if;
  if not has_function_privilege('authenticated', 'public.zgody_wyraz(integer[], text)', 'execute') or not has_function_privilege('authenticated', 'public.zgody_wycofaj(integer[])', 'execute')
     or not has_function_privilege('service_role', 'public.ma_zgode(uuid, integer)', 'execute') then
    raise exception '20261280: brak uprawnienia do wołania funkcji zgód; nic nie zapisane';
  end if;
  foreach f in array array['public.zgody_wyraz(integer[], text)', 'public.zgody_wycofaj(integer[])', 'public.ma_zgode(uuid, integer)'] loop
    select coalesce(array_to_string(p.proconfig, ','), '') into d from pg_proc p where p.oid = f::regprocedure and p.prosecdef;
    if d is null or d not in ('search_path=', 'search_path=""') then
      raise exception '20261280: funkcja % bez uprawnień właściciela albo z niepustym search_path (%); nic nie zapisane', f, d;
    end if;
  end loop;
end $$;

commit;

select 'ZASTOSOWANO 20261280: zgody ' || (select count(*) from public.zgody) || ', aktywne ' || (select count(*) from public.zgody where wycofana is null)
       || ', polityki ' || (select count(*) from pg_policies where schemaname = 'public' and tablename = 'zgody') as wynik;
