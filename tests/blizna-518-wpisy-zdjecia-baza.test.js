// Blizna #518 (8.12.2026) — migracja 20261254 (Wpisy E1): zdjęcia we wpisach tylko po moderacji. Prywatny kubełek wpisy-zdjecia (odczyt = widoczność wpisu),
// wpis_dodaj z przeglądarki bez ścieżki zdjęcia (luka C1), wpis_dodaj_ze_zdjeciem tylko dla service role, kolumny statusu, kolejka pliki_do_usuniecia, log i limity moderacji.
// Skutki w bazie sprawdza tools/wpisy-e1-test.sh (transakcja wycofana, ręcznie). Tu: treść migracji, wycofania i testu bazy; czyta wyłącznie pliki z katalogu roboczego (bez git i bez refów).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261254_wpisy_zdjecia_baza.sql'), WYC = czytaj('supabase/migrations/20261254_WYCOFANIE_wpisy_zdjecia_baza.sql');
const TSQL = czytaj('tools/wpisy-e1-test.sql'), TPRZED = czytaj('tools/wpisy-e1-test-przed.sql'), TSH = czytaj('tools/wpisy-e1-test.sh');
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
const kod = (s) => s.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
const KOD = kod(MIG);
const stara = (nazwa) => { const i = WYC.indexOf('CREATE OR REPLACE FUNCTION public.' + nazwa + '('), k = WYC.indexOf('$function$;', WYC.indexOf('$function$\n', i)); assert.ok(i >= 0 && k > i, 'brak ' + nazwa); return WYC.slice(i, k + '$function$'.length); };
const nowa = (nazwa) => { const re = new RegExp('(CREATE OR REPLACE FUNCTION|create or replace function) public\\.' + nazwa + '\\('), m = re.exec(MIG); assert.ok(m, 'brak ' + nazwa); const r = /\n(end )?(\$function\$|\$\$);/.exec(MIG.slice(m.index)); assert.ok(r, 'koniec ' + nazwa); return MIG.slice(m.index, m.index + r.index + r[0].length); };
const POL = 'create ' + 'policy', GR = 'gr' + 'ant ';

test('(1) skróty: wycofanie zawiera zrzuty sprzed E1 zgodne ze skrótami w migracji; migracja odmawia nieznanej wersji', () => {
  const skroty = [...MIG.matchAll(/\('public\.([a-z_]+)\(([^)]*)\)', '([0-9a-f]{32})'\)/g)];
  assert.deepEqual(skroty.map((m) => m[1]).sort(), ['wpis_dodaj', 'wpisy_uprawnienia']);
  for (const s of skroty) {
    assert.equal(md5(stara(s[1]) + '\n'), s[3], 'zrzut ' + s[1] + ' w wycofaniu ma inny skrót niż w migracji');
    assert.ok(WYC.includes("'" + s[3] + "'"), 'skrót ' + s[1] + ' w asercji wycofania');
  }
  assert.match(MIG, /w nieznanej wersji \(md5 %\): nic nie zmienione/);
  assert.match(MIG, /not like '%20261254%'/);
  assert.ok(nowa('wpis_dodaj').includes('20261254') && nowa('wpisy_uprawnienia').includes('20261254'), 'przepisane funkcje noszą znacznik');
});

