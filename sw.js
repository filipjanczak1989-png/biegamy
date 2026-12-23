// ════════════════════════════════════════════════════════════════════
// BiegaMy — Service Worker (PWA)
// ════════════════════════════════════════════════════════════════════
// Strategia cache:
//   - Statyczne pliki HTML/CSS/JS/fonty: stale-while-revalidate
//     (user dostaje natychmiast z cache, w tle pobierana świeża wersja)
//   - Storage Supabase (avatary, banery): cache-first
//   - REST API Supabase: network-first (z fallbackiem na cache)
//   - Strava API i inne external: network-only
//
// Update mechanism:
//   - Każdy deploy zmienia CACHE_VERSION → stary cache czyszczony
//   - skipWaiting + clients.claim → user dostaje nową wersję natychmiast
// ════════════════════════════════════════════════════════════════════

const CACHE_VERSION = 'biegamy-2026-12-22-405964b';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const STORAGE_CACHE = `${CACHE_VERSION}-storage`;
// OBRAZY z biegamy-assets (GH Pages, ACAO: *) — cache NIEZALEŻNY od CACHE_VERSION (07.10.2026):
// bump SW leci przy każdym deployu (12× 7.10), a grafiki „Dziś" ważą ~1 MB/dzień; wersjonowany
// cache znikałby przy każdym deployu i offline nie miałoby czego pokazać. Limit niżej.
const ASSETS_CACHE = 'biegamy-obrazy-v1';
const LIMIT_OBRAZOW = 150;
const LIMIT_OBRAZOW_B = 30 * 1024 * 1024;
// FILMY promo (FILM-01, 1.11.2026): POZA precache, osobny cache niezależny od CACHE_VERSION, max 3 pliki / 10 MB.
// Tylko biegamy-assets/filmy/film-NN(.mp4|.webm). Radio i reszta mediów dalej idą prosto do sieci (Range, tło iOS).
const FILMY_CACHE = 'biegamy-filmy-v1';
const LIMIT_FILMOW = 3;
const LIMIT_FILMOW_B = 10 * 1024 * 1024;
// RADIO (24.11.2026): utwory zapisane na urządzeniu przez radio.html (sb.js window.RADIO, Cache API z poziomu strony, nie SW).
// SW tylko go NIE KASUJE przy deployu; media z radio.biegamy.run nadal idą prosto do sieci (gałąź mediów niżej).
const RADIO_CACHE = 'biegamy-radio-v1';

// Pliki które chcemy mieć offline od samego start (precache)
/* Strony narzedzia.html i statystyki.html usuniete 24.08.2026 — zdjete stad
   razem z plikami. Martwy wpis nie jest tu kosmetyka: install() robi addAll(),
   a addAll odrzuca CALA obietnice, jesli choc jeden URL zwroci 404 — czyli
   jeden nieistniejacy plik wywraca instalacje Service Workera w calosci.
   Stary link z zewnatrz trafia teraz na 404.html (GH Pages serwuje je sam,
   a navigationHandler oddaje odpowiedz sieci bez zmian). */
