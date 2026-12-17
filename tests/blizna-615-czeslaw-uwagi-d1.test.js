// Blizna 615: uwagi z pierwszego testu D1 (gotowe wejścia, głos przeglądarki).
// 1) Czesław czyta wyłącznie polskim głosem; bez polskiego głosu zostają napisy, a ?diag=1 mówi, czym czytał ostatnio.
// 2) Każde gotowe wejście ma 3 do 5 wersji; ta sama nie pada dwa razy z rzędu.
// 3) Dopasowanie słów łapie odmianę i przedrostki (napić, zabolało, kolana), bez fałszywych trafień na podobnych wyrazach.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const MJS = czytaj('js/czeslaw-demo.mjs');
const KW = czytaj('js/czeslaw-kwestie.js');
const HTML = czytaj('czeslaw-demo.html');

function elem() {
  const e = { textContent: '', hidden: false, value: '', atr: {}, dzieci: [], sluchacze: {} };
  e.setAttribute = (k, v) => { e.atr[k] = String(v); };
  e.addEventListener = (n, f) => { (e.sluchacze[n] = e.sluchacze[n] || []).push(f); };
  e.appendChild = (d) => { e.dzieci.push(d); };
  return e;
}
function swiat() {
  const zdarzenia = [];
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.Event = function (n) { this.type = n; };
  g.dispatchEvent = (ev) => { zdarzenia.push(ev.type); };
  g.globalThis = g;
  vm.createContext(g);
  vm.runInContext(KW, g);
  vm.runInContext(MJS, g);
  return { g, zdarzenia };
}
const PL_SIEC = { name: 'Google polski', lang: 'pl-PL', localService: false };
const PL_LOK = { name: 'Microsoft Paulina - Polish (Poland)', lang: 'pl-PL', localService: true };
const PL_WIELO = { name: 'Microsoft AndrewMultilingual Online (Natural)', lang: 'pl-PL', localService: false };
const ESPEAK = { name: 'eSpeak Polish', lang: 'pl', localService: true };
const EN = { name: 'Google US English', lang: 'en-US', localService: true };
const DE = { name: 'Google Deutsch', lang: 'de-DE', localService: false };

function zbuduj(o) {
  o = o || {};
  const { g, zdarzenia } = swiat();
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  const mowione = [], czasy = [];
  const zegar = { setTimeout: (f, ms) => { czasy.push(ms); return 1; }, setInterval: () => 1, clearInterval: () => {}, clearTimeout: () => {} };
  const synteza = { getVoices: () => (o.glosy || [PL_SIEC]), cancel: () => {}, speak: (w) => { mowione.push(w); } };
  function Wypowiedz(t) { this.text = t; }
  const losy = (o.losy || []).slice();
  const opcje = { el, kwestie: g.BM_CZESLAW_KWESTIE, zegar, synteza, Wypowiedz, rozpoznawanie: () => null, online: () => o.online !== false, mozg: !!o.pytaj, pytaj: o.pytaj, glosZdalny: o.glosZdalny };
  if (!o.bezLosu) opcje.los = () => (losy.length ? losy.shift() : 0);
  const scena = g.BM_CZESLAW.scena(opcje);
  scena.start();
  return { g, el, scena, mowione, czasy, zdarzenia, C: g.BM_CZESLAW, K: g.BM_CZESLAW_KWESTIE };
}
const tik = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const idx = (s, id) => s.scena.lista.findIndex((k) => k.id === id);
const wszystkie = (k) => [k.tekst].concat(k.warianty || []);