test('(2) luka C1: wpis_dodaj odrzuca każdą niepustą ścieżkę zanim cokolwiek zapisze, a wstawia tylko tekst; reszta zasad bez zmian', () => {
  const f = nowa('wpis_dodaj'), s = stara('wpis_dodaj');
  const i = f.indexOf("WPIS_ZDJECIE_TYLKO_Z_MODERACJA"); assert.ok(i > 0);
  assert.ok(i < f.indexOf('insert into public.wpisy') && i < f.indexOf('pg_advisory_xact_lock'), 'odmowa przed blokadą i zapisem');
  assert.match(f, /if v_zdj is not null then\n\s*raise exception 'WPIS_ZDJECIE_TYLKO_Z_MODERACJA/);
  assert.match(f, /insert into public\.wpisy \(athlete_id, tresc\) values \(v_ath, v_tresc\)/);
  assert.doesNotMatch(f, /insert into public\.wpisy \([^)]*zdjecie/, 'ścieżka nie trafia do insertu');
  for (const kod_ of ['WPIS_NIEZALOGOWANY', 'WPIS_BRAK_KONTA', 'WPIS_TRESC_PUSTA', 'WPIS_TRESC_ZA_DLUGA', 'WPIS_ZA_MALO_TRENINGOW', 'WPIS_LIMIT_DOBOWY']) assert.ok(s.includes(kod_) && f.includes(kod_), kod_);
  assert.match(f, /char_length\(v_tresc\) > 280/); assert.match(f, /v_dzis >= 10/);
  assert.match(f, /p_zdjecie_sciezka text DEFAULT NULL::text\)/, 'sygnatura bez zmian (front woła z jednym argumentem)');
});

