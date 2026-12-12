// Blizna #433 (1.12.2026) — S-B4: poprawki Społeczności ze zrzutów Filipa 1.12 01:41–01:44.
//
//   a) pięć zakładek widocznych naraz przy 360 i 390 px (bez przewijania), „Znajdź” jako lupa z nazwą dla czytnika, cele dotyku od 44 px;
//   b) liczba zaproszeń na „Znajomi” z jednego źródła (oczekujące zaproszenia do mnie), widoczna na każdej zakładce, w nazwie przycisku;
//   c) karty w „Znajdź” nie pokazują obcym celu, rekordu ani wolnego tekstu — samo miasto albo nic; zapytania nie pobierają tych pól;
//   d) „+ Znajomi” główny, „Obserwuj” wyciszony; karta bez ramki po dotknięciu (było: onmouseover, który na telefonie zostawał).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZAW = czytaj('zawodnik.html'), MODUL = czytaj('js/spolecznosc-nowa.mjs');
const css = (nazwa) => { const m = new RegExp('var ' + nazwa + ' =\\n([\\s\\S]*?);\\n').exec(MODUL); assert.ok(m, nazwa); return m[1].split('\n').map((l) => l.trim().replace(/^"|" \+$|"$/g, '')).join('').replace(/\\"/g, '"'); };
const SEKCJA = css('CSS_SEKCJA');
const regula = (selektor) => { const i = SEKCJA.indexOf(selektor + '{'); assert.ok(i >= 0, 'brak reguły ' + selektor); return SEKCJA.slice(i + selektor.length + 1, SEKCJA.indexOf('}', i)); };
const funkcja = (nazwa) => { const i = ZAW.indexOf('function ' + nazwa + '('); assert.ok(i >= 0, nazwa); return ZAW.slice(i, ZAW.indexOf('\n}\n', i) + 3); };

test('(1) pięć zakładek mieści się bez przewijania: pasek nie przewija, zakładki dzielą szerokość, każda min. 44 × 44 px', () => {
  const pasek = regula('#section-social.spol-b #social-tabs'), guzik = regula('#section-social.spol-b #social-tabs button');
  assert.match(pasek, /overflow:hidden!important/); assert.doesNotMatch(pasek, /overflow-x:auto|mask-image/); assert.match(pasek, /gap:2px!important/); assert.match(pasek, /padding:4px!important/);
  assert.match(guzik, /flex:1 1 auto!important;min-width:44px!important;min-height:44px!important;padding:0 2px!important/);
  assert.match(guzik, /font:600 13px\/1 'DM Sans',sans-serif!important/);
  assert.ok(SEKCJA.includes('@media (max-width:379px){#section-social.spol-b #social-tabs button{font-size:12px!important}}'), 'na 360 px pismo 12 px, żeby cztery nazwy i lupa weszły bez ucinania');
  assert.match(regula('#section-social.spol-b #social-tabs #stab-find'), /flex:0 0 44px!important/, 'lupa: stałe 44 px');
  // rachunek szerokości: kolumna 360 − 2×16 marginesu = 328; 390 → 358. Nazwy w DM Sans 600: ok. 5,4 px na znak przy 12 px i 5,85 przy 13 px.
  const nazwy = ['Aktywność', 'Wyzwania', 'Znajomi', 'Obserwujesz'], znakow = nazwy.join('').length;
  const potrzeba = (pxNaZnak) => Math.ceil(znakow * pxNaZnak) + nazwy.length * 4 + 44 + 4 * 2 + 8;
  assert.ok(potrzeba(5.4) <= 328, 'przy 360 px: ' + potrzeba(5.4)); assert.ok(potrzeba(5.85) <= 358, 'przy 390 px: ' + potrzeba(5.85));
});

test('(2) „Znajdź” jako lupa: nazwa dla czytnika, ikona ukryta przed czytnikiem, stary wygląd zostaje z napisem', () => {
  const m = /<button id="stab-find" class="st-zakladka" onclick="switchSocialTab\('find'\)" aria-label="Znajdź biegaczy">(<svg class="stab-ikona"[^>]*aria-hidden="true" focusable="false">.*?<\/svg>)<span class="stab-tekst">Znajdź<\/span><\/button>/.exec(ZAW);
  assert.ok(m, 'przycisk z nazwą, ikoną i napisem');
  assert.ok(m[1].includes('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'), 'lupa Lucide (search)');
  assert.match(m[1], /width="20" height="20"/);
  assert.match(regula('#section-social.spol-b #stab-find .stab-ikona'), /display:block!important/);
  assert.match(regula('#section-social.spol-b #stab-find .stab-tekst'), /display:none!important/);
  for (const id of ['stab-feed', 'stab-challenges', 'stab-friends', 'stab-following', 'stab-find']) assert.equal(ZAW.split('<button id="' + id + '"').length - 1, 1, id);   /* 598b: znaczniki mają klasę st-zakladka, stary wygląd (8 px, wersaliki) w arkuszu spol-zakladki-598b */
});

test('(3) licznik zaproszeń: liczba z oczekujących zaproszeń, nazwa przycisku z odmianą, zero chowa znaczek; błąd odczytu nie zeruje', () => {
  const el = (id) => ({ id, style: {}, textContent: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } });
  const badge = el('friends-badge'), btn = el('stab-friends');
  const f = new Function('document', funkcja('_spolZaproszeniaSlowo') + funkcja('_spolZaproszenia') + 'return { ustaw: _spolZaproszenia, slowo: _spolZaproszeniaSlowo };')({ getElementById: (id) => (id === 'friends-badge' ? badge : id === 'stab-friends' ? btn : null) });
  assert.deepEqual([1, 2, 3, 4, 5, 11, 12, 14, 21, 22, 25, 112].map((n) => f.slowo(n)), ['zaproszenie', 'zaproszenia', 'zaproszenia', 'zaproszenia', 'zaproszeń', 'zaproszeń', 'zaproszeń', 'zaproszeń', 'zaproszeń', 'zaproszenia', 'zaproszeń', 'zaproszeń']);
  f.ustaw(3); assert.deepEqual([badge.textContent, badge.style.display, btn.attrs['aria-label']], ['3', 'block', 'Znajomi, 3 zaproszenia']);
  f.ustaw(1); assert.equal(btn.attrs['aria-label'], 'Znajomi, 1 zaproszenie');
  f.ustaw(150); assert.equal(badge.textContent, '99+'); assert.equal(btn.attrs['aria-label'], 'Znajomi, 150 zaproszeń');
  f.ustaw(0); assert.deepEqual([badge.style.display, 'aria-label' in btn.attrs], ['none', false]);
  for (const zle of [null, undefined, 'x', -2]) { f.ustaw(zle); assert.equal(badge.style.display, 'none'); }
  const spr = funkcja('checkFriendRequests');
  assert.ok(spr.includes(".eq('status','pending').eq('addressee_id', _athleteId);\n  if (error) return;") && spr.includes('_spolZaproszenia(data ? data.length : 0);'));
  assert.equal(ZAW.split("getElementById('friends-badge')").length - 1, 1, 'znaczek ustawia jedno miejsce');
  assert.doesNotMatch(ZAW, /friendReqs>0\?'block':'none'/, 'ścieżka powiadomień nie chowa znaczka przy przeczytanych powiadomieniach');
  assert.ok(ZAW.includes("    checkFriendRequests();\n  } catch(e) {}"), 'ścieżka powiadomień odświeża licznik ze źródła');
  assert.ok(ZAW.includes('<span id="friends-badge" aria-hidden="true" style="display:none;position:absolute;top:4px;right:4px;background:var(--st-akcent);width:6px;height:6px;border-radius:50%;font-size:0;overflow:hidden;"></span>'), 'stary wygląd: kropka bez liczby');
  const znaczek = regula('#section-social.spol-b #friends-badge');
  assert.match(znaczek, /position:absolute!important;top:1px!important;right:1px!important/, 'nakładka w rogu: nie zabiera szerokości zakładce (pierwszy zrzut: znaczek w rzędzie rozpychał „Znajomi”)');
  assert.match(znaczek, /min-width:16px;height:16px!important/); assert.match(znaczek, /font:700 10px\/16px 'DM Sans',sans-serif!important/); assert.match(znaczek, /pointer-events:none/);
  assert.doesNotMatch(znaczek, /display:(none|block)!important/, 'widoczność zostaje w rękach kodu (display z atrybutu)');
});

