/* blizna-535 (Filip 8.12.2026): karta „Kilometry” wydzielona z zawodnik.html do js/karta-km.mjs, żeby tej samej użyły zakładka Forma i profil.html.
   Umowa modułu: dane wchodzą jako GOTOWY obiekt { tygodnie, miesiace, lata, zakresMiesiecy } (okres = { lbl, km, okres }); karta niczego nie pobiera,
   nie liczy tygodni i nie sięga do sieci. Nowe: dymek po dotknięciu słupka (okres i km), cały wykres jest celem dotyku.
   ⚠️ Liczby w Formie mają zostać takie same jak przed wydzieleniem: (2) porównuje rysunek z wzorcem starego kodu znak w znak (poza nowymi atrybutami).
   Stare decyzje o osi (kotwica od końca, próg 8, &nbsp;) dalej pilnuje tests/wykres-km.test.js na prawdziwej stronie. */
'use strict';

const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { zaladujStrone, stabilnyDom } = require('./_srodowisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/karta-km.mjs');
const STRONA = czytaj('zawodnik.html');

/* ── mały DOM: tyle, ile karta naprawdę dotyka ── */
/* ⚠️ Atrapa udaje trzy rzeczy, które w prawdziwej przeglądarce zepsuły pierwszą wersję (próba 8.12), a których zwykła atrapa nie widzi:
   (a) element poza dokumentem ma wymiary 0 (dymek mierzony przed wstawieniem), (b) przerysowanie wykresu odłącza cel zdarzenia,
   więc contains dla starego celu daje fałsz, (c) kolejność faz: przechwytywanie na dokumencie, potem wykres, potem bąbelkowanie na dokumencie. */
function swiat(szer, opcje) {
  const dok = { h: {}, utworzone: [], addEventListener(t, f, przech) { f.przech = przech === true; (dok.h[t] = dok.h[t] || []).push(f); },
    createElement() {
      const e = { style: {}, attrs: {}, textContent: '', className: '', rodzic: null, setAttribute(k, v) { e.attrs[k] = v; },
        get offsetWidth() { return e.rodzic ? 80 : 0; }, get offsetHeight() { return e.rodzic ? 34 : 0; } };
      dok.utworzone.push(e); return e;
    } };
  const win = { document: dok };
  vm.runInNewContext(MODUL, { window: win, globalThis: win });
  const pudlo = () => {
    const b = { style: {}, attrs: {}, h: {}, dziecko: null, _html: '', pisane: 0,
      set innerHTML(v) { b._html = String(v); if (b.dziecko) b.dziecko.rodzic = null; b.dziecko = null; b.pisane++; }, get innerHTML() { return b._html; },
      appendChild(e) { b.dziecko = e; e.rodzic = b; }, setAttribute(k, v) { b.attrs[k] = v; },
      addEventListener(t, f) { (b.h[t] = b.h[t] || []).push(f); },
      getBoundingClientRect: () => ({ left: 20, top: 0, width: szer == null ? 240 : szer, height: 130 }),
      contains: (t) => t === b || !!(t && t.wPudle === b && (t.pok == null || t.pok === b.pisane)) };
    /* kolumny z narysowanego HTML; góra słupka = 130 − 20 (podpis w tej atrapie) − wysokość, czyli inaczej niż w zapasowym wzorze modułu */
    if (!(opcje && opcje.bezDzieci)) Object.defineProperty(b, 'children', { get: () => kolumny(b._html).map((k) => ({ children: [{}, { getBoundingClientRect: () => ({ top: 130 - 20 - k.h }) }, {}] })) });
    return b;
  };
  const zdarz = (b, typ, ev) => (b.h[typ] || []).forEach((f) => f(ev));
  /** Dotknięcie słupka jak w przeglądarce: cel to dziecko wykresu z bieżącego rysunku, fazy po kolei. */
  const dotknij = (b, x) => {
    const ev = { clientX: x, target: { wPudle: b, pok: b.pisane } };
    (dok.h.click || []).filter((f) => f.przech).forEach((f) => f(ev)); zdarz(b, 'click', ev); (dok.h.click || []).filter((f) => !f.przech).forEach((f) => f(ev));
  };
  return { K: win.BM_KARTA_KM, dok, pudlo, zdarz, dotknij };
}
const kolumny = (html) => html.split('<div style="flex:1;').slice(1).map((k) => {
  const t = [...k.matchAll(/>([^<]*)<\/div>/g)].map((m) => m[1]);
  return { km: t[0], lbl: t[2], h: +(/height:(\d+)px/.exec(k) || [])[1], kolor: (/background:([^;]+);/.exec(k) || [])[1], opis: (/aria-label="([^"]*)"/.exec(k) || [])[1], obrys: /outline:2px/.test(k) };
});
const T12 = Array.from({ length: 12 }, (_, i) => ({ lbl: String(i + 1).padStart(2, '0') + '.06', km: i === 3 ? 0 : 10 + i * 3, okres: 'tydzień ' + (i + 1) }));
const DANE = { tygodnie: T12, miesiace: [{ lbl: 'lis', km: 120, okres: 'lis 2026' }, { lbl: 'gru', km: 48, okres: 'gru 2026' }], lata: [{ lbl: '2025', km: 1840, okres: '2025' }, { lbl: '2026', km: 2105, okres: '2026' }], zakresMiesiecy: "lis – gru '26" };

