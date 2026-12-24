-- Atrapa bazy do testu 20261290 BEZ PRODUKCJI (runner: tools/usuwanie-spolecznosc-test.sh lokalnie). Wyłącznie dane sztuczne.
-- Tabele społeczności mają kolumny, klucze obce i wyzwalacz jak w migracjach 20261221, 20261236, 20261250, 20261253, 20261254, 20261257 i 20261279
-- (bez RLS i funkcji, których usuwanie konta nie dotyka). delete_my_account to skrót prawdziwej funkcji: ta sama głowa (security definer,
-- search_path pg_catalog, public), ta sama kotwica client_errors dokładnie raz, anonimizacja wiersza athletes zamiast jego usunięcia.
-- Uruchamiana w transakcji, którą runner zawsze wycofuje, więc w bazie lokalnej nic nie zostaje.
do $r$ begin
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $r$;
create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $f$
  select nullif(current_setting('request.jwt.claims', true)::json ->> 'sub', '')::uuid;
$f$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;

create table public.coaches (id uuid primary key references auth.users(id) on delete cascade);
create table public.athletes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  full_name text, email text, coach_id uuid, is_public boolean default false, active boolean default true,
  created_at timestamptz not null default now());
create table public.client_errors (id bigint generated always as identity primary key, user_id uuid);
create table public.wpisy (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  tresc text not null,
  zdjecie_sciezka text, zdjecie_status text, zdjecie_ocenil text, zdjecie_ocena_at timestamptz,
  created_at timestamptz not null default now(), ukryty_at timestamptz);
create table public.blokady (
  blokujacy_id uuid not null references public.athletes (id) on delete cascade,
  zablokowany_id uuid not null references public.athletes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blokujacy_id, zablokowany_id), check (blokujacy_id <> zablokowany_id));
create table public.zgloszenia (
  id uuid primary key default gen_random_uuid(),
  zglaszajacy_id uuid not null references public.athletes (id) on delete cascade,
  wpis_id uuid not null references public.wpisy (id) on delete cascade,
  powod text not null, created_at timestamptz not null default now(), unique (zglaszajacy_id, wpis_id));
create table public.wpisy_komentarze (
  id uuid primary key default gen_random_uuid(),
  wpis_id uuid not null references public.wpisy (id) on delete cascade,
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  tresc text not null, created_at timestamptz not null default now(), ukryty_at timestamptz);
create table public.komentarze_zgloszenia (
  id uuid primary key default gen_random_uuid(),
  zglaszajacy_id uuid not null references public.athletes (id) on delete cascade,
  komentarz_id uuid not null references public.wpisy_komentarze (id) on delete cascade,
  powod text not null, created_at timestamptz not null default now(), unique (zglaszajacy_id, komentarz_id));
create table public.konkurs_zgloszenia (
  wpis_id uuid primary key references public.wpisy (id) on delete cascade,
  konkurs text not null,
  athlete_id uuid not null references public.athletes (id) on delete cascade,
  wybral_id uuid references public.athletes (id) on delete set null);
create table public.spolecznosc_brawa (
  id bigint generated always as identity primary key,
  kto uuid not null references public.athletes(id) on delete cascade,
  komu uuid not null references public.athletes(id) on delete cascade,
  klucz text not null, utworzono timestamptz not null default now(),
  unique (kto, klucz), check (kto <> komu));
create table public.prosby_trenera (
  id uuid primary key default gen_random_uuid(),
  athlete_id uuid not null references public.athletes(id) on delete cascade,
  coach_id uuid not null references public.coaches(id) on delete cascade,
  status text not null default 'oczekuje', utworzono timestamptz not null default now(), rozpatrzono timestamptz);
create table public.moderatorzy (
  athlete_id uuid primary key references public.athletes (id) on delete cascade,
  dodany_at timestamptz not null default now());
create table public.wpisy_zdjecia_log (
  id bigint generated always as identity primary key,
  athlete_id uuid references public.athletes (id) on delete cascade,
  kiedy timestamptz not null default now(), wynik text not null, kategorie text[] not null default '{}',
  model text, tok_we integer, tok_wy integer, ms integer, powod text);
create table public.pliki_do_usuniecia (
  id bigint generated always as identity primary key,
  kubelek text not null, sciezka text not null, powod text not null,
  dodano timestamptz not null default now(), proby integer not null default 0, ostatni_blad text,
  unique (kubelek, sciezka));
create table public.czeslaw_testerzy (
  user_id uuid primary key references auth.users(id) on delete cascade,
  dodano timestamptz not null default now());
create table public.czeslaw_zgloszenia (
  id bigint generated always as identity primary key,
  utworzono timestamptz not null default now(),
  kto uuid not null references auth.users(id) on delete cascade,
  rola text not null, tryb text not null, zrodlo text not null,
  pytanie text not null default '', odpowiedz text not null, uwaga text not null default '', diagnoza text not null default '');

create function public.wpisy_zdjecie_do_kolejki() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.zdjecie_sciezka is not null then
      insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values ('wpisy-zdjecia', old.zdjecie_sciezka, 'wpis_usuniety') on conflict (kubelek, sciezka) do nothing;
    end if;
  elsif old.zdjecie_sciezka is not null and new.zdjecie_sciezka is distinct from old.zdjecie_sciezka then
    insert into public.pliki_do_usuniecia (kubelek, sciezka, powod) values ('wpisy-zdjecia', old.zdjecie_sciezka, 'zdjecie_zdjete') on conflict (kubelek, sciezka) do nothing;
  end if;
  return null;
end $$;
create trigger wpisy_zdjecie_do_kolejki after delete or update of zdjecie_sciezka on public.wpisy for each row execute function public.wpisy_zdjecie_do_kolejki();

CREATE OR REPLACE FUNCTION public.delete_my_account()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_uid        uuid := auth.uid();
  v_athlete_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Brak zalogowanego użytkownika';
  END IF;
  IF EXISTS (SELECT 1 FROM public.coaches WHERE id = v_uid) THEN
    RAISE EXCEPTION 'Konto trenera nie może być usunięte tą drogą';
  END IF;
  SELECT id INTO v_athlete_id FROM public.athletes WHERE user_id = v_uid;

  UPDATE public.client_errors SET user_id = NULL WHERE user_id = v_uid;

  IF v_athlete_id IS NOT NULL THEN
    UPDATE public.athletes SET full_name = 'Usunięty użytkownik', email = NULL, is_public = false, active = false, coach_id = NULL
    WHERE id = v_athlete_id;
  END IF;
  UPDATE auth.users SET email = 'deleted+' || v_uid::text || '@deleted.invalid' WHERE id = v_uid;
END;
$function$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- trzy sztuczne konta: dwoje zawodników (A starszy, B młodszy) i trener
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'a@atrapa.invalid'), ('00000000-0000-4000-8000-0000000000b1', 'b@atrapa.invalid'),
  ('00000000-0000-4000-8000-0000000000c1', 'c@atrapa.invalid');
insert into public.coaches (id) values ('00000000-0000-4000-8000-0000000000c1');
insert into public.athletes (id, user_id, full_name, created_at) values
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000a1', 'Atrapa A', now() - interval '2 days'),
  ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000b1', 'Atrapa B', now() - interval '1 day');
