/* BLIZNA 419 / 29.11.2026: osobna strona wyników biegu (wyniki-biegu.html → biegamy.run/wyniki-biegu), prosta i czytelna na rzutniku.
   /wyniki jest zajęte przez wyniki.html (baza wyników imprez), więc wyniki-biegu.
   - dane: te same co /bieg i nic więcej: bieg z publicznego licznika (akcja-licznik, slug akcji jak w bieg.html), lista z bieg-ukonczyli (jak bieg.html);
   - wiersz: miejsce, imię (textContent), czas, dystans, „wpisane przez organizatora”; bez numeru, profilu, kont i identyfikatorów;
   - odświeżanie co 60 s (nie częściej: funkcja trzyma 60 s), tylko przy widocznej karcie; „Odśwież”; szukajka po imieniu (tylko filtr);
   - brak wyników = „Wyniki pojawią się po pierwszym zaliczonym biegu”; błąd = ostatnia dobra lista zostaje;
   - podgląd linku (og:*) z plakatem jak /bieg; na /bieg duży „Wyniki →”; Service Worker: strona poza listą instalacji, nawigacja przez sieć. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const STRONA = czytaj('wyniki-biegu.html'), MODUL = czytaj('js/wyniki-biegu.mjs'), BIEG = czytaj('bieg.html'), SW = czytaj('sw.js');
const czekaj = async (n = 30) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

class El {   // mały DOM: tyle, ile używa strona
  constructor(tag) { this.tag = tag; this.dzieci = []; this.attrs = {}; this.h = {}; this._t = ''; this.className = ''; this.hidden = false; this.disabled = false; this.value = ''; this.rodzic = null; }
  set textContent(v) { this._t = String(v); this.dzieci = []; }
  get textContent() { return this._t + this.dzieci.map((c) => c.textContent).join(''); }
  appendChild(c) { c.rodzic = this; this.dzieci.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.h[t] = this.h[t] || []).push(f); }
  wywolaj(t, target) { (this.h[t] || []).forEach((f) => f({ target: target || this })); }
  closest(s) { const m = /^\[([a-z-]+)\]$/.exec(s); let e = this; while (e) { if (m && e.getAttribute(m[1]) != null) return e; e = e.rodzic; } return null; }
  wszystkie() { return [this, ...this.dzieci.flatMap((c) => c.wszystkie())]; }
}
const IDS = ['w-lista', 'w-zakladki', 'w-liczba-n', 'w-pusto', 'w-nazwa', 'w-stan', 'w-odswiez', 'w-szukaj'];
let W, dom, zad, odp, interwaly;
function strona() {
  dom = {}; IDS.forEach((id) => { dom[id] = new El(id === 'w-lista' ? 'ol' : 'div'); });
  globalThis.document.getElementById = (id) => dom[id] || null;
  globalThis.document.hidden = false;
  Object.assign(W.stan, { bieg: null, lista: [], razem: 0, dystans: null, szukaj: '', blad: false, wczytano: false, ostatnio: 0, trwa: false });
}
const LICZNIK = { wystartowala: true, bieg: { slug: 'bieg-mikolajki', nazwa: 'Bieg Próbny', dystanse_km: [5], faza: 'trwa' } };
const LISTA = { razem: 5, w_rankingu: 3, lista: [
  { imie: 'Anna K.', numer: null, dystans_km: 5, dziecko: false, reczny: false, czas_s: 1530, miejsce: 1, organizator: true },
  { imie: 'Ola', numer: 12, dystans_km: 5, dziecko: false, reczny: true, czas_s: 1650, miejsce: 2, profil: '11111111-2222-4333-8444-555555555555' },
  { imie: 'Łucja', numer: 7, dystans_km: 5, dziecko: false, czas_s: 3130, trening_km: 10.2 },
  { imie: null, numer: 31, dystans_km: 5, dziecko: false },
  { imie: 'Zosia', numer: 32, dystans_km: 1.5, dziecko: true }] };
test.before(async () => {
  globalThis.document = { readyState: 'complete', hidden: false, title: '', getElementById: () => null, addEventListener() {}, createElement: (t) => new El(t) };
  zad = []; odp = (u) => (u.includes('akcja-licznik') ? LICZNIK : LISTA);
  globalThis.fetch = (u) => { zad.push(u); const d = odp(u); return d instanceof Error ? Promise.reject(d) : Promise.resolve({ ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(d)) }); };
  interwaly = []; globalThis.setInterval = (f, ms) => { interwaly.push({ f, ms }); return interwaly.length; };
  await import(pathToFileURL(path.join(KORZEN, 'js/wyniki-biegu.mjs')).href);
  W = globalThis.BM_WYNIKI_BIEGU;
});
test.after(() => { delete globalThis.document; delete globalThis.fetch; delete globalThis.BM_WYNIKI_BIEGU; });
const wiersze = () => dom['w-lista'].dzieci;

test('(1) strona: plik, moduł bez ?v= (wersja z wdrożenia), plakat z wymiarami bez lazy, liczba, szukajka, „Odśwież”, link do /bieg', () => {
  assert.ok(STRONA.includes('<script defer src="js/wyniki-biegu.mjs"></script>'), 'bez ?v= w repo: wersję dopisuje wdrożenie (blizny 47 i 353; ręczne ?v= tylko bieg.html)');
  assert.ok(czytaj('tools/wersjonuj-zasoby.js').includes("fs.readdirSync(kat).filter((f) => /\\.html$/i.test(f))"), 'narzędzie wdrożenia bierze każdą stronę .html z katalogu głównego');
  assert.ok(crypto && MODUL.length > 0);
  assert.match(STRONA, /<img class="w-plakat" src="assets\/bieg\/bieg-baner-zima\.webp" width="1600" height="500" alt="[^"]+" fetchpriority="high"/);
  assert.doesNotMatch(STRONA, /loading="lazy"/);
  assert.ok(BIEG.includes('url(assets/bieg/bieg-baner-zima.webp)'), 'ten sam plik co na górze /bieg');
  for (const id of IDS) assert.ok(STRONA.includes('id="' + id + '"'), id);
  assert.match(STRONA, /Ukończyło: <b id="w-liczba-n">…<\/b>/);
  assert.match(STRONA, /<label class="w-szukaj">Znajdź siebie/);
  assert.match(STRONA, /<a href="bieg">Regulamin i zapisy →<\/a>/);
  assert.ok(fs.existsSync(path.join(KORZEN, 'wyniki.html')) && !fs.existsSync(path.join(KORZEN, 'wyniki')), 'wyniki.html (baza wyników imprez) nietknięte, bez katalogu wyniki/');
});

test('(2) podgląd linku: og:title, og:description, og:image (ten sam plakat co /bieg), og:url /wyniki-biegu; bez imienia dziecka w tekstach', () => {
  const og = (h, k) => (new RegExp('<meta property="og:' + k + '" content="([^"]+)">').exec(h) || [])[1];
  assert.ok(og(STRONA, 'title') && og(STRONA, 'description'));
  assert.equal(og(STRONA, 'image'), og(BIEG, 'image'));
  assert.equal(og(STRONA, 'url'), 'https://biegamy.run/wyniki-biegu');
  assert.match(STRONA, /<meta name="twitter:card" content="summary_large_image">/);
  assert.doesNotMatch(STRONA.replace(/slug=dla-fabianka/g, ''), /fabian/i, 'nazwa biegu przychodzi z bazy, jak na /bieg');
});

test('(3) te same dane co /bieg: licznik akcji z tym samym slugiem, lista z bieg-ukonczyli; porcje po 50 aż do „razem”', async () => {
  const baza = /<link rel="preload" href="(https:\/\/[a-z0-9]+\.supabase\.co)\/functions\/v1\/akcja-licznik\?slug=([a-z-]+)"/.exec(BIEG);
  assert.equal(W.BAZA, baza[1]); assert.equal(W.SLUG_AKCJI, baza[2]);
  assert.ok(BIEG.includes("'/functions/v1/bieg-ukonczyli?slug='") && MODUL.includes('"/functions/v1/bieg-ukonczyli?slug="'), 'ta sama funkcja listy co bieg.html');
  strona(); zad = [];
  const duza = { razem: 120, lista: [] }; for (let i = 0; i < 120; i++) duza.lista.push({ imie: 'Osoba', dystans_km: 5, czas_s: 1500 + i, miejsce: i + 1 });
  odp = (u) => (u.includes('akcja-licznik') ? LICZNIK : (() => { const od = Number(/od=(\d+)/.exec(u)[1]); return { razem: 120, lista: duza.lista.slice(od, od + 50) }; })());
  assert.equal(await W.odswiez(), true);
  assert.deepEqual(zad, [W.BAZA + '/functions/v1/akcja-licznik?slug=dla-fabianka', W.BAZA + '/functions/v1/bieg-ukonczyli?slug=bieg-mikolajki&od=0', W.BAZA + '/functions/v1/bieg-ukonczyli?slug=bieg-mikolajki&od=50', W.BAZA + '/functions/v1/bieg-ukonczyli?slug=bieg-mikolajki&od=100']);
  assert.equal(wiersze().length, 120); assert.equal(dom['w-liczba-n'].textContent, '120');
  zad = []; await W.odswiez(); assert.ok(!zad.some((u) => u.includes('akcja-licznik')), 'bieg raz; potem tylko lista');
  odp = (u) => (u.includes('akcja-licznik') ? LICZNIK : LISTA);
});

test('(4) wiersz: miejsce, imię, czas, dystans, „wpisane przez organizatora”; bez numeru, profilu i id; imię tylko jako tekst', async () => {
  strona(); await W.odswiez();
  const t = wiersze().map((li) => li.dzieci.map((c) => c.textContent).join(' | '));
  assert.deepEqual(t, ['1. | Anna K.wpisane przez organizatora | 25:305 km', '2. | Ola | 27:305 km', ' | Łucja | 52:1010,2 km', ' | bez imienia | 5 km', ' | Zosiadziecko | 1,5 km']);
  assert.equal(dom['w-liczba-n'].textContent, '5'); assert.equal(dom['w-nazwa'].textContent, 'Bieg Próbny');
  const wszystko = dom['w-lista'].wszystkie().slice(1);   // bez samego <ol>
  assert.ok(!wszystko.some((e) => /11111111|profil/.test(e.textContent + JSON.stringify(e.attrs) + e.className)), 'bez profilu');
  assert.ok(!wszystko.some((e) => /\b(12|31|32|7)\b/.test(e.textContent.replace(/\d+:\d+/g, '').replace(/\d+,?\d* km/g, '').replace(/\d+\./g, ''))), 'bez numerów startowych');
  assert.ok(wszystko.every((e) => Object.keys(e.attrs).length === 0), 'bez atrybutów (żadnych id, linków, data-)');
  assert.ok(wszystko.every((e) => ['li', 'span', 'small', 'b'].includes(e.tag)));
  const dz = W.wierszEl(globalThis.document, { imie: 'Zosia', dziecko: true, miejsce: 1, czas_s: 900, dystans_km: 1.5 });   // obronnie: dziecko nigdy z miejscem i czasem
  assert.equal(dz.dzieci.map((c) => c.textContent).join(' | '), ' | Zosiadziecko | 1,5 km');
  const zly = W.wierszEl(globalThis.document, { imie: '<img src=x onerror=alert(1)>', dystans_km: 5 });
  assert.equal(zly.wszystkie().find((e) => e.className === 'w-imie').textContent, '<img src=x onerror=alert(1)>', 'imię jako tekst');
  assert.ok(!zly.wszystkie().some((e) => e.tag === 'img'));
  assert.doesNotMatch(MODUL, /innerHTML|insertAdjacentHTML|outerHTML|document\.write/, 'tylko textContent');
  assert.doesNotMatch(MODUL.replace(/\/\/[^\n]*/g, ''), /\.profil\b|\.numer\b/, 'moduł nie czyta numeru ani profilu');
});

