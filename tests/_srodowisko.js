// ─────────────────────────────────────────────────────────────────────────────
// ŚRODOWISKO TESTOWE — atrapa przeglądarki + ładowarka kodu produkcyjnego.
//
// Repo nie ma builda i to jest zaleta, więc testy nie dokładają toolchainu:
// wyłącznie `node:test` i `node:vm`, zero zależności, zero package.json.
//
// !! DLACZEGO `vm` A NIE WYCIĄGANIE FUNKCJI REGEXPEM. Kod produkcyjny siedzi
//    w <script> wewnątrz HTML (zawodnik.html ma 9 bloków, 605 kB). Wyciąganie
//    pojedynczych funkcji wzorcem tekstowym działa raz i psuje się przy
//    pierwszej zmianie wcięcia — w sesji 15.08.2026 wysypało się dwukrotnie.
//    `vm` z atrapą ładuje CAŁY plik tak, jak robi to przeglądarka, więc test
//    widzi dokładnie ten kod, który pojedzie na produkcję.
//    Zmierzone: sb.js + wszystkie 9 bloków zawodnik.html ładują się bez błędu.
//
// !! CONSOLE JEST WYCISZANE NA CZAS ŁADOWANIA. Kod strony ma skutki uboczne
//    przy wczytaniu (hero loguje kilka linii). Bez wyciszenia wyniki testów
//    toną w szumie.
//
// !! TIMERY SĄ ZAPISYWANE, NIE ODPALANE. Kontekst testowy to preparat, nie
//    działająca aplikacja — nikt nie ogląda animacji hero. Prawdziwy setTimeout
//    powodował, że robota zaplanowana PRZY ŁADOWANIU strony budziła się już po
//    zakończeniu testów, sięgała po podmienioną atrapę Supabase i wywracała
//    przebieg jako unhandledRejection (zmierzone 15.08.2026 na odznaki.test.js:
//    19/20 zielonych i cały plik na czerwono, bez wskazania winnego testu).
//    Zaplanowane wywołania lądują w ctx.__timery — test, który ich potrzebuje,
//    może je odpalić ręcznie albo podstawić własny setTimeout.
'use strict';

const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const KORZEN = path.join(__dirname, '..');

/** Atrapa elementu DOM — na tyle bogata, żeby kod strony się wykonał. */
function atrapaElementu() {
  const el = {
    style: new Proxy({}, { get: () => '', set: () => true }),
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    dataset: {}, children: [], value: '', textContent: '', innerHTML: '',
    appendChild() {}, removeChild() {}, remove() {}, insertAdjacentHTML() {},
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    setAttribute() {}, getAttribute: () => null, removeAttribute: () => {},
    focus() {}, click() {}, scrollIntoView() {},
    querySelector: () => atrapaElementu(), querySelectorAll: () => [], closest: () => null,
    getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0, right: 0, bottom: 0 }),
  };
  return el;
}

/** Kontekst udający przeglądarkę. Jeden na test — bez współdzielenia stanu. */
function atrapaPrzegladarki() {
  const ctx = {
    console, setTimeout, setInterval, clearTimeout, clearInterval, queueMicrotask,
    URL, URLSearchParams, TextEncoder, TextDecoder, Promise, Date, Math, JSON, Intl,
    fetch: () => Promise.reject(new Error('test: brak sieci')),
    document: {
      addEventListener() {}, removeEventListener() {},
      querySelector: () => atrapaElementu(), querySelectorAll: () => [],
      createElement: () => atrapaElementu(), getElementById: () => atrapaElementu(),
      head: atrapaElementu(), body: atrapaElementu(), documentElement: atrapaElementu(),
      readyState: 'complete', visibilityState: 'visible', cookie: '',
    },
    navigator: {
      userAgent: 'node-test',
      serviceWorker: { addEventListener() {}, register: () => Promise.resolve({}) },
      clipboard: { writeText: () => Promise.resolve() }, share: () => Promise.resolve(),
    },
    location: {
      href: 'https://biegamy.run/zawodnik.html', search: '', pathname: '/zawodnik.html',
      hostname: 'biegamy.run', assign() {}, replace() {}, reload() {},
    },
    history: { replaceState() {}, pushState() {} },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    supabase: {
      createClient: () => ({
        auth: {
          getSession: async () => ({ data: { session: null } }),
          getUser: async () => ({ data: { user: null } }),
          onAuthStateChange() {},
        },
        from: () => ({}),
        channel: () => ({ on() { return this; }, subscribe() {} }),
        removeChannel() {},
      }),
    },
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    requestAnimationFrame: (f) => setTimeout(f, 0), cancelAnimationFrame() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    MutationObserver: class { observe() {} disconnect() {} },
    IntersectionObserver: class { observe() {} disconnect() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
    CustomEvent: class {}, Image: class {}, Audio: class { play() { return Promise.resolve(); } },
    Notification: { permission: 'default' }, PushManager: class {},
    alert() {}, confirm: () => false, prompt: () => null, scrollTo() {},
  };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.top = ctx;
  return ctx;
}

/** Wykonuje kod w kontekście z wyciszonym console (kod strony loguje przy starcie). */
function cicho(ctx, kod, nazwa) {
  const prawdziwy = ctx.console;
  const nic = () => {};
  ctx.console = { log: nic, warn: nic, error: nic, info: nic, debug: nic, table: nic };
  try {
    vm.runInContext(kod, ctx, { filename: nazwa });
  } finally {
    ctx.console = prawdziwy;
  }
}

/** Wycina bloki <script> BEZ src i BEZ ld+json — czyli realny kod strony. */
function blokiSkryptow(plikHtml) {
  const html = fs.readFileSync(path.join(KORZEN, plikHtml), 'utf8');
  return [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter((m) => !/\bsrc=/.test(m[1]) && !/ld\+json/.test(m[1]))
    .map((m) => m[2]);
}

/** Kontekst z załadowanym sb.js. Wystarcza do wszystkiego, co jest w SSOT. */
function zaladujSb() {
  const ctx = atrapaPrzegladarki();
  vm.createContext(ctx);
  // porządek 1.11: strony ładują js/tekst.mjs PRZED sb.js (IMPREZY, okienko, races) — ta sama kolejność tutaj
  cicho(ctx, fs.readFileSync(path.join(KORZEN, 'js', 'tekst.mjs'), 'utf8'), 'js/tekst.mjs');
  // L2 (2.11): races.html ładuje js/kalendarz-lista.mjs zaraz po tekst.mjs (BM_KALENDARZ: jedna lista) — ta sama kolejność tutaj
  cicho(ctx, fs.readFileSync(path.join(KORZEN, 'js', 'kalendarz-lista.mjs'), 'utf8'), 'js/kalendarz-lista.mjs');
  // 3.11: strony ładują js/riegel.js przed generatorem/predyktorem (BM_RIEGEL — jedno źródło wykładnika, blizna-123)
  cicho(ctx, fs.readFileSync(path.join(KORZEN, 'js', 'riegel.js'), 'utf8'), 'js/riegel.js');
  cicho(ctx, fs.readFileSync(path.join(KORZEN, 'sb.js'), 'utf8'), 'sb.js');
  return ctx;
}
/** BM_TEKST (js/tekst.mjs) dla testów, które budują własny `window` dla js/okienko.js. */
function tekstDlaOkna() {
  const c = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(KORZEN, 'js', 'tekst.mjs'), 'utf8'), c, { filename: 'js/tekst.mjs' });
  return c.BM_TEKST;
}

