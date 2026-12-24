/* Atrapa bazy do testów Privacy Shield na lokalnym PostgreSQL. WYŁĄCZNIE dane sztuczne.
   Jak najwięcej bierze z repo zamiast z pamięci: delete_my_account, akcja_km_okna, akcja_typ_liczy i is_run_type to zrzuty z bazy (supabase/schema/funkcje),
   zgody to prawdziwa migracja 20261280. Tabele, których dotyka delete_my_account, powstają z jej własnej treści (nazwa i kolumny z każdego DELETE i UPDATE),
   więc gdy funkcja w zrzucie się zmieni, atrapa zmieni się razem z nią. Tabele pod testy mają kolumny i ograniczenia przepisane z migracji. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const bezTransakcji = (sql) => sql.split('\n').filter((l) => !/^(begin|commit);$/.test(l) && !/^notify pgrst/.test(l)).join('\n');

const KONTA = { a: '00000000-0000-4000-8000-0000000000a1', b: '00000000-0000-4000-8000-0000000000b1', trener: '00000000-0000-4000-8000-0000000000c1', trener2: '00000000-0000-4000-8000-0000000000c2' };
const ZAWODNICY = { a: '00000000-0000-4000-8000-0000000000a2', b: '00000000-0000-4000-8000-0000000000b2' };

const PODSTAWA = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key, email text, phone text, raw_user_meta_data jsonb, banned_until timestamptz, updated_at timestamptz);
create function auth.uid() returns uuid language sql stable as $f$ select nullif(current_setting('request.jwt.claims', true)::json ->> 'sub', '')::uuid; $f$;
grant usage on schema auth to authenticated, service_role;
create table public.coaches (id uuid primary key);
create table public.athletes (id uuid primary key default gen_random_uuid(), user_id uuid, coach_id uuid, full_name text, created_at timestamptz not null default now());
alter table public.athletes enable row level security;
create policy athletes_read_own on public.athletes for select using (user_id = auth.uid());
create policy athletes_read_by_coach on public.athletes for select to authenticated using (coach_id = auth.uid());
grant select, update on public.athletes to authenticated;
create table public.training_logs (id uuid primary key default gen_random_uuid(), athlete_id uuid not null references public.athletes(id), distance_km numeric, logged_at timestamptz not null default now(),
  training_type text, external_type text, source text, avg_hr integer);
create table public.wellness (athlete_id uuid not null references public.athletes(id), date date not null, resting_hr integer, hrv integer, sleep_secs integer, readiness integer, primary key (athlete_id, date));
alter table public.wellness enable row level security;
grant select on public.wellness to authenticated;
create policy wellness_coach on public.wellness for select to authenticated using (athlete_id in (select athletes.id from public.athletes where athletes.coach_id = auth.uid()));
create policy wellness_own on public.wellness for select to authenticated using (athlete_id in (select athletes.id from public.athletes where athletes.user_id = auth.uid()));
create table public.injuries (id uuid primary key default gen_random_uuid(), athlete_id uuid not null references public.athletes(id), poziom integer, miejsce text, created_at timestamptz not null default now(), resolved_at timestamptz);
alter table public.injuries enable row level security;
grant select, insert, update on public.injuries to authenticated;
create policy injuries_trener_select on public.injuries for select to authenticated using (athlete_id in (select athletes.id from public.athletes where athletes.coach_id = auth.uid()));
create policy injuries_wlasne_select on public.injuries for select to authenticated using (athlete_id in (select athletes.id from public.athletes where athletes.user_id = auth.uid()));
create table public.akcje (id uuid primary key default gen_random_uuid(), slug text not null unique, start date not null, koniec date, cel_km numeric not null default 12500,
  cap_km_doba numeric not null default 100, cap_km_doba_wyprawa integer not null default 300, wystartowala_at timestamptz, wyprawa_athlete_ids uuid[], testowa boolean not null default false, konta_testowe uuid[]);
create table public.akcja_biegi (id uuid primary key default gen_random_uuid(), nazwa text);
create table public.akcja_bieg_uczestnicy (
  id uuid primary key default gen_random_uuid(), bieg_id uuid not null references public.akcja_biegi(id) on delete cascade, konto_id uuid not null references public.athletes(id) on delete cascade,
  rodzaj text not null check (rodzaj in ('ja', 'dziecko')),
  imie text not null constraint akcja_bieg_jedno_imie check (char_length(imie) between 2 and 20 and imie ~ '^[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+(-[A-Za-zÀ-ÖØ-öø-ÿĀ-ſ]+)?$'),
  zgoda_imie boolean not null default false, numer integer not null check (numer > 0), dystans_km integer, oswiadczenie_rodzica_at timestamptz, zgoda_email boolean not null default false,
  ukonczony_at timestamptz, odznaka text not null default 'brak', wycofany_at timestamptz, ranking_zgoda_at timestamptz,
  constraint akcja_bieg_ranking_tylko_ja check (ranking_zgoda_at is null or rodzaj = 'ja'),
  constraint akcja_bieg_uczestnik_rodzaj check ((rodzaj = 'ja' and dystans_km is not null and oswiadczenie_rodzica_at is null) or (rodzaj = 'dziecko' and dystans_km is null and oswiadczenie_rodzica_at is not null)),
  constraint akcja_bieg_numer unique (bieg_id, numer));
create table public.akcja_bieg_maile (id uuid primary key default gen_random_uuid(), bieg_id uuid not null references public.akcja_biegi(id) on delete cascade, konto_id uuid not null references public.athletes(id) on delete cascade, rodzaj text not null default 'przypomnienie');
create table public.akcja_bieg_zgody (bieg_id uuid not null references public.akcja_biegi(id) on delete cascade, konto_id uuid not null references public.athletes(id) on delete cascade, zgoda_email boolean not null default false, token uuid not null default gen_random_uuid(), primary key (bieg_id, konto_id));
create table public.wpisy_zdjecia_log (id bigint generated always as identity primary key, athlete_id uuid, kiedy timestamptz not null default now(), wynik text not null default 'zatwierdzone');
create table public.client_errors (id bigint generated always as identity primary key, user_id uuid, created_at timestamptz not null default now(), tresc text);
create table public.notifications (id bigint generated always as identity primary key, athlete_id uuid, created_at timestamptz not null default now(), type text);
`;

/* Tabele z treści delete_my_account: każda z kolumnami, których funkcja używa. Istniejących nie rusza (create table if not exists). */
function tabeleZFunkcji(def) {
  const tabele = new Map(), dodaj = (t, k, typ) => { if (!tabele.has(t)) tabele.set(t, new Map()); if (!tabele.get(t).has(k)) tabele.get(t).set(k, typ); };
  for (const m of def.matchAll(/DELETE FROM (public|auth)\.(\w+)\s+WHERE([^;]+);/g)) {
    for (const k of m[3].matchAll(/(\w+)\s*=\s*(v_uid::text|v_uid|v_athlete_id|v_email)/g)) dodaj(m[1] + '.' + m[2], k[1], k[2] === 'v_uid::text' || k[2] === 'v_email' ? 'text' : 'uuid');
  }
  for (const m of def.matchAll(/UPDATE (public|auth)\.(\w+) SET([\s\S]*?)WHERE\s+(\w+)\s*=\s*(v_uid|v_athlete_id);/g)) {
    dodaj(m[1] + '.' + m[2], m[4], 'uuid');
    for (const k of m[3].matchAll(/(\w+)\s*=\s*(NULL|false|true|now\(\)|'[^']*'(?:::\w+)?(?:\s*\|\|[^,\n]+)?)/g)) {
      const w = k[2], typ = /^(false|true)$/.test(w) ? 'boolean' : /^now\(\)$|::timestamptz$/.test(w) ? 'timestamptz' : /::jsonb$/.test(w) ? 'jsonb' : 'text';
      dodaj(m[1] + '.' + m[2], k[1], typ);
    }
  }
  for (const m of def.matchAll(/INSERT INTO (public)\.(\w+) \(([^)]+)\) VALUES \(([^)]+)\)/g)) m[3].split(',').forEach((k, i) => dodaj(m[1] + '.' + m[2], k.trim(), /now\(/.test(m[4].split(',')[i]) ? 'timestamptz' : 'uuid'));
  let sql = '';
  for (const [t, kol] of tabele) {
    sql += `create table if not exists ${t} (${[...kol].map(([k, typ]) => k + ' ' + typ).join(', ')});\n`;
    for (const [k, typ] of kol) sql += `alter table ${t} add column if not exists ${k} ${typ};\n`;
  }
  return sql;
}

