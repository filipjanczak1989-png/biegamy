// Blizna #423 (30.11.2026) — E1 przebudowy Społeczności: migracja 20261234 (spolecznosc_tablica + reguła odznak także w kaflu spolecznosc_dzis).
// Test po skutku na bazie to tools/spolecznosc-tablica-test.sh (wycofana transakcja, SPT_Z_MIGRACJA=1 przed wdrożeniem). Ten test pilnuje TEKSTU
// migracji, żeby reguły prywatności z decyzji Filipa 30.11 nie zniknęły przy następnej podmianie funkcji:
//   * tylko profile publiczne (na żywo), bez własnych; pierwsze imię przez pomocnik; zapis i ukończenie biegu tylko 'ja' ze zgodą na imię, bez
//     wycofanych, szkiców i akcji testowych; bez czasu, numeru, kwot, nazwiska, linków, imienia z zapisu i wpisów organizatora;
//   * odznaki bez 'akcja-sponsor' (pieniądze, na stałe) i 'pionier_biegamy' — w tablicy I w kaflu (jedna reguła, spolecznosc_odznaka_jawna);
//   * kafel w migracji = kafel z bazy 30.11 (= ciało 20261228) + jedna linia; wycofanie przywraca go co do znaku (md5 sprawdzane w SQL);
//   * uprawnienia: tablica tylko authenticated, pomocniki dla nikogo z przeglądarki.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261234_spolecznosc_tablica.sql');
const WYC = czytaj('supabase/migrations/20261234_WYCOFANIE_spolecznosc_tablica.sql');
const K1 = czytaj('supabase/migrations/20261228_spolecznosc_dzis.sql');
const TEST_SQL = czytaj('tools/spolecznosc-tablica-test.sql');
const RUNNER = czytaj('tools/spolecznosc-tablica-test.sh');
const R = 'rev' + 'oke all on function public.', G = 'gr' + 'ant execute on function public.';
const cialo = (tekst, nazwa) => {
  const i = tekst.indexOf('create or replace function public.' + nazwa + '(');
  assert.ok(i >= 0, 'brak funkcji ' + nazwa);
  const j = tekst.indexOf('$fn$;', i); assert.ok(j > i, 'brak końca ' + nazwa);
  return tekst.slice(i, j);
};
const TABLICA = cialo(MIG, 'spolecznosc_tablica');
const kafel = (tekst) => {
  const i = tekst.indexOf('CREATE OR REPLACE FUNCTION public.spolecznosc_dzis()\n'), j = tekst.indexOf('\n$function$;', i);
  assert.ok(i >= 0 && j > i, 'kafel w pliku'); return tekst.slice(i, j + '\n$function$'.length);
};

test('(1) tablica: SECURITY DEFINER, STABLE, pusty search_path; EXECUTE tylko authenticated; pomocniki zamknięte', () => {
  assert.match(TABLICA, /\nreturns jsonb\nlanguage plpgsql stable security definer\nset search_path = ''\nas \$fn\$/);
  const SYG = 'spolecznosc_tablica(timestamptz, text, integer, text)';
  assert.ok(MIG.includes(R + SYG + ' from public, anon;\n' + G + SYG + ' to authenticated;\n'));
  for (const f of ['spolecznosc_odznaka_jawna(text)', 'spolecznosc_imie(text)']) {
    assert.ok(MIG.includes(R + f + ' from public, anon, authenticated;\n'), f + ': bez EXECUTE dla przeglądarki');
    assert.ok(!MIG.includes(G + f), f + ': nikt z przeglądarki');
  }
  assert.match(cialo(MIG, 'spolecznosc_odznaka_jawna'), /language sql immutable parallel safe\nset search_path = ''/);
  assert.match(cialo(MIG, 'spolecznosc_imie'), /language sql immutable parallel safe\nset search_path = ''/);
  assert.match(MIG, /if has_function_privilege\('anon', p, 'EXECUTE'\) then raise exception/, 'asercja w migracji: gość nie woła');
});