const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/zawodnik.html',
  '/trener.html',
  '/profil.html',
  '/odznaki.html',
  '/wyzwania.html',
  '/kalendarz.html',
  '/compare.html',
  '/races.html',
  '/gra.html',
  /* projekt F (3.11.2026): guzik startu akcji — otwierany przed wyjściem, pod domem może nie być zasięgu */
  '/start-akcji.html',
  '/dla-fabianka.html',
  '/manifest-start-akcji.json',
  '/assets/ui/logo-b-biale-alfa.webp',
  '/o-nas.html',
  '/terms.html',
  '/privacy.html',
  '/privacy-en.html',
  '/sb.js',
  /* '/vendor/three-r128.min.js' zdjęte 07.10.2026 razem z grą Bieguś (jedyny konsument).
     Plik usunięty z repo — wpis tutaj wywracałby addAll() całej instalacji SW (patrz wyżej). */
  /* D4: supabase-js z WŁASNEGO originu. Do 28.08.2026 18 stron brało go
     z cdn.jsdelivr.net jako skrypt BLOKUJĄCY PARSER, poza tym cache —
     czyli aplikacja offline-first miała twardą zależność od obcego originu.
     ⚠️ Najgorszy scenariusz nie był „offline.html", tylko strona w połowie
     żywa: HTML wstawał z tego precache, render ruszał, a potem skrypt CDN
     padał i `window.supabase` nie istniało. `sb.js` ma guard i przeżywa,
     ale skrypty stron używają `sb` bez guardu.
     ⚠️ Plik jest BAJT W BAJT taki jak z CDN — celowo bez własnego nagłówka,
     żeby sumę dało się w każdej chwili sprawdzić wobec źródła:
       sha256 9a8142ffedb319a3ac0d4a8a123c9c2f7ffdb0e1e86cd9553889911b647175f6
       212 718 B, @supabase/supabase-js 2.112.4, licencja MIT
     Zgodność sumy pilnuje `tools/bramka-cdn.js`. */
  '/vendor/supabase-js-2.112.4.min.js',
  '/theme.css',
  '/css/styl-biegamy.css',
  '/css/plan.css',            // ikony Planu (blizna-597b)
  '/css/trener.css',          // ikony panelu trenera (blizna-601b)
  '/manifest.json',
  '/offline.html',
  '/assets/ui/pustki/pustka-offline.webp',
  /* Awaryjny kadr hero „Dziś" offline (js/dzis-offline.js HERO_DOMYSLNY) — z WŁASNEGO originu,
     żeby kafel nigdy nie był czarny, gdy kadru dnia z biegamy-assets nie ma w cache. */
  '/assets/ui/banery/baner-index-01.webp',
  /* Skrypty stron „Dziś" i Plan z własnego originu (08.10.2026). Do tego dnia trafiały do cache
     tylko przez stale-while-revalidate, czyli dopiero przy wejściu ONLINE na stronę kontrolowaną
     przez SW — a STATIC_CACHE znika przy każdym deployu. Zmierzone (smoke-offline SMOKE_SW=1,
     scenariusz A): po instalacji SW i wejściu na „Dziś" Plan offline wstawał BEZ js/dzis-offline.js,
     więc bez trybu offline — puste dni z „+ Zaloguj bieg". */
  '/js/dzis-offline.js',
  '/js/dialogi.js',
  '/js/generator-planu.js',
  '/js/silnik-anim.js',
  '/js/silnik-momentu.js',
  '/js/okienko.js',         // M1 „Zapytaj" na Dziś — offline pokazuje wyszukiwarkę ekranów, więc skrypt musi być w cache
  '/js/wyniki-api.js',
  '/js/odznaki-akcji.mjs',   // odznaki akcji (projekt F dzień 4)
  '/js/odznaki-katalog.js',  // jedyna lista odznak + adresy grafik (zawodnik, odznaki, wyzwania) — blizna-484
  '/js/sceny-katalog.js',    // jedyna lista scen nagłówka ekranu dnia (kalendarz) — blizna-491
  '/js/plan-zmiany.mjs',     // zmiany planu ze śladem (kalendarz, blizna-450)
  '/js/plan-prosby.mjs',     // prośby o zmianę planu (kalendarz, blizna-608)
  '/js/akcja.mjs',   // karta akcji (Dziś, index, dla-fabianka) — projekt F dzień 3
  '/js/akcja-cytaty.mjs',   // cytaty akcji w banerze cytatu na Dziś (2.11.2026)      // K5: zawodnik.html — podpowiedź imprez w modalu celu (bez sieci: brak podpowiedzi, cel działa)
  '/js/plan-pusty.mjs',     // M3b: reguła CTA „Ułóż plan" (dynamiczny import w zawodnik.html) — offline też
  '/js/cwiczenia-nazwy.mjs', // M3c: nazwy ćwiczeń — zwykły <script src> w zawodnik.html (bez niego zakładka Ćwiczenia bez nazw)
  '/js/przepisy-szukaj.mjs', // M3c: pole „Szukaj przepisu" w Jedzeniu
  '/js/tekst.mjs',           // porządek 1.11: normalizacja, miesiące, odmiana (ładowany przed sb.js)
  '/js/karta-km.mjs',        // blizna-535: słupki km (Forma, potem profil) — zwykły <script src>, bez sieci też
  '/js/forma-zdanie.mjs',    // blizna-546: progi i zdania o formie (stałe), ładowany przed zakładką
  '/js/jedzenie-paliwo.mjs', // blizna-568: teksty karty „Paliwo na dziś” (stałe), ładowany w nutrition.html
  '/js/forma-zakladka.mjs',  // blizna-543: zakładka Forma (pierwszy ekran, wiersze, stan bez sieci) — zwykły <script src>
  '/js/riegel.js'            // 3.11: wykładnik Riegela — jedno źródło (predyktor Forma, generator planu), ładowany przed nimi
];

/* KRYTYCZNE (08.10.2026) — bez nich „Dziś" i Plan offline nie istnieją. Instalacja nowej wersji SW
   NIE PRZECHODZI, jeśli którykolwiek z nich nie przyjdzie z sieci w całości (HTML do </html>).
   Wtedy przeglądarka zostawia STARĄ wersję SW z jej pełnym cache i ponawia aktualizację później
   (każda nawigacja + reg.update() co jakiś czas w sb.js).
   PO CO: do 8.10 precache tolerował każdy błąd (allSettled), a activate kasował stary cache —
   jedno zerwane pobranie kalendarz.html w trakcie aktualizacji (sieć komórkowa, tryb samolotowy
   włączony za wcześnie, urwany HTML odrzucony przez wlozDoCache) zostawiało nową wersję BEZ Planu,
   a starej kopii już nie było → offline.html. Zmierzone: smoke-offline SMOKE_SW=1 scenariusz C
   (offline.html), D (503 — nawet offline.html przepadł). Smoke Filipa po 830f760.
   Pozostałe strony z PRECACHE_URLS: sieć, a gdy się nie uda — kopia z poprzedniej wersji (stary
   cache jeszcze istnieje w trakcie install, kasuje go dopiero activate). Krytycznych NIE kopiujemy
   ze starej wersji: stary zawodnik.html z nowym sb.js to mieszanka, której nikt nie testował. */
