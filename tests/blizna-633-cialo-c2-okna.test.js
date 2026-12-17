'use strict';
/* blizna-633 (Ciało, paczka C2): okna oddechu, obwodu i ostrzeżenia Oddechu mocy na klockach wzornika. Decyzje Filipa 17.12:
   2) C1 (lista, blizna-632) i C2 (okna) osobno.
   5) Linia pod licznikiem obwodu: miejsce na dwa wiersze. Pole 36 px i odstęp 6 px (razem 42 px, jak przed C2), treść na środku w pionie;
      duży napis zmiany („ZMIEŃ NOGĘ”) włączany klasą, nie stylami z kodu, więc przyciski pod spodem nie skaczą przy żadnej szerokości.
   Test pilnuje w trzech oknach (znaczniki i HTML składany w JS): pismo od 12 px, cele dotyku od 44 px (zamknij, dźwięk, przełącznik
   ustawień, suwaki, „Zakończ bez zapisu”; przyciski ostrzeżenia na klockach 48 px), arkusz okien tylko dla trzech okien i tylko z tokenami.
   Bez zmian: tła okien, duży licznik, pierścień, przyciski Start, Pauza, Wstecz i Pomiń (mają już 48 px).
   Poza tabelą projektu (pomiar przed C2): tytuł okna ma po bokach miejsce na przyciski w rogach (tytuł obwodu poniżej 360 px
   mniejszy, żeby został w jednym wierszu), a ukryty komunikat #toast nie łapie dotknięć (leżał nad środkiem Start i Pauza). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (...p) => fs.readFileSync(path.join(KORZEN, ...p), 'utf8').replace(/\r\n/g, '\n');
const HTML = czytaj('zawodnik.html');
const ST = czytaj('css', 'styl-biegamy.css');
const NAZWY_PLIK = czytaj('js', 'cwiczenia-nazwy.mjs');
const wytnij = (od, doT) => { const a = HTML.indexOf(od), b = HTML.indexOf(doT, a + 1); assert.ok(a > -1 && b > a, od); return HTML.slice(a, b); };
const OKNA = wytnij('<div id="breath-modal"', '<div id="section-forma"');
const KOD = wytnij('const EX_BASE = ', 'const BREATH = {');
const KOD_OKIEN = wytnij('const CIRCUIT_CFG = ', '// ── RAPORTY AI DLA ZAWODNIKA');
const ARKUSZ = wytnij('<style id="cialo-c2">', '</style>').slice('<style id="cialo-c2">'.length);
const REGULY = ARKUSZ.split('}').filter((r) => r.trim()).map((r) => {
  const [sel, dekl] = r.split('{');
  return { sel: sel.trim(), dekl: Object.fromEntries(dekl.split(';').filter((d) => d.trim()).map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()])) };
});
const regula = (sel) => { const r = REGULY.filter((x) => x.sel === sel); assert.strictEqual(r.length, 1, sel); return r[0].dekl; };
const token = (n) => { const m = ST.match(new RegExp('--st-' + n + ':\\s*([^;]+);')); assert.ok(m, n); return m[1].trim(); };
const px = (v) => { assert.match(v, /^\d+px$/, v); return parseInt(v, 10); };
const stylZnacznika = (id) => { const m = OKNA.match(new RegExp('<div id="' + id + '" style="([^"]*)"')); assert.ok(m, id); return Object.fromEntries(m[1].split(';').filter(Boolean).map((d) => { const i = d.indexOf(':'); return [d.slice(0, i).trim(), d.slice(i + 1).trim()]; })); };

function swiat() {
  const N = {}; vm.runInNewContext(NAZWY_PLIK, { globalThis: N });
  const el = {}, dotkniete = [];
  const E = (id) => el[id] || (el[id] = { id, textContent: '', innerHTML: '', className: '', value: '', disabled: false, onclick: null, src: '',
    style: id === 'circuit-next' ? new Proxy({}, { set(o, k, v) { dotkniete.push(String(k)); o[k] = v; return true; } }) : {},
    getBoundingClientRect: () => ({}), removeAttribute() {}, pause() {}, play() {} });
  const Anim = { _playBreathCue: () => {}, _playSuccess: () => {} };
  const navigator = { vibrate: () => true };
  const ctx = {
    window: { BM_CWICZENIA_NAZWY: N.BM_CWICZENIA_NAZWY, assetUrl: (x) => x, matchMedia: () => ({ matches: true }), icHtml: () => '', ikonyWTekscie: (b, t) => { b.textContent = t; }, formaCalories: () => 0, Anim, navigator },
    document: { getElementById: E, querySelectorAll: () => [], createElement: () => ({ style: {} }) },
    localStorage: { getItem: () => null, setItem: () => {} },
    navigator, Anim, console,
    setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 1,
    getComputedStyle: () => ({ strokeDashoffset: '0' }), requestAnimationFrame: () => {},
    _wagaSwoja: async () => {}, _athleteId: null, sb: null,
  };
  vm.runInNewContext(KOD + ';globalThis.S = { CIRCUIT };', ctx);
  const tyk = (n) => { for (let i = 0; i < n; i++) ctx.S.CIRCUIT._tick(); };
  return { CIRCUIT: ctx.S.CIRCUIT, E, tyk, dotkniete };
}

test('(1) pismo od 12 px: znaczniki trzech okien, kod okien i arkusz okien', () => {
  const male = [];
  for (const m of OKNA.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) if (Number(m[1]) < 12) male.push(m[0]);
  for (const m of KOD_OKIEN.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px|fontSize = '(\d+)px'/g)) if (Number(m[1] || m[2]) < 12) male.push(m[0]);
  assert.deepStrictEqual(male, []);
  const wArkuszu = [...ARKUSZ.matchAll(/font-size:(\d+)px/g)].map((m) => Number(m[1]));
  assert.ok(wArkuszu.length >= 7 && wArkuszu.every((x) => x >= 12), JSON.stringify(wArkuszu));
  assert.strictEqual(regula('#breath-modal .cw-postep,#circuit-modal .cw-postep')['font-size'], '12px', 'licznik cykli i postęp obwodu: z 11 px na 12 px');
  assert.strictEqual(regula('#circuit-modal .cc-przelacznik')['font-size'], '12px', 'przełącznik ustawień: z 11 px na 12 px');
  assert.strictEqual(regula('#circuit-modal .cc-podpis')['font-size'], '12px', 'podpisy suwaków: z 10 px na 12 px');
  assert.strictEqual(regula('#circuit-modal .cs-podpis')['font-size'], '12px', 'podpisy podsumowania: z 9 px na 12 px');
  assert.strictEqual(regula('#circuit-modal .cw-zakoncz')['font-size'], '13px', '„Zakończ bez zapisu”: z 11 px na 13 px');
  assert.ok(OKNA.includes('<div id="breath-cycle" class="cw-postep">—</div>') && OKNA.includes('<div id="circuit-progress" class="cw-postep">—</div>'));
  assert.deepStrictEqual([...OKNA.matchAll(/<div class="cs-podpis">([^<]*)<\/div>/g)].map((m) => m[1]), ['Czas', 'Kcal', 'Ćwiczeń']);
  assert.deepStrictEqual([...OKNA.matchAll(/<div class="cc-podpis">([^<]*)<span id="(cc-[a-z]+-label)" class="cc-wartosc">/g)].map((m) => m[1] + m[2]), ['Praca: cc-work-label', 'Przerwa: cc-rest-label', 'Rundy: cc-rounds-label']);
});

test('(2) cele dotyku od 44 px: każdy przycisk okien ma klasę o znanym rozmiarze albo już miał 48 px; suwaki 44 px', () => {
  const przyciski = [...OKNA.matchAll(/<button\b([^>]*)>/g)].map((m) => ({ id: (m[1].match(/\bid="([^"]*)"/) || [])[1] || null, klasa: (m[1].match(/class="([^"]*)"/) || [])[1] || null, styl: (m[1].match(/style="([^"]*)"/) || [])[1] || '' }));
  assert.strictEqual(przyciski.length, 11, 'oddech 3, ostrzeżenie 2, obwód 6');
  const ZNANE = new Set(['cw-rog cw-rog--lewo', 'cw-rog cw-rog--prawo', 'cc-przelacznik', 'cw-zakoncz', 'st-przycisk st-przycisk--pelny', 'st-przycisk st-przycisk--drugi st-przycisk--pelny']);
  const bezKlasy = przyciski.filter((p) => !p.klasa);
  assert.deepStrictEqual(przyciski.filter((p) => p.klasa && !ZNANE.has(p.klasa)), [], 'przycisk z nieznaną klasą');
  assert.deepStrictEqual(bezKlasy.map((p) => p.id), ['breath-action', 'circuit-prev', 'circuit-action', 'circuit-skip'], 'bez klasy tylko przyciski, które miały już 48 px');
  for (const p of bezKlasy) assert.ok(/width:48px;height:48px;/.test(p.styl) || /font-size:20px;letter-spacing:0\.06em;padding:12px 40px;/.test(p.styl), p.id + ': ' + p.styl);
  for (const p of przyciski) assert.ok(!/(?:^|;)\s*(?:width|height)\s*:\s*(?:[0-3]?\d|4[0-3])px/.test(p.styl), (p.id || p.klasa) + ': ' + p.styl);
  const rog = regula('#breath-modal .cw-rog,#circuit-modal .cw-rog');
  assert.deepStrictEqual([rog.width, rog.height], ['44px', '44px'], 'zamknij i dźwięk: z 36 px na 44 px');
  assert.strictEqual(px(token('odstep-3')) + px(rog.width) / 2, 16 + 36 / 2, 'środek ikony w tym samym miejscu co przy 36 px i 16 px od brzegu');
  assert.deepStrictEqual([rog.position, rog.top, regula('#breath-modal .cw-rog--lewo').left, regula('#breath-modal .cw-rog--prawo,#circuit-modal .cw-rog--prawo').right], ['absolute', 'var(--st-odstep-3)', 'var(--st-odstep-3)', 'var(--st-odstep-3)']);
  assert.strictEqual(regula('#circuit-modal .cc-przelacznik')['min-height'], '44px', 'przełącznik ustawień: z ok. 38 px na 44 px');
  assert.strictEqual(regula('#circuit-modal .cw-zakoncz')['min-height'], '44px', '„Zakończ bez zapisu”: z ok. 15 px na 44 px');
  assert.match(ST, /^\.st-przycisk \{[^}]*min-height: 48px;/m, 'przyciski ostrzeżenia: klocek 48 px');
  const suwaki = [...OKNA.matchAll(/<input id="(cc-[a-z]+)" type="range"[^>]*>/g)];
  assert.deepStrictEqual(suwaki.map((m) => m[1]), ['cc-work', 'cc-rest', 'cc-rounds']);
  for (const m of suwaki) assert.ok(/ class="cc-suwak">$/.test(m[0]) && !/ style=/.test(m[0]), m[0]);
  const s = regula('#circuit-modal .cc-suwak');
  assert.deepStrictEqual([s.display, s.width, s.height, s.margin], ['block', '100%', '44px', '0'], 'pole dotyku suwaka 44 px');
  assert.ok(OKNA.includes('<button id="breath-sound" class="cw-rog cw-rog--lewo" onclick="BREATH.toggleSound()" title="Dźwięk" aria-label="Dźwięk">'), 'dźwięk: sama ikona, więc nazwa dla czytnika');
  assert.strictEqual(OKNA.split('<button class="cw-rog cw-rog--prawo" onclick="BREATH.close()" title="Zamknij" aria-label="Zamknij">').length - 1, 1);
  assert.strictEqual(OKNA.split('<button class="cw-rog cw-rog--prawo" onclick="CIRCUIT.close()" title="Zamknij" aria-label="Zamknij">').length - 1, 1);
});

test('(3) ostrzeżenie Oddechu mocy: „Rozumiem” i „Zamknij” na klockach wzornika, zachowanie bez zmian', () => {
  const ostrz = wytnij('<div id="wim-disclaimer"', '<div id="circuit-modal"');
  assert.match(ostrz, /\n {4}<button class="st-przycisk st-przycisk--pelny" onclick="wimAccept\(\)">Rozumiem<\/button>\n {4}<button class="st-przycisk st-przycisk--drugi st-przycisk--pelny" onclick="document\.getElementById\('wim-disclaimer'\)\.style\.display='none'">Zamknij<\/button>\n/);
  assert.strictEqual(regula('#wim-disclaimer .st-przycisk+.st-przycisk')['margin-top'], 'var(--st-odstep-2)');
  assert.ok(!/Bebas Neue',sans-serif;font-size:18px;letter-spacing:0\.05em;padding:12px/.test(ostrz), 'stary przycisk „Rozumiem”');
  assert.match(KOD_OKIEN, /function wimAccept\(\) \{\n {2}localStorage\.setItem\('bm_wimhof_ok', '1'\);\n {2}document\.getElementById\('wim-disclaimer'\)\.style\.display = 'none';\n {2}BREATH\.openWim\(\);\n\}/);
});

test('(4) linia pod licznikiem: pole na dwa wiersze 36 px + 6 px (razem 42 px jak przed C2), treść na środku, duży napis klasą', () => {
  assert.ok(OKNA.includes('<div id="circuit-next" class="cw-pod"></div>'), 'bez stylu w atrybucie');
  const p = regula('#circuit-modal .cw-pod');
  assert.strictEqual(px(p.height), 2 * px(p['line-height']), 'pole mieści dokładnie dwa wiersze');
  assert.deepStrictEqual([p.height, p['margin-bottom']], ['36px', '6px']);
  assert.strictEqual(px(p.height) + px(p['margin-bottom']), 28 + 14, 'przyciski tam, gdzie przed C2 (28 px pola i 14 px odstępu)');
  assert.deepStrictEqual([p.display, p['align-items'], p.flex, p['box-sizing']], ['flex', 'center', 'none', 'border-box'], 'stała wysokość, treść na środku w pionie, pole się nie kurczy');
  assert.deepStrictEqual([p['font-family'], p['font-size'], p.color], ['var(--st-font-tekst)', '13px', 'var(--st-tekst2)']);
  const z = regula('#circuit-modal .cw-pod.cw-pod--zmiana'), faza = stylZnacznika('circuit-phase');
  assert.strictEqual(token('font-naglowek').replace(/\s/g, ''), faza['font-family'].replace(/\s/g, ''), 'krój tokenu = krój napisu fazy');
  assert.deepStrictEqual([z['font-family'], z['font-size'], z['letter-spacing']], ['var(--st-font-naglowek)', faza['font-size'], faza['letter-spacing']], 'napis zmiany = napis fazy');
  assert.ok(px(z['line-height']) <= px(p.height), 'duży napis mieści się w polu');
  assert.strictEqual(z.color, 'var(--st-uwaga)');
  /* przebieg: klasa zmienia się w połowie pracy i wraca w przerwie oraz na końcu; styl elementu nie jest ruszany */
  const w = swiat();
  w.CIRCUIT.open('stabilizacja'); w.CIRCUIT.start(); w.tyk(10 + 19);
  assert.deepStrictEqual([w.E('circuit-next').textContent, w.E('circuit-next').className], ['STABILIZACJA · RÓWNOWAGA · KAŻDA NOGA · 40 S', 'cw-pod']);
  w.tyk(1);
  assert.deepStrictEqual([w.E('circuit-next').textContent, w.E('circuit-next').className], ['ZMIEŃ NOGĘ', 'cw-pod cw-pod--zmiana']);
  w.tyk(20);
  assert.deepStrictEqual([w.E('circuit-phase').textContent, w.E('circuit-next').className], ['Przerwa', 'cw-pod']);
  w.tyk(20 + 20); w.CIRCUIT._finish();
  assert.strictEqual(w.E('circuit-next').className, 'cw-pod', 'koniec zwykłą linią');
  assert.deepStrictEqual(w.dotkniete, [], 'pismo i kolor linii tylko z klas arkusza, nie z kodu');
  assert.ok(!/nx\.style\./.test(KOD), 'kod nie ustawia stylu linii');
  assert.match(KOD, /_podNormalnie: function\(\)\{ const nx = this\._el\('circuit-next'\); if \(nx\) nx\.className = 'cw-pod'; \},/);
});

