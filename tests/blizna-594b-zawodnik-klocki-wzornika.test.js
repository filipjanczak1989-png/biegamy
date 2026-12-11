/* BLIZNA 594b (11.12.2026): zawodnik.html na klockach wzornika. Natywne alert/confirm na js/dialogi.js (593), emoji w przyciskach i etykietach interfejsu
   na ikony z zestawu (css/styl-biegamy.css), DM Sans zamiast DM Mono i Intera, kolory deklaracji CSS z tokenów --st-*. Funkcje bez zmian.
   Zostają jako TREŚĆ: wybór emoji i reakcje użytkownika, teksty zapisywane w bazie (powiadomienia, wiadomości głosowe), kolory danych (wykresy, typy treningów). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const czytaj = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ZAW = czytaj('zawodnik.html'), ST = czytaj('css/styl-biegamy.css'), SW = czytaj('sw.js');

const bezKomentarzy = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const KOD = bezKomentarzy(ZAW);
const EM = /(?:\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)/gu;

test('594b: zawodnik.html bez natywnych alert/confirm/prompt, okna z js/dialogi.js', () => {
  assert.equal((KOD.match(/(?<![\w.$])(alert|confirm|prompt)\s*\(/g) || []).length, 0);
  assert.equal((KOD.match(/window\.(alert|confirm|prompt)\s*\(/g) || []).length, 0);
  assert.equal((KOD.match(/await potwierdz\(/g) || []).length, 13, '13 potwierdzeń');
  assert.equal((KOD.match(/await okno\(/g) || []).length, 2, '2 komunikaty');
});

test('594b: js/dialogi.js ładowany po sb.js i wyniki-api.js, przed pierwszym użyciem; w precache obu list', () => {
  const i = ZAW.indexOf('<script src="sb.js"></script>\n<script src="js/wyniki-api.js"></script><script src="js/dialogi.js"></script>');
  assert.ok(i > 0);
  assert.ok(i < ZAW.indexOf('await potwierdz('));
  assert.equal((SW.match(/'\/js\/dialogi\.js'/g) || []).length, 2);
  assert.ok(ZAW.includes('href="css/styl-biegamy.css"'));
});

test('594b: potwierdzenia usuwania są groźne (czerwony przycisk), reszta ma własne etykiety', () => {
  for (const t of ['Usunąć ten cel?', 'Usunąć ten log?', 'Usunąć ten trening?']) {
    const m = KOD.match(new RegExp("potwierdz\\(" + t.replace(/[?]/g, '\\?').replace(/^/, "'") + "'[^)]*\\)"));
    assert.ok(m && /niebezpieczne: true/.test(m[0]), t);
  }
  assert.match(KOD, /potwierdz\(`Zablokować \$\{targetName\}\?[^`]*`, \{ tak: 'Zablokuj', niebezpieczne: true \}/);
});

test('594b: DM Mono i Inter znikają ze strony (poza komentarzami)', () => {
  assert.equal((KOD.match(/DM Mono/g) || []).length, 0);
  assert.equal((KOD.match(/\bInter\b/g) || []).length, 0);
  assert.equal((KOD.match(/monospace/g) || []).length, 0);
});

test('594b: ikony użyte w zawodnik.html istnieją w zestawie (.ik-*)', () => {
  const uzyte = new Set([...ZAW.matchAll(/class="ik ik-([a-z-]+)/g)].map((m) => m[1]));
  for (const m of ZAW.matchAll(/(?:ikona|icon): '([a-z-]+)'/g)) uzyte.add(m[1]);
  for (const m of ZAW.matchAll(/ikFallback = \{([^}]*)\}/g)) for (const x of m[1].matchAll(/: '([a-z-]+)'/g)) uzyte.add(x[1]);
  for (const n of ['odtworz', 'pauza', 'stop', 'glosnik', 'wycisz', 'mikrofon', 'ostrzezenie', 'buzka', 'dzwonek', 'dymek', 'flaga', 'odznaka', 'zegar', 'kalendarz', 'ok-kolo', 'cel', 'osoba', 'ogien', 'serce', 'lewo', 'prawo'])
    uzyte.add(n);
  const braki = [...uzyte].filter((n) => !new RegExp('\\.ik-' + n + ' \\{').test(ST));
  assert.deepEqual(braki, []);
});

test('594b: etykiety interfejsu bez emoji (przyciski, nagłówki, menu, komunikaty)', () => {
  const ZAKAZ = [
    'Mój profil', 'Dźwięki: ', 'BiegaMy: Wyzwanie', 'O nas', 'Regulamin', 'Polityka prywatności', 'Pogoda', 'Otwórz Ciało', 'Ćwiczenia oddechowe',
    'Sprawdź datę', 'WZNÓW', 'PAUZA', 'Uruchom obwód', 'Cofnij wiadomość', 'POJEDYNKI 1v1', 'Wyzwano Cię', 'Aktywne (', 'Wysłane (', 'Rodzaje treningów',
    'Zanim zaczniesz', 'Plan trenera: ', 'Twój plan: ', 'Pojedynek przyjęty', 'Wyzwanie wysłane', 'Easter Egg odblokowany', 'Powiadomienia włączone', 'Emaile włączone',
  ];
  const linie = KOD.split('\n');
  for (const t of ZAKAZ) {
    const hit = linie.filter((l) => l.includes(t));
    assert.ok(hit.length > 0, 'brak tekstu: ' + t);
    for (const l of hit) {
      const idx = l.indexOf(t);
      const okolica = l.slice(Math.max(0, idx - 12), idx + t.length + 12);
      assert.equal((okolica.match(EM) || []).length, 0, t + ' ma emoji: ' + okolica);
    }
  }
});

test('594b: przyciski sterujące (odtwarzanie, pauza, stop, dźwięk, mikrofon) mają ikony z zestawu, nie znaki', () => {
  /* wiadomość głosowa (playVoice) zapisuje przycisk w treści wiadomości w bazie: zostaje */
  const bezGlosu = KOD.split('\n').filter((l) => !/voice-play|audio\.onended|btn\.textContent = '⏸️'/.test(l)).join('\n');
  assert.doesNotMatch(bezGlosu, /(?:textContent|innerHTML) = [^;\n]*'(?:▶|⏸|⏹|🔊|🔇|🎤)/u);
  for (const n of ['odtworz', 'pauza', 'stop', 'glosnik', 'wycisz', 'mikrofon'])
    assert.ok(KOD.includes('ik-' + n), n);
  assert.match(KOD, /BM_WPIS\.pytaj\(\{ ikona: 'zegar'/);
  assert.match(KOD, /_ikS\.className = 'ik ik-' \+ o\.ikona/);
});

test('594b: powiadomienia: ikona zapasowa z zestawu (ikFallback), onerror obrazka też; brak starej zmiennej emoji', () => {
  assert.match(KOD, /var ikFallback = \{ brawa: 'serce'/);
  assert.match(KOD, /ikFallback\[n\.type\] \|\| 'dzwonek'/);
  assert.equal((KOD.match(/\$\{emoji\}/g) || []).length, 0);
  assert.equal((KOD.match(/emojiFallback/g) || []).length, 0);
  assert.equal((KOD.match(/class=\\\\'ik ik-\$\{ikNazwa\}/g) || []).length, 1, 'onerror obrazka');
});

test('594b: pojedynki: typy z ikonami z zestawu, bez emoji w etykiecie typu', () => {
  assert.match(KOD, /km:\s+\{ label:'Kilometry',\s+icon:'cel'/);
  assert.match(KOD, /return \(t\.label \|\| escapeHtml\(d\.type\)\)/);
});

test('594b: kolory w deklaracjach CSS tylko z tokenów lub z listy wyjątków (biel, czerń, fiolet, ciemne gradienty modali)', () => {
  const MAPA = ['#f0ede8', '#66636e', '#3db870', '#4ade80', '#22c55e', '#2a9a58', '#e8b840', '#fbbf24', '#f0a830', '#e8a040', '#f4c04a', '#ffcc00', '#5090e0', '#60a5fa', '#aac8ff', '#5b8cff', '#e05050', '#f87171', '#e8561e', '#d4501a', '#d44c18', '#f06030', '#ff7a45', '#ff7a3d', '#ff8855', '#fb923c', '#07070a', '#1a1a22'];
  const OMIN = /forma-toggle-dot|Chart|canvas|getContext|ctx\.|fillStyle|strokeStyle|datasets|backgroundColor|borderColor|pointBackground|addColorStop|setAttribute\(/;
  const DEKL = /((?:^|[\s;"'{(])(?:color|background(?:-color|-image)?|border(?:-top|-bottom|-left|-right)?(?:-color)?|fill|stroke|box-shadow|outline(?:-color)?|text-shadow|caret-color|accent-color)\s*:\s*)([^;"'`{}<>]*)/g;
  const zle = [];
  KOD.split('\n').forEach((l, i) => {
    if (OMIN.test(l)) return;
    for (const m of l.matchAll(DEKL)) for (const h of m[2].match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) || []) if (MAPA.includes(h.toLowerCase())) zle.push(h + ' @' + (i + 1));
  });
  assert.deepEqual(zle.slice(0, 5), []);
  assert.ok((ZAW.match(/var\(--st-(?:tekst|ok|uwaga|info|blad|akcent2?|akcent3|tlo|karta3)\)/g) || []).length >= 70);
});

test('594b: wybór emoji i reakcje użytkownika zostają treścią (nie zamieniamy na ikony)', () => {
  assert.match(ZAW, /const EMOJIS = \['🔥','💪','👏'/);
  assert.match(ZAW, /insertEmoji\('😊'\)">😊<\/button>/);
  assert.match(ZAW, /type==='fire'\?'🔥'/);
});