/** Wzorzec: rysowanie z zawodnik.html sprzed wydzielenia (origin/main przed blizną 535), przepisane 1:1. Służy WYŁĄCZNIE do porównania „te same liczby co dziś”. */
function staryRysunek(buckets, tryb, zakresMies) {
  const maxKm = Math.max(...buckets.map((b) => b.km), 1);
  const coKtora = (tryb === 'week' && buckets.length > 8) ? 2 : 1;
  const html = buckets.map((b, i) => {
    const pokazEt = (buckets.length - 1 - i) % coKtora === 0;
    const h = Math.max(3, Math.round(110 * b.km / maxKm));
    const isBiezacy = i === buckets.length - 1 && b.km > 0;
    const col = isBiezacy ? 'linear-gradient(180deg,var(--st-akcent),var(--st-akcent3))' : 'rgba(232,86,30,0.45)';
    return '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;">'
      + '<div style="font-size:8px;color:rgba(255,255,255,0.5);font-family:\'DM Sans\',sans-serif;font-variant-numeric:tabular-nums;">' + (b.km || '') + '</div>'
      + '<div style="width:100%;max-width:26px;height:' + h + 'px;background:' + col + ';border-radius:4px 4px 0 0;transition:height 0.6s var(--ease-out);"></div>'
      + '<div style="font-size:8px;color:rgba(255,255,255,0.45);font-family:\'DM Sans\',sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;">' + (pokazEt ? b.lbl : '&nbsp;') + '</div></div>';
  }).join('');
  const total = buckets.reduce((s, b) => s + b.km, 0);
  /* blizna-550: liczba okresów w podpisie ma odmianę (2 lata, 5 lat); wzorzec starego kodu zna tu tylko pełne okna 12 tygodni i 12 miesięcy */
  const okres = tryb === 'year' ? (buckets.length + (buckets.length === 1 ? ' rok' : buckets.length < 5 ? ' lata' : ' lat')) : tryb === 'week' ? '12 tygodni' : '12 miesięcy (' + zakresMies + ')';
  return { html, suma: 'Suma ' + okres + ': ' + total.toLocaleString('pl-PL') + ' km' };
}
const bezNowego = (html) => html.replace(/ data-kmk="\d+" aria-label="[^"]*"/g, '').replace(/var\(--ease-out,ease-out\)/g, 'var(--ease-out)');