test('(1) głos: nigdy obcy język; pl-PL przed samym „pl”, wielojęzyczny i eSpeak na końcu', () => {
  const { g } = swiat(), C = g.BM_CZESLAW;
  assert.strictEqual(C.wybierzGlos([EN, DE], false), null, 'same obce głosy = brak głosu');
  assert.strictEqual(C.wybierzGlos([], false), null);
  assert.strictEqual(C.wybierzGlos([EN, PL_SIEC, DE], false).name, 'Google polski');
  assert.strictEqual(C.wybierzGlos([PL_WIELO, PL_SIEC], false).name, 'Google polski', 'głos wielojęzyczny przegrywa ze zwykłym polskim');
  assert.strictEqual(C.wybierzGlos([ESPEAK, PL_WIELO], false).name, PL_WIELO.name, 'wielojęzyczny lepszy od eSpeak');
  assert.strictEqual(C.wybierzGlos([PL_SIEC, PL_LOK], false).name, PL_LOK.name, 'przy remisie lokalny');
  assert.strictEqual(C.wybierzGlos([{ name: 'Polski', lang: 'pl', localService: true }, PL_SIEC], false).name, 'Google polski', 'pełne pl-PL przed samym pl');
  assert.strictEqual(C.wybierzGlos([PL_SIEC, EN], true), null, 'bez sieci głos sieciowy odpada, obcy lokalny nie wchodzi');
  assert.strictEqual(C.wybierzGlos([{ name: 'Plattdeutsch', lang: 'pld-DE', localService: true }], false), null, 'język zaczynający się od pl, ale nie polski');
});

test('(2) scena bez polskiego głosu: nic nie idzie do syntezy, napis jest na ekranie, diagnoza mówi to wprost', async () => {
  const s = zbuduj({ glosy: [EN, DE] });
  s.scena.kwestia(idx(s, 'rece'));
  await tik();
  assert.strictEqual(s.mowione.length, 0, 'obcym głosem nie czyta');
  assert.match(s.el.odpowiedz.textContent, /Ręce luźno/);
  assert.strictEqual(s.czasy.length, 1, 'napisy z ruchem ust kończy zegar');
  assert.strictEqual(s.scena.ostatnio().glos, null);
  const d = s.C.diagnoza({ glosy: [EN, DE], synteza: true, ostatnio: s.scena.ostatnio() }).join('\n');
  assert.match(d, /UWAGA: urządzenie ma głosy, ale żadnego polskiego/);
  assert.match(d, /Ostatnio czytał: NIC \(brak polskiego głosu, same napisy\)/);
});

test('(3) scena z polskim głosem: każda wypowiedź ma lang pl-PL i polski głos; diagnoza pokazuje, którym czytał', async () => {
  const s = zbuduj({ glosy: [EN, PL_WIELO, PL_SIEC] });
  s.scena.kwestia(idx(s, 'tankuj'));
  await tik();
  assert.ok(s.mowione.length >= 1);
  s.mowione.forEach((w) => { assert.strictEqual(w.lang, 'pl-PL'); assert.strictEqual(w.voice.name, 'Google polski'); });
  assert.deepStrictEqual(JSON.parse(JSON.stringify(s.scena.ostatnio().glos)), { name: 'Google polski', lang: 'pl-PL', localService: false });
  assert.strictEqual(s.g.BM_CZESLAW.ostatnio, s.scena.ostatnio(), 'strona czyta stan z BM_CZESLAW.ostatnio');
  assert.ok(s.zdarzenia.includes('czeslaw-diag'), 'scena daje znać stronie, że diagnoza się zmieniła');
  const d = s.C.diagnoza({ glosy: [EN, PL_SIEC], ostatnio: s.scena.ostatnio() }).join('\n');
  assert.match(d, /Ostatnio czytał: Google polski \[pl-PL\] sieciowy/);
  assert.match(s.C.diagnoza({ glosy: [PL_SIEC] }).join('\n'), /Ostatnio czytał: jeszcze nic/);
});

