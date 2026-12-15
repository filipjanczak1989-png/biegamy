/* BLIZNA 505 (Filip 4.12): Dziś — sceny katalogu 491 w kaflach „Trening na dziś” i „Ostatni trening” oraz kolejność kafli.
   „Ostatni trening” stoi zaraz POD „Treningiem na dziś” (wcześniej pod skrótami). Baner 128 px: scena z BM_SCENY.wybierz (data + rodzaj; bez planu pula pory),
   stały rozmiar (zero CLS), pierwszy ekran bez lazy, reszta lazy; mapa trasy w „Ostatnim treningu” schowana do „Pokaż mapę”, podgląd linii niski.
   zawodnik.html bez zmian poza stałą MODUL_V w bloku DZIS-E0 (test 336), bez migracji. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const { strona, MODUL, wpis } = require('./_dzis-nowy-strona.js');

const KORZEN = path.join(__dirname, '..');
const KAT = fs.readFileSync(path.join(KORZEN, 'js/sceny-katalog.js'), 'utf8');
const js = (x) => JSON.parse(JSON.stringify(x));
const katalog = () => { const w = {}; vm.runInNewContext(KAT, { window: w, Date, Math }); return w.BM_SCENY; };
/* blizna-512: banery wyłączone flagami BANER_SCEN_DZIS = false i BANER_SCEN_OSTATNI = true (korekta 512); przypadki (2)–(5) sprawdzają oba banery włączone na kopii kodu z true, kombinacje flag pilnuje 512 */
const WLACZONY = MODUL.replace('var BANER_SCEN_DZIS = false, BANER_SCEN_OSTATNI = true;', 'var BANER_SCEN_DZIS = true, BANER_SCEN_OSTATNI = true;');
const zKatalogiem = () => { const s = strona({ modul: WLACZONY }); s.w.BM_SCENY = katalog(); return s; };
const sha10 = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 10);
const PLAN = [{ id: 'p1', type: 'Tempo', coach_id: 'c', distance_km: 8, status: 'planned' }];
const lokalnie = (iso) => { const t = new Date(iso), p = (n) => (n < 10 ? '0' : '') + n; return t.getFullYear() + '-' + p(t.getMonth() + 1) + '-' + p(t.getDate()); };