test('(1) gotowy obiekt wchodzi, karta rysuje: tyle słupków, ile okresów, podpisy i suma z danych; pusta lista = pusto', () => {
  const { K, pudlo } = swiat();
  const b = pudlo(), s = { textContent: '' };
  assert.equal(K.rysuj(b, s, DANE, 'week'), 12);
  const k = kolumny(b.innerHTML);
  assert.equal(k.length, 12);
  assert.deepEqual(k.map((x) => x.km), T12.map((x) => (x.km ? String(x.km) : '')));
  assert.equal(k[11].lbl, '12.06'); assert.equal(k[10].lbl, '&nbsp;', '12 tygodni: co druga etykieta, kotwica od końca');
  assert.equal(s.textContent, 'Suma 12 tygodni: ' + T12.reduce((a, x) => a + x.km, 0).toLocaleString('pl-PL') + ' km');
  assert.equal(K.rysuj(b, s, DANE, 'month'), 2); assert.equal(s.textContent, "Suma 2 miesiące (lis – gru '26): 168 km");
  assert.equal(K.rysuj(b, s, DANE, 'year'), 2); assert.equal(s.textContent, 'Suma 2 lata: ' + (3945).toLocaleString('pl-PL') + ' km');
  assert.deepEqual(kolumny(b.innerHTML).map((x) => x.lbl), ['2025', '2026']);
  assert.equal(K.rysuj(b, s, { tygodnie: [] }, 'week'), 0); assert.equal(b.innerHTML, ''); assert.equal(b.dziecko.style.display, 'none');
  assert.equal(K.rysuj(b, s, null, 'week'), 0); assert.equal(K.rysuj(b, null, DANE, 'week'), 12, 'bez pola sumy też rysuje');
  assert.equal(K.rysuj(null, s, DANE, 'week'), 0);
  assert.equal(K.rysuj(b, s, DANE, 'cokolwiek'), 2, 'nieznany tryb = miesiące');
  K.rysuj(b, s, { tygodnie: [{ lbl: 'a', km: 'x' }, { lbl: 'b', km: -5 }, { lbl: 'c', km: '7' }, { lbl: 'd' }, null] }, 'week');
  assert.deepEqual(kolumny(b.innerHTML).map((x) => x.km), ['', '', '7', '', ''], 'km nieliczbowe i ujemne = 0, bez NaN na ekranie');
  assert.equal(s.textContent, 'Suma 5 tygodni: 7 km', 'suma to liczba (km jako tekst nie skleja się w napis), a liczba okresów pochodzi z danych');
  assert.doesNotMatch(b.innerHTML + s.textContent, /NaN|undefined|null/);
});

test('(2) te same liczby co przed wydzieleniem: rysunek i suma równe wzorcowi starego kodu, znak w znak poza nowymi atrybutami', () => {
  const { K, pudlo } = swiat();
  const M12 = Array.from({ length: 12 }, (_, i) => ({ lbl: 'm' + i, km: (i * 37) % 211, okres: 'm' + i }));
  const przypadki = [['week', T12, ''], ['week', T12.map((x) => ({ ...x, km: 0 })), ''], ['week', T12.map((x, i) => ({ ...x, km: i === 11 ? 0 : x.km })), ''],
    ['month', M12, "sty – gru '26"], ['year', DANE.lata, ''], ['year', [{ lbl: '2026', km: 1234, okres: '2026' }], '']];
  for (const [tryb, lista, zakres] of przypadki) {
    const b = pudlo(), s = { textContent: '' };
    K.rysuj(b, s, { [{ week: 'tygodnie', month: 'miesiace', year: 'lata' }[tryb]]: lista, zakresMiesiecy: zakres }, tryb);
    const w = staryRysunek(lista, tryb, zakres);
    assert.equal(bezNowego(b.innerHTML), w.html, tryb); assert.equal(s.textContent, w.suma, tryb);
  }
  const b = pudlo(); K.rysuj(b, null, DANE, 'week');
  const k = kolumny(b.innerHTML);
  assert.equal(Math.max(...k.map((x) => x.h)), 110); assert.equal(k[3].h, 3, 'okres bez km: słupek 3 px zostaje');
  assert.equal(k[11].kolor, 'linear-gradient(180deg,var(--st-akcent),var(--st-akcent3))', 'wyróżniony bieżący okres, nie rekord'); assert.equal(k[5].kolor, 'rgba(232,86,30,0.45)');
});

