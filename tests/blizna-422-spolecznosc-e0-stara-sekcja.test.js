// Blizna #422 (30.11.2026) — E0 przebudowy Społeczności: poprawki starej sekcji bez przebudowy (plan raporty\okno-2.md z 30.11, decyzje Filipa 30.11).
//
//   * Znajomi: klik w znajomego nic nie robił — onclick="location.href=\"profil…" urywał atrybut na pierwszym cudzysłowie. Teraz data-id + dataset,
//     jak w feedzie (CLAUDE.md: wzorzec dataset zamiast JS w atrybucie).
//   * Aktywność: treningi cudzych profili publicznych brane były z .slice(0, 50), a publicznych jest 80 — ~30 osób znikało po cichu.
//   * Baner bez rotacji: zostaje pierwsze zdjęcie, bez 6 kolejnych pobrań co 4 s.
//   * Kluby (atrapa „Już wkrótce!”): bez zakładki i panelu.
//   * Pojedynki schowane (0 w bazie): bez sekcji w Wyzwaniach i licznika przy zakładce, bez banera na starym Dziś (2 zapytania na starcie i 2 co 30 s
//     u każdego otwartego zawodnik.html), bez ?duel= i przycisku „Pojedynek” w profilu. Kod pojedynków zostaje do E6 (kasowanie tylko za OK Filipa).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZAW = czytaj('zawodnik.html');
const PROF = czytaj('profil.html');
const funkcja = (zrodlo, poczatek) => {
  const i = zrodlo.indexOf(poczatek); assert.ok(i >= 0, 'brak ' + poczatek);
  const j = zrodlo.indexOf('\n}\n', i); assert.ok(j > i, 'brak końca ' + poczatek);
  return zrodlo.slice(i, j + 2);
};
const escapeHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Atrapa klienta bazy: łańcuch zapytań zapamiętuje wywołania, a await oddaje dane przypisane do tabeli. */
function atrapaBazy(dane) {
  const wywolania = [];
  const from = (tabela) => {
    const zapis = { tabela, metody: [] }; wywolania.push(zapis);
    const lancuch = new Proxy({}, {
      get(_, nazwa) {
        if (nazwa === 'then') return (ok) => ok({ data: dane[tabela] === undefined ? [] : dane[tabela], error: null });
        return (...arg) => { zapis.metody.push([nazwa, arg]); return lancuch; };
      },
    });
    return lancuch;
  };
  return { sb: { from, auth: { getSession: async () => ({ data: { session: { user: { id: 'konto-ja' } } } }) } }, wywolania };
}

const JA = '00000000-0000-4000-8000-000000000001';
const F1 = '00000000-0000-4000-8000-0000000000f1', F2 = '00000000-0000-4000-8000-0000000000f2', F3 = '00000000-0000-4000-8000-0000000000f3';

test('(1) Znajomi: każdy klikalny element ma data-id i onclick z dataset; klik otwiera profil właściwej osoby (zaproszenie, znajomy, wysłane)', async () => {
  const { sb } = atrapaBazy({
    friendships: [
      { id: 'r1', status: 'accepted', requester_id: JA, addressee_id: F1 },
      { id: 'r2', status: 'pending', requester_id: F2, addressee_id: JA },
      { id: 'r3', status: 'pending', requester_id: JA, addressee_id: F3 },
    ],
    public_athletes: [{ id: F1, full_name: 'Ala Testowa', avatar_url: null }],
  });
  const el = { innerHTML: '' };
  const loadFriends = new Function('sb', 'document', '_athleteId', 'PUSTKA', 'escapeHtml', 'safeUrlAttr', 'checkFriendRequests',
    funkcja(ZAW, 'async function loadFriends() {') + '\nreturn loadFriends;')(
    sb, { getElementById: (id) => (id === 'social-friends-content' ? el : null) }, JA, { dekoruj: (_, h) => h }, escapeHtml, () => '', () => {});
  await loadFriends();
  const html = el.innerHTML;
  assert.doesNotMatch(html, /location\.href/, 'w HTML znajomych nie ma już location.href w atrybucie');
  const klikalne = [...html.matchAll(/<(div|svg) data-id="([^"]*)" onclick="([^"]*)"/g)];
  assert.equal(klikalne.length, 7, 'znajomy: kółko, imię, strzałka; zaproszenie i wysłane: kółko i imię');
  const otwarte = [];
  for (const [, , id, onclick] of klikalne) {
    assert.equal(onclick, 'openAthleteProfile(this.dataset.id)');
    new Function('openAthleteProfile', onclick).call({ dataset: { id } }, (x) => otwarte.push(x));
  }
  assert.deepEqual(otwarte.sort(), [F1, F1, F1, F2, F2, F3, F3].sort());
  const onclicki = [...html.matchAll(/\sonclick="([^"]*)"/g)].map((m) => m[1]);
  for (const o of onclicki) assert.doesNotThrow(() => new Function(o), 'onclick bez urwanego kodu: ' + o);
});

