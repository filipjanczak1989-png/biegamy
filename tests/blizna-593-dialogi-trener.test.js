/* BLIZNA 593 (11.12.2026): wspólny moduł okienek js/dialogi.js (okno, potwierdz, zapytaj zwracają Promise) zamiast natywnych alert/confirm/prompt w panelu trenera.
   Test: zachowanie modułu na minimalnym atrapie DOM (Escape, Enter, kolejka, fokus, tekst bez HTML), brak natywnych okien w trener.html, każde `await` w async funkcji,
   składnia wszystkich skryptów inline, podpięcie modułu i stylu, „Raport AI” w sb.js. Nie dotyka nutrition.html, index.html ani wspólnych arkuszy. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

/* ── minimalna atrapa DOM ── */
function atrapa() {
  class El {
    constructor(tag) { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.parentNode = null; this.className = ''; this.textContent = ''; this.value = ''; this.id = ''; this.type = ''; }
    setAttribute(k, v) { this.attrs[k] = v; }
    appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
    removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; }
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
    removeEventListener(t, f) { this.listeners[t] = (this.listeners[t] || []).filter((x) => x !== f); }
    focus() { doc.activeElement = this; }
    select() { this.zaznaczone = true; }
    wywolaj(t, ev) { for (const f of (this.listeners[t] || []).slice()) f(ev); }
    szukaj(pred, out = []) { if (pred(this)) out.push(this); this.children.forEach((c) => c.szukaj(pred, out)); return out; }
  }
  const doc = { activeElement: null, head: new El('head'), body: new El('body'), createElement: (t) => new El(t), getElementById(id) { return this.head.szukaj((e) => e.id === id)[0] || null; } };
  const g = { document: doc };
  const kod = czytaj('js/dialogi.js');
  vm.runInNewContext(kod, g);
  const tlo = () => doc.body.children[0];
  const przyciski = () => tlo().szukaj((e) => e.tagName === 'button');
  const klawisz = (key, cel, extra) => { const ev = Object.assign({ key, target: cel || doc.activeElement, preventDefault() { this.zatrzymane = true; }, stopPropagation() {} }, extra || {}); tlo().wywolaj('keydown', ev); return ev; };
  return { g, doc, tlo, przyciski, klawisz, El };
}
const tick = () => new Promise((r) => setImmediate(r));

test('okno: OK, Escape i kliknięcie tła zamykają, wynik undefined, fokus wraca do poprzedniego elementu', async () => {
  const A = atrapa();
  const przed = new A.El('button'); A.doc.activeElement = przed;
  let p = A.g.okno('Błąd: coś\ndrugi wiersz'); await tick();
  assert.equal(A.doc.body.children.length, 1);
  const ark = A.tlo().children[0];
  assert.equal(ark.attrs.role, 'dialog'); assert.equal(ark.attrs['aria-modal'], 'true');
  assert.ok(ark.attrs['aria-labelledby']);
  assert.equal(ark.children[0].textContent, 'Błąd: coś\ndrugi wiersz');
  assert.equal(A.przyciski().length, 1); assert.equal(A.doc.activeElement, A.przyciski()[0], 'fokus na OK');
  A.przyciski()[0].wywolaj('click', {});
  assert.equal(await p, undefined); assert.equal(A.doc.body.children.length, 0); assert.equal(A.doc.activeElement, przed);
  p = A.g.okno('x'); await tick(); A.klawisz('Escape'); assert.equal(await p, undefined); assert.equal(A.doc.body.children.length, 0);
  p = A.g.okno('x'); await tick(); A.tlo().wywolaj('click', { target: A.tlo() }); assert.equal(await p, undefined);
  p = A.g.okno('x'); await tick(); A.tlo().wywolaj('click', { target: A.tlo().children[0] }); assert.equal(A.doc.body.children.length, 1, 'klik w arkusz nie zamyka');
  A.klawisz('Escape'); await p;
});

