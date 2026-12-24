/* Wspólna baza testów powtórek (blizna-641, 644): pusty PostgreSQL na tym komputerze ze schematem jak w migracjach, bez danych prawdziwych osób. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { jest, uruchom } = require('../tools/lokalny-postgres.cjs');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const MIG = czytaj('supabase/migrations/20261285_powtorki_treningow.sql'), WYC = czytaj('supabase/migrations/20261285_WYCOFANIE_powtorki_treningow.sql');
const TEST_SQL = czytaj('tools/powtorki-test.sql'), TEST_SH = czytaj('tools/powtorki-test.sh');
const kod = (s) => s.replace(/--.*$/gm, ''), bezTx = (s) => s.replace(/^begin;$/m, '').replace(/^commit;$/m, '');
const konto = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0'), user = (n) => konto(100000 + n);
const jako = (n) => `set request.jwt.claims = '${JSON.stringify({ sub: user(n), role: 'authenticated' })}'; set role authenticated;\n`;

/* Atrapa pg_cron: te same trzy nazwy co w Supabase; zadanie nie rusza samo, test uruchamia jego polecenie. */
const CRON = `
  create schema cron;
  create table cron.job (jobid bigint generated always as identity primary key, jobname text unique, schedule text, command text, active boolean not null default true);
  create function cron.schedule(text, text, text) returns bigint language sql as $$ insert into cron.job (jobname, schedule, command) values ($1, $2, $3)
    on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid $$;
  create function cron.unschedule(text) returns boolean language plpgsql as $$ begin delete from cron.job where jobname = $1; if not found then raise exception 'could not find valid entry for job ''%''', $1; end if; return true; end $$;`;
/* kaskada: czy usunięcie treningu kasuje jego komentarze i reakcje. Kluczy obcych tych dwóch tabel nie ma w repozytorium, więc testy sprawdzają oba przypadki. */
const schemat = ({ kaskada = true, cron = true } = {}) => `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; grant usage on schema auth to authenticated, service_role;
  create function auth.uid() returns uuid language sql stable as $$ select nullif(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'sub', '')::uuid $$;
  -- Jak w Supabase: nowa funkcja i tabela są od razu otwarte, więc brak REVOKE w migracji byłoby widać. Bez nadań dla anon, bo tych bramka commita nie wpuszcza
  -- nawet do testu; funkcje i tak startują otwarte dla wszystkich, a tabele dla anon sprawdza asercja samej migracji i tools/powtorki-test.sh.
  alter default privileges in schema public grant execute on functions to authenticated, service_role;
  alter default privileges in schema public grant all on tables to authenticated, service_role;
  create table public.athletes (id uuid primary key, user_id uuid, coach_id uuid, created_at timestamptz default now(), is_public boolean, trasy_publiczne boolean, full_name text);
  create table public.training_logs (id uuid primary key default gen_random_uuid(), athlete_id uuid references public.athletes(id), training_type text, distance_km numeric, duration text, pace text,
    heart_rate integer, feel text, comment text, coach_comment text, coach_gif text, read_by_coach boolean, attachment_url text, logged_at timestamptz default now(), elevation_gain numeric, source text,
    external_id text, external_source text, external_type text, calories integer, icu_load integer, cadence integer, gap_pace text, icu_intensity integer, created_at timestamptz default now(),
    planned_training_id uuid, icu_stream_types text[], icu_trainer boolean, icu_zrodlo text, icu_urzadzenie text,
    strava_link text, card_bg_url text, casual_effort boolean, athlete_reaction text);
  create unique index training_logs_external_uniq on public.training_logs (athlete_id, external_source, external_id) where external_source is not null and external_id is not null;
  alter table public.training_logs enable row level security;
  create policy swoje on public.training_logs for all to authenticated using (athlete_id in (select a.id from public.athletes a where a.user_id = auth.uid()));
  create policy trener on public.training_logs for select to authenticated using (athlete_id in (select a.id from public.athletes a where a.coach_id = auth.uid()));
  create table public.log_comments (id uuid primary key default gen_random_uuid(), log_id uuid${kaskada ? ' references public.training_logs(id) on delete cascade' : ''}, athlete_id uuid, body text, created_at timestamptz);
  create table public.log_reactions (id uuid primary key default gen_random_uuid(), log_id uuid${kaskada ? ' references public.training_logs(id) on delete cascade' : ''}, athlete_id uuid, reaction_type text, created_at timestamptz default now(), unique (log_id, athlete_id, reaction_type));
  create table public.trasy (log_id uuid primary key references public.training_logs(id) on delete cascade, athlete_id uuid not null references public.athletes(id) on delete cascade, ksztalt text not null,
    ksztalt_pub text, dystans_m integer, wersja smallint not null default 1, utworzono timestamptz not null default now());
  create table public.trasy_mapa (log_id uuid primary key references public.training_logs(id) on delete cascade, athlete_id uuid not null references public.athletes(id) on delete cascade, linia text not null,
    wersja smallint not null default 1, utworzono timestamptz not null default now());
  ${czytaj('supabase/schema/funkcje/trasy_mapa_tylko_ze_zgoda.sql').trim()};
  ${czytaj('supabase/schema/funkcje/trasy_mapa.trasy_mapa_tylko_ze_zgoda.sql').trim()};
  ${czytaj('supabase/schema/funkcje/athletes_trasy_mapa_kasuj.sql').trim()};
  ${czytaj('supabase/schema/funkcje/athletes.athletes_trasy_mapa_kasuj.sql').trim()};
  create table public.spolecznosc_brawa (id bigint generated always as identity primary key, kto uuid not null references public.athletes(id) on delete cascade, komu uuid not null references public.athletes(id) on delete cascade,
    klucz text not null, utworzono timestamptz not null default now(), constraint spolecznosc_brawa_raz unique (kto, klucz), constraint spolecznosc_brawa_nie_sobie check (kto <> komu));
  create table public.blokady (blokujacy_id uuid not null, zablokowany_id uuid not null);
  create table public.notifications (id uuid primary key default gen_random_uuid(), athlete_id uuid, from_athlete_id uuid, type text, message text, read boolean, created_at timestamptz not null default now(), klucz text);
  create unique index notifications_brawa_klucz on public.notifications (athlete_id, klucz) where type = 'brawa';
  ${['spolecznosc_zablokowani', 'spolecznosc_imie', 'spolecznosc_zdarzenie', 'spolecznosc_brawa_powiadom', 'spolecznosc_brawo'].map((f) => czytaj('supabase/schema/funkcje/' + f + '.sql').trim() + ';').join('\n  ')}
  create table public.intervals_activities (id uuid primary key default gen_random_uuid(), athlete_id uuid, intervals_activity_id text, linked_training_log_id uuid, unique (athlete_id, intervals_activity_id));
  create table public.akcja_bieg_uczestnicy (id uuid primary key default gen_random_uuid(), konto_id uuid, wynik_log_id uuid references public.training_logs(id) on delete set null);
  create table public.akcja_biegi (id uuid primary key);
  create table public.akcja_bieg_treningi_po_koncu (log_id uuid not null references public.training_logs(id) on delete cascade, bieg_id uuid not null references public.akcja_biegi(id) on delete cascade, zmieniono_at timestamptz not null default now(), primary key (log_id, bieg_id));
  ${cron ? CRON : ''}
  ${czytaj('supabase/schema/funkcje/is_run_type.sql').trim()};
  ${czytaj('supabase/schema/funkcje/forma_czas_s.sql').trim()};
  insert into public.athletes (id, user_id, created_at) select ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid, ('00000000-0000-4000-8000-' || lpad((100000 + i)::text, 12, '0'))::uuid,
    '2026-01-01'::timestamptz + i * interval '1 minute' from generate_series(1, 400) i;`;
