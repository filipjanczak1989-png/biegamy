const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const bez = html.split('\n').filter((l) => !l.includes('data:image/jpeg;base64')).join('\n');

test('603b: DM Mono i Inter znikają z index.html, pismo to DM Sans i Bebas Neue', () => {
  assert.doesNotMatch(bez, /DM Mono/);
  assert.doesNotMatch(bez, /\bInter\b/);
  assert.doesNotMatch(bez, /monospace/);
});

test('603b: przyciski z → mają ikonę ik-strzalka, a nie znaczek tekstowy', () => {
  for (const t of ['Zaczynamy', 'Kontynuuj', 'Zaloguj się', 'Utwórz konto', 'Zapisz nowe hasło']) {
    assert.match(bez, new RegExp(t + ' <span class="ik ik-strzalka" aria-hidden="true"></span>'), t);
  }
  assert.equal((bez.match(/Zaloguj się <span class="ik ik-strzalka"/g) || []).length, 2, 'znacznik i innerHTML przy przełączaniu zakładki');
  assert.equal((bez.match(/Utwórz konto <span class="ik ik-strzalka"/g) || []).length, 2);
  assert.doesNotMatch(bez, /(Zaczynamy|Kontynuuj|Zaloguj się|Utwórz konto|Zapisz nowe hasło) →/);
});

test('603b: › ✕ ↗ i → w podpowiedzi PWA to ikony; ✕ ma aria-label', () => {
  assert.match(bez, /Szczegóły <span class="ik ik-prawo"/);
  assert.match(bez, /aria-label="Zamknij"><span class="ik ik-zamknij"/);
  assert.match(bez, /<span class="ik ik-trend-gora" aria-hidden="true"><\/span> Poleć BiegaMy znajomym/);
  assert.match(bez, /<\/b> <span class="ik ik-strzalka" aria-hidden="true"><\/span> <b style="color:#e8561e">„Dodaj/);
  const bezKomentarzy = bez.replace(/\/\*[^]*?\*\//g, '').replace(/<!--[^]*?-->/g, '').split('\n').map((l) => l.replace(/\s\/\/.*$/, '').replace(/^\s*\/\/.*$/, '')).join('\n');
  assert.equal((bezKomentarzy.match(/[→←›‹✕✖↗↘]/g) || []).length, 0);
});

test('603b: udostępnianie używa okno/zapytaj z dialogi.js, bez alert/prompt', () => {
  assert.doesNotMatch(bez, /\balert\(/);
  assert.doesNotMatch(bez, /[^.]\bprompt\(/);
  assert.match(bez, /await zapytaj\('Skopiuj link:', data\.url\)/);
  assert.match(bez, /await okno\('Link skopiowany \\u2014 wklej znajomym!'\)/);
  assert.match(bez, /_pwaDeferred\.prompt\(\)/);
});

test('603b: dialogi.js ładowany po potwierdzenie-maila.js (kolejność z testu 573 zachowana)', () => {
  const a = bez.indexOf('<script src="sb.js"></script>\n<script src="js/potwierdzenie-maila.js"></script>');
  const b = bez.indexOf('<script src="js/dialogi.js"></script>');
  assert.ok(a > 0 && b > a);
  assert.ok(b < bez.indexOf('<script src="js/akcja.mjs"></script>'));
});