/** Podmienia timery na zapisujące. Patrz nagłówek: preparat, nie aplikacja. */
function zamrozTimery(ctx) {
  ctx.__timery = [];
  const zapisz = (fn, ms) => { ctx.__timery.push({ fn, ms: ms || 0 }); return ctx.__timery.length; };
  ctx.setTimeout = zapisz;
  ctx.setInterval = zapisz;
  ctx.requestAnimationFrame = (fn) => zapisz(fn, 0);
  ctx.clearTimeout = () => {};
  ctx.clearInterval = () => {};
  ctx.cancelAnimationFrame = () => {};
  return ctx;
}

/** Stabilny rejestr elementów: getElementById('x') oddaje ZA KAŻDYM RAZEM ten sam
 *  obiekt, a `style` jest zwykłym obiektem, nie połykającym Proxy. Bez tego nie da
 *  się odczytać, co render wpisał — domyślna atrapa produkuje nowy element przy
 *  każdym wywołaniu, więc `innerHTML` i `display` znikają razem z nim.
 *  Instalować PO załadowaniu strony: render woła getElementById dopiero w trakcie. */
function stabilnyDom(ctx) {
  const rejestr = new Map();
  const daj = (id) => {
    if (!rejestr.has(id)) {
      const el = atrapaElementu();
      el.id = id;
      el.style = {};                       // zapisywalny, w odróżnieniu od Proxy
      rejestr.set(id, el);
    }
    return rejestr.get(id);
  };
  ctx.document.getElementById = daj;
  ctx.document.querySelector = (s) => (typeof s === 'string' && s[0] === '#') ? daj(s.slice(1)) : atrapaElementu();
  return { daj, rejestr };
}

/** Kontekst z sb.js + wszystkimi blokami <script> danej strony. */
function zaladujStrone(plikHtml) {
  const ctx = zamrozTimery(zaladujSb());
  // blizna-484: lista odznak żyje w js/odznaki-katalog.js (strona dołącza go przed swoimi skryptami) — ta sama kolejność tutaj
  if (fs.readFileSync(path.join(KORZEN, plikHtml), 'utf8').includes('<script src="js/odznaki-katalog.js"></script>')) {
    cicho(ctx, fs.readFileSync(path.join(KORZEN, 'js', 'odznaki-katalog.js'), 'utf8'), 'js/odznaki-katalog.js');
  }
  // blizna-535: słupki km żyją w js/karta-km.mjs (strona dołącza go zwykłym <script src>) — bez niego _renderKmLongterm nie ma czym rysować
  if (fs.readFileSync(path.join(KORZEN, plikHtml), 'utf8').includes('<script src="js/karta-km.mjs"></script>')) {
    cicho(ctx, fs.readFileSync(path.join(KORZEN, 'js', 'karta-km.mjs'), 'utf8'), 'js/karta-km.mjs');
    // blizna-543: zakładka Forma (dane karty km z odpowiedzi bazy, wiersze) żyje w js/forma-zakladka.mjs
    if (fs.readFileSync(path.join(KORZEN, plikHtml), 'utf8').includes('<script src="js/forma-zakladka.mjs"></script>')) cicho(ctx, fs.readFileSync(path.join(KORZEN, 'js', 'forma-zakladka.mjs'), 'utf8'), 'js/forma-zakladka.mjs');
  }
  blokiSkryptow(plikHtml).forEach((kod, i) => cicho(ctx, kod, `${plikHtml}#${i}`));
  return ctx;
}

module.exports = { zaladujSb, tekstDlaOkna, zaladujStrone, blokiSkryptow, atrapaElementu, atrapaPrzegladarki, zamrozTimery, stabilnyDom };
