/* BLIZNA 559 (Filip 9.12.2026, telefon): żeby zobaczyć kilometry słupka, trzeba było przytrzymać palec ok. sekundy.
   PRZYCZYNA (wykres „Kilometry”, js/karta-km.mjs): ruch palca (pointermove) zaznaczał słupek jeszcze w trakcie dotknięcia, a click po puszczeniu palca
   ODZNACZAŁ ten sam słupek, bo click jest przełącznikiem. Krótkie dotknięcie kończyło się więc bez dymka; dymek zostawał dopiero po długim
   przytrzymaniu, po którym przeglądarka nie wysyła click. Ten sam pointermove otwierał dymek przy przewijaniu strony palcem po wykresie.
   PRZYCZYNA („Obciążenie tygodnia” i „Kalorie”, rysownik formy): dymek pokazywał pointerdown, a chował pointerout, który przy palcu przychodzi
   zaraz po jego podniesieniu: dymek było widać tylko, dopóki palec leżał na słupku.
   Zasady, których pilnuje ten plik:
   1) krótkie dotknięcie (palec w dół i w górę bez ruchu ponad 10 px) od razu pokazuje dymek i podświetla słupek, bez czekania na click;
   2) dymek zostaje do dotknięcia innego słupka albo miejsca poza wykresem; drugie dotknięcie tego samego słupka go chowa;
   3) przesunięcie palca (przewijanie strony, gest) nie otwiera dymka; pointercancel kasuje dotknięcie;
   4) pole dotyku to cała kolumna od góry do dołu wykresu, bez przerw, także w trybie gęstym; to samo w trybach Tydzień, Miesiąc, Rok;
   5) sygnał z zegarka pod progiem danych ma emblemat „mało danych” (ustalenie po paczce 558). */
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujSb } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/karta-km.mjs'), RYSOWNIK = czytaj('sb' + '.js'), ZDANIA = czytaj('js/forma-zdanie.mjs');
const L = 20, G = 300, SZER = 240, WYS = 130;   /* prostokąt wykresu na stronie */

/* ── wykres „Kilometry”: mały DOM z fazami zdarzeń i odłączaniem celu po przerysowaniu ── */
function swiat() {
  const dok = { h: {}, addEventListener(t, f, przech) { f.przech = przech === true; (dok.h[t] = dok.h[t] || []).push(f); },
    createElement() { const e = { style: {}, attrs: {}, textContent: '', className: '', rodzic: null, setAttribute(k, v) { e.attrs[k] = v; }, get offsetWidth() { return e.rodzic ? 80 : 0; }, get offsetHeight() { return e.rodzic ? 34 : 0; } }; return e; } };
  const win = { document: dok };
  vm.runInNewContext(MODUL, { window: win, globalThis: win });
  const b = { style: {}, attrs: {}, h: {}, dziecko: null, _html: '', pisane: 0,
    set innerHTML(v) { b._html = String(v); if (b.dziecko) b.dziecko.rodzic = null; b.dziecko = null; b.pisane++; }, get innerHTML() { return b._html; },
    appendChild(e) { b.dziecko = e; e.rodzic = b; }, setAttribute(k, v) { b.attrs[k] = v; },
    addEventListener(t, f) { (b.h[t] = b.h[t] || []).push(f); },
    getBoundingClientRect: () => ({ left: L, top: G, width: SZER, height: WYS }),
    contains: (t) => t === b || !!(t && t.wPudle === b && t.pok === b.pisane) };
  let zegar = 1000;
  const zd = (typ, ev) => (b.h[typ] || []).forEach((f) => f(ev));
  /** click jak w przeglądarce: cel to element sprzed ostatniego przerysowania (odłączony) albo bieżący; fazy po kolei */
  const click = (x, y, cel, ts) => { const ev = { clientX: x, clientY: y, target: cel || { wPudle: b, pok: b.pisane }, timeStamp: ts === undefined ? zegar : ts };
    (dok.h.click || []).filter((f) => f.przech).forEach((f) => f(ev)); if (ev.target.wPudle === b || ev.target === b) zd('click', ev); };
  /** krótkie dotknięcie palcem: w dół, drobne drgnięcie, w górę, potem click z celem sprzed przerysowania */
  const dotknij = (x, y, opcje) => { const o = opcje || {}, id = o.id || 1, yy = y === undefined ? G + 60 : y, stary = { wPudle: b, pok: b.pisane };
    zegar += 500; zd('pointerdown', { pointerId: id, pointerType: 'touch', clientX: x, clientY: yy, timeStamp: zegar });
    zd('pointermove', { pointerId: id, pointerType: 'touch', clientX: x + (o.drg === undefined ? 2 : o.drg), clientY: yy + 1, buttons: 0, timeStamp: zegar + 20 });
    const xk = x + (o.drg === 0 ? 0 : 1); zegar += 90; zd('pointerup', { pointerId: id, pointerType: 'touch', clientX: xk, clientY: yy, timeStamp: zegar });
    if (!o.bezClick) click(xk, yy, o.celOdlaczony === false ? undefined : stary, zegar + 5); };
  const dymek = () => (b.dziecko && b.dziecko.style.display !== 'none' ? b.dziecko.textContent : null);
  const obrysy = () => (b._html.match(/outline:2px solid/g) || []).length;
  return { K: win.BM_KARTA_KM, b, zd, click, dotknij, dymek, obrysy, czas: () => zegar };
}
const okres = (n, km) => ({ od: '2026-01-0' + ((n % 9) + 1), km });
const DANE = { tygodnie: Array.from({ length: 12 }, (_, i) => ({ etykieta: 't' + (i + 1), okres: 'tydzień ' + (i + 1), km: 10 + i * 3 })), miesiace: Array.from({ length: 6 }, (_, i) => ({ etykieta: 'm' + (i + 1), okres: 'miesiąc ' + (i + 1), km: 100 + i })), lata: [{ etykieta: '2025', okres: 'rok 2025', km: 1800 }, { etykieta: '2026', okres: 'rok 2026', km: 2105 }], zakresMiesiecy: '2026' };
const X = (i, n) => L + (i + 0.5) * SZER / n;

