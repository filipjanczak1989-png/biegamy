-- 20261243_trasy_pytanie.sql — MAPKI: jedno pytanie o zgodę na kształt tras (decyzja Filipa 1.12.2026).
--
-- Zgody na pokazywanie kształtu tras nie włączamy nikomu sami. Zamiast tego osoba z profilem publicznym i podłączonym zegarkiem widzi raz
-- w Dziś kartę z pytaniem. „Tak, pokazuj” włącza zgodę; „Nie teraz” odkłada pytanie na 30 dni. Odpowiedź jest zapisana w profilu (nie w
-- telefonie), więc nie wraca na drugim urządzeniu.
--
--   athletes.trasy_odpowiedz      — 'tak' | 'nie_teraz' | 'profil' | puste (jeszcze bez odpowiedzi)
--   athletes.trasy_odpowiedz_at   — kiedy odpowiedziano
--   wyzwalacz athletes_trasy_odpowiedz: każda zmiana trasy_publiczne (karta albo przełącznik w profilu) zapisuje odpowiedź:
--       włączenie = 'tak', wyłączenie = 'profil'. Kto sam wyłączył zgodę w profilu, nie jest pytany ponownie.
--   trasy_pytanie()                — czy pokazać kartę temu, kto pyta: {"pytac": true|false, "powod": …, "ponownie_od": data|null}
--       pytamy, gdy: profil publiczny, zgody nie ma, zegarek podłączony (zapisane połączenie z intervals i nie jest oznaczone jako wygasłe),
--       i nie było odpowiedzi albo „nie teraz” jest starsze niż 30 dni. Kto podłączy zegarek później, dostaje pytanie od tej chwili.
--   trasy_pytanie_odpowiedz(p_tak) — true: włącza zgodę; false: „nie teraz”. Oddaje {"ok": true, "trasy_publiczne": …, "pytac": false}.
--
-- Uprawnienia: obie funkcje tylko dla zalogowanych, zawsze dla konta pytającego (nikt nie odpowie za kogoś). Kolumny: anon bez dostępu.
-- Test po skutku (w transakcji, zawsze wycofanej): tools/trasy-pytanie-test.sh (przed wdrożeniem z TP_Z_MIGRACJA=1).
-- Uruchomienie (ręcznie, ścieżka bezwzględna):
--   supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/20261243_trasy_pytanie.sql"
-- Wycofanie: 20261243_WYCOFANIE_trasy_pytanie.sql.

begin;

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'trasy_publiczne') then
    raise exception '20261243: brak athletes.trasy_publiczne (najpierw 20261238): nic nie zmienione'; end if;
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name in ('trasy_odpowiedz', 'trasy_odpowiedz_at')) = 1 then
    raise exception '20261243: jest tylko jedna z dwóch kolumn odpowiedzi: stan częściowy, nic nie zmienione'; end if;
end $$;

create temp table if not exists _trasy_pytanie_komunikat (komunikat text) on commit drop;
truncate _trasy_pytanie_komunikat;
insert into _trasy_pytanie_komunikat
select case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'athletes' and column_name = 'trasy_odpowiedz')
            then 'trasy_pytanie: kolumny już były, funkcje i wyzwalacz ustawione od nowa, odpowiedzi bez zmian'
            else 'trasy_pytanie: dodano kolumny odpowiedzi, wyzwalacz i dwie funkcje; nikomu nie włączono zgody' end;

alter table public.athletes add column if not exists trasy_odpowiedz text;
alter table public.athletes add column if not exists trasy_odpowiedz_at timestamptz;
alter table public.athletes drop constraint if exists athletes_trasy_odpowiedz_wartosc;
alter table public.athletes add constraint athletes_trasy_odpowiedz_wartosc check (trasy_odpowiedz is null or trasy_odpowiedz ~ '^(tak|nie_teraz|profil)$');
comment on column public.athletes.trasy_odpowiedz is 'Odpowiedź na pytanie o kształt tras w Społeczności (20261243): tak, nie_teraz (pytamy znów po 30 dniach), profil (wyłączone w profilu, nie pytamy). Puste = bez odpowiedzi.';
comment on column public.athletes.trasy_odpowiedz_at is 'Kiedy zapisano trasy_odpowiedz (20261243).';

revoke all (trasy_odpowiedz, trasy_odpowiedz_at) on table public.athletes from public, anon;
grant select (trasy_odpowiedz, trasy_odpowiedz_at) on table public.athletes to authenticated;

create or replace function public.athletes_trasy_odpowiedz() returns trigger
language plpgsql
set search_path = public, pg_temp
as $f$
begin
  new.trasy_odpowiedz := case when new.trasy_publiczne then 'tak' else 'profil' end;
  new.trasy_odpowiedz_at := now();
  return new;
end $f$;
revoke all on function public.athletes_trasy_odpowiedz() from public, anon, authenticated;

drop trigger if exists athletes_trasy_odpowiedz on public.athletes;
create trigger athletes_trasy_odpowiedz before update of trasy_publiczne on public.athletes
  for each row when (old.trasy_publiczne is distinct from new.trasy_publiczne) execute function public.athletes_trasy_odpowiedz();

