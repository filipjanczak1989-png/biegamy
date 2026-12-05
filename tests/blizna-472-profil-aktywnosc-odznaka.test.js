// Blizna #472 (2.12.2026) — Profil: nazwa odznaki zamiast kodu i pełna lista „Aktywność”.
//
//   1) Pod datą urodzenia użytkownik widział „Odblokowuje odznakę urodzinowy_run”: kod odznaki zamiast jej nazwy. Teraz jest nazwa z katalogu
//      odznak. Profil nie ładuje katalogu (jest w zawodnik.html i odznaki.html), więc nazwa stoi w tekście, a ten test pilnuje, że jest
//      taka sama jak w obu katalogach.
//   2) „Aktywność” była pusta przy sześciu treningach: u właściciela i trenera lista brała tylko treningi ze zdjęciem albo komentarzem
//      (warunek w zapytaniu i drugi raz w filtrze). Zwykły trening z zegarka nie ma ani jednego, ani drugiego. Teraz lista pokazuje wszystkie
//      treningi; zdjęcie i komentarz dochodzą, gdy są. Obcy dalej dostaje wyłącznie pola jawne z widoku publicznego.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PROFIL = czytaj('profil.html');
const wytnij = (od, doT) => { const a = PROFIL.indexOf(od), b = PROFIL.indexOf(doT, a + 1); assert.ok(a >= 0 && b > a, 'blok: ' + od); return PROFIL.slice(a, b); };
const KOD_LISTY = wytnij('async function loadPosts() {', '/* ── blizna-508: zakładka Wpisy') + wytnij('function _kartaTytul(', '// Modal podglądu treningu');
const ID = '11111111-2222-4333-8444-555555555555';
const tr = (n, dod) => Object.assign({ id: 'log-' + n, training_type: 'Spokojny', distance_km: 6 + n, pace: '5:3' + n, feel: null, comment: null, logged_at: '2026-11-' + String(10 + n) + 'T07:00:00Z', attachment_url: null }, dod || {});