const PRECACHE_KRYTYCZNE = [
  '/zawodnik.html',
  '/kalendarz.html',
  '/offline.html',
  '/sb.js',
  '/vendor/supabase-js-2.112.4.min.js',
  '/theme.css',
  '/css/styl-biegamy.css',
  '/js/dialogi.js',
  '/js/dzis-offline.js'
];

// Opcjonalne pliki — jeśli nie istnieją, NIE pokazuj ostrzeżenia
// Klaudiusz oczekuje że zostaną dodane w przyszłości (PWA ikony)
const OPTIONAL_PRECACHE_URLS = [
  '/assets/ui/forma/forma-zmeczony.webp',   // blizna-558: emblemat zakładki Forma (ozdoba; brak pliku nie wstrzymuje instalacji)
  '/assets/ui/forma/forma-w-rytmie.webp',   // blizna-558: emblemat zakładki Forma (ozdoba; brak pliku nie wstrzymuje instalacji)
  '/assets/ui/forma/forma-wypoczety.webp',   // blizna-558: emblemat zakładki Forma (ozdoba; brak pliku nie wstrzymuje instalacji)
  '/assets/ui/forma/forma-kontuzja.webp',   // blizna-558: emblemat zakładki Forma (ozdoba; brak pliku nie wstrzymuje instalacji)
  '/assets/ui/forma/forma-malo-danych.webp',   // blizna-558: emblemat zakładki Forma (ozdoba; brak pliku nie wstrzymuje instalacji)
  '/assets/ui/forma/forma-start.webp',   // blizna-558: emblemat zakładki Forma (ozdoba; brak pliku nie wstrzymuje instalacji)
  '/assets/ui/forma/forma-rekordy.webp',   // blizna-558: emblemat zakładki Forma (ozdoba; brak pliku nie wstrzymuje instalacji)
  '/icon-192.png',
  '/icon-512.png'
];

// ─── INSTALL ─────────────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  console.log('[SW] Install', CACHE_VERSION);
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        // Tylko świeża odpowiedź 200 OK (chroni przed zatruciem cache pustą theme.css przy wyścigu
        // z propagacją deployu); cache:'reload' = pomiń HTTP-cache. HTML tylko kompletny (wlozDoCache).
        const zSieci = (url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => (res && res.ok && res.status === 200 ? wlozDoCache(cache, url, res.clone()) : false))
            .catch(() => false);
        // Wymagane: sieć (2 próby) → kopia z poprzedniej wersji (poza krytycznymi) → krytyczny = instalacja odrzucona.
        const wymagany = async (url) => {
          if (await zSieci(url) || await zSieci(url)) return 'sieć';
          const krytyczny = PRECACHE_KRYTYCZNE.includes(url);
          if (!krytyczny) {
            const stara = await kopiaZPoprzedniejWersji(url);
            if (stara) { await cache.put(url, stara); console.warn(`[SW] Precache: ${url} z poprzedniej wersji`); return 'stara'; }
            console.warn(`[SW] Precache skip: ${url}`);
            return 'brak';
          }
          throw new Error(`[SW] Precache krytyczny nieudany: ${url} — instalacja przerwana, zostaje poprzednia wersja`);
        };
        const requiredPromise = Promise.all(PRECACHE_URLS.map(wymagany));
        // Opcjonalne - cisza jeśli plik nie istnieje (PWA ikony jeszcze nie wgrane)
        const optionalPromise = Promise.allSettled(OPTIONAL_PRECACHE_URLS.map((url) => zSieci(url)));
        return Promise.all([requiredPromise, optionalPromise]);
      })
      // blizna-638: Chrome wpuszcza nową wersję dopiero, gdy stara nic nie robi. Jeżeli ekran właśnie z niej korzystał, nowa
      // zostaje w kolejce, a najbliższe przejście na inną stronę utyka do ponownego stuknięcia. Dlatego druga prośba po chwili.
      .then(() => { setTimeout(() => self.skipWaiting(), 3000); return self.skipWaiting(); })
  );
});

// Kopia pliku z WCZEŚNIEJSZEJ wersji STATIC_CACHE (w trakcie install stare cache jeszcze żyją).
async function kopiaZPoprzedniejWersji(url) {
  const nazwy = (await caches.keys()).filter((n) => n !== STATIC_CACHE && /-static$/.test(n)).reverse();
  for (const n of nazwy) {
    const r = await (await caches.open(n)).match(url);
    if (r) return r;
  }
  return null;
}

