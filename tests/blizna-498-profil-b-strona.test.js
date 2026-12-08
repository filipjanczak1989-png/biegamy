/* BLIZNA 498 (okno 1, 4.12): Profil B paczka 3 — strona główna: życiówki w arkuszu, zachęta pod rekordami, puste stany,
   Znajomi/Znajdź na osobnym ekranie (bmWarstwa), posty schowane, zawodnik.html nietknięty. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const P = fs.readFileSync(path.join(__dirname, '..', 'profil.html'), 'utf8');

function funkcja(nazwa) {
  const i = P.search(new RegExp('(?:async )?function ' + nazwa + '\\('));
  assert.ok(i >= 0, nazwa);
  let d = 0;
  for (let j = P.indexOf('{', i); j < P.length; j++) { if (P[j] === '{') d++; else if (P[j] === '}' && --d === 0) return P.slice(i, j + 1); }
  throw new Error('nawiasy ' + nazwa);
}
const raz = (id) => assert.equal(P.split('id="' + id + '"').length - 1, 1, id + ' dokładnie raz');

test('(1) życiówki: arkusz zamiast prompt(), walidacja czasu, zapis i usuwanie przez savePB', () => {
  assert.doesNotMatch(funkcja('editPB'), /prompt\(/);
  for (const id of ['pb-overlay', 'pb-input', 'pb-blad', 'pb-usun', 'pbs-grid']) raz(id);
  const ok = new Function(funkcja('_pbCzasPoprawny') + 'return _pbCzasPoprawny;')();
  for (const v of ['45:30', '5:00', '1:52:10', '0:59:59', '99:59']) assert.equal(ok(v), true, v);
  for (const v of ['', 'abc', '45', '45:60', '1:60:00', '0:00', '1:2:3', '45:5', '100:00:00']) assert.equal(ok(v), false, v);
  const stan = {};
  const el = (id) => (stan[id] = stan[id] || { style: {}, classList: { add() { stan[id].otw = true; }, remove() { stan[id].otw = false; } }, focus() {} });
  const zapisy = [];
  const f = new Function('document', 'window', 'savePB', 'var _pbKlucz = null, _pbWarstwa = null;' + funkcja('editPB') + funkcja('_pbCzasPoprawny') + funkcja('zapiszPBzArkusza') + funkcja('usunPBzArkusza') + funkcja('closePBSheet') + funkcja('_zamknijPBSheet')
    + 'return { editPB, zapiszPBzArkusza, usunPBzArkusza };')({ getElementById: el }, {}, (k, v) => zapisy.push([k, v]));
  f.editPB('pb_5k', '5 km', '');
  assert.equal(stan['pb-overlay'].otw, true); assert.equal(stan['pb-usun'].style.display, 'none', 'bez wyniku nie ma „Usuń wynik”');
  stan['pb-input'].value = 'zle'; f.zapiszPBzArkusza(); assert.equal(zapisy.length, 0); assert.equal(stan['pb-blad'].hidden, false);
  stan['pb-input'].value = ' 24:10 '; f.zapiszPBzArkusza(); assert.deepEqual(zapisy, [['pb_5k', '24:10']]); assert.equal(stan['pb-overlay'].otw, false);
  f.editPB('pb_10k', '10 km', '50:00'); assert.equal(stan['pb-usun'].style.display, ''); f.usunPBzArkusza();
  assert.deepEqual(zapisy[1], ['pb_10k', '']);
});

test('(2) zachęta „Masz za sobą zawody?” pod życiówkami, tylko u siebie; karta wyników pod rekordami', () => {
  const sek = P.slice(P.indexOf('id="pbs-grid"'), P.indexOf('<!-- MIASTO (publiczne) -->'));
  assert.match(sek, /id="pb-zawody"[^>]*display:none[\s\S]*Masz za sobą zawody\?[\s\S]*onclick="addGoalPrompt\(\)"/);
  assert.ok(sek.includes('id="p-moje-wyniki"'), 'karta „To moje wyniki?” pod rekordami'); raz('p-moje-wyniki');
  assert.match(funkcja('renderPBs'), /_pbZawody\(\);/, 'blizna-512: wiersz odświeża _pbZawody (tylko u siebie i gdy są starty)');
  assert.match(funkcja('_pbZawody'), /pb-zawody[\s\S]*_isOwnProfile && window\._pbMaStarty === true\) \? 'flex' : 'none'/);
});

test('(3) puste stany: jeden krótki tekst i jeden przycisk, bez PUSTKA i ilustracji; „+ Cel” tylko gdy są starty', () => {
  const g = funkcja('renderGoals');
  assert.doesNotMatch(g, /PUSTKA|class="empty"/);
  assert.match(g, /class="pb-pusty"[\s\S]*\+ Dodaj start/);
  assert.match(g, /add-goal-btn[\s\S]*_isOwnProfile && upcoming\.length/);
  assert.match(funkcja('loadPosts'), /class="pb-pusty"[\s\S]*Zaloguj trening/);
  assert.doesNotMatch(funkcja('loadPosts'), /<svg width="40"/);
});

test('(4) Znajomi/Znajdź: osobny ekran bmWarstwa, ID bez zmian, „Znajomi · N” i ?tab= otwierają go', () => {
  for (const id of ['znajomi-overlay', 'ptabs', 'ptab-friends', 'ptab-find', 'tab-friends', 'tab-find', 'profile-friends-content', 'profile-search-inp', 'profile-search-results', 'profil-friends-badge']) raz(id);
  assert.doesNotMatch(P, /id="ptab-profile"/);
  const ov = P.slice(P.indexOf('id="znajomi-overlay"'), P.indexOf('id="pb-overlay"'));
  for (const id of ['ptabs', 'tab-friends', 'tab-find']) assert.ok(ov.includes('id="' + id + '"'), id + ' wewnątrz ekranu');
  assert.match(funkcja('otworzZnajomi'), /_znWarstwa = window\.bmWarstwa\.otworz\(function \(\) \{ _znWarstwa = null; _zamknijZnajomi\(\); \}\)/);
  assert.match(P, /id="pb-znajomi" onclick="switchProfileTab\('friends'\)"/);
  assert.match(P, /get\('tab'\);if\(_tp\)setTimeout\(function\(\)\{switchProfileTab\(_tp\)/);
  assert.match(P, /body:has\(#znajomi-overlay\.open\) #nav-mount\{display:none;\}/);
});

test('(5) posty usunięte (blizna-508): loadPosts nigdy nie pyta o profile_posts, zakładki Treningi / Wpisy zamiast starej reguły CSS', async () => {
  assert.doesNotMatch(P, /#feed-tabs,#add-post-btn\{display:none!important;\}/, 'stara reguła chowająca posty zniknęła razem z kodem postów');
  const mk = () => {
    const zap = [], el = { innerHTML: '' };
    const l = (t) => { const o = { select() { return o; }, eq() { return o; }, not() { return o; }, order() { return o; }, limit() { return o; }, then(a, b) { zap.push(t); return Promise.resolve({ data: [], error: null }).then(a, b); } }; return o; };
    const ctx = { sb: { from: l }, document: { getElementById: () => el }, window: { bmOfflineGdy: () => false, _postyWidoczne: true }, _targetId: 'x', _canSeeFull: true, _isOwnProfile: true, _feedFilter: 'trainings', Promise };
    vm.runInNewContext(funkcja('loadPosts') + funkcja('_pobierzTrasyLogow') + ';globalThis.__s = loadPosts;', ctx);
    return ctx.__s().then(() => zap);
  };
  const a = await mk();
  assert.ok(!a.includes('profile_posts'), 'żadnego zapytania o profile_posts, także przy dawnym przełączniku'); assert.ok(a.includes('training_logs'), 'treningi dalej się wczytują');
});

test('(6) zawodnik.html nietknięty, deep-linki bez zmian, rotatora bannerów brak', () => {
  const git = require('node:child_process').spawnSync('git', ['diff', '-U0', 'origin/main', '--', 'zawodnik.html'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
  assert.equal(git.stdout.split('\n').filter(require('./_zakres-karta-km.js').pozaKartaKm()).filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l) && !/(MODUL_V|SPOL_V) = '[0-9a-f]{10}'|^[+-]<style id="spol-b-sekcja">|^\+.*(wpis_komentarz|wpisId)|^-\s+notifClick = wpisId \?|^-\s+(comment: 'comment', log_comment: 'log_comment',$|var emojiFallback = \{)/.test(l)).join('\n'), '');
  assert.doesNotMatch(P, /rotator|bannerRot|banner-rot/i);
  for (const id of ['icu-section', 'danger-zone', 'haslo-section', 'settings-city', 'coach-section']) raz(id);
});