test('(2) reguła odznak: sponsor i Pionier nigdy — w tablicy i w kaflu', () => {
  assert.match(cialo(MIG, 'spolecznosc_odznaka_jawna'), /\n {2}select p_badge is not null and p_badge not in \('akcja-sponsor', 'pionier_biegamy'\)\n$/);
  assert.ok(TABLICA.includes("       and public.spolecznosc_odznaka_jawna(ac.badge_id)\n       and ac.badge_id not like 'bieg-%'\n"), 'tablica: reguła + bez odznak biegu');
  const nowy = kafel(MIG), stary = kafel(WYC);
  const KOTWICA = "       and ac.earned_at <= now()\n";
  assert.equal(nowy, stary.replace(KOTWICA, KOTWICA + '       and public.spolecznosc_odznaka_jawna(ac.badge_id)\n'), 'kafel w migracji = kafel sprzed migracji + jedna linia reguły');
  assert.notEqual(nowy, stary);
});

test('(3) wycofanie: kafel co do znaku jak w bazie 30.11 (= ciało 20261228), md5 w asercji; usuwa tablicę, pomocniki i indeksy po przywróceniu kafla', () => {
  const stary = kafel(WYC);
  const md5 = crypto.createHash('md5').update(stary + '\n').digest('hex');
  assert.ok(WYC.includes("if md5(pg_get_functiondef('public.spolecznosc_dzis()'::regprocedure)) <> '" + md5 + "' then"), 'md5 w wycofaniu = md5 przywracanego tekstu');
  const cialoBazy = stary.slice(stary.indexOf('AS $function$\n') + 14, stary.lastIndexOf('\n$function$'));
  const i = K1.indexOf('create or replace function public.spolecznosc_dzis()');
  const cialoK1 = K1.slice(K1.indexOf('as $fn$\n', i) + 8, K1.indexOf('\n$fn$;', i));
  assert.equal(cialoBazy, cialoK1, 'kafel z bazy 30.11 = kafel z 20261228');
  const D = 'dr' + 'op ';
  for (const s of [D + 'function if exists public.spolecznosc_tablica(timestamptz, text, integer, text);', D + 'function if exists public.spolecznosc_odznaka_jawna(text);',
                   D + 'function if exists public.spolecznosc_imie(text);', D + 'index if exists public.training_logs_logged_at_idx;', D + 'index if exists public.achievements_earned_at_idx;']) {
    assert.ok(WYC.includes(s), s);
    assert.ok(WYC.indexOf('CREATE OR REPLACE FUNCTION public.spolecznosc_dzis()') < WYC.indexOf(s), 'kafel wraca, zanim zniknie pomocnik, którego używa');
  }
  assert.match(WYC, /select komunikat from _spol_tablica_komunikat;\ncommit;\n$/);
});

test('(4) prywatność w tablicy: publiczni na żywo, bez własnych, zgoda i „ja” przy biegu, okno 7 dni, bez przyszłości i odpoczynku', () => {
  assert.ok(TABLICA.includes('     where a.is_public is true\n       and a.user_id is distinct from auth.uid()\n'));
  assert.ok(TABLICA.includes('public.spolecznosc_imie(a.full_name) as imie'));
  const bieg = "     where u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null\n       and b.status <> 'szkic' and ak.testowa is not true\n";
  assert.equal(TABLICA.split(bieg).length - 1, 2, 'zapis i ukończenie: te same warunki');
  assert.ok(TABLICA.includes("  v_od timestamptz := now() - interval '7 days';"));
  for (const w of ['l.logged_at > v_od and l.logged_at <= now()', 'u.utworzono > v_od and u.utworzono <= now()', 'u.ukonczony_at > v_od and u.ukonczony_at <= now()',
                   'ac.earned_at > v_od and ac.earned_at <= now()', 'f.created_at > v_od and f.created_at <= now()']) assert.ok(TABLICA.includes(w), w);
  assert.ok(TABLICA.includes("and lower(btrim(l.training_type)) <> 'odpoczynek'"));
  assert.ok(TABLICA.includes("               where f.following_id = v_ja and a.is_public is true\n"), '„dla Ciebie”: tylko publiczni');
  assert.ok(TABLICA.includes('  v_ile integer := least(50, greatest(1, coalesce(p_ile, 20)));'));
});

