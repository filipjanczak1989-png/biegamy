// Blizna #507 (4.12.2026) — migracja 20261251 (Wpisy C2): wpisy na tablicy Społeczności (klucz p:<id>), brawa dla wpisów, blokady w obie strony na całej tablicy,
// wpisy_osoby, wpis_usun, moje_blokady, wpis_zglos tylko z treningiem. Skutki w bazie sprawdza tools/wpisy-c2-test.sh (transakcja wycofana, ręcznie). Tu: treść migracji i
// wycofania oraz zasada „istniejące pola tylko dopisujemy”. Test czyta wyłącznie pliki z katalogu roboczego (bez git i bez refów: CI klonuje płytko).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261251_wpisy_tablica_i_blokady.sql'), WYC = czytaj('supabase/migrations/20261251_WYCOFANIE_wpisy_tablica_i_blokady.sql');
const TSQL = czytaj('tools/wpisy-c2-test.sql'), TPRZED = czytaj('tools/wpisy-c2-test-przed.sql'), TSH = czytaj('tools/wpisy-c2-test.sh');
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
const NAZWY = ['spolecznosc_zdarzenie', 'spolecznosc_brawo', 'spolecznosc_brawa_osoby', 'spolecznosc_tablica', 'spolecznosc_dzis', 'wpis_zglos'];
const kod = (s) => s.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const funkcja = (tekst, nazwa) => { const i = tekst.indexOf('CREATE OR REPLACE FUNCTION public.' + nazwa + '('), k = tekst.indexOf('$function$;', tekst.indexOf('$function$\n', i)); assert.ok(i >= 0 && k > i, 'brak ' + nazwa); return tekst.slice(i, k + '$function$'.length); };
const stare = Object.fromEntries(NAZWY.map((n) => [n, funkcja(WYC, n)])), nowe = Object.fromEntries(NAZWY.map((n) => [n, funkcja(MIG, n)]));

