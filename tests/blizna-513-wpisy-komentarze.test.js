// Blizna #513 (5.12.2026) — migracja 20261253 (Wpisy C4): komentarze pod wpisami, ich zgłoszenia, powiadomienia typu wpis_komentarz, wpis_szczegol i pole „komentarze” na tablicy.
// Skutki w bazie sprawdza tools/wpisy-c4-test.sh (transakcja wycofana, ręcznie). Tu: treść migracji i wycofania oraz zasady, których nie wolno złamać
// (zero uprawnień tabel dla przeglądarki, nic dla anon, istniejące pola tylko dopisywane, pomocniki wewnętrzne bez EXECUTE). Test czyta wyłącznie pliki z katalogu roboczego (bez git i bez refów: CI klonuje płytko).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261253_wpisy_komentarze.sql'), WYC = czytaj('supabase/migrations/20261253_WYCOFANIE_wpisy_komentarze.sql');
const TSQL = czytaj('tools/wpisy-c4-test.sql'), TPRZED = czytaj('tools/wpisy-c4-test-przed.sql'), TSH = czytaj('tools/wpisy-c4-test.sh');
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
const NAZWY = ['spolecznosc_tablica', 'wpisy_osoby'];
const kod = (s) => s.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const funkcja = (tekst, nazwa) => { const i = tekst.indexOf('CREATE OR REPLACE FUNCTION public.' + nazwa + '('), k = tekst.indexOf('$function$;', tekst.indexOf('$function$\n', i)); assert.ok(i >= 0 && k > i, 'brak ' + nazwa); return tekst.slice(i, k + '$function$'.length); };
const stare = Object.fromEntries(NAZWY.map((n) => [n, funkcja(WYC, n)])), nowe = Object.fromEntries(NAZWY.map((n) => [n, funkcja(MIG, n)]));
const nowaFunkcja = (nazwa) => { const a = 'create or replace function public.' + nazwa + '(', i = MIG.indexOf(a); assert.ok(i >= 0, 'brak ' + nazwa); const m = /\n(end )?\$\$/.exec(MIG.slice(i)); assert.ok(m, 'koniec ' + nazwa); return MIG.slice(i, i + m.index + m[0].length); };
const RPC = ['wpis_komentarz_dodaj', 'wpis_komentarze', 'wpis_komentarz_usun', 'wpis_komentarz_zglos', 'wpis_szczegol'];
const WEW = ['wpis_widoczny_autor', 'wpis_komentarze_strona', 'wpisy_komentarze_kasuj_powiadomienia'];

test('(1) skróty: wycofanie zawiera zrzuty sprzed C4, których md5 zgadza się ze skrótami w migracji; migracja odmawia nieznanej wersji', () => {
  const skroty = [...MIG.matchAll(/\('public\.([a-z_]+)\(([^)]*)\)', '([0-9a-f]{32})'\)/g)];
  assert.equal(skroty.length, 2);
  for (const n of NAZWY) {
    const s = skroty.find((m) => m[1] === n); assert.ok(s, n);
    assert.equal(md5(stare[n] + '\n'), s[3], 'zrzut ' + n + ' w wycofaniu ma inny skrót niż w migracji');
    assert.ok(WYC.includes("'" + s[3] + "'"), 'skrót ' + n + ' w asercji wycofania');
  }
  assert.match(MIG, /w nieznanej wersji \(md5 %\): nic nie zmienione/);
  assert.match(MIG, /not like '%20261253%'/);
});

test('(2) istniejące pola i warunki tylko dopisywane: każdy literał starej definicji występuje w nowej co najmniej tyle razy; nowe pole „komentarze” liczy widoczne dla pytającego', () => {
  for (const n of NAZWY) {
    const lit = (t) => { const m = new Map(); for (const x of t.replace(/--[^\n]*/g, '').matchAll(/'([^'\n]{1,80})'/g)) m.set(x[1], (m.get(x[1]) || 0) + 1); return m; };
    const a = lit(stare[n]), b = lit(nowe[n]);
    for (const [k, v] of a) assert.ok((b.get(k) || 0) >= v, n + ': zniknął literał ' + k);
    const bezPola = (x) => x.replace(/--[^\n]*/g, '').split('\n').filter((l) => !/komentarz|'zdjecie_sciezka', null::text/.test(l)).map((l) => l.replace(/[,\s]+$/, '')).join('\n');
    assert.equal(bezPola(nowe[n]), bezPola(stare[n]), n + ': poza polem komentarze nic się nie zmieniło');
  }
  const licznik = /\(select count\(\*\) from public\.wpisy_komentarze k where k\.wpis_id = (w|s)\.id and \(k\.ukryty_at is null or k\.athlete_id = v_ja\) and not \(k\.athlete_id = any \(v_zab\)\)\)/;
  assert.match(nowe.spolecznosc_tablica, licznik); assert.match(nowe.wpisy_osoby, licznik);
  assert.equal(nowaFunkcja('wpis_szczegol').match(/k\.ukryty_at is null or k\.athlete_id = v_ja\) and not \(k\.athlete_id = any \(v_zab\)\)/g).length, 1);
});

