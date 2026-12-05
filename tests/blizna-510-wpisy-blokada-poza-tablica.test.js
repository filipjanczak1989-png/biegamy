// Blizna #510 (5.12.2026) — migracja 20261252 (Wpisy C3): blokada w obie strony poza tablicą (obserwowanie, znajomości, rozmowy znajomych, komentarze, pojedynki, profil, powiadomienia),
// z wyjątkiem pary trener-zawodnik. Skutki w bazie sprawdza tools/wpisy-c3-test.sh (transakcja wycofana, ręcznie). Tu: treść migracji i wycofania oraz zasady, których nie wolno
// złamać (czat trenera i athletes nietknięte, nic dla anon, istniejące pola tylko dopisywane). Test czyta wyłącznie pliki z katalogu roboczego (bez git i bez refów: CI klonuje płytko).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261252_blokada_poza_tablica.sql'), WYC = czytaj('supabase/migrations/20261252_WYCOFANIE_blokada_poza_tablica.sql');
const TSQL = czytaj('tools/wpisy-c3-test.sql'), TPRZED = czytaj('tools/wpisy-c3-test-przed.sql'), TSH = czytaj('tools/wpisy-c3-test.sh');
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
const NAZWY = ['obserwujacy_liczba', 'powiadomienie_relacja', 'uzytkownik_zablokuj', 'spolecznosc_brawa_powiadom', 'wpisy_osoby'];
const WIDOKI = ['public_athletes', 'public_training_logs'];
const kod = (s) => s.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const funkcja = (tekst, nazwa) => { const i = tekst.indexOf('CREATE OR REPLACE FUNCTION public.' + nazwa + '('), k = tekst.indexOf('$function$;', tekst.indexOf('$function$\n', i)); assert.ok(i >= 0 && k > i, 'brak ' + nazwa); return tekst.slice(i, k + '$function$'.length); };
const stare = Object.fromEntries(NAZWY.map((n) => [n, funkcja(WYC, n)])), nowe = Object.fromEntries(NAZWY.map((n) => [n, funkcja(MIG, n)]));
const widok = (tekst, nazwa) => { const a = 'create or replace view public.' + nazwa + ' as\n', i = tekst.indexOf(a); assert.ok(i >= 0, 'brak widoku ' + nazwa); return tekst.slice(i + a.length, tekst.indexOf(';\n', i)); };
const POLITYKI = ['blok_follows_insert', 'blok_follows_select', 'blok_friendships_insert', 'blok_friendships_update', 'blok_friendships_select', 'blok_peer_messages_insert', 'blok_peer_messages_select',
  'blok_peer_messages_update', 'blok_log_comments_insert', 'blok_log_comments_select', 'blok_duels_insert', 'blok_duels_update', 'blok_duels_select'];
const H = '((select public.kontakt_zablokowani_moje())::uuid[])';

test('(1) skróty: wycofanie zawiera zrzuty sprzed C3 (5 funkcji, 2 widoki), których md5 zgadza się ze skrótami w migracji; migracja odmawia nieznanej wersji', () => {
  const skrotyF = [...MIG.matchAll(/\('public\.([a-z_]+)\(([^)]*)\)', '([0-9a-f]{32})'\)/g)];
  assert.equal(skrotyF.length, 5, 'pięć funkcji w kontroli migracji');
  for (const n of NAZWY) {
    const s = skrotyF.find((m) => m[1] === n); assert.ok(s, n);
    assert.equal(md5(stare[n] + '\n'), s[3], 'zrzut ' + n + ' w wycofaniu ma inny skrót niż w migracji');
    assert.ok(WYC.includes("'" + s[3] + "'"), 'skrót ' + n + ' w asercji wycofania');
  }
  const skrotyW = [...MIG.matchAll(/\('public\.(public_[a-z_]+)', '([0-9a-f]{32})'\)/g)];
  assert.equal(skrotyW.length, 2, 'dwa widoki w kontroli migracji');
  for (const v of WIDOKI) {
    const s = skrotyW.find((m) => m[1] === v); assert.ok(s, v);
    assert.equal(md5(widok(WYC, v) + ';'), s[2], 'zrzut widoku ' + v + ' w wycofaniu ma inny skrót niż w migracji');
    assert.ok(WYC.includes("'" + s[2] + "'"), 'skrót widoku ' + v + ' w asercji wycofania');
  }
  assert.match(MIG, /w nieznanej wersji \(md5 %\): nic nie zmienione/); assert.match(MIG, /widok % w nieznanej wersji/);
  assert.match(MIG, /brak istniejącej polityki %\.%: nic nie zmienione/);
});

