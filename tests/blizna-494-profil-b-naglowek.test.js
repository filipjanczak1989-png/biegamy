/* BLIZNA 494 (Filip 4.12, Profil B paczka 1 — nagłówek; plansza zatwierdzona z poprawkami): profil.html.
   Okładka = jedna statyczna scena pory roku z katalogu 491 (bez rotacji, bez _pHero*); awatar, imię, miasto/trener i „N obserwujących” w jednym bloku;
   liczby Treningi · km w roku · seria tygodni; wiersz przycisków (własny: Edytuj + Znajomi · N z kropką; cudzy i tryb C: Znajomi / Obserwuj / Napisz);
   skróty Wyzwania · Czat · Starty tylko u siebie; pasek odznak z katalogu 484; ⚙ w rogu otwiera istniejące Ustawienia jako warstwę bmWarstwa (wstecz zamyka);
   strzałka wstecz 44 px. Bez zmian w zawodnik.html (hash 336) i w bazie; ID deep-linków Ustawień bez zmian. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const P = czytaj('profil.html'), SCENY = czytaj('js/sceny-katalog.js'), ODZ = czytaj('js/odznaki-katalog.js'), SB = czytaj('sb.js');
const fn = (n) => { let a = P.indexOf('\nasync function ' + n + '(') + 1; if (a <= 0) a = P.indexOf('\nfunction ' + n + '(') + 1; assert.ok(a > 0, n); return P.slice(a, P.indexOf('\n}', a) + 2); };
const css = (sel) => { const a = P.indexOf('\n' + sel + '{'); assert.ok(a >= 0, sel); return P.slice(a, P.indexOf('}', a) + 1); };
const sceny = () => { const w = {}; vm.runInNewContext(SCENY, { window: w, Date, Math }); return w.BM_SCENY; };
const tyle = () => new Promise((r) => setImmediate(r));

test('(1) okładka: jedna statyczna scena z katalogu 491, wymiary stałe; bez slideshow (_pHero*, setInterval, kropki, strzałki)', () => {
  assert.ok(P.includes('<div class="p-hero-tile pb-okladka">'));
  assert.ok(P.includes('<img id="pb-scena" class="pb-scena" alt="" width="714" height="458" sizes="100vw" decoding="async">'));
  assert.match(css('.pb-okladka'), /^\n\.pb-okladka\{height:150px;/); assert.match(css('.pb-scena'), /position:absolute;inset:0;width:100%;height:100%;object-fit:cover;/);
  assert.ok(P.includes('<script src="js/sceny-katalog.js"></script><script src="js/odznaki-katalog.js"></script>'), 'katalogi przed skryptami strony, bez ?v=');
  assert.ok(P.indexOf('js/sceny-katalog.js') < P.indexOf('<div class="p-tiles-row">'));
  assert.doesNotMatch(P, /_pHero|p-hero-dot|p-hero-bg|p-hero-layer|p-hero-inner/, 'slideshow usunięty');
  const kod = 'var _okladkaScena = null;\n' + fn('_okNazwaOk') + fn('_okAutomat') + fn('_pbScena');   // blizna-504: okładka = zapisana scena albo automat z daty
  assert.doesNotMatch(kod, /setInterval|setTimeout|Math\.random/, 'bez timerów i losowania');
  const wybrane = [];
  const img = { style: {}, complete: false, naturalWidth: 0, removeAttribute(k) { delete this[k]; } };
  const S = sceny(), okno = { BM_SCENY: { wybierz: (d, t) => { wybrane.push([d, t]); return S.wybierz(d, t); } } };
  vm.runInNewContext(kod + '\n_pbScena();', { window: okno, document: { getElementById: (id) => (id === 'pb-scena' ? img : null) }, Date });
  const d = new Date(), p2 = (n) => (n < 10 ? '0' : '') + n, dzis = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  assert.deepEqual(wybrane, [[dzis, '']], 'scena z dzisiejszej daty lokalnej, bez typu');
  const sc = S.wybierz(dzis, ''); assert.equal(img.src, sc.src); assert.equal(img.srcset, sc.srcset);
  img.onload(); assert.equal(img.style.opacity, '1'); img.onerror(); assert.equal(img.src, undefined, 'błąd: gradient kontenera');
  const pusty = { style: {}, removeAttribute() {} }; vm.runInNewContext(kod + '\n_pbScena();', { window: {}, document: { getElementById: () => pusty }, Date }); assert.equal(pusty.src, undefined, 'bez katalogu bez błędu');
});

test('(2) kolejność nagłówka: okładka (⚙ w rogu) → awatar → imię → miasto/trener/obserwujący → liczby → przyciski → skróty → pasek odznak', () => {
  const kolej = ['class="p-hero-tile pb-okladka"', 'id="p-tile-settings"', 'class="avatar-wrap"', 'id="profile-name"', 'id="pb-miasto"', 'id="pb-trener"', 'id="ps-followers-item"', 'class="profile-stats"',
    'id="ps-logs"', 'id="ps-km"', 'id="ps-seria"', 'id="pb-wlasne"', 'id="action-btns"', 'class="p-nav-grid"', 'id="pb-odz"', 'id="ptabs"'].map((x) => { const i = P.indexOf(x); assert.ok(i >= 0, x); return i; });
  for (let i = 1; i < kolej.length; i++) assert.ok(kolej[i] > kolej[i - 1], 'kolejność, pozycja ' + i);
  assert.ok(P.includes('<button type="button" id="p-tile-settings" class="pb-zebat" aria-label="Ustawienia" onclick="openSettings()" style="display:none;">⚙</button>'));
  assert.ok(P.includes("var stTile=document.getElementById('p-tile-settings');if(stTile)stTile.style.display='flex';"), '⚙ tylko na własnym profilu');
  assert.ok(P.includes('<button type="button" class="pb-obs" id="ps-followers-item" onclick="openFollowersList()"><span id="ps-followers"'), '„N obserwujących” pod imieniem; etykieta „obserwujących”');
  assert.doesNotMatch(P, />s*Obserwujes*</, 'stara etykieta „Obserwuje” zniknęła'); assert.ok(P.includes('</span> obserwujących</button>'));
  const stats = P.slice(P.indexOf('<div class="profile-stats">'), P.indexOf('<div class="pb-wlasne"'));
  assert.deepEqual([...stats.matchAll(/class="ps-lbl"[^>]*>([^<]+)</g)].map((m) => m[1]), ['Treningi', 'km w roku', 'seria tyg.']);
  assert.ok(P.includes('id="profile-name"') && P.indexOf('class="avatar-wrap"') < P.indexOf('class="pb-kto"'), 'imię obok awatara');
  assert.match(css('.hero-back'), /width:44px;height:44px;/, 'strzałka wstecz 44 px'); assert.match(css('.pb-zebat'), /width:44px;height:44px;/);
  assert.match(css('.ps-lbl'), /font-size:12px;/); assert.match(css('.p-nav-tile .lbl'), /font-size:12px;/); assert.match(css('.pb-et'), /font:500 12px/);
  assert.match(css('.pb-btn'), /min-height:44px;/); assert.match(css('.pb-et button'), /min-height:44px;/);
});

test('(3) skróty: tylko Wyzwania · Czat · Starty; bez kafli Odznaki, Ciało i Ustawienia; pokazywane tylko własnemu profilowi; deep-linki i ID Ustawień bez zmian', () => {
  const blok = P.slice(P.indexOf('<div class="p-nav-grid"'), P.indexOf('<!-- PASEK ODZNAK'));
  assert.deepEqual([...blok.matchAll(/data-kafel="([a-z]+)"/g)].map((m) => m[1]), ['wyzwania', 'czat', 'starty']);
  assert.ok(P.includes('<div class="p-nav-grid" style="display:none;">'));
  assert.ok(P.includes("var ng0=document.querySelector('.p-nav-grid');if(ng0)ng0.style.display='grid';"));
  assert.match(css('.p-nav-grid'), /grid-template-columns:repeat\(3,1fr\);/);
  for (const k of ['odznaki', 'cialo', 'ustawienia']) assert.ok(!P.includes('data-kafel="' + k + '"'), k);
  for (const id of ['icu-section', 'danger-zone', 'haslo-section', 'settings-city', 'coach-section', 'settings-overlay']) assert.equal((P.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  for (const o of ["_open==='usuwanie'", "_open==='icu'", "_open==='miasto'", "_open==='haslo'"]) assert.ok(P.includes(o), o);
  assert.ok(P.includes("['.p-tiles-row','.profile-stats','.p-nav-grid']"), 'widok publiczny (wylogowany) chowa okładkę, liczby i skróty');
});

test('(4) liczby: km w bieżącym roku (tylko biegi), seria = tygodnie pn–nd z rzędu z ≥ 1 treningiem; od bieżącego tygodnia, a gdy pusty — od poprzedniego; „+” przy obciętych danych', () => {
  const f = vm.runInNewContext(fn('_pbLiczby') + '\n_pbLiczby;', { isRunType: (t) => /bieg|spokojny|tempo|interwa|wybieg/i.test(String(t)), Math, Date, Infinity, isNaN });
  const L = (ds, km, typ) => ({ logged_at: ds + 'T10:00:00', distance_km: String(km), training_type: typ || 'Spokojny' });
  const teraz = new Date('2026-12-03T12:00:00');   // czwartek; tydzień pn 30.11 – nd 6.12
  let w = f([L('2026-12-01', 8.2), L('2026-11-24', 6), L('2026-11-17', 10), L('2026-11-03', 12)], teraz);
  assert.equal(w.seria, 3, 'tygodnie 30.11, 23.11 i 16.11 z rzędu; 2.11 po przerwie nie liczy się'); assert.equal(w.km, 36, 'km w 2026');
  w = f([L('2026-11-25', 5), L('2026-11-18', 5)], teraz); assert.equal(w.seria, 2, 'bieżący tydzień pusty: seria liczona od poprzedniego, nie pęka');
  w = f([L('2026-11-11', 5)], teraz); assert.equal(w.seria, 0, 'przerwa ponad tydzień: seria 0');
  w = f([L('2025-12-30', 20), L('2026-01-04', 7)], teraz); assert.equal(w.km, 7, 'km tylko z bieżącego roku');
  w = f([L('2026-12-02', 40, 'Rower'), L('2026-12-02', 5, 'Spokojny')], teraz); assert.equal(w.km, 5, 'rower nie liczy się do km'); assert.equal(w.seria, 1, 'ale liczy się do serii (dowolny trening)');
  w = f([L('2026-12-02', 40, 'Rower')], teraz); assert.equal(w.seria, 1, 'sam rower też podtrzymuje serię'); assert.equal(w.km, 0);
  assert.equal(f([], teraz).seria, 0); assert.equal(f(null, teraz).km, 0);
  const pn = (ds) => f([L(ds, 1)], new Date(ds + 'T23:00:00')).seria; assert.equal(pn('2026-11-30'), 1, 'poniedziałek'); assert.equal(pn('2026-12-06'), 1, 'niedziela');
  const wiele = []; for (let i = 0; i < 1000; i++) wiele.push(L(new Date(Date.UTC(2026, 11, 3) - i * 7 * 864e5).toISOString().slice(0, 10), 1));
  assert.equal(f(wiele, teraz).plus, true, 'pełny limit i seria do najstarszego tygodnia: „+”'); assert.equal(f(wiele.slice(0, 3), teraz).plus, false);
  const ls = fn('loadStats'); assert.match(ls, /count: nTr/); assert.ok(ls.includes("lbl.textContent = 'km w ' + new Date().getFullYear();"), 'etykieta z rokiem'); assert.match(ls, /\.gte\('logged_at', od\.toISOString\(\)\)/); assert.match(ls, /_canSeeFull \? 'training_logs' : 'public_training_logs'/, 'cudzy: widok public_training_logs');
  assert.ok(P.includes("if (!window.bmBladSieci(frErr)) document.getElementById('ps-friends').textContent = fr?.length || 0;"), 'licznik znajomych (w przycisku) dalej z loadStats');
});

test('(5) przyciski: własny profil „Edytuj profil” + „Znajomi · N” z kropką zaproszeń; cudzy i tryb C — wiersz Znajomi / Obserwuj / Napisz (teksty i klasy bez zmian)', () => {
  assert.ok(P.includes('<button type="button" class="pb-btn g" onclick="openSettings()">Edytuj profil</button>'));
  assert.ok(P.includes('Znajomi · <span id="ps-friends">—</span><i class="pb-dot" id="pb-znajomi-dot"></i></button>'));
  assert.ok(P.includes("var b2=document.getElementById('pb-znajomi-dot');if(b2)b2.style.display=((r.count||0)>0?'block':'none');"), 'kropka zaproszeń razem z kropką zakładki');
  assert.ok(fn('renderActionBtns').includes('el.innerHTML = `<div>${friendBtn}${followBtn}${msgBtn}</div>`;'));
  assert.match(css('.action-btns>div'), /flex-direction:row;/); assert.match(css('.pb-wlasne'), /display:none;/);
  const el = { innerHTML: '' }, ctx = { _isOwnProfile: false, _friendStatus: 'accepted', _isFollowing: true, document: { getElementById: () => el } };
  vm.runInNewContext(fn('renderActionBtns') + '\nrenderActionBtns();', ctx);
  assert.deepEqual([...el.innerHTML.matchAll(/class="(btn-[a-z ]+)"[^>]*>\s*([^<]*?)\s*(?:<svg|<\/button>)/g)].map((m) => m[1] + ' | ' + m[2].replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 2), ['btn-friend friends | ✓ Znajomi', 'btn-follow following | ✓ Obserwujesz']);
  assert.match(el.innerHTML, /btn-msg/); ctx._isOwnProfile = true; vm.runInNewContext(fn('renderActionBtns') + '\nrenderActionBtns();', ctx); assert.equal(el.innerHTML, '', 'własny: kontener cudzych przycisków pusty');
});

test('(6) ⚙ i „Edytuj profil” otwierają Ustawienia jako warstwę bmWarstwa: wstecz zamyka je zamiast wychodzić z profilu; ×, tło i zapis cofają wpis historii', async () => {
  const BM = SB.slice(SB.indexOf('  window.bmWarstwa = (function () {'), SB.indexOf('\n  })();', SB.indexOf('  window.bmWarstwa = (function () {')) + 7);
  const wpisy = [{ state: null }]; let poz = 0; const nasl = [];
  const history = { pushState(st) { wpisy.splice(poz + 1); wpisy.push({ state: st }); poz++; }, back() { if (poz > 0) { poz--; const ev = { state: wpisy[poz].state }; nasl.forEach((f) => f(ev)); } } };
  const klasy = new Set(), ov = { classList: { add: (c) => klasy.add(c), remove: (c) => klasy.delete(c) } }, body = { style: {} };
  const el = {}; const ge = (id) => (id === 'settings-overlay' ? ov : (el[id] = el[id] || { style: {} }));
  const okno = { addEventListener: (t, f) => { if (t === 'popstate') nasl.push(f); } };
  const ctx = vm.createContext({ window: okno, history, document: { getElementById: ge, body }, _isCoach: false, _isOwnProfile: true, sprawdzUkrytaAkcje() {}, wczytajBlokady() {}, odswiezPush() {}, checkIntervalsStatus: () => Promise.resolve(), Promise });
  vm.runInContext(BM, ctx);
  vm.runInContext('var _ustWarstwa = null;\n' + fn('openSettings') + '\n' + fn('closeSettings') + '\n' + fn('_zamknijUstawienia'), ctx);
  vm.runInContext('openSettings();', ctx); assert.ok(klasy.has('open')); assert.equal(poz, 1, 'jeden wpis historii');
  vm.runInContext('openSettings();', ctx); assert.equal(poz, 1, 'ponowne otwarcie nie dokłada wpisu');
  history.back(); assert.ok(!klasy.has('open'), 'wstecz zamyka Ustawienia'); assert.equal(poz, 0, 'strona zostaje'); assert.equal(body.style.overflow, '');
  vm.runInContext('openSettings();', ctx); vm.runInContext('closeSettings();', ctx); assert.ok(!klasy.has('open')); assert.equal(poz, 0, '× / tło cofają wpis');
  vm.runInContext('closeSettings();', ctx); assert.equal(poz, 0, 'zamknięcie zamkniętych: bez skutku ubocznego');
  assert.ok(P.includes('function handleSettingsClick(e) {\n  if (e.target === document.getElementById(\'settings-overlay\')) closeSettings();'), 'tło przez closeSettings');
});

test('(7) pasek odznak: najnowsze zdobyte z katalogu 484 (grafika, kształt, wstążka poziomu); bez odznak, bez katalogu albo przy błędzie paska nie ma; własny profil ma „WSZYSTKIE ›”', async () => {
  const okno = {};
  const BADGES = vm.runInNewContext(ODZ + '\nBADGES', { window: okno });   // BADGES to const klasycznego skryptu: czytamy go z jego własnego kontekstu
  const box = { style: {} }, lista = { innerHTML: '' };
  const uruchom = async (dane, blad, bezKatalogu) => {
    box.style = {}; lista.innerHTML = '';
    const sb = { from: () => ({ select: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: dane, error: blad || null }) }) }) }) }) };
    const w = bezKatalogu ? {} : okno;
    await vm.runInNewContext(fn('loadOdznakiPasek') + '\nloadOdznakiPasek();', { sb, _targetId: 'x', BADGES: bezKatalogu ? undefined : BADGES, window: w, document: { getElementById: (id) => (id === 'pb-odz' ? box : id === 'pb-odz-lista' ? lista : null) }, escHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])) });
  };
  await uruchom([{ badge_id: 'dwucyfrowy' }, { badge_id: 'pierwsza_5tka' }, { badge_id: 'nie_ma_takiej' }, { badge_id: 'streak_7' }, { badge_id: 'wracam_do_gry' }]);
  assert.equal(box.style.display, 'block'); assert.equal((lista.innerHTML.match(/class="pb-o"/g) || []).length, 4, 'obce id pominięte');
  assert.match(lista.innerHTML, /assets\/ui\/odznaki\/dystans-10-96\.webp/); assert.match(lista.innerHTML, /srcset="assets\/ui\/odznaki\/dystans-10-96\.webp 1\.71x/); assert.match(lista.innerHTML, /border-radius:50%;/);
  assert.match(lista.innerHTML, /class="bm-odz-wst"/, 'wstążka poziomu rodziny'); assert.ok(lista.innerHTML.indexOf('dystans-10') < lista.innerHTML.indexOf('dystans-5-'), 'kolejność z bazy (najnowsze pierwsze)');
  await uruchom([]); assert.equal(box.style.display, undefined, 'bez odznak'); await uruchom(null, { message: 'x' }); assert.equal(box.style.display, undefined, 'błąd'); await uruchom([{ badge_id: 'dwucyfrowy' }], null, true); assert.equal(box.style.display, undefined, 'bez katalogu');
  const sel = fn('loadOdznakiPasek'); assert.match(sel, /\.eq\('athlete_id', _targetId\)\.order\('earned_at', \{ ascending: false \}\)\.limit\(30\)/);
  assert.ok(P.includes('<button type="button" id="pb-odz-wszystkie" onclick="_tileOdznaki()" style="display:none;">WSZYSTKIE ›</button>'));
  assert.ok(P.includes("var ow0=document.getElementById('pb-odz-wszystkie');if(ow0)ow0.style.display='block';"), '„WSZYSTKIE” tylko u siebie');
  assert.ok(P.includes('  loadBadges();\n  loadOdznakiPasek();'));
});

test('(8) miasto i trener w nagłówku; karta miasta cudzego profilu schowana; zawodnik.html i baza bez zmian w tej paczce', () => {
  const kod = fn('loadProfile');
  assert.match(kod, /_mi\.textContent = _c \? '📍 ' \+ _c : ''; _mi\.hidden = !_c;/); assert.match(kod, /const _trN = _isOwnProfile && ath && ath\.coach_id && _cv \? String\(_cv\.textContent \|\| ''\)\.trim\(\) : '';/);
  assert.ok(kod.indexOf('renderCoach(ath);') < kod.indexOf('const _cv = document.getElementById'), 'nazwa trenera czytana po renderCoach');
  assert.ok(P.includes('#profile-city{display:none!important;}'));
  assert.ok(!/(klub|club)['"]?\s*[:=]/i.test(fn('loadProfile')), 'nagłówek nie czyta klubu (kolumny nie ma w bazie)');
});