test('(3) tabele: RLS włączone, zero uprawnień i polityk dla przeglądarki, kaskady, ograniczenia treści i powodu, indeks (wpis, czas)', () => {
  const k = kod(MIG);
  assert.match(k, /create table if not exists public\.wpisy_komentarze \(\n  id uuid primary key default gen_random_uuid\(\),\n  wpis_id uuid not null references public\.wpisy \(id\) on delete cascade,\n  athlete_id uuid not null references public\.athletes \(id\) on delete cascade,/);
  assert.match(k, /char_length\(btrim\(tresc, ' '\)\) between 1 and 280 and tresc = btrim\(tresc, ' '\)/);
  assert.match(k, /komentarz_id uuid not null references public\.wpisy_komentarze \(id\) on delete cascade/);
  assert.match(k, /powod in \('spam', 'obraza', 'nieodpowiednie', 'prywatnosc', 'inne'\)/); assert.match(k, /unique \(zglaszajacy_id, komentarz_id\)/);
  assert.match(k, /create index if not exists wpisy_komentarze_wpis_created_idx on public\.wpisy_komentarze \(wpis_id, created_at\);/);
  assert.match(k, /alter table public\.wpisy_komentarze enable row level security;/); assert.match(k, /alter table public\.komentarze_zgloszenia enable row level security;/);
  assert.match(k, /revoke all on table public\.wpisy_komentarze, public\.komentarze_zgloszenia from public, anon, authenticated;/);
  assert.doesNotMatch(k, /create policy|grant (select|insert|update|delete|all)/i);
  assert.match(k, /tabele komentarzy mają uprawnienia dla przeglądarki/); assert.match(k, /tabele komentarzy mają polityki/); assert.match(k, /RLS wyłączone/);
});

test('(4) funkcje: security definer z pustym search_path, EXECUTE tylko dla zalogowanych (pomocniki wewnętrzne bez), nic dla anon, kontrola na końcu migracji', () => {
  const k = kod(MIG);
  for (const f of [...RPC, ...WEW]) {
    const t = nowaFunkcja(f); assert.match(t, /security definer\nset search_path = ''/, f);
    assert.ok(new RegExp('revoke all on function public\\.' + f + '\\(').test(k), 'revoke ' + f);
  }
  for (const f of RPC) assert.ok(new RegExp('grant execute on function public\\.' + f + '\\([^)]*\\) to authenticated;').test(k), 'grant ' + f);
  for (const f of WEW) assert.doesNotMatch(k, new RegExp('grant execute on function public\\.' + f));
  assert.doesNotMatch(k, /\bto (anon|public)\b/);
  assert.equal((k.match(/\nsecurity definer\n/g) || []).length, RPC.length + WEW.length);
  assert.ok(k.includes(`'search_path=""' = any (coalesce(p.proconfig, array[]::text[]))`));
  assert.match(k, /if has_function_privilege\('anon', f, 'EXECUTE'\) then raise exception 'wpisy C4: anon wykonuje %', f; end if;/);
  assert.match(k, /pomocnik wewnętrzny dostępny dla przeglądarki/);
});

test('(5) zasady komentowania: widoczność jak tablica (blokada w obie strony BEZ wyjątku trenera), moze_tekst, 280 znaków, 30 na dobę po Europe/Warsaw, ukryty wpis, profil prywatny', () => {
  const w = nowaFunkcja('wpis_widoczny_autor');
  assert.match(w, /w\.athlete_id = p_ja or \(w\.ukryty_at is null and a\.is_public is true and not \(w\.athlete_id = any \(public\.spolecznosc_zablokowani\(p_ja\)\)\)\)/);
  for (const f of [...RPC, ...WEW]) assert.doesNotMatch(nowaFunkcja(f), /kontakt_zablokowani/, f);
  const d = nowaFunkcja('wpis_komentarz_dodaj');
  assert.match(d, /char_length\(v_tresc\) > 280/); assert.match(d, /v_dzis >= 30/); assert.match(d, /\(c\.created_at at time zone 'Europe\/Warsaw'\)::date = \(now\(\) at time zone 'Europe\/Warsaw'\)::date/);
  assert.match(d, /not \(v_up ->> 'moze_tekst'\)::boolean/); assert.match(d, /v_aut is null or v_ukryty is not null/);
  assert.match(d, /pg_advisory_xact_lock/);
  assert.match(d, /where q\.id <> v_ath and not \(q\.id = any \(v_zab\)\)/); assert.match(d, /limit 20/); assert.match(d, /v_zab := public\.spolecznosc_zablokowani\(v_ath\)/);
  assert.match(d, /interval '1 hour'/); assert.match(d, /'wpis_komentarz'/); assert.match(d, /left\(regexp_replace\(v_tresc, '\\s\+', ' ', 'g'\), 60\)/);
  assert.match(d, /'p:' \|\| p_wpis_id::text \|\| ':k:' \|\| v_id::text/);
  const z = nowaFunkcja('wpis_komentarz_zglos');
  assert.match(z, /n >= 3/); assert.match(z, /v_autor = v_ath then raise exception 'ZGLOSZENIE_KOMENTARZA_WLASNY/); assert.match(z, /moze_tekst/);
  const u = nowaFunkcja('wpis_komentarz_usun'); assert.match(u, /c\.athlete_id = v_ja or w\.athlete_id = v_ja/);
  const s = nowaFunkcja('wpis_komentarze_strona'); assert.match(s, /c\.ukryty_at is null or c\.athlete_id = p_ja/); assert.match(s, /not \(c\.athlete_id = any \(v_zab\)\)/); assert.match(s, /least\(50, greatest\(1,/);
});

test('(6) powiadomienia: nowy typ tylko po stronie bazy (powiadomienie_relacja go nie zna), kasowanie wyzwalaczem, żadnych zmian w send-push ani sw.js; wycofanie kasuje wszystko', () => {
  const k = kod(MIG);
  assert.doesNotMatch(k, /powiadomienie_relacja|trigger_send_push|create or replace function public\.wpis_usun|create or replace function public\.wpis_dodaj/);
  assert.match(k, /create trigger wpisy_komentarze_kasuj_powiadomienia after delete on public\.wpisy_komentarze for each row/);
  assert.match(k, /delete from public\.notifications n where n\.type = 'wpis_komentarz' and n\.klucz = 'p:' \|\| old\.wpis_id::text \|\| ':k:' \|\| old\.id::text/);
  const w = kod(WYC).replace(/CREATE OR REPLACE FUNCTION[\s\S]*?\$function\$;/g, '');
  for (const f of [...RPC, ...WEW]) assert.ok(w.includes('drop function if exists public.' + f + '('), 'wycofanie kasuje ' + f);
  assert.ok(w.includes('drop table if exists public.komentarze_zgloszenia;') && w.includes('drop table if exists public.wpisy_komentarze;'));
  assert.ok(w.includes("delete from public.notifications where type = 'wpis_komentarz';") && w.includes('drop trigger if exists wpisy_komentarze_kasuj_powiadomienia'));
  assert.ok(w.indexOf("delete from public.notifications where type = 'wpis_komentarz'") < w.indexOf('drop table if exists public.wpisy_komentarze'));
  assert.match(w, /nie wróciła do poprzedniej treści/); assert.match(w, /nowy obiekt został/);
  assert.ok(MIG.includes('; echo "kod: $?"') && WYC.includes('; echo "kod: $?"') && MIG.includes('20261253_WYCOFANIE_wpisy_komentarze.sql'));
});

test('(7) test bazy i runner: grupy asercji, warianty z migracją i z wycofaniem, podmiana pliku migracji, bez refów gita; w repo brak UUID i e-maili', () => {
  for (const id of ['FAIL 0', 'R0:', 'R0d:', 'R1:', 'T1:', 'T3:', 'T4:', 'T6:', 'AN1:', 'AN6:', 'V1:', 'V3:', 'V4:', 'V5:', 'K1:', 'N1:', 'N4:', 'N7:', 'N8:', 'N10:', 'N12:', 'L1:', 'L2:', 'H1:', 'H5:', 'B1:', 'B2:', 'B4:', 'B5:', 'B8:', 'B13:', 'U1:', 'U4:', 'U6:', 'Z5:', 'Z9:', 'Z11:', 'Z12:', 'P0:', 'P1:', 'P3:', 'S1:', 'S2:', 'D2:', 'D3:', 'D6:', 'M1:', 'N13:', 'N14:', 'Z16:', 'Z17:', 'T9:', 'T10:', 'T11:', 'B7c:', 'B7d:', 'P7b:'])
    assert.ok(TSQL.includes(id) || TPRZED.includes(id), 'brak asercji ' + id);
  assert.match(TSQL, /TESTY WPISOW C4 ZIELONE: ' \|\| current_setting\('test\.n'\)/);
  assert.match(TPRZED, /create temp table _c4_przed/); assert.match(TPRZED, /delete from public\.zgloszenia; delete from public\.wpisy; delete from public\.blokady;/);
  assert.match(TSH, /WC4_Z_MIGRACJA/); assert.match(TSH, /WC4_Z_WYCOFANIEM/); assert.match(TSH, /WC4_MIGRACJA_PLIK/); assert.match(TSH, /echo 'rollback;'/);
  assert.ok(TSH.indexOf('wpisy-c4-test-przed.sql') < TSH.indexOf('WC4_Z_MIGRACJA:-0') && TSH.indexOf('WC4_Z_MIGRACJA:-0') < TSH.indexOf('tools/wpisy-c4-test.sql'), 'kolejność: przed → migracja → test');
  for (const [nazwa, tresc] of [['migracja', MIG], ['wycofanie', WYC], ['test sql', TSQL], ['test przed', TPRZED], ['runner', TSH]]) {
    assert.doesNotMatch(tresc, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'UUID w pliku: ' + nazwa);
    assert.doesNotMatch(tresc, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, 'e-mail w pliku: ' + nazwa);
  }
  assert.doesNotMatch(TSH + TSQL + TPRZED + MIG, /origin\/main|git /, 'narzędzia testu nie zależą od refów ani od git');
});