test('(1) Kilometry: krótkie dotknięcie od razu pokazuje dymek i podświetla słupek; zostaje; drugi słupek przenosi; ten sam chowa; obok chowa', () => {
  const s = swiat(), { K, b } = s; K.rysuj(b, null, DANE, 'week');
  const wzor = (i) => K.tekstDymka({ okres: 'tydzień ' + (i + 1), km: 10 + i * 3 });
  assert.equal(s.dymek(), null);
  /* sam pointerup wystarcza: dymek jest, zanim przyjdzie click */
  s.dotknij(X(2, 12), undefined, { bezClick: true }); assert.equal(s.dymek(), wzor(2), 'dymek od razu po podniesieniu palca'); assert.equal(s.obrysy(), 1, 'słupek podświetlony');
  /* pełna kolejność z przeglądarki: pointerdown, drgnięcie, pointerup, click z celem odłączonym przez przerysowanie. To psuło krótkie dotknięcie. */
  s.dotknij(X(5, 12)); assert.equal(s.dymek(), wzor(5), 'click z tego samego gestu nie odznacza słupka'); assert.equal(s.obrysy(), 1);
  s.dotknij(X(5, 12), undefined, { celOdlaczony: false }); assert.equal(s.dymek(), null, 'drugie dotknięcie tego samego słupka chowa'); assert.equal(s.obrysy(), 0);
  s.dotknij(X(5, 12)); assert.equal(s.dymek(), wzor(5)); s.dotknij(X(0, 12)); assert.equal(s.dymek(), wzor(0), 'inny słupek przenosi dymek');
  s.dotknij(X(11, 12)); assert.equal(s.dymek(), wzor(11));
  /* click z gestu jest pomijany RAZ: następny click bez zdarzeń wskaźnika, nawet zaraz potem, przełącza normalnie */
  s.click(X(11, 12), G + 60, undefined, s.czas() + 30); assert.equal(s.dymek(), null, 'drugi click to już osobne wejście'); s.click(X(11, 12), G + 60, undefined, s.czas() + 60); assert.equal(s.dymek(), wzor(11));
  /* dymek zostaje: czas i zdarzenia bez dotknięcia nic nie zmieniają */
  s.zd('pointermove', { pointerId: 9, pointerType: 'touch', clientX: X(3, 12), clientY: G + 50, buttons: 0 }); s.zd('pointercancel', { pointerId: 9 }); assert.equal(s.dymek(), wzor(11));
  /* dotknięcie obok wykresu chowa (cel poza wykresem, miejsce poza prostokątem) */
  s.click(L + 100, G - 80, { obcy: true }); assert.equal(s.dymek(), null, 'dotknięcie poza wykresem chowa'); assert.equal(s.obrysy(), 0);
  s.dotknij(X(4, 12)); s.click(L - 15, G + 50, { obcy: true }); assert.equal(s.dymek(), null, 'obok z lewej');
  /* cel click odłączony albo spoza wykresu, ale miejsce w wykresie: to nie jest „obok” */
  s.dotknij(X(4, 12), undefined, { bezClick: true }); s.click(X(4, 12), G + 60, { obcy: true }, s.czas() + 5); assert.equal(s.dymek(), wzor(4), 'click w prostokącie wykresu nie chowa, choć cel jest już poza wykresem');
  /* click bez zdarzeń wskaźnika (czytnik ekranu) działa jak dotąd: przełącza */
  const t = swiat(); t.K.rysuj(t.b, null, DANE, 'week'); t.click(X(3, 12), G + 60); assert.equal(t.dymek(), wzor(3)); t.click(X(3, 12), G + 60); assert.equal(t.dymek(), null);
  /* stary click, długo po dotknięciu, nie jest już „z tego samego gestu” */
  t.dotknij(X(6, 12), undefined, { bezClick: true }); t.click(X(6, 12), G + 60, undefined, t.czas() + 5000); assert.equal(t.dymek(), null, 'click po 5 s to osobne wejście: przełącza');
  /* nowe dotknięcie kasuje pamięć poprzedniego: click bez pointerup po pointerdown przełącza normalnie */
  t.dotknij(X(6, 12), undefined, { bezClick: true }); assert.equal(t.dymek(), wzor(6)); t.zd('pointerdown', { pointerId: 4, pointerType: 'touch', clientX: X(7, 12), clientY: G + 60, timeStamp: t.czas() + 10 }); t.zd('pointercancel', { pointerId: 4 });
  t.click(X(7, 12), G + 60, undefined, t.czas() + 20); assert.equal(t.dymek(), wzor(7));
});