test('(5) odświeżanie: co 60 s (setInterval 60000), tylko przy widocznej karcie, nie częściej; „Odśwież” od razu', async () => {
  strona(); interwaly = []; zad = [];
  W.start(); await czekaj();
  assert.equal(interwaly.length, 1); assert.equal(interwaly[0].ms, 60000); assert.ok(W.ODSWIEZ_MS >= 60000);
  const po = zad.length; assert.ok(po >= 2, 'pierwsze wczytanie');
  interwaly[0].f(); await czekaj(); assert.equal(zad.length, po, 'mniej niż minuta od ostatniego: bez zapytania');
  W.stan.ostatnio = Date.now() - 60000; globalThis.document.hidden = true;
  interwaly[0].f(); await czekaj(); assert.equal(zad.length, po, 'karta niewidoczna: bez zapytania');
  globalThis.document.hidden = false; interwaly[0].f(); await czekaj(); assert.equal(zad.length, po + 1, 'po minucie przy widocznej karcie: lista');
  dom['w-odswiez'].wywolaj('click'); await czekaj(); assert.equal(zad.length, po + 2, '„Odśwież” od razu');
  assert.match(dom['w-stan'].textContent, /^Zaktualizowano \d\d:\d\d · odświeża się samo co minutę$/);
});

