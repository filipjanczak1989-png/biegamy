// Blizna #356 (25.11.2026) — nowe Dziś, etap E1, commit 1: szkielet i zasady.
//
// Decyzje Filipa 25.11: nowy ekran ZASTĘPUJE stare Dziś dla kont z listy (link „stare Dziś ›” zostaje), ikony tymczasowo
// z makiety r5 w repo aplikacji, pasek biegu zostaje, podgląd trenera (?from=trener) na starym ekranie
// do E8, zgłoszenia w client_errors z kind 'dzis-nowy'. Decyzje 13.11: #sponsor i historia Okienka (#log-list) też stary ekran.
// Szkielet stoi bez sieci; dane (commit 2) pilnuje blizna-357. Tu klient bazy w atrapie nigdy nie odpowiada, więc ekran zostaje szkieletem.
// Uwagi Filipa po zrzutach (25.11): MENU ZOSTAJE STARE (ikony z makiety tylko w rzędzie skrótów), a Okienko otwiera pigułka „Zapytaj”
// w stylu starego pola, bo chmurka myliła się z ikoną Czatu.
// Bez przełącznika nic się nie zmienia: pilnuje tego blizna-336 (zawodnik.html poza blokami bajt w bajt, klasa tylko dla „nowy”).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/dzis-nowy.mjs');
const HTML = czytaj('zawodnik.html');
const plain = (x) => JSON.parse(JSON.stringify(x));

/* Atrapa strony: tylko to, czego dotyka moduł. Elementy nagłówka zwracane z querySelector trzymają textContent/hidden. */
function strona({ search = '', hash = '', sekcja = 'home', imie = 'Ola Nowak', dzwonek = '2', nowy = true } = {}) {
  const klasy = new Set(nowy ? ['dzis-nowy'] : []);
  const czesci = {};
  const korzen = { hidden: true, innerHTML: '', _a: {}, _zd: {}, getAttribute(k) { return k in this._a ? this._a[k] : null; }, setAttribute(k, v) { this._a[k] = v; },
    querySelector(s) { const m = /data-dn="([a-z]+)"/.exec(s); if (!m) return null; return (czesci[m[1]] = czesci[m[1]] || { textContent: '', hidden: true }); },
    addEventListener(n, f) { this._zd[n] = f; } };
  const menu = { dotkniec: 0 };   // moduł nie ma prawa sięgać po #nav-mount
  const el = { 'dzis-nowy': korzen, 'topbar-name': { textContent: imie }, 'zawodnik-bell-dot': { textContent: dzwonek, style: { display: dzwonek ? 'flex' : 'none' } },
    'okienko-pole': { klikniec: 0, click() { this.klikniec++; } }, };
  const style = [], wpisy = [], sekcje = [], obserwowane = [];
  const w = { _currentSection: sekcja, location: { search, hash, pathname: '/zawodnik.html' }, URLSearchParams, showSection(n) { sekcje.push(n); this._currentSection = n; },
    openNotifications() { w._dzwonek = (w._dzwonek || 0) + 1; }, _logKlienta(o) { wpisy.push(o); }, setTimeout: () => 0, clearTimeout() {},
    sb: { rpc: () => new Promise(() => {}), from: () => { throw new Error('szkielet nie pyta'); }, auth: { getSession: () => new Promise(() => {}) } },   // klient, który nigdy nie odpowiada: ekran zostaje szkieletem
    MutationObserver: function (f) { this.observe = (cel) => obserwowane.push([cel, f]); } };
  const d = { documentElement: { classList: { add: (c) => klasy.add(c), remove: (c) => klasy.delete(c), contains: (c) => klasy.has(c) } },
    getElementById: (id) => { if (id === 'nav-mount') menu.dotkniec++; return el[id] || (id === 'dzis-nowy-css' ? (style[0] || null) : null); }, createElement: () => ({}), head: { appendChild: (s) => style.push(s) } };
  vm.runInNewContext(MODUL, { window: w, document: d, URLSearchParams, Date });
  return { w, d, klasy, korzen, czesci, menu, el, style, wpisy, sekcje, obserwowane, B: w.BM_DZIS };
}

