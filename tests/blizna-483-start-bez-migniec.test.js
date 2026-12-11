/* BLIZNA 483 (Filip 2.12 18:37): „od pierwszej klatki nowy wygląd, bez mignięć i skoków” — Dziś, Społeczność, Kalendarz.
   Zmierzone taśmą klatek (co 100 ms, 360×640, zwykłe i wolne łącze z CPU ×4, pierwsze wejście i kolejne z Service Workerem), main fa38f796:
   1) Dziś: bez świeżej kopii decyzji (pierwsze wejście, przerwa > 24 h) stary ekran wisiał do initAuth + RPC dzis_wersja (6 s zwykle, 10,7 s wolno);
      z kopią stare kafle i nagłówek były widać 0,3–1 s, bo chowała je dopiero klasa dzis-gotowy z modułu, a moduł zawsze dochodzi po pierwszym rysowaniu.
   2) Społeczność z innej strony (?tab=social): stare Dziś → nowe Dziś (moduł bez wiedzy o ?tab) → Społeczność po 4,8 s; sekcja stała za skryptami.
   3) Kalendarz: wpisana na sztywno etykieta „30 Mar — 5 Kwi 2026”, tabela z HTML, a właściwy widok dopiero po danych; „Brak celów” przesuwał nagłówek.
   Poprawka: decyzja w nagłówku bez bazy (RPC tylko jako awaryjny wyłącznik), rama w kształcie szkieletu do czasu modułu (html.dzis-czeka),
   Społeczność od pierwszej klatki (atrybut data-start-tab, sekcja tuż za korzeniem nowego Dziś, styl B od razu), Kalendarz: widok, zakładka i etykieta
   z nagłówka strony. Taśmy przed/po: Downloads\biegamy-podglady\dzis\tasma\plansza-przed.png i plansza-po.png. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZAW = czytaj('zawodnik.html');
const KAL = czytaj('kalendarz.html');
const MODUL = czytaj('js/dzis-nowy.mjs');
const SPOL = czytaj('js/spolecznosc-nowa.mjs');
const blok = (nr) => { const m = ZAW.match(new RegExp('<!-- DZIS-E0 ' + nr + ' początek[\\s\\S]*?<!-- DZIS-E0 ' + nr + ' koniec -->')); assert.ok(m, 'blok DZIS-E0 ' + nr); return m[0]; };

/* atrapa nagłówka zawodnik.html (blok DZIS-E0 1): klasy, atrybuty <html>, magazyn ze szpiegiem, adres, rpc, dociąganie skryptu i zegary z czasem */
function naglowek({ token = true, kopia = null, search = '', hash = '', rpc = null } = {}) {
  const klasy = new Set(), atr = new Map(), magazyn = new Map(), zapisy = [], skrypty = [], zegary = [];
  const UID = 'u-test';
  if (token) magazyn.set('sb-afqojgkaveykxbltxzwm-auth-token', JSON.stringify({ user: { id: UID } }));
  if (kopia) magazyn.set('bm_dzis_wersja_' + UID, JSON.stringify(kopia));
  const st = (f, ms) => { zegary.push({ f, ms }); return zegary.length; };
  const w = {
    localStorage: { getItem: (k) => (magazyn.has(k) ? magazyn.get(k) : null), setItem: (k, v) => { zapisy.push(['set', k]); magazyn.set(k, String(v)); }, removeItem: (k) => { zapisy.push(['remove', k]); magazyn.delete(k); } },
    location: { search, hash, pathname: '/zawodnik.html' }, setTimeout: st, clearTimeout: () => {},
  };
  const d = { documentElement: { classList: { add: (c) => klasy.add(c), remove: (c) => klasy.delete(c), contains: (c) => klasy.has(c) }, setAttribute: (k, v) => atr.set(k, String(v)), removeAttribute: (k) => atr.delete(k) },
    createElement: () => ({}), head: { appendChild: (el) => skrypty.push(el) } };
  if (rpc) w.sb = { rpc: () => rpc() };
  const kod = blok(1).match(/<script>([\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(kod, { window: w, document: d, URLSearchParams, JSON, Date, Promise, setTimeout: st, clearTimeout: w.clearTimeout });
  return { w, klasy, atr, zapisy, skrypty, zegary, magazyn, UID };
}
const odczekaj = () => new Promise((r) => setImmediate(r));

test('(1) Dziś: decyzja w nagłówku, bez czekania na bazę — każda sesja ma nowe Dziś i ramę od pierwszej klatki; ?tab=social, #sponsor i #log-list bez ramy', () => {
  const s = naglowek();
  assert.deepEqual([...s.klasy].sort(), ['dzis-czeka', 'dzis-nowy'], 'klasy przed pierwszym malowaniem');
  assert.equal(s.skrypty.length, 1, 'moduł dociągany od razu'); assert.deepEqual(s.zapisy, [], 'bez zapisów'); assert.equal(s.atr.size, 0);
  const sp = naglowek({ search: '?tab=social' });
  assert.equal(sp.klasy.has('dzis-nowy'), true); assert.equal(sp.klasy.has('dzis-czeka'), false, 'Społeczność: bez ramy Dziś');
  assert.equal(sp.atr.get('data-start-tab'), 'social', 'sekcja Społeczności od pierwszej klatki');
  for (const [opis, o] of [['?tab=forma', { search: '?tab=forma' }], ['?tab=home', { search: '?tab=home' }]]) {
    const x = naglowek(o); assert.equal(x.atr.size, 0, opis + ': tylko Społeczność dostaje atrybut startu');
  }
  assert.equal(naglowek({ search: '?tab=home' }).klasy.has('dzis-czeka'), true, '?tab=home to Dziś');
  for (const hash of ['#sponsor', '#log-list']) {
    const x = naglowek({ hash }); assert.equal(x.klasy.has('dzis-nowy'), true); assert.equal(x.klasy.has('dzis-czeka'), false, hash + ': moduł ustąpi, więc bez ramy');
  }
  for (const [opis, o] of [['?dzis=stary', { search: '?dzis=stary' }], ['wyłącznik „stary”', { kopia: { w: 'stary', t: 1 } }], ['bez sesji', { token: false }]]) {
    const x = naglowek(o); assert.equal(x.klasy.size, 0, opis + ': stary ekran'); assert.equal(x.skrypty.length, 0, opis);
  }
  assert.equal(naglowek({ search: '?dzis=stary&tab=social' }).atr.get('data-start-tab'), 'social', 'stary ekran też wchodzi do Społeczności od razu');
});

test('(2) nigdy pusty ekran: błąd modułu albo zawieszone pobieranie (10 s, wolne łącze 2.12: 4–5 s) zdejmuje i nowe Dziś, i ramę', async () => {
  for (const jak of ['onerror', 'onload', 'limit']) {
    const s = naglowek();
    if (jak === 'limit') {
      const z = s.zegary.find((x) => x.ms === 10000); assert.ok(z, 'limit modułu 10 s'); z.f();
    } else s.skrypty[0][jak]();   // onload bez window.BM_DZIS = plik doszedł, ale to nie moduł
    assert.equal(s.klasy.size, 0, jak + ': stary ekran zamiast ramy');
  }
  assert.ok(!naglowek().zegary.some((x) => x.ms === 3000), 'dawny limit 3 s zdejmował nowe Dziś na wolnym łączu, zanim moduł doszedł');
  const st = naglowek({ rpc: async () => ({ data: 'stary', error: null }) });
  st.w._dzisDecyzja(); await odczekaj();
  assert.equal(st.klasy.size, 0, 'odpowiedź „stary” zdejmuje też ramę');
  assert.equal(JSON.parse(st.magazyn.get('bm_dzis_wersja_' + st.UID)).w, 'stary', 'wyłącznik zapamiętany do najbliższego „nowy”');
});

test('(3) CSS ramy: czekanie chowa wszystko, co chowa gotowy ekran, plus stary nagłówek i pole Okienka; rama ma pudełka szkieletu modułu', () => {
  const css = blok(2).match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  const gotowy = [...css.matchAll(/html\.dzis-nowy\.dzis-gotowy body > ([#.][\w-]+)/g)].map((m) => m[1]);
  const czeka = new Set([...css.matchAll(/html\.dzis-nowy\.dzis-czeka body > ([#.][\w-]+)/g)].map((m) => m[1]));
  assert.ok(gotowy.length >= 16);
  for (const e of gotowy.concat(['.topbar', '#okienko-pole'])) assert.ok(czeka.has(e), 'przy czekaniu widać stary element: ' + e);
  assert.match(css, /html\.dzis-nowy\.dzis-czeka #dzis-nowy\[hidden\]\{display:block!important;padding:4px 16px 8px\}/, 'korzeń widoczny przy czekaniu, z wcięciem modułu');
  assert.match(css, /#dzis-nowy \.dn-rama\{display:none\}/); assert.match(css, /html\.dzis-nowy\.dzis-czeka #dzis-nowy \.dn-rama\{display:block\}/);
  assert.match(ZAW, /<div id="dzis-nowy" hidden><div class="dn-rama" aria-hidden="true"><i class="dn-r-n"><b><\/b><\/i><i class="dn-r-tp"><\/i><i class="dn-r-rz"><b><\/b><b><\/b><\/i><i class="dn-r-t"><\/i><i class="dn-r-k"><\/i><i class="dn-r-k"><\/i><\/div><\/div>/);
  const wys = (k) => { const m = css.match(new RegExp('#dzis-nowy \\.dn-rama \\.' + k + '\\{[^}]*height:(\\d+)px')); assert.ok(m, k); return Number(m[1]); };
  assert.deepEqual([wys('dn-r-n'), wys('dn-r-tp'), wys('dn-r-rz'), wys('dn-r-t'), wys('dn-r-k')], [128, 52, 48, 147, 99], 'wysokości zmierzone w szkielecie modułu 2.12 (360 i 390 px)');
  const reg = (sel) => { const m = MODUL.match(new RegExp('#dzis-nowy \\.' + sel + '\\{([^}]*)\\}')); assert.ok(m, sel); return m[1]; };
  assert.match(reg('dn-tp'), /min-height:52px;margin:0 0 8px;[^}]*border:1px solid var\(--st-karta2\);border-radius:14px;background:var\(--st-karta\)/, 'pasek tygodnia modułu = rama');
  assert.match(reg('dn-okr'), /width:48px;height:48px;border-radius:50%;border:1px solid var\(--st-linia2\);background:var\(--st-karta\)/, 'kółko modułu = rama');
  assert.match(reg('dn-zapytaj'), /min-height:44px;[^}]*border-radius:24px;[^}]*border:1px solid var\(--st-linia2\);background:var\(--st-karta\)/, 'Zapytaj modułu = rama');
  assert.match(reg('dn-kafel'), /background:var\(--st-karta\);border:1px solid var\(--st-karta2\);border-radius:18px/, 'karta modułu = rama');
  assert.match(css, /#dzis-nowy \.dn-rama i\{[^}]*margin:0 0 8px;border:1px solid var\(--st-karta2\);border-radius:18px;background:var\(--st-karta\)\}/);
});

test('(4) moduł: rama kończy się przy pokaz() i stop(); przed pierwszym showSection() sekcję mówi adres (?tab=social to nie Dziś)', () => {
  const ciało = (nazwa) => { const a = MODUL.indexOf('  function ' + nazwa + '() {'); assert.ok(a > 0, nazwa); return MODUL.slice(a, MODUL.indexOf('\n  }\n', a)); };
  assert.ok(ciało('pokaz').includes('html().classList.remove("dzis-czeka");'), 'pokaz zdejmuje ramę');
  assert.ok(ciało('stop').includes('html().classList.remove("dzis-czeka");'), 'stop zdejmuje ramę (stary ekran, nie pusty)');
  const kod = ciało('naDzis') + '\n  }';
  const naDzis = (w) => vm.runInNewContext(kod + '\nnaDzis();', { w, URLSearchParams });
  assert.equal(naDzis({ location: { search: '' } }), true);
  assert.equal(naDzis({ location: { search: '?tab=home' } }), true);
  assert.equal(naDzis({ location: { search: '?tab=social' } }), false, 'nowe Dziś nie przykrywa Społeczności przed DOMContentLoaded');
  assert.equal(naDzis({ _currentSection: 'home', location: { search: '?tab=social' } }), true, 'po przełączeniu decyduje sekcja');
  assert.equal(naDzis({ _currentSection: 'social', location: { search: '' } }), false);
});

test('(5) Społeczność: sekcja tuż za korzeniem nowego Dziś (przed skryptami), styl B od pierwszej klatki, showSection zdejmuje atrybut startu', () => {
  const kor = ZAW.indexOf('<div id="dzis-nowy" hidden>'), sek = ZAW.indexOf('<div id="section-social" '), skr = ZAW.indexOf('<script src=');
  assert.ok(kor > 0 && sek > kor && sek - ZAW.indexOf('\n', kor) < 400, 'sekcja zaraz za korzeniem'); assert.ok(sek < skr, 'przed pierwszym synchronicznym skryptem');
  assert.equal((ZAW.match(/<div id="section-social" /g) || []).length, 1);
  const a = SPOL.indexOf('var CSS_SEKCJA ='), oryg = vm.runInNewContext(SPOL.slice(a + 'var CSS_SEKCJA ='.length, SPOL.indexOf(';\n', a)));
  const kopia = ZAW.match(/<style id="spol-b-sekcja">([\s\S]*?)<\/style>/)[1];
  assert.equal(kopia.split('\n')[0], oryg, 'kopia CSS sekcji w <head> = CSS_SEKCJA modułu znak w znak');
  assert.ok(kopia.includes('#section-social.spol-b #social-feed-content{display:none}#section-social.spol-b #spol-nowa[hidden]{display:block}'));
  const css2 = blok(2);
  assert.match(css2, /html\[data-start-tab="social"\] #section-social\{display:block!important\}/);
  assert.match(css2, /html\[data-start-tab="social"\] body > #dzis-nowy, /, 'przy wejściu w Społeczność nowe Dziś schowane');
  assert.match(css2, /html\[data-start-tab="social"\] body > #log-list, /);
  const fn = ZAW.slice(ZAW.indexOf('function showSection(name) {'), ZAW.indexOf('function showSection(name) {') + 200);
  assert.match(fn, /^function showSection\(name\) \{\n  document\.documentElement\.removeAttribute\('data-start-tab'\);/, 'pierwsza linia showSection');
  const skrSek = ZAW.slice(sek).match(/<script>([\s\S]*?)<\/script>/)[1];
  const sekcja = (klasy, search) => { const k = new Set(); vm.runInNewContext(skrSek, { document: { documentElement: { classList: { contains: (c) => klasy.includes(c) } }, getElementById: () => ({ classList: { add: (c) => k.add(c) } }) }, location: { search }, URLSearchParams }); return k.has('spol-b'); };
  assert.equal(sekcja(['dzis-nowy'], ''), true); assert.equal(sekcja(['dzis-nowy'], '?spol=stara'), false); assert.equal(sekcja([], ''), false);
  const skrBaner = ZAW.slice(ZAW.indexOf('<img id="social-banner-img"')).match(/<script>([\s\S]*?)<\/script>/)[1];
  const baner = (spolB) => { const i = { dataset: {}, style: {}, _src: 'stary.jpg', getAttribute() { return this._src; }, setAttribute(k, v) { this._src = v; } };
    vm.runInNewContext(skrBaner, { document: { getElementById: (id) => (id === 'social-banner-img' ? i : { classList: { contains: () => spolB } }) } }); return i; };
  const b = baner(true); assert.equal(b._src, 'assets/ui/spolecznosc/naglowek.webp'); assert.equal(b.dataset.stare, 'stary.jpg', '_spolWidok(false) ma do czego wrócić');
  assert.equal(baner(false)._src, 'stary.jpg');
  assert.ok(ZAW.includes("const cel = nowa ? 'assets/ui/spolecznosc/naglowek.webp' : b.dataset.stare;"), 'ten sam baner co w _spolWidok');
});

/* Kalendarz: skrypty z nagłówka i spod etykiety tygodnia, stały zegar (bomba dat: nigdy prawdziwe Date) */
const KAL_NAGL = KAL.match(/<script>(\(function \(\) \{ try \{ var h = document\.documentElement, r = [\s\S]*?)<\/script>/)[1];
const KAL_ETYK = KAL.slice(KAL.indexOf('id="week-label"')).match(/<script>([\s\S]*?)<\/script>/)[1];
function zegar(iso) { const T = new Date(iso + 'T12:00:00').getTime(); return class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } }; }
function kalStart({ search = '', zapisany = null } = {}) {
  const atr = new Map();
  vm.runInNewContext(KAL_NAGL, { document: { documentElement: { setAttribute: (k, v) => atr.set(k, v) } }, location: { search }, URLSearchParams,
    localStorage: { getItem: (k) => (zapisany && zapisany[k] !== undefined ? zapisany[k] : null) } });
  return atr;
}
function etykieta(dzis, widok, search = '') {
  const el = { textContent: '' };
  vm.runInNewContext(KAL_ETYK, { Date: zegar(dzis), location: { search }, URLSearchParams, document: { documentElement: { getAttribute: () => widok }, getElementById: () => el } });
  return el.textContent;
}

test('(6) Kalendarz: rola i widok przed pierwszym malowaniem tą samą regułą co _calView; setView przestawia atrybut; CSS pokazuje tylko ten widok', () => {
  const w = (o) => { const a = kalStart(o); return a.get('data-kal-rola') + '/' + a.get('data-kal-widok'); };
  assert.equal(w({}), 'athlete/mobile', 'zawodnik bez zapamiętanego widoku: tydzień');
  assert.equal(w({ zapisany: { calendarView_athlete: 'tiles' } }), 'athlete/tiles');
  assert.equal(w({ zapisany: { calendarView_athlete: 'classic' } }), 'athlete/mobile', 'zawodnik nie ma tabeli');
  assert.equal(w({ search: '?role=coach' }), 'coach/classic');
  assert.equal(w({ search: '?role=coach', zapisany: { calendarView_coach: 'mobile' } }), 'coach/mobile');
  assert.equal(w({ zapisany: { calendarView_athlete: 'cokolwiek' } }), 'athlete/mobile');
  const reg = KAL.slice(KAL.indexOf("const _calViewKey = 'calendarView_' + _urlRole;"), KAL.indexOf('function setView(v) {'));
  assert.match(reg, /if \(_urlRole === 'athlete' && \(_calViewStored === null \|\| _calViewStored === 'classic'\)\) _calViewStored = 'mobile';/, 'reguła w nagłówku = reguła strony');
  assert.match(reg, /let _calView = _calViewStored \|\| \(_urlRole === 'athlete' \? 'mobile' : 'classic'\);/);
  assert.match(KAL, /function setView\(v\) \{\n  if \(v === 'classic' && _urlRole === 'athlete'\) v = 'mobile';\n  document\.documentElement\.setAttribute\('data-kal-widok', v\);/);
  for (const r of ['html[data-kal-widok="mobile"] #classic-view, html[data-kal-widok="tiles"] #classic-view{display:none!important}',
    'html[data-kal-widok="mobile"] #mobile-view, html[data-kal-widok="tiles"] #tiles-view{display:block!important}',
    'html[data-kal-rola="athlete"] #vtab-classic{display:none!important}',
    'html[data-kal-widok="mobile"] #vtab-mobile, html[data-kal-widok="tiles"] #vtab-tiles, html[data-kal-widok="classic"] #vtab-classic{background:var(--st-akcent);color:#fff;border-color:var(--st-akcent);font-weight:700}',
    '#nav-goals-list:empty::before{content:"Brak celów";visibility:hidden;font-size:10px;font-family:DM Sans,sans-serif;letter-spacing:0.05em}']) assert.ok(KAL.includes(r), r);
  assert.ok(KAL.includes("list.innerHTML = '<span style=\"font-size:10px;color:var(--muted2);font-family:DM Sans,sans-serif;letter-spacing:0.05em;\">Brak celów</span>';"), 'miejsce na „Brak celów” ma te same wymiary co napis');
  assert.ok(KAL.indexOf('data-kal-widok') < KAL.indexOf('<body'), 'atrybut ustawiany w <head>');
});

test('(7) Kalendarz: etykieta bieżącego tygodnia od pierwszej klatki, w formacie widoku, który ją zaraz przepisze; 1., 31., zmiana roku, niedziela, ?date=', () => {
  assert.doesNotMatch(KAL, /30 Mar — 5 Kwi 2026/, 'zmyślona data usunięta');
  assert.ok(KAL.includes('<div class="week-label" id="week-label"></div>'));
  const przypadki = [['2026-12-02', 'mobile', '30 Lis — 6 Gru 2026'], ['2026-12-02', 'classic', '30 Lis — 6 Gru 2026'], ['2026-12-02', 'tiles', 'Grudzień 2026'],
    ['2026-12-08', 'mobile', '7 — 13 Gru 2026'], ['2026-12-08', 'classic', '7 Gru — 13 Gru 2026'], ['2026-12-31', 'mobile', '28 Gru — 3 Sty 2027'],
    ['2026-12-31', 'tiles', 'Grudzień 2026'], ['2027-01-01', 'mobile', '28 Gru — 3 Sty 2027'], ['2027-01-01', 'tiles', 'Styczeń 2027'],
    ['2026-11-01', 'mobile', '26 Paź — 1 Lis 2026'], ['2026-12-01', 'mobile', '30 Lis — 6 Gru 2026']];
  for (const [d, v, oczek] of przypadki) assert.equal(etykieta(d, v), oczek, d + ' ' + v);
  assert.equal(etykieta('2026-12-02', 'mobile', '?date=2026-03-05'), '2 — 8 Mar 2026', '?date= jak _initialDate');
  assert.equal(etykieta('2026-12-02', 'mobile', '?date=zle'), '30 Lis — 6 Gru 2026');
  /* format tygodnia = ten z renderMobile (wycięty z pliku i uruchomiony na tych samych dniach) */
  const a = KAL.indexOf("    const mNames = ['Sty','Lut','Mar'"), b = KAL.indexOf('  // Synchronizuj _tileMonth', a);
  const zRender = (p, k) => { const el = { textContent: '' }; vm.runInNewContext('const s = P, e = K, weekLbl = EL;\n' + KAL.slice(a, b).replace(/\n  }\s*$/, ''), { P: p, K: k, EL: el }); return el.textContent; };
  for (const [p, k, d] of [[[2026, 10, 30], [2026, 11, 6], '2026-12-02'], [[2026, 11, 7], [2026, 11, 13], '2026-12-08'], [[2026, 11, 28], [2027, 0, 3], '2026-12-31']])
    assert.equal(etykieta(d, 'mobile'), zRender(new Date(...p), new Date(...k)), 'format renderMobile ' + d);
  const el = { textContent: '' };
  vm.runInNewContext(KAL_ETYK, { Date: zegar('2026-12-02'), location: { search: '' }, URLSearchParams, document: { documentElement: { getAttribute: () => { throw new Error('x'); } }, getElementById: () => el } });
  assert.equal(el.textContent, '', 'błąd = pusta etykieta, nigdy zmyślona data');
});