create or replace function public.trasy_pytanie() returns jsonb
language plpgsql stable security definer
set search_path = public, pg_temp
as $f$
declare
  a record;
  v_zegarek boolean;
begin
  if auth.uid() is null then return null; end if;
  select t.id, t.is_public, t.trasy_publiczne, t.trasy_odpowiedz, t.trasy_odpowiedz_at, t.intervals_token_dead_at into a
    from public.athletes t where t.user_id = auth.uid() order by t.created_at limit 1;
  if not found then return jsonb_build_object('pytac', false, 'powod', 'konto', 'ponownie_od', null); end if;
  if a.trasy_publiczne then return jsonb_build_object('pytac', false, 'powod', 'zgoda_jest', 'ponownie_od', null); end if;
  if a.is_public is not true then return jsonb_build_object('pytac', false, 'powod', 'profil_prywatny', 'ponownie_od', null); end if;
  v_zegarek := a.intervals_token_dead_at is null
               and exists (select 1 from public.intervals_credentials c where c.athlete_id = a.id and (c.access_token is not null or c.api_key is not null));
  if not v_zegarek then return jsonb_build_object('pytac', false, 'powod', 'bez_zegarka', 'ponownie_od', null); end if;
  if a.trasy_odpowiedz is null then return jsonb_build_object('pytac', true, 'powod', 'bez_odpowiedzi', 'ponownie_od', null); end if;
  if a.trasy_odpowiedz = 'nie_teraz' then
    if a.trasy_odpowiedz_at is null or a.trasy_odpowiedz_at <= now() - interval '30 days' then return jsonb_build_object('pytac', true, 'powod', 'po_30_dniach', 'ponownie_od', null); end if;
    return jsonb_build_object('pytac', false, 'powod', 'nie_teraz', 'ponownie_od', a.trasy_odpowiedz_at + interval '30 days');
  end if;
  return jsonb_build_object('pytac', false, 'powod', 'odpowiedziano', 'ponownie_od', null);
end $f$;

create or replace function public.trasy_pytanie_odpowiedz(p_tak boolean) returns jsonb
language plpgsql security definer
set search_path = public, pg_temp
as $f$
declare
  v_ja uuid;
  v_zgoda boolean;
begin
  if auth.uid() is null then return null; end if;
  if p_tak is null then return jsonb_build_object('blad', 'argument'); end if;
  select t.id, t.trasy_publiczne into v_ja, v_zgoda from public.athletes t where t.user_id = auth.uid() order by t.created_at limit 1;
  if v_ja is null then return jsonb_build_object('blad', 'konto'); end if;
  if p_tak then
    /* zmiana zgody: odpowiedź 'tak' i datę zapisuje wyzwalacz; gdy zgoda już była, dopisujemy samą odpowiedź */
    update public.athletes set trasy_publiczne = true where id = v_ja and trasy_publiczne is not true;
    update public.athletes set trasy_odpowiedz = 'tak', trasy_odpowiedz_at = now() where id = v_ja and trasy_odpowiedz is distinct from 'tak';
    v_zgoda := true;
  elsif not v_zgoda then
    update public.athletes set trasy_odpowiedz = 'nie_teraz', trasy_odpowiedz_at = now() where id = v_ja;
  end if;
  /* „nie teraz” przy włączonej zgodzie niczego nie zmienia: zgody nie odbiera się kartą, tylko przełącznikiem w profilu */
  return jsonb_build_object('ok', true, 'trasy_publiczne', v_zgoda, 'pytac', false);
end $f$;

revoke all on function public.trasy_pytanie() from public, anon;
revoke all on function public.trasy_pytanie_odpowiedz(boolean) from public, anon;
grant execute on function public.trasy_pytanie() to authenticated;
grant execute on function public.trasy_pytanie_odpowiedz(boolean) to authenticated;

do $$ begin
  if has_function_privilege('anon', 'public.trasy_pytanie()', 'EXECUTE') or has_function_privilege('anon', 'public.trasy_pytanie_odpowiedz(boolean)', 'EXECUTE') then
    raise exception '20261243: anon może wykonać funkcję pytania'; end if;
  if not has_function_privilege('authenticated', 'public.trasy_pytanie()', 'EXECUTE') or not has_function_privilege('authenticated', 'public.trasy_pytanie_odpowiedz(boolean)', 'EXECUTE') then
    raise exception '20261243: zalogowany nie może wykonać funkcji pytania'; end if;
  if has_column_privilege('anon', 'public.athletes', 'trasy_odpowiedz', 'SELECT') or has_column_privilege('anon', 'public.athletes', 'trasy_odpowiedz_at', 'SELECT') then
    raise exception '20261243: anon czyta kolumny odpowiedzi'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'public_athletes' and column_name like 'trasy_odpowiedz%') then
    raise exception '20261243: kolumny odpowiedzi trafiły do widoku public_athletes'; end if;
  if (select count(*) from public.athletes where trasy_odpowiedz is not null and trasy_odpowiedz_at is null) > 0 then raise exception '20261243: odpowiedź bez daty'; end if;
end $$;

notify pgrst, 'reload schema';

select komunikat from _trasy_pytanie_komunikat;
commit;