test('(1) skróty: wycofanie zawiera zrzuty sprzed C2, których md5 zgadza się ze skrótami w obu plikach; migracja odmawia nieznanej wersji', () => {
  const skroty = [...MIG.matchAll(/\('public\.([a-z_]+)\(([^)]*)\)', '([0-9a-f]{32})', '[^']+'\)/g)];
  assert.equal(skroty.length, 6, 'sześć funkcji w kontroli migracji');
  for (const n of NAZWY) {
    const s = skroty.find((m) => m[1] === n); assert.ok(s, n);
    assert.equal(md5(stare[n] + '\n'), s[3], 'zrzut ' + n + ' w wycofaniu ma inny skrót niż w migracji');
    assert.ok(WYC.includes("'" + s[3] + "'"), 'skrót ' + n + ' w asercji wycofania');
  }
  assert.match(MIG, /w nieznanej wersji \(md5 %\): nic nie zmienione/);
  assert.match(MIG, /brak tabel albo funkcji z paczki C1 \(20261250\)/);
});

test('(2) istniejące pola i warunki tylko dopisywane: każdy literał w pojedynczych apostrofach starej definicji występuje w nowej co najmniej tyle razy', () => {
  for (const n of NAZWY) {
    const lit = (t) => { const m = new Map(); for (const x of t.replace(/--[^\n]*/g, '').matchAll(/'([^'\n]{1,80})'/g)) m.set(x[1], (m.get(x[1]) || 0) + 1); return m; };
    const a = lit(stare[n]), b = lit(nowe[n]);
    for (const [k, v] of a) assert.ok((b.get(k) || 0) >= v, n + ': zniknął literał ' + k);
  }
});

test('(3) zdarzenie: klucz p:<uuid>; wpis tylko jawny, nieukryty, z ostatnich 7 dni, bez blokad; stare rodzaje też bez blokad', () => {
  const z = nowe.spolecznosc_zdarzenie;
  assert.match(z, /p_klucz !~ '\^\(\[tzup\]:/);
  assert.match(z, /v_zab := public\.spolecznosc_zablokowani\(v_ja\);/);
  const p = z.slice(z.indexOf("elsif v_rodzaj = 'p'"), z.indexOf('  else\n    begin\n      v_dzien'));
  assert.match(p, /from public\.wpisy w/); assert.match(p, /a\.is_public is true and w\.ukryty_at is null and not \(w\.athlete_id = any \(v_zab\)\)/); assert.match(p, /w\.created_at > v_od and w\.created_at <= now\(\)/);
  assert.match(p, /'rodzaj', 'wpis'/);
  assert.equal((z.match(/not \(\w+\.(athlete_id|konto_id) = any \(v_zab\)\)/g) || []).length, 4, 'cztery rodzaje zdarzeń (t, z/u, o, p) filtrowane blokadą');
});

test('(4) tablica: wpis jako zdarzenie p:<id> z treścią i zdjęciem null, blokady w osobach, braw, Dla Ciebie i tygodniu', () => {
  const t = nowe.spolecznosc_tablica;
  assert.match(t, /select 'wpis', 'p:' \|\| w\.id::text, w\.athlete_id, w\.created_at,\s+jsonb_build_object\('tresc', w\.tresc, 'zdjecie_sciezka', null::text\)/);
  assert.match(t, /where w\.ukryty_at is null and w\.created_at > v_od and w\.created_at <= now\(\)/);
  assert.match(t, /v_zab := public\.spolecznosc_zablokowani\(v_ja\);/);
  assert.equal((t.match(/not \(a\.id = any \(v_zab\)\)/g) || []).length, 4, 'osoby, obserwuje, tydzień ×2');
  assert.equal((t.match(/not \((b|b2)\.kto = any \(v_zab\)\)/g) || []).length, 3, 'brawa: licznik zdarzenia, licznik i osoba w Dla Ciebie');
  assert.ok(MIG.includes('on public.wpisy (created_at desc) where ukryty_at is null') && MIG.includes('on public.blokady (zablokowany_id)'));
});

test('(5) Dziś, brawo i lista braw: blokada w obie strony; limit, jedno brawo na osobę i powiadomienie bez zmian', () => {
  assert.match(nowe.spolecznosc_dzis, /and not \(a\.id = any \(public\.spolecznosc_zablokowani\(\(select me\.id from public\.athletes me where me\.user_id = auth\.uid\(\)/);
  assert.match(nowe.spolecznosc_brawo, /not \(b\.kto = any \(public\.spolecznosc_zablokowani\(v_ja\)\)\)/);
  assert.match(nowe.spolecznosc_brawo, />= 60 then/); assert.match(nowe.spolecznosc_brawo, /spolecznosc_brawa_powiadom\(v_komu, p_klucz, v_moje\)/); assert.match(nowe.spolecznosc_brawo, /on conflict \(kto, klucz\) do nothing/);
  assert.match(nowe.spolecznosc_brawa_osoby, /b\.komu = v_komu and not \(b\.kto = any \(public\.spolecznosc_zablokowani\(v_ja\)\)\)/);
});

test('(6) nowe RPC: security definer, pusty search_path, EXECUTE tylko zalogowani, pomocnik bez EXECUTE; kody błędów; uprawnienia widoczności', () => {
  const k = kod(MIG);
  for (const f of ['wpisy_osoby(uuid, integer, timestamptz)', 'wpis_usun(uuid)', 'moje_blokady()']) {
    assert.ok(k.includes('revoke all on function public.' + f + ' from public, anon, authenticated;'), 'odebranie ' + f);
    assert.ok(k.includes('execute on function public.' + f + ' to authenticated;'), 'nadanie zalogowanym ' + f);
  }
  assert.ok(k.includes('revoke all on function public.spolecznosc_zablokowani(uuid) from public, anon, authenticated;'));
  assert.doesNotMatch(k, /execute on function public\.spolecznosc_zablokowani/);
  assert.equal((k.match(/security definer\s+set search_path = ''/g) || []).length, 4);
  for (const c of ['WPIS_USUN_BRAK', 'WPIS_USUN_BRAK_KONTA']) assert.ok(k.includes(c), c);
  const o = k.slice(k.indexOf('function public.wpisy_osoby'), k.indexOf('function public.wpis_usun'));
  assert.match(o, /v_trener := .*v_coach = v_uid/); assert.match(o, /\(v_wlasne or w\.ukryty_at is null\)/); assert.match(o, /not v_wlasne and \(v_cel_id = any \(v_zab\) or \(not v_trener and not v_publiczny\)\)/);
  assert.match(o, /'zdjecie_sciezka', null::text/); assert.match(o, /least\(50, greatest\(1, coalesce\(p_limit, 20\)\)\)/);
  const u = k.slice(k.indexOf('function public.wpis_usun'), k.indexOf('function public.moje_blokady'));
  assert.equal((u.match(/w\.id = p_wpis_id and w\.athlete_id = v_ja/g) || []).length, 2, 'warunek właściciela w odczycie i w usunięciu'); assert.match(u, /delete from public\.spolecznosc_brawa b where b\.klucz = 'p:' \|\| p_wpis_id::text/); assert.match(u, /delete from public\.notifications n where n\.type = 'brawa'/);
  const b = k.slice(k.indexOf('function public.moje_blokady'), k.indexOf('create or replace function public.spolecznosc_tablica'));
  assert.match(b, /jsonb_build_object\('id', a\.id, 'imie', public\.spolecznosc_imie\(a\.full_name\), 'kiedy', b\.created_at\)/); assert.doesNotMatch(b, /email|mail/i);
});

test('(7) wpis_zglos: tylko moze_tekst, wpis osoby zablokowanej nie istnieje, własny wpis błąd, auto-ukrycie przy 3 zostaje', () => {
  const z = nowe.wpis_zglos;
  const poz = ['ZGLOSZENIE_BRAK_KONTA', 'ZGLOSZENIE_POWOD', 'ZGLOSZENIE_ZA_MALO_TRENINGOW', 'ZGLOSZENIE_NIE_ISTNIEJE', 'ZGLOSZENIE_WLASNY_WPIS', 'ZGLOSZENIE_JUZ_ISTNIEJE'].map((c) => z.indexOf(c));
  assert.ok(poz.every((i) => i > 0) && poz.every((v, i) => i === 0 || v > poz[i - 1]), 'kolejność kontroli: ' + poz);
  assert.match(z, /v_up := public\.wpisy_uprawnienia\(\);\s+if not \(v_up ->> 'moze_tekst'\)::boolean then/);
  assert.match(z, /v_autor is null or v_autor = any \(public\.spolecznosc_zablokowani\(v_ath\)\)/);
  assert.match(z, /if n >= 3 then\s+update public\.wpisy set ukryty_at = now\(\) where id = p_wpis_id and ukryty_at is null;/);
});

test('(8) wycofanie: kasuje nowe RPC, indeksy i brawa p:, przywraca 6 funkcji i sprawdza ich skróty; komendy z kodem wyjścia w obu nagłówkach', () => {
  const w = kod(WYC);
  for (const f of ['wpisy_osoby(uuid, integer, timestamptz)', 'wpis_usun(uuid)', 'moje_blokady()', 'spolecznosc_zablokowani(uuid)']) assert.ok(w.includes('drop function if exists public.' + f + ';'), f);
  assert.match(w, /drop index if exists public\.wpisy_created_idx;/); assert.match(w, /drop index if exists public\.blokady_zablokowany_idx;/);
  assert.match(w, /delete from public\.spolecznosc_brawa where klucz like 'p:%';/); assert.match(w, /delete from public\.notifications where type = 'brawa' and klucz like 'p:%';/);
  assert.match(w, /przepadło braw ' \|\| b \|\| ', powiadomień o brawach ' \|\| n/); assert.doesNotMatch(w, /cascade|drop table/i);
  assert.ok(w.indexOf('delete from public.spolecznosc_brawa') < w.indexOf('CREATE OR REPLACE FUNCTION public.spolecznosc_zdarzenie'));
  assert.ok(MIG.includes('; echo "kod: $?"') && WYC.includes('; echo "kod: $?"') && MIG.includes('20261251_WYCOFANIE_wpisy_tablica_i_blokady.sql'));
});

test('(9) test bazy i runner: grupy asercji, warianty z migracją i z wycofaniem, podmiana pliku migracji, bez refów gita; w repo brak UUID i e-maili', () => {
  for (const id of ['FAIL 0', 'R0:', 'R0c:', 'R1:', 'N1:', 'N12:', 'BR1:', 'BR14:', 'BL1:', 'BL23:', 'WO1:', 'WO11:', 'ZG1:', 'ZG9:', 'US1:', 'US9:', 'LM1:', 'DO1:', 'DO6:', 'W1:', 'W4:']) assert.ok(TSQL.includes(id), id);
  assert.match(TSQL, /TESTY WPISOW C2 ZIELONE: ' \|\| current_setting\('test\.n'\)/);
  assert.match(TPRZED, /create temp table _c2_przed/); assert.match(TPRZED, /delete from public\.zgloszenia; delete from public\.wpisy; delete from public\.blokady;/);
  assert.match(TSH, /WC2_Z_MIGRACJA/); assert.match(TSH, /WC2_Z_WYCOFANIEM/); assert.match(TSH, /WC2_MIGRACJA_PLIK/); assert.match(TSH, /echo 'rollback;'/);
  assert.ok(TSH.indexOf('wpisy-c2-test-przed.sql') < TSH.indexOf('WC2_Z_MIGRACJA:-0') && TSH.indexOf('WC2_Z_MIGRACJA:-0') < TSH.indexOf('tools/wpisy-c2-test.sql'), 'kolejność: przed → migracja → test');
  for (const [nazwa, tresc] of [['migracja', MIG], ['wycofanie', WYC], ['test sql', TSQL], ['test przed', TPRZED], ['runner', TSH]]) {
    assert.doesNotMatch(tresc, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'UUID w pliku: ' + nazwa);
    assert.doesNotMatch(tresc, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'e-mail w pliku: ' + nazwa);
  }
  assert.doesNotMatch(TSH + TSQL + TPRZED + MIG, /origin\/main|git /, 'narzędzia testu nie zależą od refów ani od git');
  assert.ok(!fs.existsSync(path.join(KORZEN, 'tools/wpisy-do-przegladu.sql')) && !fs.existsSync(path.join(KORZEN, 'tools/wpis-przywroc.sql')), 'skrypty moderacji zostają poza repo');
});