test('(2) istniejące pola i warunki tylko dopisywane: każdy literał starej definicji funkcji występuje w nowej co najmniej tyle razy; stare widoki są prefiksem nowych', () => {
  for (const n of NAZWY) {
    const lit = (t) => { const m = new Map(); for (const x of t.replace(/--[^\n]*/g, '').matchAll(/'([^'\n]{1,80})'/g)) m.set(x[1], (m.get(x[1]) || 0) + 1); return m; };
    const a = lit(stare[n]), b = lit(nowe[n]);
    for (const [k, v] of a) assert.ok((b.get(k) || 0) >= v, n + ': zniknął literał ' + k);
  }
  for (const v of WIDOKI) { const s = widok(WYC, v), n = widok(MIG, v); assert.ok(n.startsWith(s + ' AND NOT ('), v + ': nowy widok = stary + dodatkowy warunek'); assert.doesNotMatch(n, /\bOR\b/); }
});

test('(3) 13 polityk RESTRICTIVE tylko dla zalogowanych, na właściwych tabelach, z blokadami liczonymi raz (initplan), bez ruszania czatu trenera, athletes ani istniejących polityk', () => {
  const k = kod(MIG);
  const polityki = [...k.matchAll(/create policy (\w+) on public\.(\w+) as restrictive for (\w+) to authenticated/g)];
  assert.deepEqual(polityki.map((m) => m[1]), POLITYKI);
  assert.deepEqual([...new Set(polityki.map((m) => m[2]))].sort(), ['duels', 'follows', 'friendships', 'log_comments', 'peer_messages']);
  assert.equal((k.match(/create policy /g) || []).length, 13);
  assert.equal((k.match(/drop policy if exists blok_/g) || []).length, 13, 'migracja ponawialna');
  assert.doesNotMatch(k, /(alter|drop) policy (?!if exists blok_)/); assert.doesNotMatch(k, /create policy \w+ on public\.(messages|prosby_trenera|athletes|coaches)\b/);
  assert.doesNotMatch(k, /create policy[^;]*\bto (anon|public)\b/);
  for (const [, nazwa] of polityki) {
    const blok = k.slice(k.indexOf('create policy ' + nazwa + ' '), k.indexOf(';', k.indexOf('create policy ' + nazwa + ' ')));
    assert.ok(blok.includes(H) || nazwa === 'blok_log_comments_insert', nazwa + ': blokady z initplanu');
  }
  const wiersze = (nazwa) => k.slice(k.indexOf('create policy ' + nazwa + ' '), k.indexOf(';', k.indexOf('create policy ' + nazwa + ' ')));
  assert.match(wiersze('blok_follows_insert'), /with check \(not \(follower_id = any \(.*\) or following_id = any/s);
  assert.match(wiersze('blok_peer_messages_insert'), /not \(from_id = any \(.*\) or to_id = any/s);
  assert.match(wiersze('blok_log_comments_insert'), /with check \(not public\.kontakt_log_zablokowany\(log_id\)\)/);
  assert.match(wiersze('blok_duels_update'), /using \(.*\)\s+with check \(/s);
  assert.match(wiersze('blok_friendships_update'), /using \(.*\)\s+with check \(/s);
});

test('(4) pomocniki: wyjątek trener-zawodnik w obie strony, token zalogowanego, wszystkie security definer z pustym search_path, EXECUTE tylko dla zalogowanych (pomocnik wewnętrzny bez)', () => {
  const k = kod(MIG);
  const p = k.slice(k.indexOf('function public.kontakt_zablokowani(p_ja uuid)'), k.indexOf('function public.kontakt_zablokowani_moje()'));
  assert.match(p, /m\.coach_id is not null and m\.coach_id = o\.user_id/); assert.match(p, /o\.coach_id is not null and o\.coach_id = m\.user_id/); assert.match(p, /where not exists/); assert.match(p, /join public\.athletes o on o\.id = x\.id\n/);
  assert.ok(k.includes(`'search_path=""' = any (coalesce(p.proconfig, array[]::text[]))`), 'kontrola pustego search_path w migracji');
  assert.equal(k.split(`if has_function_privilege('anon', f, 'EXECUTE') then raise exception 'wpisy C3: anon wykonuje %', f; end if;`).length - 1, 2, 'kontrola anona w migracji: pomocniki i przepisane funkcje');
  assert.ok(k.includes(`p.permissive = 'RESTRICTIVE' and p.roles = array['authenticated']::name[]`), 'kontrola ról polityk w migracji');
  assert.match(p, /b\.blokujacy_id = p_ja\s+union\s+select b\.blokujacy_id from public\.blokady b where b\.zablokowany_id = p_ja/);
  assert.match(k, /public\.kontakt_zablokowani\(\(select a\.id from public\.athletes a where a\.user_id = \(select auth\.uid\(\)\) order by a\.created_at limit 1\)\)/);
  assert.match(k, /select coalesce\(\(select l\.athlete_id = any \(public\.kontakt_zablokowani_moje\(\)\) from public\.training_logs l where l\.id = p_log\), false\)/);
  assert.equal((k.match(/security definer\s+set search_path = ''/g) || []).length, 3);
  for (const f of ['kontakt_zablokowani(uuid)', 'kontakt_zablokowani_moje()', 'kontakt_log_zablokowany(uuid)']) assert.ok(k.includes('revoke all on function public.' + f + ' from public, anon, authenticated;'), f);
  assert.ok(k.includes('execute on function public.kontakt_zablokowani_moje() to authenticated;') && k.includes('execute on function public.kontakt_log_zablokowany(uuid) to authenticated;'));
  assert.doesNotMatch(k, /execute on function public\.kontakt_zablokowani\(uuid\)/);
  assert.doesNotMatch(k, /\bto (anon|public)\b/);
});

test('(5) widoki: filtr blokad tylko dopisany, liczony raz na zapytanie, tryb uprawnień bez zmian; funkcje: powiadomienia, licznik, brawa, profil, blokowanie', () => {
  for (const v of WIDOKI) assert.ok(widok(MIG, v).endsWith('AND NOT (' + (v === 'public_athletes' ? 'id' : 'athlete_id') + ' = ANY ((SELECT public.kontakt_zablokowani_moje())::uuid[]))'), v);
  assert.match(MIG, /security_invoker=on' = any/); assert.match(MIG, /has_table_privilege\('anon', f, 'SELECT'\)/);
  assert.match(nowe.powiadomienie_relacja, /ja\.user_id = \(select auth\.uid\(\)\)\)\n    and not \(p_do = any \(public\.kontakt_zablokowani\(p_od\)\)\)[^\n]*\n    and case p_typ/);
  assert.match(nowe.obserwujacy_liczba, /and not \(a\.id = any \(\(\(select public\.kontakt_zablokowani_moje\(\)\)::uuid\[\]\)\)\)/); assert.match(nowe.obserwujacy_liczba, /and not \(f\.follower_id = any \(\(\(select public\.kontakt_zablokowani_moje\(\)\)::uuid\[\]\)\)\)/);
  const b = nowe.spolecznosc_brawa_powiadom;
  assert.match(b, /v_zab := public\.spolecznosc_zablokowani\(p_komu\);/); assert.equal((b.match(/and not \(b\.kto = any \(v_zab\)\)/g) || []).length, 2);
  const o = nowe.wpisy_osoby;
  assert.match(o, /v_kz := public\.kontakt_zablokowani\(v_ja\);/); assert.match(o, /\(v_cel_id = any \(v_kz\) or/); assert.match(o, /not \(b\.kto = any \(v_zab\)\)/);
  const z = nowe.uzytkownik_zablokuj;
  const blok = z.slice(z.indexOf('if p_athlete_id = any (public.kontakt_zablokowani(v_ath)) then'), z.indexOf('return n > 0;'));
  assert.match(blok, /delete from public\.follows f where \(f\.follower_id = v_ath and f\.following_id = p_athlete_id\) or \(f\.follower_id = p_athlete_id and f\.following_id = v_ath\);/);
  assert.match(blok, /delete from public\.friendships z where \(z\.requester_id = v_ath and z\.addressee_id = p_athlete_id\) or \(z\.requester_id = p_athlete_id and z\.addressee_id = v_ath\);/);
  assert.doesNotMatch(blok, /peer_messages|duels|blokady|messages/);
  assert.ok(z.indexOf('get diagnostics n = row_count;') < z.indexOf('if p_athlete_id = any'), 'wynik funkcji liczony przed sprzątaniem');
});

test('(6) zasada zapisana w komentarzu migracji: wyjątek trenera obejmuje kontakt i relacje, tablica Społeczności zostaje jak w C2; czat trenera i athletes nietknięte', () => {
  assert.match(MIG, /para trener-zawodnik \(athletes\.coach_id jednej strony = user_id drugiej\) zostaje, bo to relacja zawodowa; tablica Społeczności NATOMIAST zostaje jak w C2/);
  assert.match(MIG, /Czat trener-zawodnik \(messages, user_has_msg_access, prosby_trenera, rozpatrz_prosbe\) i tabela athletes bez zmian/);
  const k = kod(MIG);
  assert.doesNotMatch(k, /user_has_msg_access|rozpatrz_prosbe|prosby_trenera|public\.messages|alter table|create table|drop table|update public\.athletes/);
  assert.doesNotMatch(k, /create or replace function public\.spolecznosc_(tablica|dzis|zdarzenie|brawo|brawa_osoby)\(/i);
});

test('(7) wycofanie: kasuje 13 polityk, przywraca widoki i 5 funkcji ze skrótami, kasuje pomocniki; polecenie z kodem wyjścia w obu nagłówkach', () => {
  const w = kod(WYC);
  for (const p of POLITYKI) assert.ok(w.includes('drop policy if exists ' + p + ' on public.'), p);
  for (const v of WIDOKI) assert.ok(w.includes('create or replace view public.' + v + ' as\n'), v);
  for (const f of ['kontakt_log_zablokowany(uuid)', 'kontakt_zablokowani_moje()', 'kontakt_zablokowani(uuid)']) assert.ok(w.includes('drop function if exists public.' + f + ';'), f);
  assert.ok(w.indexOf('drop policy if exists blok_follows_insert') < w.indexOf('create or replace view public.public_athletes') && w.indexOf('create or replace view public.public_training_logs') < w.indexOf('drop function if exists public.kontakt_log_zablokowany'), 'polityki i widoki przed pomocnikami');
  assert.match(w, /nie wróciła do poprzedniej treści/); assert.match(w, /widok % nie wrócił do poprzedniej treści/); assert.doesNotMatch(w.replace(/CREATE OR REPLACE FUNCTION[\s\S]*?\$function\$;/g, ''), /cascade|drop table|delete from/i);
  assert.ok(MIG.includes('; echo "kod: $?"') && WYC.includes('; echo "kod: $?"') && MIG.includes('20261252_WYCOFANIE_blokada_poza_tablica.sql'));
});

test('(8) test bazy i runner: grupy asercji, warianty z migracją i z wycofaniem, podmiana pliku migracji, bez refów gita; w repo brak UUID i e-maili', () => {
  for (const id of ['FAIL 0', 'R0:', 'R0d:', 'R1:', 'B1:', 'B2:', 'K1:', 'K6:', 'H1:', 'H5:', 'F1 ', 'P1 ', 'P2 ', 'M1 ', 'M2 ', 'C1 ', 'C2 ', 'D1 ', 'D2 ', 'D3 ', 'N1 ', 'V1 ', 'V2 ', 'L1 ', 'W1 ', 'T1:', 'T10:', 'N2 ', 'N3:', 'BR1:', 'BR3:', 'Z1 ', 'Z5 ', 'Z13:', 'Z15:', 'Z17:', 'U1:', 'U3:', 'U4:', 'AN1:', 'AN4:', 'AN6:', 'AN8:']) assert.ok(TSQL.includes(id), id);
  assert.match(TSQL, /TESTY WPISOW C3 ZIELONE: ' \|\| current_setting\('test\.n'\)/);
  assert.match(TPRZED, /create temp table _c3_przed/); assert.match(TPRZED, /delete from public\.zgloszenia; delete from public\.wpisy; delete from public\.blokady;/);
  assert.match(TSH, /WC3_Z_MIGRACJA/); assert.match(TSH, /WC3_Z_WYCOFANIEM/); assert.match(TSH, /WC3_MIGRACJA_PLIK/); assert.match(TSH, /echo 'rollback;'/);
  assert.ok(TSH.indexOf('wpisy-c3-test-przed.sql') < TSH.indexOf('WC3_Z_MIGRACJA:-0') && TSH.indexOf('WC3_Z_MIGRACJA:-0') < TSH.indexOf('tools/wpisy-c3-test.sql'), 'kolejność: przed → migracja → test');
  for (const [nazwa, tresc] of [['migracja', MIG], ['wycofanie', WYC], ['test sql', TSQL], ['test przed', TPRZED], ['runner', TSH]]) {
    assert.doesNotMatch(tresc, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'UUID w pliku: ' + nazwa);
    assert.doesNotMatch(tresc, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'e-mail w pliku: ' + nazwa);
  }
  assert.doesNotMatch(TSH + TSQL + TPRZED + MIG, /origin\/main|git /, 'narzędzia testu nie zależą od refów ani od git');
});