// ─── ACTIVATE ────────────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  console.log('[SW] Activate', CACHE_VERSION);
  event.waitUntil(
    caches.keys()
      .then((names) => {
        // Usuń stare cache (z poprzednich wersji)
        return Promise.all(
          names
            .filter((name) => !name.startsWith(CACHE_VERSION) && name !== ASSETS_CACHE && name !== FILMY_CACHE && name !== RADIO_CACHE)   // obrazy, filmy i utwory radia przeżywają deploy
            .map((name) => {
              console.log(`[SW] Deleting old cache: ${name}`);
              return caches.delete(name);
            })
        );
      })
      .then(() => self.clients.claim())
  );
});

// ─── FETCH STRATEGY ──────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Pomiń non-GET (POST/PUT/DELETE) — nie cachujemy
  if (request.method !== 'GET') return;

  // Pomiń requests z różnych protokołów (chrome-extension, etc)
  if (!url.protocol.startsWith('http')) return;

  // Pomiń Supabase Auth — zawsze przez sieć (login/refresh tokens)
  if (url.pathname.startsWith('/auth/v1/')) return;

  // Pomiń edge functions
  if (url.pathname.startsWith('/functions/v1/')) return;

  // Pomiń Strava i inne external API
  if (url.hostname.includes('strava.com')) return;
  if (url.hostname.includes('googleapis.com')) return;

  // Pomiń pliki media (audio/wideo) — MUSZĄ iść bezpośrednio do sieci.
  // <audio>/<video> odtwarza żądaniami zakresowymi (Range → 206 Partial Content).
  // SW nie obsługuje Range, a cacheFirst zwracałby pełne 200 / nie cache'uje 206
  // → odtwarzanie urywa się w tle / przy zgaszonym ekranie (iOS wymaga natywnego,
  // range-capable zasobu dla background audio). Radio (radio-audio/*.mp4) gra przez to.
  if (isFilmPromo(url)) { event.respondWith(filmZCache(request)); return; }   // FILM-01: przed ogólnym pominięciem mediów
  if (/\.(mp4|m4a|mp3|webm|ogg|wav|aac|mov|m4v)$/i.test(url.pathname)) return;

  // Strategia per typ zasobu
  // !! NAWIGACJA PRZED isStaticAsset (od 07.10.2026). Do tego dnia gałąź `navigate` stała
  //    OSTATNIA, a isStaticAsset łapie każdą ścieżkę z `.html` i `/` — więc nawigacje do
  //    naszych stron szły stale-while-revalidate (stara kopia natychmiast, sieć w tle),
  //    a navigationHandler z offline.html był MARTWY. Skutek: po deployu człowiek dostawał
  //    poprzednią wersję HTML, a urwany dokument z cache wracał przy każdym wejściu.
  if (request.mode === 'navigate') {
    event.respondWith(navigationHandler(request));
  } else if (isStaticAsset(request, url)) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
  } else if (isAssetsImage(url)) {
    event.respondWith(obrazStaleWhileRevalidate(request));
  } else if (isStorageAsset(url)) {
    event.respondWith(cacheFirst(request, STORAGE_CACHE));
  }
  // !! Supabase REST (/rest/v1/) — NETWORK-ONLY od 07.10.2026 (SW nie przechwytuje).
  //    Do tego dnia szło networkFirst do RUNTIME_CACHE. Zmierzone: odpowiedź PostgREST 200
  //    nie ma nagłówka Vary, więc Cache API trzymało ją pod SAMYM URL-em, bez Authorization.
  //    Dwa skutki: (1) offline odpowiedź z cache wracała jako SUKCES, więc loadery nie widziały
  //    błędu sieci i migawka „Dziś" (js/dzis-offline.js) ani pasek offline się nie włączały
  //    (smoke Filipa 7.10); (2) zapytania bez filtra tożsamości w URL-u, np. trener.html:4520
  //    athletes?select=id,full_name,…&limit=10 albo kalendarz.html:4469 coach_workout_templates,
  //    po wylogowaniu i zalogowaniu INNEGO konta oddawały offline dane poprzedniego.
  //    Offline obsługuje wyłącznie migawka per user_id. Koszt: inne strony bez sieci nie mają
  //    już odczytu z cache (lista w journalu 7.10).
  // Reszta — przeglądarka radzi sobie sama (network)
});

// ─── HELPERS: Czy zasób X to ... ────────────────────────────────────
function isStaticAsset(request, url) {
  // Lokalne HTML, CSS, JS, fonty, ikony — nasze pliki
  if (url.origin === self.location.origin) {
    // .mjs (js/*.mjs w PRECACHE_URLS) — do 2.11.2026 regex znał tylko .js, więc moduły szły do sieci mimo precache (audyt projektu F)
    return /\.(html|css|m?js|png|jpg|jpeg|svg|ico|woff2?|ttf|json)$/i.test(url.pathname)
      || /^\/assets\/ui\/forma\/[a-z0-9-]+\.webp$/.test(url.pathname)   // blizna-558: emblematy Formy z pamięci podręcznej (bez tej linii wpisy precache byłyby martwe)
      || url.pathname === '/';
  }
  return false;
}