test('(4) diagnoza: ostatnie pytanie z wynikiem dopasowania; głos zdalny nazwany', async () => {
  const s = zbuduj({});
  await s.scena.odpowiedz('Boli mnie kolano');
  assert.match(s.C.diagnoza({ glosy: [PL_SIEC], ostatnio: s.scena.ostatnio() }).join('\n'), /Ostatnie pytanie: „Boli mnie kolano” → wejście bol/);
  await s.scena.odpowiedz('Jaka jest stolica Peru');
  assert.match(s.C.diagnoza({ glosy: [PL_SIEC], ostatnio: s.scena.ostatnio() }).join('\n'), /→ BRAK dopasowania/);
  await s.scena.odpowiedz('   ');
  assert.match(s.C.diagnoza({ glosy: [PL_SIEC], ostatnio: s.scena.ostatnio() }).join('\n'), /Ostatnie pytanie: puste \(mikrofon nic nie oddał\)/);
  const m = zbuduj({ pytaj: async () => ({ ok: true, odpowiedz: 'Tankuj.' }), glosZdalny: async () => true });
  await m.scena.odpowiedz('Ile pić?'); await tik();
  const d = m.C.diagnoza({ glosy: [PL_SIEC], ostatnio: m.scena.ostatnio() }).join('\n');
  assert.match(d, /Ostatnio czytał: głos zdalny/); assert.match(d, /„Ile pić\?” → mózg/);
  assert.strictEqual(m.mowione.length, 0);
});

test('(5) strona: diagnoza odświeża się po zdarzeniu sceny i dostaje ostatni stan; los podaje strona, nie scena', () => {
  assert.match(HTML, /ostatnio: window\.BM_CZESLAW\.ostatnio \|\| null/);
  assert.match(HTML, /window\.addEventListener\('czeslaw-diag', odswiez\)/);
  assert.match(HTML, /los: function \(\) \{ return Math\.random\(\); \}/);
  assert.ok(!/Math\.random/.test(MJS), 'scena bez własnego losu (zrzuty i testy powtarzalne)');
});