/* Przedwczoraj w Warszawie, minuta dnia jako chwila. */
const chwila = (minuta) => `(date_trunc('day', now() - interval '2 days', 'Europe/Warsaw') + ${minuta} * interval '1 minute')`;
const wiersz = (n, id, o) => `insert into public.training_logs (id, athlete_id, training_type, distance_km, duration, heart_rate, comment, feel, logged_at, created_at, source, external_source, external_id) values
  ('${id}', '${konto(n)}', '${o.typ || 'Spokojny'}', ${o.km || 5}, ${o.czas === null ? 'null' : `'${o.czas || '30:00'}'`}, ${o.tetno || 'null'}, ${o.opis ? `'${o.opis}'` : 'null'}, 'good',
   ${chwila(o.start === undefined ? 720 : o.start)}, ${chwila(o.zapis)}, '${o.zrodlo || 'manual'}', '${o.zewn || 'app'}', '${o.nr || id}');`;
const zegarek = (n, id, start, zapis, o = {}) => wiersz(n, id, { zrodlo: 'intervals', zewn: 'intervals', tetno: 140, start, zapis, ...o });
const blad = (fn) => { try { fn(); return ''; } catch (e) { return e.message; } };
const nowaBaza = (sql = '', o) => { const pg = uruchom(); pg.sql(schemat(o) + sql); return pg; };
const odWczoraj = `update public.powtorki_ustawienia set od = now() - interval '10 days';\n`;

module.exports = { jest, KORZEN, czytaj, MIG, WYC, TEST_SQL, TEST_SH, kod, bezTx, konto, user, jako, schemat, chwila, wiersz, zegarek, blad, nowaBaza, odWczoraj };