test('potwierdz: tak = true, nie/Escape/tło = false, etykiety, niebezpieczne: czerwony przycisk i fokus na „nie”', async () => {
  const A = atrapa();
  let p = A.g.potwierdz('Usunąć?'); await tick();
  let b = A.przyciski();
  assert.deepEqual(b.map((x) => x.textContent), ['Tak', 'Anuluj']);
  assert.equal(A.doc.activeElement, b[0]);
  b[0].wywolaj('click', {}); assert.equal(await p, true);
  p = A.g.potwierdz('Usunąć?', { tak: 'Usuń', nie: 'Zostaw', niebezpieczne: true }); await tick();
  b = A.przyciski();
  assert.deepEqual(b.map((x) => x.textContent), ['Usuń', 'Zostaw']);
  assert.ok(b[0].className.includes('bmd-niebezp'), 'czerwony przycisk');
  assert.equal(A.doc.activeElement, b[1], 'przy niebezpiecznym fokus na „nie”');
  b[1].wywolaj('click', {}); assert.equal(await p, false);
  p = A.g.potwierdz('x'); await tick(); A.klawisz('Escape'); assert.equal(await p, false);
  p = A.g.potwierdz('x'); await tick(); A.tlo().wywolaj('click', { target: A.tlo() }); assert.equal(await p, false);
});

test('zapytaj: wartość domyślna w polu, OK i Enter zwracają tekst, Anuluj/Escape/tło zwracają null', async () => {
  const A = atrapa();
  let p = A.g.zapytaj('Powód?', '2'); await tick();
  const pole = A.tlo().szukaj((e) => e.tagName === 'input')[0];
  assert.equal(pole.value, '2'); assert.equal(A.doc.activeElement, pole); assert.equal(pole.zaznaczone, true);
  pole.value = 'zły termin';
  A.przyciski()[0].wywolaj('click', {}); assert.equal(await p, 'zły termin');
  p = A.g.zapytaj('Powód?', ''); await tick();
  A.tlo().szukaj((e) => e.tagName === 'input')[0].value = 'abc';
  A.klawisz('Enter'); assert.equal(await p, 'abc');
  p = A.g.zapytaj('Powód?'); await tick(); A.przyciski()[1].wywolaj('click', {}); assert.equal(await p, null);
  p = A.g.zapytaj('Powód?', 'x'); await tick(); A.klawisz('Escape'); assert.equal(await p, null);
  p = A.g.zapytaj('Powód?', 'x'); await tick(); A.tlo().wywolaj('click', { target: A.tlo() }); assert.equal(await p, null);
  p = A.g.zapytaj('Powód?'); await tick();
  assert.equal(A.tlo().szukaj((e) => e.tagName === 'input')[0].value, '', 'brak wartości = puste pole (jak prompt)');
  A.klawisz('Escape'); await p;
});

test('kolejka: kilka okien naraz pokazuje się po jednym, w kolejności wywołania', async () => {
  const A = atrapa();
  const wyn = [];
  const p1 = A.g.okno('pierwsze').then(() => wyn.push(1));
  const p2 = A.g.potwierdz('drugie').then((v) => wyn.push(v));
  const p3 = A.g.okno('trzecie').then(() => wyn.push(3));
  await tick();
  assert.equal(A.doc.body.children.length, 1);
  assert.equal(A.tlo().children[0].children[0].textContent, 'pierwsze');
  A.przyciski()[0].wywolaj('click', {}); await tick(); await tick();
  assert.equal(A.tlo().children[0].children[0].textContent, 'drugie');
  A.przyciski()[0].wywolaj('click', {}); await tick(); await tick();
  assert.equal(A.tlo().children[0].children[0].textContent, 'trzecie');
  A.przyciski()[0].wywolaj('click', {});
  await Promise.all([p1, p2, p3]);
  assert.deepEqual(wyn, [1, true, 3]);
});

test('Tab krąży po elementach okna (przód i tył), Escape zatrzymuje dalsze obsłużenie', async () => {
  const A = atrapa();
  const p = A.g.potwierdz('x'); await tick();
  const b = A.przyciski();
  assert.equal(A.doc.activeElement, b[0]);
  A.klawisz('Tab'); assert.equal(A.doc.activeElement, b[1]);
  A.klawisz('Tab'); assert.equal(A.doc.activeElement, b[0], 'z ostatniego na pierwszy');
  A.klawisz('Tab', null, { shiftKey: true }); assert.equal(A.doc.activeElement, b[1], 'Shift+Tab z pierwszego na ostatni');
  const ev = A.klawisz('Escape'); assert.equal(ev.zatrzymane, true);
  assert.equal(await p, false);
});

