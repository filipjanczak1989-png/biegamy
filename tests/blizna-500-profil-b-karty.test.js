/* BLIZNA 500 (okno 1, 4.12): Profil B paczka 4 — karta treningu na profilu: tło = linia trasy albo scena pory roku, tytuł z nazwy z zegarka
   (cytat nie dubluje tytułu), dystans z „km”, jedna ikona rodzaju; obcy bez komentarza i bez tras; zawodnik.html nietknięty. */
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
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function karta(l, okno) {
  const ctx = { TRAIN_TYPE_COLORS: { Spokojny: '#4ade80' }, escHtml: esc, escAttr: esc, window: Object.assign({ feelSvg: () => '', _spImgSrc: () => '' }, okno || {}), Date, String, parseFloat, isNaN };
  vm.runInNewContext(['_kartaTytul', '_kartaTlo', '_kartaIkona', '_renderTrainingItem'].map(funkcja).join('\n') + ';globalThis.__k = _renderTrainingItem;', ctx);
  return ctx.__k(Object.assign({ id: 'log-1', training_type: 'Spokojny', distance_km: 10.04, pace: '5:30', logged_at: '2026-11-20T07:00:00', comment: null, source: null }, l), 0);
}
const KS = 'AAA';
const okno = (z) => Object.assign({
  BM_DZIS: { trasaMini: (k) => (k === KS ? '<span class="dn-trasa"><svg></svg></span>' : ''), ilustracjaRodzaju: (t, w, b) => '<img class="dn-ilu" data-t="' + t + '" width="' + b + '">', wariantWpisu: () => 0 },
  BM_SCENY: { wybierz: (ds, typ) => ({ src: 'assets/sceny/' + ds + '.webp', srcset: 'assets/sceny/' + ds + '-480.webp 480w' }) },
}, z || {});

test('(1) tytuł z zegarka: nazwa aktywności jako tytuł, komentarz się nie dubluje; ręczny wpis zostaje z rodzajem i cytatem', () => {
  const h = karta({ source: 'intervals', comment: 'Poranny bieg Mokotów' }, okno());
  assert.match(h, /<div class="pb-k-tyt">Poranny bieg Mokotów<\/div>/);
  assert.doesNotMatch(h, /font-style:italic/, 'cytat z tej samej nazwy nie dubluje tytułu');
  assert.match(h, /<span style="color:#4ade80;">Spokojny<\/span>/, 'rodzaj pod tytułem');
  const wiecej = karta({ source: 'intervals', comment: 'Poranny bieg\nCiężkie nogi' }, okno());
  assert.match(wiecej, /Poranny bieg<\/div>/); assert.match(wiecej, /"Ciężkie nogi"/, 'dopisana notatka zostaje');
  const reczny = karta({ source: null, comment: 'Fajnie było' }, okno());
  assert.match(reczny, /<div class="pb-k-tyt">Spokojny<\/div>/); assert.match(reczny, /"Fajnie było"/);
  assert.match(karta({ source: 'intervals', comment: '<img src=x onerror=alert(1)>' }, okno()), /&lt;img src=x/, 'nazwa jest escapowana');
});

test('(2) dystans z jednostką km, tempo z /km, jedna ikona rodzaju', () => {
  const h = karta({}, okno());
  assert.match(h, /<div class="pb-k-km">10\.0<small>km<\/small><\/div>/);
  assert.match(h, /5:30 \/km/);
  assert.equal((h.match(/class="dn-ilu"/g) || []).length, 1); assert.match(h, /data-t="Spokojny" width="44"/);
  assert.doesNotMatch(karta({ distance_km: null }, okno()), /pb-k-km/, 'bez dystansu nic po prawej');
  assert.doesNotMatch(karta({}, {}), /dn-ilu/, 'bez modułu ikon karta się rysuje, bez ikony');
});

