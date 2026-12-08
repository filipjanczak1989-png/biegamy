/* BLIZNA 503 (okno 1, 4.12): +42 sceny do katalogu (106 razem). Każdy wpis ma oba pliki na dysku, nazw nie ma w katalogu dwa razy,
   krok wyboru jest względnie pierwszy z każdą długością puli (inaczej część scen nigdy się nie pokazuje), zawodnik.html i precache obrazów bez zmian. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const KORZEN = path.join(__dirname, '..');
const KOD = fs.readFileSync(path.join(KORZEN, 'js/sceny-katalog.js'), 'utf8');
const win = {}; vm.runInNewContext(KOD, { window: win });
const S = win.BM_SCENY;
const NOWE = { zima: 8, wiosna: 7, lato: 8, jesien: 19 };
const PULE = { zima: 20, wiosna: 23, lato: 24, jesien: 35 };
const nwd = (a, b) => (b ? nwd(b, a % b) : a);

test('(1) katalog: 106 scen, żadna nazwa dwa razy (też między porami), każda z oboma plikami na dysku', () => {
  const lista = S.lista();
  assert.equal(lista.length, 106); assert.equal(new Set(lista).size, 106, 'nazwa tylko raz w katalogu');
  const blok = KOD.slice(KOD.indexOf('var SCENY = {'), KOD.indexOf('var ZIMA_TYP'));
  const surowo = [...blok.matchAll(/'((?:zima|wiosna|lato|jesien)-[a-z0-9-]+)'/g)].map((m) => m[1]);
  assert.equal(surowo.length, 106); assert.equal(new Set(surowo).size, 106, 'w tablicach katalogu żadna nazwa nie występuje dwa razy');
  for (const n of lista) for (const f of [n + '.webp', n + '-480.webp']) assert.ok(fs.existsSync(path.join(KORZEN, 'assets/ui/sceny', f)), 'brak pliku ' + f);
  assert.equal(fs.readdirSync(path.join(KORZEN, 'assets/ui/sceny')).length, 212, 'dokładnie 2 pliki na scenę, nic spoza katalogu');
});

test('(2) podział na pory i puli: zima 24 (pula 20 bez scen typów), wiosna 23, lato 24, jesień 35; 42 nowe = 8 + 7 + 8 + 19', () => {
  const stare = { zima: 16, wiosna: 16, lato: 16, jesien: 16 };
  for (const p of Object.keys(PULE)) {
    assert.equal(S.SCENY[p].length, stare[p] + NOWE[p], p); assert.equal(S.pula(p).length, PULE[p], 'pula ' + p);
    for (const n of S.SCENY[p]) assert.ok(n.startsWith(p + '-'), n);
  }
  assert.equal(Object.values(NOWE).reduce((a, b) => a + b, 0), 42);
});

test('(3) krok wyboru jest względnie pierwszy z każdą długością puli i każda scena każdej puli naprawdę się pokazuje (KROK 7 dzieliłby 35)', () => {
  const krok = Number(/KROK = (\d+)/.exec(KOD)[1]);
  for (const [p, n] of Object.entries(PULE)) assert.equal(nwd(krok, n), 1, p + ': krok ' + krok + ' vs pula ' + n);
  const dni = Array.from({ length: 800 }, (_, i) => new Date(Date.UTC(2026, 0, 1) + i * 864e5).toISOString().slice(0, 10));
  for (const p of Object.keys(PULE)) {
    const widziane = new Set(dni.filter((d) => S.pora(d) === p).map((d) => S.wybierz(d, 'Rower').nazwa));
    for (const n of S.pula(p)) assert.ok(widziane.has(n), p + ': scena nigdy nie wybrana: ' + n);
  }
});

test('(4) logika wyboru bez zmian: ta sama data = ta sama scena, zimą scena typu; nowe sceny nie wchodzą do precache (ładują się leniwie); zawodnik.html nietknięty', () => {
  assert.equal(S.wybierz('2026-12-03', 'Wybieganie').nazwa, 'zima-long'); assert.equal(S.wybierz('2026-12-03', 'Start').nazwa, 'zima-race');
  assert.equal(S.wybierz('2026-10-14', '').nazwa, S.wybierz('2026-10-14', '').nazwa);
  const numer = Math.floor(Date.UTC(2026, 9, 14) / 864e5), krok = Number(/KROK = (\d+)/.exec(KOD)[1]);
  assert.equal(S.wybierz('2026-10-14', '').nazwa, S.pula('jesien')[(numer * krok) % 35], 'indeks = numer dnia × KROK mod długość puli (wzór bez zmian)');
  const SW = fs.readFileSync(path.join(KORZEN, 'sw.js'), 'utf8');
  assert.ok(SW.includes("'/js/sceny-katalog.js',"), 'katalog w precache (jak dotąd)'); assert.doesNotMatch(SW, /assets\/ui\/sceny/, 'obrazy scen poza precache');
  const git = require('node:child_process').spawnSync('git', ['diff', '-U0', 'origin/main', '--', 'zawodnik.html'], { cwd: KORZEN, encoding: 'utf8' });
  assert.equal(git.stdout.split('\n').filter(require('./_zakres-karta-km.js').pozaKartaKm()).filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l) && !/(MODUL_V|SPOL_V) = '[0-9a-f]{10}'|^[+-]<style id="spol-b-sekcja">|^\+.*(wpis_komentarz|wpisId)|^-\s+notifClick = wpisId \?|^-\s+(comment: 'comment', log_comment: 'log_comment',$|var emojiFallback = \{)/.test(l)).join('\n'), '', 'zawodnik.html nietknięty');
  assert.doesNotMatch(KOD + fs.readFileSync(path.join(KORZEN, 'tests/blizna-503-sceny-rozszerzenie.test.js'), 'utf8').replace(/[a-z0-9._-]+@[a-z0-9.-]+/gi, 'X'), /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'bez UUID');
});
