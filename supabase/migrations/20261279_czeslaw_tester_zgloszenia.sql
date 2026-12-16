-- 20261279_czeslaw_tester_zgloszenia.sql (blizna 630): tester Czesława i zgłoszenie „Zła odpowiedź”.
--
-- 1) czeslaw_testerzy: lista kont, które wolno wpuścić na stanowisko Czesława bez uprawnień trenera. Wpisuje i usuwa wyłącznie właściciel
--    w SQL Editorze. Tabela jest zamknięta dla API: bez polityk, bez uprawnień dla anon i authenticated. Czytają ją funkcje Edge kluczem serwera.
-- 2) czeslaw_moja_rola(): 'trener' | 'tester' | 'brak' dla zalogowanego konta. Strona stanowiska pyta o to przy wejściu.
-- 3) czeslaw_zgloszenia: zapis powstaje TYLKO po kliknięciu „Zła odpowiedź” i potwierdzeniu. Pytanie, odpowiedź, źródło odpowiedzi, uwaga, diagnoza ze strony.
--    Tryb wyłącznie 'ogolny' (pilnuje ograniczenie tabeli): rozmowa z danymi osoby nigdy tu nie trafia. Tabela zamknięta dla API.
-- 4) czeslaw_zglos(...): jedyna droga zapisu. Konto trenera albo testera, limit 20 zgłoszeń na konto na dobę (Europe/Warsaw),
--    zgłoszenia starsze niż 90 dni usuwane przy okazji. Zwraca 'zapisane' | 'limit' | 'odmowa' | 'zle-dane'.
-- 5) ai_usage_log: nowy tryb czeslaw_tester, żeby limit testera (40 pytań dziennie na konto) liczył się osobno od limitu stanowiska.
--    Lista trybów musi być taka sama jak TRYBY w supabase/functions/_shared/zuzycie.mjs.
-- Nic nie usuwa i nie zmienia istniejących wierszy. Ponowne zastosowanie nic nie zmienia.
-- Test po skutku (wycofana transakcja): tools/czeslaw-tester-test.sh (przed wdrożeniem z CZTESTER_Z_MIGRACJA=1).
-- Wycofanie: 20261279_WYCOFANIE_czeslaw_tester_zgloszenia.sql (odmawia, gdy są testerzy, zgłoszenia albo wiersze trybu czeslaw_tester).
begin;

do $$
begin
  if to_regclass('public.coaches') is null or to_regclass('public.ai_usage_log') is null then
    raise exception '20261279: brak tabeli coaches albo ai_usage_log; nic nie zmienione';
  end if;
end $$;

create table if not exists public.czeslaw_testerzy (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dodano timestamptz not null default now()
);
alter table public.czeslaw_testerzy enable row level security;
revoke all on table public.czeslaw_testerzy from public, anon, authenticated;
grant select on table public.czeslaw_testerzy to service_role;

create table if not exists public.czeslaw_zgloszenia (
  id bigint generated always as identity primary key,
  utworzono timestamptz not null default now(),
  kto uuid not null references auth.users(id) on delete cascade,
  rola text not null check (rola in ('trener', 'tester')),
  tryb text not null check (tryb = 'ogolny'),
  zrodlo text not null check (zrodlo in ('mozg', 'gotowe', 'awaryjny')),
  pytanie text not null default '' check (char_length(pytanie) <= 500),
  odpowiedz text not null check (char_length(odpowiedz) between 1 and 1500),
  uwaga text not null default '' check (char_length(uwaga) <= 300),
  diagnoza text not null default '' check (char_length(diagnoza) <= 4000)
);
create index if not exists czeslaw_zgloszenia_kto_utworzono on public.czeslaw_zgloszenia (kto, utworzono desc);
alter table public.czeslaw_zgloszenia enable row level security;
revoke all on table public.czeslaw_zgloszenia from public, anon, authenticated;

create or replace function public.czeslaw_moja_rola()
returns text
language sql
stable
security definer
set search_path = ''
as $f$
  select case
    when auth.uid() is null then 'brak'
    when exists (select 1 from public.coaches c where c.id = auth.uid()) then 'trener'
    when exists (select 1 from public.czeslaw_testerzy t where t.user_id = auth.uid()) then 'tester'
    else 'brak'
  end;
$f$;
revoke all on function public.czeslaw_moja_rola() from public, anon;
grant execute on function public.czeslaw_moja_rola() to authenticated;