test('(1) kolejność: Trening na dziś, zaraz pod nim Ostatni trening, potem reszta bez przestawień (pytanie o trasy pod Ostatnim treningiem)', () => {
  const s = strona(); s.B.start();
  const kolej = [...s.korzen.innerHTML.matchAll(/data-kafel="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(kolej, ['trening', 'ostatni', 'trasy', 'ulica', 'spol', 'skroty', 'tydzien', 'lista']);
  assert.deepEqual(js(s.B.KAFLE.map((k) => k[0])), ['trening', 'ostatni', 'ulica', 'spol', 'skroty', 'tydzien', 'lista']);
  assert.deepEqual([...s.korzen.innerHTML.matchAll(/class="dn-etykieta">([^<]*)</g)].map((m) => m[1]), ['Trening na dziś', 'Ostatni trening', 'Ulica', 'Społeczność', 'Ten tydzień', 'Twoje ostatnie treningi']);
});

test('(2) „Trening na dziś”: baner ze sceny katalogu (data dzisiejsza + rodzaj planu), 714×458, srcset 480w/714w, bez lazy; bez planu scena z puli pory roku', () => {
  const s = zKatalogiem(), S = s.w.BM_SCENY, dzis = s.B.banerDnia();
  const h = s.B.treningHtml(PLAN, '', 'trener', []);
  assert.match(h, /^<div class="dn-baner" aria-hidden="true" data-sc-ds="\d{4}-\d{2}-\d{2}" data-sc-typ="Tempo" data-sc-pilne="1"><img /);
  const sc = S.wybierz(dzis, 'Tempo'); assert.ok(sc);
  assert.ok(h.includes('src="' + sc.src + '"') && h.includes('srcset="' + sc.srcset + '"'), 'scena = BM_SCENY.wybierz(dziś, rodzaj planu)');
  assert.match(sc.srcset, /480w, .*714w/); assert.ok(h.includes('width="714" height="458"')); assert.ok(h.includes('fetchpriority="high"')); assert.doesNotMatch(h.slice(0, h.indexOf('<div class="dn-gora">')), /loading="lazy"/, 'pierwszy ekran bez lazy');
  const bez = s.B.treningHtml([], '', 'generator', []);
  assert.match(bez, /^<div class="dn-baner"[^>]*data-sc-typ=""[^>]*><img /); assert.ok(bez.includes('src="' + S.wybierz(dzis, '').src + '"'), 'dziś bez planu: scena z puli');
  assert.match(bez, /Dziś bez planu/);
  const zrobione = s.B.treningHtml([], '', 'generator', [wpis('z1', 5, { training_type: 'Interwały' })]);
  assert.match(zrobione, /data-sc-typ="Interwały"/, 'bez planu, ale z treningiem zrobionym dziś: jego rodzaj');
  const wolne = s.B.treningHtml([{ id: 'w', type: 'Wolne', status: 'planned' }], '', 'trener', []); assert.match(wolne, /^<div class="dn-baner"/); assert.match(wolne, /Dzień wolny/);
});

test('(3) „Ostatni trening”: baner ze sceny po dacie i rodzaju tego treningu (jak karta w profilu), lazy, zamiast cienkiego paska; pusty kafel bez banera', () => {
  const s = zKatalogiem(), S = s.w.BM_SCENY;
  const log = wpis('l9', 12, { training_type: 'Wybieganie', logged_at: '2026-11-24T07:30:00Z' });
  const h = s.B.ostatniHtml(log, new Date('2026-11-25T12:00:00Z'), false);
  const sc = S.wybierz(lokalnie(log.logged_at), 'Wybieganie');
  assert.match(h, /^<div class="dn-baner" aria-hidden="true" data-sc-ds="2026-11-2[45]" data-sc-typ="Wybieganie" data-sc-pilne="0"><img /);
  assert.ok(h.includes('src="' + sc.src + '"') && h.includes('srcset="' + sc.srcset + '"'), 'ta sama funkcja i argumenty co _kartaTlo w profilu');
  assert.ok(h.slice(0, h.indexOf('<div class="dn-gora">')).includes('loading="lazy"') && !h.includes('fetchpriority'), 'poniżej pierwszego ekranu: lazy');
  assert.doesNotMatch(h, /dn-pas-karty|karty\/ostatni/, 'stary cienki pasek zdjęty');
  assert.doesNotMatch(s.B.ostatniHtml(null), /dn-baner/);
  assert.match(h, /<div class="dn-liczby">/, 'liczby zostają');
});

test('(4) nieznany rodzaj, brak danych i brak katalogu: scena z puli albo sam gradient, bez błędu', () => {
  const s = zKatalogiem(), S = s.w.BM_SCENY;
  const obcy = s.B.ostatniHtml(wpis('l1', 5, { training_type: 'Zupełnie nowy rodzaj', logged_at: '2026-10-14T07:00:00Z' }), new Date('2026-10-15T12:00:00Z'), false);
  assert.ok(obcy.includes('src="' + S.wybierz('2026-10-14', 'Zupełnie nowy rodzaj').src + '"'), 'nieznany rodzaj: scena z puli pory');
  for (const zly of [{ logged_at: null }, { logged_at: 'to nie data' }, { logged_at: undefined }]) {
    const h = s.B.ostatniHtml(wpis('l2', 5, Object.assign({ training_type: null }, zly)), new Date('2026-10-15T12:00:00Z'), false);
    assert.match(h, /^<div class="dn-baner"[^>]*><\/div><div class="dn-gora">/, 'bez daty: sam gradient');
  }
  const bez = strona({ modul: WLACZONY }); const h2 = bez.B.treningHtml(PLAN, '', 'trener', []);
  assert.match(h2, /^<div class="dn-baner"[^>]*><\/div><div class="dn-gora">/, 'bez katalogu: sam gradient'); assert.doesNotMatch(h2, /<img [^>]*sceny/);
  const zepsuty = zKatalogiem(); zepsuty.w.BM_SCENY.wybierz = () => { throw new Error('x'); };
  assert.match(zepsuty.B.treningHtml(PLAN, '', 'trener', []), /^<div class="dn-baner"[^>]*><\/div>/, 'wyjątek katalogu nie psuje kafla');
  const pusty = zKatalogiem(); pusty.w.BM_SCENY.wybierz = () => null; assert.match(pusty.B.treningHtml(PLAN, '', 'trener', []), /^<div class="dn-baner"[^>]*><\/div>/);
});

test('(5) katalog dociągany przez moduł (zawodnik.html go nie ładuje): jeden skrypt, raz; po wczytaniu banery z samym gradientem dostają obraz', () => {
  const dodane = [], s = strona({ modul: WLACZONY }); s.d.head.appendChild = (e) => dodane.push(e); s.B.start(); s.B.start();
  const skr = dodane.filter((x) => x && x.src);
  assert.equal(skr.length, 1, 'jeden skrypt katalogu mimo drugiego start()'); assert.equal(skr[0].src, 'js/sceny-katalog.js');
  const zd = [], z = zKatalogiem(); z.d.head.appendChild = (e) => zd.push(e); z.B.start(); assert.equal(zd.filter((x) => x && x.src).length, 0, 'katalog już jest: nic nie dociągamy');
  const baner = { html: '', _img: false, getAttribute(k) { return { 'data-sc-ds': '2026-12-03', 'data-sc-typ': 'Tempo', 'data-sc-pilne': '1' }[k]; }, querySelector() { return this._img ? {} : null; }, set innerHTML(v) { this.html = v; this._img = true; }, get innerHTML() { return this.html; } };
  s.korzen.querySelectorAll = () => [baner];
  s.B.banerWypelnij(); assert.equal(baner.html, '', 'bez katalogu nadal gradient');
  s.w.BM_SCENY = katalog(); s.B.banerWypelnij();
  assert.ok(baner.html.includes(s.w.BM_SCENY.wybierz('2026-12-03', 'Tempo').src) && baner.html.includes('fetchpriority="high"'));
  const przed = baner.html; s.B.banerWypelnij(); assert.equal(baner.html, przed, 'wypełniony nie jest ruszany');
  assert.doesNotMatch(MODUL, /^s*(import|export)s/m, 'moduł bez import/export');
});

test('(6) mapa trasy w „Ostatnim treningu”: domyślnie tylko niska linia (≤ 160 px), mapa dopiero po „Pokaż mapę”; baner stały 128 px, reguły tylko pod #dzis-nowy', () => {
  const s = zKatalogiem(); const h = s.B.ostatniHtml(wpis('l1', 10, { training_type: 'Tempo', logged_at: '2026-11-24T07:30:00Z', external_source: 'intervals', external_id: 'i1' }), new Date('2026-11-25T12:00:00Z'), false);
  assert.doesNotMatch(h, /dn-ost-mapa|<svg[^>]*class="[^"]*leaflet|data-dn="ost-mapa"/, 'bez dotknięcia mapy nie ma');
  const lin = /\.dn-ost-linia svg\{max-height:(\d+)px!important\}/.exec(MODUL); assert.ok(lin && Number(lin[1]) <= 160, 'podgląd linii niski: ' + (lin && lin[1]));
  assert.match(MODUL, /data-dn="ost-mapa">Pokaż mapę<\/button>/); assert.match(MODUL, /idPola: "dn-ost-mapa", wysokosc: 220/, 'pełna mapa dopiero w odpowiedzi na przycisk');
  assert.match(MODUL, /#dzis-nowy \.dn-baner\{position:relative;height:128px;margin:-12px -12px 10px;overflow:hidden;/); assert.match(MODUL, /#dzis-nowy \.dn-baner img\{display:block;width:100%;height:100%;object-fit:cover/);
  assert.match(MODUL, /#dzis-nowy \.dn-baner::after\{content:\\"\\";position:absolute;[^"]*linear-gradient\(180deg,rgba\(15,15,19,0\) 45%,var\(--st-karta\) 100%\)/, 'gradient do koloru karty pod tekstem');
});

test('(7) zakres: MODUL_V przeliczony (nowy skrót modułu w zawodnik.html i w artefakcie), zawodnik.html zmieniony tylko tą stałą, bez migracji i sw.js, bez UUID', () => {
  const ZAW = fs.readFileSync(path.join(KORZEN, 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n'), V = sha10(fs.readFileSync(path.join(KORZEN, 'js/dzis-nowy.mjs')));
  assert.ok(ZAW.includes("MODUL_V = '" + V + "'"), 'zawodnik.html niesie skrót nowego modułu');
  const git = (...a) => spawnSync('git', a, { cwd: KORZEN, encoding: 'utf8' });
  /* CI klonuje płytko (actions/checkout bez historii): origin/main tam nie ma, więc porównania z main robimy tylko, gdy ref istnieje (lokalnie i w łańcuchu); treść (skrót w zawodnik.html i w artefakcie) sprawdzana zawsze */
  const maMain = git('rev-parse', '--verify', '-q', 'origin/main').status === 0;
  const stary = maMain ? git('show', 'origin/main:js/dzis-nowy.mjs').stdout : '';
  const rozn = git('diff', '-U0', 'origin/main', '--', 'zawodnik.html').stdout.split('\n').filter(require('./_zakres-karta-km.js').pozaKartaKm()).filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
  /* blizna-608: gdy wyjątek zakresu (_zakres-karta-km.js) chowa całą różnicę zawodnik.html, nie ma czego liczyć; przed scaleniem moduł różni się od main, więc zmienia się DOKŁADNIE jedna linia zawodnik.html (stara i nowa MODUL_V); po scaleniu moduł jest ten sam i różnicy nie ma */
  if (maMain && stary && rozn.length) assert.equal(rozn.filter((l) => /MODUL_V = /.test(l)).length, sha10(stary) === V ? 0 : 2, 'moduł inny niż na main: jedna linia (stara i nowa), ten sam: zero'); assert.ok(rozn.every((l) => /(MODUL_V|SPOL_V) = '[0-9a-f]{10}'|^[+-]<style id="spol-b-sekcja">|^\+.*(wpis_komentarz|wpisId)|^-\s+notifClick = wpisId \?|^-\s+(comment: 'comment', log_comment: 'log_comment',$|var emojiFallback = \{)/.test(l)), 'zmieniają się wyłącznie stałe skrótów modułów (MODUL_V, a przy zmianie tablicy Społeczności SPOL_V)');
  const { wersjonuj } = require('../tools/wersjonuj-zasoby.js');
  const kat = fs.mkdtempSync(path.join(os.tmpdir(), 'blizna505-'));
  try {
    for (const f of fs.readdirSync(KORZEN)) if (/\.html$/.test(f) || ['sw.js', 'sb.js', 'theme.css'].includes(f)) fs.copyFileSync(path.join(KORZEN, f), path.join(kat, f));
    for (const d of ['js', 'vendor']) fs.cpSync(path.join(KORZEN, d), path.join(kat, d), { recursive: true });
    wersjonuj(kat);
    assert.ok(fs.readFileSync(path.join(kat, 'zawodnik.html'), 'utf8').includes("MODUL_V = '" + V + "'"), 'artefakt ładuje js/dzis-nowy.mjs?v=<ten sam skrót>');
    assert.ok(fs.readFileSync(path.join(kat, 'kalendarz.html'), 'utf8').includes('js/dzis-nowy.mjs?v=' + V), 'kalendarz w artefakcie: ten sam skrót');
  } finally { fs.rmSync(kat, { recursive: true, force: true }); }
  const bezKlikuPush = (t) => require('./_zakres-karta-km.js').swBezKartyKm(String(t).replace(/\r\n/g, '\n')).replace(/const CACHE_VERSION = '[^']*';/, '').replace(/\/\/ Klik w powiadomienie[\s\S]*?\/\/ ─── MESSAGE CHANNEL/, '');   /* blizna-522: obsługa kliknięcia w push to osobny zakres; reszta sw.js (precache, fetch) porównywana znak w znak */
  if (maMain) assert.equal(bezKlikuPush(fs.readFileSync(path.join(KORZEN, 'sw.js'), 'utf8')), bezKlikuPush(git('show', 'origin/main:sw.js').stdout), 'sw.js nietknięty poza kliknięciem w push');   /* migracje celowo nie są tu liczone: różnica względem main zależy od gałęzi, a nie od treści (blizna-508) */
  const sam = fs.readFileSync(__filename, 'utf8').replace(/[a-z0-9._-]+@[a-z0-9.-]+/gi, 'X');
  assert.doesNotMatch(sam, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
});