test('(1) szkielet: nowy ekran zastępuje stare Dziś; nagłówek, kafle w kolejności makiety, 8 skrótów, bez linku do starego ekranu w menu konta (od blizna-476; tytuł poprawiony w blizna-485)', () => {
  const s = strona();
  assert.equal(s.B.etap, 'E1');
  s.B.start();
  assert.equal(s.korzen.hidden, false);
  assert.deepEqual([...s.klasy].sort(), ['dzis-gotowy', 'dzis-na-dzis', 'dzis-nowy'], 'dzis-gotowy uruchamia chowanie starego Dziś z bloku DZIS-E0 2');
  const h = s.korzen.innerHTML;
  assert.deepEqual([...h.matchAll(/data-kafel="([a-z]+)"/g)].map((m) => m[1]), ['trening', 'ostatni', 'trasy', 'ulica', 'spol', 'skroty', 'tydzien', 'lista'] /* od blizna-505: Ostatni trening zaraz pod Treningiem na dziś, pytanie o trasy pod nim */   /* od blizna-434: Społeczność zaraz pod Ulicą (od blizna-406 do 1.12 przed listą) */);   // trening nad Ulicą od blizna-381
  assert.deepEqual([...h.matchAll(/class="dn-etykieta">([^<]*)</g)].map((m) => m[1]), ['Trening na dziś', 'Ostatni trening', 'Ulica', 'Społeczność', 'Ten tydzień', 'Twoje ostatnie treningi']);
  assert.deepEqual([...h.matchAll(/data-skrot="([a-z]+)"/g)].map((m) => m[1]), ['cialo', 'jedzenie', 'starty', 'wyzwania', 'odznaki', 'radio', 'czat', 'gra']);
  assert.deepEqual([...h.matchAll(/<a class="dn-skrot" href="([^"]+)"/g)].map((m) => m[1]), ['nutrition.html', 'races.html', 'wyzwania.html', 'odznaki.html', 'radio.html', 'gra.html']);
  assert.match(h, /<a class="dn-skrot" href="nutrition\.html" data-skrot="jedzenie"><span class="dn-krazek"><img src="assets\/ui\/dzis\/skroty\/odzywianie-96\.webp"[^>]*><\/span><span>Odżywianie<\/span><\/a>/, 'decyzja Filipa 25.11: odżywianie jako skrót (stare Dziś miało kafel „Odżywianie dziś”)');
  assert.ok(fs.existsSync(path.join(KORZEN, 'nutrition.html')));
  assert.deepEqual([...h.matchAll(/data-sekcja="([a-z]+)"/g)].map((m) => m[1]), ['cwiczenia', 'msgs']);
  assert.doesNotMatch(h, /dn-stare|stare Dziś ›/, 'od blizna-434 linku pod kaflami nie ma');
  assert.doesNotMatch(h, /Poprzedni wygląd Dziś|href="zawodnik\.html\?dzis=stary"/, 'od blizna-476 (nowe Dziś dla wszystkich) bez linku do starego ekranu; ?dzis=stary zostaje tylko jako ukryte wyjście awaryjne w bloku DZIS-E0');
  assert.match(h, /<button type="button" class="dn-zapytaj" data-dn="okienko" aria-haspopup="dialog"><svg [^>]*aria-hidden="true">.*?<\/svg><span>Zapytaj<\/span><\/button>/, 'Okienko = pigułka z napisem, nie sama ikona');
  assert.doesNotMatch(h, /okienko-64\.webp/, 'chmurka Okienka wycofana: myliła się z Czatem');
  assert.match(h, /aria-label="Powiadomienia"/);
  assert.equal((h.match(/aria-busy="true"/g) || []).length, 6, 'sześć kafli na szkielecie (od blizna-378 także „Ten tydzień”, od blizna-406 „Społeczność”)');
  assert.equal(s.korzen._a['data-etap'], 'E1');
  const przed = s.korzen.innerHTML; s.B.start(); s.B.start();
  assert.equal(s.korzen.innerHTML, przed, 'ponowny start nie rysuje od nowa');
  // stare elementy, które ten commit chowa dodatkowo (tylko na Dziś), istnieją w stronie
  assert.match(HTML, /<div class="topbar">/); assert.match(HTML, /id="okienko-pole"/); assert.match(HTML, /id="topbar-name"/); assert.match(HTML, /id="zawodnik-bell-dot"/);
  assert.deepEqual(s.style[0].textContent.match(/[^{}]*bieg-pasek[^{}]*\{[^}]*\}/g), ['html.dzis-gotowy #bieg-pasek[data-wariant=dyplom]{display:none!important}'],
    'pasek biegu zostaje do 6.12; pod nowym Dziś znika tylko wariant z dyplomem, który ma link w kaflu Ulica (P1b, blizna-409)');
});