test('(3) tło: linia trasy, gdy jest; inaczej scena pory roku z katalogu; zawsze klik otwiera szczegół', () => {
  const z = karta({ id: 'log-7', source: 'intervals' }, okno({ _profTrasy: { 'log-7': KS } }));
  assert.match(z, /<div class="pb-k-tr"><span class="dn-trasa">/); assert.doesNotMatch(z, /pb-k-scena/);
  const bez = karta({ id: 'log-8', source: 'intervals' }, okno({ _profTrasy: { 'log-8': null } }));
  assert.match(bez, /<img class="pb-k-scena" src="assets\/sceny\/2026-11-20\.webp"/); assert.doesNotMatch(bez, /pb-k-tr"/);
  assert.match(karta({}, okno()), /pb-k-scena/, 'ręczny wpis bez trasy: scena');
  assert.match(karta({}, {}), /^<div class="pb-k" onclick="_openTrainingDetail\('log-1'\)">/, 'bez katalogów karta nadal klikalna');
  assert.match(z, /onclick="_openTrainingDetail\('log-7'\)"/);
});

test('(4) trasy: jedno zapytanie na listę, tylko wpisy z zegarka, tylko pełny widok; błąd = po cichu scena', async () => {
  const zap = [];
  const mk = (wynik) => {
    const ctx = { window: {}, sb: { from: (t) => ({ select: (k) => ({ in: (c, ids) => { zap.push([t, k, c, ids.slice()]); return Promise.resolve(wynik); } }) }) } };
    vm.runInNewContext(funkcja('_pobierzTrasyLogow') + ';globalThis.__p = _pobierzTrasyLogow;', ctx);
    return ctx;
  };
  const logi = [{ id: 'a', source: 'intervals' }, { id: 'b', source: null }, { id: 'c', source: 'intervals' }];
  const c = mk({ data: [{ log_id: 'a', ksztalt: 'XYZ' }], error: null });
  await c.__p(logi);
  assert.deepEqual(zap, [['trasy', 'log_id,ksztalt', 'log_id', ['a', 'c']]]);
  assert.deepEqual(JSON.parse(JSON.stringify(c.window._profTrasy)), { a: 'XYZ', c: null });
  await c.__p(logi); assert.equal(zap.length, 1, 'to samo drugi raz nie pyta');
  const bl = mk({ data: null, error: { message: 'x' } }); await bl.__p(logi); assert.equal(bl.window._profTrasy.a, undefined, 'błąd: nic nie zapamiętuje');
  assert.match(funkcja('loadPosts'), /if \(_canSeeFull\) await _pobierzTrasyLogow\(logs\);/);
  assert.match(funkcja('loadPosts'), /attachment_url,source'\)/, 'pełny widok pyta też o source');
});

test('(5) obcy: karta bez komentarza (widok go nie oddaje), nigdy trasy; zawodnik.html nietknięty; _openTrainingDetail zostaje na osobną paczkę', () => {
  const o = karta({ comment: undefined, source: 'intervals' }, okno());
  assert.match(o, /<div class="pb-k-tyt">Spokojny<\/div>/); assert.doesNotMatch(o, /italic/);
  assert.doesNotMatch(funkcja('_kartaTlo'), /select\(|sb\.from/, 'tło nie czyta bazy; trasy z jednej funkcji w pełnym widoku');
  const git = require('node:child_process').spawnSync('git', ['diff', '-U0', 'origin/main', '--', 'zawodnik.html'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' });
  assert.equal(git.stdout.split('\n').filter(require('./_zakres-karta-km.js').pozaKartaKm()).filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l) && !/(MODUL_V|SPOL_V) = '[0-9a-f]{10}'|^[+-]<style id="spol-b-sekcja">|^\+.*(wpis_komentarz|wpisId)|^-\s+notifClick = wpisId \?|^-\s+(comment: 'comment', log_comment: 'log_comment',$|var emojiFallback = \{)/.test(l)).join('\n'), '');
  assert.equal(P.split('<script src="js/dzis-nowy.mjs"></script>').length - 1, 1, 'moduł ładowany tak samo jak w Kalendarzu (bez ?v=)');
  assert.match(P, /\.pb-k-km small\{/);
});
