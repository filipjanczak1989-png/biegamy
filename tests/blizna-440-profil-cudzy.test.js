// Blizna #440 (1.12.2026) — cudzy profil (profil.html?id=…), zrzut Filipa 1.12 14:34.
//
//   Stan sprzed poprawki (kod z kwietnia–października 2026, nie regresja z paczek 431–437):
//   * zdjęcie przykrywało imię: ramka zdjęcia nie miała własnego rozmiaru, zdjęcie jest w niej pozycjonowane bezwzględnie, więc po ukryciu
//     inicjałów ramka miała 0 × 0 i zdjęcie 88 px spadało na imię;
//   * kafle Wyzwania / Czat / Odznaki / Ciało na cudzym profilu prowadziły do WŁASNYCH sekcji, a po schowaniu „Startów” i „Ustawień”
//     zostawał jeden kafel w drugim rzędzie;
//   * pasek Profil / Znajomi / Znajdź i licznik „Znajomi” otwierały MOICH znajomych i moją wyszukiwarkę;
//   * przyciski „+ Dodaj do znajomych” / „+ Obserwuj” w starym wyglądzie (DM Mono 10–11 px, 29–32 px wysokości).
//   Teraz: ramka 88 × 88, na cudzym profilu bez kafli i bez paska, przyciski jak w S-B4 (główny + wyciszony, 44 px).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const P = fs.readFileSync(path.join(__dirname, '..', 'profil.html'), 'utf8').replace(/\r\n/g, '\n');
const funkcja = (nazwa) => { const i = P.indexOf('function ' + nazwa + '('); assert.ok(i >= 0, nazwa); return P.slice(i, P.indexOf('\n}\n', i) + 3); };
const css = (sel) => { const m = new RegExp('\\n' + sel.replace(/[.]/g, '\\.') + '\\{([^}]*)\\}').exec(P); assert.ok(m, 'brak reguły ' + sel); return m[1]; };

test('(1) ramka zdjęcia ma własny rozmiar, więc zdjęcie nie spada na imię', () => {
  assert.match(css('.avatar-wrap'), /position:relative;flex-shrink:0;width:88px;height:88px;/);
  assert.match(css('.avatar'), /width:88px;height:88px;/, 'zdjęcie i ramka tej samej wielkości');
  assert.ok(P.includes('<img class="avatar" id="av-img" style="display:none;position:absolute;inset:0;" alt="">'), 'zdjęcie dalej wypełnia ramkę');
  assert.ok(P.indexOf('<div class="avatar-wrap">') < P.indexOf('<div class="profile-name" id="profile-name">'), 'imię pod wierszem ze zdjęciem');
});

test('(2) cudzy profil: bez kafli własnych sekcji, bez paska własnych zakładek; własny profil bez zmian', () => {
  const i = P.indexOf("  if (!_isOwnProfile) {\n    /* ⚠️ „Starty\" ZNIKA NA CUDZYM PROFILU"), j = P.indexOf('const [{ data: pubRow }, { data: podRow }]', i);
  assert.ok(i > 0 && j > i, 'blok cudzego profilu przed sprawdzeniem prywatności');
  const blok = P.slice(i, j);
  assert.ok(blok.includes("var _ng = document.querySelector('.p-nav-grid'); if (_ng) _ng.style.display = 'none';"));
  assert.ok(blok.includes("var _pt = document.getElementById('ptabs'); if (_pt) _pt.style.display = 'none';"));
  assert.ok(blok.includes("['tab-friends','tab-find'].forEach(function(id){ var el = document.getElementById(id); if (el) el.style.display = 'none'; });"));
  assert.equal(P.split("querySelector('.p-nav-grid'); if (_ng)").length - 1, 1, 'kafle chowa tylko ścieżka cudzego profilu');
  assert.equal(P.split('<div id="ptabs" style="padding:0;margin:0 0 14px;">').length - 1, 1);
  assert.ok(P.indexOf('<div id="ptabs"') < P.indexOf('<button id="ptab-friends"') && P.indexOf('<button id="ptab-friends"') < P.indexOf('<button id="ptab-find"') && P.indexOf('<div id="znajomi-overlay"') < P.indexOf('<div id="ptabs"'), 'blizna-498: uchwyt obejmuje dwie zakładki na ekranie Znajomi');
  assert.ok(P.includes('<div class="p-hero-tile pb-okladka">'), 'okładka u góry profilu zostaje (od blizna-494: jedna scena z katalogu 491)');
  for (const k of ['wyzwania', 'czat', 'starty']) assert.ok(P.includes('data-kafel="' + k + '"'), 'skrót na własnym profilu: ' + k);   // blizna-494: Odznaki mają pasek, Ciało jest na Dziś, Ustawienia pod ⚙
});