test('(4) karty w „Znajdź”: zapytania bez celu i rekordu; na karcie samo miasto jako tekst', () => {
  const sug = funkcja('loadSuggestedProfiles'), szuk = funkcja('_doSearch'), karty = funkcja('_buildAthleteCards');
  for (const [n, t] of [['sugerowane', sug], ['wyszukiwanie', szuk]]) {
    assert.ok(t.includes(".select('id,full_name,avatar_url,city')"), n);
    assert.doesNotMatch(t, /pb_|goal|race_goals|target_date/, n + ': nie pobiera celu ani rekordów');
  }
  assert.doesNotMatch(karty, /a\.goal|a\.pb_|race_goals|target_date/, 'karta nie czyta celu ani rekordów');
  assert.ok(karty.includes("+ (a.city ? '<div style=\"font-size:12px;color:var(--st-tekst2);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;\">' + escapeHtml(a.city) + '</div>' : '')"));
  assert.ok(sug.includes('await loadFriendStatusesForSearch(data.map(function(a){return a.id;}));'), 'sugerowani znają stan znajomości');
  // karta zbudowana naprawdę: bez miasta nie ma drugiej linii; tekst złośliwy zostaje tekstem
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const buduj = new Function('escapeHtml', 'safeUrlAttr', 'window', karty + 'return _buildAthleteCards;')(esc, () => '', { _friendStatuses: {} });
  const html = buduj([{ id: 'a1', full_name: 'Ola Testowa', city: '<b>Gdańsk</b>', goal: 'Poprawa formy', pb_marathon: '4:30:10' }, { id: 'a2', full_name: 'Jan Bezmiasta', goal: 'Pko' }], new Set(['a2']));
  assert.ok(html.includes('&lt;b&gt;Gdańsk&lt;/b&gt;')); for (const zle of ['Poprawa formy', '4:30:10', 'Pko', 'M: ']) assert.ok(!html.includes(zle), 'na karcie nie ma: ' + zle);
  assert.equal(html.split('text-overflow:ellipsis;">').length - 1, 3, 'dwa imiona + jedno miasto (karta bez miasta nie ma drugiej linii)');
});