test('(2) przesunięcie palca nie pokazuje dymka: przewijanie w pionie, gest w poziomie, przejęcie przez przeglądarkę, inny palec', () => {
  const s = swiat(), { K, b } = s; K.rysuj(b, null, DANE, 'week');
  assert.equal(b.style.touchAction, 'pan-y', 'przewijanie strony w pionie zostaje przy przeglądarce');
  const gest = (kroki, koniec) => { s.zd('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: X(4, 12), clientY: G + 60, timeStamp: 10 });
    kroki.forEach(([dx, dy]) => s.zd('pointermove', { pointerId: 1, pointerType: 'touch', clientX: X(4, 12) + dx, clientY: G + 60 + dy, buttons: 0, timeStamp: 30 }));
    if (koniec === 'cancel') s.zd('pointercancel', { pointerId: 1 }); else if (koniec) s.zd('pointerup', { pointerId: 1, pointerType: 'touch', clientX: X(4, 12) + koniec[0], clientY: G + 60 + koniec[1], timeStamp: 200 }); };
  const pisane = b.pisane;
  gest([[0, 6], [1, 14], [1, 40]], 'cancel'); assert.equal(s.dymek(), null, 'przewijanie w pionie: przeglądarka przejmuje gest'); assert.equal(b.pisane, pisane, 'wykres nietknięty');
  gest([[0, 14], [0, 40]], [0, 40]); assert.equal(s.dymek(), null, 'ruch w pionie zakończony podniesieniem palca');
  gest([[30, 0], [60, 1]], [60, 1]); assert.equal(s.dymek(), null, 'przeciągnięcie w poziomie nie wybiera słupków po drodze ani na końcu');
  gest([[14, 0], [0, 0]], [0, 0]); assert.equal(s.dymek(), null, 'wyjście poza 10 px i powrót to dalej nie dotknięcie');
  gest([], [0, 12]); assert.equal(s.dymek(), null, 'palec podniesiony 12 px dalej, bez zdarzeń ruchu po drodze');
  gest([[9, -9]], [8, 8]); assert.equal(s.dymek(), K.tekstDymka({ okres: 'tydzień 5', km: 22 }), 'drgnięcie do 10 px to dotknięcie');
  s.click(0, 0, { obcy: true });
  /* podniesienie innego palca niż ten, który dotknął; podniesienie bez dotknięcia */
  s.zd('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: X(4, 12), clientY: G + 60 }); s.zd('pointerup', { pointerId: 2, pointerType: 'touch', clientX: X(4, 12), clientY: G + 60 }); assert.equal(s.dymek(), null);
  s.zd('pointerup', { pointerId: 1, pointerType: 'touch', clientX: X(4, 12), clientY: G + 60 }); assert.equal(s.dymek(), null, 'po obcym podniesieniu gest jest skasowany');
  s.zd('pointerup', null); s.zd('pointermove', null); s.zd('pointerdown', null); assert.equal(s.dymek(), null);
  /* przeglądarka przejęła gest bez żadnego ruchu (pointercancel): późniejsze podniesienie tego palca niczego nie wybiera */
  s.zd('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: X(4, 12), clientY: G + 60 }); s.zd('pointercancel', { pointerId: 1 }); s.zd('pointerup', { pointerId: 1, pointerType: 'touch', clientX: X(4, 12), clientY: G + 60 }); assert.equal(s.dymek(), null, 'po pointercancel nie ma dotknięcia');
  /* ruch INNEGO palca nie kasuje dotknięcia pierwszego */
  s.zd('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: X(4, 12), clientY: G + 60 }); s.zd('pointermove', { pointerId: 2, pointerType: 'touch', clientX: X(9, 12), clientY: G + 10, buttons: 0 });
  s.zd('pointerup', { pointerId: 1, pointerType: 'touch', clientX: X(4, 12), clientY: G + 60 }); assert.equal(s.dymek(), K.tekstDymka({ okres: 'tydzień 5', km: 22 }), 'drugi palec obok nie psuje dotknięcia'); s.click(0, 0, { obcy: true });
  /* otwarty dymek przeżywa przewijanie po wykresie */
  s.dotknij(X(8, 12)); const otwarty = s.dymek(); assert.ok(otwarty); gest([[0, 20], [0, 60]], 'cancel'); assert.equal(s.dymek(), otwarty);
  /* mysz: przeciągnięcie z wciśniętym przyciskiem przenosi dymek, a click po takim przeciągnięciu go nie zdejmuje */
  const m = swiat(); m.K.rysuj(m.b, null, DANE, 'week');
  m.zd('pointerdown', { pointerId: 7, pointerType: 'mouse', clientX: X(1, 12), clientY: G + 60, buttons: 1, timeStamp: 10 });
  m.zd('pointermove', { pointerId: 7, pointerType: 'mouse', clientX: X(3, 12), clientY: G + 60, buttons: 1, timeStamp: 40 }); assert.equal(m.dymek(), K.tekstDymka({ okres: 'tydzień 4', km: 19 }));
  m.zd('pointerup', { pointerId: 7, pointerType: 'mouse', clientX: X(3, 12), clientY: G + 60, timeStamp: 60 }); m.click(X(3, 12), G + 60, undefined, 65); assert.equal(m.dymek(), K.tekstDymka({ okres: 'tydzień 4', km: 19 }));
  /* krótkie przeciągnięcie myszą (kilka pikseli, ale już wybrało słupek): puszczenie przycisku nie odznacza */
  m.zd('pointerdown', { pointerId: 7, pointerType: 'mouse', clientX: X(6, 12), clientY: G + 60, buttons: 1, timeStamp: 900 });
  m.zd('pointermove', { pointerId: 7, pointerType: 'mouse', clientX: X(6, 12) + 3, clientY: G + 60, buttons: 1, timeStamp: 920 }); assert.equal(m.dymek(), K.tekstDymka({ okres: 'tydzień 7', km: 28 }));
  m.zd('pointerup', { pointerId: 7, pointerType: 'mouse', clientX: X(6, 12) + 3, clientY: G + 60, timeStamp: 940 }); m.click(X(6, 12) + 3, G + 60, undefined, 945); assert.equal(m.dymek(), K.tekstDymka({ okres: 'tydzień 7', km: 28 }), 'po krótkim przeciągnięciu dymek zostaje');
  m.zd('pointermove', { pointerId: 7, pointerType: 'mouse', clientX: X(3, 12), clientY: G + 60, buttons: 1, timeStamp: 960 }); m.zd('pointerup', { pointerId: 7, pointerType: 'mouse', clientX: X(3, 12), clientY: G + 60, timeStamp: 970 });
  m.zd('pointermove', { pointerId: 7, pointerType: 'mouse', clientX: X(9, 12), clientY: G + 60, buttons: 0 }); assert.equal(m.dymek(), K.tekstDymka({ okres: 'tydzień 4', km: 19 }), 'ruch myszy bez przycisku nic nie zmienia');
});

test('(3) pole dotyku: cała kolumna od góry do dołu, bez przerw, także gęsto; to samo w trybach Tydzień, Miesiąc, Rok', () => {
  const gesto = { tygodnie: Array.from({ length: 26 }, (_, i) => ({ etykieta: 't' + i, okres: 'tydzień ' + (i + 1), km: i === 7 ? 0 : 10 + i })) };
  for (const [dane, tryb, n, nazwa] of [[DANE, 'week', 12, 'tydzień'], [DANE, 'month', 6, 'miesiąc'], [DANE, 'year', 2, 'rok'], [gesto, 'week', 26, 'tydzień']]) {
    const s = swiat(); s.K.rysuj(s.b, null, dane, tryb);
    const lista = dane[{ week: 'tygodnie', month: 'miesiace', year: 'lata' }[tryb]], szer = SZER / n;
    for (let i = 0; i < n; i++) {
      /* góra, środek i dół wykresu; lewy brzeg, środek i prawy brzeg kolumny: niski słupek też łapie palec na całej wysokości */
      for (const y of [G + 1, G + WYS / 2, G + WYS - 1]) for (const x of [L + i * szer + 0.3, L + (i + 0.5) * szer, L + (i + 1) * szer - 0.4]) {
        s.dotknij(x, y, { drg: 0 }); assert.equal(s.dymek(), s.K.tekstDymka(lista[i]), nazwa + ' ' + n + ': kolumna ' + i + ' w punkcie ' + Math.round(x) + ',' + Math.round(y));
        s.click(0, 0, { obcy: true }); assert.equal(s.dymek(), null);
      }
    }
    /* zmiana trybu zdejmuje zaznaczenie i nie zostawia zawieszonego gestu */
    s.dotknij(X(0, n)); s.K.rysuj(s.b, null, dane, tryb); assert.equal(s.dymek(), null); s.dotknij(X(n - 1, n)); assert.equal(s.dymek(), s.K.tekstDymka(lista[n - 1]));
  }
  /* jeden zestaw słuchaczy na wykres, także po wielu rysowaniach */
  const s = swiat(); for (let i = 0; i < 5; i++) s.K.rysuj(s.b, null, DANE, i % 2 ? 'week' : 'month');
  for (const typ of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'keydown']) assert.equal(s.b.h[typ].length, 1, typ);
  assert.ok(MODUL.includes('var RUCH = 10, PO_DOTKNIECIU_MS = 700;')); assert.doesNotMatch(MODUL, /pointerType === "touch"/, 'ruch palca niczego nie wybiera');
  for (const p of ['zawodnik.html', 'profil.html']) assert.ok(czytaj(p).includes('js/karta-km.mjs'), p + ': ten sam moduł (zakładka Forma i profil innego zawodnika)');
});

/* ── „Obciążenie tygodnia” i „Kalorie”: wspólna obsługa dotyku w rysowniku formy ── */
function slupki(n) {
  const ctx = zaladujSb(), dokH = {};
  ctx.document.addEventListener = (t, f) => { (dokH[t] = dokH[t] || []).push(f); };
  const h = {}, szer = 30, przerwa = 6;
  const kolumny = Array.from({ length: n }, (_, i) => { const slupek = { style: {} }; return { i, slupek, querySelector: (q) => (q === '.fwb-bar' ? slupek : null), getBoundingClientRect: () => ({ left: L + i * (szer + przerwa), right: L + i * (szer + przerwa) + szer, top: G, bottom: G + 120 }) }; });
  const el = { style: {}, kolumny, addEventListener(t, f) { (h[t] = h[t] || []).push(f); }, querySelectorAll: (q) => (q === '.fwb-bar-wrap' ? el.kolumny : []), contains: (x) => x === el || el.kolumny.includes(x) || !!(x && x.wEl) };
  const log = [];
  ctx.window._formaDotykSlupkow(el, (k) => log.push('pokaz ' + k.i), () => log.push('schowaj'));
  const zd = (typ, ev) => (h[typ] || []).forEach((f) => f(ev));
  const dotknij = (x, y, id) => { zd('pointerdown', { pointerId: id || 1, pointerType: 'touch', clientX: x, clientY: y === undefined ? G + 60 : y, target: { wEl: true } }); (dokH.pointerdown || []).forEach((f) => f({ target: { wEl: true } }));
    zd('pointermove', { pointerId: id || 1, pointerType: 'touch', clientX: x + 2, clientY: (y === undefined ? G + 60 : y) + 1 }); zd('pointerup', { pointerId: id || 1, pointerType: 'touch', clientX: x + 1, clientY: y === undefined ? G + 60 : y });
    zd('pointerout', { pointerType: 'touch', relatedTarget: null }); };   /* przy palcu pointerout przychodzi zaraz po podniesieniu: to chowało dymek */
  const obok = () => (dokH.pointerdown || []).forEach((f) => f({ target: { obcy: true } }));
  const srodek = (i) => L + i * (szer + przerwa) + szer / 2;
  const obrysy = () => kolumny.filter((k) => k.slupek.style.outline).map((k) => k.i);
  return { ctx, el, h, dokH, log, zd, dotknij, obok, srodek, obrysy, kolumny, szer, przerwa };
}

test('(4) Obciążenie tygodnia i Kalorie: ten sam kłopot naprawiony tak samo (dotknięcie pokazuje i zostaje, ruch nie pokazuje, obok chowa)', () => {
  const s = slupki(8);
  assert.equal(s.el.style.touchAction, 'pan-y');
  s.dotknij(s.srodek(3)); assert.deepEqual(s.log, ['pokaz 3'], 'dymek po krótkim dotknięciu, pointerout palca go nie chowa'); assert.deepEqual(s.obrysy(), [3]);
  s.dotknij(s.srodek(5)); assert.deepEqual(s.log.slice(1), ['pokaz 5']); assert.deepEqual(s.obrysy(), [5], 'obrys przechodzi na nowy słupek');
  s.dotknij(s.srodek(5)); assert.deepEqual(s.log.slice(2), ['schowaj'], 'drugie dotknięcie tego samego słupka chowa'); assert.deepEqual(s.obrysy(), []);
  s.dotknij(s.srodek(5)); s.obok(); assert.deepEqual(s.log.slice(3), ['pokaz 5', 'schowaj'], 'dotknięcie poza wykresem chowa'); assert.deepEqual(s.obrysy(), []);
  /* cała kolumna od góry do dołu; przerwa między kolumnami należy do bliższej; poza skrajnymi: skrajna */
  const trafia = (x, y) => { s.log.length = 0; s.dotknij(x, y); const w = s.log[s.log.length - 1]; s.obok(); return w; };
  for (let i = 0; i < 8; i++) for (const y of [G + 1, G + 119]) assert.equal(trafia(s.srodek(i), y), 'pokaz ' + i);
  assert.equal(trafia(L + 30 + 1, G + 5), 'pokaz 0', 'przerwa, bliżej lewej kolumny'); assert.equal(trafia(L + 36 - 1 - 1, G + 5), 'pokaz 1', 'przerwa, bliżej prawej kolumny');
  assert.equal(trafia(L - 3, G + 5), 'pokaz 0'); assert.equal(trafia(L + 8 * 36 + 20, G + 5), 'pokaz 7');
  /* ruch palca: przewijanie w pionie (pointercancel), ruch zakończony podniesieniem, sam pointerdown */
  s.log.length = 0;
  s.zd('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 }); assert.deepEqual(s.log, [], 'samo położenie palca niczego nie pokazuje');
  s.zd('pointermove', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 90 }); s.zd('pointercancel', { pointerId: 1 }); s.zd('pointerup', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 });
  s.zd('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 }); s.zd('pointermove', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2) + 14, clientY: G + 60 }); s.zd('pointerup', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 });
  s.zd('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 }); s.zd('pointerup', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 72 });
  s.zd('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 }); s.zd('pointerup', { pointerId: 2, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 });
  s.zd('pointerover', { pointerType: 'touch', target: { closest: () => s.kolumny[1] } });
  assert.deepEqual(s.log, [], 'żaden ruch ani obcy palec nie otwiera dymka'); assert.deepEqual(s.obrysy(), []);
  /* pointercancel bez ruchu kasuje dotknięcie; drugie podniesienie tego samego palca bez położenia nic nie robi */
  s.zd('pointerup', { pointerId: 2, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 });
  s.zd('pointerdown', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 }); s.zd('pointercancel', { pointerId: 1 }); s.zd('pointerup', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(2), clientY: G + 60 }); assert.deepEqual(s.log, [], 'po pointercancel nie ma dotknięcia');
  s.dotknij(s.srodek(6)); s.zd('pointerup', { pointerId: 1, pointerType: 'touch', clientX: s.srodek(6), clientY: G + 60 }); assert.deepEqual(s.log, ['pokaz 6'], 'jedno dotknięcie to jedno przełączenie'); s.obok(); s.log.length = 0;
  /* mysz: najechanie pokazuje, zjechanie chowa, jak dotąd; po dotknięciu zjechanie nie chowa */
  s.zd('pointerover', { pointerType: 'mouse', target: { closest: () => s.kolumny[1] } }); s.zd('pointerout', { pointerType: 'mouse', relatedTarget: null }); assert.deepEqual(s.log, ['pokaz 1', 'schowaj']);
  s.zd('pointerout', { pointerType: 'mouse', relatedTarget: s.kolumny[2] }); assert.equal(s.log.length, 2, 'przejście między słupkami nie chowa');
  s.dotknij(s.srodek(4)); s.zd('pointerout', { pointerType: 'mouse', relatedTarget: null }); s.zd('pointerover', { pointerType: 'mouse', target: { closest: () => s.kolumny[1] } }); assert.deepEqual(s.log.slice(2), ['pokaz 4']);
  /* po przerysowaniu wykresu (nowe kolumny) dotknięcie tej samej pozycji pokazuje, nie chowa */
  const p = slupki(4); p.dotknij(p.srodek(2)); p.el.kolumny = p.kolumny.map((k) => Object.assign({}, k, { slupek: { style: {} }, querySelector() { return this.slupek; } })); p.dotknij(p.srodek(2)); assert.deepEqual(p.log, ['pokaz 2', 'pokaz 2']);
  /* oba wykresy wołają wspólną obsługę; dawnych słuchaczy (pokaż przy pointerdown, schowaj przy każdym pointerout) nie ma */
  assert.equal(RYSOWNIK.split('window._formaDotykSlupkow(el, showTip, hideTip);').length - 1, 2, 'Obciążenie tygodnia i Kalorie');
  assert.doesNotMatch(RYSOWNIK, /addEventListener\('pointerdown', e => \{ const w = e\.target\.closest\('\.fwb-bar-wrap'\); if \(w\) showTip\(w\); \}\)/);
});

test('(5) sygnał z zegarka pod progiem danych: emblemat „mało danych”; karta nigdy nie zostaje bez emblematu', () => {
  const g = vm.createContext({ document: null, navigator: { onLine: true }, console }); vm.runInContext(ZDANIA, g); const Z = g.BM_FORMA_ZDANIE;
  for (const n of [0, 2, Z.PROGI.progDanych - 1]) { const z = Z.zdanie({ treningow: n, forma: null, zegarek: true }); assert.equal(z.wyjatek, 'zegarek'); assert.equal(z.stan, null); assert.equal(z.emblemat, 'malo-danych', String(n)); }
  assert.equal(Z.zdanie({ treningow: 2, forma: null, zegarek: true, trener: true }).emblemat, 'malo-danych');
  /* nad progiem sygnał z zegarka zostaje przy emblemacie stanu */
  assert.equal(Z.zdanie({ treningow: 40, forma: -18, kondycja: 60, kondycja30: 60, zegarek: true }).emblemat, 'zmeczony'); assert.equal(Z.zdanie({ treningow: 40, forma: 12, kondycja: 60, kondycja30: 60, zegarek: true }).emblemat, 'wypoczety');
  /* żadna kombinacja wejść nie daje pustego emblematu */
  for (const treningow of [0, 3, 5, 40]) for (const forma of [null, -40, -18, 0, 12]) for (const zegarek of [false, true]) for (const kontuzja of [false, true]) for (const startZaDni of [undefined, 0, 5, 30]) {
    const z = Z.zdanie({ treningow, forma, kondycja: 60, kondycja30: 55, zegarek, kontuzja, startZaDni });
    assert.equal(typeof z.emblemat, 'string', JSON.stringify({ treningow, forma, zegarek, kontuzja, startZaDni })); assert.ok(z.emblemat.length > 3);
  }
  assert.ok(ZDANIA.includes('emblemat: EMBLEMATY.wyjatek[wyj] || EMBLEMATY.stan[stan] || EMBLEMATY.wyjatek.prog,'));
  const t0 = czytaj('tests/blizna-559-forma-dotyk-slupka.test.js');
  assert.doesNotMatch(t0, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t0, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
});
