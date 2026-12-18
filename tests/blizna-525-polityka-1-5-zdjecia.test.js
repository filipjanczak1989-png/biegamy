// Blizna #525 (8.12.2026) — polityka prywatności 1.5: zdjęcia we Wpisach (treść zatwierdzona przez Filipa 8.12, szkic okna 2, bez zmian merytorycznych).
//
//   Na main była już wersja 1.4 z 2.12 (trasy, blizna 467), więc zdjęcia weszły jako 1.5 (decyzja Filipa 8.12). Obie wersje językowe razem.
//   Aplikacja nie zapisuje akceptacji polityki per wersja (tylko terms_accepted_at), więc podbicie wersji nie pyta nikogo o nową zgodę.
//   Test pilnuje: wersji i daty w obu plikach, nowych akapitów (sekcje 5 i 6) i historii 1.5 nad 1.4, unikalnych kotwic oraz tego, że zmiana
//   względem main nie wnosi danych osobowych (e-maili, UUID, numerów telefonu, kwot).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const PL = czytaj('privacy.html'), EN = czytaj('privacy-en.html'), SAM = czytaj('tests/blizna-525-polityka-1-5-zdjecia.test.js');
const tekst = (h) => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');

test('(1) nagłówek: jedna wersja i jedna data w obu językach (od 18.12 obowiązuje 1.7, blizna-635b; 1.5 z 8 grudnia zostaje w historii)', () => {
  assert.match(PL, /Obowiązuje od: 18 grudnia 2026\n/); assert.match(EN, /Effective: 18 December 2026\n/);
  assert.match(PL, /Wersja 1\.7 · <a href="#zmiany">co się zmieniło<\/a>/); assert.match(EN, /Version 1\.7 · <a href="#zmiany">what changed<\/a>/);
  assert.equal((PL.match(/Obowiązuje od:/g) || []).length, 1); assert.equal((EN.match(/Effective:/g) || []).length, 1);
  assert.equal((PL.match(/Wersja 1\.\d/g) || []).length, 1); assert.equal((EN.match(/Version 1\.\d/g) || []).length, 1);
});

test('(2) historia: lista 1.5 (8 grudnia) pod kotwicą zmiany-1-5 (od blizna-635b „co się zmieniło” prowadzi do 1.7), lista 1.4 pod własną kotwicą; kotwice unikalne', () => {
  for (const [h, nowa, stara] of [[PL, '<h4 id="zmiany-1-5">Co się zmieniło w wersji 1.5 (8 grudnia 2026)</h4>', '<h4 id="zmiany-1-4">Co się zmieniło w wersji 1.4 (2 grudnia 2026)</h4>'],
    [EN, '<h4 id="zmiany-1-5">What changed in version 1.5 (8 December 2026)</h4>', '<h4 id="zmiany-1-4">What changed in version 1.4 (2 December 2026)</h4>']]) {
    const a = h.indexOf(nowa), b = h.indexOf(stara); assert.ok(a > 0 && b > a, 'nowa nad starą');
    assert.equal(h.split(nowa).length, 2); assert.equal(h.split(stara).length, 2);
    const ids = [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, 'kotwice unikalne');
  }
  assert.ok(PL.includes('<li><strong>Zdjęcia we Wpisach</strong> (sekcje 5, 6): Wpisy mogą mieć zdjęcia. Opisaliśmy usuwanie metadanych, automatyczne sprawdzanie zdjęć modelem Anthropic, przechowywanie w prywatnym magazynie i kasowanie razem z wpisem.</li>'));
  assert.ok(EN.includes('<li><strong>Photos in Posts</strong> (sections 5, 6): posts can include photos. We described metadata removal, automatic checking of photos with an Anthropic model, storage in private storage and deletion together with the post.</li>'));
});

test('(3) sekcja 5: Anthropic sprawdza zdjęcia we Wpisach, dostaje tylko obraz, zapisujemy tylko wynik; zdanie o trasach zostaje', () => {
  assert.match(tekst(PL), /rozpoznawanie zdjęć — zdjęcie treningu lub posiłku, które sam wysyłasz; sprawdzanie zdjęć we Wpisach — zdjęcie, które chcesz dołączyć do wpisu, zanim ktokolwiek je zobaczy; model dostaje tylko obraz \(bez treści wpisu, imienia i adresu e-mail\), a my zapisujemy wyłącznie wynik sprawdzenia, nie kopię obrazu\. Żaden z dostawców AI nie dostaje kształtu ani współrzędnych Twoich tras\./);
  assert.match(tekst(EN), /image recognition — the training or meal photo you submit yourself; checking photos in Posts — the photo you want to attach to a post, before anyone sees it; the model receives only the image \(without the text of the post, your name or your e-mail address\), and we store only the result of the check, not a copy of the image\. Neither AI provider receives the shape or the coordinates of your routes\./);
});

