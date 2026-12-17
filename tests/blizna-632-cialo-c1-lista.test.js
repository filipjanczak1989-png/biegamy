'use strict';
/* blizna-632 (Ciało, paczka C1): lista Oddech i Wzmacnianie na klockach wzornika. Decyzje Filipa 17.12:
   1) css/styl-biegamy.css zdjęty z listy zakazanych tylko na C i tylko dla linii .ik-hantla (przeniesionej z css/trener.css).
   2) C1 (lista) osobno; okna oddechu, obwodu i ostrzeżenia to C2.
   3) Zakładki 44 px tylko w Ciele; klocek .st-zakladka we wzorniku zostaje 40 px.
   4) Zakładki sam tekst, bez obrazków.
   Test pilnuje w liście (znaczniki sekcji i HTML składany w JS): pismo od 12 px, cele dotyku od 44 px, zakładki na klockach
   przełączane samym aria-pressed, karty .st-karta, przyciski z klocków, „i” jako osobny przycisk obok karty, zaślepka z hantlą,
   arkusz sekcji tylko dla #section-cwiczenia i tylko z tokenami. Na zakładce Oddech karty są półprzezroczyste (color-mix z --st-karta),
   bo pod nimi jest zdjęcie z randomBreathBg; pełne tło klocka by je zasłoniło. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (...p) => fs.readFileSync(path.join(KORZEN, ...p), 'utf8').replace(/\r\n/g, '\n');
const HTML = czytaj('zawodnik.html');
const ST = czytaj('css', 'styl-biegamy.css');
const TCSS = czytaj('css', 'trener.css');
const TRENER = czytaj('trener.html');
const NAZWY_PLIK = czytaj('js', 'cwiczenia-nazwy.mjs');
const wytnij = (od, doT) => { const a = HTML.indexOf(od), b = HTML.indexOf(doT, a + 1); assert.ok(a > -1 && b > a, od); return HTML.slice(a, b); };
const LISTA = wytnij('<div id="section-cwiczenia"', '<div id="breath-modal"');
const JS = wytnij('function switchCwiczeniaTab(tab) {', 'const CIRCUIT_CFG = ');
const ARKUSZ = wytnij('<style id="cialo-c">', '</style>').slice('<style id="cialo-c">'.length);
const REGULY = ARKUSZ.split('}').filter((r) => r.trim()).map((r) => {
  const [sel, dekl] = r.split('{');
  return { sel: sel.trim(), dekl: Object.fromEntries(dekl.split(';').filter((d) => d.trim()).map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()])) };
});
const regula = (sel) => { const r = REGULY.filter((x) => x.sel === sel); assert.strictEqual(r.length, 1, sel); return r[0].dekl; };

function swiat() {
  const N = {}; vm.runInNewContext(NAZWY_PLIK, { globalThis: N });
  const el = {};
  const E = (id) => el[id] || (el[id] = { id, textContent: '', innerHTML: '', style: {}, className: '', value: '', atrybuty: {},
    setAttribute(n, v) { this.atrybuty[n] = String(v); }, getAttribute(n) { return this.atrybuty[n]; },
    getBoundingClientRect: () => ({}), removeAttribute() {}, pause() {}, play() {} });
  const Anim = { _playBreathCue: () => {}, _playSuccess: () => {} };
  const navigator = { vibrate: () => true };
  const ctx = {
    window: { BM_CWICZENIA_NAZWY: N.BM_CWICZENIA_NAZWY, assetUrl: (x) => x, matchMedia: () => ({ matches: true }), icHtml: () => '', ikonyWTekscie: (b, t) => { b.textContent = t; }, formaCalories: () => 0, Anim, navigator },
    document: { getElementById: E, querySelectorAll: () => [], createElement: (t) => ({ tag: t, style: {}, className: '', innerHTML: '' }) },
    localStorage: { getItem: () => null, setItem: () => {} },
    navigator, Anim, console,
    setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 1,
    getComputedStyle: () => ({ strokeDashoffset: '0' }), requestAnimationFrame: () => {},
    _wagaSwoja: async () => {}, _athleteId: null, sb: null,
  };
  vm.runInNewContext(wytnij('function switchCwiczeniaTab(tab) {', 'const EX_BASE = ') + wytnij('const EX_BASE = ', 'const BREATH = {')
    + ';globalThis.S = { EXERCISES, PROGRAMS, CIRCUIT_CFG, switchCwiczeniaTab, renderWzmProgramy, openProgram, renderExerciseCard, _progCard, cwBrakZdjecia, obwodOpis: _obwodOpis };', ctx);
  return { S: ctx.S, E };
}

test('(1) pismo od 12 px: znaczniki listy, karty i szczegóły każdego programu, arkusz sekcji', () => {
  const { S, E } = swiat();
  S.renderWzmProgramy();
  const html = [LISTA, E('wzm-programs').innerHTML];
  for (const p of S.PROGRAMS) { S.openProgram(p.id); html.push(E('wzm-detail').innerHTML); }
  const male = [];
  for (const h of html) for (const m of h.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) if (Number(m[1]) < 12) male.push(m[0]);
  assert.deepStrictEqual(male, []);
  const wArkuszu = [...ARKUSZ.matchAll(/font-size:(\d+)px|font:\d{3} (\d+)px/g)].map((m) => Number(m[1] || m[2]));
  assert.ok(wArkuszu.length >= 7 && wArkuszu.every((x) => x >= 12), JSON.stringify(wArkuszu));
  assert.strictEqual(regula('#section-cwiczenia .cw-linia')['font-size'], '12px', 'partie, dawka oddechu i „N ĆWICZEŃ”: z 10 px na 12 px');
  assert.strictEqual(regula('#section-cwiczenia .cw-opis')['font-size'], '12px');
  assert.strictEqual(regula('#section-cwiczenia .cw-programy')['font-size'], '13px', '„Programy”: z 11 px na 13 px');
  assert.match(ST, /^\.st-zakladka \{[^}]*font: 600 13px\/1 /m, 'zakładki: pismo 13 px z klocka');
});

test('(1) cele dotyku od 44 px: każdy przycisk listy ma klasę o znanym rozmiarze; „i” to osobny przycisk obok karty', () => {
  const { S, E } = swiat();
  S.renderWzmProgramy(); S.openProgram('core');
  const html = LISTA + E('wzm-programs').innerHTML + E('wzm-detail').innerHTML;
  const klasy = [...html.matchAll(/<button\b([^>]*)>/g)].map((m) => (m[1].match(/class="([^"]*)"/) || [null, '(brak klasy)'])[1]);
  const ZNANE = new Set(['cw-wstecz', 'st-zakladka', 'st-karta cw-karta', 'st-karta cw-karta cw-ostatnia', 'cw-info', 'cw-programy', 'st-przycisk st-przycisk--pelny cw-obwod']);
  assert.ok(klasy.length >= 14, 'przycisków: ' + klasy.length);
  assert.deepStrictEqual(klasy.filter((k) => !ZNANE.has(k)), [], 'przycisk bez klasy o znanym rozmiarze');
  assert.ok(!/role="button"/.test(html), 'bez udawanych przycisków');
  for (const m of html.matchAll(/<button\b[^>]*style="([^"]*)"/g)) assert.ok(!/(?:^|;)\s*(?:width|height)\s*:\s*(?:[0-3]?\d|4[0-3])px/.test(m[1]), m[0]);
  const w = regula('#section-cwiczenia .cw-wstecz');
  assert.deepStrictEqual([w.width, w.height], ['44px', '44px'], 'strzałka wstecz z 30 px na 44 px');
  assert.ok(LISTA.includes('<button class="cw-wstecz" onclick="showSection(\'home\')" aria-label="Wstecz"><span class="ik ik-lewo" aria-hidden="true"></span></button>'), 'strzałka: sama ikona, więc nazwa dla czytnika');
  assert.strictEqual(regula('#section-cwiczenia .cw-zakladki .st-zakladka')['min-height'], '44px');
  assert.strictEqual(regula('#section-cwiczenia .cw-programy')['min-height'], '44px');
  const i = regula('#section-cwiczenia .cw-info'), k = regula('#section-cwiczenia .cw-info-kolko');
  assert.deepStrictEqual([i.width, i.height, k.width, k.height], ['44px', '44px', '24px', '24px'], '„i”: cel 44 px, widoczne kółko 24 px');
  assert.match(ST, /^\.st-przycisk \{[^}]*min-height: 48px;/m, 'przycisk obwodu: klocek 48 px');
  const wim = LISTA.slice(LISTA.indexOf('<div class="cw-z-info">'));
  assert.match(wim, /^<div class="cw-z-info">\n\s*<button class="st-karta cw-karta cw-ostatnia" onclick="openWim\(\)">[\s\S]*?<\/button>\n\s*<button class="cw-info" onclick="wimShowInfo\(\)" title="Bezpieczeństwo" aria-label="Bezpieczeństwo"><span class="cw-info-kolko" aria-hidden="true">i<\/span><\/button>\n\s*<\/div>/);
  assert.ok(!/wimShowInfo|<button/.test(wim.slice(wim.indexOf('<button') + 7, wim.indexOf('</button>'))), 'karta nie ma w sobie drugiego przycisku');
  assert.ok(!/stopPropagation/.test(LISTA));
  assert.strictEqual(regula('#section-cwiczenia .cw-z-info').position, 'relative');
  assert.deepStrictEqual([i.position, i.top, i.right], ['absolute', '0', '0']);
});

test('(2) zakładki na klockach wzornika: sam tekst, 44 px tylko w Ciele, przełącznik zmienia tylko aria-pressed', () => {
  assert.match(LISTA, /<div class="st-zakladki cw-zakladki">\n\s*<button id="ctab-oddech" class="st-zakladka" onclick="switchCwiczeniaTab\('oddech'\)" aria-pressed="true">Oddech<\/button>\n\s*<button id="ctab-wzmacnianie" class="st-zakladka" onclick="switchCwiczeniaTab\('wzmacnianie'\)" aria-pressed="false">Wzmacnianie<\/button>\n\s*<\/div>/);
  assert.ok(!/icon-ex-breath|icon-type-wzmacniajacy/.test(LISTA), 'zakładki bez obrazków');
  assert.match(ST, /^\.st-zakladka \{ min-height: 40px;/m, 'klocek wzornika zostaje 40 px');
  const { S, E } = swiat();
  const dotkniete = [];
  for (const id of ['ctab-oddech', 'ctab-wzmacnianie']) E(id).style = new Proxy({}, { set(o, k, v) { dotkniete.push(id + '.' + String(k)); o[k] = v; return true; } });
  S.switchCwiczeniaTab('wzmacnianie');
  assert.deepStrictEqual([E('ctab-oddech').getAttribute('aria-pressed'), E('ctab-wzmacnianie').getAttribute('aria-pressed')], ['false', 'true']);
  assert.deepStrictEqual([E('cw-tab-oddech').style.display, E('cw-tab-wzmacnianie').style.display], ['none', 'block']);
  S.switchCwiczeniaTab('oddech');
  assert.deepStrictEqual([E('ctab-oddech').getAttribute('aria-pressed'), E('ctab-wzmacnianie').getAttribute('aria-pressed')], ['true', 'false']);
  assert.deepStrictEqual([E('cw-tab-oddech').style.display, E('cw-tab-wzmacnianie').style.display], ['block', 'none']);
  assert.deepStrictEqual(dotkniete, [], 'kolory zakładek z klocka, nie z kodu');
});

test('(3) karty technik, programów i ćwiczeń: klocek .st-karta, teksty z klas arkusza', () => {
  const { S, E } = swiat();
  const technik = LISTA.match(/<button class="st-karta cw-karta[^"]*" onclick="(?:openBreath\('[a-z0-9]+'\)|openWim\(\))">[\s\S]*?<\/button>/g) || [];
  assert.strictEqual(technik.length, 3, 'trzy karty technik');
  for (const k of technik) assert.ok(!/ style=/.test(k), 'karta techniki bez stylu w atrybutach: ' + k.slice(0, 80));
  for (const k of Object.keys(S.EXERCISES)) assert.ok(!/ style=/.test(S.renderExerciseCard(S.EXERCISES[k], false)), k);
  for (const p of S.PROGRAMS) assert.ok(!/ style=/.test(S._progCard(p).replace(/<img [^>]*>/g, '')), p.id);
  S.renderWzmProgramy();
  assert.strictEqual(E('wzm-programs').innerHTML.split('<button class="st-karta cw-karta" onclick="openProgram(').length - 1, S.PROGRAMS.length);
  S.openProgram('pelny');
  const karty = E('wzm-detail').innerHTML.match(/<div class="st-karta cw-karta[^"]*">/g) || [];
  assert.strictEqual(karty.length, S.PROGRAMS.find((p) => p.id === 'pelny').exerciseIds.length);
  assert.deepStrictEqual(karty.map((k) => /cw-ostatnia/.test(k)), karty.map((_, i) => i === karty.length - 1), 'odstęp znika tylko pod ostatnią kartą');
  assert.ok(!/rgba\(20,15,30|rgba\(255,255,255,0\.0[45]\)/.test(LISTA + JS), 'stare tła kart');
  assert.deepStrictEqual([regula('#section-cwiczenia .cw-tytul')['font-size'], regula('#section-cwiczenia .cw-tytul')['font-family']], ['20px', 'var(--st-font-naglowek)']);
  assert.strictEqual(regula('#section-cwiczenia .cw-opis').color, 'var(--st-tekst2)');
  assert.deepStrictEqual([regula('#section-cwiczenia .cw-obraz').width, regula('#section-cwiczenia .cw-obraz').height], ['64px', '64px']);
  assert.strictEqual(regula('#section-cwiczenia .cw-karta.cw-ostatnia')['margin-bottom'], '0');
  assert.strictEqual(regula('#section-cwiczenia #cw-tab-oddech .cw-karta').background, 'color-mix(in srgb,var(--st-karta) 60%,transparent)',
    'na Oddechu zdjęcie tła (randomBreathBg) dalej widać przez karty; bez color-mix zostaje pełne tło klocka');
});

test('(4) „Programy” i przycisk obwodu na klockach', () => {
  const { S, E } = swiat();
  S.openProgram('core');
  const det = E('wzm-detail').innerHTML;
  assert.ok(det.startsWith('<button class="cw-programy" onclick="closeProgram()"><span class="ik ik-lewo" aria-hidden="true"></span> Programy</button>'), det.slice(0, 120));
  assert.ok(det.includes('<button class="st-przycisk st-przycisk--pelny cw-obwod" onclick="startCircuit(\'core\')"><span class="ik ik-odtworz" aria-hidden="true"></span> <span id="wzm-obwod-opis">Uruchom obwód\u00a0· 40\u00a0s\u00a0/\u00a020\u00a0s\u00a0· 2\u00a0rundy</span></button>'));
  /* klocek przycisku (15 px) łamie napis już przy 360 px: zwykła spacja tylko tam, gdzie wolno złamać wiersz; liczba nie odrywa się od jednostki */
  const kawalki = (s) => s.split(' ').map((x) => x.replace(/\u00a0/g, '_'));
  assert.deepStrictEqual(kawalki(S.obwodOpis()), ['Uruchom', 'obwód_·', '40_s_/_20_s_·', '2_rundy']);
  S.CIRCUIT_CFG.work = 60; S.CIRCUIT_CFG.rest = 10; S.CIRCUIT_CFG.rounds = 1;
  assert.deepStrictEqual(kawalki(S.obwodOpis()), ['Uruchom', 'obwód_·', '60_s_/_10_s_·', '1_runda']);
  S.CIRCUIT_CFG.rounds = 5;
  assert.deepStrictEqual(kawalki(S.obwodOpis()), ['Uruchom', 'obwód_·', '60_s_/_10_s_·', '5_rund']);
  const o = regula('#section-cwiczenia .cw-obwod');
  assert.deepStrictEqual([o['line-height'], o['text-wrap']], ['1.25', 'balance'], 'dwa czytelne wiersze: „Uruchom obwód ·” i „40 s / 20 s · 2 rundy”');
});