function isStorageAsset(url) {
  // Supabase storage public assets (avatary, banery, zdjęcia)
  return url.hostname.includes('supabase.co') && url.pathname.includes('/storage/v1/object/public/');
}


// ─── STRATEGIE ──────────────────────────────────────────────────────

// ─── CACHE.PUT Z WERYFIKACJĄ DOKUMENTU HTML ──────────────────────────────
// Zmierzone 7.10.2026 (client_errors, 60 dni): „Uncaught SyntaxError: Unexpected end of
// input" w zawodnik.html:1 — 11 wierszy, 5 osób, WYŁĄCZNIE Android, nie skupione wokół
// deployów (co najmniej 9 h od ostatniego bumpu, zwykle rano). To dokument urwany w
// trakcie pobierania (912 927 B, gzip 255 822 B na Pages). fetch() rozwiązuje się po
// NAGŁÓWKACH, więc `response.ok` nic nie mówi o ciele — dotychczasowe `cache.put` po
// samym `ok` mogło wkładać do cache dokument bez końca i serwować go potem z cache
// przy każdym wejściu (stale-while-revalidate). Dowodu, że tak się działo, NIE MA
// (Cache API odrzuca put przy błędzie strumienia); jest za to pewność, że ta bramka
// nic nie psuje: kompletny dokument wchodzi jak dotąd, urwany nie nadpisuje dobrej kopii.
//
// Kryterium kompletności: tekst po przycięciu białych znaków kończy się na `</html>`.
// Każda nasza strona tak się kończy (pilnuje tests/blizna-44-sw-html-kompletny.test.js;
// zawodnik.html 7.10 przeniósł </body></html> na koniec pliku — dotąd stały 1234 linie
// przed końcem). Zasoby inne niż text/html wchodzą bez zmian.
async function wlozDoCache(cache, klucz, response) {
  const typ = (response.headers.get('content-type') || '').toLowerCase();
  if (typ.indexOf('text/html') === -1) { await cache.put(klucz, response); return true; }
  let tekst;
  try { tekst = await response.text(); } catch (e) { return false; }   // strumień urwany z błędem — nic nie wkładamy
  if (!czyKompletnyHtml(tekst)) return false;                            // urwany bez błędu — też nie
  // Ciało jest już ZDEKODOWANE, a nagłówki z sieci mówią „gzip, 255 822 B". Chrome dekoduje także
  // syntetyczne Response z Content-Encoding, więc bez zdjęcia tych dwóch nagłówków strona z cache
  // kończyłaby się ERR_CONTENT_DECODING_FAILED. Reszta nagłówków (etag, content-type) zostaje.
  const naglowki = new Headers(response.headers);
  naglowki.delete('content-encoding'); naglowki.delete('content-length');
  await cache.put(klucz, new Response(tekst, { status: response.status, statusText: response.statusText, headers: naglowki }));
  return true;
}
function czyKompletnyHtml(tekst) {
  return /<\/html>\s*$/i.test(tekst || '');
}

// ─── FILMY PROMO: cache z obsługą Range ──────────────────────────────────────────
// <video> pyta zakresami (Range → 206). Z cache oddajemy WYCINEK pełnego pliku jako 206 (Content-Range,
// Accept-Ranges); bez kopii — sieć (żądanie przeglądarki bez zmian), a w tle pobieramy CAŁY plik bez Range
// i wkładamy go tylko, gdy jest kompletny (200, video/*, rozmiar = Content-Length).
function isFilmPromo(url) {
  return url.hostname === 'filipjanczak1989-png.github.io' && /^\/biegamy-assets\/filmy\/film-\d{2}\.(mp4|webm)$/.test(url.pathname);
}
function zakresBajtow(naglowek, rozmiar) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(naglowek || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let od, doB;
  if (m[1] === '') { od = Math.max(0, rozmiar - Number(m[2])); doB = rozmiar - 1; }
  else { od = Number(m[1]); doB = m[2] === '' ? rozmiar - 1 : Math.min(Number(m[2]), rozmiar - 1); }
  if (od > doB || od >= rozmiar) return null;
  return { od, doB };
}
async function filmZCache(request) {
  const cache = await caches.open(FILMY_CACHE);
  const klucz = request.url;
  const kopia = await cache.match(klucz);
  if (!kopia) {
    pobierzFilm(cache, klucz).catch(() => {});
    return fetch(request);
  }
  const blob = await kopia.blob();
  const typ = kopia.headers.get('content-type') || 'video/mp4';
  const z = zakresBajtow(request.headers.get('range'), blob.size);
  if (!request.headers.get('range')) return new Response(blob, { status: 200, headers: { 'Content-Type': typ, 'Content-Length': String(blob.size), 'Accept-Ranges': 'bytes' } });
  if (!z) return new Response('', { status: 416, headers: { 'Content-Range': `bytes */${blob.size}` } });
  const kawalek = blob.slice(z.od, z.doB + 1);
  return new Response(kawalek, { status: 206, headers: { 'Content-Type': typ, 'Content-Length': String(kawalek.size),
    'Content-Range': `bytes ${z.od}-${z.doB}/${blob.size}`, 'Accept-Ranges': 'bytes' } });
}
async function pobierzFilm(cache, klucz) {
  const res = await fetch(klucz, { mode: 'cors', credentials: 'omit' });
  if (!res || res.status !== 200) return false;
  const typ = (res.headers.get('content-type') || '').toLowerCase();
  if (typ.indexOf('video/') !== 0) return false;
  const blob = await res.blob();
  const dl = Number(res.headers.get('content-length')) || 0;
  if (dl && blob.size !== dl) return false;   // urwany plik nie wchodzi (lekcja z uciętego HTML, blizna-44)
  await cache.put(klucz, new Response(blob, { status: 200, headers: { 'Content-Type': typ, 'Content-Length': String(blob.size) } }));
  await przytnijCache(cache, LIMIT_FILMOW, LIMIT_FILMOW_B);
  return true;
}

