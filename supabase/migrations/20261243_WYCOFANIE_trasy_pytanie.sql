-- 20261243_WYCOFANIE_trasy_pytanie.sql — usuwa pytanie o kształt tras: funkcje, wyzwalacz i dwie kolumny odpowiedzi.
-- Zgody (athletes.trasy_publiczne) NIE rusza: kto odpowiedział „tak”, dalej ma zgodę włączoną. Giną tylko zapisane odpowiedzi „nie teraz”
-- i daty; po ponownym wdrożeniu 20261243 te osoby zobaczą pytanie od nowa.
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261243_WYCOFANIE_trasy_pytanie.sql"

begin;

create temp table if not exists _trasy_pytanie_wycofanie (komunikat text) on commit drop;
truncate _trasy_pytanie_wycofanie;
do $$
declare n bigint;
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'trasy_odpowiedz') then
    insert into _trasy_pytanie_wycofanie values ('trasy_pytanie: kolumn nie było; funkcje i wyzwalacz usunięte, jeśli były'); return;
  end if;
  execute 'select count(*) from public.athletes where trasy_odpowiedz is not null' into n;
  insert into _trasy_pytanie_wycofanie values ('trasy_pytanie usunięte (zapisanych odpowiedzi było: ' || n || '); zgody bez zmian');
end $$;

drop function if exists public.trasy_pytanie_odpowiedz(boolean);
drop function if exists public.trasy_pytanie();
drop trigger if exists athletes_trasy_odpowiedz on public.athletes;
drop function if exists public.athletes_trasy_odpowiedz();
alter table public.athletes drop constraint if exists athletes_trasy_odpowiedz_wartosc;
alter table public.athletes drop column if exists trasy_odpowiedz;
alter table public.athletes drop column if exists trasy_odpowiedz_at;

notify pgrst, 'reload schema';

select komunikat from _trasy_pytanie_wycofanie;
commit;