test('(3) dymek po dotknięciu: okres i km; drugie dotknięcie tego samego słupka i dotknięcie poza wykresem go chowa; słupek bez km też odpowiada', () => {
  const { K, pudlo, zdarz, dotknij, dok } = swiat(240);
  const b = pudlo(); K.rysuj(b, null, DANE, 'week');
  assert.equal(b.dziecko.style.display, 'none', 'przed dotknięciem dymka nie widać');
  dotknij(b, 20 + 5 * 20 + 3);
  assert.equal(b.dziecko.textContent, 'tydzień 6 · 25 km', 'dotknięcie SAMEGO słupka (cel odłączany przez przerysowanie) zostawia dymek'); assert.equal(b.dziecko.style.display, 'block');
  assert.equal(dok.h.click[0].przech, true, 'nasłuch dokumentu w fazie przechwytywania');
  assert.equal(b.dziecko.style.left, '110px', 'dymek nad środkiem dotkniętego słupka');
  assert.equal(b.dziecko.style.bottom, '90px', 'dymek 6 px nad zmierzoną górą słupka (słupek 64 px), w obrębie wykresu');
  assert.deepEqual(kolumny(b.innerHTML).map((x) => x.obrys), T12.map((_, i) => i === 5), 'obrys tylko na wybranym');
  dotknij(b, 20 + 3 * 20 + 1);
  assert.equal(b.dziecko.textContent, 'tydzień 4 · 0 km', 'tydzień bez biegania też ma dymek'); assert.equal(b.dziecko.style.bottom, '29px');
  dotknij(b, 20 + 3 * 20 + 19);
  assert.equal(b.dziecko.style.display, 'none', 'drugie dotknięcie tego samego słupka chowa'); assert.equal(b.dziecko.textContent, '');
  assert.ok(kolumny(b.innerHTML).every((x) => !x.obrys));
  dotknij(b, 20); assert.equal(b.dziecko.style.left, '40px', 'przy lewej krawędzi dymek nie wychodzi poza wykres (połowa szerokości dymka, mierzona PO wstawieniu)');
  dotknij(b, 259); assert.equal(b.dziecko.textContent, 'tydzień 12 · 43 km'); assert.equal(b.dziecko.style.left, '200px', 'przy prawej też');
  assert.equal(b.dziecko.style.bottom, '96px', 'najwyższy słupek: dymek nie wychodzi nad wykres (130 − 34), więc nie zasłania przełącznika okresów w nagłówku karty');
  assert.match(b.dziecko.style.cssText, /position:absolute;bottom:0;/, 'dymek zaczyna w obrębie wykresu, nie nad nim');
  const zap = swiat(240, { bezDzieci: true }), bz = zap.pudlo(); zap.K.rysuj(bz, null, DANE, 'week');
  zap.K.wybierz(bz, 5); assert.equal(bz.dziecko.style.bottom, '85px', 'bez pomiaru słupka: wysokość z danych + podpis 15 + odstęp 6');
  zap.K.wybierz(bz, 11); assert.equal(bz.dziecko.style.bottom, '96px');
  const niski = swiat(240), bn = niski.pudlo(); bn.getBoundingClientRect = () => ({ left: 20, top: 0, width: 240, height: 20 });
  niski.K.rysuj(bn, null, DANE, 'week'); niski.K.wybierz(bn, 11); assert.equal(bn.dziecko.style.bottom, '0px', 'wykres niższy niż dymek: nigdy poniżej zera');
  dok.h.click.forEach((f) => f({ target: { wPudle: b } })); assert.equal(b.dziecko.style.display, 'block', 'dotknięcie wewnątrz wykresu nie chowa przez nasłuch dokumentu');
  dok.h.click.forEach((f) => f({ target: {} })); assert.equal(b.dziecko.style.display, 'none', 'dotknięcie poza wykresem chowa');
  K.rysuj(b, null, DANE, 'week'); zdarz(b, 'click', { clientX: 25 }); assert.equal(b.dziecko.textContent, 'tydzień 1 · 10 km'); K.rysuj(b, null, DANE, 'month');
  assert.equal(b.dziecko.style.display, 'none', 'zmiana okresu zdejmuje zaznaczenie'); assert.ok(kolumny(b.innerHTML).every((x) => !x.obrys));
  assert.equal(b.h.click.length, 1, 'ponowne rysowanie nie dokłada nasłuchów'); assert.equal(dok.h.click.length, 1); assert.equal(dok.utworzone.length, 1, 'jeden dymek na wykres');
  assert.equal(b.dziecko.style.pointerEvents || /pointer-events:none/.test(b.dziecko.style.cssText) && 'none', 'none', 'dymek nie zasłania dotyku');
});