test('(2) nagłówek: data z lokalnego zegara, imię i licznik dzwonka z tego, co wpisał stary kod; Okienko, dzwonek i skróty wołają stare funkcje', () => {
  const s = strona();
  assert.equal(s.B.dataDzis(new Date(2026, 10, 25, 23, 30)), 'środa · 25 listopada');
  assert.equal(s.B.dataDzis(new Date(2026, 11, 6, 0, 10)), 'niedziela · 6 grudnia');
  s.B.start();
  assert.equal(s.czesci.powitanie.textContent, 'Cześć, Ola');
  assert.equal(s.czesci.licznik.textContent, '2'); assert.equal(s.czesci.licznik.hidden, false);
  s.el['topbar-name'].textContent = '—'; s.el['zawodnik-bell-dot'].style.display = 'none';
  for (const [, f] of s.obserwowane) f();   // stary kod zmienił pasek → obserwator odświeża nagłówek
  assert.equal(s.czesci.powitanie.textContent, 'Cześć', 'bez imienia samo „Cześć”');
  assert.equal(s.czesci.licznik.hidden, true);
  const klik = (atr, v) => s.korzen._zd.click({ target: { closest: () => ({ getAttribute: (k) => (k === atr ? v : null) }) } });
  klik('data-dn', 'okienko'); assert.equal(s.el['okienko-pole'].klikniec, 1);
  klik('data-dn', 'dzwonek'); assert.equal(s.w._dzwonek, 1);
  klik('data-sekcja', 'cwiczenia'); assert.deepEqual(s.sekcje, ['cwiczenia']);
  assert.equal(s.korzen.hidden, true, 'po przejściu do innej sekcji korzeń ukryty');
  assert.equal(s.klasy.has('dzis-na-dzis'), false, 'pasek starego ekranu wraca poza Dziś');
  assert.equal(s.klasy.has('dzis-gotowy'), true);
  s.w.showSection('home'); assert.equal(s.korzen.hidden, false);
  const xss = strona({ imie: '<b>x</b>"\'& Nowak' }); xss.B.start();
  assert.doesNotMatch(xss.korzen.innerHTML, /<b>x<\/b>/, 'imię escapowane');
  assert.match(xss.korzen.innerHTML, /data-dn="powitanie">Cześć, &lt;b&gt;x&lt;\/b&gt;&quot;&#39;&amp;<\/h1>/);
});

test('(3) zasady: #sponsor i historia Okienka zostają na starym ekranie (podgląd trenera od blizna-476 już nie); bez przełącznika nic; stop() cofa wszystko', () => {
  for (const o of [{ search: '?from=trener' }, { search: '?role=athlete&from=trener' }]) {   // od blizna-476: „Widok zawodnika” trenera = własne konto, nowe Dziś
    const s = strona(o); assert.equal(s.B.ustepuje(), '', o.search); s.B.start(); assert.equal(s.korzen.hidden, false, o.search); assert.notEqual(s.korzen.innerHTML, '', o.search + ': rysuje jak każde konto');
  }
  for (const [o, powod] of [[{ hash: '#sponsor' }, 'sponsor'], [{ hash: '#log-list' }, 'historia']]) {
    const s = strona(o);
    assert.equal(s.B.ustepuje(), powod);
    s.B.start();
    assert.equal(s.korzen.hidden, true, powod); assert.equal(s.korzen.innerHTML, '', powod + ': nic nie rysuje');
    assert.equal(s.klasy.has('dzis-gotowy'), false, powod + ': stare Dziś nie jest chowane');
    assert.deepEqual(s.wpisy, [], 'ustąpienie to nie błąd');
  }
  assert.equal(strona({ search: '?log=1', hash: '#inne' }).B.ustepuje(), '');
  const bez = strona({ nowy: false }); bez.B.start();
  assert.equal(bez.korzen.hidden, true); assert.equal(bez.klasy.size, 0, 'bez klasy dzis-nowy moduł niczego nie włącza');
  const s = strona(); s.B.start(); s.B.stop();
  assert.equal(s.korzen.hidden, true); assert.deepEqual([...s.klasy], ['dzis-nowy'], 'stop zdejmuje dzis-gotowy i dzis-na-dzis');
});

test('(4) menu zostaje stare: moduł nie dotyka #nav-mount ani przy starcie, ani przy zmianie sekcji, ani przy stop(); ikony z makiety tylko w skrótach i na dzwonku', () => {
  const s = strona(); s.B.start(); s.w.showSection('forma'); s.w.showSection('home'); for (const [, f] of s.obserwowane) f(); s.B.stop(); s.B.start();
  assert.equal(s.menu.dotkniec, 0, 'menu rysuje i podświetla wyłącznie stary kod (NAV w sb.js)');
  assert.equal(s.obserwowane.length, 2, 'obserwowane tylko imię i kropka dzwonka');
  assert.doesNotMatch(MODUL, /nav-mount|nav-it|data-navid|dn-log/, 'w module nie ma ani słowa o menu');
  assert.doesNotMatch(s.style[0].textContent, /nav/);
  assert.equal(s.B.MENU, undefined);
  // od blizna-412 (paczka I1): skróty to inline SVG (Lucide), obrazek z katalogu ikon zostaje tylko dzwonkowi. Stare pliki zostają w repo
  // (decyzja Filipa 27.11: nie kasujemy), nowe Dziś ich nie pobiera.
  assert.deepEqual(plain(s.B.SKROTY).map((x) => x[2]), ['cialo', 'odzywianie', 'starty', 'wyzwania', 'odznaki', 'radio', 'czat', 'gra']);   // od blizna-435 nazwy plików ilustracji B (wcześniej ikony Lucide)
  for (const r of ['64', '128']) assert.ok(fs.statSync(path.join(KORZEN, 'assets/ui/dzis/ikony', 'dzwonek-' + r + '.webp')).size > 500, 'brak ikony dzwonek-' + r);
  assert.equal((s.korzen.innerHTML.match(/<svg class="dn-svg"/g) || []).length, 1, 'sam dzwonek jako SVG (od blizna-435 skróty to ilustracje B; wcześniej osiem skrótów i dzwonek)');
  const obrazy = [...s.korzen.innerHTML.matchAll(/src="(assets\/[^"]+)"/g)].map((m) => m[1]).filter((o) => !o.startsWith('assets/ui/dzis/kadry/'));   // kadr w nagłówku: blizna-385
  assert.deepEqual(obrazy, ['cialo', 'odzywianie', 'starty', 'wyzwania', 'odznaki', 'radio', 'czat', 'gra'].map((n) => 'assets/ui/dzis/skroty/' + n + '-96.webp'), 'od blizna-435 jedyne obrazki poza kadrem to ilustracje skrótów (od blizna-413 do 1.12 żadnego)');
  for (const n of obrazy) assert.ok(fs.existsSync(path.join(KORZEN, n.replace('-96.', '-144.'))), 'brak wersji 2× ' + n);
  for (const p of obrazy) assert.ok(fs.existsSync(path.join(KORZEN, p)), 'brak pliku ' + p);
});

test('(5) zgłoszenia: kind dzis-nowy, sam etap, raz na stronę, adres bez parametrów; błąd startu wraca do starego ekranu', () => {
  const s = strona({ search: '?log=1&x=tajne' });
  assert.deepEqual(plain(s.B.ETAPY), ['modul', 'start', 'render', 'klient', 'profil', 'akcja', 'trening', 'wpisy', 'sesja', 'odczucie', 'wiadomosc', 'tydzien', 'spolecznosc', 'karta-dnia']);   // od blizna-406: kafel Społeczność; karta-dnia: P1d, blizna-411
  assert.equal(s.B.zglos('render'), true); assert.equal(s.B.zglos('render'), false);
  for (const zly of ['', 'inne', 'menu', 'render?x=1', undefined]) assert.equal(s.B.zglos(zly), false);
  for (let i = 0; i < 50; i++) s.B.zglos('start');
  assert.deepEqual(plain(s.wpisy), [{ kind: 'dzis-nowy', message: 'render', url: '/zawodnik.html' }, { kind: 'dzis-nowy', message: 'start', url: '/zawodnik.html' }]);
  const bezKorzenia = strona(); bezKorzenia.el['dzis-nowy'] = null;
  bezKorzenia.B.start();
  assert.deepEqual(plain(bezKorzenia.wpisy).map((x) => x.message), ['start']);
  const wybuch = strona(); wybuch.korzen.setAttribute = () => { throw new Error('x'); };
  assert.throws(() => wybuch.B.start(), 'wyjątek idzie do bloku DZIS-E0 1, który wraca do starego ekranu');
  assert.deepEqual(plain(wybuch.wpisy).map((x) => x.message), ['start']);
  assert.equal(wybuch.klasy.has('dzis-gotowy'), false); assert.equal(wybuch.korzen.hidden, true);
});

test('(6) granice: moduł czyta przez klienta bazy; DWA wyjątki od „tylko odczyt” (blizna-363): jeden update odczucia i jeden klucz pamięci telefonu; cały CSS tylko pod #dzis-nowy albo html.dzis-gotowy', () => {
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(kod, /fetch\(|XMLHttpRequest|sessionStorage\.(setItem|removeItem|clear)|indexedDB|\.cookie|sendBeacon|\.(insert|upsert|delete)\(|\.rpc\("(?!akcja_licznik|akcja_moj_wklad|spolecznosc_dzis|akcja_kafel_ukryj|trasy_pytanie)/, 'od blizna-464 także rpc trasy_pytanie (odczyt) i trasy_pytanie_odpowiedz (odpowiedź, wyłącznie po dotknięciu); żadnych własnych żądań, żadnego dopisywania ani kasowania (od blizna-406 także rpc spolecznosc_dzis, tylko odczyt; od blizna-439 akcja_kafel_ukryj, wyłącznie po dotknięciu „Zwiń”/„Rozwiń” Ulicy, jak w starym Dziś; pilnuje blizna-439)');
  assert.deepEqual(kod.match(/\.functions\.invoke\("[^"]*"[^\n]*/g), ['.functions.invoke("trasy-mapa-dociagnij", { body: {} })).then(null, function () {});'], 'od blizna-468 jedyne wywołanie funkcji Edge: po zapisanym „Tak” w karcie pytania o trasy');
  assert.deepEqual(kod.match(/\.update\([^\n]*/g), ['.update(zmiana).eq("id", stan.id).select("id")).then(function (wiersze) {'],'jedyny zapis: jeden wiersz po id, z odesłaniem id');
  assert.match(kod, /pytaj\(sb\.from\("training_logs"\)\.update\(zmiana\)/, 'i tylko w training_logs');
  assert.match(kod, /var zmiana = \{ feel: stan\.kod \}, kom = komentarzDoZapisu\(stan\.komentarz, notatka, stan\.doklej\);[^\n]*\n\s*if \(kom === false\) \{[^\n]*return; \}\n\s*if \(kom\) zmiana\.comment = kom;/, 'zapisywane pola: feel i comment tylko z reguły komentarzDoZapisu (od blizna-404; wcześniej: bez nadpisywania)');
  assert.deepEqual((kod.match(/localStorage\.[a-zA-Z]+\("[^"]*"/g) || []).sort(), ['localStorage.getItem("dn_jp_szkic_"', 'localStorage.getItem("dn_kadr"', 'localStorage.getItem("fr_skip_"', 'localStorage.removeItem("dn_jp_szkic_"', 'localStorage.setItem("dn_jp_szkic_"', 'localStorage.setItem("dn_kadr"', 'localStorage.setItem("fr_skip_"'],
    'trzy klucze pamięci telefonu: fr_skip_<id wpisu> (wspólny ze starym Dziś), od blizna-384 dn_kadr (które kadry już były), od blizna-404 dn_jp_szkic_<id wpisu> (odpowiedź bez sieci nie ginie)');
  assert.equal((kod.match(/localStorage/g) || []).length, 10, 'od blizna-439 czwarty klucz: bm_akcja_ukryta_<slug>_<konto> (zwinięcie Ulicy, ten sam co stary Dziś, js/akcja.mjs)');
  assert.deepEqual(kod.match(/localStorage\.[a-zA-Z]+\(kluczZwiniecia\(dn\)/g), ['localStorage.getItem(kluczZwiniecia(dn)', 'localStorage.setItem(kluczZwiniecia(dn)', 'localStorage.removeItem(kluczZwiniecia(dn)'], 'klucz zwinięcia tylko przez kluczZwiniecia');
  assert.deepEqual([...new Set(kod.match(/\bss\.[a-zA-Z]+|sessionStorage\.[a-zA-Z]+/g) || [])].sort(), ['ss.getItem', 'ss.key', 'ss.length'], 'pamięć karty tylko do ODCZYTU pogody (wpisy „weather:” starego Dziś), blizna-384');
  assert.equal((kod.match(/sessionStorage/g) || []).length, 1);
  const s = strona(); s.B.start();
  const css = s.style[0].textContent;
  const arkusze = () => s.style.filter((x) => x.id === 'dzis-nowy-css').length;   // od blizna-505 head.appendChild dostaje też skrypt katalogu scen
  assert.equal(arkusze(), 1); s.B.start(); assert.equal(arkusze(), 1, 'arkusz wstawiany raz');
  const klatki = css.match(/@keyframes [^{]+/g) || [];
  for (const k of klatki) assert.match(k, /^@keyframes dn-[a-z-]+$/, 'animacja spoza nowego Dziś: ' + k);   // nazwy animacji są globalne, więc z własnym przedrostkiem
  const selektory = css.replace(/@keyframes [^{]+\{(?:[^{}]*\{[^}]*\})*\}/g, '').replace(/@(media|supports)[^{]*\{/g, '').replace(/\{[^}]*\}/g, ',').split(',').map((x) => x.trim().replace(/^\}/, '')).filter(Boolean);   // „}” na początku = koniec reguły @media
  assert.ok(selektory.length >= 25);
  for (const x of selektory) assert.ok(/^(#dzis-nowy\b|html\.dzis-gotowy(\.dzis-na-dzis)? )/.test(x), 'selektor poza nowym Dziś: ' + x);
  assert.match(css, /html\.dzis-gotowy\.dzis-na-dzis body > \.topbar,html\.dzis-gotowy\.dzis-na-dzis body > #okienko-pole\{display:none!important\}/, 'stary pasek i pole Zapytaj schowane tylko na Dziś');
});