test('(6) pusto, błąd, szukajka, zakładki dystansów', async () => {
  strona(); odp = (u) => (u.includes('akcja-licznik') ? LICZNIK : { razem: 0, lista: [] }); await W.odswiez();
  assert.equal(dom['w-pusto'].textContent, 'Wyniki pojawią się po pierwszym zaliczonym biegu.'); assert.equal(dom['w-pusto'].hidden, false); assert.equal(dom['w-liczba-n'].textContent, '0');
  strona(); odp = (u) => (u.includes('akcja-licznik') ? LICZNIK : LISTA); await W.odswiez();
  odp = () => new Error('sieć'); await W.odswiez();
  assert.equal(wiersze().length, 5, 'błąd odświeżenia: ostatnia dobra lista zostaje'); assert.match(dom['w-stan'].textContent, /^Nie udało się odświeżyć\. Widzisz wyniki z \d\d:\d\d\.$/);
  strona(); await W.odswiez(); assert.match(dom['w-pusto'].textContent, /Nie udało się wczytać wyników/);
  strona(); odp = (u) => (u.includes('akcja-licznik') ? LICZNIK : LISTA); await W.odswiez();
  dom['w-szukaj'].value = 'lucja'; W.start(); dom['w-szukaj'].wywolaj('input'); await czekaj();
  assert.deepEqual(wiersze().map((li) => li.dzieci[1].dzieci[0].textContent), ['Łucja'], 'bez polskich znaków też znajduje');
  dom['w-szukaj'].value = 'xyz'; dom['w-szukaj'].wywolaj('input'); assert.match(dom['w-pusto'].textContent, /^Nie ma nikogo o takim imieniu/);
  assert.deepEqual(W.widoczne(LISTA.lista, null, ' ANNA ').map((u) => u.imie), ['Anna K.']);
  strona(); odp = (u) => (u.includes('akcja-licznik') ? { bieg: Object.assign({}, LICZNIK.bieg, { dystanse_km: [5, 10] }) } : { razem: 2, lista: [{ imie: 'Ala', dystans_km: 5, czas_s: 1500, miejsce: 1 }, { imie: 'Bea', dystans_km: 10, czas_s: 3000, miejsce: 1 }] });
  await W.odswiez(); W.start(); await czekaj();
  const zak = dom['w-zakladki'].dzieci; assert.deepEqual(zak.map((b) => b.textContent), ['Wszyscy', '5 km', '10 km']); assert.equal(zak[0].getAttribute('aria-pressed'), 'true');
  dom['w-zakladki'].wywolaj('click', zak[2]);
  assert.deepEqual(wiersze().map((li) => li.dzieci[1].dzieci[0].textContent), ['Bea']); assert.equal(dom['w-zakladki'].dzieci[2].getAttribute('aria-pressed'), 'true');
  odp = (u) => (u.includes('akcja-licznik') ? LICZNIK : LISTA);
});

test('(7) /bieg: duży „Wyniki →” na górze (przed nazwą biegu); Service Worker: strona poza listą instalacji, nawigacja przez sieć, funkcje do sieci', () => {
  const a = BIEG.indexOf('<a class="bw-przycisk bw-wyniki" id="bw-wyniki" href="wyniki-biegu">Wyniki →</a>');
  assert.ok(a > 0 && a < BIEG.indexOf('<h1 id="bw-nazwa">') && a > BIEG.indexOf('<div class="bw-hero">'));
  assert.match(BIEG, /\.bw-przycisk\.bw-wyniki \{[^}]*font: 700 20px/);
  assert.doesNotMatch(SW, /wyniki-biegu/, 'nie w PRECACHE_URLS');
  assert.match(SW, /if \(url\.pathname\.startsWith\('\/functions\/v1\/'\)\) return;/);
  assert.match(SW, /if \(request\.mode === 'navigate'\) \{\n\s+event\.respondWith\(navigationHandler\(request\)\);/);
  assert.match(SW, /async function navigationHandler\(request, limitMs\) \{[\s\S]*?const zSieci = fetch\(request\)/, 'sieć najpierw');
});