create or replace function public.czeslaw_zglos(p_tryb text, p_zrodlo text, p_pytanie text, p_odpowiedz text, p_uwaga text default '', p_diagnoza text default '')
returns text
language plpgsql
security definer
set search_path = ''
as $f$
declare
  v_kto uuid := auth.uid();
  v_rola text := public.czeslaw_moja_rola();
  v_pytanie text := btrim(coalesce(p_pytanie, ''));
  v_odpowiedz text := btrim(coalesce(p_odpowiedz, ''));
  v_uwaga text := btrim(coalesce(p_uwaga, ''));
  v_diagnoza text := coalesce(p_diagnoza, '');
  v_dzis date := (now() at time zone 'Europe/Warsaw')::date;
begin
  if v_kto is null or v_rola not in ('trener', 'tester') then
    return 'odmowa';
  end if;
  if p_tryb is distinct from 'ogolny' or p_zrodlo is null or p_zrodlo not in ('mozg', 'gotowe', 'awaryjny')
     or char_length(v_odpowiedz) not between 1 and 1500 or char_length(v_pytanie) > 500
     or char_length(v_uwaga) > 300 or char_length(v_diagnoza) > 4000 then
    return 'zle-dane';
  end if;
  delete from public.czeslaw_zgloszenia z where z.utworzono < now() - interval '90 days';
  if (select count(*) from public.czeslaw_zgloszenia z where z.kto = v_kto and (z.utworzono at time zone 'Europe/Warsaw')::date = v_dzis) >= 20 then
    return 'limit';
  end if;
  insert into public.czeslaw_zgloszenia (kto, rola, tryb, zrodlo, pytanie, odpowiedz, uwaga, diagnoza)
  values (v_kto, v_rola, 'ogolny', p_zrodlo, v_pytanie, v_odpowiedz, v_uwaga, v_diagnoza);
  return 'zapisane';
end;
$f$;
revoke all on function public.czeslaw_zglos(text, text, text, text, text, text) from public, anon;
grant execute on function public.czeslaw_zglos(text, text, text, text, text, text) to authenticated;

alter table public.ai_usage_log drop constraint if exists ai_usage_log_mode_check;
alter table public.ai_usage_log add constraint ai_usage_log_mode_check
  check (mode = any (array['vision'::text, 'text'::text, 'recipe'::text, 'plan'::text, 'coach_brief'::text, 'report'::text, 'czeslaw'::text, 'czeslaw_tester'::text]));

do $$
declare
  d text;
  t text;
begin
  foreach t in array array['czeslaw_testerzy', 'czeslaw_zgloszenia'] loop
    if not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = t and c.relrowsecurity) then
      raise exception '20261279: tabela % bez zabezpieczenia wierszy; nic nie zapisane', t;
    end if;
    if exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t) then
      raise exception '20261279: tabela % ma politykę, a nie powinna mieć żadnej; nic nie zapisane', t;
    end if;
    if has_table_privilege('anon', 'public.' || t, 'select') or has_table_privilege('authenticated', 'public.' || t, 'select')
       or has_table_privilege('authenticated', 'public.' || t, 'insert') then
      raise exception '20261279: tabela % dostępna dla anon albo authenticated; nic nie zapisane', t;
    end if;
  end loop;
  if has_function_privilege('anon', 'public.czeslaw_zglos(text, text, text, text, text, text)', 'execute') or has_function_privilege('anon', 'public.czeslaw_moja_rola()', 'execute') then
    raise exception '20261279: funkcja dostępna dla anon; nic nie zapisane';
  end if;
  select pg_get_constraintdef(oid) into d from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname = 'ai_usage_log_mode_check';
  foreach t in array array['vision', 'text', 'recipe', 'plan', 'coach_brief', 'report', 'czeslaw', 'czeslaw_tester'] loop
    if d is null or position('''' || t || '''' in d) = 0 then
      raise exception '20261279: ograniczenie trybu nie przyjmuje %; nic nie zapisane', t;
    end if;
  end loop;
end $$;

commit;

select 'ZASTOSOWANO 20261279: testerzy ' || (select count(*) from public.czeslaw_testerzy) || ', zgłoszenia ' || (select count(*) from public.czeslaw_zgloszenia)
       || ', tryby ' || pg_get_constraintdef(oid) as wynik
  from pg_constraint where conrelid = 'public.ai_usage_log'::regclass and conname = 'ai_usage_log_mode_check';