/** Lista „Aktywność” z prawdziwego kodu strony na atrapie bazy. tryb: 'wlasciciel' | 'trener' | 'obcy'. */
async function lista({ tryb = 'wlasciciel', treningi = [], posty = [], filtr = 'all' } = {}) {
  const zapytania = [], el = { innerHTML: '' };
  const sb = { from(t) { const q = { t, kroki: [] }; const l = { select(k) { q.select = k; return l; }, eq(k, v) { q.kroki.push(['eq', k, v]); return l; }, not(k, o, v) { q.kroki.push(['not', k, o, v]); return l; },
    or(w) { q.kroki.push(['or', w]); return l; }, order() { return l; }, limit(n) { q.limit = n; return l; },
    then(a, b) { zapytania.push(q); return Promise.resolve({ data: t === 'profile_posts' ? posty : treningi, error: null }).then(a, b); } }; return l; } };
  const ctx = { sb, document: { getElementById: (id) => (id === 'posts-container' ? el : null) }, window: { bmOfflineGdy: () => false, feelSvg: (f) => (f ? '<i data-feel="' + f + '"></i>' : ''), _spImgSrc: (u) => 'data-sp="' + u + '"' },
    _targetId: ID, _canSeeFull: tryb !== 'obcy', _isOwnProfile: tryb === 'wlasciciel', _feedFilter: filtr, TRAIN_TYPE_COLORS: {}, _runImgs: ['tlo-1.jpg', 'tlo-2.jpg'],
    escAttr: (s) => String(s).replace(/"/g, '&quot;'), escHtml: (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    _renderPostItem: (p) => '<div class="post">' + p.id + '</div>', Promise, Date, parseFloat, isNaN, String };
  vm.runInNewContext(KOD_LISTY + '\n;globalThis.__start = loadPosts;', ctx);
  await ctx.__start();
  return { html: el.innerHTML, zapytania, karty: (el.innerHTML.match(/onclick="_openTrainingDetail\('[^']+'\)"/g) || []).map((x) => x.replace(/^.*\('|'\)"$/g, '')) };
}

test('(1) pod datą urodzenia jest nazwa odznaki, taka sama jak w katalogach odznak; kodu odznaki użytkownik nie widzi', () => {
  const nazwaW = (plik) => { const m = /\{\s*id:\s*'urodzinowy_run',\s*name:\s*'([^']+)'/.exec(czytaj(plik)); assert.ok(m, plik + ': odznaka w katalogu'); return m[1]; };
  const nazwa = nazwaW('js/odznaki-katalog.js');   /* blizna-484: jeden katalog dla obu stron */
  const m = /Odblokowuje odznakę <strong[^>]*id="dob-odznaka">([^<]+)<\/strong>/.exec(PROFIL); assert.ok(m, 'zdanie pod datą urodzenia');
  assert.equal(m[1], nazwa, 'nazwa w profilu = nazwa w katalogu odznak');
  const widoczne = PROFIL.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(widoczne, /urodzinowy_run/, 'kod odznaki w tekście strony');
  assert.doesNotMatch(widoczne, /Odblokowuje odznakę\s+[a-z0-9]+_[a-z0-9_]+/, 'żaden kod z podkreśleniem w roli nazwy');
});

test('(2) właściciel i trener: wszystkie treningi na liście, także bez zdjęcia i komentarza; zdjęcie i komentarz dochodzą, gdy są; odznak nie ma', async () => {
  const szesc = [1, 2, 3, 4, 5, 6].map((n) => tr(n));
  for (const tryb of ['wlasciciel', 'trener']) {
    const s = await lista({ tryb, treningi: szesc });
    assert.deepEqual(s.karty.sort(), szesc.map((x) => x.id).sort(), tryb + ': sześć zwykłych treningów z zegarka = sześć kart');
    assert.doesNotMatch(s.html, /class="empty"/);
    const q = s.zapytania.find((x) => x.t === 'training_logs'); assert.ok(q, 'pełny widok czyta tabelę');
    assert.equal(q.kroki.filter((k) => k[0] === 'or').length, 0, 'zapytanie bez warunku „zdjęcie albo komentarz”');
    assert.deepEqual(q.kroki, [['eq', 'athlete_id', ID], ['not', 'training_type', 'like', '__badge__%']]); assert.equal(q.limit, 50);
  }
  const mieszane = [tr(1), tr(2, { comment: 'Lekko <b>szło</b>' }), tr(3, { attachment_url: 'u/zrzut.png', feel: 'good' }), tr(4, { training_type: '__badge__pierwszy' }), tr(5, { distance_km: null, pace: null })];
  const m = await lista({ treningi: mieszane });
  assert.deepEqual(m.karty.sort(), ['log-1', 'log-2', 'log-3', 'log-5'], 'wpis odznaki odpada, reszta jest');
  assert.ok(m.html.includes('"Lekko &lt;b&gt;szło&lt;/b&gt;"') && !m.html.includes('<b>szło</b>'), 'komentarz jest i jest bezpieczny');
  assert.ok(m.html.includes('data-sp="u/zrzut.png"') && m.html.includes('data-feel="good"'), 'zdjęcie i odczucie są przy treningu, który je ma');
  assert.equal((m.html.match(/data-sp=/g) || []).length, 1, 'bez pustych ramek zdjęć przy treningach bez zdjęcia');
  assert.equal((await lista({ treningi: szesc, filtr: 'trainings' })).karty.length, 6); assert.equal((await lista({ treningi: szesc, filtr: 'posts' })).karty.length, 6, 'blizna-508: lista treningów nie zna już filtra postów');
});

test('(3) obcy: tylko pola jawne z widoku publicznego; bez komentarza, zdjęcia, odczucia i trasy', async () => {
  const s = await lista({ tryb: 'obcy', treningi: [1, 2, 3].map((n) => ({ id: 'log-' + n, training_type: 'Spokojny', distance_km: 8, pace: '5:20', logged_at: '2026-11-2' + n + 'T07:00:00Z', external_id: 'i' + n, source: 'intervals' })) });
  assert.equal(s.karty.length, 3);
  const q = s.zapytania.find((x) => x.t !== 'profile_posts'); assert.equal(q.t, 'public_training_logs', 'obcy nie czyta tabeli treningów');
  assert.equal(q.select, 'id,training_type,distance_km,pace,logged_at,external_id,source'); assert.doesNotMatch(q.select, /comment|attachment|feel|heart|\*/);
  assert.ok(!s.zapytania.some((x) => x.t === 'training_logs' || x.t === 'trasy' || x.t === 'trasy_mapa'), 'lista u obcego nie sięga po tabelę treningów ani po trasy');
  /* nawet gdyby widok oddał więcej, zapytanie o to nie prosi; a sam kod listy nie zna tras */
  /* blizna-500: linię trasy w tle karty dostaje tylko pełny widok (właściciel, trener; RLS trasy); obcy nie sięga po trasy wcale */
  assert.match(KOD_LISTY, /if \(_canSeeFull\) await _pobierzTrasyLogow\(logs\);/);
  assert.doesNotMatch(KOD_LISTY, /trasa_mapa|ksztalt_pub/, 'lista nie czyta ani mapy trasy, ani publicznego kształtu');
});

test('(4) pusta lista: uczciwy komunikat bez wzmianki o zdjęciu i komentarzu; w kodzie nie ma już filtra, który chował treningi', async () => {
  const p = await lista({ treningi: [], filtr: 'trainings' }); assert.match(p.html, /class="pb-pusty"/); assert.match(p.html, /<span>Nie masz jeszcze treningów\.<\/span>/);   /* blizna-498: krótki tekst + jeden przycisk */
  assert.match((await lista({ tryb: 'obcy', treningi: [], filtr: 'trainings' })).html, /<span>Brak treningów\.<\/span>/);
  assert.doesNotMatch(PROFIL, /Brak treningów ze zdjęciem lub komentarzem/);
  assert.doesNotMatch(KOD_LISTY, /attachment_url\.not\.is\.null|comment\.not\.is\.null|hasImg \|\| hasCmt/);
  assert.equal(PROFIL.split(".or('attachment_url.not.is.null").length - 1, 0);
});