test('(4) sekcja 6: akapit „Zdjęcia we Wpisach” z treścią zatwierdzoną (metadane, moderacja, nic po odrzuceniu, prywatny magazyn, kasowanie, podstawy RODO); po polsku i po angielsku', () => {
  const pl = tekst((PL.match(/<p id="zdjecia-wpisy">[\s\S]*?<\/p>/) || [''])[0]), en = tekst((EN.match(/<p id="zdjecia-wpisy">[\s\S]*?<\/p>/) || [''])[0]);
  for (const f of ['Zdjęcia we Wpisach. Zdjęcie dołączasz dobrowolnie.', 'usuwamy z pliku metadane (np. miejsce i czas zrobienia zdjęcia, model telefonu)', 'modelem AI (Anthropic, sekcja 5)',
    'Nie publikujemy zdjęć z nagością, przemocą, czytelnymi dokumentami, tablicami rejestracyjnymi albo adresami oraz zdjęć, na których rozpoznać można dzieci.',
    'Zdjęcie odrzucone albo takie, którego nie udało się sprawdzić, nie jest nigdzie zapisywane.', 'w prywatnym magazynie: widzą je tylko zalogowane osoby, które widzą Twój wpis',
    'nie widzą go osoby zablokowane ani nikt, gdy wpis jest ukryty albo profil prywatny', 'plik zdjęcia kasujemy automatycznie (najpóźniej w ciągu doby)', '(art. 6 ust. 1 lit. b RODO)', '(art. 6 ust. 1 lit. f RODO)']) assert.ok(pl.includes(f), f);
  for (const f of ['Photos in Posts. Attaching a photo is voluntary.', 'remove metadata from the file (e.g. where and when the photo was taken, the phone model)', 'with an AI model (Anthropic, section 5)',
    'legible documents, licence plates or addresses, or photos in which children can be recognised', 'is not stored anywhere', 'visible only to signed-in people who can see your post',
    'not to blocked people, and to no one when the post is hidden or the profile is private', 'within one day at the latest', '(Art. 6(1)(b) GDPR)', '(Art. 6(1)(f) GDPR)']) assert.ok(en.includes(f), f);
  const sek6 = (h) => h.slice(h.indexOf('<div class="section-num">06</div>'), h.indexOf('<div class="section-num">07</div>'));
  assert.ok(sek6(PL).includes('<p id="zdjecia-wpisy">') && sek6(EN).includes('<p id="zdjecia-wpisy">'), 'w sekcji 6, po brawach');
  assert.ok(sek6(PL).indexOf('id="brawa"') < sek6(PL).indexOf('id="zdjecia-wpisy"'));
});

test('(5) bez danych osobowych: zmiana względem main nie dodaje e-maili, UUID, numerów telefonu ani kwot; test bez literałów', () => {
  const zle = [/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, /\+?\d{2,3}[ -]?\d{3}[ -]?\d{3}[ -]?\d{3}/, /\d+(,\d+)?\s?(zł|PLN|USD|\$)/i];
  const nowe = [PL.match(/<p id="zdjecia-wpisy">[\s\S]*?<\/p>/)[0], EN.match(/<p id="zdjecia-wpisy">[\s\S]*?<\/p>/)[0], PL.slice(PL.indexOf('<h4 id="zmiany">'), PL.indexOf('<h4 id="zmiany-1-4">')), EN.slice(EN.indexOf('<h4 id="zmiany">'), EN.indexOf('<h4 id="zmiany-1-4">'))];
  if (spawnSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { cwd: KORZEN }).status === 0) {
    const d = spawnSync('git', ['diff', '-U0', 'origin/main', '--', 'privacy.html', 'privacy-en.html'], { cwd: KORZEN, encoding: 'utf8' }).stdout;
    nowe.push(d.split('\n').filter((l) => /^\+/.test(l) && !/^\+\+\+/.test(l)).join('\n'));
  }
  for (const t of nowe) for (const r of zle) assert.doesNotMatch(t, r);
  for (const r of zle.slice(0, 2)) assert.doesNotMatch(SAM.replace(/\/\[[^\n]*?\/i?,?/g, ''), r);
});