// ─── OBRAZY Z biegamy-assets: CACHE-FIRST Z LIMITEM ───────────────────────────────
// Tylko obrazy (rozszerzenie) z originu GH Pages biegamy-assets. Odpowiedź wchodzi
// wyłącznie przy status 200 (nie opaque 0, nie 404) i Content-Type image/*.
// Po każdym wstawieniu przycięcie do LIMIT_OBRAZOW wpisów / LIMIT_OBRAZOW_B bajtów:
// Cache API trzyma klucze w kolejności wstawiania, więc kasujemy od najstarszych.
function isAssetsImage(url) {
  return url.hostname === 'filipjanczak1989-png.github.io'
    && url.pathname.startsWith('/biegamy-assets/')
    && /\.(webp|jpe?g|png|gif|svg|avif)$/i.test(url.pathname);
}
// Stale-while-revalidate (decyzja Filipa 7.10): kopia od razu, w tle świeża przez wlozObraz;
// bez kopii → sieć; bez kopii i bez sieci → 504 (obraz się nie załaduje, bez unhandled rejection).
async function obrazStaleWhileRevalidate(request) {
  const cache = await caches.open(ASSETS_CACHE);
  const cached = await cache.match(request);
  const zSieci = fetch(request).then((response) => {
    wlozObraz(cache, request, response.clone()).catch(() => {});
    return response;
  });
  zSieci.catch(() => {});
  if (cached) return cached;
  try { return await zSieci; } catch (e) { return new Response('', { status: 504, statusText: 'Offline' }); }
}
async function wlozObraz(cache, klucz, response) {
  if (!response || response.status !== 200) return false;
  const typ = (response.headers.get('content-type') || '').toLowerCase();
  if (typ.indexOf('image/') !== 0) return false;
  await cache.put(klucz, response);
  await przytnijCache(cache, LIMIT_OBRAZOW, LIMIT_OBRAZOW_B);
  return true;
}
async function przytnijCache(cache, maxWpisow, maxBajtow) {
  const klucze = await cache.keys();
  if (!klucze.length) return 0;
  let bajty = 0;
  const rozmiary = [];
  for (const k of klucze) {
    const r = await cache.match(k);
    const n = r ? Number(r.headers.get('content-length')) || 0 : 0;
    rozmiary.push(n); bajty += n;
  }
  let usuniete = 0, i = 0;
  while (i < klucze.length && (klucze.length - usuniete > maxWpisow || bajty > maxBajtow)) {
    await cache.delete(klucze[i]);
    bajty -= rozmiary[i]; usuniete++; i++;
  }
  return usuniete;
}

// Stale-while-revalidate: zwróć cache od razu, w tle update
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        wlozDoCache(cache, request, response.clone()).catch(() => {});   // urwany dokument NIE nadpisuje dobrej kopii
      }
      return response;
    })
    // Sieć padła: dokładna kopia, a bez niej — ta sama ścieżka z INNYM ?v= (08.10.2026). Od wersjonowania
    // treścią (tools/wersjonuj-zasoby.js w deploy.yml) adres niesie hash, więc HTML z cache nawigacji
    // może wskazywać ?v=, którego ten SW nie ma; inna wersja pliku jest wtedy lepsza niż brak skryptu.
    // Dotyczy WYŁĄCZNIE braku sieci — online nowy adres zawsze idzie do sieci (brak dokładnej kopii).
    .catch(() => cached || cache.match(request, { ignoreSearch: true }));

  return cached || networkPromise;
}

// Cache-first: szukaj w cache, dopiero potem network
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      wlozDoCache(cache, request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    return new Response('Offline', { status: 503 });
  }
}