test('(5) „+ Znajomi” główny, „Obserwuj” wyciszony (także po kliknięciu); karta bez ramki po dotknięciu', () => {
  const karty = funkcja('_buildAthleteCards'), obs = ZAW.slice(ZAW.indexOf('async function toggleFollow('), ZAW.indexOf('async function checkFriendRequests'));
  assert.ok(karty.includes("style=\"background:var(--st-akcent);border:1px solid var(--st-akcent);color:#fff;font:700 12px/1 \\'DM Sans\\',sans-serif;min-height:44px;min-width:104px;padding:0 10px;border-radius:10px;cursor:pointer;white-space:nowrap;\">+ Znajomi</button>';"));
  assert.ok(karty.includes("style=\"background:transparent;border:1px solid var(--st-linia);color:var(--st-tekst2);font:500 12px/1 \\'DM Sans\\',sans-serif;min-height:44px;min-width:104px;padding:0 10px;border-radius:10px;cursor:pointer;white-space:nowrap;\">'+(isF?'\\u2713 Obserwujesz':'Obserwuj')+'</button>';"));
  assert.ok(karty.indexOf('friendBtn + followBtn') > 0, '„+ Znajomi” nad „Obserwuj”');
  assert.equal(karty.split('min-height:44px;min-width:104px;').length - 1, 3, 'trzy przyciski karty („+ Znajomi”, „Akceptuj”, „Obserwuj”) mają cel dotyku 44 px');
  assert.doesNotMatch(karty, /<button[^>]*font-size:9px/, 'żaden przycisk karty nie został przy 9 px');
  assert.doesNotMatch(karty, /onmouseover|onmouseout|91,140,255/, 'bez ramki po najechaniu i bez niebieskiego przycisku');
  assert.ok(obs.includes("btn.textContent='Obserwuj'; btn.style.background='transparent';\n    btn.style.borderColor='var(--st-linia)'; btn.style.color='var(--st-tekst2)';"), 'po cofnięciu obserwacji przycisk dalej wyciszony');
  assert.ok(obs.includes("btn.textContent='\\u2713 Obserwujesz'; btn.style.background='transparent';"));
  assert.doesNotMatch(obs, /background='var\(--st-akcent\)'/);
});