test('(5) zaślepka brakującego zdjęcia: hantla, styl w arkuszu sekcji; .ik-hantla raz, we wspólnym arkuszu', () => {
  const { S } = swiat();
  let nowy = null; const img = { parentNode: { replaceChild(n, s) { nowy = { n, s }; } } };
  S.cwBrakZdjecia(img);
  assert.ok(nowy && nowy.s === img, 'zaślepka wchodzi w miejsce zdjęcia');
  assert.strictEqual(nowy.n.className, 'cw-brak-zdjecia');
  assert.strictEqual(nowy.n.innerHTML, '<span class="ik ik-hantla" aria-hidden="true"></span>');
  assert.deepStrictEqual(Object.keys(nowy.n.style), [], 'bez stylu w kodzie');
  const z = regula('#section-cwiczenia .cw-brak-zdjecia');
  assert.deepStrictEqual([z.width, z.height], ['64px', '64px']);
  const def = (s) => s.split('\n').filter((l) => /^\.ik-hantla \{ --ik:/.test(l));
  assert.strictEqual(def(ST).length, 1, 'w css/styl-biegamy.css dokładnie raz');
  assert.strictEqual(def(TCSS).length, 0, 'z css/trener.css zdjęta');
  assert.strictEqual(def(ST)[0], ".ik-hantla { --ik: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12'/%3E%3C/svg%3E\"); }");
  assert.ok((TRENER.match(/class="ik ik-hantla"/g) || []).length >= 3, 'trener.html dalej jej używa');
  assert.ok(TRENER.indexOf('href="css/styl-biegamy.css"') > -1 && TRENER.indexOf('href="css/styl-biegamy.css"') < TRENER.indexOf('href="css/trener.css"'), 'trener.html ładuje wspólny arkusz');
  assert.ok(!/ik-aparat/.test(JS), 'aparat został przy zdjęciach posiłków');
});

test('(6) arkusz sekcji: raz w <head>, tylko #section-cwiczenia, kolory z tokenów', () => {
  assert.strictEqual(HTML.split('<style id="cialo-c">').length - 1, 1);
  assert.ok(HTML.indexOf('<style id="cialo-c">') < HTML.indexOf('</head>'));
  assert.ok(REGULY.length >= 15, 'reguł: ' + REGULY.length);
  for (const r of REGULY) assert.match(r.sel, /^#section-cwiczenia /, r.sel);
  assert.ok(!/#[0-9a-fA-F]{3,6}\b|rgba?\((?!var\(--st-)/.test(ARKUSZ), 'kolory tylko z tokenów --st-*');
  for (const r of REGULY) for (const [k, v] of Object.entries(r.dekl)) {
    if (/^(color|background(-color)?|border(-color)?)$/.test(k) && !/^(none|0)$/.test(v)) assert.match(v, /var\(--st-/, r.sel + ' ' + k + ': ' + v);
  }
});