test('(6) każde wejście ma 3 do 5 różnych wersji, krótkich; podstawowa zostaje pierwsza', () => {
  const { g } = swiat(), K = g.BM_CZESLAW_KWESTIE;
  /* 626a: dwunasta kwestia „serce” (objawy z serca, decyzja Filipa 17.12). */
  assert.strictEqual(K.KWESTIE.length, 12);
  K.KWESTIE.forEach((k) => {
    const w = wszystkie(k);
    assert.ok(w.length >= 3 && w.length <= 5, k.id + ': ' + w.length + ' wersji');
    assert.strictEqual(new Set(w).size, w.length, k.id + ': wersje się nie powtarzają');
    w.forEach((t) => { assert.ok(t.length >= 20 && t.length <= 160, k.id + ': długość ' + t.length); assert.ok(!/[<>{}*_#]|https?:|\d/.test(t), k.id + ': tekst do czytania na głos, bez znaczników i cyfr: ' + t); });
  });
  [[K.NIE_DOSLYSZALEM, K.NIE_DOSLYSZALEM_WARIANTY], [K.BEZ_ODPOWIEDZI, K.BEZ_ODPOWIEDZI_WARIANTY]].forEach(([t, w]) => { assert.ok(Array.isArray(w) && w.length >= 2 && !w.includes(t)); });
});

test('(7) warianty trzymają zasady postaci: powiedzonka dosłownie, ból i plan do trenera, robot mówi, że jest robotem', () => {
  const { g } = swiat(), K = g.BM_CZESLAW_KWESTIE, po = (id) => wszystkie(K.KWESTIE.find((k) => k.id === id));
  po('amplituda').forEach((t) => assert.match(t, /amplituda pionowa jest za wysoka/));
  po('rece').forEach((t) => assert.match(t, /Ręce luźno/));
  po('tankuj').forEach((t) => assert.match(t, /^Tankuj, tankuj!/));
  po('bol').forEach((t) => { assert.match(t, /trener/i); assert.match(t, /Zgłoś ból|zgłoś ból/); assert.match(t, /przer|koniec biegania/i); assert.ok(!/rozciąg|rozmasuj|lód|tablet|biegaj dalej/i.test(t), 'bez porad medycznych: ' + t); });
  po('plan').forEach((t) => { assert.match(t, /trener/i); assert.match(t, /Poproś o zmianę|poproś o zmianę/i); });
  po('robot').forEach((t) => assert.match(t, /robot/i));
  po('powitanie').forEach((t) => assert.match(t, /robot/i));
  K.BEZ_ODPOWIEDZI_WARIANTY.concat([K.BEZ_ODPOWIEDZI]).forEach((t) => assert.ok(!/trener|nie wiem/i.test(t), 'od 620 bez „nie wiem” i bez odesłania do trenera: ' + t));
  /* 626a: wyjątek dla „Wszystko widziałem, wszystko przebiegłem” zniknął razem z biografią w powitaniu (decyzja Filipa 17.12); skan obejmuje teraz wszystko. */
  const rodzaj = K.KWESTIE.map((k) => wszystkie(k).join(' ')).concat(K.NIE_DOSLYSZALEM_WARIANTY, K.BEZ_ODPOWIEDZI_WARIANTY).join(' ');
  const L = '[a-ząęóśłżźćń]';
  assert.ok(!new RegExp(L + '+(łeś|łaś)(?!' + L + ')|byś ' + L + '+ł(?!' + L + ')|(^|[^a-ząęóśłżźćń])(mógł|niósł|biegł|zrobił|poszedł)(?!' + L + ')', 'i').test(rodzaj), 'zdania do rozmówcy bez rodzaju w czasowniku');
  const calosc = K.KWESTIE.map((k) => wszystkie(k).join(' ')).join(' ');
  assert.ok(!/\bwag[aięą]\b|schud|gruby|kilogram/i.test(calosc), 'nic o wadze i wyglądzie');
});

test('(8) losowanie: indeks w zakresie, nigdy ten sam co ostatnio, każdy inny osiągalny', () => {
  const { g } = swiat(), L = g.BM_CZESLAW.losujBezPowtorki;
  assert.strictEqual(L(1, 0, 0.9), 0); assert.strictEqual(L(0, -1, 0.5), 0);
  assert.strictEqual(L(4, undefined, 0), 0); assert.strictEqual(L(4, undefined, 0.99), 3);
  for (let n = 2; n <= 5; n++) for (let ost = 0; ost < n; ost++) {
    const trafione = new Set();
    for (let x = 0; x < 1; x += 0.01) { const i = L(n, ost, x); assert.ok(i >= 0 && i < n && i !== ost, 'n=' + n + ' ost=' + ost + ' los=' + x + ' → ' + i); trafione.add(i); }
    assert.strictEqual(trafione.size, n - 1, 'wszystkie pozostałe wersje osiągalne');
  }
  [NaN, -1, 1, 7, 'x', undefined].forEach((x) => { const i = L(3, 1, x); assert.ok(i === 0 || i === 2, 'zły los nie wychodzi poza listę'); });
  assert.deepStrictEqual(Array.from(g.BM_CZESLAW.wersje('A', ['B', 'A', '', null, ' B '])), ['A', 'B'], 'puste i powtórzone wersje odpadają');
  assert.deepStrictEqual(Array.from(g.BM_CZESLAW.wersje('A')), ['A']);
});

test('(9) scena: to samo wejście klikane wiele razy nie mówi tej samej wersji dwa razy z rzędu', async () => {
  const losy = []; for (let i = 0; i < 60; i++) losy.push(((i * 37) % 100) / 100);
  const s = zbuduj({ losy });
  const k = s.scena.lista[idx(s, 'tankuj')], w = wszystkie(k);
  let poprz = null; const uzyte = new Set();
  for (let i = 0; i < 40; i++) {
    s.scena.kwestia(idx(s, 'tankuj'));
    const t = s.el.odpowiedz.textContent;
    assert.ok(w.includes(t), 'mówi tylko wersje z pliku'); assert.notStrictEqual(t, poprz, 'powtórka w kroku ' + i);
    poprz = t; uzyte.add(t);
  }
  assert.strictEqual(uzyte.size, w.length, 'padły wszystkie wersje');
  const stale = zbuduj({ losy: [0, 0, 0, 0, 0, 0] });
  const a = []; for (let i = 0; i < 4; i++) { stale.scena.kwestia(idx(stale, 'rece')); a.push(stale.el.odpowiedz.textContent); }
  assert.notStrictEqual(a[0], a[1]); assert.notStrictEqual(a[1], a[2]); assert.notStrictEqual(a[2], a[3]);
});

test('(10) scena: „nie dosłyszałem” i „tego nie wiem” też się zmieniają; inne wejścia mają osobną pamięć; bez losu ze strony pierwsza wersja', async () => {
  const s = zbuduj({ losy: [0, 0, 0, 0, 0, 0, 0, 0] });
  await s.scena.odpowiedz(''); const n1 = s.el.odpowiedz.textContent;
  await s.scena.odpowiedz(''); const n2 = s.el.odpowiedz.textContent;
  assert.strictEqual(n1, s.K.NIE_DOSLYSZALEM); assert.ok(s.K.NIE_DOSLYSZALEM_WARIANTY.includes(n2));
  await s.scena.odpowiedz('stolica Peru'); const b1 = s.el.odpowiedz.textContent;
  await s.scena.odpowiedz('stolica Chile'); const b2 = s.el.odpowiedz.textContent;
  assert.strictEqual(b1, s.K.BEZ_ODPOWIEDZI); assert.ok(s.K.BEZ_ODPOWIEDZI_WARIANTY.includes(b2));
  s.scena.kwestia(idx(s, 'rece')); const r1 = s.el.odpowiedz.textContent;
  s.scena.kwestia(idx(s, 'bol'));
  assert.strictEqual(s.el.odpowiedz.textContent, s.scena.lista[idx(s, 'bol')].tekst, 'pierwsze użycie innego wejścia nie zależy od poprzedniego');
  s.scena.kwestia(idx(s, 'rece')); assert.notStrictEqual(s.el.odpowiedz.textContent, r1);
  const bez = zbuduj({ bezLosu: true });
  bez.scena.kwestia(idx(bez, 'plan'));
  assert.strictEqual(bez.el.odpowiedz.textContent, bez.scena.lista[idx(bez, 'plan')].tekst);
  const dwa = zbuduj({ losy: [0, 0] });
  await dwa.scena.odpowiedz('boli mnie'); const p1 = dwa.el.odpowiedz.textContent;
  await dwa.scena.odpowiedz('boli mnie'); assert.notStrictEqual(dwa.el.odpowiedz.textContent, p1, 'to samo pytanie z mikrofonu dwa razy = inna wersja');
  await bez.scena.odpowiedz('zabolało mnie'); assert.ok(wszystkie(bez.scena.lista[idx(bez, 'bol')]).includes(bez.el.odpowiedz.textContent), 'pytanie z mikrofonu też losuje wersję wejścia');
});

test('(11) dopasowanie: odmiana, przedrostki, wielkość liter i znaki, które wcześniej nie trafiały', () => {
  const { g } = swiat(), C = g.BM_CZESLAW, K = g.BM_CZESLAW_KWESTIE.KWESTIE;
  const d = (t) => { const k = C.dopasujKwestie(t, K, true); return k ? k.id : null; };
  const ma = { tankuj: ['Chce mi się napić', 'Kiedy mam wypić izotonik?', 'CO ZJEŚĆ PRZED BIEGIEM', 'Popijać w trakcie?', 'jestem głodny', 'Czy brać żele?', 'jedzenie na trasie'],
    bol: ['Zabolało mnie w łydce', 'Bolą mnie kolana!', 'Coś mnie kłuje w boku', 'rozbolała mnie kostka', 'mam skurcz', 'Ból... kolana?', 'W kolanie mnie boli', 'Boli mnie kolano', 'Mam kontuzję achillesa', 'Kręci mi się w głowie, zakręciło mi się', 'słabo mi', 'boli mnie stopa', 'naciągnąłem coś'],
    rece: ['Co robić z rękami?', 'Jak trzymać rękę', 'Łokcie mi uciekają', 'zaciskam pięści'],
    plan: ['Chcę przełożyć trening', 'Mogę dziś odpuścić?', 'Przesuń mi to na jutro', 'zaplanuj mi coś innego', 'poproszę o zmianę', 'nie chce mi się dzisiaj'],
    podbieg: ['Jak biegać pod górę?', 'Boję się tych górek', 'W górach jest ciężko', 'Na podbiegach umieram'],
    'druga-polowa': ['W jakim tempie zacząć?', 'Wystartowałem za mocno', 'Jadę na zawody', 'Biegnę maraton'],
    kadencja: ['Jakie mam robić kroki?', 'Kadencję mam niską'], amplituda: ['Za bardzo podskakuję', 'Czy ja skaczę?'],
    robot: ['Czy ty jesteś maszyną?', 'Jesteś PRAWDZIWY?'], powitanie: ['Siema!', 'Dobry wieczór', 'Jak masz na imię?'], pozegnanie: ['Dziękuję bardzo', 'Kończymy na dziś', 'Do zobaczenia'] };
  Object.keys(ma).forEach((id) => ma[id].forEach((t) => assert.strictEqual(d(t), id, '„' + t + '”')));
  assert.strictEqual(C.bezPrzedrostkow('napic sie i zabolalo po'), 'pic bolalo abolalo', 'przedrostek schodzi tylko, gdy zostają 3 litery (za- i z- dają dwie próby)');
});

test('(12) dopasowanie: bez fałszywych trafień; ból dalej wygrywa', () => {
  const { g } = swiat(), C = g.BM_CZESLAW, K = g.BM_CZESLAW_KWESTIE.KWESTIE;
  const d = (t) => { const k = C.dopasujKwestie(t, K, true); return k ? k.id : null; };
  ['Jest mi gorąco', 'Jaka jest temperatura?', 'Mam nowy plecak', 'Lubię spinning', 'Jaka jest stolica Peru', 'Która godzina?', 'Gdzie jest szatnia', '', '  ', '?!'].forEach((t) => assert.strictEqual(d(t), null, '„' + t + '” nie pasuje do niczego'));
  ['Jak ustawić biodra?', 'Plecy proste przy biegu', 'Jak stawiać stopę?', 'Co z kolanami przy zbiegu', 'Jak wzmocnić łydki i achillesa', 'Kostka ma być sztywna?', 'Piszczele do przodu?'].forEach((t) => assert.notStrictEqual(d(t), 'bol', 'sama część ciała to nie ból: „' + t + '”'));
  const BOL = g.BM_CZESLAW_KWESTIE.KWESTIE.find((k) => k.id === 'bol').slowa.join(' ');
  assert.ok(!/biodr|plec|stop|kostk|kolan|lydk|achilles|piszczel/.test(BOL), 'w słowach bólu nie ma części ciała');
  assert.strictEqual(d('Chcę zmienić plan, bo boli mnie kolano'), 'bol');
  assert.strictEqual(d('Napiję się, ale zabolało mnie kolano'), 'bol');
  assert.strictEqual(d('Chcę zmienić tempo'), 'plan', 'plan przed zwykłym wejściem');
  assert.strictEqual(C.dopasujKwestie('kroki', K, false), null, 'wejścia do akceptacji wyłączone flagą');
});