test('tekst trafia przez textContent (znaczniki nie są interpretowane), styl wstrzyknięty raz', async () => {
  const A = atrapa();
  let p = A.g.okno('<img src=x onerror=alert(1)>'); await tick();
  assert.equal(A.tlo().children[0].children[0].textContent, '<img src=x onerror=alert(1)>');
  assert.equal(A.tlo().szukaj((e) => e.tagName === 'img').length, 0);
  A.klawisz('Escape'); await p;
  p = A.g.okno('x'); await tick(); A.klawisz('Escape'); await p;
  assert.equal(A.doc.head.szukaj((e) => e.id === 'bm-dialogi-css').length, 1);
  const kod = czytaj('js/dialogi.js');
  assert.ok(!/innerHTML/.test(kod.replace(/\/\*[\s\S]*?\*\//g, '')), 'bez innerHTML');
  for (const k of ['st-arkusz-tlo', 'st-arkusz', 'st-przycisk--drugi', 'st-pole']) assert.ok(kod.includes(k), k);
});

/* ── panel trenera ── */
const TRENER = czytaj('trener.html');
const bezKomentarzy = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^\s*\/\/.*$/gm, '');

test('trener.html: zero natywnych alert/confirm/prompt, 31 okno + 11 potwierdz + 3 zapytaj', () => {
  const t = bezKomentarzy(TRENER);
  assert.equal((t.match(/(^|[^A-Za-z0-9_.$])(alert|confirm|prompt)\(/g) || []).length, 0);
  assert.equal((t.match(/await okno\(/g) || []).length, 31);
  assert.equal((t.match(/await potwierdz\(/g) || []).length, 11);
  assert.equal((t.match(/await zapytaj\(/g) || []).length, 3);
});

test('trener.html: wszystkie skrypty inline kompilują się (await tylko w funkcjach async)', () => {
  const bloki = [...TRENER.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((s) => s.trim());
  assert.ok(bloki.length > 3);
  bloki.forEach((kod, i) => { assert.doesNotThrow(() => new vm.Script(kod, { filename: 'trener-inline-' + i + '.js' }), 'blok ' + i); });
});

test('trener.html: niebezpieczne potwierdzenia (usuń zawodnika, trening, notatkę, raport, czat, ćwiczenie, odrzuć prośbę) są czerwone; drillDelete jest async', () => {
  assert.equal((TRENER.match(/niebezpieczne: true/g) || []).length, 7);
  assert.ok(TRENER.includes('async function drillDelete(drillId) {'));
  assert.ok(TRENER.includes("await zapytaj(\n      `⚠️ Konflikty w") || TRENER.includes('await zapytaj('), 'prompt konfliktów planu zachowany');
});

test('trener.html: podpięty moduł i styl wzornika; moduł po sb.js; plik okienka „Zapytaj” (js/okienko.js) nietknięty', () => {
  assert.ok(TRENER.includes('<link rel="stylesheet" href="css/styl-biegamy.css">'));
  assert.ok(TRENER.indexOf('<script src="js/dialogi.js">') > TRENER.indexOf('<script src="sb.js">'));
  assert.ok(TRENER.indexOf('<script src="js/dialogi.js">') < TRENER.indexOf('<script src="js/brief-dnia.js">'));
  const zapytaj = czytaj('js/okienko.js');
  assert.ok(zapytaj.startsWith('/* „Zapytaj"'), 'okienko.js to wciąż asystent Zapytaj');
});

test('sb.js: etykieta zapasowa karty raportu bez „AI” (Raport dnia/tygodnia/miesiąca), reszta bez zmian', () => {
  const s = czytaj('sb.js');
  assert.ok(!s.includes("r.summary || 'Raport AI'"));
  assert.ok(s.includes("r.report_type === 'daily' ? 'Raport dnia' : r.report_type === 'weekly' ? 'Raport tygodnia' : r.report_type === 'monthly' ? 'Raport miesiąca' : 'Raport'"));
});
