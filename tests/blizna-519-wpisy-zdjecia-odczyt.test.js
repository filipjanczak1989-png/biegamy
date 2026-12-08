// Blizna #519 (8.12.2026) — migracja 20261255 (Wpisy E1b): spolecznosc_tablica, wpisy_osoby i wpis_szczegol oddają zdjecie_sciezka tylko dla zatwierdzonego
// zdjęcia, które pytający może odczytać z kubełka (wpis_zdjecie_widoczne, ta sama funkcja co polityka kubełka i podpisywanie adresów); poza tym null jak od C1.
// Skutki w bazie sprawdza tools/wpisy-e1b-test.sh (transakcja wycofana, ręcznie). Tu: treść migracji, wycofania i testu; tylko pliki z katalogu roboczego (bez git).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261255_wpisy_zdjecia_odczyt.sql'), WYC = czytaj('supabase/migrations/20261255_WYCOFANIE_wpisy_zdjecia_odczyt.sql');
const TSQL = czytaj('tools/wpisy-e1b-test.sql'), TPRZED = czytaj('tools/wpisy-e1b-test-przed.sql'), TSH = czytaj('tools/wpisy-e1b-test.sh');
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
const FUN = ['spolecznosc_tablica', 'wpisy_osoby', 'wpis_szczegol'];
const blok = (t, nazwa) => { const i = t.indexOf('CREATE OR REPLACE FUNCTION public.' + nazwa + '('), k = t.indexOf('$function$;', t.indexOf('$function$\n', i)); assert.ok(i >= 0 && k > i, 'brak ' + nazwa); return t.slice(i, k + '$function$'.length); };
const POLE = (a) => "'zdjecie_sciezka', case when " + a + ".zdjecie_sciezka is null or " + a + ".zdjecie_status is distinct from 'zatwierdzone' then null when public.wpis_zdjecie_widoczne(" + a + ".zdjecie_sciezka) then " + a + ".zdjecie_sciezka end /* 20261255 */";

test('(1) skróty: wycofanie zawiera zrzuty sprzed E1b zgodne ze skrótami strażnika migracji', () => {
  const skroty = [...MIG.matchAll(/\('public\.([a-z_]+)\(([^)]*)\)', '([0-9a-f]{32})'\)/g)];
  assert.deepEqual(skroty.map((m) => m[1]).sort(), [...FUN].sort());
  for (const s of skroty) {
    assert.equal(md5(blok(WYC, s[1]) + '\n'), s[3], 'zrzut ' + s[1] + ' w wycofaniu ma inny skrót niż w migracji');
    assert.ok(WYC.includes("'" + s[3] + "'"), 'skrót ' + s[1] + ' w asercji wycofania');
  }
  assert.match(MIG, /w nieznanej wersji \(md5 %\): nic nie zmienione/);
  assert.match(MIG, /not like '%20261255%'/);
  assert.match(MIG, /brak obiektów z 20261254 \(E1\)/);
});

test('(2) każda funkcja różni się od zrzutu WYŁĄCZNIE polem zdjęcia (i w wpisy_osoby kolumnami podzapytania oraz komentarzem w tablicy)', () => {
  for (const f of FUN) {
    const a = f === 'wpisy_osoby' ? 's' : 'w';
    const nowa = blok(MIG, f), stara = blok(WYC, f);
    assert.ok(nowa.includes(POLE(a)), f + ': pole zdjęcia z warunkiem statusu i widoczności');
    assert.ok(stara.includes("'zdjecie_sciezka', null::text") && !nowa.includes("'zdjecie_sciezka', null::text"), f + ': stały null zastąpiony');
    let cofnieta = nowa.replace(POLE(a), "'zdjecie_sciezka', null::text")
      .replace(', w.zdjecie_sciezka, w.zdjecie_status\n', '\n')
      .replace('-- 20261255: zdjęcie tylko zatwierdzone i widoczne dla pytającego (reguła kubełka); 20261253:', '-- zdjęcia dopiero w paczce E (po moderacji); 20261253:');
    assert.equal(cofnieta, stara, f + ': poza polem zdjęcia funkcja identyczna ze zrzutem');
  }
});

test('(3) bez zmian uprawnień i ustawień: żadnego grant/revoke ani zmiany sygnatury; kontrola po migracji pilnuje anon, definer i search_path', () => {
  const kod = MIG.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
  assert.doesNotMatch(kod, new RegExp('\\b(gr' + 'ant|re' + 'voke)\\b', 'i'));
  assert.doesNotMatch(kod, new RegExp('\\bdrop (table|function|policy|index|trigger)\\b|alter table|create table|create ' + 'policy', 'i'));
  for (const f of FUN) assert.match(blok(MIG, f), / STABLE SECURITY DEFINER\n SET search_path TO ''\n/);
  assert.match(MIG, /has_function_privilege\('anon', f, 'EXECUTE'\) or not has_function_privilege\('authenticated', f, 'EXECUTE'\)/);
  assert.match(MIG, /nadal ze stałym null/);
  assert.match(MIG, /^begin;$/m); assert.match(MIG, /^commit;$/m); assert.match(MIG, /notify pgrst, 'reload schema';/);
});

test('(4) wycofanie: trzy stare funkcje, sprawdzenie skrótów i uprawnień, nic poza tym', () => {
  for (const f of FUN) assert.ok(WYC.includes(blok(WYC, f) + ';'), f);
  assert.match(WYC, /nie wróciła do poprzedniej treści/);
  const kod = WYC.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
  assert.doesNotMatch(kod, /\bdrop\b|delete from|update public\./i);
});

test('(5) test bazy: transakcja wycofana, FAIL 0 bez migracji, regresja, równoważność z kubełkiem i przypadki z polecenia', () => {
  assert.match(TSH, /echo 'rollback;'; \}/);
  assert.doesNotMatch(TSH, /commit;'/);
  assert.match(TSH, /20261255_wpisy_zdjecia_odczyt\.sql/);
  assert.match(TSH, /20261255_WYCOFANIE_wpisy_zdjecia_odczyt\.sql/);
  assert.match(TSH, /TESTY WPISOW E1B ZIELONE/);
  assert.match(TSQL, /raise exception 'FAIL 0: odczyty bez zmiany 20261255/);
  assert.match(TSQL, /R2: odczyt poza zdjęciem bez zmian/);
  assert.match(TSQL, /P1: zdjęcie w odczycie ⇔ plik do odczytu dla pytającego/);
  assert.match(TSQL, /bucket_id = ''wpisy-zdjecia'' and o\.name = %L/);
  for (const s of ['S3: zdjęcie zdjęte przez admina = null', 'S4: zdjęcie odrzucone = null', 'S5: blokada w obie strony', 'S6: ukryty', 'S7: profil prywatny: trener', 'S9: admin zdjął zdjęcie W1', 'S10: anon'])
    assert.ok(TSQL.includes(s), s);
  assert.match(TPRZED, /zdjecie_ocenil = 'admin'/);
  assert.match(TPRZED, /zdjecie_status = 'odrzucone', zdjecie_ocenil = 'model:/);
  assert.match(TPRZED, /for k in 1\.\.5 loop/);
});

test('(6) bez danych osób: brak UUID i adresów e-mail', () => {
  for (const [nazwa, t] of [['migracja', MIG], ['wycofanie', WYC], ['test', TSQL], ['przed', TPRZED], ['runner', TSH]]) {
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, nazwa + ': UUID');
    assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, nazwa + ': e-mail');
  }
});