/** Cała atrapa jako jeden skrypt SQL. o.spolecznosc: tabele z tools/usuwanie-spolecznosc-atrapa.sql nie są tu potrzebne, bo 20261290 ma własny test. */
function atrapa() {
  const def = czytaj('supabase/schema/funkcje/delete_my_account.sql');
  return [
    PODSTAWA,
    tabeleZFunkcji(def),
    bezTransakcji(czytaj('supabase/migrations/20261280_zgody_minimalne.sql')),
    czytaj('supabase/schema/funkcje/is_run_type.sql') + ';',
    czytaj('supabase/schema/funkcje/akcja_typ_liczy.sql') + ';',
    czytaj('supabase/schema/funkcje/akcja_km_okna.sql') + ';',
    'revoke all on function public.akcja_km_okna(uuid, date, date, uuid[]) from public; grant execute on function public.akcja_km_okna(uuid, date, date, uuid[]) to authenticated, service_role;',
    def + ';',
    'revoke all on function public.delete_my_account() from public; grant execute on function public.delete_my_account() to authenticated;',
    `insert into auth.users (id, email) values ('${KONTA.a}', 'a@atrapa.invalid'), ('${KONTA.b}', 'b@atrapa.invalid'), ('${KONTA.trener}', 'c@atrapa.invalid'), ('${KONTA.trener2}', 'd@atrapa.invalid');`,
    `insert into public.coaches (id) values ('${KONTA.trener}'), ('${KONTA.trener2}');`,
    `insert into public.athletes (id, user_id, coach_id, full_name, created_at) values ('${ZAWODNICY.a}', '${KONTA.a}', '${KONTA.trener}', 'Atrapa A', now() - interval '2 days'), ('${ZAWODNICY.b}', '${KONTA.b}', '${KONTA.trener}', 'Atrapa B', now() - interval '1 day');`,
  ].join('\n');
}

/** Polecenie jako zalogowane konto (rola authenticated z sub w tokenie), w tej samej sesji co reszta skryptu. */
const jako = (konto, sql) => `set "request.jwt.claims" = '{"sub":"${konto}","role":"authenticated"}'; set role authenticated;\n${sql}\nreset role; set "request.jwt.claims" = '';`;

module.exports = { atrapa, jako, bezTransakcji, czytaj, KONTA, ZAWODNICY, tabeleZFunkcji };
