/* BLIZNA 574 (10.12.2026, Storage 0,94 z 1 GB, wariant A'): tools/storage-sprzatanie.mjs kasuje z radio-audio mp3 poza 10 najnowszymi i film MOV
   z training-screenshots, ale WYŁĄCZNIE po zgodności SHA-256 z kopią na dysku i (mp3) z plikiem na m3. Domyślnie nic nie kasuje (--sucho);
   prawdziwe kasowanie wymaga --usun i skrótu planu z przebiegu próbnego. Brak SQL-owego kasowania storage.objects (usuwa tylko Storage API). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const PLIK = 'tools/storage-sprzatanie.mjs';
const kod = fs.readFileSync(path.join(KORZEN, PLIK), 'utf8').replace(/\r/g, '');
const mod = () => import(pathToFileURL(path.join(KORZEN, PLIK)).href);

const wiersz = (n, dzien, b = 'radio-audio', mime = 'audio/mpeg') => ({ b, n, s: 100, mime, created_at: dzien + ' 10:00:00+00' });

test('plan: 10 najnowszych mp3 zostaje, reszta to kandydaci; okładki webp nigdy; film MOV jest kandydatem', async () => {
  const { zaplanuj } = await mod();
  const w = [];
  for (let i = 1; i <= 15; i++) w.push(wiersz('u' + String(i).padStart(2, '0') + '.mp3', '2026-06-' + String(i).padStart(2, '0')));
  w.push(wiersz('cover-u01.webp', '2026-06-01', 'radio-audio', 'image/webp'));
  w.push(wiersz('x/film.mov', '2026-05-08', 'training-screenshots', 'video/quicktime'));
  w.push(wiersz('x/zrzut.jpg', '2026-05-08', 'training-screenshots', 'image/jpeg'));
  const p = zaplanuj(w, 10);
  assert.deepEqual(p.zostaja.map((z) => z.n), ['u15.mp3', 'u14.mp3', 'u13.mp3', 'u12.mp3', 'u11.mp3', 'u10.mp3', 'u09.mp3', 'u08.mp3', 'u07.mp3', 'u06.mp3']);
  assert.deepEqual(p.kand.filter((k) => k.rodzaj === 'mp3').map((k) => k.n).sort(), ['u01.mp3', 'u02.mp3', 'u03.mp3', 'u04.mp3', 'u05.mp3']);
  assert.deepEqual(p.kand.filter((k) => k.rodzaj === 'film').map((k) => k.n), ['x/film.mov']);
  assert.ok(!p.kand.some((k) => /webp|jpg/.test(k.n)), 'okładki i zrzuty nie są kandydatami');
  assert.equal(zaplanuj(w.slice(0, 5), 10).kand.filter((k) => k.rodzaj === 'mp3').length, 0, 'mniej niż 10 utworów: nic do usunięcia');
});

test('skrót planu zależy od zawartości (zmiana sumy, rozmiaru albo nazwy zmienia skrót), nie od kolejności', async () => {
  const { skrotPlanu } = await mod();
  const a = [{ b: 'radio-audio', n: 'a.mp3', s: 1, sha: 'aa' }, { b: 'radio-audio', n: 'b.mp3', s: 2, sha: 'bb' }];
  assert.equal(skrotPlanu(a), skrotPlanu([a[1], a[0]]));
  assert.notEqual(skrotPlanu(a), skrotPlanu([a[0], { ...a[1], sha: 'cc' }]));
  assert.notEqual(skrotPlanu(a), skrotPlanu([a[0], { ...a[1], s: 3 }]));
  assert.notEqual(skrotPlanu(a), skrotPlanu([a[0]]));
});

test('lista SHA-256: format sha256sum (dwie spacje albo spacja i gwiazdka), ścieżki z ukośnikiem', async () => {
  const { czytajListe } = await mod();
  const h = 'a'.repeat(64), g = 'b'.repeat(64);
  const m = czytajListe(`${h}  radio-audio/x.mp3\n${g} *training-screenshots\\u\\f.jpg\nśmieci\n`);
  assert.equal(m.get('radio-audio/x.mp3'), h);
  assert.equal(m.get('training-screenshots/u/f.jpg'), g);
  assert.equal(m.size, 2);
});

test('kształt: domyślnie sucho, kasowanie tylko z --usun i --plan, sprawdza SHA kopii i m3, bez SQL-owego kasowania, bez sekretów', () => {
  assert.match(kod, /--usun/); assert.match(kod, /--plan/);
  assert.match(kod, /Kasowanie wymaga --plan/, '--usun bez skrótu planu odmawia');
  assert.match(kod, /--sucho i --usun razem/);
  assert.match(kod, /k\.sha !== sumy\.get\(klucz\)/, 'SHA kopii porównywane z listą');
  assert.match(kod, /m\.sha !== k\.sha/, 'SHA z m3 porównywane z kopią');
  assert.match(kod, /arg\("--plan"\) !== skrot/, 'skrót planu sprawdzany przed kasowaniem');
  assert.match(kod, /if \(zle\.length\) \{ console\.error\("Są odrzucone pozycje: nic nie kasuję/, 'odrzucona pozycja blokuje całe kasowanie');
  assert.match(kod, /"storage", "rm"/, 'kasowanie przez Storage API (CLI), nie przez SQL');
  assert.ok(!/delete\s+from\s+storage/i.test(kod) && !/drop\s+table/i.test(kod), 'bez SQL-owego kasowania obiektów');
  assert.ok(!/service_role|SB_SECRET|SUPABASE_SERVICE|apikey|eyJ[A-Za-z0-9]{20,}/.test(kod), 'narzędzie nie zna kluczy');
  assert.match(kod, /wskazywany w bazie/, 'film wskazywany w bazie nie jest kasowany');
});

const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');

test('czujka: poniżej progu cicho, od 85 % alarm; zła odpowiedź EF rzuca (nie „zielono” po awarii)', async () => {
  const { ocen } = await import(pathToFileURL(path.join(KORZEN, 'tools/czujka-storage.mjs')).href);
  const d = (b) => ({ ok: true, bajty: b, plikow: 10, kubelki: [{ kubelek: 'radio-audio', bajty: b, plikow: 10 }] });
  assert.equal(ocen(d(849_999_999)).alarm, false);
  assert.equal(ocen(d(850_000_000)).alarm, true);
  assert.equal(ocen(d(953_000_000)).alarm, true);
  assert.match(ocen(d(500_000_000)).sekcja, /50\.0 %/);
  assert.equal(ocen(d(2e8), 2e8, 0.85).alarm, true, 'limit i próg z parametrów');
  assert.throws(() => ocen({ ok: false }), /zła odpowiedź/);
  assert.throws(() => ocen(null), /zła odpowiedź/);
  assert.throws(() => ocen({ ok: true, bajty: 'x', kubelki: [] }), /zła odpowiedź/);
});

test('czujka: awaria odczytu daje kod 6 i alarm, próg 5; workflow woła czujkę i zakłada issue', () => {
  const t = czytaj('tools/czujka-storage.mjs');
  assert.match(t, /process\.exit\(5\)/); assert.match(t, /process\.exit\(6\)/);
  assert.match(t, /czujka, która milczy przy awarii/);
  assert.ok(!/service_role|SB_SECRET|SUPABASE_SERVICE/.test(t), 'w GitHubie nie ma klucza bazy');
  const w = czytaj('.github/workflows/okienko-noc.yml');
  assert.match(w, /node tools\/czujka-storage\.mjs/);
  assert.match(w, /steps\.storage\.outputs\.kod == '5' \|\| steps\.storage\.outputs\.kod == '6'/);
  assert.match(w, /gh issue create --title "Storage: alarm zajętości/);
});

test('EF storage-zajetosc-raport: sekret raportu, jedno wywołanie rpc tylko do odczytu, bez zapisu; wpis w config.toml', () => {
  const ef = czytaj('supabase/functions/storage-zajetosc-raport/index.ts');
  assert.match(ef, /x-raport-secret/); assert.match(ef, /RAPORT_SECRET/); assert.match(ef, /J\(401/);
  assert.match(ef, /\.rpc\("storage_zajetosc"\)/);
  assert.doesNotMatch(ef, /\.(insert|update|upsert|delete)\(/);
  assert.match(czytaj('supabase/config.toml'), /\[functions\.storage-zajetosc-raport\]\nverify_jwt = false/);
});

test('migracja 20261264: funkcja tylko do odczytu, security definer z pustym search_path, EXECUTE tylko dla service_role; wycofanie ją usuwa', () => {
  const m = czytaj('supabase/migrations/20261264_storage_zajetosc.sql');
  assert.match(m, /security definer\s+set search_path = ''/);
  assert.match(m, new RegExp('re' + 'voke all on function public\\.storage_zajetosc\\(\\) from public'));
  assert.match(m, new RegExp('re' + 'voke all on function public\\.storage_zajetosc\\(\\) from anon, authenticated'));
  assert.match(m, new RegExp('gr' + 'ant execute on function public\\.storage_zajetosc\\(\\) to service_role'));
  assert.ok(!/\b(insert|update|delete|drop|alter)\b/i.test(m.replace(/--.*$/gm, '')), 'migracja nic nie zmienia poza dodaniem funkcji');
  assert.ok(!/to (anon|authenticated|public)/i.test(m.replace(/--.*$/gm, '')), 'żadnych uprawnień dla przeglądarki');
  assert.match(czytaj('supabase/migrations/20261264_WYCOFANIE_storage_zajetosc.sql'), /drop function if exists public\.storage_zajetosc\(\)/);
});

test('--bez-filmu wyłącza film z planu (decyzja Filipa), --oczekiwany porównuje skrót, --krotko ucisza pozycje poprawne', () => {
  assert.match(kod, /plan\.kand\.filter\(\(k\) => k\.rodzaj !== "film"\)/);
  assert.match(kod, /--bez-filmu i --film-mimo-odwolan razem: nie/);
  assert.match(kod, /SKRÓT ZGODNY z oczekiwanym/); assert.match(kod, /SKRÓT RÓŻNY/);
  assert.match(kod, /\(oczekiwany && oczekiwany !== skrot\) \? 3 : 0/, 'inny skrót w --sucho = kod 3');
  assert.match(kod, /if \(powod \|\| !krotko\) console\.log/, 'odrzucone zawsze widoczne');
});

test('parser db query: pierwszy pełny blok JSON, tekst CLI przed i po jest ignorowany (tablica i obiekt z rows, napisy z nawiasami)', async () => {
  const { wyciagnijWiersze } = await mod();
  const wiersze = [{ b: 'radio-audio', n: 'a [1].mp3', s: 5, mime: 'audio/mpeg' }, { b: 'training-screenshots', n: 'x/y"z}.jpg', s: 7 }];
  const json = JSON.stringify(wiersze, null, 2);
  const przed = 'Using workdir C:/x [skip ci]\nA new version of Supabase CLI is available: v3.5.0 (currently installed v2.98.1)\n';
  const po = '\nWe recommend updating regularly for new features and bug fixes: https://supabase.com/docs/guides/cli/getting-started#updating-the-supabase-cli\n';
  assert.deepEqual(wyciagnijWiersze(json), wiersze, 'sam JSON');
  assert.deepEqual(wyciagnijWiersze(przed + json + po), wiersze, 'tekst przed i po');
  assert.deepEqual(wyciagnijWiersze(przed + json), wiersze, 'tekst tylko przed');
  assert.deepEqual(wyciagnijWiersze(json + po), wiersze, 'tekst tylko po');
  const obiekt = JSON.stringify({ rows: wiersze, warning: 'untrusted [data] {x}' }, null, 2);
  assert.deepEqual(wyciagnijWiersze(przed + obiekt + po), wiersze, 'obiekt z polem rows');
  assert.deepEqual(wyciagnijWiersze(przed + '[]' + po), [], 'pusta tablica');
  assert.throws(() => wyciagnijWiersze('Error: connection refused [skip]'), /nie umiem odczytać/);
  assert.throws(() => wyciagnijWiersze(''), /nie umiem odczytać/);
});

function atrapa(poczatek, usuwaj) {
  const istnieja = new Set(poczatek.nazwy.map((n) => 'radio-audio/' + n));
  const wywolania = [];
  return {
    wywolania,
    rm: (sciezki) => { wywolania.push(sciezki); if (usuwaj) sciezki.forEach((s) => istnieja.delete(s)); },
    stan: () => ({ licz: { 'radio-audio': istnieja.size + poczatek.okladki }, istnieja: new Set(istnieja) }),
  };
}

test('kasowanie: CLI „zwróciło 0”, ale pliki zostały → ok:false z powodem (10.12: storage rm bez --yes pytał o potwierdzenie i odpowiadał N)', async () => {
  const { wykonajKasowanie } = await mod();
  const nazwy = Array.from({ length: 45 }, (_v, i) => 'u' + i + '.mp3');
  const plan = nazwy.map((n) => ({ b: 'radio-audio', n, s: 1, sha: 'x', rodzaj: 'mp3' }));
  const d = atrapa({ nazwy, okladki: 89 }, false);
  const w = wykonajKasowanie(plan, d);
  assert.equal(w.ok, false);
  assert.match(w.powod, /spadek 0, w planie 45/); assert.match(w.powod, /nadal istnieje 45/);
  assert.equal(d.wywolania.length, 3, 'paczki po 20: 20+20+5');
});

test('kasowanie: pliki naprawdę zniknęły → ok:true; zniknęła tylko część → ok:false', async () => {
  const { wykonajKasowanie } = await mod();
  const nazwy = Array.from({ length: 30 }, (_v, i) => 'u' + i + '.mp3');
  const plan = nazwy.map((n) => ({ b: 'radio-audio', n, s: 1, sha: 'x', rodzaj: 'mp3' }));
  const w = wykonajKasowanie(plan, atrapa({ nazwy, okladki: 89 }, true));
  assert.equal(w.ok, true); assert.equal(w.usuniete, 30);
  assert.deepEqual([w.przed['radio-audio'], w.po['radio-audio']], [119, 89]);
  const d = atrapa({ nazwy, okladki: 89 }, true);
  const rm = d.rm; d.rm = (s) => rm(s.slice(0, Math.max(1, s.length - 3)));
  const c = wykonajKasowanie(plan, d);
  assert.equal(c.ok, false); assert.match(c.powod, /spadek/);
});

test('kasowanie: storage rm dostaje --yes, wynik jest potwierdzany w bazie, niepowodzenie = kod 4 i komunikat; plik usuniete-* tylko po potwierdzeniu', () => {
  assert.match(kod, /"--yes"/);
  assert.match(kod, /KASOWANIE NIE ZADZIAŁAŁO/);
  assert.match(kod, /process\.exit\(4\)/);
  assert.match(kod, /POTWIERDZONO W BAZIE/);
  assert.ok(kod.indexOf('writeFileSync(join(kopia') > kod.indexOf('POTWIERDZONO W BAZIE'), 'lista usuniętych powstaje dopiero po potwierdzeniu');
  assert.doesNotMatch(kod, /Usunięto \$\{usuniete\} z/, 'stary komunikat sukcesu bez potwierdzenia usunięty');
});