// Navigation (od 07.10.2026 NETWORK-FIRST Z LIMITEM): sieć ma LIMIT_NAWIGACJI_MS na odpowiedź;
// po przekroczeniu albo błędzie → kopia z cache (ignoreSearch: ?tab=social dostaje /zawodnik.html),
// potem offline.html, na końcu 503. Udana odpowiedź sieci → wlozDoCache (tylko kompletny HTML).
//
// !! LIMIT PRZEZ Promise.race, NIE AbortController: żądanie nawigacyjne ma mode 'navigate',
//    a fetch(request, { signal }) z takim Request rzuca TypeError (RequestInit nie może być
//    niepusty przy mode 'navigate'); fetch po URL-u z redirect:'follow' zwróciłby `redirected`
//    Response, której nie wolno oddać nawigacji. Wyścig zostawia fetch w tle — gdy sieć
//    jednak odpowie, odpowiedź trafia do cache (`.then` niżej), więc następne wejście jest
//    świeże mimo że to oddało kopię. Koszt: żądanie żyje do końca zamiast zostać przerwane.
const LIMIT_NAWIGACJI_MS = 3000;
async function navigationHandler(request, limitMs) {
  const limit = limitMs || LIMIT_NAWIGACJI_MS;
  const cache = await caches.open(STATIC_CACHE);
  const zSieci = fetch(request).then((response) => {
    if (response && response.ok) wlozDoCache(cache, request, response.clone()).catch(() => {});
    return response;
  });
  zSieci.catch(() => {});                                   // odrzucenie po limicie nie może zostać unhandled
  let zegar;
  const poLimicie = new Promise((resolve) => { zegar = setTimeout(() => resolve('LIMIT'), limit); });
  try {
    const wynik = await Promise.race([zSieci, poLimicie]);
    clearTimeout(zegar);
    if (wynik !== 'LIMIT') return wynik;
  } catch (err) {
    clearTimeout(zegar);
  }
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const offline = await caches.match('/offline.html');
  return offline || new Response('Offline', { status: 503 });
}

// ─── PUSH NOTIFICATIONS ─────────────────────────────────────────────
// Odbiór push z Web Push API
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    // Plain text fallback
    data = { title: 'BiegaMy', body: event.data ? event.data.text() : 'Nowa aktywność' };
  }

  const title = data.title || 'BiegaMy';
  // FIX (2026-05-27): ikony są w root, NIE /icons/ (404). Self-heal payloadów z EF —
  //   data.icon bywa ABSOLUTNY ("https://biegamy.run/icons/...") więc replace BEZWARUNKOWY
  //   (łapie relatywną i absolutną formę; no-op gdy brak /icons/). EF send-push do poprawy u źródła.
  let icon  = (data.icon  || '/icon-192.png').replace('/icons/', '/');
  let badge = (data.badge || 'https://filipjanczak1989-png.github.io/biegamy-assets/icon-badge.png').replace('/icons/', '/');
  const options = {
    body: data.body || 'Masz nową aktywność',
    icon: icon,
    badge: badge,
    // UWAGA: każdy ai_report ma WŁASNY tag żeby nie zastępował się wzajemnie
    tag: data.tag || 'biegamy',
    data: {
      url: data.url || '/zawodnik.html',
      type: data.type,
      report_id: data.report_id || null
    },
    requireInteraction: false,
    silent: false,
    vibrate: [100, 50, 100],
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// ════════════════════════════════════════════════════════════════════
// Klik w powiadomienie → otwórz odpowiedni URL
// ════════════════════════════════════════════════════════════════════
// PROBLEM którego unikamy:
//   - client.navigate(url) bywa ignorowany przez Chrome jeśli karta
//     jest już na zawodnik.html (różny query string nie wystarcza)
//   - client.focus() kończy event handler zanim navigate się dokona
//
// ROZWIĄZANIE:
//   - Jeśli karta jest otwarta → fokusuj + wyślij postMessage
//     do strony, która sama otworzy modal raportu (bez reload)
//   - Jeśli karta jest zamknięta → openWindow z deep-linkiem
//     (handler URL params w zawodnik.html zajmie się resztą)
// ════════════════════════════════════════════════════════════════════
/* blizna-522: adres wpisu z powiadomienia wpis_komentarz tylko wtedy, gdy to nasza domena, ścieżka /zawodnik.html, tab=social i wpis w postaci uuid;
   inaczej null i klik idzie starą drogą. Inne typy powiadomień bez zmian. */
function adresWpisuZPowiadomienia(typ, adres) {
  if (typ !== 'wpis_komentarz' || typeof adres !== 'string') return null;
  try {
    const u = new URL(adres, self.location.origin);
    const id = u.searchParams.get('wpis') || '';
    if (u.origin !== self.location.origin || u.pathname !== '/zawodnik.html' || u.searchParams.get('tab') !== 'social') return null;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
    return u.origin + '/zawodnik.html?tab=social&wpis=' + id.toLowerCase();
  } catch (e) { return null; }
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  const targetUrl = data.url || '/zawodnik.html';
  const reportId = data.report_id || null;
  const notifType = data.type || null;

  // Wyciągnij ścieżkę i query do oddzielnych zmiennych — przyda się
  // przy decyzji "czy ta sama strona już jest otwarta"
  const targetPath = targetUrl.split('?')[0];
  const wpisUrl = adresWpisuZPowiadomienia(notifType, targetUrl);

  event.waitUntil((async () => {
    const allClients = await clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    // Szukamy otwartej karty z BiegaMy (origin match)
    const myOrigin = self.location.origin;
    const naZawodniku = (c) => { try { const u = new URL(c.url); return u.origin === myOrigin && u.pathname === '/zawodnik.html'; } catch (e) { return false; } };
    const matched = (wpisUrl && allClients.find(naZawodniku)) || allClients.find((c) => {
      try {
        const u = new URL(c.url);
        return u.origin === myOrigin;
      } catch (e) {
        return false;
      }
    });

    /* blizna-522: komentarz pod wpisem, a otwarta karta to inna strona niż zawodnik.html (profil, kalendarz…): tylko zawodnik.html i trener.html słuchają
       PUSH_NOTIFICATION_CLICK, więc sam focus gubił ?wpis=. Wtedy focus + navigate na sprawdzony adres; navigate odrzucone (karta niekontrolowana) = nowe okno. */
    if (matched && wpisUrl && !naZawodniku(matched)) {
      try { await matched.focus(); } catch (e) {}
      let poszlo = false;
      if ('navigate' in matched) { try { poszlo = !!(await matched.navigate(wpisUrl)); } catch (e) { poszlo = false; } }
      if (!poszlo && clients.openWindow) await clients.openWindow(wpisUrl);
      return;
    }

    if (matched) {
      // Karta otwarta — fokusuj i wyślij postMessage
      // (strona zdecyduje czy nawigować, czy tylko otworzyć modal)
      try {
        await matched.focus();
      } catch (e) {
        console.warn('[SW] focus failed', e);
      }

      // Wyślij wiadomość do strony — niech sama obsłuży deep-link
      try {
        matched.postMessage({
          type: 'PUSH_NOTIFICATION_CLICK',
          targetUrl: targetUrl,
          targetPath: targetPath,
          reportId: reportId,
          notifType: notifType
        });
      } catch (e) {
        console.warn('[SW] postMessage failed, fallback to navigate', e);
        // Fallback: jeśli postMessage nie zadziała, spróbuj navigate
        if ('navigate' in matched) {
          try { await matched.navigate(targetUrl); } catch (_) {}
        }
      }
      return;
    }

    // Brak otwartej karty — otwórz nową z pełnym URL (deep-link)
    // Handler URL params w zawodnik.html (linia ~7700) sam otworzy modal
    if (clients.openWindow) {
      return clients.openWindow(targetUrl);
    }
  })());
});