test('(4) cel dotyku: cała szerokość i wysokość wykresu, każdy punkt trafia w słupek; przeciągnięcie myszą przenosi dymek (palec: blizna-559); klawiatura', () => {
  const { K, pudlo, zdarz } = swiat(240);
  for (const [n, x, szer, i] of [[12, 0, 240, 0], [12, 19.9, 240, 0], [12, 20, 240, 1], [12, 239.9, 240, 11], [12, 240, 240, 11], [12, -30, 240, 0], [12, 999, 240, 11], [1, 100, 240, 0], [0, 10, 240, -1], [12, 10, 0, -1], [3, 50, NaN, -1]]) {
    assert.equal(K.kolumnaZX(n, x, szer), i, `${n} słupków, x=${x}, szer=${szer}`);
  }
  const wys = +(/id="forma-km-longterm" style="[^"]*height:(\d+)px/.exec(STRONA) || [])[1];
  assert.ok(wys >= 44, 'wykres w Formie ma co najmniej 44 px wysokości celu dotyku (ma ' + wys + ')');
  const b = pudlo(); K.rysuj(b, null, DANE, 'week');
  assert.equal(b.style.touchAction, 'pan-y', 'przewijanie strony w pionie zostaje'); assert.equal(b.style.position, 'relative');
  assert.equal(b.attrs.tabindex, '0'); assert.match(b.attrs['aria-label'], /dotknij słupka/);
  /* blizna-559: sam ruch palca niczego nie wybiera (to przewijanie albo gest); wybiera dotknięcie. Mysz z wciśniętym przyciskiem przenosi dymek jak dotąd. */
  zdarz(b, 'pointermove', { clientX: 20 + 41, pointerType: 'touch', buttons: 0 }); assert.equal(b.dziecko.style.display, 'none', 'ruch palca nie otwiera dymka');
  zdarz(b, 'pointermove', { clientX: 20 + 41, pointerType: 'mouse', buttons: 1 }); assert.equal(b.dziecko.textContent, 'tydzień 3 · 16 km');
  zdarz(b, 'pointermove', { clientX: 20 + 45, pointerType: 'mouse', buttons: 1 }); assert.equal(b.dziecko.textContent, 'tydzień 3 · 16 km', 'ten sam słupek: dymek zostaje (bez przełączania)');
  const pisane = b.pisane; zdarz(b, 'pointermove', { clientX: 20 + 50, pointerType: 'mouse', buttons: 1 }); assert.equal(b.pisane, pisane, 'ruch w obrębie słupka nie przerysowuje wykresu');
  zdarz(b, 'pointermove', { clientX: 20 + 81, pointerType: 'mouse', buttons: 0 }); assert.equal(b.dziecko.textContent, 'tydzień 3 · 16 km', 'sam ruch myszy bez przycisku nic nie zmienia');
  zdarz(b, 'pointermove', { clientX: 20 + 81, pointerType: 'mouse', buttons: 1 }); assert.equal(b.dziecko.textContent, 'tydzień 5 · 22 km');
  zdarz(b, 'pointermove', null);
  let zatrzymane = 0; const kl = (key) => zdarz(b, 'keydown', { key, preventDefault() { zatrzymane++; } });
  kl('ArrowRight'); assert.equal(b.dziecko.textContent, 'tydzień 6 · 25 km'); kl('ArrowLeft'); kl('ArrowLeft'); assert.equal(b.dziecko.textContent, 'tydzień 4 · 0 km');
  kl('Escape'); assert.equal(b.dziecko.style.display, 'none'); kl('ArrowLeft'); assert.equal(b.dziecko.textContent, 'tydzień 12 · 43 km', 'bez zaznaczenia strzałka zaczyna od bieżącego okresu');
  kl('ArrowRight'); assert.equal(b.dziecko.textContent, 'tydzień 12 · 43 km', 'nie wychodzi poza ostatni');
  kl('Escape'); kl('ArrowRight'); assert.equal(b.dziecko.textContent, 'tydzień 12 · 43 km');
  for (let i = 0; i < 20; i++) kl('ArrowLeft'); assert.equal(b.dziecko.textContent, 'tydzień 1 · 10 km', 'nie wychodzi przed pierwszy');
  const przed = zatrzymane; kl('Tab'); kl('a'); assert.equal(zatrzymane, przed, 'inne klawisze przechodzą dalej (Tab nie jest łapany)'); assert.ok(przed >= 26);
  assert.equal(K.wybierz(b, 99), -1); assert.equal(K.wybierz(b, 2), 2); assert.equal(K.wybierz(b, 2), 2, 'bez przełącznika ten sam słupek zostaje'); assert.equal(K.wybierz(b, 2, true), -1);
  assert.equal(K.wybierz(b, '3'), -1, 'numer słupka tylko jako liczba'); assert.equal(K.wybierz({}, 1), -1, 'obcy element: nic');
  const waski = swiat(0); const bw = waski.pudlo(); waski.K.rysuj(bw, null, DANE, 'week'); waski.zdarz(bw, 'click', { clientX: 50 });
  assert.equal(bw.dziecko.style.display, 'none', 'wykres bez szerokości (ukryta zakładka): dotknięcie nic nie wybiera');
  waski.K.wybierz(bw, 5); assert.equal(bw.dziecko.style.left, (5.5 * 100 / 12) + '%', 'bez pomiaru szerokości pozycja w procentach');
});