test('(5) tablica nie czyta pól, których nie pokazuje: czas, numer, kwoty, nazwisko, linki, imię z zapisu, wpisy organizatora, zawody', () => {
  const kod = TABLICA.replace(/--[^\n]*/g, '');
  for (const zakazane of [/\bwynik_s\b/, /\bnumer\b/, /\bpace\b/, /\bduration\b/, /heart|\bhr_/, /\bcomment\b/, /\bfeel\b/, /strava_link|external_id|avatar_url/, /kwota|stawka|wsparcie/,
                           /\bu\.imie\b/, /imie_zbiorki/, /akcja_bieg_wyniki_org/, /race_signups|races\b/, /elevation/, /email/]) {
    assert.doesNotMatch(kod, zakazane, 'tablica czyta ' + zakazane);
  }
  assert.doesNotMatch(MIG + WYC, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'bez UUID w migracji');
  assert.doesNotMatch(MIG.replace(/--[^\n]*/g, '').replace(/position\('@' in coalesce\((?:p_pelne|a\.full_name), ''\)\)/g, ''), /@/, 'bez adresów e-mail w migracji');
  assert.doesNotMatch(TABLICA, /slug\s*=\s*'/, 'żadnej akcji ani biegu z nazwy: nazwy tylko z bazy');
});

test('(6) kursor: kolejność i warunek strony na tym samym kluczu (czas, klucz C); dalej z ostatniego zdarzenia strony', () => {
  assert.equal(TABLICA.split('order by z.kiedy desc, z.klucz collate "C" desc').length - 1, 1);
  assert.ok(TABLICA.includes('order by s.kiedy desc, s.klucz collate "C" desc'));
  assert.ok(TABLICA.includes(`where p_przed is null or z.kiedy < p_przed or (z.kiedy = p_przed and z.klucz collate "C" < coalesce(p_przed_klucz, '') collate "C")`));
  assert.ok(TABLICA.includes('           limit v_ile + 1) s'));
  assert.ok(TABLICA.includes("    v_dalej := jsonb_build_object('kiedy', v_lista->(v_ile - 1)->'kiedy', 'klucz', v_lista->(v_ile - 1)->'klucz');\n    v_lista := v_lista - v_ile;"));
});

test('(7) migracja: stany i komunikat; test po skutku z flagami jak E1/T1, w wycofanej transakcji', () => {
  assert.match(MIG, /raise exception '20261234: brak spolecznosc_dzis\(\) — najpierw 20261228; nic nie zmienione';/);
  assert.match(MIG, /create temp table if not exists _spol_tablica_komunikat \(komunikat text\) on commit drop;/);
  assert.match(MIG, /select komunikat from _spol_tablica_komunikat;\ncommit;\n$/);
  assert.ok(MIG.includes('create index if not exists training_logs_logged_at_idx on public.training_logs (logged_at desc);'));
  assert.ok(MIG.includes('create index if not exists achievements_earned_at_idx on public.achievements (earned_at desc);'));
  assert.match(RUNNER, /SPT_Z_MIGRACJA/); assert.match(RUNNER, /SPT_Z_WYCOFANIEM/);
  assert.match(RUNNER, /echo 'begin isolation level repeatable read;'/); assert.match(RUNNER, /echo 'rollback;'/);
  for (const etykieta of ['FAIL 1d', 'FAIL 2d', 'FAIL 3c', 'FAIL 4a', 'FAIL 4b', 'FAIL 5a', 'FAIL 6b', 'FAIL 7b', 'FAIL 8k', 'FAIL 9a', 'FAIL 10b']) {
    assert.ok(TEST_SQL.includes("raise exception '" + etykieta), 'test po skutku: ' + etykieta);
  }
});