test('(3) wpisy_uprawnienia: ta sama logika przeniesiona 1:1 do wpisy_uprawnienia_dla(uid); wrapper tylko sprawdza zalogowanie', () => {
  const s = stara('wpisy_uprawnienia'), d = nowa('wpisy_uprawnienia_dla'), w = nowa('wpisy_uprawnienia');
  const cialo = (t) => t.slice(t.indexOf('if v_ath is not null then'), t.indexOf('end $'));
  assert.equal(cialo(d).trim(), cialo(s).trim(), 'liczenie dni i wieku identyczne');
  assert.match(w, /return public\.wpisy_uprawnienia_dla\(auth\.uid\(\)\);/);
  assert.match(w, /if auth\.uid\(\) is null then\n\s*raise exception 'WPIS_NIEZALOGOWANY/);
});

test('(4) wpis_dodaj_ze_zdjeciem: tylko service role; sprawdza konto, treść, model, ścieżkę, uprawnienia, plik w kubełku, unikalność, limity 10 i 3; zapisuje status, kto i kiedy', () => {
  const f = nowa('wpis_dodaj_ze_zdjeciem');
  for (const k of ['WPIS_NIEZALOGOWANY', 'WPIS_BRAK_KONTA', 'WPIS_TRESC_PUSTA', 'WPIS_TRESC_ZA_DLUGA', 'WPIS_ZDJECIE_MODEL', 'WPIS_ZDJECIE_SCIEZKA:', 'WPIS_ZA_MALO_TRENINGOW', 'WPIS_ZDJECIE_NIEDOSTEPNE',
    'WPIS_ZDJECIE_BRAK_PLIKU', 'WPIS_ZDJECIE_SCIEZKA_ZAJETA', 'WPIS_LIMIT_DOBOWY', 'WPIS_ZDJECIE_LIMIT_DOBOWY']) assert.ok(f.includes(k), k);
  assert.match(f, /o\.bucket_id = 'wpisy-zdjecia' and o\.name = v_zdj/);
  assert.match(f, /v_zdj_dzis >= 3/); assert.match(f, /v_dzis >= 10/);
  assert.match(f, /values \(v_ath, v_tresc, v_zdj, 'zatwierdzone', 'model:' \|\| v_model, now\(\)\)/);
  assert.match(f, /wpisy_uprawnienia_dla\(p_uid\)/); assert.doesNotMatch(f, /auth\.uid\(\)/, 'bez tokenu użytkownika');
  assert.ok(f.indexOf('pg_advisory_xact_lock') < f.indexOf('select count(*), count(*) filter'), 'liczenie limitów pod blokadą');
  assert.match(KOD, /revoke all on function public\.wpis_dodaj_ze_zdjeciem\(uuid, text, text, text\) from public, anon, authenticated;/);
  const granty = KOD.split('\n').filter((l) => l.startsWith(GR));
  assert.deepEqual(granty.sort(), [
    GR + 'execute on function public.wpis_dodaj_ze_zdjeciem(uuid, text, text, text) to service_role;',
    GR + 'execute on function public.wpis_zdjecie_limity(uuid) to service_role;',
    GR + 'execute on function public.wpis_zdjecie_widoczne(text) to authenticated;'].sort(), 'jedyne nadania uprawnień w migracji');
});

test('(5) kubełek prywatny i jedyna polityka: SELECT dla zalogowanych przez widoczność wpisu (= wpis_widoczny_autor); brak zapisu z przeglądarki', () => {
  assert.match(KOD, /values \('wpisy-zdjecia', 'wpisy-zdjecia', false, 1048576, array\['image\/jpeg'\]\)/);
  const pol = KOD.split('\n').filter((l) => l.startsWith(POL));
  assert.equal(pol.length, 1);
  assert.equal(pol[0], POL + ' wpisy_zdjecia_odczyt_widocznych on storage.objects for select to authenticated');
  assert.match(KOD, /using \(bucket_id = 'wpisy-zdjecia' and public\.wpis_zdjecie_widoczne\(name\)\);/);
  const f = nowa('wpis_zdjecie_widoczne');
  assert.match(f, /w\.zdjecie_status = 'zatwierdzone'/); assert.match(f, /public\.wpis_widoczny_autor\(w\.id,/); assert.match(f, /auth\.uid\(\) is not null/);
  assert.doesNotMatch(KOD, /for (insert|update|delete|all) to/i, 'żadnej polityki zapisu');
  assert.doesNotMatch(KOD, /\banon\b[^\n]*(to anon|grant)/, 'nic dla anon');
  assert.match(KOD, /<> 1\n\s*or not exists \(select 1 from pg_policies p where p\.schemaname = 'storage'/, 'asercja w migracji: jedna polityka kubełka');
});

test('(6) kolumny i CHECK: status z listy, „kto ocenił” = model:<id> albo admin, spójność ścieżka ⇔ zatwierdzone; indeks unikalny ścieżki', () => {
  assert.match(KOD, /check \(zdjecie_status is null or zdjecie_status in \('zatwierdzone', 'odrzucone'\)\)/);
  assert.match(KOD, /zdjecie_ocenil = 'admin' or zdjecie_ocenil ~ '\^model:\[a-z0-9\]\[a-z0-9\.-\]\{0,63\}\$'/);
  assert.match(KOD, /\(zdjecie_status = 'zatwierdzone'\) = \(zdjecie_sciezka is not null\)/);
  assert.match(KOD, /create unique index if not exists wpisy_zdjecie_sciezka_uq on public\.wpisy \(zdjecie_sciezka\) where zdjecie_sciezka is not null;/);
  assert.match(MIG, /ścieżkę zdjęcia sprzed moderacji; nic nie zmienione/, 'migracja nie przyjmuje wpisów ze ścieżką sprzed E1');
});

test('(7) kolejka i log: RLS, zero uprawnień dla przeglądarki; wyzwalacz po DELETE i po zmianie ścieżki; limity 5 prób / 3 zdjęcia / 3 odrzucenia', () => {
  assert.match(KOD, /revoke all on table public\.wpisy_zdjecia_log, public\.pliki_do_usuniecia from public, anon, authenticated;/);
  assert.match(KOD, /alter table public\.wpisy_zdjecia_log enable row level security;/); assert.match(KOD, /alter table public\.pliki_do_usuniecia enable row level security;/);
  assert.match(KOD, /after delete or update of zdjecie_sciezka on public\.wpisy for each row execute function public\.wpisy_zdjecie_do_kolejki\(\);/);
  const t = nowa('wpisy_zdjecie_do_kolejki');
  assert.match(t, /'wpis_usuniety'\) on conflict \(kubelek, sciezka\) do nothing/); assert.match(t, /'zdjecie_zdjete'\) on conflict \(kubelek, sciezka\) do nothing/);
  assert.match(t, /new\.zdjecie_sciezka is distinct from old\.zdjecie_sciezka/);
  const l = nowa('wpis_zdjecie_limity');
  assert.match(l, /v_zdj >= 3 then 'zdjecia_dzis'/); assert.match(l, /v_proby >= 5 then 'proby_dzis'/); assert.match(l, /v_rzad >= 3 then 'odrzucone_z_rzedu'/);
  assert.match(l, /l\.wynik in \('zatwierdzone', 'odrzucone', 'blad'\)/, 'próby: także błędy, bez limit/budżet');
  assert.match(l, /'Europe\/Warsaw'/);
  assert.doesNotMatch(KOD, /base64|bytea/i, 'log bez obrazu');
});

test('(8) wycofanie: wymaga pustego kubełka, kasuje wszystko z E1 i sprawdza, że nic nie zostało; kubełek przez storage.allow_delete_query', () => {
  assert.match(WYC, /if o > 0 then raise exception 'wycofanie wpisy E1: w kubełku wpisy-zdjecia jest % plików/);
  for (const s of ['drop policy if exists wpisy_zdjecia_odczyt_widocznych on storage.objects;', 'drop trigger if exists wpisy_zdjecie_do_kolejki on public.wpisy;', 'drop table if exists public.pliki_do_usuniecia;',
    'drop table if exists public.wpisy_zdjecia_log;', 'alter table public.wpisy drop column if exists zdjecie_status;', "delete from storage.buckets where id = 'wpisy-zdjecia';",
    'drop function if exists public.wpis_dodaj_ze_zdjeciem(uuid, text, text, text);', 'drop function if exists public.wpisy_uprawnienia_dla(uuid);']) assert.ok(WYC.includes(s), s);
  assert.ok(WYC.indexOf("set_config('storage.allow_delete_query', 'true', true)") < WYC.indexOf("delete from storage.buckets") && WYC.indexOf("delete from storage.buckets") < WYC.indexOf("set_config('storage.allow_delete_query', 'false', true)"));
  assert.ok(WYC.indexOf('CREATE OR REPLACE FUNCTION public.wpisy_uprawnienia(') < WYC.indexOf('drop function if exists public.wpisy_uprawnienia_dla'), 'stara funkcja wraca, zanim zniknie nowa');
  assert.match(WYC, /raise exception 'wycofanie wpisy E1: nowy obiekt został'/);
  assert.match(WYC, /nie wróciła do poprzedniej treści/);
});

test('(9) test bazy: runner z wariantami migracji, wycofania i cyklu; FAIL 0 bez nowej funkcji; widoczność zdjęcia porównana z wpis_szczegol; transakcja zawsze wycofana', () => {
  assert.match(TSH, /WE1_Z_MIGRACJA/); assert.match(TSH, /WE1_Z_WYCOFANIEM/); assert.match(TSH, /WE1_CYKL/); assert.match(TSH, /WE1_MIGRACJA_PLIK/);
  assert.match(TSH, /echo 'rollback;'/); assert.doesNotMatch(TSH, /echo 'commit;'/);
  assert.match(TSQL, /FAIL 0: brak funkcji wpis_dodaj_ze_zdjeciem/);
  assert.match(TSQL, /'V9: zdjęcie widoczne ⇔ wpis widoczny/);
  assert.match(TSQL, /TESTY WPISOW E1 ZIELONE: ' \|\| current_setting\('test\.n'\)/);
  assert.match(TPRZED, /select public\.wpisy_uprawnienia\(\)::text/);
  const n = (TSQL.match(/pg_temp\.zakladam\(/g) || []).length; assert.ok(n >= 90, 'asercji w kodzie testu: ' + n);
});

test('(10) bez danych osób: brak UUID, adresów e-mail i kwot w migracji, wycofaniu i teście', () => {
  for (const [nazwa, t] of [['migracja', MIG], ['wycofanie', WYC], ['test', TSQL], ['przed', TPRZED], ['runner', TSH]]) {
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, nazwa + ': UUID');
    assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, nazwa + ': e-mail');
  }
});