test('(5) treść z danych nie staje się kodem: podpis i okres wychodzą jako tekst (escape w HTML, textContent w dymku)', () => {
  const { K, pudlo } = swiat();
  const b = pudlo(), zly = '<img src=x onerror=alert(1)>"\'&';
  K.rysuj(b, null, { lata: [{ lbl: zly, km: 5, okres: zly }] }, 'year');
  assert.doesNotMatch(b.innerHTML, /<img|onerror=alert\(1\)>"/); assert.match(b.innerHTML, /&lt;img src=x onerror=alert\(1\)&gt;&quot;&#39;&amp;/);
  K.wybierz(b, 0); assert.equal(b.dziecko.textContent, zly + ' · 5 km');
  assert.doesNotMatch(MODUL.replace(/box\.innerHTML = html\(st\.buckets, st\.tryb, st\.wybrany\);/, ''), /innerHTML|insertAdjacentHTML|outerHTML|document\.write/, 'jedno miejsce pisze HTML: słupki z listy po escape');
  const bezOkresu = pudlo(); K.rysuj(bezOkresu, null, { lata: [{ lbl: '2026', km: 9 }] }, 'year'); K.wybierz(bezOkresu, 0);
  assert.equal(bezOkresu.dziecko.textContent, '2026 · 9 km', 'brak pola okres = podpis słupka');
  assert.equal(K.tekstDymka({ okres: 'gru 2026', km: 1234 }), 'gru 2026 · ' + (1234).toLocaleString('pl-PL') + ' km');
});

test('(6) karta niczego nie pobiera i nie liczy tygodni: w module brak sieci, bazy, zegara i pamięci przeglądarki; działa bez sieci', () => {
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(kod, /fetch\(|XMLHttpRequest|supabase|\bsb\.|\.rpc\(|\.from\(|import\s*\(|\bimport\s|WebSocket|sendBeacon|EventSource|new Image|\.src\s*=/, 'żadnej sieci ani bazy');
  assert.doesNotMatch(kod, /new Date|Date\.now|getDay\(|setDate\(|getMonth\(|localStorage|sessionStorage|indexedDB|navigator\./, 'żadnego zegara, kalendarza ani pamięci');
  assert.doesNotMatch(kod, /https?:\/\/|url\(/, 'żadnych adresów (czcionka i kolory z arkusza strony)');
  assert.doesNotMatch(kod, /isRunType|training_type|logged_at|distance_km/, 'karta nie wie, co jest biegiem: dostaje gotowe km');
  const win = { document: { addEventListener() {}, createElement: () => ({ style: {}, setAttribute() {} }) } };
  const pulapka = () => { throw new Error('karta sięgnęła do sieci albo zegara'); };
  vm.runInNewContext(MODUL, { window: win, fetch: pulapka, XMLHttpRequest: pulapka, Date: new Proxy(function () {}, { construct: pulapka, apply: pulapka, get: pulapka }) });
  const b = { style: {}, innerHTML: '', appendChild() {}, setAttribute() {}, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, width: 300 }) };
  assert.equal(win.BM_KARTA_KM.rysuj(b, null, DANE, 'week'), 12); win.BM_KARTA_KM.wybierz(b, 4);
  assert.deepEqual(Object.keys(win.BM_KARTA_KM).sort(), ['kolumnaZX', 'rysuj', 'srednia', 'tekstDymka', 'tekstSredniej', 'tekstSumy', 'wybierz']);
});

/* ── prawdziwa strona: _renderKmLongterm składa obiekt i oddaje go karcie ── */
const ctx = zaladujStrone('zawodnik.html');
const dom = stabilnyDom(ctx);
const DATA_ORYG = ctx.Date;
afterEach(() => { ctx.Date = DATA_ORYG; });
/* blizna-550: karta przycina historię do pierwszego okresu z treningiem. Testy osi badają 12 słupków, więc dostają dwa wpisy bez kilometrów
   (siłownia 11 tygodni i 11 miesięcy przed „teraz”): sumy kilometrów zostają te same, a okno jest pełne. W trybie lat nic nie dochodzi. */
const pelnaHistoria = (logi, kiedy, tryb) => { if (tryb === 'year') return logi; const t = new Date(kiedy), m = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - 11, 15, 12));
  return logi.concat([{ logged_at: new Date(t.getTime() - 77 * 864e5).toISOString(), distance_km: 0, training_type: 'Siłownia' }, { logged_at: m.toISOString(), distance_km: 0, training_type: 'Siłownia' }]); };
/* wartość średniej w podpisie sprawdza tests/blizna-550-forma-km-srednia.test.js; tu liczy się sama suma */
const samaSuma = (tekst) => String(tekst).split(' · z bieżącym ').pop();   /* blizna-556: ze średnią podpis kończy się na „z bieżącym razem N km” */
async function naStronie(tryb, logi, kiedy) {
  const T = new DATA_ORYG(kiedy).getTime();
  ctx.Date = class extends DATA_ORYG { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } };
  /* blizna-543: karta bierze okresy z odpowiedzi bazy forma_statystyki (przez js/forma-zakladka.mjs), nie z wpisów pobranych w stronie */
  ctx.__odp = require('./_forma-odpowiedz.js').odpowiedzBazy(pelnaHistoria(logi, kiedy, tryb), kiedy, ctx.window.isRunType);
  const box = dom.daj('forma-km-longterm'), suma = dom.daj('forma-km-longterm-sum');
  box.innerHTML = ''; suma.textContent = '';
  await vm.runInContext(`(async () => { _athleteId = 'ATLETA-TEST'; window.BM_FORMA_ZAKLADKA.daneKm(__odp); await window._renderKmLongterm(${JSON.stringify(tryb)}); })()`, ctx);
  return { k: kolumny(box.innerHTML), suma: samaSuma(suma.textContent) };
}
const log = (iso, km, typ) => ({ logged_at: iso, distance_km: km, training_type: typ || 'Spokojny' });
const SOBOTA = '2026-08-15T12:00:00.000Z';

test('(7) zawodnik.html: od blizny 543 okresy przychodzą z bazy przez js/forma-zakladka.mjs, rysuje moduł karty; okres dymka: tydzień pn–nd, miesiąc z rokiem, rok', async () => {
  const f = STRONA.slice(STRONA.indexOf('window._renderKmLongterm = function(tryb) {'), STRONA.indexOf('window.loadFormaSection = async function() {'));
  assert.ok(f.length > 60 && f.length < 400, 'funkcja strony tylko przekazuje tryb');
  assert.equal(f.split('window.BM_FORMA_ZAKLADKA.km(').length - 1, 1);
  assert.equal(czytaj('js/forma-zakladka.mjs').split('g.BM_KARTA_KM.rysuj(box, sum, daneKm, trybKm, { srednia: true, dymekNad: true })').length - 1, 1, 'jedno wywołanie karty');
  assert.doesNotMatch(f, /box\.innerHTML = buckets|sumEl\.textContent = 'Suma|const maxKm|coKtora/, 'starego rysowania w stronie nie ma (jedna kopia: moduł)');
  assert.equal(STRONA.split('<script src="js/karta-km.mjs"></script>').length - 1, 1, 'moduł dołączony raz, zwykłym skryptem');
  assert.ok(STRONA.indexOf('<script src="js/karta-km.mjs"></script>') < STRONA.indexOf('window._renderKmLongterm = function'), 'przed kodem, który go woła');
  assert.equal(typeof ctx.BM_KARTA_KM.rysuj, 'function');

  const logi = [log(SOBOTA, 10), log('2026-08-11T06:00:00Z', 7.4), log('2026-07-29T06:00:00Z', 12), log('2026-08-12T06:00:00Z', 30, 'Zastępczy'), log('2025-03-02T10:00:00Z', 21)];
  const t = await naStronie('week', logi, SOBOTA);
  assert.equal(t.k.length, 12); assert.equal(t.k[11].km, '17', 'bieżący tydzień: 10 + 7,4 zaokrąglone, bez zastępczego');
  assert.equal(t.k[11].opis, '10–16 sie · 17 km', 'tydzień od poniedziałku do niedzieli'); assert.equal(t.k[9].opis, '27 lip–2 sie · 12 km', 'tydzień na przełomie miesięcy');
  assert.equal(t.k[10].opis, '3–9 sie · 0 km'); assert.equal(t.suma, 'razem 29 km');
  const m = await naStronie('month', logi, SOBOTA);
  assert.equal(m.k.length, 12); assert.equal(m.k[11].opis, 'sie 2026 · 17 km'); assert.equal(m.k[10].opis, 'lip 2026 · 12 km'); assert.equal(m.k[0].opis, 'wrz 2025 · 0 km');
  assert.equal(m.suma, "razem 29 km (wrz '25 – sie '26)");
  const r = await naStronie('year', logi, SOBOTA);
  assert.deepEqual(r.k.map((x) => x.opis), ['2025 · 21 km', '2026 · 29 km']); assert.equal(r.suma, 'Suma 2 lata: 50 km');
});

test('(8) bez sieci i zakres: moduł w precache sw.js; bez nowych zapytań w stronie; w nowych plikach brak UUID i adresów', () => {
  const sw = czytaj('sw.js');
  const lista = sw.slice(sw.indexOf('PRECACHE_URLS'), sw.indexOf('];', sw.indexOf('PRECACHE_URLS')));
  assert.equal(lista.split("'/js/karta-km.mjs'").length - 1, 1, 'słupki km działają offline: plik w precache');
  const f = STRONA.slice(STRONA.indexOf('window._renderKmLongterm = function(tryb) {'), STRONA.indexOf('window.loadFormaSection = async function() {'));
  assert.doesNotMatch(f, /\.from\(|\.rpc\(|_kmLtLogs/, 'od blizny 543 strona nie pobiera wpisów dla karty');
  assert.equal(czytaj('js/forma-zakladka.mjs').split('.rpc("forma_statystyki"').length - 1, 1, 'jedno zapytanie: funkcja bazy');
  for (const p of ['js/karta-km.mjs', 'tests/blizna-535-karta-km.test.js', 'tests/_zakres-karta-km.js']) {
    const t = czytaj(p);
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, p); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, p);
  }
  const { pozaKartaKm, swBezKartyKm } = require('./_zakres-karta-km.js');
  const diff = ['@@ -1 +1 @@ function inna() {', '-stara', '+nowa', '@@ -5 +5 @@ window._renderKmLongterm = async function(tryb) {', '-rysowanie', '+karta', '@@ -9 +9 @@ window.loadFormaSection = async function() {', '+obca zmiana', '-<script src="js/riegel.js"></script>', '+<script src="js/riegel.js"></script><script src="js/karta-km.mjs"></script>'];
  assert.deepEqual(diff.filter(pozaKartaKm({ bezWyjatku: true })).filter((l) => /^[+-]/.test(l)), ['-stara', '+nowa', '+obca zmiana'], 'testy zakresu dalej widzą każdą zmianę poza kartą');
  assert.equal(swBezKartyKm("a\n  '/js/karta-km.mjs',   // x\n  '/js/riegel.js'\nb"), "a\n  '/js/riegel.js'\nb"); assert.equal(swBezKartyKm("a\n  '/js/inny.mjs',\nb"), "a\n  '/js/inny.mjs',\nb");
});