test('(5) arkusz okien: raz w <head>, tylko trzy okna, kolory z tokenów', () => {
  assert.strictEqual(HTML.split('<style id="cialo-c2">').length - 1, 1);
  assert.ok(HTML.indexOf('<style id="cialo-c2">') < HTML.indexOf('</head>'));
  assert.ok(REGULY.length >= 15, 'reguł: ' + REGULY.length);
  for (const r of REGULY) for (const s of r.sel.split(',')) assert.match(s, /^#(breath-modal|circuit-modal|wim-disclaimer) /, s);
  assert.ok(!/#[0-9a-fA-F]{3,6}\b|rgba?\((?!var\(--st-)/.test(ARKUSZ), 'kolory tylko z tokenów --st-*');
  for (const r of REGULY) for (const [k, v] of Object.entries(r.dekl)) {
    if (/^(color|background(-color)?|border(-color)?|accent-color)$/.test(k) && !/^(none|0)$/.test(v)) assert.match(v, /var\(--st-/, r.sel + ' ' + k + ': ' + v);
  }
});

test('(6) style z atrybutów zmienionych elementów przeszły do klas; tła, licznik i Start bez zmian', () => {
  assert.ok(!/font-size:(?:9|10|11)px|width:36px;height:36px|color:var\(--muted\)|color:rgba\(255,255,255,0\.5\);font-family:DM Sans/.test(OKNA), 'stare style w znacznikach okien');
  for (const id of ['cc-summary-lbl', 'cc-work-label', 'cc-rest-label', 'cc-rounds-label']) assert.ok(OKNA.includes('<span id="' + id + '" class="cc-wartosc">'), id);
  assert.ok(OKNA.includes('<span id="cc-caret" class="ik ik-dol" aria-hidden="true"></span>'), 'strzałka bez stylu; przygaszenie z arkusza');
  assert.strictEqual(regula('#circuit-modal .cc-przelacznik .ik').opacity, '0.6');
  assert.ok(OKNA.includes('<button id="circuit-save" class="cw-zakoncz" onclick="CIRCUIT.close()" style="display:none;">Zakończ bez zapisu</button>'), 'w atrybucie tylko ukrycie na starcie (kod je zdejmuje)');
  assert.ok(OKNA.includes('<div id="breath-modal" style="display:none;position:fixed;inset:0;z-index:200;background:radial-gradient(circle at 50% 38%, #1a1422 0%, #07050c 100%);'), 'tło okna oddechu');
  assert.ok(OKNA.includes('<div id="circuit-modal" style="display:none;position:fixed;inset:0;z-index:205;background:radial-gradient(circle at 50% 38%, #14101c 0%, #07050c 100%);'), 'tło okna obwodu');
  assert.strictEqual(stylZnacznika('circuit-count')['font-size'], '44px', 'duży licznik');
  assert.strictEqual(stylZnacznika('breath-count')['font-size'], '40px');
});

test('(7) poza tabelą projektu: przyciski w rogach nie zasłaniają tytułu; ukryty komunikat (#toast) nie łapie dotknięć', () => {
  /* zrzut przed C2 przy 320 px: krzyżyk leżał na końcu tytułu „Stabilizacja i równowaga”; tytuł ma teraz po bokach miejsce na przyciski w rogach */
  const t = regula('#breath-modal #breath-title,#circuit-modal #circuit-title'), rog = regula('#breath-modal .cw-rog,#circuit-modal .cw-rog');
  for (const okno of ['breath-modal', 'circuit-modal']) {
    const brzeg = px(stylZnacznika(okno).padding);
    assert.ok(px(token('odstep-6')) >= px(token('odstep-3')) + px(rog.width) - brzeg, okno + ': odstęp tytułu od brzegu treści sięga za przycisk w rogu');
  }
  assert.deepStrictEqual([t['box-sizing'], t['max-width'], t.padding, t['text-align'], t['text-wrap']], ['border-box', '100%', '0 var(--st-odstep-6)', 'center', 'balance'], 'długi tytuł łamie się na dwa równe wiersze zamiast wchodzić pod przycisk');
  /* tytuł obwodu w jednym wierszu od 320 px. Dwa wiersze przy 320×568 podnosiły treść o 34 px, a okno (kolumna flex) ściskało wtedy
     pojemnik pierścienia: rysunek 140 px wchodził na linię pod licznikiem (zrzut po C2, poprawione). Najdłuższy tytuł („Stabilizacja
     i równowaga”) ma przy 26 px 245 px (Chromium: ramka 309 px z odstępami 2 × 32 px); od 360 px tytuł ma 26 px jak przed C2. */
  assert.strictEqual(regula('#circuit-modal #circuit-title')['font-size'], 'clamp(21px,calc(12.5vw - 19px),26px)');
  assert.ok(!('font-size' in stylZnacznika('circuit-title')), 'rozmiar tylko z arkusza: styl w atrybucie by go przebił');
  const rozmiar = (w) => Math.min(26, Math.max(21, 0.125 * w - 19)), wolne = (w) => w - 2 * px(stylZnacznika('circuit-modal').padding) - 2 * px(token('odstep-6'));
  for (const w of [320, 330, 340, 350, 360, 375, 390, 412]) assert.ok(245 * rozmiar(w) / 26 <= wolne(w), w + ' px: najdłuższy tytuł mieści się w jednym wierszu między przyciskami w rogach');
  assert.deepStrictEqual([rozmiar(320), rozmiar(360), rozmiar(412)], [21, 26, 26], 'od 360 px bez zmian');
  /* #toast ma opacity 0 i z-index 9999: bez pointer-events:none pusty prostokąt (i cały tekst ostatniego komunikatu) leżał nad środkiem Start i Pauza */
  const reg = (sel) => { const m = HTML.match(new RegExp('\\n' + sel.replace(/[.#]/g, (c) => '\\' + c) + '\\{([^}]*)\\}')); assert.ok(m, sel); return m[1]; };
  assert.match(reg('#toast'), /\n {2}pointer-events:none;\n$/);
  assert.match(reg('#toast'), /opacity:0;/);
  assert.ok(!/pointer-events/.test(reg('#toast.show')), 'widoczny komunikat też nie łapie dotknięć (nie ma przycisków)');
  assert.ok(!/getElementById\('toast'\)\.(onclick|addEventListener)/.test(HTML), 'nikt nie czeka na dotknięcie komunikatu');
});