test('(3) zakładki „Znajomi” i „Znajdź” są moje: na cudzym profilu nie otwiera ich licznik ani adres', () => {
  const uruchom = (wlasny, tab) => {
    const stan = {}, el = (id) => (stan[id] = stan[id] || { style: {}, focus() { stan.fokus = true; } });
    let wczytano = 0;
    new Function('_isOwnProfile', 'document', 'loadProfileFriends', 'window', funkcja('switchProfileTab') + funkcja('otworzZnajomi') + funkcja('closeZnajomi') + funkcja('_zamknijZnajomi') + 'var _znWarstwa = null; document.body = { style: {} }; switchProfileTab(' + JSON.stringify(tab) + ');')(wlasny, { getElementById: (id) => { const e = el(id); e.classList = e.classList || { add() { e.otwarty = true; }, remove() { e.otwarty = false; } }; return e; } }, () => { wczytano++; }, {});
    return { stan, wczytano };
  };
  const cudzy = uruchom(false, 'friends');
  assert.equal(cudzy.wczytano, 0, 'na cudzym profilu nie wczytuje moich znajomych'); assert.equal(Object.keys(cudzy.stan).length, 0, 'niczego nie pokazuje ani nie chowa');
  assert.equal(Object.keys(uruchom(false, 'find').stan).length, 0);
  const wlasny = uruchom(true, 'friends');
  assert.equal(wlasny.wczytano, 1); assert.equal(wlasny.stan['tab-friends'].style.display, 'block'); assert.equal(wlasny.stan['tab-find'].style.display, 'none'); assert.equal(wlasny.stan['znajomi-overlay'].otwarty, true, 'blizna-498: ekran Znajomi otwarty');
  assert.equal(uruchom(false, 'profile').stan['znajomi-overlay']?.otwarty, false, 'powrót na stronę główną zamyka ekran Znajomi zawsze');
  /* blizna-494: „Znajomi” to przycisk TYLKO własnego profilu (#pb-znajomi w kontenerze #pb-wlasne, pokazywanym wyłącznie przy _isOwnProfile) */
  assert.ok(P.includes('<div class="pb-wlasne" id="pb-wlasne">') && P.includes('id="pb-znajomi" onclick="switchProfileTab(\'friends\')"'));
  assert.ok(P.includes("var pw=document.getElementById('pb-wlasne');if(pw)pw.style.display='flex';"), 'pokazywany tylko w ścieżce własnego profilu');
  assert.doesNotMatch(P.slice(P.indexOf('<div class="profile-stats">'), P.indexOf('<div class="pb-wlasne"')), /switchProfileTab/, 'liczby nie otwierają moich zakładek');
});

test('(4) przyciski jak w S-B4: „+ Dodaj do znajomych” główny, „Obserwuj” wyciszony, wszystkie 44 px, DM Sans 12 px', () => {
  for (const k of ['.btn-friend', '.btn-follow', '.btn-msg']) { const r = css(k); assert.match(r, /min-height:44px;min-width:150px;/, k); assert.match(r, /font:(700|500) 12px\/1 'DM Sans',sans-serif;/, k); assert.doesNotMatch(r, /DM Mono|letter-spacing/, k); }
  assert.match(css('.btn-friend.add'), /background:var\(--st-akcent\);border-color:var\(--st-akcent\);color:#fff;/, 'główny');
  assert.match(css('.btn-follow'), /border:1px solid var\(--st-linia\);background:transparent;color:var\(--st-tekst2\);/, 'wyciszony');
  assert.doesNotMatch(css('.btn-follow.following'), /91,140,255|--blue/, 'bez niebieskiego stanu „Obserwujesz”');
  const rysuj = (status, obserwuje, wlasny) => {
    const el = { innerHTML: null };
    new Function('document', '_isOwnProfile', '_friendStatus', '_isFollowing', 'function ikHtml(n) { return ""; }\n' + funkcja('renderActionBtns') + 'renderActionBtns();')({ getElementById: () => el }, wlasny, status, obserwuje);
    return el.innerHTML.replace(/<span class="ik ik-ok"[^>]*><\/span>/g, '✓').replace(/<span class="ik ik-zamknij"[^>]*><\/span>/g, '✕');
  };
  const guziki = (html) => [...html.matchAll(/<button class="([^"]+)"[^>]*>\s*(?:<svg[\s\S]*?<\/svg>)?\s*([^<]*?)\s*<\/button>/g)].map((m) => m[1] + ' | ' + m[2].trim());
  assert.deepEqual(guziki(rysuj(null, false, false)), ['btn-friend add | + Dodaj do znajomych', 'btn-follow | Obserwuj']);
  assert.deepEqual(guziki(rysuj('accepted', true, false)), ['btn-friend friends | ✓ Znajomi', 'btn-follow following | ✓ Obserwujesz', 'btn-msg | Napisz'], 'do rozmowy prowadzi „Napisz”, nie kafel');
  assert.deepEqual(guziki(rysuj('pending_sent', false, false)), ['btn-friend pending | Wysłano zaproszenie', 'btn-follow | Obserwuj']);
  assert.deepEqual(guziki(rysuj('pending_received', false, false)).slice(0, 2), ['btn-friend add | ✓ Akceptuj zaproszenie', 'btn-friend | ✕ Odrzuć']);
  assert.equal(rysuj(null, false, true), '', 'na własnym profilu przycisków nie ma');
  assert.doesNotMatch(funkcja('renderActionBtns'), /\+ Obserwuj|font-size:10px/);
});