// ─── MESSAGE CHANNEL: pozwala apce kontrolować SW ────────────────────
self.addEventListener('message', (event) => {
  // Wersja tego SW dla strony (sb.js bmWersjaSW): przy wstaniu strony i przy powrocie z tła strona
  // porównuje CACHE_VERSION kontrolera — inna = deploy przyszedł, gdy dokument żył (08.10.2026).
  if (event.data && event.data.type === 'BM_WERSJA' && event.ports && event.ports[0]) {
    event.ports[0].postMessage(CACHE_VERSION);
  }
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    caches.keys().then((names) => {
      names.forEach((name) => caches.delete(name));
    });
  }
});

// ─── PUSH SUBSCRIPTION AUTO-HEAL (W3, 2026-05-26) ────────────────────
// Gdy przeglądarka rotuje/unieważnia subskrypcję push, odpala
// pushsubscriptionchange. Bez handlera subskrypcja umiera cicho → DB ma
// stary endpoint → push przestaje działać aż user ręcznie włączy.
// Handler: re-subskrybuje (sub zostaje żywa) + best-effort postMessage do
// otwartej karty, która (authenticated) zapisze nowy endpoint. Reszta:
// reconcile w sb.js przy następnym otwarciu app (catch-all).
// VAPID PUBLIC key (NIE secret) — identyczny z sb.js.
const SW_VAPID_PUBLIC_KEY = 'BATC1Y7rglazNCcKQXV1bqaNA_SnxC3003c5_eSKDBaUykhbZSUevTQDL-KMyVDs55oNBJogJkx4g_5irwUObTk';
function _swUrlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}
self.addEventListener('pushsubscriptionchange', (event) => {
  const oldEndpoint = event.oldSubscription && event.oldSubscription.endpoint;
  console.log('[SW] pushsubscriptionchange', oldEndpoint ? oldEndpoint.slice(-20) : '(no old)');
  event.waitUntil((async () => {
    try {
      let sub = event.newSubscription;
      if (!sub) {
        sub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: _swUrlBase64ToUint8Array(SW_VAPID_PUBLIC_KEY)
        });
      }
      // SW nie ma auth session → nie zapisze do DB (RLS own-scoped).
      // Powiadom otwarte karty, by zrobiły authenticated upsert.
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      wins.forEach((c) => c.postMessage({ type: 'push-resubscribed', oldEndpoint: oldEndpoint || null }));
    } catch (e) {
      console.warn('[SW] pushsubscriptionchange resubscribe failed', e);
    }
  })());
});