test('(2) Aktywność: treningi WSZYSTKICH cudzych profili publicznych (bez .slice(0, 50)); feed i stary podgląd', async () => {
  for (const compact of [false, true]) {
    const publiczni = Array.from({ length: 80 }, (_, i) => ({ id: 'p-' + i, full_name: 'Osoba ' + i, avatar_url: null })).concat([{ id: JA, full_name: 'Ja', avatar_url: null }]);
    const { sb, wywolania } = atrapaBazy({ public_athletes: publiczni, coaches: null, training_logs: [], public_training_logs: [] });
    const el = { innerHTML: '' };
    const loadSocialFeed = new Function('sb', 'document', '_athleteId', 'PUSTKA', 'escapeHtml', 'safeUrlAttr', 'loadCommentCounts', 'window',
      funkcja(ZAW, 'async function loadSocialFeed(compact) {') + '\nreturn loadSocialFeed;')(
      sb, { getElementById: () => el }, JA, { dekoruj: (_, h) => h }, escapeHtml, () => '', () => {}, {});
    await loadSocialFeed(compact);
    const widok = wywolania.find((w) => w.tabela === 'public_training_logs');
    assert.ok(widok, 'zapytanie o publiczne treningi');
    const lista = widok.metody.find(([m, a]) => m === 'in' && a[0] === 'athlete_id')[1][1];
    assert.equal(lista.length, 80, (compact ? 'podgląd' : 'feed') + ': treningi 80 cudzych profili publicznych, nie 50');
    assert.ok(!lista.includes(JA), 'własne treningi idą z tabeli, nie z widoku');
  }
  assert.doesNotMatch(funkcja(ZAW, 'async function loadSocialFeed(compact) {'), /\.slice\(0,\s*50\)/);
});

test('(3) baner Społeczności bez rotacji: jedno zdjęcie w znaczniku, bez zegara i listy zdjęć', () => {
  assert.equal((ZAW.match(/<img id="social-banner-img" src="https:\/\/filipjanczak1989-png\.github\.io\/biegamy-assets\/home-social\.jpg"/g) || []).length, 1);
  assert.doesNotMatch(ZAW, /_startSocialBannerRotation|_stopSocialBannerRotation|_socialBanners|_socialBannerTimer/);
  assert.doesNotMatch(funkcja(ZAW, 'function showSection(name) {'), /SocialBanner|social-banner/, 'showSection nie rusza banera Społeczności');
});

test('(4) Kluby schowane: lista zakładek = przyciski = panele, bez „clubs”', () => {
  const m = /\n {2}\[([^\]]+)\]\.forEach\(function\(t\) \{\n {4}const btn = document\.getElementById\('stab-' \+ t\);/.exec(ZAW);
  assert.ok(m, 'lista zakładek w switchSocialTab');
  const zakladki = m[1].split(',').map((s) => s.trim().replace(/'/g, ''));
  assert.deepEqual(zakladki, ['feed', 'challenges', 'friends', 'following', 'find']);
  const przyciski = [...ZAW.matchAll(/<button id="stab-([a-z]+)" class="st-zakladka" onclick="switchSocialTab\('([a-z]+)'\)"/g)];
  assert.deepEqual(przyciski.map((p) => p[1]), zakladki, 'przycisk na każdą zakładkę, w tej kolejności');
  for (const [, id, arg] of przyciski) assert.equal(id, arg);
  for (const t of zakladki) assert.equal((ZAW.match(new RegExp('<div id="social-' + t + '" style=', 'g')) || []).length, 1, 'panel ' + t);
  assert.doesNotMatch(ZAW, /stab-clubs|social-clubs|Kluby biegowe|switchSocialTab\('clubs'\)/);
});

test('(5) pojedynki schowane: Wyzwania bez pojedynków, bez banera na starcie i co 30 s, bez ?duel= i przycisku w profilu', () => {
  assert.doesNotMatch(funkcja(ZAW, 'function loadChallenges() {'), /loadDuelsToContainer|duels/i, 'Wyzwania bez sekcji pojedynków');
  const wywolaniaBanera = (ZAW.match(/loadPendingDuelsBanner\(/g) || []).length - (ZAW.match(/async function loadPendingDuelsBanner\(/g) || []).length;
  assert.equal(wywolaniaBanera, 0, 'baner pojedynków nie jest wołany (start, co 30 s)');
  const interwal = /window\._msgInterval = setInterval\(\(\) => \{([^}]*)\}, 30000\);/.exec(ZAW);
  assert.ok(interwal, 'odpytywanie co 30 s');
  assert.equal(interwal[1].trim(), 'checkNewMessages(); checkNotifications();', 'co 30 s tylko wiadomości i powiadomienia');
  assert.doesNotMatch(ZAW, /\.get\('duel'\)|\.get\('duel_name'\)/, 'bez obsługi ?duel=');
  assert.doesNotMatch(ZAW, /<span id="duels-badge"/, 'bez licznika pojedynków przy zakładce');
  assert.doesNotMatch(PROF, /openDuelFromProfile|Pojedynek|duelBtn/, 'profil bez przycisku pojedynku');
  const wywolaniaModalu = (ZAW.match(/openDuelModal\(/g) || []).length - (ZAW.match(/function openDuelModal\(/g) || []).length;
  assert.equal(wywolaniaModalu, 0, 'nic nie otwiera okna pojedynku');
  assert.match(ZAW, /showSection\('social'\);setTimeout\(function\(\)\{switchSocialTab\('challenges'\);\},400\);/, 'powiadomienie o pojedynku (stare wiersze) prowadzi do Wyzwań');
});
