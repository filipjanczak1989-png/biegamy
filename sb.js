// ════════════════════════════════════════════════════════════════════
// BiegaMy — Supabase client + Push helpers (single source of truth)
// ════════════════════════════════════════════════════════════════════
// Załączany w <head> KAŻDEJ strony PO supabase-js CDN:
//
//   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
//   <script src="sb.js" defer></script>
//
// Eksponuje globalnie:
//   window.SB_URL, SB_KEY, SB_FN_URL — config
//   window.sb — klient Supabase
//   window.assetUrl(path) — URL do publicznego pliku w biegamy-assets
//   window.VAPID_PUBLIC_KEY — public key (NIE secret, OK w przeglądarce)
//   window.isPushSupported() / getPushPermission() / isPushSubscribed()
//   window.subscribeToPush(athleteId) / window.unsubscribeFromPush()
//   window.escapeHtml(s) — anti-XSS escape
//   window.renderMessageBody(rawBody) — bezpieczny render wiadomości czatu
//   window.renderAIReportCard(r, opts) — pigułka raportu AI (panel/modal)
//   window.safeUrlAttr(url) — escape URL dla atrybutu src/href (whitelist hostów, https-only)
//   window.safeExternalHref(url) — escape URL dla <a href> do linków zewnętrznych (https/http-only, bez whitelisty hostów)
//   window.LOG — production-silent console (debug/log/info/warn → no-op na prod)
//   window.showToast(msg, type) — toast UI zamiast alert()
//   window.QUOTES_LIBRARY — biblioteka cytatów ({text, author}) — single source of truth (zawodnik/raporty/kalendarz)
//     ⚠️ BEZ LICZBY W KOMENTARZU. Stało tu „64", a w tablicy było 59 (28.08.2026,
//     po usunięciu trzech o śmierci, niepewności i zemście — 56). Liczba wpisana
//     ręcznie rozjeżdża się przy pierwszej zmianie i nikt tego nie zauważa,
//     bo komentarz nie ma testu. Rozmiaru pilnuje blizna-21 (próg puli).
//   window.getDailyQuote(offsetDays=0) — 1 cytat per dzień (deterministyczny seed YYYYMMDD)
//   window.getDailyQuoteSet(count=5) — N deterministycznie zshuffle'owanych cytatów (Mulberry32)
// ════════════════════════════════════════════════════════════════════

(function() {
  'use strict';

  /* ── ŚRODOWISKO: PROD / TEST (08.10.2026, docs/srodowisko-testowe.md) ─────────────────────────────────
     TEST tylko wtedy, gdy location.hostname jest DOKŁADNIE na liście BM_HOSTY_TESTOWE (bez dopasowań
     częściowych, bez subdomen, bez wielkości liter w liście — porównanie po toLowerCase). Wszystko inne —
     biegamy.run, localhost, pusty host, dziwny host, wyjątek w samym przełączniku — = PROD, czyli dokładnie
     to, co było przed tą zmianą. Lista pusta = zawsze PROD (stan do czasu podania adresu pages.dev).
     ⚠️ Host testowy z NIEKOMPLETNĄ konfiguracją testową NIE spada na prod: front testowy pisałby do prawdziwej
     bazy. Wtedy SB_URL/SB_KEY puste, klient się nie tworzy, pasek mówi „brak konfiguracji". */
  var BM_PROD = { nazwa: 'prod', url: 'https://afqojgkaveykxbltxzwm.supabase.co', key: 'sb_publishable_PeK_bJBiBt20Dxm0g5myWg_R1hc3qlY' };
  // Klucz: WYŁĄCZNIE publishable/anon (sb_publishable_… albo legacy anon JWT z "role":"anon"). NIGDY sb_secret_… —
  // ten plik jest publiczny (repo + każda przeglądarka), a secret omija RLS. Test blizna-52 odrzuca sb_secret_.
  var BM_TEST = { nazwa: 'test', url: 'https://hgqvhisbaveoawssehpp.supabase.co', key: 'sb_publishable_CC9t1OgL5M9Q8cxAn1BvcQ_mUTqmYS0' };   // ← klucz publishable projektu TESTOWEGO
  var BM_HOSTY_TESTOWE = [];                                    // ← np. 'test.biegamy.run' (własna domena testu, opcjonalnie)
  /* ARTEFAKT TESTOWY (9.10.2026): tools/test-env/cf-build.sh podmienia w dist/sb.js `false` → `true`. Artefakt
     Cloudflare jest WYŁĄCZNIE testowy, więc łączy się z bazą testową na KAŻDYM swoim hoście (<projekt>.pages.dev,
     podglądy <hash>.<projekt>.pages.dev) — bez tej flagi pierwszy deploy na nieznany jeszcze host trafiłby do PROD.
     Artefakt prod (deploy.yml) nigdy nie przechodzi przez cf-build.sh: w repo i na biegamy.run zawsze `false`. */
  var BM_ARTEFAKT_TESTOWY = false;
  window._bmWybierzSrodowisko = function (host, hosty, test, artefaktTestowy) {
    try {
      var gotowy = !!(test && /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(test.url || '') && test.key);
      if (artefaktTestowy === true) return gotowy ? 'test' : 'test-bez-konfiguracji';
      var h = String(host == null ? '' : host).toLowerCase();
      if (!h || !hosty || !hosty.length) return 'prod';
      for (var i = 0; i < hosty.length; i++) {
        if (typeof hosty[i] === 'string' && hosty[i].toLowerCase() === h) {
          return gotowy ? 'test' : 'test-bez-konfiguracji';
        }
      }
      return 'prod';
    } catch (e) { return 'prod'; }
  };
  var _bmSrod = 'prod';
  try { _bmSrod = window._bmWybierzSrodowisko(window.location && window.location.hostname, BM_HOSTY_TESTOWE, BM_TEST, BM_ARTEFAKT_TESTOWY); } catch (e) { _bmSrod = 'prod'; }
  window.BM_SRODOWISKO = _bmSrod;
  var _bmCfg = _bmSrod === 'test' ? BM_TEST : (_bmSrod === 'test-bez-konfiguracji' ? { url: '', key: '' } : BM_PROD);
  window.SB_URL = _bmCfg.url;
  window.SB_KEY = _bmCfg.key;
  window.SB_FN_URL = window.SB_URL + '/functions/v1';
  if (_bmSrod !== 'prod') {
    /* Pasek „ŚRODOWISKO TESTOWE" — zawsze widoczny, nie przechwytuje kliknięć, ponad wszystkim. */
    var _bmPasekSrod = function () {
      try {
        if (document.getElementById('bm-pasek-srodowiska')) return;
        var d = document.createElement('div');
        d.id = 'bm-pasek-srodowiska';
        d.textContent = _bmSrod === 'test' ? 'ŚRODOWISKO TESTOWE — dane nieprawdziwe' : 'ŚRODOWISKO TESTOWE — BRAK KONFIGURACJI (połączenie z bazą wyłączone)';
        d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:100000;pointer-events:none;text-align:center;' +
          'font:700 10px/1.9 \'DM Sans\',sans-serif;letter-spacing:0.12em;color:#111;background:' + (_bmSrod === 'test' ? '#f2c94c' : '#eb5757') + ';';
        (document.body || document.documentElement).appendChild(d);
      } catch (e) {}
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _bmPasekSrod); else _bmPasekSrod();
  }

  // ─── ASSET URL HELPER ───────────────────────────────────────────────
  // Buduje URL do repo GH Pages filipjanczak1989-png/biegamy-assets.
  // UWAGA: to NIE jest bucket Supabase o tej samej nazwie — to dwa różne byty pod jedną nazwą.
  // W buckecie Supabase klient pisze WYŁĄCZNIE pod avatars/{athletes.id}.{ext}; wszystko inne
  // (banery, karty, ikony, portrety) czytamy stąd, z GH Pages. Grep po „biegamy-assets" łapie oba.
  // Użycie: assetUrl('banner1.webp') → https://filipjanczak1989-png.github.io/biegamy-assets/banner1.webp
  // WYDAJNOŚĆ (6.11.2026): zdjęcia planu tygodnia, banery typów i ikony kafli mają w biegamy-assets/m/ kopie w rozmiarze
  // wyświetlania (WebP, ok. 2× karty 380–412 px, ikony 3×). Tylko pliki z tej listy, każda inna ścieżka bez zmian.
  // Lista ⊂ zawartość m/ (tools/male-obrazy-m.txt, bramka: tests/blizna-190-male-obrazy-sonda.test.js). Parametr ?v=N zostaje.
  // !! 6.11 wdrożenie biegamy-assets padło („Deploy to GitHub Pages” failure), m/ dawało 95 × 404, a logo LOG było puste.
  //    Dlatego: logo LOG (bm-nav.webp) zawsze z oryginału, a reszta małych kopii dopiero, gdy sonda potwierdziła, że m/ jest
  //    pod adresem (MALE_OBRAZY_TAK z poprzedniego wejścia). Bez potwierdzenia oryginały: nic nie znika.
  window.MALE_OBRAZY = /^(run([1-9]|[1-6][0-9]|7[0-7])\.webp|typ-(interwaly|odpoczynek|regeneracja|spokojny|start|tempo|wybieganie|wzmacniajacy|zastepczy)\.jpg|ikona-(cialo|czat|dzwonek|odznaki|radio|starty|ustawienia|wyzwania)\.png)(\?.*)?$/;
  window.MALE_OBRAZY_SONDA = 'm/ikona-czat.webp';
  window.MALE_OBRAZY_TAK = (function () { try { return window.localStorage.getItem('bm_male_obrazy') === '1'; } catch (e) { return false; } })();
  window.assetUrl = function(path) {
    if (!path) return '';
    let clean = String(path).replace(/^\/+/, '');
    const m = window.MALE_OBRAZY_TAK === true ? window.MALE_OBRAZY.exec(clean) : null;
    if (m) clean = 'm/' + m[1].replace(/\.(webp|jpg|png)$/, '.webp') + (m[5] || '');
    return 'https://filipjanczak1989-png.github.io/biegamy-assets/' + clean;
  };
  /* Sonda małych kopii: raz dziennie jedna ikona (ok. 1 KB). Wynik działa od następnego wejścia, więc w trakcie strony adresy się nie zmieniają.
     Bez sieci wyniku nie ruszamy: offline nie wolno przełączyć na oryginały, których w pamięci telefonu może nie być. */
  (function sondaMalychObrazow() {
    try {
      if (typeof Image === 'undefined') return;
      const d = new Date(), dzien = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      const im = new Image();
      im.onload = function () { try { window.localStorage.setItem('bm_male_obrazy', '1'); } catch (e) {} };
      im.onerror = function () { try { if (navigator.onLine !== false) window.localStorage.removeItem('bm_male_obrazy'); } catch (e) {} };
      im.src = 'https://filipjanczak1989-png.github.io/biegamy-assets/' + window.MALE_OBRAZY_SONDA + '?d=' + dzien;
    } catch (e) {}
  })();

  // ─── Ukryj przełączniki karuzel globalnie (strzałki ‹ › + kropki) ──────────
  // Auto-rotacja zostaje — chowamy tylko manualny switcher.
  // Obejmuje: hero (Dziś), p-hero (profil), quote (nutrition), banner (raporty).
  (function hideCarouselSwitchers(){
    try {
      const css = '[onclick*="_heroPrev"],[onclick*="_heroNext"],#hero-dots,'
        + '[onclick*="_pHeroPrev"],[onclick*="_pHeroNext"],#p-hero-dots,'
        + '#quote-dots,#banner-dots{display:none !important;}';
      const s = document.createElement('style');
      s.id = 'hide-carousel-switchers';
      s.textContent = css;
      (document.head || document.documentElement).appendChild(s);
    } catch(e){}
  })();

  // ─── IKONY 3D — helper + auto-resolver data-ic ──────────────────────
  // icHtml('act-save', 16, 'margin-right:6px;') → <img ...> (do JS-innerHTML)
  // Statyczny HTML: <img data-ic="icon-act-save.webp"> → resolver ustawia src na load.
  /* IKONA OFFLINE (08.10.2026, smoke Filipa: kolumna skrótów obok hero = ikony „zepsutego obrazka").
     Ikony 3D są z biegamy-assets; offline cache obrazów ma tylko widziane wcześniej. Przy błędzie
     ładowania <img> zamienia się na <span> z emoji o tym samym rozmiarze — nigdy pusta ramka.
     Mapa po nazwie pliku; nieznana ikona dostaje neutralny znak. */
  window._IC_ZAPAS = {
    'icon-ex-section.webp': '💪', 'icon-radio-trophy.webp': '🏆', 'icon-nav-medal.webp': '🏅',
    'icon-nav-flag.webp': '🏁', 'icon-nav-people.webp': '💬'
  };
  window._icZapas = function (img) {
    try {
      if (!img || !img.parentNode || img.dataset.icZapas === '1') return;
      /* A2b/G5: nowa ikona kafla (ikona-<slug>.png) ma zapas na STARY plik (data-ic-stary), dopiero potem placeholder. */
      if (img.dataset.icStary && window.assetUrl) { var st = img.dataset.icStary; delete img.dataset.icStary; img.dataset.ic = st; img.src = window.assetUrl(st); return; }   /* data-ic = stary plik → przy jego błędzie emoji z _IC_ZAPAS */
      var plik = (img.dataset.ic || String(img.getAttribute('src') || '').split('/').pop() || '').split('?')[0];
      var cs = window.getComputedStyle ? getComputedStyle(img) : null;
      var w = (cs && parseFloat(cs.width)) || img.width || 24, h = (cs && parseFloat(cs.height)) || img.height || w;
      var s = document.createElement('span');
      s.className = img.className;
      s.setAttribute('data-ic-zapas', plik);
      s.setAttribute('aria-hidden', 'true');
      s.style.cssText = (img.getAttribute('style') || '') + ';display:inline-flex;align-items:center;justify-content:center;width:' + w + 'px;height:' + h + 'px;font-size:' + Math.round(Math.min(w, h) * 0.78) + 'px;line-height:1;';
      s.textContent = window._IC_ZAPAS[plik] || '◆';
      img.dataset.icZapas = '1';
      img.parentNode.replaceChild(s, img);
    } catch (e) {}
  };
  window.icHtml = window.icHtml || function(slug, size, extra) {
    if (!window.assetUrl) return '';
    size = size || 16;
    return '<img onerror="window._icZapas&&window._icZapas(this)" src="' + window.assetUrl('icon-' + slug + '.webp') + '" style="width:' + size + 'px;height:' + size + 'px;object-fit:contain;vertical-align:middle;flex-shrink:0;' + (extra || '') + '" alt="">';
  };
  (function resolveDataIc(){
    function run(){ try { document.querySelectorAll('img[data-ic]').forEach(function(el){ if(el.dataset.ic) { el.onerror = function(){ window._icZapas(el); }; el.src = window.assetUrl(el.dataset.ic); } }); } catch(e){} }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  })();

  // ⚠️ VAPID PUBLIC KEY
  // To NIE jest secret — może być publicznie widoczne.
  window.VAPID_PUBLIC_KEY = 'BATC1Y7rglazNCcKQXV1bqaNA_SnxC3003c5_eSKDBaUykhbZSUevTQDL-KMyVDs55oNBJogJkx4g_5irwUObTk';

  // Klient Supabase (tylko jeśli SDK jest załadowane)
  if (typeof window.supabase !== 'undefined' && window.supabase.createClient && window.SB_URL) {   // test bez konfiguracji: bez klienta
    window.sb = window.supabase.createClient(window.SB_URL, window.SB_KEY);
    /* HASŁO (1.11.2026): PASSWORD_RECOVERY potrafi przyjść ZANIM strona zdąży się zapisać na nasłuch (SDK przetwarza
       #access_token z linku resetu zaraz po utworzeniu klienta, po jednym żądaniu /auth/v1/user). Pierwszy nasłuch jest
       więc tu, tuż po createClient; index.html czyta flagę w checkSession (blizna-85). */
    try { window.sb.auth.onAuthStateChange(function (e) { if (e === 'PASSWORD_RECOVERY') window._bmPasswordRecovery = true; }); } catch (e) {}
  }

  /* OFFLINE = BEZ PONOWIEŃ (08.10.2026). postgrest-js w vendor/supabase-js-2.112.4 przy błędzie
     sieci PONAWIA każde zapytanie GET trzy razy z odstępami 1, 2 i 4 s (u(e)=min(1e3·2^e,3e4),
     catch → retryEnabled && e<3), zanim odda { error }. Zmierzone narzędziem tools/smoke-offline.js:
     pojedyncze zapytanie offline wisiało >4 s, a „Dziś" woła kilkanaście takich po kolei z `await`
     (initAuth → loadLogs → loadCoachMessage → loadTodayTraining → loadWeekPlan → updateWeekProgress),
     więc w trybie samolotowym „Ten tydzień" stał na szkielecie, a „Postęp tygodnia" na „Ładowanie…"
     (smoke Filipa na telefonie). Gdy przeglądarka WIE, że jest offline (navigator.onLine === false),
     ponawianie nie ma czego naprawić — wyłączamy je dla tego jednego zapytania. Online (także przy
     chwilowym zerwaniu) ponowienia działają jak dotąd. Błąd zostaje „TypeError: Failed to fetch",
     więc DzisOffline.czyBladSieci go rozpoznaje. Prototyp buildera bierzemy z żywego obiektu, bo
     supabase-js nie eksportuje klasy; jeśli kształt się zmieni (nowa wersja vendora), funkcja nic
     nie robi i zwraca false — test blizna-45 i smoke to wychwycą. */
  window._bmBezPonowienOffline = function (klient) {
    try {
      let p = Object.getPrototypeOf(klient.from('athletes').select('id'));
      while (p && !Object.prototype.hasOwnProperty.call(p, 'retry')) p = Object.getPrototypeOf(p);
      if (!p || typeof p.then !== 'function' || p.__bmBezPonowien) return false;
      const zrodlowe = p.then;
      p.then = function (a, b) {
        try { if (typeof navigator !== 'undefined' && navigator.onLine === false) this.retryEnabled = false; } catch (e) {}
        return zrodlowe.call(this, a, b);
      };
      p.__bmBezPonowien = true;
      return true;
    } catch (e) { return false; }
  };
  if (window.sb) window._bmBezPonowienOffline(window.sb);

  // ─── PUSH NOTIFICATIONS HELPERS ─────────────────────────────────────

  // Konwersja base64url → Uint8Array (wymagane przez PushManager.subscribe)
  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  // Czy przeglądarka wspiera push?
  window.isPushSupported = function() {
    return 'serviceWorker' in navigator
      && 'PushManager' in window
      && 'Notification' in window;
  };

  // Aktualny status uprawnień (default | granted | denied | unsupported)
  window.getPushPermission = function() {
    if (!('Notification' in window)) return 'unsupported';
    return Notification.permission;
  };

  // Czy aktualnie mamy aktywną subskrypcję?
  window.isPushSubscribed = async function() {
    if (!window.isPushSupported()) return false;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      return !!sub;
    } catch (e) { return false; }
  };

  // SUBSCRIBE — pyta o pozwolenie i zapisuje endpoint do bazy
  window.subscribeToPush = async function(athleteId) {
    if (!window.isPushSupported()) {
      return { ok: false, error: 'Twoja przeglądarka nie wspiera powiadomień' };
    }
    if (!athleteId) {
      return { ok: false, error: 'Brak athlete_id' };
    }
    if (!window.VAPID_PUBLIC_KEY || window.VAPID_PUBLIC_KEY === 'TUTAJ_WKLEJ_VAPID_PUBLIC_KEY') {
      return { ok: false, error: 'VAPID_PUBLIC_KEY nie skonfigurowany w sb.js' };
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        return { ok: false, error: 'Pozwolenie odrzucone przez użytkownika' };
      }

      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();

      let sub;
      if (existing) {
        sub = existing;
      } else {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(window.VAPID_PUBLIC_KEY),
        });
      }

      const { error } = await _zapiszSubskrypcje(reg, sub, athleteId);   // współdzielone urządzenie: 42501 → nowa subskrypcja

      if (error) {
        console.warn('[push] save failed:', error.message);
        return { ok: false, error: 'Nie udało się zapisać: ' + error.message };
      }

      return { ok: true };
    } catch (e) {
      console.error('[push] subscribe error:', e);
      return { ok: false, error: e.message || 'Błąd subskrypcji' };
    }
  };

  /* WSPÓŁDZIELONE URZĄDZENIE (1.11.2026, zaległość „push_subscriptions 403"). `endpoint` identyfikuje PRZEGLĄDARKĘ
     i jest UNIQUE. Gdy na tym samym urządzeniu loguje się druga osoba, upsert(onConflict endpoint) trafia w wiersz
     pierwszej → gałąź UPDATE łamie politykę push_subs_update_own → 42501 (HTTP 403). Odtworzone w bazie 1.11 (transakcja
     cofnięta). Do dziś błąd szedł tylko do console.warn, więc client_errors miało 0 wpisów — nikt go nie widział.
     Najmniejsza poprawka, bez migracji: przy 42501 przeglądarka wypisuje starą subskrypcję, zakłada nową (nowy endpoint)
     i zapisuje ją jako swoją; wiersz poprzedniej osoby sprząta send-push po 410 (jak każdą wygasłą). Urządzenie należy
     do tego, kto jest teraz zalogowany. blizna-91. */
  async function _zapiszSubskrypcje(reg, sub, athleteId, extra) {
    const wiersz = (s) => { const j = s.toJSON(); return Object.assign({ athlete_id: athleteId, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth,
      user_agent: navigator.userAgent.slice(0, 200) }, extra || {}); };
    let { error } = await window.sb.from('push_subscriptions').upsert(wiersz(sub), { onConflict: 'endpoint' });
    if (error && (error.code === '42501' || error.status === 403 || /row-level security/i.test(error.message || ''))) {
      try { await sub.unsubscribe(); } catch (e) {}
      const nowa = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(window.VAPID_PUBLIC_KEY) });
      ({ error } = await window.sb.from('push_subscriptions').upsert(wiersz(nowa), { onConflict: 'endpoint' }));
      if (!error) return { error: null, przejete: true };
    }
    return { error: error || null, przejete: false };
  }
  window._zapiszSubskrypcje = _zapiszSubskrypcje;

  // UNSUBSCRIBE — usuwa subskrypcję z przeglądarki i bazy
  window.unsubscribeFromPush = async function() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        await window.sb.from('push_subscriptions').delete().eq('endpoint', endpoint);
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  };

  /* blizna-496 (Profil B, Ustawienia): wspólny stan i przełącznik powiadomień push dla ekranów, które nie mają własnej kopii (profil.html).
     zawodnik.html i trener.html zostają przy swoich kopiach (zmiana tam ruszyłaby hash testu 336). bmPushStan() nic nie pyta przeglądarkę o zgodę;
     bmPushPrzelacz(athleteId) włącza (prosi o zgodę) albo wyłącza i zwraca { ok, komunikat, stan }. Teksty stanu jak w zawodnik.html (refreshPushToggleUI). */
  window.bmPushStan = async function() {
    try {
      if (!window.isPushSupported || !window.isPushSupported()) return { kod: 'niedostepne', wl: false, pill: '—', tekst: 'Niedostępne w tej przeglądarce' };
      const perm = window.getPushPermission();
      if (perm === 'denied') return { kod: 'zablokowane', wl: false, pill: 'Off', tekst: 'Zablokowane w przeglądarce — odblokuj w ustawieniach' };
      const sub = await window.isPushSubscribed();
      if (sub && perm === 'granted') return { kod: 'wl', wl: true, pill: 'On', tekst: 'Włączone — będziesz dostawać powiadomienia' };
      return { kod: 'wyl', wl: false, pill: 'Off', tekst: 'Wyłączone — dotknij, żeby włączyć' };
    } catch (e) { return { kod: 'niedostepne', wl: false, pill: '—', tekst: 'Nie udało się sprawdzić stanu' }; }
  };
  window.bmPushPrzelacz = async function(athleteId) {
    if (!athleteId) return { ok: false, komunikat: 'Najpierw się zaloguj', stan: await window.bmPushStan() };
    const st = await window.bmPushStan();
    if (st.kod === 'niedostepne') return { ok: false, komunikat: 'Twoja przeglądarka nie wspiera powiadomień push', stan: st };
    if (st.kod === 'zablokowane') return { ok: false, komunikat: 'Powiadomienia są zablokowane w ustawieniach przeglądarki. Odblokuj i odśwież stronę.', stan: st };
    const r = st.wl ? await window.unsubscribeFromPush() : await window.subscribeToPush(athleteId);
    const po = await window.bmPushStan();
    if (r && r.ok) return { ok: true, komunikat: st.wl ? 'Powiadomienia wyłączone' : '🔔 Powiadomienia włączone!', stan: po };
    return { ok: false, komunikat: (r && (r.error || r.komunikat)) || 'Nie udało się zmienić powiadomień', stan: po };
  };

  // ─── PUSH AUTO-HEAL (W3, 2026-05-26): reconcile DB vs aktualna subskrypcja ──
  // Wołane po initAuth (gdy znamy athleteId) + po SW 'push-resubscribed'.
  // Tylko gdy permission=granted (NIGDY nie promptuje). Upsert-only (nie kasuje
  // innych endpointów → ochrona multi-device; stale czyści send-push EF na 410).
  window.reconcilePushSubscription = async function(athleteId) {
    if (!athleteId || !window.isPushSupported()) return;
    if (Notification.permission !== 'granted') { console.log('[push reconcile] skipped (permission denied/not subscribed)'); return; }
    try {
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        // przeglądarka zgubiła subskrypcję — re-subscribe (permission już granted → brak promptu)
        try {
          sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(window.VAPID_PUBLIC_KEY) });
        } catch (e) { console.warn('[push reconcile] re-subscribe failed', e); return; }
      }
      const subJson = sub.toJSON();
      const { data: rows } = await window.sb.from('push_subscriptions').select('endpoint').eq('athlete_id', athleteId);
      const eps = (rows || []).map(r => r.endpoint);
      if (eps.includes(subJson.endpoint)) {
        await window.sb.from('push_subscriptions').update({ last_used_at: new Date().toISOString() }).eq('athlete_id', athleteId).eq('endpoint', subJson.endpoint);
        console.log('[push reconcile] match');
      } else {
        const { error, przejete } = await _zapiszSubskrypcje(reg, sub, athleteId, { last_used_at: new Date().toISOString() });
        if (przejete) console.log('[push reconcile] urządzenie przejęte od poprzedniego konta — nowa subskrypcja');
        if (error) { console.warn('[push reconcile] upsert failed:', error.message); if (window.zglosNieudanyZapis) window.zglosNieudanyZapis('upsert', 'push_subscriptions', error); }
        else console.log(eps.length ? '[push reconcile] upserted (endpoint changed)' : '[push reconcile] upserted (new)');
      }
    } catch (e) { console.warn('[push reconcile] error', e); }
  };

  // SW → main thread: po pushsubscriptionchange SW prosi o authenticated persist.
  // Strony ustawiają window._pushAthleteId (initAuth) — tu używamy go do reconcile.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function(event) {
      if (event.data && event.data.type === 'push-resubscribed' && window._pushAthleteId) {
        console.log('[push reconcile] SW push-resubscribed → reconcile');
        window.reconcilePushSubscription(window._pushAthleteId);
      }
    });
  }

  // ─── SECURITY: HTML escape (anti-XSS) ───────────────────────────────
  // Używaj WSZĘDZIE gdzie wstawiasz user-content do innerHTML
  // np. ${escapeHtml(m.body)}, ${escapeHtml(g.name)}
  /* ── STAN OFFLINE ZAMIAST PUSTEGO STANU (PAKA 5, 08.10.2026) ─────────────────────────────────────────
     Bez sieci supabase-js oddaje { data: null, error }, a loadery traktowały null jak „nie ma" — offline
     strony mówiły „Brak znajomych", „0 zdobyte odznaki", „0.0 / 20 km", pokazywały ekran powitalny
     albo szkielet bez końca (zmierzone: tools/smoke-offline.js SMOKE_PUSTE=1). Kryterium „to błąd sieci"
     jest JEDNO: DzisOffline.czyBladSieci (js/dzis-offline.js — ładowany na każdej stronie z danymi).
     Inne błędy (42501, PGRST…) NIE są tu łapane — idą dotychczasową drogą.
       bmBladSieci(error)          → true/false
       bmStanOffline(el, co)       → wstawia „Brak połączenia — nie można wczytać <co>." (el: element albo id)
       bmOfflineGdy(error, el, co) → przy błędzie sieci bmStanOffline i true; inaczej false (loader idzie dalej) */
  window.bmBladSieci = function (error) {
    try { return !!(window.DzisOffline && window.DzisOffline.czyBladSieci(error)); } catch (e) { return false; }
  };
  window.bmStanOffline = function (el, co) {
    try {
      if (typeof el === 'string') el = document.getElementById(el);
      if (!el) return false;
      var d = document.createElement('div');
      d.className = 'bm-stan-offline';
      d.setAttribute('role', 'status');
      d.style.cssText = 'padding:22px 12px;text-align:center;color:var(--muted,#8a8798);font-size:13px;line-height:1.6;font-family:\'DM Sans\',sans-serif;';
      var t = document.createElement('div');
      t.textContent = 'Brak połączenia — nie można wczytać ' + (co || 'danych') + '.';
      var p = document.createElement('div');
      p.style.cssText = 'font-size:11px;opacity:0.75;margin-top:4px;font-family:\'DM Sans\',sans-serif;';
      p.textContent = 'Spróbuj ponownie, gdy wróci sieć.';
      d.appendChild(t); d.appendChild(p);
      el.innerHTML = '';
      el.appendChild(d);
      return true;
    } catch (e) { return false; }
  };
  window.bmOfflineGdy = function (error, el, co) {
    if (!error || !window.bmBladSieci(error)) return false;
    window.bmStanOffline(el, co);
    return true;
  };

  /* IMPREZY (K4, 1.11.2026) — kalendarz „W Polsce" w races.html z maszyny wyników (F6) przez window.wynikiApi.
     Cienka warstwa (decyzja K2): własna flaga IMPREZY_WLACZONE, pamięć 1 h w sessionStorage (klucz = okres + szukaj),
     dedup z naszymi startami (races) po dacie ±1 i nazwie bez cyfr i polskich znaków. Lista okresu (30 dni / 3 mies.
     / rok) = upcoming_races (do 300; więcej → „uciete"); szukaj po nazwie i mieście (≥ 3 znaki) = events_search
     (K-API 017, ≤ 20). Wynik: {lista, liczba, uciete} albo {blad: kod z wyniki-api} — strona decyduje, czy pokazać
     zdanie o braku sieci (kody 'offline'/'siec'/'timeout'), czy schować sekcję (reszta). Bez danych osób. */
  window.IMPREZY = (function () {
    var IMPREZY_WLACZONE = true;
    var TTL_MS = 3600 * 1000, PREF = 'imprezy:', LIMIT_OKRESU = 300;
    var OKRESY = { '30': 30, '90': 91, '365': 365 };
    function dzien(d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
    function klucz(s) { return window.BM_TEKST.tylkoLitery(s); }   // js/tekst.mjs (ładowany przed sb.js tam, gdzie jest IMPREZY)
    function dni(a, b) { return Math.abs(Math.round((Date.parse(a + 'T12:00:00Z') - Date.parse(b + 'T12:00:00Z')) / 86400000)); }
    function czytaj(k) {
      try { var v = JSON.parse(sessionStorage.getItem(PREF + k) || 'null'); if (v && Date.now() - v.t < TTL_MS) return v.d; } catch (e) {}
      return null;
    }
    function zapisz(k, d) { try { sessionStorage.setItem(PREF + k, JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} }
    function dystanse(v) {
      if (Array.isArray(v)) return v.map(Number).filter(function (x) { return x > 0; }).slice(0, 6);
      return String(v || '').split(/[;,|]/).map(function (x) { return Number(String(x).replace(',', '.').replace(/[^\d.]/g, '')); })
        .filter(function (x) { return x > 0; }).slice(0, 6);
    }
    var RE_KLUCZ_IMPREZY = /^(kalendarz|biegamy|wyniki|zgloszenie):[A-Za-z0-9:._-]{1,120}$/;
    function mapuj(r) {
      var m = r.miejscowosc || r.city || null;
      var k = String(r.klucz || r.group_key || '');
      /* K5 (018): status 'zgloszona' = impreza zgłoszona przez biegacza (etykieta), 'potwierdzona' = kolektor potwierdził
         (bez etykiety); klucz = stały identyfikator imprezy w maszynie (do celu startowego i ukrywania przez trenera) */
      return { nazwa: String(r.nazwa || r.name || '').slice(0, 140), data: r.data || r.event_date || null,
        dokladnosc: r.dokladnosc_daty === 'miesiac' ? 'miesiac' : 'dzien', miejscowosc: m && m !== 'Polska' ? String(m).slice(0, 60) : null,
        dystanse: dystanse(r.dystanse != null ? r.dystanse : r.distances), url: r.url_organizer || r.url_zapisy || r.source_url || null,
        status: r.status === 'zgloszona' || r.status === 'potwierdzona' ? r.status : null, klucz: RE_KLUCZ_IMPREZY.test(k) ? k : null };
    }
    function bezCyfr(s) { return klucz(String(s || '').replace(/[0-9]/g, '')); }
    /** Ten sam bieg? Nasz start {name,date} vs impreza {nazwa,data}: data ±1 i nazwa bez cyfr i polskich znaków (jak dedup F6). */
    function toSamo(nasz, imp) { return !!(nasz && imp && nasz.date && imp.data && dni(nasz.date, imp.data) <= 1 && bezCyfr(nasz.name) === bezCyfr(imp.nazwa)); }
    function wyczysc() {
      try { for (var i = sessionStorage.length - 1; i >= 0; i--) { var kk = sessionStorage.key(i); if (kk && kk.indexOf(PREF) === 0) sessionStorage.removeItem(kk); } } catch (e) {}
    }
    /** K5: podpowiedź w modalu celu — events_search od dziś, ≤ 5, tylko z kluczem. Błąd/wyłączone → []. */
    async function podpowiedz(sb, q, teraz) {
      q = String(q || '').trim().slice(0, 80);
      if (!IMPREZY_WLACZONE || q.length < 3) return [];
      if (typeof window.wynikiApiDostepne !== 'function' || !window.wynikiApiDostepne()) return [];
      var r = await window.wynikiApi(sb).rpc('events_search', { p_q: q, p_from: dzien(teraz || new Date()), p_limit: 5 });
      if (r.error || !Array.isArray(r.data)) return [];
      return r.data.map(mapuj).filter(function (x) { return x.nazwa && x.data && x.klucz; }).slice(0, 5);
    }
    async function szukaj(sb, opcje) {
      opcje = opcje || {};
      if (!IMPREZY_WLACZONE) return { blad: 'wylaczone' };
      if (typeof window.wynikiApiDostepne !== 'function' || !window.wynikiApiDostepne()) return { blad: 'wylaczone' };
      var okres = OKRESY[opcje.okres] ? String(opcje.okres) : '30';
      var q = String(opcje.q || '').trim().slice(0, 80);
      var teraz = opcje.teraz || new Date();
      var od = dzien(teraz), doD = dzien(new Date(teraz.getTime() + OKRESY[okres] * 86400000));
      var k = okres + '|' + (q.length >= 3 ? q.toLowerCase() : '');
      var dane = czytaj(k);
      if (!dane) {
        var api = window.wynikiApi(sb);
        var r = q.length >= 3
          ? await api.rpc('events_search', { p_q: q, p_from: od, p_to: doD, p_limit: 20 })
          : await api.rpc('upcoming_races', { p_from: od, p_to: doD, lim: LIMIT_OKRESU });
        if (r.error) return { blad: r.error.kod || 'blad' };
        var surowe = Array.isArray(r.data) ? r.data : [];
        dane = { lista: surowe.map(mapuj).filter(function (x) { return x.nazwa && x.data; }), uciete: q.length < 3 && surowe.length >= LIMIT_OKRESU };
        zapisz(k, dane);
      }
      var nasze = (opcje.naszeStarty || []).filter(function (n) { return n && n.date && n.name; });
      var lista = dane.lista.filter(function (i) {
        return !nasze.some(function (n) { return dni(n.date, i.data) <= 1 && klucz(n.name) === klucz(i.nazwa); });
      });
      return { lista: lista, liczba: lista.length, uciete: !!dane.uciete, okres: okres, q: q.length >= 3 ? q : '' };
    }
    /* Etap 5 (d): podpowiedź imprez pod polem nazwy w modalach celu, w których zawodnik NIE jest autorem zgłoszeń
       (profil.html, kalendarz.html — trener ustawia cel zawodnikowi). Tylko wybór: nic nie zgłasza (K5: zgłasza wyłącznie
       sam zawodnik w zawodnik.html). Wiersze przez data-*, jeden delegowany klik; onPick({klucz,nazwa,data,miejscowosc}). */
    function podepnijPodpowiedz(pole, lista, onPick) {
      if (!pole || !lista || pole._bmImprezy) return;
      pole._bmImprezy = true;
      var timer = null, nr = 0, e = window.escapeHtml;
      lista.addEventListener('click', function (ev) {
        var w = ev.target && ev.target.closest ? ev.target.closest('.imp-podp') : null;
        if (!w) return;
        var d = { klucz: w.getAttribute('data-klucz'), nazwa: w.getAttribute('data-nazwa'), data: w.getAttribute('data-data'), miejscowosc: w.getAttribute('data-miejsce') || null };
        if (!RE_KLUCZ_IMPREZY.test(String(d.klucz || '')) || !/^\d{4}-\d{2}-\d{2}$/.test(String(d.data || ''))) return;
        lista.innerHTML = ''; lista.style.display = 'none';
        onPick(d);
      });
      pole.addEventListener('input', function () {
        clearTimeout(timer);
        var q = String(pole.value || '').trim();
        if (q.length < 3) { lista.innerHTML = ''; lista.style.display = 'none'; return; }
        var moj = ++nr;
        timer = setTimeout(async function () {
          var r = [];
          try { r = await podpowiedz(window.sb, q); } catch (x) { r = []; }
          if (moj !== nr) return;
          if (!r.length) { lista.innerHTML = ''; lista.style.display = 'none'; return; }
          lista.innerHTML = '<div style="padding:6px 12px;font-size:9px;letter-spacing:0.15em;text-transform:uppercase;color:var(--muted);font-family:DM Sans,sans-serif;">Kalendarz imprez w Polsce</div>'
            + r.map(function (i) {
              var meta = [new Date(i.data + 'T12:00:00').toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' }), i.miejscowosc || '', i.status === 'zgloszona' ? 'zgłoszona przez biegacza' : ''].filter(Boolean).join(' · ');
              return '<div class="imp-podp" data-klucz="' + e(i.klucz) + '" data-nazwa="' + e(i.nazwa) + '" data-data="' + e(i.data) + '" data-miejsce="' + e(i.miejscowosc || '') + '" style="padding:9px 12px;border-top:1px solid var(--border);cursor:pointer;">'
                + '<div style="font-size:13px;font-weight:600;">' + e(i.nazwa) + '</div><div style="font-size:10px;color:var(--muted);font-family:DM Sans,sans-serif;">' + e(meta) + '</div></div>';
            }).join('');
          lista.style.display = 'block';
        }, 250);
      });
    }
    return { szukaj: szukaj, podpowiedz: podpowiedz, toSamo: toSamo, wyczysc: wyczysc, podepnijPodpowiedz: podepnijPodpowiedz, OKRESY: OKRESY, WLACZONE: IMPREZY_WLACZONE, _klucz: klucz, _mapuj: mapuj };
  })();

  /* K5 (1.11.2026): zgłoszenie imprezy, której kalendarz maszyny nie zna (cel startowy bez powiązania) → EF impreza-zglos →
     F6 event_propose. Do EF idą WYŁĄCZNIE nazwa, data i miejscowość (EF i tak przepuszcza tylko te trzy). Wynik:
     {klucz, istniala, status} albo {blad: 'limit' (6. w dobie) | 'dane' | 'siec' | 'blad'} — nigdy wyjątek, bo cel
     zapisujemy niezależnie od zgłoszenia (blizna-87). */
  window.zglosImpreze = async function (cel) {
    var body = { nazwa: String((cel && cel.nazwa) || '').slice(0, 200), data: String((cel && cel.data) || '').slice(0, 10),
      miejscowosc: cel && cel.miejscowosc ? String(cel.miejscowosc).slice(0, 80) : null };
    if (!window.sb || !window.sb.functions || typeof window.sb.functions.invoke !== 'function') return { blad: 'blad' };
    try {
      var r = await window.sb.functions.invoke('impreza-zglos', { body: body });
      if (r.error) {
        var st = r.error.context && r.error.context.status;
        return { blad: st === 429 ? 'limit' : st === 400 ? 'dane' : 'blad' };
      }
      var d = r.data || {};
      if (typeof d.klucz !== 'string') return { blad: 'blad' };
      if (window.IMPREZY && window.IMPREZY.wyczysc) window.IMPREZY.wyczysc();
      return { klucz: d.klucz, istniala: d.istniala === true, status: typeof d.status === 'string' ? d.status : null };
    } catch (e) { return { blad: 'siec' }; }
  };

  /* HASŁO (1.11.2026) — jedna reguła dla „Ustaw nowe hasło" (index.html, link z maila) i „Zmień hasło" (profil.html):
     min. 8 znaków jak przy rejestracji, dwa pola równe. Zwraca komunikat po polsku albo null. Hasło NIGDY nie jest tu
     logowane ani zapisywane — funkcja czysta (blizna-85). */
  window.walidujNoweHaslo = function(p1, p2) {
    if (!p1 || !p2) return 'Wpisz nowe hasło w oba pola';
    if (p1.length < 8) return 'Hasło musi mieć co najmniej 8 znaków';
    if (p1 !== p2) return 'Hasła się różnią — wpisz to samo w oba pola';
    return null;
  };
  /* Błąd supabase.auth.updateUser → zdanie po polsku. Reautoryzacja / brak sesji → jasne „zaloguj się ponownie". */
  window.komunikatBleduHasla = function(error) {
    var m = String((error && error.message) || '');
    var status = error && error.status;
    if (status === 401 || status === 403 || /reauthentic|session missing|not authenticated|invalid.*jwt|expired/i.test(m)) return 'Zaloguj się ponownie i spróbuj jeszcze raz.';
    if (/different from the old/i.test(m)) return 'Nowe hasło musi różnić się od starego.';
    if (/at least \d+ characters/i.test(m)) return 'Hasło musi mieć co najmniej 8 znaków.';
    if (/weak|pwned|easy to guess|known/i.test(m)) return 'To hasło jest zbyt łatwe do odgadnięcia — wybierz inne.';
    if (/rate limit|too many/i.test(m)) return 'Za dużo prób — odczekaj chwilę.';
    return 'Nie udało się zmienić hasła. Spróbuj jeszcze raz.';
  };

  /* FILMY PROMO (1.11.2026, FILM-01) — krótki film w GÓRNYM BANERZE z cytatem (#daily-motivation) na Dziś, raz dziennie.
     Oryginał Filipa w całości (tools/filmy/przygotuj.mjs: h264 960 px + webm, bez audio, plakat z 1. s), pliki w biegamy-assets.
     Baner ~3,6:1, film 16:9 → object-fit: cover przycina górę/dół; object-position wg `pozycje` (od sekundy), zmiana przez
     timeupdate z przejściem CSS — bez skoku. Film leży NA banerze (position:absolute; inset:0), więc wysokość się nie zmienia,
     a cytat czeka pod spodem i wraca po końcu. Tap pomija. Nie gra przy prefers-reduced-motion, Save-Data i offline.
     Raz dziennie: localStorage 'film_dzis' = data (try/catch — tryb prywatny nie może wywrócić Dziś). Pliki poza precache:
     SW trzyma je w osobnym cache 'biegamy-filmy-v1' (max 3, blizna-88). Bez dźwięku (muted + brak ścieżki audio).
     Poprawka 1.11 wieczór (Filip, telefon: „przycina na starcie"): wideo wchodzi NIEWIDOCZNE (opacity 0) i bez autoplay,
     preload='auto' dopiero po wyrenderowaniu banera (następna klatka), play() dopiero po 'canplaythrough', potem fade-in
     0,3 s; plakat = klatka 0 (wejście bez skoku). Brak 'canplaythrough' w 4 s → film znika, cytat zostaje, dzień NIE
     zużyty (znacznik 'film_dzis' tylko przy 'playing'). */
  window.FILMY_PROMO = [
    /* FILM-02 (1.11.2026 noc) zastępuje FILM-01: oryginał Filipa z DŹWIĘKIEM (mp4 1:1, webm VP9+Opus, plakat z klatki 0).
       Startuje wyciszony; dźwięk tylko z przycisku 🔊 (ten sam <video>, bez osobnego pliku audio). Pliki film-01 zostają w assets. Od 9 s pełna klatka: plansza „BiegaMy.run JESTEŚMY OBOK” cała, z ludzikiem (Filip 4.11). */
    { id: 'film-02', mp4: 'filmy/film-02.mp4', webm: 'filmy/film-02.webm', poster: 'filmy/film-02-poster.jpg',   // ścieżki w biegamy-assets (adres: assetUrl przy starcie)
      dzwiek: true, pozycje: [{ od: 0, pos: '50% 12%' }, { od: 6.88, pos: '50% 0%' }, { od: 8.3, pos: '50% 72%' }, { od: 9, pos: '50% 50%', fit: 'contain' }] },
    /* FILM-03 (2.11.2026 wieczór, Filip: „żeby jutro rano grał"): 12,96 s z dźwiękiem (przygotuj.mjs od 2.11 zachowuje audio: AAC/Opus).
       0–10 s pełny kadr 16:9 — nogi i buty w DOLNEJ połowie → dolny pas (50% 100%); cięcie w 10,00 s → kwadratowy kadr z czarnymi
       pasami po bokach i logo „BiegaMy jesteśmy obok" u góry → górny pas (50% 0%) od 9,6 s, żeby przejście CSS 0,6 s skończyło się
       PRZED cięciem (logo od pierwszej klatki całe; w pasie ~49% wysokości kadru logo sięga ~35%). Dzień → film: FILMY_DNI. */
    { id: 'film-03', mp4: 'filmy/film-03.mp4', webm: 'filmy/film-03.webm', poster: 'filmy/film-03-poster.jpg',
      dzwiek: true, pozycje: [{ od: 0, pos: '50% 100%' }, { od: 9.6, pos: '50% 0%' }] },
    /* FILM-04 (2.11.2026, na 4.11 wg FILMY_DNI): 10 s z dźwiękiem, lot nad doliną o świcie. 0–4 s biegacze na dole po lewej
       (zmierzone: 77–93% wysokości kadru) → dolny pas (50% 85% = pas 43–92%). Potem kamera się wznosi; słońce i horyzont są
       na 7–19% kadru — Filip prosił o „50% 55%", ale to pas 28–77%, bez słońca; żeby linia i słońce były w kadrze: 50% 12%
       (pas 6–55%). Przejście od 4,0 s (CSS 0,6 s), biegacze wtedy już maleją. */
    { id: 'film-04', mp4: 'filmy/film-04.mp4', webm: 'filmy/film-04.webm', poster: 'filmy/film-04-poster.jpg',
      dzwiek: true, pozycje: [{ od: 0, pos: '50% 85%' }, { od: 4, pos: '50% 12%' }] },
    /* FILM-05 (3.11.2026, na 5.11 wg FILMY_DNI): PROMO PARY, 42,96 s z dźwiękiem (przygotuj.mjs --cel-mb 4 --crf 24 → crf 28 mieści
       3,9 MB; 24 i 26 przekraczały 4 MB). Para w środku kadru, twarze na ~20–35% wysokości → pas 50% 25% (13–62%: twarze w górnej
       połowie pasa). Plansza „BIEGAMY jesteśmy obok CDN…” od ~38,9 s, napis w dolnych ~20% kadru → 50% 100% (pas 51–100%, napis cały);
       przejście od 38,5 s (CSS 0,6 s kończy się przed planszą). Przy 43 s napis „pomiń” widoczny od startu (razem z 🔊). */
    { id: 'film-05', mp4: 'filmy/film-05.mp4', webm: 'filmy/film-05.webm', poster: 'filmy/film-05-poster.jpg',
      dzwiek: true, pozycje: [{ od: 0, pos: '50% 25%' }, { od: 38.5, pos: '50% 100%' }] },
    /* FILM-06 (4.11.2026, na 6.11 i 7.11 przed guzikiem wg FILMY_DNI): 18,76 s z dźwiękiem, mp4 Filipa 1:1 (640 px, 2,7 MB), webm i plakat z przygotuj.mjs.
       Biegacze na 30–72% wysokości kadru, potem telefon z guzikiem (środek na ok. 55%), wybuch guzika 17,2–17,8 s, czerń do końca. Pas 50% 58% = 30–79%: wszystko w kadrze, znak w lewym górnym rogu poza pasem. */
    { id: 'film-06', mp4: 'filmy/film-06.mp4', webm: 'filmy/film-06.webm', poster: 'filmy/film-06-poster.jpg',
      dzwiek: true, pozycje: [{ od: 0, pos: '50% 58%' }] },
  ];
  /* MAPA DNI (Filip 2.11 wieczór): w kampanii przed akcją film jest przypisany do DATY, nie rotowany (YYYYMMDD % n psuło się
     przy każdym nowym pliku — 3.11 musi zostać film-03). Jedno miejsce: data (Europe/Warsaw, jak `dzis`) → id z FILMY_PROMO.
     Dzień z mapy, ale bez pliku w FILMY_PROMO → film-02. 7.11 przed naciśnięciem film-06, po starcie FILM_AKCJI (raz, filmAkcjiTeraz).
     Dzień spoza mapy (po 7.11 albo przed 2.11) → rotacja wszystkich jak dotąd (YYYYMMDD % n). Blizna-88. */
  window.FILMY_DNI = {
    '2026-11-02': 'film-02', '2026-11-03': 'film-03', '2026-11-04': 'film-04', '2026-11-05': 'film-05',
    '2026-11-06': 'film-06', '2026-11-07': 'film-06',
  };
  /* FILM AKCJI (projekt F, spec v3 pkt 2): od startu akcji baner gra film akcji zamiast FILMY_PROMO — RAZ u każdego
     (znacznik 'film_akcji'), nawet jeśli dziś już grał teaser. Plik jest TAJNY do startu (plakat na końcu), więc nie ma go w biegamy-assets:
     leży w prywatnym kubełku, a adres podpisany przychodzi z licznika po starcie. Obiekt filmu ustawia js/akcja-cytaty.mjs, tu zostaje null. */
  window.FILM_AKCJI = null;
  window.FILM_DZIS = (function () {
    var KLUCZ = 'film_dzis', KLUCZ_AKCJI = 'film_akcji', CZEKAJ_MS = 4000;
    /* FILMY AKCJI RAZ NA KONTO (Filip 9.11): w czasie akcji baner gra sam tylko film, którego to konto jeszcze nie widziało: film startu, potem filmy
       kamieni milowych po przekroczeniu progu (window.FILMY_AKCJI z js/akcja-cytaty.mjs). „Widziane” w profilu (akcja_filmy_obejrzane) i kopia w telefonie.
       Wszystko widziane = baner nic nie gra sam (wcześniej film startu grał codziennie). ▶ i „Zobacz film startu” na kaflu dalej działają. */
    function akcjaRuszyla() { var A = window.BM_AKCJA_CYTATY; return !!(A && typeof A.czyAkcjaRuszyla === 'function' && A.czyAkcjaRuszyla()); }
    function okresAkcji(teraz) {
      var A = window.BM_AKCJA_CYTATY;
      if (!A || !A.DZIEN_STARTU || (typeof A.czyAkcjaZamknieta === 'function' && A.czyAkcjaZamknieta())) return false;
      return dzis(teraz) >= A.DZIEN_STARTU;   // od dnia startu promo już nie gra, także zanim przyjdzie stan z bazy
    }
    function filmyAkcji() { return Array.isArray(window.FILMY_AKCJI) && window.FILMY_AKCJI.length ? window.FILMY_AKCJI : (window.FILM_AKCJI ? [window.FILM_AKCJI] : []); }
    function filmAkcjiByl() { try { return window.localStorage.getItem(KLUCZ_AKCJI) === '1'; } catch (e) { return false; } }
    function widziany(f) {
      var A = window.BM_AKCJA_CYTATY, id = (f && f.id) || 'film-akcja';
      if (A && typeof A.filmWidziany === 'function') return A.filmWidziany(id);
      return id === 'film-akcja' && filmAkcjiByl();
    }
    function filmAkcjiDoObejrzenia() { if (!akcjaRuszyla()) return null; var l = filmyAkcji(); for (var i = 0; i < l.length; i++) if (!widziany(l[i])) return l[i]; return null; }
    function filmAkcjiTeraz() { return akcjaRuszyla() && filmyAkcji().length > 0; }
    /** Czy film akcji czeka na pierwsze odtworzenie u tego konta (start albo kamień milowy). */
    function czekaFilmAkcji() { return !!filmAkcjiDoObejrzenia(); }
    function dzis(teraz) { var d = teraz || new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
    function czytaj() { try { return window.localStorage.getItem(KLUCZ); } catch (e) { return null; } }
    function oznacz(teraz, film) {
      try { window.localStorage.setItem(KLUCZ, dzis(teraz)); } catch (e) {}
      if (!film || !filmAkcjiTeraz() || filmyAkcji().indexOf(film) < 0) return;
      var A = window.BM_AKCJA_CYTATY;
      if (A && typeof A.oznaczFilm === 'function') A.oznaczFilm(film.id || 'film-akcja');
      else if ((film.id || 'film-akcja') === 'film-akcja') { try { window.localStorage.setItem(KLUCZ_AKCJI, '1'); } catch (e) {} }
    }
    function wymuszony() { try { return new URLSearchParams(window.location.search || '').get('film') === '1'; } catch (e) { return false; } }
    /** Powód, dla którego film NIE gra (albo null = grać). Kolejność: preferencje człowieka, potem sieć, potem „już był". */
    function powodBlokady(teraz) {
      try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reduced-motion'; } catch (e) {}
      var c = window.navigator && window.navigator.connection;
      if (c && c.saveData) return 'save-data';
      if (window.navigator && window.navigator.onLine === false) return 'offline';
      if (!wymuszony() && (akcjaRuszyla() || okresAkcji(teraz))) return filmAkcjiDoObejrzenia() ? null : 'akcja-widziana';   // w akcji: tylko niewidziane, raz na konto
      if (czytaj() === dzis(teraz) && !wymuszony()) return 'juz-dzis';   // ?film=1 — test
      return null;
    }
    function filmDnia(teraz) { if (akcjaRuszyla() || okresAkcji(teraz)) return filmAkcjiDoObejrzenia() || window.FILM_AKCJI || null;
      var f = window.FILMY_PROMO || []; if (!f.length) return null;
      var d = dzis(teraz), mapa = window.FILMY_DNI || {}, id = mapa[d];
      var zId = function (x) { for (var i = 0; i < f.length; i++) if (f[i].id === x) return f[i]; return null; };
      if (id) return zId(id) || zId('film-02') || f[0];   // kampania: data → film; brak pliku → film-02
      return f[Number(d.replace(/-/g, '')) % f.length];     // poza kampanią: rotacja wszystkich
    }
    /* Pełny adres (film akcji z kubełka) zostaje jak jest, reszta to ścieżka w biegamy-assets. */
    function adresFilmu(p) { return /^https:\/\//.test(p || '') ? p : window.assetUrl(p); }
    function pozycja(film, t) { var p = film.pozycje[0].pos; film.pozycje.forEach(function (x) { if (t >= x.od) p = x.pos; }); return p; }
    function dopasowanie(film, t) { var f = 'cover'; film.pozycje.forEach(function (x) { if (t >= x.od) f = x.fit || 'cover'; }); return f; }
    /* ▶ PONOWNE ODTWORZENIE (2.11.2026): po końcu / pominięciu filmu, a także gdy dziś już był albo przy reduced-motion
       (świadomy wybór — przycisk JEST, ale bez autostartu). Prawy dolny róg banera: 32 px wizualnie, pole dotyku 44 px,
       opacity .7 (hover/focus 1), aria-label „Odtwórz film"; cytat i autor dostają odstęp z prawej, żeby go nie zasłaniał.
       Tap → ten sam film od początku Z DŹWIĘKIEM (poprawka Filipa 2.11: tap to gest — muted=false i play() w tym samym
       handlerze; odrzucone → wyciszony + „🔊"), BEZ zmiany znacznika „raz dziennie". Brak przycisku:
       brak filmu w FILMY_PROMO, offline, Save-Data. */
    function moznaPowtorzyc() {
      if (!(window.FILMY_PROMO || []).length) return false;
      var c = window.navigator && window.navigator.connection;
      if (c && c.saveData) return false;
      if (window.navigator && window.navigator.onLine === false) return false;
      return true;
    }
    /* Odrzucone odtwarzanie filmu → client_errors (kind 'media'): nazwa błędu, etap, user agent. Bez danych osoby. */
    function zglosMedia(e, etap) {
      try {
        if (!window.sb || !window._authUid) return;
        window.sb.from('client_errors').insert({ user_id: window._authUid, url: (location.pathname + location.search).slice(0, 990), kind: 'media',
          source: 'FILM_DZIS.play', message: ('▶ ' + String(etap || '?') + ' · ' + String((e && e.name) || 'Error') + ' · ' + String((e && e.message) || '')).slice(0, 300),
          user_agent: String(navigator.userAgent || '').slice(0, 500), app_version: window._appVersion || null, created_at: new Date().toISOString() })
          .then(function () {}, function () {});
      } catch (x) {}
    }
    function stylPowtorki() {
      try {
        if (!document.head || (document.getElementById && document.getElementById('film-powtorz-css'))) return;
        var s = document.createElement('style'); s.id = 'film-powtorz-css';
        s.textContent = '.film-powtorz{position:absolute;right:2px;bottom:2px;z-index:4;width:44px;height:44px;padding:0;border:0;background:transparent;cursor:pointer;opacity:.7;transition:opacity .2s ease;display:flex;align-items:center;justify-content:center}'
          + '.film-powtorz:hover,.film-powtorz:focus-visible{opacity:1}'
          + '.film-powtorz span{width:32px;height:32px;border-radius:50%;background:rgba(7,7,10,.55);border:1px solid rgba(255,255,255,.35);color:#fff;font-size:13px;line-height:30px;text-align:center;padding-left:2px;box-sizing:border-box}';
        document.head.appendChild(s);
      } catch (e) {}
    }
    function zdejmijPowtorke(baner) {
      var b = baner.querySelector('.film-powtorz'); if (b && b.parentNode) b.parentNode.removeChild(b);
      var t = baner.querySelector('#motiv-content'); if (t) t.style.paddingRight = '';
    }
    function pokazPowtorke(baner, teraz) {
      if (!baner || !moznaPowtorzyc() || baner.querySelector('.film-powtorz') || baner.querySelector('.film-dzis')) return null;
      stylPowtorki();
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'film-powtorz'; b.setAttribute('aria-label', 'Odtwórz film');
      var ikona = document.createElement('span'); ikona.setAttribute('aria-hidden', 'true'); ikona.textContent = '▶'; b.appendChild(ikona);
      b.addEventListener('click', function (e) { if (e && e.stopPropagation) e.stopPropagation(); zdejmijPowtorke(baner); start(baner, teraz, { recznie: true }); });
      var t = baner.querySelector('#motiv-content'); if (t) t.style.paddingRight = '40px';   // cytat i autor nie wchodzą pod ▶
      baner.appendChild(b);
      return b;
    }
    /** Montuje film na banerze. Zwraca element <video> albo null (powód w baner.dataset.film).
        opcje.recznie (▶): pomija „raz dziennie" i reduced-motion (wybór człowieka), NIE zapisuje znacznika dnia, gra OD RAZU
        z dźwiękiem (play() synchronicznie w handlerze kliknięcia). Autostart: zawsze wyciszony, play() po canplaythrough. */
    function start(baner, teraz, opcje) {
      if (!baner || baner.querySelector('.film-dzis')) return null;
      /* Kafel akcji zwinięty do paska (9.11): 44 px to nie miejsce na film; film akcji czeka, aż konto rozwinie kafel („▶ Zobacz film startu”). */
      if (baner.classList && typeof baner.classList.contains === 'function' && baner.classList.contains('akcja-baner--zwiniety')) { baner.dataset.film = 'akcja-zwinieta'; return null; }
      var recznie = !!(opcje && opcje.recznie);
      var powod = recznie ? (moznaPowtorzyc() ? null : 'brak-powtorki') : powodBlokady(teraz), film = filmDnia(teraz);
      if (powod || !film) {
        baner.dataset.film = powod || 'brak';
        if (film && (powod === 'juz-dzis' || powod === 'reduced-motion' || powod === 'akcja-widziana')) pokazPowtorke(baner, teraz);
        return null;
      }
      zdejmijPowtorke(baner);
      var v = document.createElement('video');
      v.className = 'film-dzis';
      v.muted = !recznie; v.defaultMuted = !recznie; v.playsInline = true; v.autoplay = false; v.preload = 'none';   // preload 'auto' po wyrenderowaniu banera
      if (!recznie) v.setAttribute('muted', '');   // autostart: wyciszony; ▶: z dźwiękiem (gest użytkownika)
      v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); if (film.poster) v.setAttribute('poster', window.assetUrl(film.poster));
      v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:' + film.pozycje[0].pos +
        ';transition:object-position .6s ease,opacity .3s ease;z-index:3;border-radius:inherit;background:#000;cursor:pointer;opacity:0;';
      [['mp4', 'video/mp4'], ['webm', 'video/webm']].forEach(function (s) { if (!film[s[0]]) return; var z = document.createElement('source'); z.src = adresFilmu(film[s[0]]); z.type = s[1]; v.appendChild(z); });
      var koniec = false, gotowy = false, glosnik = null, plansza = null;
      /* Plakat na końcu filmu akcji: od chwili plakatu w pliku pełny plakat z osobnego pliku, dźwięk gra dalej. Dotknięcie: pełny ekran. Nie wczytał się: zostaje film. */
      function pokazPlansze() {
        if (plansza || koniec || !film.plakat) return;
        plansza = document.createElement('div'); plansza.className = 'film-plansza';
        plansza.style.cssText = 'position:absolute;inset:0;z-index:3;border-radius:inherit;background:#000;cursor:zoom-in;display:flex;align-items:center;justify-content:center;';
        var im = document.createElement('img'); im.src = film.plakat; im.alt = 'Plakat akcji'; im.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain;';
        im.addEventListener('error', function () { if (plansza && plansza.parentNode) plansza.parentNode.removeChild(plansza); plansza = null; film = Object.assign({}, film, { plakat: '' }); });
        plansza.appendChild(im);
        plansza.addEventListener('click', function (e) { e.stopPropagation(); if (window.BM_AKCJA && window.BM_AKCJA.pokazPlakat) window.BM_AKCJA.pokazPlakat(film.plakat, film.zbiorka); });
        baner.appendChild(plansza);
      }
      function koniecFilmu() { if (!film.plakat) return zakoncz(); pokazPlansze(); setTimeout(zakoncz, 5000); }   // plakat zostaje chwilę po ostatnim dźwięku
      /* 🔊 (FILM-02): 44 px w rogu banera, pojawia się razem z filmem (przy „playing"); przełącza muted NA TYM SAMYM filmie.
         Nigdy autoodtwarzanie z dźwiękiem — film zawsze startuje wyciszony, dźwięk wyłącznie po dotknięciu. Po końcu znika. */
      if (film.dzwiek) {
        glosnik = document.createElement('button');
        glosnik.type = 'button'; glosnik.className = 'film-dzwiek';
        glosnik.style.cssText = 'position:absolute;top:6px;right:6px;z-index:4;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.35);' +
          'background:rgba(7,7,10,.55);color:#fff;font-size:18px;line-height:1;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .3s ease;';
        glosnik.addEventListener('click', function (e) {
          e.stopPropagation();
          v.muted = !v.muted;
          stanGlosnika();
        });
      }
      function stanGlosnika() {   // 🔊 „Włącz dźwięk" gdy wyciszony, 🔇 „Wycisz" gdy gra z dźwiękiem
        if (!glosnik) return;
        glosnik.textContent = v.muted ? '🔊' : '🔇';
        glosnik.setAttribute('aria-label', v.muted ? 'Włącz dźwięk' : 'Wycisz');
      }
      stanGlosnika();
      /* „pomiń” (Filip 3.11, film-05 ma 43 s): widoczny napis od startu filmu (pojawia się z „playing”, jak 🔊), tap = koniec filmu.
         Do 3.11 pomijało tylko dotknięcie samego filmu — bez podpisu nikt o tym nie wiedział. */
      var pomin = document.createElement('button');
      pomin.type = 'button'; pomin.className = 'film-pomin'; pomin.textContent = 'pomiń ›'; pomin.setAttribute('aria-label', 'Pomiń film');
      pomin.style.cssText = 'position:absolute;top:10px;left:10px;z-index:4;min-height:32px;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.35);' +
        'background:rgba(7,7,10,.55);color:#fff;font:600 12px DM Sans,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;opacity:0;pointer-events:none;transition:opacity .3s ease;';
      pomin.addEventListener('click', function (e) { e.stopPropagation(); zakoncz(); });
      function zakoncz() {
        if (koniec) return; koniec = true;
        v.style.opacity = '0';
        if (glosnik) { glosnik.style.opacity = '0'; glosnik.style.pointerEvents = 'none'; }
        pomin.style.opacity = '0'; pomin.style.pointerEvents = 'none';
        if (plansza) plansza.style.opacity = '0';
        setTimeout(function () { try { v.pause(); } catch (e) {} if (plansza && plansza.parentNode) plansza.parentNode.removeChild(plansza); if (v.parentNode) v.parentNode.removeChild(v); if (glosnik && glosnik.parentNode) glosnik.parentNode.removeChild(glosnik); if (pomin.parentNode) pomin.parentNode.removeChild(pomin);
          pokazPowtorke(baner, teraz); }, 520);   // po końcu / pominięciu — ▶ (ten sam film od początku)
        baner.dataset.film = 'koniec';
      }
      v.addEventListener('timeupdate', function () { if (film.plakat && film.plakat_od != null && (v.currentTime || 0) >= film.plakat_od) pokazPlansze(); var p = pozycja(film, v.currentTime || 0), f = dopasowanie(film, v.currentTime || 0); if (v.style.objectPosition !== p) v.style.objectPosition = p; if (v.style.objectFit !== f) v.style.objectFit = f; });
      v.addEventListener('playing', function () { if (koniec) return; v.style.opacity = '1'; if (glosnik) { glosnik.style.opacity = '1'; glosnik.style.pointerEvents = 'auto'; } pomin.style.opacity = '1'; pomin.style.pointerEvents = 'auto'; if (!recznie) oznacz(teraz, film); baner.dataset.film = 'gra'; }, { once: true });
      v.addEventListener('canplaythrough', function () {
        if (koniec || gotowy) return; gotowy = true;
        try { var pr = v.play(); if (pr && typeof pr.catch === 'function') pr.catch(zakoncz); } catch (e) { zakoncz(); }   // autoplay zablokowany → cytat
      });
      v.addEventListener('ended', koniecFilmu);
      v.addEventListener('error', zakoncz, true);
      v.addEventListener('click', function (e) { e.stopPropagation(); zakoncz(); });   // tap pomija
      baner.appendChild(v);
      if (glosnik) baner.appendChild(glosnik);
      baner.appendChild(pomin);
      baner.dataset.film = 'laduje';
      if (recznie) {
        /* ▶: play() TERAZ, w tym samym handlerze kliknięcia (gest) — z dźwiękiem, preload 'auto' PRZED play().
           Poprawka 2.11 00:47 (Filip, Samsung: po ▶ „🔊" = ścieżka awaryjna): ścieżka autostartu robiła w następnej klatce
           v.load(), co PRZERYWA trwające play() (AbortError), a każde odrzucenie było traktowane jak odmowa dźwięku.
           Teraz: bez load() przy ▶; NotAllowedError (odmowa dźwięku) → wyciszony + „🔊"; AbortError / inny → JEDNA ponowna
           próba z dźwiękiem po 'canplay' (≤ 4 s od tapnięcia, okno aktywacji gestu), dopiero potem wyciszony.
           Każde odrzucenie → client_errors (kind 'media': nazwa błędu, etap, przeglądarka — bez danych osoby). */
        gotowy = true;
        var tap = Date.now(), ponowiono = false;
        v.preload = 'auto'; v.setAttribute('preload', 'auto');
        var wyciszonyAwaryjnie = function () {
          if (koniec) return;
          v.muted = true; stanGlosnika();
          try { var p = v.play(); if (p && typeof p.catch === 'function') p.catch(function (e2) { zglosMedia(e2, 'wyciszony'); zakoncz(); }); } catch (e3) { zglosMedia(e3, 'wyciszony'); zakoncz(); }
        };
        var zDzwiekiem = function (etap) {
          try {
            var p = v.play();
            if (p && typeof p.catch === 'function') p.catch(function (e) {
              if (koniec) return;
              zglosMedia(e, etap);
              if (e && e.name === 'NotAllowedError') return wyciszonyAwaryjnie();
              if (ponowiono) return wyciszonyAwaryjnie();
              ponowiono = true;
              var poCanplay = function () { v.removeEventListener('canplay', poCanplay); if (koniec) return; if (Date.now() - tap <= CZEKAJ_MS) zDzwiekiem('ponowna'); else wyciszonyAwaryjnie(); };
              v.addEventListener('canplay', poCanplay);
              setTimeout(function () { v.removeEventListener('canplay', poCanplay); if (!koniec && baner.dataset.film !== 'gra') wyciszonyAwaryjnie(); }, Math.max(0, CZEKAJ_MS - (Date.now() - tap)));
            });
          } catch (e) { zglosMedia(e, etap); wyciszonyAwaryjnie(); }
        };
        zDzwiekiem('pierwsza');
      } else {
        var rAF = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
        rAF(function () { if (!koniec) { v.preload = 'auto'; v.setAttribute('preload', 'auto'); try { v.load(); } catch (e) {} } });
      }
      setTimeout(function () { if (!gotowy && !koniec) { zakoncz(); baner.dataset.film = 'za-wolno'; } }, CZEKAJ_MS);   // 4 s bez gotowości → dziś bez filmu
      return v;
    }
    return { czekaFilmAkcji: czekaFilmAkcji, filmAkcjiDoObejrzenia: filmAkcjiDoObejrzenia, start: start, pokazPowtorke: pokazPowtorke, powodBlokady: powodBlokady, pozycja: pozycja, filmDnia: filmDnia, KLUCZ: KLUCZ, CZEKAJ_MS: CZEKAJ_MS, _dzis: dzis };
  })();

  window.escapeHtml = function(s) {
    if (s == null) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  /* blizna-609: lista trenerów do wyboru (profil, onboarding, zmiana trenera) z JEDNEGO miejsca: funkcja lista_trenerow() oddaje imię i avatar
     konta trenera (athletes.avatar_url, ten sam, który trener sam ustawia w profilu). Zero UUID i imion w kodzie. */
  window.pobierzTrenerow = function () {
    return sb.rpc('lista_trenerow').then(function (r) {
      return r.error ? sb.from('coaches').select('id, full_name, specialization').order('full_name') : r;
    }).then(function (r) {
      return (r && !r.error && r.data) ? r.data.map(function (c) { return { id: c.id, full_name: c.full_name || 'Trener', specialization: c.specialization || '', avatar_url: c.avatar_url || null }; }) : null;
    }, function () { return null; });
  };
  /* Zdjęcie trenera (okrągłe) albo inicjały w kółku; nigdy nazwa ikony. Style w linii, żeby działało na każdej stronie. */
  window.trenerZdjecieHtml = function (c, px, tlo) {
    var rozm = 'width:' + px + 'px;height:' + px + 'px;border-radius:50%;flex-shrink:0;';
    var src = c && c.avatar_url && window.safeUrlAttr ? window.safeUrlAttr(c.avatar_url) : '';
    if (src) return '<img src="' + window.escapeHtml(src) + '" alt="" loading="lazy" style="' + rozm + 'object-fit:cover;border:1px solid var(--st-linia,rgba(255,255,255,0.12));background:rgba(255,255,255,0.08);">';
    var ini = String((c && c.full_name) || '?').split(' ').map(function (x) { return x && x[0]; }).filter(Boolean).join('').toUpperCase().slice(0, 2);
    return '<div aria-hidden="true" style="' + rozm + 'background:' + (tlo || 'rgba(255,255,255,0.08)') + ';display:flex;align-items:center;justify-content:center;font-family:\'Bebas Neue\',sans-serif;font-size:' + Math.round(px * 0.38) + 'px;color:#fff;">' + window.escapeHtml(ini) + '</div>';
  };

  // ─── PACE — format + normalizacja (SSOT; był fork kalendarz/zawodnik/wtpl) ───
  // normalizePaceInput MUSI być zdef. PRZED normalizePlanPace (druga woła pierwszą).
  // Normalizacja pace przy ZAPISIE (LOG, strict M:SS). "6:60"->"7:00" (carry),
  // "7:0"->"7:00" (pad), "7,34"/"7.34"->"7:34" (separator), "530"->"5:30", śmieci->null.
  window.normalizePaceInput = function(raw){
    if(raw==null) return null;
    let s=String(raw).trim();
    if(!s) return null;
    s=s.replace(/[.,]/g,':').replace(/\s+/g,'');   // , . -> :  (ujednolić separator, wyciąć spacje)
    let min, sec;
    if(s.includes(':')){
      const p=s.split(':');
      if(p.length!==2 || !/^\d{1,2}$/.test(p[0]) || !/^\d{0,2}$/.test(p[1])) return null;
      min=parseInt(p[0],10); sec=p[1]===''?0:parseInt(p[1],10);
    } else if(/^\d{1,2}$/.test(s)){        // same minuty
      min=parseInt(s,10); sec=0;
    } else if(/^\d{3,4}$/.test(s)){        // bez separatora: ostatnie 2 = sekundy
      sec=parseInt(s.slice(-2),10); min=parseInt(s.slice(0,-2),10);
    } else return null;                    // bezsens -> null (nie zgadujemy)
    if(isNaN(min)||isNaN(sec)) return null;
    if(sec>=60){ min+=Math.floor(sec/60); sec=sec%60; }   // carry sekund >=60
    if(min<0||min>99) return null;
    return min+':'+String(sec).padStart(2,'0');
  };
  // Wersja dla PLANU/SZABLONU (trainings.pace / target_pace): plan LEGALNIE trzyma
  // zakresy/free-text AI ("6:00-6:15/km", "tempo startowe") — TYCH nie ruszamy.
  // Normalizujemy TYLKO goły pojedynczy token; śmieci->null.
  window.normalizePlanPace = function(s){
    if(s==null) return null;
    const t=String(s).trim();
    if(!t) return null;
    if(/[-/a-zA-Z\s]/.test(t)) return t;   // zakres/opis/jednostka -> przepuść bez zmian
    return normalizePaceInput(t);          // goły token -> normalizuj (window.normalizePaceInput, global)
  };
  // Live oninput format M:SS — tempo /km. ':' przed ostatnimi 2 cyframi (sekundy) ->
  // dziala dla 2-cyfr. minut (1030->10:30, nie 1:03); cap 4 cyfry.
  window.autoColonPace = function(el){let v=el.value.replace(/[^0-9]/g,"").slice(0,4);if(v.length>=3)v=v.slice(0,-2)+":"+v.slice(-2);el.value=v;};
  // Live oninput format MM:SS — czasy PB 5k/10k (2-cyfr. minuty): ':' PO 2 cyfrach, cap 5
  // -> "4530"->"45:30", "2200"->"22:00". (Byl fork: autoColonResult zawodnik + autoColonShort trener.)
  // !! ROZLUZNIONE 14.08.2026 o warstwe H:MM:SS. Powod: cap .slice(0,5) dawal
  //    maksimum "99:59" = 1 h 39 min, wiec czlowiek przechodzacy dziesiatke
  //    w 1:40 NIE MOGL wpisac swojego wyniku. Ponizej 5 cyfr zachowanie jest
  //    bajt w bajt takie jak bylo ("453"->"45:3", "4530"->"45:30").
  //    Bezpieczne, bo konsumenci tej maski to WYLACZNIE pola PB 5/10 km
  //    (6 sztuk: zawodnik x2 + onboarding x2 + trener x2) — sprawdzone grepem.
  window.autoColonResult = function(el){let v=el.value.replace(/[^0-9]/g,"").slice(0,6);if(v.length>=5)v=v.slice(0,-4)+":"+v.slice(-4,-2)+":"+v.slice(-2);else if(v.length>=3)v=v.slice(0,2)+":"+v.slice(2);el.value=v;};
  // Live oninput format H:MM:SS — czasy biegu/PB. Model "od prawej" (ostatnie 2=sek), cap 6 cyfr:
  // >=5 cyfr -> H:MM:SS/HH:MM:SS; >=3 -> M:SS/MM:SS. "530"->"5:30", "104500"->"10:45:00".
  // (Byl fork rozjechany: autoColonTime zawodnik/narzedzia + kalAutoColonTime kalendarz + autoColon trener.)
  window.autoColonTime = function(el){let v=el.value.replace(/[^0-9]/g,"").slice(0,6);if(v.length>=5)v=v.slice(0,-4)+":"+v.slice(-4,-2)+":"+v.slice(-2);else if(v.length>=3)v=v.slice(0,-2)+":"+v.slice(-2);el.value=v;};
  /* 19.11 (blizna-304): CZAS TRENINGU PRZED ZAPISEM — jedna reguła dla Dziś (l-time) i kalendarza (lm-time).
     autoColonTime zostawia 1–2 cyfry bez dwukropka („1”, „45”), a takiego wpisu nie czyta nic w aplikacji (tempo, suma biegowa,
     bieg: 49 takich treningów w bazie, w tym 14 km z czasem „1” w biegu). Przyjmujemy tylko to, co czyta baza (akcja_bieg_sekundy,
     suma_biegowa): M:SS albo H:MM:SS, minuty i sekundy 0–59, czas > 0. Puste pole wolno (nie każdy trening ma czas), przy dystansie
     od 5 km z łagodną podpowiedzią. → { ok, sekundy, blad, podpowiedz } */
  window.sprawdzCzasTreningu = function (tekst, km) {
    var t = String(tekst == null ? '' : tekst).trim(), m, s = null;
    if (!t) return { ok: true, sekundy: null, blad: '', podpowiedz: Number(km) >= 5 ? 'Bez czasu trening nie ma tempa ani czasu w wynikach. Wpisz czas, jeśli go znasz (np. 45:00 albo 1:05:00).' : '' };
    if ((m = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/.exec(t))) s = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    else if ((m = /^(\d{1,3}):([0-5]\d)$/.exec(t))) s = Number(m[1]) * 60 + Number(m[2]);
    if (!s) return { ok: false, sekundy: null, blad: 'Wpisz czas jako 45:00 albo 1:05:00.', podpowiedz: '' };
    return { ok: true, sekundy: s, blad: '', podpowiedz: '' };
  };
  /** Komunikat pod polem czasu: błąd (czerwony) albo podpowiedź (szara). przyZapisie=false (wpisywanie): błąd znika, dopóki nie zapisujemy;
   *  przyZapisie=true: pokazuje błąd i zwraca false, a wtedy formularz nie zapisuje. Bez elementów = true (nic nie blokujemy). */
  window.uwagaCzasu = function (idCzas, idUwaga, idDystans, przyZapisie) {
    var el = document.getElementById(idCzas), u = document.getElementById(idUwaga), d = document.getElementById(idDystans);
    if (!el) return true;
    var w = window.sprawdzCzasTreningu(el.value, d ? parseFloat(String(d.value).replace(',', '.')) : 0);
    if (u) {
      var tekst = !w.ok && przyZapisie ? w.blad : w.podpowiedz;
      u.textContent = tekst; u.hidden = !tekst; u.style.color = !w.ok && przyZapisie ? 'var(--red, #ff6b6b)' : 'var(--muted, #8a8a93)';
    }
    if (!w.ok && przyZapisie) { try { el.focus(); } catch (_) {} }
    return w.ok || !przyZapisie;
  };
  /* 20.11 (blizna-310, decyzja Filipa): łagodne pytanie „Na pewno X km?” przy biegu albo marszu ponad 60 km — Dziś i kalendarz, bez blokady
     (twardy limit 300 km na Dziś zostaje). Bieg = isRunType; marsz = typy marszowe jak akcja_typ_liczy w bazie, bez „wzmacniającego”.
     przedKm = dystans zapisanego treningu przy edycji: bez zmiany dystansu nie pytamy. true = zapisuj, false = wróć do formularza. */
  var _typyMarszu = ['spacer', 'marsz', 'nordic walking', 'nordic', 'wędrówka'];
  window.pytajDuzyDystans = function (typ, km, przedKm) {
    var k = Number(km), t = String(typ == null ? '' : typ);   // isRunType dostaje typ jak w formularzu („Spokojny”), małe litery tylko do listy marszu
    if (!(k > 60)) return true;
    if (!((window.isRunType && window.isRunType(t)) || _typyMarszu.indexOf(t.toLowerCase().trim()) >= 0)) return true;
    if (przedKm != null && przedKm !== '' && Math.abs(Number(przedKm) - k) < 0.005) return true;
    return !!window.confirm('Na pewno ' + String(Math.round(k * 100) / 100).replace('.', ',') + ' km?');
  };
  // OUTPUT-formatter (secs->string DISPLAY; odwrotnosc autocolon-input). h>0 ? H:MM:SS : M:SS.
  // Render pace/splitow/VDOT/stref (narzedzia+zawodnik). (Byl fork bajt-identyczny x2.)
  window._secsToTime = function(secs){secs=Math.round(secs);const h=Math.floor(secs/3600),m=Math.floor((secs%3600)/60),s=secs%60;return h>0?h+":"+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0"):m+":"+String(s).padStart(2,"0");};

  /* INPUT-parser (string DISPLAY -> secs; odwrotność _secsToTime). Domyka parę,
     której druga połowa siedziała tu od dawna. (Był fork bajt-identyczny ×2:
     zawodnik.html + narzedzia.html — sprawdzone diffem, nie okiem.)

     ⚠️ ŚWIADOMIE NIE WALIDUJE ZAKRESU 0–59 I TO NIE JEST PRZEOCZENIE.
     Ta reguła ma już swoje miejsce — `walidujPB` niżej w tym pliku odrzuca
     minuty i sekundy ≥ 60 z pełnym komunikatem. Dokładanie jej TUTAJ zepsułoby
     kalkulatory, bo `autoColonTime` (nasz własny formatter, kilka linii wyżej)
     produkuje takie ciągi RUTYNOWO i poprawnie:
         wpisane „7530"  -> „75:30"   ← 75 min 30 s, normalny czas na 15 km
         wpisane „17500" -> „1:75:00"
     „75:30" na dziesiątce jest prawdziwym wynikiem, nie literówką. Parser ma
     ZROZUMIEĆ to, co formatter wypuścił; ocenianie, czy liczba ma sens, należy
     do warstwy walidacji, a nie do zamiany tekstu na sekundy.

     ⚠️ OD 24.08.2026 TA FUNKCJA NIE MA ANI JEDNEGO WYWOŁANIA W APLIKACJI.
     Zdanie, które tu stało („wszystkie 8 wywołań to kalkulatory — Riegel,
     strefy tętna, VDOT, tempo"), przestało być prawdą razem z usunięciem
     kalkulatorów z narzedzia.html i zawodnik.html. Zostaje wyłącznie test
     `tests/czas.test.js`.

     ⚠️ NIE KASUJĘ JEJ PRZY OKAZJI — to osobna decyzja, a zachowanie „null bez
     dwukropka" jest właśnie tym, co wywróciło kalkulatory. Jeśli wracają, mają
     wrócić z dopełnieniem na blur (wzorzec `dopelnijPB`, którego pola PB używają
     i dzięki któremu nigdy na to nie zachorowały) — a nie z samą maską.

     `trim()` doszedł przy przenosinach — obie lokalne kopie go nie miały,
     więc czas wklejony ze spacją na końcu dawał NaN w cichym `parts.some(isNaN)`. */
  window._parseTimeToSecs = function(t){
    if (t == null) return null;
    const v = String(t).trim();
    if (!v || v.indexOf(":") === -1) return null;
    const parts = v.split(":").map(Number);
    if (parts.some(isNaN)) return null;
    if (parts.length === 3) return parts[0]*3600 + parts[1]*60 + parts[2];
    if (parts.length === 2) return parts[0]*60 + parts[1];
    return null;
  };

  /* Klucz dnia w dobie WARSZAWSKIEJ — odpowiednik
     `(logged_at at time zone 'Europe/Warsaw')::date` z dawnej community_km() (skasowanej 07.10.2026).
     Obie strony MUSZA dzielic te sama definicje doby, inaczej licznik
     i odznaki licza to samo wyzwanie w innych granicach.
     !! NIE `String(iso).slice(0,10)` — to doba UTC. Bieg o 00:51 czasu
        polskiego to 22:51 UTC dnia POPRZEDNIEGO, wiec wypadal poza oknem
        wyzwania. Zaobserwowane 15.08.2026 na logu Macka.
     !! NIE `new Date(iso)` + pola lokalne — to strefa PRZEGLADARKI. Dla kogos
        w Polsce wychodzi to samo, ale przy podrozy rozjezdza sie z licznikiem,
        ktory zawsze liczy po Warszawie.
     'sv' bo ta lokalizacja oddaje YYYY-MM-DD; ten sam trik jest juz uzyty
     przy sprawdzaniu okna licznika w zawodnik.html. */
  window._dzienWaw = function (iso) {
    /* !! WALIDACJA PRZED, nie try/catch PO: toLocaleDateString NIE RZUCA na
       zlej dacie — oddaje napis "Invalid Date", a `new Date(null)` to epoka,
       czyli "1970-01-01". Oba przeszlyby dalej jako prawdopodobnie wygladajacy
       klucz dnia i zatrulyby matematyke streaka. Wylapane testem. */
    const d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return String(iso || '').slice(0, 10);  // stare zachowanie
    try { return d.toLocaleDateString('sv', { timeZone: 'Europe/Warsaw' }); }
    catch (_) { return String(iso).slice(0, 10); }
  };

  /* Tydzień pn–nd zawierający chwilę `ts`, po kalendarzu Europe/Warsaw (08.10.2026) — { od, do } jako
     YYYY-MM-DD dla kolumn typu `date`. Dzień z _dzienWaw, potem arytmetyka na samej dacie w UTC
     (bez strefy przeglądarki i bez zmian czasu). Poniedziałek 00:30 w Polsce = niedziela 22:30 UTC →
     już NOWY tydzień; z `toISOString()` lokalnej północy wychodziła niedziela poprzedniego. */
  window._tydzienWaw = function (ts) {
    const dzien = window._dzienWaw(new Date(ts == null ? Date.now() : ts).toISOString());
    const p = dzien.split('-').map(Number);
    const u = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    const doPon = (u.getUTCDay() + 6) % 7;
    const f = (n) => new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10);
    return { od: f(-doPon), do: f(6 - doPon) };
  };

  // ── WALIDACJA PB (SSOT dla 5 sciezek zapisu athletes.pb_*) ─────────────────
  // !! MASKA NIE JEST KONTROLA. autoColonTime("99999") sklada "9:99:99",
  //    autoColonResult("56") zostawia "56" bez dwukropka — obie te wartosci
  //    siedzialy w produkcji i wymagaly migracji 14.08.2026 (10 z 102 wartosci).
  //    Czlowiek widzi dwukropki i zaklada, ze system go pilnuje. Nie pilnowal.
  // !! NAPRAWA JEST OBOK MASKI, NIE W NIEJ: autoColonTime ma 8 obcych
  //    konsumentow (l-time, calc-riegel-time, lm-time...), gdzie model
  //    "od prawej" jest poprawny. Zmiana maski zepsulaby tamte pola.
  window._PB_DYST = {
    5:       { gen:'5 km',        loc:'5 km',           rek:750,  przyklad:'22:00'   },
    10:      { gen:'10 km',       loc:'10 km',          rek:1560, przyklad:'45:30'   },
    21.0975: { gen:'półmaratonu', loc:'półmaratonie',   rek:3420, przyklad:'1:45:00' },
    42.195:  { gen:'maratonu',    loc:'maratonie',      rek:7200, przyklad:'3:45:00' }
  };
  window._PB_KSZTALT = /^\d{1,2}(:\d{1,2}){0,2}$/;

  // Dopelnienie na blur. TO NIE JEST ZGADYWANIE INTENCJI: wartosc dwuczlonowa
  // na HM/maratonie nie ma drugiego mozliwego odczytania. "2:04" jako 2 min 4 s
  // byloby szybsze od rekordu swiata o rzad wielkosci, wiec jedyny sensowny
  // odczyt to 2 godz. 04 min. Poprawka jest JAWNA — czlowiek widzi ja w swoim
  // polu, przed zapisem, i moze ja cofnac. Renderowi ani migracji nie wolno
  // zgadywac za czlowieka; polu wejsciowemu wolno mu podpowiedziec.
  window.dopelnijPB = function(txt, dyst){
    const v = String(txt||'').trim();
    if (!v || !window._PB_KSZTALT.test(v)) return v;   // czego nie rozumiemy, tego nie ruszamy
    const dlugi = dyst > 20, n = v.split(':').length;
    if (n === 1) return dlugi ? v + ':00:00' : v + ':00';
    if (n === 2 && dlugi) return v + ':00';
    return v;
  };

  // Zwraca {ok, sekundy, blad, ostrzezenie}. sekundy===null znaczy "wyczysc do NULL".
  // !! KOLEJNOSC SPRAWDZEN JEST ISTOTNA — ustalona testem na 102 wartosciach:
  //    zera PRZED dwukropkiem  -> inaczej "0" dostaje blad zamiast wyczyszczenia
  //    ksztalt PRZED dwukropkiem -> inaczej "abc" daje "czytamy jako abc sekund"
  /* ── ROK PRZY ŻYCIÓWCE ─────────────────────────────────────────────────────
     `athletes.pb_*_year` — `smallint`, sam rocznik.
     ⚠️ Rocznik NIE ODRÓŻNIA stycznia od grudnia. Do wyświetlania („PB z 2023")
        to wystarcza; do przyszłego pytania „czy dwa PB są z tego samego okresu
        formy" zostawia ±12 miesięcy niepewności. Odnotowane, nie do naprawy
        przy okazji. Patrz project_zaleglosc_pb_bez_dat_wykladnik_odrzucony.

     DLACZEGO OSOBNA FUNKCJA, A NIE ROZSZERZENIE `walidujPB`: walidujPB
     odpowiada na pytanie „czy ten czas jest sensowny na tym dystansie" i jest
     wołane m.in. z `onblur` przy każdym znaku. Rok ma inny cykl życia (może
     istnieć bez czasu w trakcie wypełniania) i inne reguły. Sklejenie ich
     znaczyłoby błąd na polu, którego człowiek jeszcze nie dotknął. */
  window.PB_ROK_OD = 1990;

  /** `rok` jak z <input type="number">. `pbTxt` — czas PB. */
  window.walidujRokPB = function (rok, pbTxt) {
    const pusty = rok === null || rok === undefined || String(rok).trim() === '';
    const maPB = !!(pbTxt && String(pbTxt).trim());
    if (pusty) return { ok: true, rok: null };          /* brak roku jest legalny */
    const txt = String(rok).trim();
    if (!/^\d{4}$/.test(txt)) return { ok: false, blad: 'Podaj rok, np. 2023' };
    const n = Number(txt);
    /* ⚠️ Rok z PRZYSZŁOŚCI. Bariery w bazie na to NIE MA i to jest świadome:
       `extract(year from current_date)` jest STABLE, a CHECK wymaga IMMUTABLE.
       To jedyne miejsce, które tego pilnuje. */
    const teraz = new Date().getFullYear();
    if (n > teraz) return { ok: false, blad: 'Rok z przyszłości' };
    if (n < window.PB_ROK_OD) return { ok: false, blad: 'Nie wcześniej niż ' + window.PB_ROK_OD };
    /* ⚠️ Rok bez życiówki to sierota: nic nie znaczy i nie da się go pokazać.
       Odrzucamy tutaj, nie w bazie — CHECK międzykolumnowy blokowałby legalną
       kolejność „najpierw rok, potem czas" przy edycji pola po polu. */
    if (!maPB) return { ok: false, blad: 'Najpierw wpisz życiówkę' };
    return { ok: true, rok: n };
  };

  /* WIEK REKORDU NA KARCIE — Z PROGIEM, NIE ZAWSZE.
     „PB z 2019" przy każdym wierszu to szum dla kogoś, kto wpisał życiówkę
     w zeszłym roku. Pokazujemy tylko wtedy, gdy wiek niesie informację:
       0–1 rok  -> nic          (rekord aktualny)
       2–3 lata -> „PB z 2023"  (fakt, bez oceny)
       4+ lat   -> „PB z 2019 — może być zawyżone"

     ⚠️ PRÓG 4 LAT: LICZBA WYBRANA Z ROZSĄDKU, NIE Z POMIARU.
        Zmierzone 16.08.2026: w bazie NIE MA ani jednej obserwacji rekordu
        starszego niż rok — najstarszy log ma datę 2025-07-13, czyli 1,1 roku.
        Rozkład wieku rekordów: 59 par w przedziale 0–1 rok, ZERO powyżej.
        Korelacja wiek↔rozjazd w tym, co mamy: r = −0,118 (czyli w pierwszym
        roku nic nie rośnie — to jedyne, co potwierdzone).
        DO ZWERYFIKOWANIA, GDY BĘDZIE 5+ OSÓB Z PB STARSZYM NIŻ 4 LATA.
        Dziś takich osób jest 0, a przy dzisiejszym tempie zbierania danych
        warunek spełni się najwcześniej około 2030.

     DLACZEGO MIMO TO WCHODZI, skoro modyfikator TSB i wykładnik indywidualny
     odrzuciliśmy: tamte ZMIENIAŁY LICZBĘ na podstawie zgadniętej wielkości.
     To nie twierdzi nic o wielkości i nie rusza żadnej prognozy — mówi „ta
     liczba opiera się na czymś sprzed pięciu lat", co jest odczytem z pola. */
  window.PB_WIEK_PROG_OSTRZEZENIA = 4;

  /** rok (smallint) -> { tekst, ostrzega } ; pusty tekst = nie pokazuj nic. */
  window.pbWiek = function (rok, terazRok) {
    const pusto = { tekst: '', ostrzega: false };
    if (rok === null || rok === undefined || rok === '') return pusto;
    const n = Number(rok);
    if (!Number.isFinite(n)) return pusto;
    const teraz = terazRok || new Date().getFullYear();
    const lata = teraz - n;
    if (lata < 0) return pusto;                    /* rok z przyszłości — nie zgadujemy */
    if (lata < 2) return pusto;                    /* 0–1 rok: rekord aktualny */
    if (lata < window.PB_WIEK_PROG_OSTRZEZENIA) return { tekst: 'PB z ' + n, ostrzega: false };
    return { tekst: 'PB z ' + n + ' — może być zawyżone', ostrzega: true };
  };

  window.walidujPB = function(txt, dyst){
    const v = String(txt||'').trim(), d = window._PB_DYST[dyst];
    if (!v) return { ok:true, sekundy:null };
    if (window._PB_KSZTALT.test(v) && !/[1-9]/.test(v)) return { ok:true, sekundy:null };
    if (!window._PB_KSZTALT.test(v))
      return { ok:false, blad:'Czas zapisz jako ' + (dyst>20 ? 'godziny:minuty:sekundy' : 'minuty:sekundy')
        + ' — same cyfry i dwukropki, np. „' + d.przyklad + '”.' };
    const cz = v.split(':').map(Number);
    if (cz.length === 1)
      return { ok:false, blad:'Podaj czas z dwukropkiem. Samo „' + v + '” czytamy jako ' + v
        + ' sekund — dla ' + d.gen + ' wpisz „' + window.dopelnijPB(v, dyst) + '”.' };
    const zle = cz.slice(1).findIndex(n => n >= 60);
    if (zle > -1)
      return { ok:false, blad:'Minuty i sekundy muszą być mniejsze niż 60, a masz tu „'
        + cz[zle+1] + '”. „' + v + '” nie jest czasem.' };
    const sek = cz.length === 3 ? cz[0]*3600 + cz[1]*60 + cz[2] : cz[0]*60 + cz[1];
    if (sek === 0) return { ok:true, sekundy:null };
    if (dyst > 20 && cz.length === 2)
      return { ok:false, blad:'Na ' + d.loc + ' podaj też sekundy: „' + v + ':00” to ' + cz[0]
        + ' godz. ' + cz[1] + ' min. Samo „' + v + '” znaczyłoby ' + cz[0] + ' min ' + cz[1] + ' s.' };
    if (sek < d.rek)
      return { ok:false, blad:'„' + v + '” na ' + d.loc + ' to szybciej niż rekord świata. '
        + 'Sprawdź, czy nie zamieniłeś minut z godzinami.' };
    const sKm = sek / dyst;
    if (sKm > 600)
      return { ok:true, sekundy:sek, ostrzezenie:'To tempo ' + window._secsToTime(Math.round(sKm))
        + '/km — wolniej niż 10:00/km. Jeśli tak było, zostaw.' };
    return { ok:true, sekundy:sek };
  };

  // ── UI helper: type pill renderer (anti-XSS) ──────────────────────
  // Renderuje pigułkę z typem treningu (kolor + ikonka SVG + tekst).
  // Używana w karcie loga, modal-u treningu, week-strip i kalendarzu.
  // Type escape'owany defensywnie — bo to user-input z athletes.training_type.
  function renderTypePill(type, opts) {
    if (!type) return '';
    opts = opts || {};
    const size = opts.size || 'md';
    const map = {
      'Spokojny':       {color:'#5090e0', icon:'<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9.5" x2="9.01" y2="9.5"/><line x1="15" y1="9.5" x2="15.01" y2="9.5"/>'},
      'Bieg spokojny':  {color:'#5090e0', icon:'<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9.5" x2="9.01" y2="9.5"/><line x1="15" y1="9.5" x2="15.01" y2="9.5"/>'},
      'Interwały':      {color:'#e8b840', icon:'<polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'},
      'Tempo':          {color:'#f06030', icon:'<circle cx="12" cy="13" r="8"/><polyline points="12 9 12 13 15 15"/><line x1="9" y1="3" x2="15" y2="3"/>'},
      'Wybieganie':     {color:'#3db870', icon:'<path d="M3 18 C 6 14, 9 10, 12 10 C 15 10, 18 14, 21 18"/><path d="M9 14 L 9 14.5"/><path d="M15 14 L 15 14.5"/>'},
      'Regeneracja':    {color:'#9a6fe8', icon:'<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'},
      'Wzmacniający':   {color:'#f0a830', icon:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'},
      'Spacer':         {color:'#7fa8d0', icon:'<circle cx="13" cy="4" r="2"/><path d="M13 7v5l-2 3v6"/><path d="M13 12l3 2v5"/><path d="M9 21l2-6"/>'},
      'Rower':          {color:'#5bbf8a', icon:'<circle cx="6" cy="17" r="4"/><circle cx="18" cy="17" r="4"/><path d="M6 17L10 8h5l3 9"/><path d="M10 8L8 5h3"/>'},
      'Pływanie':       {color:'#4aa8d8', icon:'<path d="M2 16c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0"/><path d="M2 20c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0"/><circle cx="16" cy="8" r="2"/><path d="M6 12l6-4 3 2"/>'},
      'Siłownia':       {color:'#d08a5b', icon:'<path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M3 9v6"/><path d="M21 9v6"/><path d="M6.5 12h11"/>'},
      'Zastępczy':      {color:'#888888', icon:'<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>'},
      'Start':          {color:'#3db870', icon:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>'},
      'Odpoczynek':     {color:'#888888', icon:'<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'},
    };
    const m = map[type] || {color:'#888888', icon:'<circle cx="12" cy="12" r="9"/>'};
    const padX = size==='sm' ? '5px 9px 5px 5px' : '6px 12px 6px 6px';
    const iconBoxSize = size==='sm' ? '18px' : '24px';
    const iconSize = size==='sm' ? '12' : '14';
    const fontSize = size==='sm' ? '9px' : '10px';
    const gap = size==='sm' ? '6px' : '8px';
    const radius = size==='sm' ? '6px' : '8px';
    return `<span style="display:inline-flex;align-items:center;gap:${gap};background:linear-gradient(90deg,#1a1a1a,#0d0d0d);border:1px solid ${m.color}88;border-radius:${radius};padding:${padX};box-shadow:0 0 8px ${m.color}26;color:#fff;font-family:'DM Sans',sans-serif;flex-shrink:0;">
      <span style="width:${iconBoxSize};height:${iconBoxSize};border-radius:5px;background:${m.color}2e;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
        <svg width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="${m.color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${m.icon}</svg>
      </span>
      <span style="font-size:${fontSize};letter-spacing:0.12em;text-transform:uppercase;font-weight:500;">${(window.escapeHtml||String)(type)}</span>
    </span>`;
  }
  window.renderTypePill = renderTypePill;

  // ── UI helper: AI report card renderer ────────────────────────────
  // Renderuje kartę raportu AI (klikalną → openAIReportModal).
  // opts.mode: 'verbose' (panel trenera — typ-meta, badge wysłany/opinia)
  //          | 'compact' (modal zawodnika — minimal) — default 'compact'.
  // opts.cardBg: override tła (default zależy od mode).
  // Wymaga: window.escapeHtml, openAIReportModal (handler w callerze).
  function renderAIReportCard(r, opts) {
    opts = opts || {};
    const isVerbose = opts.mode === 'verbose';
    const cardBg = opts.cardBg || (isVerbose ? 'rgba(255,255,255,0.03)' : 'var(--card2)');

    const date = new Date(r.generated_at).toLocaleDateString('pl-PL', {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});

    const priorityColors = {
      red:    { bg: 'rgba(224,80,80,0.15)', fg: '#e05050' },
      yellow: { bg: 'rgba(232,172,30,0.15)', fg: '#e8ac1e' },
      green:  { bg: 'rgba(61,184,112,0.15)', fg: '#3db870' }
    };
    const priorityText = isVerbose
      ? { red: '🚨 PILNE', yellow: '⚠ UWAGA', green: '✓ OK' }
      : { red: 'PILNE', yellow: 'UWAGA', green: 'OK' };
    const pc = priorityColors[r.priority] || priorityColors.green;
    const pt = priorityText[r.priority] || priorityText.green;
    const isUnread = !r.read_by_coach;

    let typeMeta = '', sentBadge = '', feedbackBadge = '';
    if (isVerbose) {
      const typeIcon  = r.report_type === 'daily' ? '📅' : r.report_type === 'weekly' ? '📊' : r.report_type === 'monthly' ? '📈' : '📄';
      const typeLabel = r.report_type === 'daily' ? 'Dzienny' : r.report_type === 'weekly' ? 'Tygodniowy' : r.report_type === 'monthly' ? 'Miesięczny' : 'Raport';
      typeMeta = '<span style="font-size:14px;">' + typeIcon + '</span>'
               + '<span style="font-size:10px;color:var(--muted);font-family:DM Sans,sans-serif;letter-spacing:0.05em;">' + typeLabel + '</span>';
      sentBadge = (r.visible_to_athlete && r.sent_at)
        ? '<span style="font-size:9px;padding:3px 8px;border-radius:6px;font-family:DM Sans,sans-serif;background:rgba(139,92,246,0.15);color:#a78bfa;letter-spacing:0.06em;">📤 WYSŁANY</span>'
        : '';
      feedbackBadge = (r.athlete_feedback || r.athlete_reaction)
        ? '<span style="font-size:9px;padding:3px 8px;border-radius:6px;font-family:DM Sans,sans-serif;background:rgba(232,86,30,0.15);color:#e8561e;letter-spacing:0.06em;font-weight:600;">💬 OPINIA</span>'
        : '';
    }

    const headerFlexWrap = isVerbose ? 'flex-wrap:wrap;' : '';

    return '<div onclick="openAIReportModal(\'' + r.id + '\')" style="background:' + cardBg + ';border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:8px;cursor:pointer;transition:border-color 0.15s;" onmouseover="this.style.borderColor=\'rgba(139,92,246,0.4)\'" onmouseout="this.style.borderColor=\'var(--border)\'">'
      + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;' + headerFlexWrap + '">'
        + typeMeta
        + '<span style="background:' + pc.bg + ';color:' + pc.fg + ';font-size:9px;padding:3px 8px;border-radius:6px;font-family:DM Sans,sans-serif;font-weight:600;letter-spacing:0.08em;">' + pt + '</span>'
        + sentBadge
        + feedbackBadge
        + (isUnread ? '<span style="width:6px;height:6px;border-radius:50%;background:var(--accent);"></span>' : '')
        + '<span style="font-size:10px;color:var(--muted);font-family:DM Sans,sans-serif;margin-left:auto;">' + date + '</span>'
      + '</div>'
      + '<div style="font-size:12px;color:var(--fg);line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + window.escapeHtml(r.summary || (r.report_type === 'daily' ? 'Raport dnia' : r.report_type === 'weekly' ? 'Raport tygodnia' : r.report_type === 'monthly' ? 'Raport miesiąca' : 'Raport')) + '</div>'
    + '</div>';
  }
  window.renderAIReportCard = renderAIReportCard;

  // ─── MESSAGE RENDERING (czat: tekst + obrazki + voice + GIF) ────────
  // Bezpiecznie renderuje treść wiadomości z czata.
  // Obsługuje: obrazki (stary i nowy format), voice messages, cofnięte wiadomości.
  // Pozostały tekst escapowany (anti-XSS).
  // Whitelist hostów media: Supabase, GitHub Pages, Tenor (media*.tenor.com), Giphy (media*.giphy.com).
  function _isSafeMediaUrl(url) {
    try {
      const u = new URL(url);
      if (u.protocol !== 'https:') return false;
      const h = u.hostname;
      return /^media\d*\.tenor\.com$/.test(h)
          || /^media\d*\.giphy\.com$/.test(h)
          || h === 'afqojgkaveykxbltxzwm.supabase.co'
          || (window.BM_SRODOWISKO === 'test' && !!window.SB_URL && h === new URL(window.SB_URL).hostname)   // magazyn projektu testowego — tylko na teście
          || h === 'radio.biegamy.run'   // utwory i okładki radia z m3 (window.RADIO)
          || h === 'filipjanczak1989-png.github.io';
    } catch {
      return false;
    }
  }
  function _renderImgTag(url) {
    const safe = window.escapeHtml(url);
    /* onclick z this.src zamiast adresu w kodzie: przeglądarka dekoduje encje przed parserem JS, więc apostrof w ścieżce z dozwolonego hosta wychodził z napisu */
    return '<img src="' + safe + '" style="max-width:100%;border-radius:8px;margin:2px 0;display:block;cursor:pointer;" onclick="window.open(this.src,\'_blank\')" />';
  }
  window.renderMessageBody = function(rawBody) {
    if (!rawBody) return '';
    const body = String(rawBody);

    // 1. Wiadomość cofnięta — NIE ufamy zapisanemu HTML. Recall nie ma żadnych
    //    zmiennych danych, więc zwracamy STAŁY bezpieczny HTML i ignorujemy
    //    cokolwiek było w body (defense: nawet '<span class="msg-recall"><img
    //    onerror=…></span>' renderuje się jako zwykłe "cofnięta"). [stored XSS fix #1]
    if (body.startsWith('<span class="msg-recall">') && body.endsWith('</span>')) {
      return '<span class="msg-recall">Wiadomość cofnięta</span>';
    }
    // 2. Voice message — NIE ufamy zapisanej strukturze. Parsujemy ŚCISŁYM regexem
    //    tylko PATH głosu + długość (int), walidujemy path przez _chatVoicePathValid
    //    i ODBUDOWUJEMY tag od zera z zahardkodowanym onclick + zwalidowanymi danymi.
    //    Wszystko inne w body (np. <img onerror=…>) jest odrzucane — naprawia też
    //    ewentualne już-zapisane payloady. [stored XSS fix #1]
    if (body.startsWith('<div class="voice-msg">')) {
      var _vm = body.match(/onclick="playVoice(?:Msg)?\(this,'([^']+)'\)"/);
      var _vpath = _vm && _vm[1];
      if (_vpath && window._chatVoicePathValid && window._chatVoicePathValid(_vpath)) {
        var _vd = body.match(/class="voice-duration">(\d{1,5})s</);
        var _dur = _vd ? _vd[1] : '';
        // _chatVoicePathValid gwarantuje brak ' " < > ( ) → _vpath bezpieczny w atrybucie i JS-stringu.
        // Dwa warianty stylu odbudowane 1:1 (coach=biały pasek, athlete=accent) — wygląd identyczny.
        if (body.indexOf('rgba(255,255,255') !== -1) {
          return '<div class="voice-msg"><button class="voice-play" onclick="playVoiceMsg(this,\'' + _vpath + '\')">▶️</button><div style="flex:1;height:3px;background:rgba(255,255,255,0.2);border-radius:2px;"><div style="height:3px;background:rgba(255,255,255,0.7);width:100%;border-radius:2px;"></div></div><span class="voice-duration">' + _dur + 's</span></div>';
        }
        return '<div class="voice-msg"><button class="voice-play" onclick="playVoice(this,\'' + _vpath + '\')">▶️</button><div style="flex:1;height:3px;background:var(--border);border-radius:2px;"><div style="height:3px;background:var(--accent);width:100%;border-radius:2px;"></div></div><span class="voice-duration">' + _dur + 's</span></div>';
      }
      // path nie przechodzi walidacji → potencjalnie spreparowane body → bezpieczny tekst
      return window.escapeHtml(body);
    }
    // 3. Stary format: [zdjęcie] <a href="URL">tekst</a>
    const oldImg = body.match(/\[zdjęcie\]\s*<a href="([^"]+)"[^>]*>[^<]*<\/a>/);
    if (oldImg) {
      const url = oldImg[1];
      const before = window.escapeHtml(body.slice(0, oldImg.index));
      const after = window.escapeHtml(body.slice(oldImg.index + oldImg[0].length));
      return before + (_isSafeMediaUrl(url) ? _renderImgTag(url) : '[zdjęcie: ' + window.escapeHtml(url) + ']') + after;
    }
    // 4. Nowy format: JEDEN LUB WIĘCEJ <img src="URL|PATH"> — DUAL MODE (W2 Step 2b).
    //    Walka po wszystkich <img> (fix: wcześniej tylko pierwszy). Tekst między/wokół escapowany.
    //    legacy https (whitelist) → render; PATH → data-sp placeholder (Step 2a observer hydratuje
    //    przez createSignedUrl); nieufny → tekst [zdjęcie: …].
    if (/<img\s+src="[^"]+"[^>]*\/?>/.test(body)) {
      const re = /<img\s+src="([^"]+)"[^>]*\/?>/g;
      let out = '', last = 0, m;
      while ((m = re.exec(body)) !== null) {
        out += window.escapeHtml(body.slice(last, m.index));
        const u = m[1];
        const attrs = window._spImgSrc(u); // https-safe → src="…"; PATH → data-sp+placeholder; nieufny → ''
        out += attrs
          ? '<img ' + attrs + ' style="max-width:100%;border-radius:8px;margin:2px 0;display:block;cursor:pointer;" onclick="window.open(this.src,\'_blank\')" />'
          : '[zdjęcie: ' + window.escapeHtml(u) + ']';
        last = m.index + m[0].length;
      }
      out += window.escapeHtml(body.slice(last));
      return out;
    }
    // 5. Zwykły tekst — wszystko escapujemy (anti-XSS)
    return window.escapeHtml(body);
  };

  // ─── SAFE URL FOR ATTRIBUTES (anti-XSS dla src/href) ────────────────
  // Zwraca URL gotowy do wstawienia jako wartość atrybutu src/href w HTML.
  // - Tylko HTTPS + tylko hosty z whitelist _isSafeMediaUrl
  //   (Supabase storage, GH Pages, media*.tenor.com, media*.giphy.com)
  // - Niezaufany/nieprawidłowy URL → '' (atrybut zostaje pusty, nie ładuje nic)
  // - Wynik jest escape'owany HTML — bezpiecznie wstawić jako `src="${safeUrlAttr(url)}"`
  //
  // Użycie:
  //   const safe = safeUrlAttr(l.attachment_url);
  //   safe ? '<img src="'+safe+'">' : '<span>nieufny URL</span>'
  //
  // UWAGA: dla URL-i wstawianych do JS w atrybucie (np. onclick="open('${url}',…)")
  // sam HTML-escape nie wystarczy — przeglądarka dekoduje encje przed parsowaniem JS.
  // Bezpieczny wzorzec to przekazanie URL przez data-attribute:
  //   `<button data-url="${safeUrlAttr(url)}" onclick="window.open(this.dataset.url,'_blank')">`
  window.safeUrlAttr = function(url) {
    if (!url || typeof url !== 'string') return '';
    if (!url.startsWith('https://')) return '';
    if (!_isSafeMediaUrl(url)) return '';
    return window.escapeHtml(url);
  };

  // ─── SAFE CSS URL (anti-XSS dla background-image:url('…')) ──
  // Wzorzec z nutrition.html (new URL + percent-encode znaków łamiących url()/style) plus
  // whitelist hostów jak safeUrlAttr, bo tło to zasób ładowany automatycznie. Tylko https.
  // Wynik do el.style.backgroundImage = "url('" + s + "')" albo do atrybutu style w szablonie.
  // Niezaufany/malformed → '' (wołający bierze zapasowy obraz).
  window.safeCssUrl = function(url) {
    if (!url || typeof url !== 'string') return '';
    let u;
    try { u = new URL(url); } catch (_) { return ''; }
    if (u.protocol !== 'https:' || !_isSafeMediaUrl(u.href)) return '';
    /* encodeURIComponent zostawia ' ( ) bez zmian — apostrof zamykał url('…') w atrybucie style; kody wpisane wprost (runda 2, 12.11.2026) */
    return u.href.replace(/['"()\\<>]/g, (c) => ({ "'": '%27', '"': '%22', '(': '%28', ')': '%29', '\\': '%5C', '<': '%3C', '>': '%3E' })[c]);
  };

  // ─── SAFE EXTERNAL HREF (anti-XSS dla <a href> do linków zewnętrznych) ──
  // Zwraca URL gotowy do wstawienia jako wartość atrybutu href w <a>.
  // - Inny threat model niż safeUrlAttr: <a href> nie ładuje zasobu automatycznie,
  //   więc whitelist hostów NIE jest potrzebna (link do dowolnego HTTPS to normalne).
  // - Jedyny XSS-vector: protokoły executable (javascript:, data:, vbscript:) → odrzucone.
  // - Akceptuje https:// i http:// (każdy host); wynik escape'owany HTML.
  // - Niezaufany/malformed URL → '' (link będzie martwy zamiast wykonywać kod).
  //
  // Użycie:
  //   <a href="${safeExternalHref(l.strava_link)}" target="_blank" rel="noopener">↗ Strava</a>
  // opts.tylkoHttps (1.11.2026, XSS races.html): link z danych innych osób (zgłoszenia wyścigów, API imprez) — http: też
  // odpada, zostaje wyłącznie https:. Bez opts zachowanie jak dotąd (https i http).
  window.safeExternalHref = function(url, opts) {
    if (!url || typeof url !== 'string') return '';
    let s = url.trim();
    // Zawodnicy wklejają cały tekst "udostępnij" (np. z Garmina: "Sprawdź moją aktywność... https://connect.garmin.com/...").
    // Wyłuskaj prawdziwy URL z tekstu; gdy brak protokołu, a wygląda na domenę → dodaj https://.
    const m = s.match(/https?:\/\/\S+/i);
    if (m) {
      s = m[0].replace(/[.,;:)\]]+$/, ''); // utnij końcową interpunkcję sklejoną z URL
    } else if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s) && !s.startsWith('//')) {
      s = 'https://' + s;
    }
    try {
      const u = new URL(s);
      if (u.protocol !== 'https:' && (u.protocol !== 'http:' || (opts && opts.tylkoHttps))) return '';
      return window.escapeHtml(s);
    } catch { return ''; }
  };

  // ─── LOGGING: production silence ────────────────────────────────────
  // Na localhost/dev działa normalnie. Na produkcji log/warn/info/debug = no-op.
  // Error zostaje (chcesz widzieć błędy). Użycie: LOG.log(...) zamiast console.log
  const _isLocal = location.hostname === 'localhost'
                || location.hostname.startsWith('192.168.')
                || location.hostname.startsWith('127.')
                || location.hostname === '';
  window.LOG = _isLocal
    ? console
    : { log: function(){}, warn: function(){}, info: function(){}, debug: function(){}, error: console.error.bind(console) };

  // ─── UX: toast zamiast alert() ──────────────────────────────────────
  // Użycie: showToast('Zapisano') | showToast('Błąd!', 'error') | showToast('Uwaga', 'warn')
  // Typy: 'info' (default), 'success', 'error', 'warn'
  if (!document.getElementById('_biegamy_toast_styles')) {
    const _style = document.createElement('style');
    _style.id = '_biegamy_toast_styles';
    _style.textContent = '@keyframes _toastIn{from{opacity:0;transform:translateX(-50%) translateY(20px);}to{opacity:1;transform:translateX(-50%) translateY(0);}}@keyframes _toastOut{to{opacity:0;transform:translateX(-50%) translateY(20px);}}';
    if (document.head) document.head.appendChild(_style);
    else document.addEventListener('DOMContentLoaded', function(){ document.head.appendChild(_style); });
  }

  /* ── ETYKIETY ODZNAK ─────────────────────────────────────────────────────
     Klucze zostają angielskie w danych (122 + 110 wpisów w dwóch kopiach
     BADGES) — zmiana dotyczy WYŁĄCZNIE wyświetlania, więc zero migracji.
     Było w dwóch kopiach: zawodnik.html i odznaki.html.

     „Zwykła", nie „pospolita": pospolita jest pogardliwa wobec kogoś, kto
     właśnie ją dostał. „Wyczyn" zamiast „epicka" — słowo z języka biegaczy,
     nie z gry karcianej. „Legenda" krótsza i mocniejsza niż „legendarna",
     a pigułka ma letter-spacing 0.18em i uppercase. */
  window.RARITY_LABEL = { common: 'Zwykła', rare: 'Rzadka', epic: 'Wyczyn', legendary: 'Legenda' };

  /* !! MAPA TYLKO TAM, GDZIE KLUCZ JEST SPÓJNY, A ZŁA JEST SAMA NAZWA.
        Rozdwojony klucz poprawiamy W DANYCH, nie mapą.
        Konkretnie: `Społeczność` / `Społecznościowe` to był JEDEN pojęciowo
        klucz w dwóch pisowniach, a `cat` jest kluczem GRUPUJĄCYM galerię
        (`new Set(BADGES.map(b => b.cat))`). Mapa dałaby efekt gorszy niż
        rozdwojenie: dwie sekcje o IDENTYCZNYM tytule. Poprawione w danych.
        `Performance` ma jedną pisownię, niczego nie rozdwaja i siedzi w obu
        rozjechanych kopiach BADGES — tu mapa jest właściwa.
     !! „Tempo i moc", nie „Wydajność" (brzmi jak arkusz kalkulacyjny)
        i nie „Wyniki" (kolidowałoby z kategorią `Starty`). */
  window.KAT_LABEL = { 'Performance': 'Tempo i moc' };

  /* Alias krzyżyka nakładki PRS. Markup `onclick="PRSclose()"` stoi w DWÓCH
     stronach (zawodnik.html, kalendarz.html), a alias istniał wyłącznie
     w zawodnik.html — więc w kalendarzu krzyżyk nie zamykał nic.
     Zmierzone przed naprawą: 9 wystąpień „PRSclose is not defined" u 4 osób,
     na czterech różnych silnikach, przez trzy tygodnie, zanim ktokolwiek
     to zgłosił. Znalezione dopiero przez tools/przeglad-bledow.js — bo Safari
     i Chrome nazywają ten błąd inaczej i rozbijał się na dwie pozycje.
     !! SAM SILNIK PRS ZOSTAJE ZDUPLIKOWANY w obu stronach i te kopie już się
        rozjechały (33 linie, w tym LOGIKA doboru zestawu). Scalenie to osobna
        robota z ryzykiem wizualnym, nie część naprawy krzyżyka.
     Klasy pilnuje tests/handlery.test.js. */

  /* ══ SILNIK PRS — JEDNO ŹRÓDŁO ═══════════════════════════════════════════
     Nakładka „story" po zalogowaniu treningu. Do 18.08.2026 silnik istniał
     w DWÓCH kopiach (zawodnik.html + kalendarz.html), rozjechanych na 32 liniach.

     ⚠️ SCALONO NA WERSJI Z zawodnik.html I TO JEST WYBÓR ZMIERZONY, NIE GUST.
     Historia gita (daty autora):
        ee89203  26.04 12:54  PRS dodany do OBU plików
        5ed5bd2  27.04 12:55  oba — OSTATNIE dotknięcie kalendarza
        965e8d2  27.04 13:03  tylko zawodnik
        b0ec45c  27.04 20:57  tylko zawodnik, 380 linii
     Kalendarz przestał dostawać zmiany 27.04 po południu; zawodnik dostał
     jeszcze dwa commity. To nie były dwie równoprawne wersje, tylko jedna
     gałąź, która ucichła — dlatego bazą jest nowsza i nie ma tu żadnej
     hybrydy do złożenia.

     ⚠️ SPROSTOWANIE DO NOTATKI Z 15.08: różnice NIE dotyczyły „viewBox"
     ani „undefined" — takich zmian w tym diffie nie ma. Zmierzone różnice to:
       • dobór zestawu: dobowy (zawodnik) vs losowy (kalendarz)  ← JEDYNA logiczna
       • padding slajdu, układ bloku liczby, opóźnienie startu 150 vs 80 ms
       • z-index nakładki 99999 vs 9999
     Deterministyczny wybór zestawu był po stronie NOWSZEJ wersji, nie starszej.

     ⚠️ DOBÓR ZESTAWU JEST DOBOWY I TO JEST DECYZJA PRODUKTOWA, nie szczegół:
     ten sam zawodnik dwa razy tego samego dnia ma zobaczyć TĘ SAMĄ kartę.
     Losowanie przy każdym otwarciu (stara wersja z kalendarza) sprawiało, że
     zamknięcie i ponowne otwarcie podmieniało tło pod ręką. Pilnuje tego
     tests/prs-deterministyczny.test.js.

     Silnik nie dotyka DOM przy definicji — wszystkie odwołania są wewnątrz
     funkcji, więc bezpiecznie stoi w sb.js ładowanym przez każdą stronę.
     Markup nakładki i CSS zostają per strona (są w obu identyczne co do klas). */

  const PRS = (() => {
    const BASE = 'https://filipjanczak1989-png.github.io/biegamy-assets/prs/';
    const FINAL = BASE + 'prs_final.webp';
    const SETS = ['set1','set2','set3','set4','set5','set6','set7','set8'];
    const SLIDE_TYPES = ['dystans','tempo','czas'];

    // Piękne gradienty CSS dla każdego typu slajdu
    const SLIDE_STYLES = {
      dystans: { grad: 'linear-gradient(160deg,#0f0f0f 0%,#1a0a00 40%,#2d1000 100%)', accent: 'var(--accent)', icon: '⟶' },
      tempo:   { grad: 'linear-gradient(160deg,#080810 0%,#0a0a1a 40%,#101028 100%)', accent: '#5b8cff', icon: '⏱' },
      czas:    { grad: 'linear-gradient(160deg,#080f08 0%,#0a1a0a 40%,#0f280f 100%)', accent: '#3db870', icon: '◷' },
    };

    let _launchData = {}, slides = [], cur = 0;
    let barAnim = null, holdTimer = null, touchX = 0;

    function pickSet() {
      const seed = Math.floor(Date.now() / 86400000);
      return SETS[((seed * 1234567) >>> 0) % SETS.length];
    }

    function buildSlideHTML(type, value, label, bgUrl) {
      const st = SLIDE_STYLES[type] || SLIDE_STYLES.dystans;
      const parts = value.match(/^([\d:.,]+)\s*(.*)$/);
      const num   = parts ? parts[1] : value;
      const unit  = parts ? parts[2] : '';
      return `
        <div class="prs-s" style="background:#000;display:flex;flex-direction:column;padding:16px 16px 80px;" data-bg="${bgUrl||''}">
          <div class="prs-s-img" style="flex:1;min-height:0;position:relative;overflow:hidden;border-radius:16px;background:#111;">
            <div class="prs-s-fallback-grad" style="position:absolute;inset:0;background:${st.grad};z-index:0;transition:opacity 0.4s;border-radius:16px;"></div>
          </div>
          <div style="padding:14px 4px 0;display:flex;flex-direction:column;align-items:center;gap:2px;background:#000;">
            <div class="prs-s-num" style="color:${st.accent};">${num}</div>
            ${unit ? `<div class="prs-s-unit">${unit}</div>` : ''}
          </div>
          <div class="prs-s-bar-line" style="background:${st.accent};"></div>
        </div>`;
    }

  
    function buildFinalHTML() {
      return `
        <div class="prs-s prs-s-final" style="background:#000;display:flex;flex-direction:column;padding:16px 16px 80px;" data-bg="${FINAL}">
          <div class="prs-s-img" style="flex:1;min-height:0;position:relative;overflow:hidden;border-radius:16px;background:#111;">
            <div class="prs-s-fallback-grad" style="position:absolute;inset:0;background:linear-gradient(160deg,#0a0a0a,#1a0800);z-index:0;transition:opacity 0.4s;border-radius:16px;"></div>
          </div>
        </div>`;
    }

    function getSlides(data) {
      const dist = parseFloat(data && data.dist) || 0;
      const pace = (data && data.pace) || '';
      const time = (data && data.time) || '';
      const type = (data && data.type) || '';
      const result = [];
      const hasAnyData = dist > 0 || pace || time;
      if (hasAnyData) {
        const s = pickSet();
        let displayTime = time;
        if (!displayTime && pace && dist > 0) {
          const [pm,ps] = pace.split(':').map(Number);
          if (!isNaN(pm) && !isNaN(ps)) {
            const tot = Math.round((pm*60+ps)*dist);
            const th=Math.floor(tot/3600), tm=Math.floor((tot%3600)/60), ts=tot%60;
            displayTime = th>0 ? `${th}:${String(tm).padStart(2,'0')}:${String(ts).padStart(2,'0')}` : `${String(tm).padStart(2,'0')}:${String(ts).padStart(2,'0')}`;
          }
        }
        if (dist > 0)    result.push({ type:'dystans', value: dist.toFixed(1)+' km',   label:'DYSTANS',        bg: BASE+`prs_${s}_dystans.webp` });
        if (pace)        result.push({ type:'tempo',   value: pace+' /km',              label:'ŚREDNIE TEMPO',  bg: BASE+`prs_${s}_tempo.webp`   });
        if (displayTime) result.push({ type:'czas',    value: displayTime,              label:'CZAS TRENINGU',  bg: BASE+`prs_${s}_czas.webp`    });
      }
      result.push({ type:'final', value:'', label:'', bg: FINAL });
      return result;
    }

    function renderSlides() {
      const container = document.getElementById('prs-slides-container');
      container.innerHTML = slides.map((s,i) => {
        if (s.type === 'final') return buildFinalHTML();
        return buildSlideHTML(s.type, s.value, s.label, s.bg);
      }).join('');
      // Ustaw grafikę od razu jako background .prs-s-img; img.onload dla fade efektu
      container.querySelectorAll('.prs-s[data-bg]').forEach(el => {
        const bgUrl = el.getAttribute('data-bg');
        if (!bgUrl) return;
        const imgEl = el.querySelector('.prs-s-img');
        if (!imgEl) return;
        // Ustaw od razu — nie czekaj na onload (rozwiązuje problem z cachem)
        imgEl.style.backgroundImage = `url('${bgUrl}')`;
        imgEl.style.backgroundSize = 'cover';
        imgEl.style.backgroundPosition = 'center top';
        // Fade out gradient gdy obraz załadowany
        const img = new Image();
        img.onload = () => {
          const fg = imgEl.querySelector('.prs-s-fallback-grad');
          if (fg) fg.style.opacity = '0';
        };
        img.onerror = () => {};
        img.src = bgUrl;
      });
    }

    function buildBars() {
      document.getElementById('prs-bars').innerHTML = slides.map(()=>`<div class="prs-bar-wrap"><div class="prs-bar-fill"></div></div>`).join('');
    }

    function animBar(idx, duration, cb) {
      clearInterval(barAnim);
      const fills = document.querySelectorAll('#prs-bars .prs-bar-fill');
      fills.forEach((f,i) => { f.style.width = i < idx ? '100%' : '0%'; });
      const fill = fills[idx];
      if (!fill) return;
      const step = 100 / (duration / 50);
      barAnim = setInterval(() => {
        const w = parseFloat(fill.style.width||0) + step;
        fill.style.width = Math.min(w,100) + '%';
        if (w >= 100) { clearInterval(barAnim); if (cb) cb(); }
      }, 50);
    }

    function show(idx) {
      if (idx >= slides.length) { close(); return; }
      cur = idx;
      const allSlides = document.querySelectorAll('#prs-slides-container .prs-s');
      allSlides.forEach((el,i) => {
        el.style.opacity = i === idx ? '0' : '0';
        el.style.display = i === idx ? 'flex' : 'none';
      });
      const current = allSlides[idx];
      if (!current) return;
      current.style.display = 'flex';
      requestAnimationFrame(() => {
        requestAnimationFrame(() => { current.style.opacity = '1'; });
      });
      if (slides[idx].type === 'final') confetti();
      const dur = slides[idx].type === 'final' ? 3500 : 3000;
      animBar(idx, dur, () => show(idx + 1));
    }

    function confetti() {
      const canvas = document.getElementById('prs-confetti');
      const W = canvas.width = window.innerWidth;
      const H = canvas.height = window.innerHeight;
      const ctx = canvas.getContext('2d');
      const colors = ['var(--accent)','#ff8c42','#ffffff','#ffd700','#ff4444','#3db870','#5b8cff'];
      const particles = Array.from({length:130},()=>({
        x:Math.random()*W, y:-20,
        vx:(Math.random()-0.5)*5, vy:Math.random()*5+2,
        w:Math.random()*12+4, h:Math.random()*7+3,
        color:colors[Math.floor(Math.random()*colors.length)],
        rot:Math.random()*360, rv:(Math.random()-0.5)*9,
      }));
      let frame;
      (function draw() {
        ctx.clearRect(0,0,W,H);
        particles.forEach(p=>{
          p.x+=p.vx; p.y+=p.vy; p.rot+=p.rv;
          ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot*Math.PI/180);
          ctx.fillStyle=p.color; ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h); ctx.restore();
        });
        if (particles.some(p=>p.y<H)) frame=requestAnimationFrame(draw);
        else ctx.clearRect(0,0,W,H);
      })();
      setTimeout(()=>{ cancelAnimationFrame(frame); ctx.clearRect(0,0,W,H); }, 4000);
    }

    function open(data) {
      // Reset — wyczyść poprzednią sesję PRS całkowicie
      clearInterval(barAnim);
      barAnim = null;
      cur = 0;
      slides = [];
      const prevCont = document.getElementById('prs-slides-container');
      if (prevCont) prevCont.innerHTML = '';
      const prevBars = document.getElementById('prs-bars');
      if (prevBars) prevBars.innerHTML = '';

      _launchData = data || {};
      slides = getSlides(_launchData);
      const ov = document.getElementById('prs-overlay');
      ov.style.display = 'flex';
      document.body.style.overflow = 'hidden';
      const nav = document.getElementById('nav-mount');
      if (nav) nav.style.display = 'none';
      renderSlides();
      buildBars();
      setTimeout(() => show(0), 150);
      ov.ontouchstart = e => { touchX = e.touches[0].clientX; holdTimer = setTimeout(()=>{ clearInterval(barAnim); }, 200); };
      ov.ontouchend = e => {
        clearTimeout(holdTimer);
        const dx = e.changedTouches[0].clientX - touchX;
        if (Math.abs(dx) < 30) { e.clientX > window.innerWidth/2 ? next() : prev(); }
        else { animBar(cur, 3000, ()=>show(cur+1)); }
      };
      ov.onclick = e => { if (e.target.closest('button')) return; e.clientX > window.innerWidth/2 ? next() : prev(); };
    }

    function close() {
      clearInterval(barAnim);
      barAnim = null;
      const ov = document.getElementById('prs-overlay');
      ov.style.opacity = '0';
      setTimeout(() => {
        ov.style.display = 'none';
        ov.style.opacity = '1';
        document.body.style.overflow = '';
        document.getElementById('prs-slides-container').innerHTML = '';
        const nav = document.getElementById('nav-mount');
        if (nav) nav.style.display = '';
      }, 300);
    }

    function next() { clearInterval(barAnim); show(cur+1); }
    function prev() { clearInterval(barAnim); show(Math.max(0,cur-1)); }

    return { launch: open, close };
  })();
  window.PRS = PRS;

  window.PRSclose = function () { if (window.PRS) window.PRS.close(); };

  /* blizna-594c: znaczki tekstowe (✓ ✕ → ← › ‹ ↗ ▾ ▴ ↑ ↓) w tekście interfejsu na ikony .ik; reszta zostaje tekstem (węzły tekstowe, bez innerHTML),
     więc ten sam sposób jest bezpieczny dla komunikatów ze zmiennymi. Treści wpisane przez ludzi tędy nie przechodzą. */
  var IKONY_ZNACZKI = { '✓': 'ok', '✔': 'ok', '✕': 'zamknij', '✖': 'zamknij', '→': 'strzalka', '←': 'strzalka-lewo', '›': 'prawo', '‹': 'lewo', '↗': 'trend-gora', '↘': 'trend-dol', '▾': 'dol', '▴': 'gora', '↑': 'strzalka-gora', '↓': 'strzalka-dol' };
  window.ikonyWTekscie = function(el, tekst) {
    if (!el) return el;
    el.textContent = '';
    if (!document.querySelector('link[href*="styl-biegamy.css"]')) { el.textContent = String(tekst == null ? '' : tekst); return el; }   /* strona bez zestawu ikon: zostaje tekst */
    String(tekst == null ? '' : tekst).split(/([✓✔✕✖→←›‹↗↘▾▴↑↓])/).forEach(function(cz) {
      if (!cz) return;
      if (IKONY_ZNACZKI[cz]) { var s = document.createElement('span'); s.className = 'ik ik-' + IKONY_ZNACZKI[cz]; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); }
      else el.appendChild(document.createTextNode(cz));
    });
    return el;
  };

  window.showToast = function(msg, type) {
    type = type || 'info';
    const colors = {
      success: 'rgba(61,184,112,0.95)',
      error:   'rgba(232,86,30,0.95)',
      info:    'rgba(91,140,255,0.95)',
      warn:    'rgba(232,184,64,0.95)'
    };
    /* 23.11 (blizna-346): nad dolnym paskiem, gdy na stronie jest WIDOCZNY .bottom-nav — 116 px + safe area jak w Wynikach (pasek ~89 px,
       kółko logo „Log” wystaje nad niego ~3 px, a jego poświata — cień 20 px — sięga wyżej; przy 100 px toast jej dotykał). Strona bez paska
       albo z ukrytym paskiem: jak dotąd 24 px. Sprawdzane przy każdym toaście. */
    let dol = '24px';
    try { if (Array.prototype.some.call(document.querySelectorAll('.bottom-nav'), function(n){ return n.getClientRects().length > 0; })) dol = 'calc(116px + env(safe-area-inset-bottom, 0px))'; } catch(e) {}
    const t = document.createElement('div');
    t.style.cssText =
      'position:fixed;bottom:' + dol + ';left:50%;transform:translateX(-50%);' +
      'background:' + (colors[type] || colors.info) + ';color:#fff;' +
      'padding:12px 20px;border-radius:12px;font-family:\'DM Sans\',sans-serif;' +
      'font-size:14px;font-weight:500;z-index:99999;' +
      'box-shadow:0 8px 24px rgba(0,0,0,0.3);' +
      'animation:_toastIn 0.3s ease-out;max-width:90vw;text-align:center;' +
      'pointer-events:none;';
    window.ikonyWTekscie(t, msg);
    document.body.appendChild(t);
    setTimeout(function() {
      t.style.animation = '_toastOut 0.3s ease-in forwards';
      setTimeout(function() { try { t.remove(); } catch(e){} }, 300);
    }, 2500);
  };

  // ═══════════════════════════════════════════════════════════════
  // 🔄 SERVICE WORKER — rejestracja + pasek nowej wersji (SSOT dla 6 stron)
  // ═══════════════════════════════════════════════════════════════
  //
  // !! BYLO: bajt-identyczny blok (md5 1a80a10c22) w index/kalendarz/profil/
  //    trener/wyzwania/zawodnik, a w nim `controllerchange -> location.reload()`
  //    BEZ WARUNKU I BEZ PYTANIA. Kazdy deploy przeladowywal wszystkim otwarta
  //    karte w ciagu <= 60 s, w losowym momencie interakcji. 14.08.2026 bylo
  //    11 auto-bumpow = do 11 resetow u kazdego, kto mial aplikacje otwarta.
  //    Maciek zglosil to jako "ekran miga i wraca do stanu poczatkowego".
  //
  // !! DLACZEGO PASEK, A NIE "NIE ROBIMY NIC": bez paska czlowiek NIE WIE,
  //    ze siedzi na starej wersji. To ma znaczenie przy zglaszaniu bledow —
  //    chcemy wiedziec, czy patrzy na kod sprzed trzech deployow, czy na
  //    biezacy. Pasek daje mu sprawczosc zamiast zaskoczenia, a to byla
  //    cala skarga.
  //
  // !! skipWaiting()/clients.claim() w sw.js ZOSTAJA. Bez nich przycisk
  //    "Odswiez" nic by nie dal: nowy SW czeka, dopoki zyje kontrolowany
  //    klient, a przeladowanie klienta go nie zwalnia. Musielibysmy odbudowac
  //    postMessage + controllerchange, czyli dokladnie to, co likwidujemy.
  //
  // !! showToast SIE NIE NADAJE: ma pointer-events:none (nie da sie kliknac),
  //    znika po 2,5 s, a w trener.html i profil.html jest przeslonity wlasnymi
  //    implementacjami. Dlatego pasek jest samodzielny.
  window.bmPasekNowejWersji = function () {
    if (document.getElementById('bm-nowa-wersja')) return;      // tylko raz na zycie strony
    var p = document.createElement('div');
    p.id = 'bm-nowa-wersja';
    // !! POZYCJA: DOL, NAD NAWIGACJA — nie gora. Gora jest zajeta przez trwaly
    //    chrome, ktorego nie wolno zaslonic: w zawodnik.html .topbar ma dzwonek
    //    (#zawodnik-bell) i badge zegarka (#watch-badge-slot) w rzedzie
    //    zaczynajacym sie na y=54px, a profil.html ma naglowek i przycisk
    //    wstecz na `calc(env(safe-area-inset-top,0px) + 8px/12px)`.
    //    Zmierzone: tylko profil.html ma viewport-fit=cover, wiec tylko tam
    //    inset jest niezerowy — i akurat tam pasek na gorze siadalby wprost
    //    na przycisku wstecz.
    // !! 80px odstepu od dolu: .bottom-nav (theme.css) ma ok. 66px wysokosci
    //    + env(safe-area-inset-bottom). 80 czysci ja z zapasem.
    // !! z-index 400, nie 300. Zmierzone maksima ponizej 400 na szesciu
    //    stronach: kalendarz 350, profil/trener/zawodnik 300, wyzwania 100.
    //    400 przebija wszystkie, a zostaje o dwa rzedy wielkosci pod warstwa
    //    modali (9998-99999) — patrz [[reference_zindex_kanon]]: kanon
    //    200/250/300 dotyczy TYLKO chrome'u, modale siedza w tysiacach.
    // !! SWIADOMY KOMPROMIS: pasek moze nachodzic na dolny arkusz (.modal-bg
    //    ma z-index 100). Akceptujemy, bo pasek ma krzyzyk, a modal jest
    //    przejsciowy — i tak czy siak jest to mniej szkodliwe niz poprzednie
    //    zachowanie, ktore CALE zadanie kasowalo przeladowaniem.
    p.style.cssText =
      'position:fixed;bottom:calc(env(safe-area-inset-bottom,0px) + 80px);left:50%;' +
      'transform:translateX(-50%);z-index:400;display:flex;align-items:center;gap:10px;' +
      'background:rgba(20,15,30,0.96);border:1px solid rgba(255,255,255,0.14);' +
      'border-radius:12px;padding:9px 12px;font-family:\'DM Sans\',sans-serif;' +
      'font-size:13px;color:#f0ede8;box-shadow:0 8px 24px rgba(0,0,0,0.45);max-width:92vw;';
    var txt = document.createElement('span');
    txt.textContent = 'Nowa wersja aplikacji';
    var ok = document.createElement('button');
    ok.type = 'button'; ok.textContent = 'Odśwież';
    ok.style.cssText = 'background:var(--accent,#e8561e);color:#fff;border:none;border-radius:8px;' +
      'padding:6px 12px;font-family:\'DM Sans\',sans-serif;font-size:11px;cursor:pointer;flex-shrink:0;';
    ok.addEventListener('click', function () { window.location.reload(); });
    var x = document.createElement('button');
    x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'Zamknij');
    x.style.cssText = 'background:none;border:none;color:rgba(255,255,255,0.5);' +
      'font-size:15px;cursor:pointer;padding:0 2px;line-height:1;flex-shrink:0;';
    x.addEventListener('click', function () { p.remove(); });
    p.appendChild(txt); p.appendChild(ok); p.appendChild(x);
    document.body.appendChild(p);
  };

  /* ── POWRÓT Z TŁA DO STAREGO DOKUMENTU PO DEPLOYU (08.10.2026) ─────────────────────────────────
     Smoke Filipa po a3e546c: przez cały dzień „wejścia" były wznowieniami dokumentu z nocy — kod sprzed
     deployu żył dalej, a pasek „Nowa wersja" nie zdążył się pokazać (reg.update() chodzi co 60 s TYLKO
     przy widocznej stronie; w tle timery stoją). ROZSZERZENIE paska, ten sam sygnał wykrycia:
     przy powrocie (visibilitychange → visible / pageshow persisted), gdy
       (a) jest NOWSZY SW — reg.update() znalazł installing/waiting, pasek już go zgłosił, albo kontroler
           ma inną CACHE_VERSION niż ta, z którą strona wstała,
       (b) dokument żyje > 30 min,
       (c) jest sieć i (d) na stronie NIE MA niezapisanej treści w widocznym polu,
     — JEDNO przeładowanie w chwili powrotu, nigdy w trakcie używania. Inaczej: zwykłe odświeżenie danych
     (zawodnik/kalendarz) albo nic. Przy (d) zamiast przeładowania — pasek z przyciskiem, jak dotąd.
     `installing` też liczy się jako nowsza: od wersjonowania zasobów (ce2faf1) przeładowanie bierze z sieci
     spójną parę HTML+JS, nie musi czekać na koniec instalacji SW. Pętli nie ma: po przeładowaniu dokument
     ma < 30 min. */
  window._bmStartDokumentu = Date.now();
  window.BM_POWROT_PRZELADUJ_PO_MS = 30 * 60 * 1000;
  window.bmWersjaSW = function (sw) {
    return new Promise(function (ok) {
      try {
        if (!sw || typeof MessageChannel === 'undefined') return ok(null);
        var k = new MessageChannel();
        var t = setTimeout(function () { ok(null); }, 1500);
        k.port1.onmessage = function (e) { clearTimeout(t); ok(typeof e.data === 'string' ? e.data : null); };
        sw.postMessage({ type: 'BM_WERSJA' }, [k.port2]);
      } catch (e) { ok(null); }
    });
  };
  /* Widoczne pole z treścią wpisaną przez człowieka (value ≠ defaultValue) — np. otwarty modal logu,
     gdy ktoś przełączył się do innej aplikacji, żeby przepisać dane. Przeładowanie by to skasowało. */
  window.bmNiezapisaneDane = function () {
    try {
      var pola = document.querySelectorAll('textarea, input:not([type]), input[type=text], input[type=number], input[type=search], input[type=email], input[type=tel], input[type=url], input[type=date], input[type=time]');
      for (var i = 0; i < pola.length; i++) {
        var el = pola[i];
        if (el.value !== el.defaultValue && el.getClientRects().length > 0) return true;
      }
    } catch (e) {}
    return false;
  };
  window.bmPowrotSprawdzWersje = async function () {
    try {
      if (!('serviceWorker' in navigator)) return false;
      if (navigator.onLine === false) return false;
      if (Date.now() - window._bmStartDokumentu < window.BM_POWROT_PRZELADUJ_PO_MS) return false;
      if (window._bmPrzeladowuje) return true;
      var reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return false;
      try { await Promise.race([reg.update(), new Promise(function (r) { setTimeout(r, 4000); })]); } catch (e) {}
      var nowsza = !!(reg.waiting || reg.installing || window._bmNowaWersja);
      if (!nowsza && window._bmWersjaStartu && navigator.serviceWorker.controller) {
        var v = await window.bmWersjaSW(navigator.serviceWorker.controller);
        nowsza = !!v && v !== window._bmWersjaStartu;
      }
      if (!nowsza) return false;
      if (window.bmNiezapisaneDane()) { window.bmPasekNowejWersji(); return false; }
      window._bmPrzeladowuje = true;
      window.location.reload();
      return true;
    } catch (e) { return false; }
  };

  window.bmRejestrujSW = function () {
    // Strony z własną obsługą powrotu (zawodnik, kalendarz) wołają bmPowrotSprawdzWersje same,
    // PRZED odświeżeniem danych — tu tylko pozostałe (index, profil, trener, wyzwania).
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && !window.bmPowrotWlasny) window.bmPowrotSprawdzWersje();
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted && !window.bmPowrotWlasny) window.bmPowrotSprawdzWersje(); });
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
        .then(function (reg) {
          var kontroler = navigator.serviceWorker.controller;
          if (kontroler) window.bmWersjaSW(kontroler).then(function (v) { if (!window._bmWersjaStartu) window._bmWersjaStartu = v; });
          reg.addEventListener('updatefound', function () {
            var nowy = reg.installing;
            if (!nowy) return;
            nowy.addEventListener('statechange', function () {
              // controller !== null znaczy, ze strona JUZ jest kontrolowana przez
              // starego SW, czyli to AKTUALIZACJA. Przy pierwszej instalacji
              // controller jest null i pasek sie nie pokazuje — nowy uzytkownik
              // nie ma po co widziec "nowa wersja" przy pierwszym wejsciu.
              if (nowy.state === 'installed' && navigator.serviceWorker.controller) {
                window._bmNowaWersja = true;          // sygnał dla bmPowrotSprawdzWersje (powrót z tła)
                window.bmPasekNowejWersji();          // ZAMIAST location.reload()
              }
            });
          });
          setInterval(function () {
            if (document.visibilityState === 'visible' && typeof reg.update === 'function') {
              // .catch() bo bez niego kazda nieudana aktualizacja szla jako
              // unhandledrejection do client_errors ("Failed to update a ServiceWorker").
              reg.update().catch(function (e) {
                console.warn('[PWA] update nieudany:', e && e.message);
              });
            }
          }, 60000);
        })
        .catch(function (err) { console.warn('[PWA] rejestracja SW nieudana:', err); });
    });
  };

  // ═══════════════════════════════════════════════════════════════
  // 🎨 MOTYWY — przełączanie tokenów (theme.css html[data-theme])
  // ═══════════════════════════════════════════════════════════════
  window.setTheme = function(name){
    try {
      if (name && name !== 'default') { document.documentElement.setAttribute('data-theme', name); localStorage.setItem('bm_theme', name); }
      else { document.documentElement.removeAttribute('data-theme'); localStorage.removeItem('bm_theme'); }
    } catch(e){}
  };
  window.getTheme = function(){ try { return localStorage.getItem('bm_theme') || 'default'; } catch(e){ return 'default'; } };
  (function(){ try { var t = localStorage.getItem('bm_theme'); if (t) document.documentElement.setAttribute('data-theme', t); } catch(e){} })();

  // ═══════════════════════════════════════════════════════════════
  // 📜 CYTATY MOTYWACYJNE — single source of truth
  // ═══════════════════════════════════════════════════════════════
  window.QUOTES_LIBRARY = [
    // Polscy raperzy
    { text: "Każdy dzień to nowa walka, każdy oddech nowa szansa.", author: "Quebonafide" },
    { text: "Dyscyplina przebije talent kiedy talent nie ma dyscypliny.", author: "Taco Hemingway" },
    { text: "Nie ma drogi na skróty do żadnego miejsca wartego dotarcia.", author: "Mata" },
    { text: "Robisz wynik wtedy gdy nikt nie patrzy.", author: "Pezet" },
    { text: "Jeden krok dalej niż wczoraj, to już jest progres.", author: "Białas" },
    { text: "Sercem się biegnie, nie nogami.", author: "Kortez" },
    { text: "Wstajesz, ścierasz krew z brwi i znowu w ring.", author: "Sokół" },
    { text: "Czasem trzeba przegrać żeby zrozumieć po co się walczy.", author: "Eldo" },

    // Polscy biegacze i trenerzy
    { text: "Bieg to medytacja w ruchu. Każdy krok to myśl uwolniona od ciężaru.", author: "Marcin Świerc" },
    { text: "Nie chodzi o to żeby być najszybszym, chodzi o to żeby się nie poddawać.", author: "Robert Korzeniowski" },
    { text: "Biegnij dla siebie, nie dla innych. To Twoja droga.", author: "Iwona Lewandowska" },
    { text: "Każdy maraton zaczyna się w głowie, nie w nogach.", author: "Henryk Szost" },
    { text: "Pasja bez dyscypliny to tylko marzenie.", author: "Anita Włodarczyk" },

    // Międzynarodowe legendy biegania
    { text: "No human is limited.", author: "Eliud Kipchoge" },
    { text: "Tylko dyscyplinowany umysł wygrywa w życiu.", author: "Eliud Kipchoge" },
    { text: "Bieganie to życie. Wszystko jest biegiem.", author: "Haile Gebrselassie" },
    { text: "Możesz biec dalej niż myślisz. Granice są w głowie.", author: "Mo Farah", tylkoGotowy: true },
    { text: "Powinieneś biec dla siebie, nie żeby kogoś pokonać.", author: "Steve Prefontaine" },
    /* ⚠️ BYŁ TU LANCE ARMSTRONG („Zrezygnowanie jest na zawsze. Ból jest
       tymczasowy."), zdjęty 21.08.2026. Powód NIE jest moralizatorski i nie
       dotyczy dopingu jako takiego: aplikacja TRENERSKA cytująca go o bólu
       i rezygnacji wysyła zły sygnał do społeczności biegowej, a każdy taki
       cytat trzeba potem tłumaczyć. Kryterium Filipa: autor ma nie wymagać
       tłumaczenia.
       ⚠️ Zátopek to jedyny inny sprawdzony pod tym kątem sportowiec z puli bez
       zastrzeżeń — oddał swoje olimpijskie złoto Ronowi Clarke'owi. Cytat
       zweryfikowany w sieci, nie przepisany z pamięci. */
    { text: "Jeśli chcesz pobiec — przebiegnij milę. Jeśli chcesz poznać inne życie — przebiegnij maraton.", author: "Emil Zátopek" },
    { text: "Góra to nie cel, góra to świątynia.", author: "Kilian Jornet" },
    { text: "Najgłębsza ciemność jest tuż przed świtem.", author: "Courtney Dauwalter" },
    { text: "Trzeba wierzyć w siebie kiedy nikt inny nie wierzy.", author: "Usain Bolt" },
    { text: "Marzenia bez pracy to halucynacje.", author: "Jakob Ingebrigtsen" },

    // Sportowe legendy
    { text: "Nigdy nie pozwól żeby strach przed porażką cię paraliżował.", author: "Michael Jordan" },
    { text: "Marzenia nie działają, jeśli ty nie pracujesz.", author: "Kobe Bryant" },
    { text: "Bądź sobą — wszyscy inni są zajęci.", author: "Oscar Wilde" },
    { text: "Niemożliwe to tylko duże słowo używane przez słabych.", author: "Muhammad Ali", tylkoGotowy: true },
    { text: "Każdy mistrz był kiedyś początkującym.", author: "Muhammad Ali" },
    { text: "Sukces to nie szczęście. To wstawanie o 5 rano gdy nikt nie patrzy.", author: "Cristiano Ronaldo" },
    { text: "Talent wygrywa mecze, ale praca zespołowa i inteligencja wygrywają mistrzostwa.", author: "Michael Jordan" },
    { text: "Jeśli się zatrzymasz, to skończysz. Jeśli pójdziesz dalej, jest szansa.", author: "Roger Federer", tylkoGotowy: true },

    // Filozofia stoicka i Wschód
    { text: "Przeszkoda jest drogą.", author: "Marek Aureliusz" },
    { text: "Masz władzę nad swoim umysłem, nie nad zewnętrznymi zdarzeniami. Zrozum to, a znajdziesz siłę.", author: "Marek Aureliusz" },
    { text: "Nie żądaj żeby rzeczy działy się tak jak chcesz. Chciej żeby się działy tak jak są.", author: "Epiktet" },
    { text: "Lepiej zwyciężyć siebie samego niż wygrać tysiąc bitw.", author: "Budda" },
    { text: "Tysiącletnia podróż zaczyna się od jednego kroku.", author: "Lao Tzu" },
    { text: "Walcz tylko z przeciwnikiem którego można pokonać.", author: "Sun Tzu" },

    // Trenerzy i myśliciele sportowi
    { text: "Wszystko jest treningiem.", author: "Bill Bowerman" },
    { text: "Mile run nie ma magii. Bieg ma magię.", author: "Arthur Lydiard" },
    { text: "Bądź jak woda.", author: "Bruce Lee" },
    { text: "Nie modlę się o lekkie życie, modlę się o siłę by znieść trudne.", author: "Bruce Lee" },
    { text: "Najwięksi nigdy nie idą sami. Mają wokół siebie ludzi którzy wiedzą jak ciężko jest.", author: "Vince Lombardi" },

    // Polskie klasyki
    { text: "Marzenia są jak dzieci — nawet gdy nas zmęczą, ich nie porzucisz.", author: "Stachura" },
    { text: "Człowiek jest kowalem swojego losu.", author: "Stare przysłowie" },
    { text: "Nie cofaj się. Idź. Tylko tym sposobem znajdziesz drogę.", author: "Wojaczek" },

    // Krótkie kopniaki
    { text: "Słabsza wersja Ciebie z wczoraj — to ona jest Twoim przeciwnikiem.", author: "Stara mądrość" },
    { text: "Wytrwałość bije talent w 9 przypadkach na 10.", author: "Stara mądrość" },
    { text: "Robisz to dla siebie. Nikt inny nie zrobi tego za Ciebie.", author: "Anonim" },
    { text: "Jutro będziesz wdzięczny za to co zrobiłeś dziś.", author: "Anonim" },
    { text: "Najtrudniej jest wyjść z domu. Reszta to formalność.", author: "Anonim" },
    { text: "Każdy bieg to nowy rozdział. Stare zostaw za sobą.", author: "Anonim" },
    { text: "Nie liczy się szybkość. Liczy się że biegniesz.", author: "Anonim" },
    { text: "Wstałeś — już wygrałeś z większością.", author: "Anonim" },
    { text: "Pierwsze 3 km kłamią. Prawdziwy bieg zaczyna się od 4-ego.", author: "Stara mądrość" },
    { text: "Trudno bo trudne. Łatwo by każdy mógł.", author: "Anonim" },
    { text: "Gorzej już nie będzie. Może być tylko lepiej.", author: "Anonim" }
  ];

  // Helper: 1 cytat per dzień (deterministyczny, seed = YYYYMMDD)
  /* ⚠️ CYTAT JEST CZĘŚCIĄ KOMUNIKATU APLIKACJI, NIE OZDOBĄ — zasada Filipa
     z 21.08.2026. Aplikacja, która na karcie gotowości radzi „zwolnij, przyjrzyj
     się regeneracji", a obok wyświetla „ból jest tymczasowy", mówi dwie sprzeczne
     rzeczy — i człowiek uwierzy w tę bardziej efektowną.
     ⚠️ KAŻDY NOWY CYTAT PRZECHODZI TO PYTANIE: co mówi komuś, kto właśnie dostał
     ostrzeżenie o przeciążeniu? Jeśli odpowiedź brzmi „dociśnij" — nie wchodzi
     albo dostaje `tylkoGotowy: true`.

     `tylkoGotowy` = cytat dobry przy świeżości, szkodliwy przy przeciążeniu.
     ⚠️ PULA JEST ADDYTYWNA, NIE ROZŁĄCZNA, i to jest wynik pomiaru, nie gust:
     warunkowych jest TRZY. Osobna rotacja dla „wysokiej gotowości" pokazywałaby
     te same trzy zdania w kółko — gorzej niż brak podziału. Dlatego przy wysokiej
     gotowości pula to 56 + 3 = 59, a nie 3.
     ⚠️ DOMYŚLNIE WYKLUCZAMY. Nieznana gotowość (a tak jest prawie zawsze na ekranie
     głównym, bo `_formaLast` liczy się dopiero na ekranie FORMA) ma dawać wariant
     BEZPIECZNY, nie odważny. */
  window.QUOTES_BEZPIECZNE = () => window.QUOTES_LIBRARY.filter(q => !q.tylkoGotowy);

  /* ⚠️ PRÓG 60, NIE 80 — decyzja Filipa z 21.08.2026, podjęta z pomiarem w ręku.
     Skala: `gotowosc = clamp(TSB + 50)` (sb.js, FORMA-PREMIUM-DIAL), więc
     60 ⟺ TSB +10 — okolica formy startowej, którą aplikacja sama nazywa
     „Świeży" (TSB +5) i „Wypoczęty" (TSB +15).
     Próg 80 ⟺ TSB +30, czyli POWYŻEJ granicy „over-rested" (+25): cytat
     o granicach w głowie byłby tam dopingiem do wyjścia z roztrenowania,
     a nie nagrodą za szczyt.
     Zmierzone na 90 dniach i 3549 osobodniach: próg 60 → 9,4% osobodni
     i 16 z 61 osób; próg 80 → 2,8% i 8 osób. */
  window.PROG_GOTOWOSCI_CYTATY = 60;

  /* Gotowość do wyboru puli cytatów. Zwraca 0–100 albo `undefined` = NIE WIADOMO.
     ⚠️ TRZY STANY, nie dwa — „nie wiadomo" musi dawać pulę BEZPIECZNĄ, bo cytat
     renderuje się na ekranie GŁÓWNYM (setTimeout 200 ms po wczytaniu), a forma
     liczy się dopiero po wejściu w zakładkę FORMA. Bez tego mechanizm milczałby
     zawsze — dokładnie ta klasa błędu, którą opisuje LEKCJE #14.
     ⚠️ BRAMKA ŚWIEŻOŚCI: wartość sprzed więcej niż doby jest odrzucana. TSB zmienia
     się codziennie; wczorajsza świeżość u kogoś, kto właśnie zrobił mocny akcent,
     to nieprawda — a ta nieprawda odblokowuje cytat „dociśnij". */
  window.gotowoscDoCytatu = function () {
    const zTsb = (t) => Math.max(0, Math.min(100, Math.round(t + 50)));
    if (window._formaLast && typeof window._formaLast.tsb === 'number') {
      return zTsb(window._formaLast.tsb);                 // policzone w TEJ sesji
    }
    try {
      const zap = JSON.parse(localStorage.getItem('bm_gotowosc') || 'null');
      if (!zap || typeof zap.g !== 'number' || !zap.d) return undefined;
      const dzis = window._dzienWaw(new Date().toISOString());
      const wczoraj = window._dzienWaw(new Date(Date.now() - 864e5).toISOString());
      if (zap.d !== dzis && zap.d !== wczoraj) return undefined;   // za stare
      return zap.g;
    } catch (_) { return undefined; }
  };

  /* `gotowosc` = 0–100 albo undefined. ⚠️ Napis 'wysoka' też przechodzi — stara
     sygnatura z 21.08, zostawiona świadomie, żeby czyjeś stare wywołanie nie
     zaczęło po cichu oddawać innej puli. */
  window._pulaCytatow = function (gotowosc) {
    const wysoka = (gotowosc === 'wysoka')
      || (typeof gotowosc === 'number' && gotowosc >= window.PROG_GOTOWOSCI_CYTATY);
    return wysoka ? window.QUOTES_LIBRARY : window.QUOTES_BEZPIECZNE();
  };

  window.getDailyQuote = function(offsetDays = 0, gotowosc) {
    const today = new Date();
    today.setDate(today.getDate() + offsetDays);
    const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    const pula = window._pulaCytatow(gotowosc);
    return pula[seed % pula.length];
  };

  // Helper: N deterministycznie zshuffle'owanych cytatów dnia (Mulberry32)
  window.getDailyQuoteSet = function(count = 5, gotowosc) {
    const today = new Date();
    const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
    let s = seed;
    const rand = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const arr = [...window._pulaCytatow(gotowosc)];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.slice(0, count);
  };


  // ═══════════════════════════════════════════════════════════════
  // 🏃 RUN TYPES — allowlist do SUM KM (single source)
  // Nie-bieg (zastępczy/wzmacniający/odpoczynek/nieznane) → wykluczone z km biegowych.
  // NIE dotyczy TRIMP/TSB — te liczą z czasu (formaTRIMP), zastępczy ma własny effort.
  // ⚠️ Nowy pill biegowy w przyszłości → dopisz tutaj, inaczej jego km znikną z sum.
  // ═══════════════════════════════════════════════════════════════
  window.RUN_TYPES = new Set([
    'spokojny', 'bieg spokojny', 'wybieganie', 'długi', 'tempo',
    'progresja', 'interwały', 'start', 'wyścig', 'regeneracja'
  ]);
  /* Który plan domknąć logiem (saveLog w zawodnik.html i — przez DRUGĄ KOPIĘ w
     _shared/domknij-plan.mjs — intervals-sync/webhook). Reguła: kandydaci = treningi
     TEGO dnia ze statusem ≠ done, `missed` odpada; jeden → on; kilku → jedyny tego
     samego typu co log; inaczej null (06.10.2026, paczka 2). Rozjazd kopii łapie
     tools/bramka-reguly.js część E na tych samych próbkach. */
  window.wybierzPlanDoDomkniecia = function(kandydaci, typLogu) {
    const k = (kandydaci || []).filter(r => r && r.status !== 'missed' && r.status !== 'excused');
    if (k.length === 1) return k[0];
    if (k.length > 1) {
      const typ = String(typLogu || '').trim();
      const tegoTypu = k.filter(r => String(r.type || '').trim() === typ);
      if (tegoTypu.length === 1) return tegoTypu[0];
    }
    return null;
  };
  window.isRunType = function(t) {
    return window.RUN_TYPES.has((t || '').toLowerCase().trim());
  };
  /* RODZAJ BIEGU do reguł odznak i wyzwań (blizna-436, 1.12.2026): 'spokojny' | 'tempo' | 'interwaly' | 'inny' | null (nie bieg).
     Jedno miejsce zamiast porównań === 'Spokojny' rozsianych po regułach: „Bieg spokojny” (typ z wpisu ręcznego, 307 wpisów)
     i „spokojny” małą literą nie liczyły się do „Mieszanego ognia”. Kopia dla funkcji Edge: _shared/reguly-treningow.mjs
     (zgodność obu kopii pilnuje blizna-436). */
  window.rodzajBiegu = function(t) {
    var n = String(t || '').toLowerCase().trim();
    if (!window.RUN_TYPES.has(n)) return null;
    if (n === 'spokojny' || n === 'bieg spokojny') return 'spokojny';
    if (n === 'tempo') return 'tempo';
    if (n === 'interwały') return 'interwaly';
    return 'inny';
  };

  /* ⚠️ KADENCJA: intervals.icu oddaje RPM JEDNEJ NOGI, nie kroki na minutę.
     Zmierzone na produkcji 24.08.2026 — biegi (`type='Run'`, n=274) mają
     medianę 82 przy zakresie 58–93. Biegowa kadencja to dwa razy tyle, więc
     mnożnik ×2 był już rozsypany po PIĘCIU miejscach w trzech plikach; tutaj
     jest jedno.

     ⚠️ ALE SAM MNOŻNIK NIE WYSTARCZY, bo to samo pole niesie przy innym sporcie
     inną wielkość. Zmierzone w bazie, wszystko realne wiersze:
       OpenWaterSwim  23–30   tempo ramion — pokazywało się jako „46 kroków/min"
       Siłownia        8–95   n=9, dolny kraniec to „16 kroków/min" pod stopą
       Spacer         do 145  → „290 kroków/min"
       rower           0 z 7 aktywności ma cokolwiek (brak czujnika)
     Nie-bieg nie dostaje więc przeliczenia, tylko `null`: liczby, której nie da
     się uczciwie nazwać krokami, nie pokazujemy wcale.

     ⚠️ ZERO ZNACZY „NIE ZMIERZONO", NIE „ZERO KROKÓW". W całej bazie nie ma ani
     jednego wiersza z `cadence = 0` — intervals pomija pole, gdy zegarek nie
     mierzy (14 z 347 rekordów szczegółów ma tam NULL). Traktujemy 0 jak brak,
     żeby jedna zmiana po ich stronie nie wyprodukowała nagle „0 kroków/min". */
  window.kadencjaSpm = function (cadence, typTreningu) {
    var c = Number(cadence);
    if (!isFinite(c) || c <= 0) return null;
    if (!window.isRunType(typTreningu)) return null;
    var spm = Math.round(c * 2);
    /* Druga linia obrony, gdyby typ był wpisany błędnie: realne biegi mieszczą
       się w 116–186 spm. Zakres jest celowo szerszy, żeby nie zjadł prawdy. */
    if (spm < 100 || spm > 240) return null;
    return spm;
  };

  // Cel kcal = TDEE (maintenance, liczony triggerem DB calc_bmr_tdee) + korekta celu. Single source dla ±300.
  window.GOAL_KCAL_ADJUST = { surplus: 300, maintain: 0 };
  /* blizna-566: cel „deficyt” zniknął (migracja 20261259); stary wiersz z deficytem liczy się jak utrzymanie i front nigdy nie wysyła tej wartości do bazy */
  window.normalizujCelZywieniowy = function(goal) { return goal === 'surplus' ? 'surplus' : 'maintain'; };
  window.computeTargetKcal = function(tdee, goal) {
    if (!tdee) return null;                                 // brak tdee → null: bez kompletnego profilu nie ma celu kalorii
    return tdee + (window.GOAL_KCAL_ADJUST[window.normalizujCelZywieniowy(goal)] || 0);
  };

  /* blizna-560: obrazki jedzenia w JEDNYM miejscu (były dwie kopie, w nutrition.html i kalendarz.html, które
     się rozjechały). Adres obrazka to dane obce: do pamięci strony trafia tylko adres, który przeszedł
     cssUrlJedzenia, a miejsce wstawienia sprawdza go drugi raz. */
  window.FOOD_IMG_COUNT = 55;
  window.FOOD_IMG_BASE = 'https://filipjanczak1989-png.github.io/biegamy-assets/';
  window._foodImageCache = window._foodImageCache || {};
  window.getFoodImageFromSeed = function(seed) {
    let hash = 0;
    const s = String(seed);
    for (let i = 0; i < s.length; i++) {
      hash = ((hash << 5) - hash) + s.charCodeAt(i);
      hash = hash & hash;
    }
    return window.FOOD_IMG_BASE + 'j' + (Math.abs(hash) % window.FOOD_IMG_COUNT + 1) + '.webp';
  };
  window.normalizeFoodName = function(name) {
    let s = String(name || '').toLowerCase().trim();
    const parenMatch = s.match(/^(produkt|produkty|item|food|napój|napoj|jedzenie|posiłek|posilek)\s*\(([^)]+)\)/i);
    if (parenMatch) s = parenMatch[2].toLowerCase().trim();
    else s = s.replace(/\([^)]*\)/g, '');
    return s.replace(/\d+\s*(g|kg|ml|l|szt)\.?/gi, '').replace(/\s+/g, ' ').trim().substring(0, 100);
  };
  /* Adres obrazka do CSS url('…'): tylko https/http i bez znaków, które wychodzą z url() albo z atrybutu style
     (encodeURIComponent zostawia apostrof i nawiasy bez zmian, więc kody wpisane wprost). */
  window.cssUrlJedzenia = function(u) {
    if (!u || typeof u !== 'string') return '';
    try { const x = new URL(u); if (x.protocol !== 'https:' && x.protocol !== 'http:') return ''; return x.href.replace(/['"()\\<>]/g, (c) => ({ "'": '%27', '"': '%22', '(': '%28', ')': '%29', '\\': '%5C', '<': '%3C', '>': '%3E' })[c]); } catch (_) { return ''; }
  };
  window.getFoodImageSync = function(name) {
    const key = window.normalizeFoodName(name);
    return window._foodImageCache[key] || window.getFoodImageFromSeed(key || 'default');
  };
  window.getFoodImageForName = async function(name) {
    const key = window.normalizeFoodName(name);
    if (!key) return window.getFoodImageFromSeed('default_' + name);
    if (window._foodImageCache[key]) return window._foodImageCache[key];
    try {
      const { data: { session } } = await window.sb.auth.getSession();
      if (session) {
        const r = await fetch(window.SB_FN_URL + '/food-image-fetch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token },
          body: JSON.stringify({ name: key })
        });
        if (!r.ok) throw new Error('food-image-fetch HTTP ' + r.status);
        const result = await r.json();
        const url = window.cssUrlJedzenia(result && (result.thumb || result.url));
        if (url) { window._foodImageCache[key] = url; return url; }
      }
    } catch (e) {
      console.warn('food-image-fetch failed:', e);
    }
    const fallback = window.getFoodImageFromSeed(key);
    window._foodImageCache[key] = fallback;
    return fallback;
  };
  window.prefetchFoodImages = async function(names) {
    const unique = [...new Set((names || []).map(window.normalizeFoodName).filter(n => n && !window._foodImageCache[n]))];
    const BATCH = 4;
    for (let i = 0; i < unique.length; i += BATCH) {
      await Promise.all(unique.slice(i, i + BATCH).map(n => window.getFoodImageForName(n).catch(() => {})));
    }
  };

  // Losowe tło oddechowe (20 grafik breath-bg-1..20.webp w biegamy-assets) + ciemny veil dla czytelności
  // białego tekstu na jasnych grafikach. Zwraca string do element.style.backgroundImage (veil NA WIERZCHU, foto pod).
  window.randomBreathBg = function(alphaTop, alphaBot) {
    const n = 1 + Math.floor(Math.random() * 20);
    return 'linear-gradient(180deg, rgba(7,5,12,' + alphaTop + '), rgba(7,5,12,' + alphaBot + ')), ' +
           'url(https://filipjanczak1989-png.github.io/biegamy-assets/breath-bg-' + n + '.webp)';
  };

  // Heurystyka „to trening wzmacniający" — typ == Wzmacniający LUB słowa-klucze w opisie.
  // Drille trenera (sil*) mają type='Regeneracja' + opis siłowy → dlatego też skan opisu.
  // Używane do deep-linku planu → sekcja ĆWICZENIA (zawodnik.html?tab=cwiczenia).
  window.looksLikeStrength = function(type, desc) {
    if ((type || '').toLowerCase().trim() === 'wzmacniający') return true;
    return /przysiad|wykrok|plank|deska|mostek|glute|dead.?bug|martw|brzuszk|\bcore\b|wzmacniaj|jaskół|łydk|pompk|bird.?dog|side.?plank|stabiliz/.test((desc || '').toLowerCase());
  };

  // Smart-match opisu planu → id programu ĆWICZENIA (lub null = brak pewnego dopasowania → lista).
  // Kolejność = priorytet (specyficzne przed ogólnymi). Ids: rozgrzewka/core/nogi/stabilizacja/pelny.
  window.matchProgram = function(desc) {
    const d = (desc || '').toLowerCase();
    if (/rozgrzew|przed startem|przed biegiem|aktywac/.test(d)) return 'rozgrzewka';
    if (/\bcore\b|brzuch|plank|deska|dead.?bug|martw/.test(d)) return 'core';
    if (/stabiliz|równowag|rownowag|jaskół|jaskol|balans|bird.?dog/.test(d)) return 'stabilizacja';
    if (/nóg|\bnog|łydk|lydk|przysiad|wykrok|calf|wspięci|wspieci/.test(d)) return 'nogi';
    return null;
  };

  // Detekcja treningu oddechowego (desc-only — brak typu „Oddechowy"; drille trenera odd* = Regeneracja+opis).
  window.looksLikeBreath = function(type, desc) {
    return /oddech|4-7-8|478|box breathing|wim hof|przeponow|hiperwentyl|breathing|kwadrat.*oddech|wstrzym.*oddech/.test((desc || '').toLowerCase());
  };
  // Smart-match opisu → technika oddechowa (lub null = ogólny oddech → lista 3 technik). Klucze: 478/box/wim.
  window.matchBreath = function(desc) {
    const d = (desc || '').toLowerCase();
    if (/4-7-8|478|4 7 8/.test(d)) return '478';
    if (/\bbox\b|box breathing|kwadrat/.test(d)) return 'box';
    if (/wim hof|wim|retencj|hiperwentyl|lodow/.test(d)) return 'wim';
    return null;
  };
  // Parse jawnego ref-u z planu (trainings.exercise_ref) → {kind:'prog'|'breath', key} lub null.
  // Format namespaced: 'prog:core' / 'breath:478'. Ma PIERWSZEŃSTWO nad smart-matchem opisu.
  window.parseExerciseRef = function(ref) {
    if (!ref || typeof ref !== 'string' || ref.indexOf(':') < 0) return null;
    const i = ref.indexOf(':'), kind = ref.slice(0, i), key = ref.slice(i + 1);
    if ((kind === 'prog' || kind === 'breath') && key) return { kind: kind, key: key };
    return null;
  };

  // RADIO BiegaMy — buildery URL (URL = slug + '.' + media_ext; okładka = cover_slug + '.webp', np. 'cover-park-wolnosci').
  // Od 24.11.2026 pliki z m3 (radio.biegamy.run, Caddy), nie z Supabase Storage: Cached Egress planu Free przekroczony.
  // Kubełek radio-audio zostaje jako ZAPAS: plik jeszcze nieskopiowany na m3 (nowy utwór z panelu trenera) albo m3 nie odpowiada
  // → radio.html przełącza ten jeden utwór na Supabase. Środowisko testowe zostaje przy własnym magazynie.
  const _radioZM3 = window.BM_SRODOWISKO !== 'test';
  const _radioSupabase = window.SB_URL + '/storage/v1/object/public/radio-audio/';
  window.RADIO = {
    MEDIA_BASE: _radioZM3 ? 'https://radio.biegamy.run/' : _radioSupabase,
    COVER_BASE: _radioZM3 ? 'https://radio.biegamy.run/' : _radioSupabase,
    ZAPAS_BASE: _radioSupabase,
    mediaUrl: function(t){ return (t && t.slug) ? (this.MEDIA_BASE + t.slug + '.' + (t.media_ext || 'mp4')) : ''; },
    mediaUrlZapas: function(t){ return (t && t.slug && this.ZAPAS_BASE !== this.MEDIA_BASE) ? (this.ZAPAS_BASE + t.slug + '.' + (t.media_ext || 'mp4')) : ''; },
    coverUrl: function(t){ return (t && t.cover_slug) ? (this.COVER_BASE + t.cover_slug + '.webp') : ''; },

    // UTWORY NA URZĄDZENIU: utwór słuchany ≥ 20 s pobieramy raz w całości (fetch z CORS, Caddy wpuszcza tylko https://biegamy.run)
    // do Cache API i odtąd gra z pamięci telefonu przez blob: URL — bez sieci, także offline i w tle.
    // NIE przez Service Worker: sw.js celowo przepuszcza media do sieci (tło iOS wymaga zasobu z obsługą Range); blob: URL ma ją
    // natywnie. Cache poza CACHE_VERSION (sw.js go nie kasuje przy deployu), limit jak przy filmach: najstarsze wpisy wylatują.
    CACHE: 'biegamy-radio-v1',
    LIMIT: 40,
    LIMIT_B: 250 * 1024 * 1024,
    zapisane: new Set(),
    _wToku: {},
    wczytajSpis: async function(){
      try {
        if (!('caches' in window)) return this.zapisane;
        const c = await caches.open(this.CACHE);
        const klucze = await c.keys();
        this.zapisane = new Set(klucze.map(function(r){ return r.url; }));
      } catch(e){}
      return this.zapisane;
    },
    zUrzadzenia: async function(url){
      try {
        if (!url || !('caches' in window)) return '';
        const c = await caches.open(this.CACHE);
        const r = await c.match(url);
        if (!r) { this.zapisane.delete(url); return ''; }
        const b = await r.blob();
        if (!b || !b.size) return '';
        return URL.createObjectURL(b);
      } catch(e){ return ''; }
    },
    zapiszNaUrzadzeniu: function(url){
      const self = this;
      if (!url || url.indexOf(self.MEDIA_BASE) !== 0 || self.MEDIA_BASE === self.ZAPAS_BASE || !('caches' in window)) return Promise.resolve(false);
      if (navigator.connection && navigator.connection.saveData) return Promise.resolve(false);
      if (self._wToku[url]) return self._wToku[url];
      const p = (async function(){
        try {
          const c = await caches.open(self.CACHE);
          if (await c.match(url)) { self.zapisane.add(url); return true; }
          const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
          if (!res || res.status !== 200) return false;
          const typ = (res.headers.get('content-type') || '').toLowerCase();
          if (typ.indexOf('audio/') !== 0) return false;
          const b = await res.blob();
          const dl = Number(res.headers.get('content-length')) || 0;
          if (!b.size || (dl && b.size !== dl)) return false;   // urwany plik nie wchodzi (blizna-44)
          await c.put(url, new Response(b, { status: 200, headers: { 'Content-Type': typ, 'Content-Length': String(b.size) } }));
          self.zapisane.add(url);
          await self._przytnij(c);
          return true;
        } catch(e){ return false; }
        finally { delete self._wToku[url]; }
      })().then(function(ok){ if (!ok) self.zglos('zapis'); return ok; });   // próba była i się nie udała (sieć, status, typ, urwany plik, brak miejsca)
      self._wToku[url] = p;
      return p;
    },
    // ZGŁOSZENIE (25.11.2026, blizna-355): do tego dnia przełączenia radia nie zostawiały śladu, więc nie było widać, czy gra z m3,
    // czy na koszt Supabase. Jeden wpis w client_errors, kind 'radio', a w treści SAM etap, który zawiódł:
    //   kopia = kopia na urządzeniu nie zagrała (dalej m3) · m3 = m3 nie odpowiada albo nie ma pliku (dalej zapas z Supabase)
    //   zapas = zapas też nie zagrał · zapis = nie udało się zapisać utworu na urządzeniu.
    // Bez adresu utworu, tytułu, sluga i ID: adres strony idzie bez parametrów (radio.html?utwor=<id> niosłoby ID utworu).
    // Każdy etap najwyżej RAZ na załadowanie strony: jedna awaria m3 nie daje wpisu na każdy utwór z kolejki.
    ETAPY: ['kopia', 'm3', 'zapas', 'zapis'],
    _zgloszone: {},
    zglos: function(etap){
      try {
        if (this.ETAPY.indexOf(etap) < 0 || this._zgloszone[etap]) return false;
        this._zgloszone[etap] = true;
        if (typeof window._logKlienta === 'function') window._logKlienta({ kind: 'radio', message: etap, url: location.pathname });
        return true;
      } catch(e){ return false; }
    },
    _przytnij: async function(c){
      const klucze = await c.keys();
      const rozmiary = await Promise.all(klucze.map(async function(k){
        const r = await c.match(k);
        return Number(r && r.headers.get('content-length')) || 0;
      }));
      let n = klucze.length, suma = rozmiary.reduce(function(a, b){ return a + b; }, 0);
      for (let i = 0; i < klucze.length && (n > this.LIMIT || suma > this.LIMIT_B); i++) {
        await c.delete(klucze[i]);
        this.zapisane.delete(klucze[i].url);
        n--; suma -= rozmiary[i];
      }
    },
    // Hit tygodnia — #N utworów z najwięcej odtworzeń w ostatnich 7 dniach (widok radio_top_weekly, security_invoker=false)
    weeklyTop: async function(limit){
      try {
        const { data, error } = await window.sb.from('radio_top_weekly').select('*').limit(limit || 1);
        if (error) return [];
        return data || [];
      } catch(e){ return []; }
    }
  };

  // ═══════════════════════════════════════════════════════════════════
  // window.TERMS — Brama Regulaminu (FAZA 2). Modal akceptacji dla kont BEZ
  // realnej zgody: terms_accepted_at IS NULL  LUB  == created_at (artefakt dawnego
  // DEFAULT now(), nie klik). check() woła się po inicie sesji (zawodnik.html initAuth).
  // Zapis przez RPC accept_terms() — SECURITY DEFINER, rusza TYLKO terms_accepted_at
  // dla auth.uid(); NIE polegamy na szerokiej policy athletes_update_own.
  // Modal blokujący: z-index 300 (próg swipe-guard, nad content/nav ≤210, pod toastami
  // 99999); brak wyjścia przez Esc/klik-tła; jeden przycisk „Akceptuję".
  // ═══════════════════════════════════════════════════════════════════
  window.TERMS = {
    // Artefakt dawnego DEFAULT now(): terms == created_at co do SEKUNDY. Realna zgoda
    // (RPC bierze now()) jest DUŻO późniejsza od created_at → nigdy false-positive.
    _toArtefakt: function(terms, created){
      if (!terms || !created) return false;
      var a = Date.parse(terms), b = Date.parse(created);
      if (isNaN(a) || isNaN(b)) return false;
      return Math.floor(a/1000) === Math.floor(b/1000);
    },

    // SELECT własnego wiersza; NULL lub artefakt → showModal(). Fire-and-forget,
    // self-swallow: błąd/brak wiersza NIE blokuje wejścia (brak wiersza = trener/nowy,
    // łapany przez inne ścieżki; nie chcemy fałszywie więzić usera na błędzie sieci).
    check: async function(){
      try {
        var sess = (await window.sb.auth.getSession()).data.session;
        var u = sess && sess.user;
        if (!u) return;
        var res = await window.sb.from('athletes')
          .select('terms_accepted_at, created_at').eq('user_id', u.id).maybeSingle();
        if (res.error || !res.data) return;
        if (!res.data.terms_accepted_at || this._toArtefakt(res.data.terms_accepted_at, res.data.created_at)) {
          this.showModal();
        }
      } catch(e){}
    },

    // Blokujący overlay. Idempotentny. Zero danych usera → tekst statyczny, bez escape.
    showModal: function(){
      if (document.getElementById('terms-gate')) return;
      var ov = document.createElement('div');
      ov.id = 'terms-gate';
      ov.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(0,0,0,0.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:22px;';
      ov.innerHTML =
        '<div role="dialog" aria-modal="true" aria-labelledby="terms-gate-title" style="max-width:420px;width:100%;background:var(--card2,#13131b);border:1px solid rgba(255,255,255,0.1);border-radius:18px;padding:26px 24px;box-shadow:0 20px 60px rgba(0,0,0,0.55);font-family:\'DM Sans\',sans-serif;">'
        +   '<div id="terms-gate-title" style="font-size:18px;font-weight:700;color:var(--fg,#f0ede8);margin-bottom:12px;">Zaktualizowaliśmy zasady</div>'
        +   '<div style="font-size:14px;line-height:1.55;color:var(--fg2,rgba(240,237,232,0.65));margin-bottom:20px;">Zaktualizowaliśmy zasady korzystania z BiegaMy. Aby kontynuować, zaakceptuj <a href="terms.html" target="_blank" rel="noopener" style="color:var(--accent,#e8561e);text-decoration:none;border-bottom:1px solid rgba(var(--accent-rgb,232,86,30),0.4);">regulamin</a> i <a href="privacy.html" target="_blank" rel="noopener" style="color:var(--accent,#e8561e);text-decoration:none;border-bottom:1px solid rgba(var(--accent-rgb,232,86,30),0.4);">politykę prywatności</a>.</div>'
        +   '<button id="terms-gate-ok" style="width:100%;background:linear-gradient(135deg,var(--accent,#e8561e),var(--accent2,#ff7040));color:#fff;border:none;border-radius:14px;padding:14px;font-family:\'DM Sans\',sans-serif;font-size:15px;font-weight:600;cursor:pointer;">Akceptuję</button>'
        + '</div>';
      document.body.appendChild(ov);

      // Esc nie zamyka; przechwyć w fazie capture, dopóki modal żyje.
      var keyGuard = function(e){ if (e.key === 'Escape' && document.getElementById('terms-gate')) { e.stopPropagation(); e.preventDefault(); } };
      document.addEventListener('keydown', keyGuard, true);

      var btn = ov.querySelector('#terms-gate-ok');
      btn.addEventListener('click', async function(){
        btn.disabled = true; btn.textContent = 'Zapisuję...';
        try {
          var r = await window.sb.rpc('accept_terms');
          if (r.error) { btn.disabled = false; btn.textContent = 'Akceptuję'; if (window.showToast) showToast('Nie udało się zapisać — spróbuj ponownie', 'warn'); return; }
          document.removeEventListener('keydown', keyGuard, true);
          ov.remove();
        } catch(e){ btn.disabled = false; btn.textContent = 'Akceptuję'; if (window.showToast) showToast('Nie udało się zapisać — spróbuj ponownie', 'warn'); }
      });
    }
  };

  // ═══════════════════════════════════════════════════════════════════
  /* ⚠️ JEDEN ADRES, NIE TRZY. Link do połączeń intervals.icu wchodzi w kilka
     miejsc (instrukcja, ekran po OAuth, sekcja w profilu). Wklejany osobno
     rozjedzie się tak samo jak nasze trzy różne listy marek zegarków.

     Ścieżka udokumentowana przez autora intervals.icu (David, 30.07.2026,
     forum.intervals.icu/t/api-access-to-intervals-icu/609/728): „you can now
     deep link to the /settings/connections page and display only the blocks for
     selected services", przykład `?services=polar,garmin`. Zbudowane wprost pod
     „prompting users to connect" — czyli nasz przypadek.

     ⚠️ BEZ `?services=` DO CZASU SPRAWDZENIA NAZW W PRZEGLĄDARCE. Potwierdzone
     są wyłącznie `polar` i `garmin` (z przykładu autora); `suunto`, `coros`
     i `wahoo` byłyby zgadywaniem. Gdyby nieznana nazwa dała stronę BEZ bloków,
     link byłby gorszy niż jego brak — a to jest dwie minuty testu na żywym
     koncie, nie rzecz do założenia.

     ⚠️ `curl` daje 200, ale to SPA: 200 znaczy „serwer oddał powłokę", nie
     „trasa po stronie klienta się rozwiązała". Ostateczne potwierdzenie wymaga
     otwarcia na ZALOGOWANYM koncie — ta sama pułapka co przy weryfikacji EF. */
  window.ICU_POLACZENIA_URL = 'https://intervals.icu/settings/connections';

  /* ══ window.MIASTO — SSOT wyboru miejsca treningu ═══════════════════════════
     Zastępuje `prompt()` w DWÓCH miejscach (profil.html:editCity,
     zawodnik.html:_weatherSetCity). Jeden moduł, nie dwie kopie — ten projekt
     ma już toast w sześciu kopiach i wie, jak to się kończy.

     ⚠️ `prompt()` BYŁ TU GŁÓWNYM PROBLEMEM, nie geokodowanie. W zainstalowanej
     PWA jest blokowany BEZ ŚLADU: człowiek klika „Wpisz miasto" i nie dzieje się
     nic. To najlepsze wyjaśnienie, czemu 39 z 61 kont nie ma miasta — dla części
     ludzi wpisanie go było fizycznie niemożliwe z ekranu, na którym widzą zachętę.

     ⚠️ PODPOWIEDZI SĄ KONIECZNE, NIE OZDOBNE — zmierzone na Open-Meteo 22.08.2026:
       „Środa Wielkopolska" → trafia        „Sroda Wielkopolska" → trafia
       „Gdańsk" → trafia                    „Gdansk"  → trafia
       „Łódź"  → trafia                     „Lodz"    → LODZA W KONGU I LODZANI W MALAWI
       „Kostrzyn" → DWA wyniki: wielkopolski i mazowiecki Kostrzyń
     Czyli: diakrytyki działają i NIE wymagamy nazw bez nich, ale brak diakrytyków
     bywa zawodny, a nazwy bywają niejednoznaczne. Wpisanie na ślepo i zapis
     pierwszego trafienia dałoby komuś pogodę z Konga. Dlatego człowiek WYBIERA
     z listy, a lista pokazuje REGION.

     ⚠️ ZAPISUJEMY lat/lon ORAZ nazwę: nazwa jest etykietą dla człowieka,
     współrzędne są tym, czym liczymy. */
  window.MIASTO = {
    /* Podpowiedzi z Open-Meteo. Ten sam endpoint, którego używa EF `get-weather` —
       nie dokładamy drugiego dostawcy geokodowania. */
    szukaj: async function (fraza) {
      const q = String(fraza || '').trim();
      if (q.length < 2) return [];
      const url = 'https://geocoding-api.open-meteo.com/v1/search?name='
        + encodeURIComponent(q) + '&count=5&language=pl&format=json';
      try {
        const r = await fetch(url);
        if (!r.ok) return [];
        const j = await r.json();
        return (j && Array.isArray(j.results)) ? j.results : [];
      } catch (_) { return []; }
    },

    /* Etykieta odróżniająca Kostrzyn od Kostrzynia. Region PRZED krajem, bo
       w praktyce to on rozstrzyga — kraj jest prawie zawsze ten sam. */
    etykieta: function (w) {
      const czesci = [w.name];
      if (w.admin1) czesci.push(w.admin1);
      if (w.country_code && w.country_code !== 'PL') czesci.push(w.country_code);
      return czesci.join(' · ');
    },

    /* ⚠️ MODAL, NIE `prompt()`. To jest sedno naprawy, nie geokodowanie:
       `prompt()` w zainstalowanej PWA jest blokowany BEZ ŚLADU — człowiek klika
       „Wpisz miasto" i NIC się nie dzieje, bez błędu. Najlepsze wyjaśnienie,
       czemu 39 z 61 kont nie ma miasta.
       Zwraca wybrany wynik geokodowania albo null (anulowano). */
    otworz: function (biezace) {
      return new Promise((resolve) => {
        const ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.72);backdrop-filter:blur(4px);z-index:10050;display:flex;align-items:flex-end;justify-content:center;';
        ov.innerHTML =
          '<div style="background:var(--bg,#0b0910);border:1px solid var(--border,#2a2733);border-radius:20px 20px 0 0;width:100%;max-width:520px;padding:20px;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px));">'
          + '<div style="font-family:Bebas Neue,sans-serif;font-size:22px;letter-spacing:.03em;margin-bottom:4px;">Skąd biegasz?</div>'
          + '<div style="font-size:12px;color:var(--muted,#8a8798);line-height:1.5;margin-bottom:14px;">Pokażemy pogodę na Twoje treningi. Zacznij pisać i wybierz z listy.</div>'
          + '<input id="_mi-inp" type="text" autocomplete="off" placeholder="np. Środa Wielkopolska" '
          + 'style="width:100%;box-sizing:border-box;background:var(--card,#141019);border:1px solid var(--border,#2a2733);border-radius:10px;padding:12px 14px;color:var(--fg,#f0ede8);font-size:16px;outline:none;">'
          + '<div id="_mi-lista" style="margin-top:10px;max-height:44vh;overflow-y:auto;"></div>'
          + '<button id="_mi-anuluj" style="width:100%;margin-top:12px;background:transparent;color:var(--muted,#8a8798);border:1px solid var(--border,#2a2733);border-radius:10px;padding:11px;font-family:DM Sans,sans-serif;font-size:11px;cursor:pointer;">Anuluj</button>'
          + '</div>';
        document.body.appendChild(ov);
        const inp = ov.querySelector('#_mi-inp');
        const lista = ov.querySelector('#_mi-lista');
        const zamknij = (v) => { try { document.body.removeChild(ov); } catch (_) {} resolve(v || null); };
        ov.addEventListener('click', (e) => { if (e.target === ov) zamknij(null); });
        ov.querySelector('#_mi-anuluj').addEventListener('click', () => zamknij(null));
        if (biezace) inp.value = biezace;

        let timer = null, pokolenie = 0;
        const rysuj = (wyniki) => {
          if (!wyniki.length) {
            lista.innerHTML = '<div style="padding:12px;color:var(--muted,#8a8798);font-size:12px;">Brak wyników. Spróbuj pełnej nazwy — „Lodz" bez polskich znaków znajduje miasto w Kongu, „Łódź" znajduje Łódź.</div>';
            return;
          }
          lista.innerHTML = '';
          wyniki.forEach((w) => {
            const b = document.createElement('button');
            b.style.cssText = 'display:block;width:100%;text-align:left;background:var(--card,#141019);border:1px solid var(--border,#2a2733);border-radius:10px;padding:11px 13px;margin-bottom:6px;color:var(--fg,#f0ede8);font-size:13px;cursor:pointer;';
            b.textContent = window.MIASTO.etykieta(w);
            b.addEventListener('click', () => zamknij(w));
            lista.appendChild(b);
          });
        };
        inp.addEventListener('input', () => {
          const moje = ++pokolenie;
          clearTimeout(timer);
          timer = setTimeout(async () => {
            const w = await window.MIASTO.szukaj(inp.value);
            if (moje === pokolenie) rysuj(w);      // ⚠️ odrzuć odpowiedź starszego zapytania
          }, 300);
        });
        setTimeout(() => { try { inp.focus(); } catch (_) {} }, 60);
      });
    },

    /* Zapis. Zwraca { ok, city } albo { ok:false }. NIE renderuje toastów —
       o komunikacie decyduje strona, bo mają różne systemy powiadomień. */
    zapisz: async function (athleteId, wynik) {
      if (!athleteId || !wynik || !wynik.name) return { ok: false };
      const { error } = await window.sb.from('athletes').update({
        city: wynik.name,
        lat: (wynik.latitude != null) ? wynik.latitude : null,
        lon: (wynik.longitude != null) ? wynik.longitude : null,
      }).eq('id', athleteId);
      if (error) return { ok: false, error: error };
      /* Cache pogody trzymany po NAZWIE miasta — po zmianie miejsca trzeba go
         wyczyścić w całości, bo klucz starego miasta nadal by trafiał. */
      try {
        Object.keys(sessionStorage).filter(k => k.indexOf('weather:') === 0)
          .forEach(k => sessionStorage.removeItem(k));
      } catch (_) {}
      return { ok: true, city: wynik.name };
    },
  };

  /* ══ window.BOL — zgłaszanie bólu przez zawodnika ═══════════════════════════
     ⚠️ POWSTAŁO, BO NIE BYŁO CZYM. Zmierzone 22.08.2026: `coach_athlete_notes`
     z tagiem `kontuzja` — 0 wierszy w bazie; `athletes.profile_data` z ankiety
     pytającej o kontuzje — NULL u 61/61; w aplikacji zawodnika ANI JEDNEJ
     ścieżki zgłoszenia. Jedyną drogą była wiadomość do trenera, a 33 z 61 osób
     trenera nie ma — czyli nie miały jak wcale.

     ⚠️ TRZY POZIOMY I SZEŚĆ MIEJSC, NIE WIĘCEJ. Formularz, którego nikt nie
     wypełni, jest wart tyle co dzisiejsza pustka — prostota wygrywa tu
     z precyzją. Bez daty początku: samo zgłoszenie jest datą, a jeśli ból trwa,
     człowiek zgłosi ponownie i CIĄGŁOŚĆ zgłoszeń powie więcej niż deklarowana
     data. Dodamy, jeśli okaże się potrzebna.

     ⚠️ NIE DIAGNOZUJEMY — ani tu, ani w prompcie. „Zmniejsz obciążenie" wolno,
     „to zapalenie ścięgna Achillesa" nie. */
  window.BOL = {
    POZIOMY: [
      { v: 1, etykieta: 'Boli lekko',      opis: 'Czuję, ale mogę biegać' },
      { v: 2, etykieta: 'Boli mocno',      opis: 'Przeszkadza w bieganiu' },
      { v: 3, etykieta: 'Nie mogę biegać', opis: 'Ból mnie zatrzymuje' }
    ],
    MIEJSCA: [
      /* ⚠️ `dopelniacz` NIE JEST OZDOBĄ — zdanie w planie brzmi „bo zgłosiłeś ból
         KOGO/CZEGO". Bez odmiany wychodzi „ból Kolano", a przy „Inne" nie da się
         powiedzieć nic sensownego, więc to jedyne miejsce ma `dopelniacz: null`
         i wołający musi wtedy opuścić nazwę („bo zgłosiłeś ból"). */
      { v: 'stopa',    etykieta: 'Stopa',             dopelniacz: 'stopy' },
      { v: 'achilles', etykieta: 'Ścięgno Achillesa', dopelniacz: 'ścięgna Achillesa' },
      { v: 'lydka',    etykieta: 'Łydka',             dopelniacz: 'łydki' },
      { v: 'kolano',   etykieta: 'Kolano',            dopelniacz: 'kolana' },
      { v: 'udo',      etykieta: 'Udo',               dopelniacz: 'uda' },
      { v: 'inne',     etykieta: 'Inne',              dopelniacz: null }
    ],
    /* „ból kolana" / „ból" (gdy miejsce = inne). Jedno źródło dla klienta i EF. */
    bolCzego: function (v) {
      var m = this.MIEJSCA.filter(function (x) { return x.v === v; })[0];
      return (m && m.dopelniacz) ? ('ból ' + m.dopelniacz) : 'ból';
    },
    nazwaMiejsca: function (v) {
      var m = this.MIEJSCA.filter(function (x) { return x.v === v; })[0];
      return m ? m.etykieta : String(v || '');
    },
    nazwaPoziomu: function (v) {
      var p = this.POZIOMY.filter(function (x) { return x.v === Number(v); })[0];
      return p ? p.etykieta : ('poziom ' + v);
    },

    /* Aktywne zgłoszenie albo null.
       ⚠️ `catch` oddaje null zamiast rzucać: brak tabeli (np. na kliencie sprzed
       migracji) ma dawać zachowanie sprzed zmiany, nie zepsuty ekran. */
    aktywna: async function (athleteId) {
      if (!athleteId) return null;
      try {
        var r = await window.sb.from('injuries')
          .select('id,poziom,miejsce,notatka,created_at')
          .eq('athlete_id', athleteId).is('resolved_at', null)
          .order('created_at', { ascending: false }).limit(1);
        if (r.error || !r.data || !r.data.length) return null;
        return r.data[0];
      } catch (_) { return null; }
    },

    zglos: async function (athleteId, poziom, miejsce, notatka) {
      if (!athleteId || !poziom || !miejsce) return { ok: false };
      var r = await window.sb.from('injuries').insert({
        athlete_id: athleteId,
        poziom: Number(poziom),
        miejsce: miejsce,
        notatka: (notatka || '').trim() || null
      });
      return r.error ? { ok: false, error: r.error } : { ok: true };
    },

    /* „Już nie boli".
       ⚠️ BEZ TEGO CAŁA RESZTA JEST PUŁAPKĄ: zgłoszenie wisiałoby w nieskończoność,
       a plan nigdy nie wróciłby do normy. Zamknięcie jest częścią tej samej
       zmiany, nie osobną iteracją. */
    zamknij: async function (id) {
      if (!id) return { ok: false };
      var r = await window.sb.from('injuries')
        .update({ resolved_at: new Date().toISOString() }).eq('id', id);
      return r.error ? { ok: false, error: r.error } : { ok: true };
    },

    /* Modal zgłoszenia. Zwraca { poziom, miejsce, notatka } albo null.
       Krok 2 (miejsce) odsłania się dopiero po wybraniu poziomu — pierwszy ekran
       ma być trzema przyciskami, nie formularzem. */
    otworz: function () {
      var self = this;
      return new Promise(function (resolve) {
        var ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.72);backdrop-filter:blur(4px);z-index:10060;display:flex;align-items:flex-end;justify-content:center;';
        var pozHtml = self.POZIOMY.map(function (p) {
          return '<button data-poz="' + p.v + '" class="_bol-poz" style="display:block;width:100%;text-align:left;background:var(--card,#141019);border:1px solid var(--border,#2a2733);border-radius:12px;padding:12px 14px;margin-bottom:8px;color:var(--fg,#f0ede8);cursor:pointer;">'
            + '<div style="font-size:14px;font-weight:600;">' + p.etykieta + '</div>'
            + '<div style="font-size:11px;color:var(--muted,#8a8798);margin-top:2px;">' + p.opis + '</div></button>';
        }).join('');
        var miejHtml = self.MIEJSCA.map(function (m) {
          return '<button data-miej="' + m.v + '" class="_bol-miej" style="background:var(--card,#141019);border:1px solid var(--border,#2a2733);border-radius:10px;padding:10px 12px;color:var(--fg,#f0ede8);font-size:12px;cursor:pointer;">' + m.etykieta + '</button>';
        }).join('');
        ov.innerHTML =
          '<div style="background:var(--bg,#0b0910);border:1px solid var(--border,#2a2733);border-radius:20px 20px 0 0;width:100%;max-width:520px;padding:20px;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px));max-height:88vh;overflow-y:auto;">'
          + '<div style="font-family:Bebas Neue,sans-serif;font-size:22px;letter-spacing:.03em;margin-bottom:4px;">Coś boli?</div>'
          + '<div style="font-size:12px;color:var(--muted,#8a8798);line-height:1.5;margin-bottom:14px;">Powiemy o tym planowi — dostosuje obciążenie. Nie musisz opisywać więcej, niż chcesz.</div>'
          + '<div>' + pozHtml + '</div>'
          + '<div id="_bol-krok2" style="display:none;">'
          + '<div style="font-size:12px;color:var(--muted,#8a8798);margin:14px 0 8px;">Gdzie?</div>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' + miejHtml + '</div>'
          + '<input id="_bol-nota" type="text" placeholder="Dopisz coś (opcjonalnie)" style="width:100%;box-sizing:border-box;margin-top:12px;background:var(--card,#141019);border:1px solid var(--border,#2a2733);border-radius:10px;padding:11px 13px;color:var(--fg,#f0ede8);font-size:16px;outline:none;">'
          + '<button id="_bol-zapisz" disabled style="width:100%;margin-top:12px;background:var(--accent,#e8561e);color:#fff;border:none;border-radius:10px;padding:12px;font-family:DM Sans,sans-serif;font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;cursor:pointer;opacity:.45;">Zgłoś</button>'
          + '</div>'
          + '<button id="_bol-anuluj" style="width:100%;margin-top:10px;background:transparent;color:var(--muted,#8a8798);border:1px solid var(--border,#2a2733);border-radius:10px;padding:11px;font-family:DM Sans,sans-serif;font-size:11px;cursor:pointer;">Anuluj</button>'
          + '</div>';
        document.body.appendChild(ov);

        var poziom = null, miejsce = null;
        function zamknij(v) { try { document.body.removeChild(ov); } catch (_) {} resolve(v || null); }
        ov.addEventListener('click', function (e) { if (e.target === ov) zamknij(null); });
        ov.querySelector('#_bol-anuluj').addEventListener('click', function () { zamknij(null); });

        var zapisz = ov.querySelector('#_bol-zapisz');
        function odswiez() {
          var gotowe = !!(poziom && miejsce);
          zapisz.disabled = !gotowe;
          zapisz.style.opacity = gotowe ? '1' : '.45';
        }
        function zaznacz(lista, wybrany) {
          lista.forEach(function (x) {
            x.style.borderColor = 'var(--border,#2a2733)';
            x.style.background = 'var(--card,#141019)';
          });
          wybrany.style.borderColor = 'var(--accent,#e8561e)';
          wybrany.style.background = 'rgba(232,86,30,.10)';
        }
        var pozBtns = [].slice.call(ov.querySelectorAll('._bol-poz'));
        var miejBtns = [].slice.call(ov.querySelectorAll('._bol-miej'));
        pozBtns.forEach(function (b) {
          b.addEventListener('click', function () {
            poziom = Number(b.getAttribute('data-poz'));
            zaznacz(pozBtns, b);
            ov.querySelector('#_bol-krok2').style.display = 'block';
            odswiez();
          });
        });
        miejBtns.forEach(function (b) {
          b.addEventListener('click', function () {
            miejsce = b.getAttribute('data-miej');
            zaznacz(miejBtns, b);
            odswiez();
          });
        });
        zapisz.addEventListener('click', function () {
          if (!poziom || !miejsce) return;
          zamknij({ poziom: poziom, miejsce: miejsce, notatka: ov.querySelector('#_bol-nota').value });
        });
      });
    }
  };

  // window.WATCH — SSOT podłączenia zegarka (intervals.icu OAuth)
  // Reużywa flow z profil.html (authorizeIntervals) — jedna ścieżka, nie kopia.
  // Stan czytany z athletes.intervals_athlete_id (intervals_credentials ma RLS
  // BEZ SELECT dla klienta — tylko DELETE-own; EF service_role zapisuje oba).
  // ═══════════════════════════════════════════════════════════════════
  window.WATCH = {

    // 1) ODPAL OAUTH — jedyna definicja flow (profil.html ją woła)
    odpalOAuth: function(returnTo) {
      // Google Translate (*.translate.goog) zmienia origin → sessionStorage state niedostępny po powrocie = false CSRF.
      // NIE startuj OAuth pod tłumaczeniem; poproś o wyłączenie. (state/flow/bezpieczeństwo BEZ zmian — to tylko wczesne ostrzeżenie.)
      if (location.hostname.indexOf('translate.goog') !== -1) {
        var _mt = 'Tłumaczenie przeglądarki przerywa bezpieczne łączenie z zegarkiem. Otwórz BiegaMy bez tłumaczenia Google i spróbuj ponownie.';
        if (window.showToast) showToast(_mt, 'warn'); else alert(_mt);
        return;
      }
      const nonce = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : (Date.now() + '.' + Math.random().toString(36).slice(2));
      sessionStorage.setItem('icu_oauth_state', nonce);            // CSRF — sprawdzany w intervals-callback.html
      /* POPRAWIONY STATE (Filip 3.11): na telefonie zgoda intervals często wraca w INNEJ karcie/aplikacji (PWA → przeglądarka), a sessionStorage
         jest per karta → „Błąd bezpieczeństwa” mimo poprawnej zgody. Zapas w localStorage (ten sam origin, 15 min), nadal jednorazowy. */
      try { localStorage.setItem('icu_oauth_state_ls', JSON.stringify({ n: nonce, t: Date.now() })); } catch (e) {}
      if (returnTo) sessionStorage.setItem('icu_oauth_return', returnTo);  // powrót do onboardingu (dopięcie callbacku osobno)
      // location.origin (8.10.2026): na prod = 'https://biegamy.run' jak dotąd; na teście wraca na host testowy
      // (adres testowy trzeba DOPISAĆ w ustawieniach aplikacji intervals.icu client_id 533 → Manage App → redirect URIs).
      const redirect = location.origin + '/intervals-callback.html';     // = redirect_uri client_id 533
      location.href = 'https://intervals.icu/oauth/authorize'
        + '?client_id=533'
        + '&redirect_uri=' + encodeURIComponent(redirect)
        + '&scope=ACTIVITY:READ,CALENDAR:WRITE,WELLNESS:READ'   /* E3-K1: HRV/RHR/sen/waga */
        + '&state=' + encodeURIComponent(nonce)
        + '&response_type=code';
    },

    /* ── STATUS SYNCHRONIZACJI + KREATOR NAPRAWY (Filip 3.11 11:53) ──
       Ogniwo liczy EF intervals-status (pyta intervals: 401 = nasze połączenie, brak nowych aktywności = zegarek nie wysyła do intervals,
       intervals nowsze niż BiegaMy = nasz import); wiersz w intervals_status czyta właściciel i trener. Teksty tu, proste, bez żargonu. */
    NAZWY_ZRODEL_UI: { 'Garmin Connect': { app: 'Garmin Connect', link: 'https://connect.garmin.com/', apps: 'Garmin Connect → Ustawienia konta → Połączone aplikacje' },
      'Coros': { app: 'COROS', link: null, apps: 'aplikacja COROS → Profil → Aplikacje innych firm' }, 'Suunto': { app: 'Suunto', link: null, apps: 'aplikacja Suunto → Profil → Połączone usługi' },
      'Polar Flow': { app: 'Polar Flow', link: 'https://flow.polar.com/', apps: 'flow.polar.com → Ustawienia → Połączenia' } },
    statusSync: async function(athleteId) {
      if (!athleteId) return null;
      try {
        const q = window.sb.from('intervals_status').select('athlete_id,sprawdzono_at,ogniwo,zrodlo,urzadzenie,ost_intervals,ost_biegamy,dni_ciszy').eq('athlete_id', athleteId);
        const r = q && q.maybeSingle ? await q.maybeSingle() : null;
        return r && !r.error ? (r.data || null) : null;
      } catch (e) { return null; }
    },
    sprawdzSync: async function(athleteId) {   // EF — jedno zapytanie do intervals; wynik ląduje w intervals_status
      try {
        const { data: { session } } = await window.sb.auth.getSession();
        if (!session) return null;
        const r = await fetch(window.SB_FN_URL + '/intervals-status', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ athlete_id: athleteId }) });
        const d = await r.json().catch(function () { return null; });
        return d && d.ok ? d.status : null;
      } catch (e) { return null; }
    },
    /* raz na dobę w tle (otwarcie Dziś): świeży status bez klikania; wynik w tabeli, więc trener też go widzi */
    statusDnia: async function(athleteId) {
      const st = await this.statusSync(athleteId);
      const swiezy = st && st.sprawdzono_at && (Date.now() - new Date(st.sprawdzono_at).getTime()) < 24 * 3600000;
      if (swiezy) return st;
      const nowy = await this.sprawdzSync(athleteId);
      return nowy || st;
    },
    _dataKrotka: function(d) { return d ? Number(String(d).slice(8, 10)) + '.' + String(d).slice(5, 7) : ''; },
    _dniTemu: function(n) { n = Number(n); if (!isFinite(n)) return ''; return n === 0 ? 'dziś' : n === 1 ? 'wczoraj' : n + ' dni temu'; },
    opisOgniwa: function(st) {   // jedno zdanie dla paska na Dziś i listy trenera
      if (!st) return '';
      const esc = window.escapeHtml || function (x) { return String(x); };
      if (st.ogniwo === 'token') return 'Połączenie z intervals.icu wygasło — treningi nie wpadają.';
      if (st.ogniwo === 'zegarek') return 'Zegarek nie wysyła treningów do intervals.icu' + (st.zrodlo ? ' (' + esc(st.zrodlo) + ')' : '') + (st.dni_ciszy != null ? ' — ostatni ' + this._dniTemu(st.dni_ciszy) + '.' : '.');
      if (st.ogniwo === 'garmin') return 'Garmin ogranicza dostęp dla intervals.icu — Twoje dotychczasowe treningi są bezpieczne; nowe dodaj ręcznie, wkrótce także plikiem .FIT.';
      if (st.ogniwo === 'import') return 'intervals.icu ma nowe treningi, a BiegaMy jeszcze nie — kliknij „Sprawdź teraz”.';
      if (st.ogniwo === 'siec') return 'Nie udało się sprawdzić połączenia — spróbuj za chwilę.';
      return '';
    },
    /* KREATOR — pełny, w Profilu. Kroki po kolei, krótko, z linkami; nazwa źródła z intervals („Garmin Connect”), nie ogólnie. */
    kreatorHtml: function(st, athleteId, rt) {
      if (!st || st.ogniwo === 'ok' || st.ogniwo === 'brak') return '';
      const esc = window.escapeHtml || function (x) { return String(x); };
      const btnSprawdz = '<button class="wc-btn-sm" onclick="WATCH.sprawdzTeraz(\'' + esc(athleteId) + '\', this)">Sprawdź teraz</button>';
      const btnZalegle = '<button class="wc-btn" onclick="WATCH.pobierzZalegle(\'' + esc(athleteId) + '\', this)">Pobierz zaległe treningi</button>';
      const kiedy = st.sprawdzono_at ? new Date(st.sprawdzono_at).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '';
      let srodek = '';
      if (st.ogniwo === 'token') {
        srodek = '<div class="wc-kr-h">Połączenie BiegaMy ↔ intervals.icu wygasło</div>'
          + '<p class="wc-kr-p">Treningi nie wpadają. Połącz ponownie — zajmuje minutę, nic więcej nie trzeba ustawiać.</p>'
          + '<button class="wc-btn" onclick="WATCH.odpalOAuth(' + rt + ')">Połącz ponownie z intervals</button>';
      } else if (st.ogniwo === 'zegarek') {
        const z = st.zrodlo || null, u = z && this.NAZWY_ZRODEL_UI[z] ? this.NAZWY_ZRODEL_UI[z] : null;
        const app = u ? u.app : 'aplikacji zegarka (Garmin Connect / Coros / Suunto / Polar)';
        const nazwa = z || 'Twoim zegarkiem';
        srodek = '<div class="wc-kr-h">Zegarek nie wysyła treningów do intervals.icu</div>'
          + '<p class="wc-kr-p">Połączenie BiegaMy ↔ intervals.icu działa. Ostatni trening w intervals.icu: <b>' + esc(this._dataKrotka(st.ost_intervals) || 'brak') + '</b>'
          + (st.dni_ciszy != null ? ' (' + esc(this._dniTemu(st.dni_ciszy)) + ')' : '') + (z ? ' · źródło: <b>' + esc(z) + '</b>' : '') + (st.urzadzenie ? ' · ' + esc(st.urzadzenie) : '') + '.</p>'
          + '<ol class="wc-kr-kroki">'
          + '<li><b>Telefon:</b> sprawdź, czy ostatni trening jest w ' + esc(app) + ' — jeśli nie, sparuj zegarek z telefonem na nowo i zgraj go jeszcze raz.</li>'
          + '<li><b>Komputer:</b> wejdź w <a class="wc-icu-link" href="' + window.ICU_POLACZENIA_URL + '" target="_blank" rel="noopener noreferrer">intervals.icu → Ustawienia → Połączenia ↗</a> i przy ' + esc(nazwa) + ' kliknij <b>Disconnect</b>, potem <b>Connect</b>.</li>'
          + '<li><b>Gdy intervals pokazuje błąd (np. „401”):</b> najpierw usuń intervals.icu w ' + (u ? '<b>' + esc(u.apps) + '</b>' : 'aplikacji zegarka, w połączonych aplikacjach') + (u && u.link ? ' (<a class="wc-icu-link" href="' + u.link + '" target="_blank" rel="noopener noreferrer">otwórz ↗</a>)' : '') + ', potem wróć do kroku 2.</li>'
          + '<li><b>Pobierz stare dane:</b> w tym samym miejscu (Połączenia → ' + esc(nazwa) + ') kliknij <b>Download old data</b> — intervals ściągnie treningi z przerwy.</li>'
          + '<li><b>Sprawdź</b> w <a class="wc-icu-link" href="https://intervals.icu/calendar" target="_blank" rel="noopener noreferrer">intervals.icu → Kalendarz ↗</a>, czy treningi z ostatnich dni już są.</li>'
          + '<li><b>Wróć tu</b> i kliknij „Pobierz zaległe treningi” — BiegaMy dociągnie ostatnie 90 dni, bez duplikatów.</li></ol>' + btnZalegle;
      } else if (st.ogniwo === 'import') {
        srodek = '<div class="wc-kr-h">intervals.icu ma nowe treningi, BiegaMy jeszcze nie</div>'
          + '<p class="wc-kr-p">Ostatni w intervals.icu: <b>' + esc(this._dataKrotka(st.ost_intervals)) + '</b>, w BiegaMy: <b>' + esc(this._dataKrotka(st.ost_biegamy) || 'brak') + '</b>. „Pobierz zaległe treningi” dociąga ostatnie 90 dni, bez duplikatów.</p>' + btnZalegle;
      } else if (st.ogniwo === 'garmin') {
        /* tekst „wgraj plik .FIT” wejdzie razem z wgrywaniem FIT (docs/fit-upload-projekt-2026-11-03.md) — dziś byłby martwym linkiem */
        srodek = '<div class="wc-kr-h">Garmin ogranicza dostęp dla intervals.icu</div>'
          + '<p class="wc-kr-p"><b>Twoje dotychczasowe treningi są bezpieczne — nic nie znika.</b> To nie wina Twojego zegarka ani telefonu: Garmin zmienił zasady i intervals.icu nie może przekazywać nam treningów z Garmina' + (st.ost_intervals ? ' (ostatni pełny: <b>' + esc(this._dataKrotka(st.ost_intervals)) + '</b>)' : '') + '.</p>'
          + '<p class="wc-kr-p">Treningi z tego okresu zapisujemy jako „wykonane, szczegóły niedostępne” — plan się domyka, ale bez kilometrów. Nowe dodaj ręcznie (zapis treningu albo zdjęcie ekranu zegarka); wkrótce także plikiem .FIT. Pracujemy nad bezpośrednim połączeniem z Garminem.</p>' + btnSprawdz;
      } else if (st.ogniwo === 'siec') {
        srodek = '<div class="wc-kr-h">Nie udało się sprawdzić połączenia</div><p class="wc-kr-p">intervals.icu nie odpowiedział. Spróbuj za chwilę.</p>' + btnSprawdz;
      }
      return '<div class="wc-kreator" data-ogniwo="' + esc(st.ogniwo) + '">' + srodek + (kiedy ? '<div class="wc-kr-kiedy">sprawdzono ' + esc(kiedy) + '</div>' : '') + '</div>';
    },
    /* „Sprawdź teraz” / „Pobierz zaległe treningi”: to samo — sync 90 dni (gdy połączony; EF dedupuje po external_id) + świeży status
       + przerysowanie panelu w miejscu. Dwie etykiety, bo w kroku ⑥ człowiek chce POBRAĆ, a przy „siec” tylko SPRAWDZIĆ. */
    sprawdzTeraz: function(athleteId, btn) { return this._odswiez(athleteId, btn, 'Sprawdzam…', 'Sprawdź teraz'); },
    pobierzZalegle: function(athleteId, btn) { return this._odswiez(athleteId, btn, 'Pobieram…', 'Pobierz zaległe treningi'); },
    _odswiez: async function(athleteId, btn, wTrakcie, etykieta) {
      if (btn) { btn.disabled = true; btn.textContent = wTrakcie; }
      try { const st = await this.czyPolaczony(athleteId); if (st.polaczony && !st.tokenMartwy) await this.sync(athleteId, null, false); } catch (e) {}
      await this.sprawdzSync(athleteId);
      await this._rerenderStatus(athleteId);
      if (btn && btn.isConnected) { btn.disabled = false; btn.textContent = etykieta; }
    },
    _rerenderStatus: async function(athleteId) {
      const w = document.querySelector('.wc-status-wrap[data-athlete="' + athleteId + '"]');
      if (!w) return;
      w.outerHTML = await this.render('status', { athleteId: athleteId });
      if (typeof window._onWatchSynced === 'function') window._onWatchSynced();
    },
    /* PASEK NA DZIŚ — jednorazowy przy problemie (zamknięcie pamiętane per sprawdzenie), prowadzi do pełnego kreatora w Profilu */
    pasekProblemu: async function(athleteId) {
      if (!athleteId) return '';
      const st = await this.statusDnia(athleteId);
      if (!st || ['token', 'zegarek', 'import', 'garmin'].indexOf(st.ogniwo) < 0) return '';
      const klucz = 'wc_pasek_' + athleteId + '_' + st.ogniwo + '_' + String(st.sprawdzono_at || '').slice(0, 10);
      try { if (localStorage.getItem(klucz)) return ''; } catch (e) {}
      const esc = window.escapeHtml || function (x) { return String(x); };
      return '<div class="wc-pasek" data-klucz="' + esc(klucz) + '" style="display:flex;align-items:center;gap:10px;margin:8px 16px;padding:10px 12px;border:1px solid var(--yellow,#e8b840);border-radius:12px;font-size:12.5px;background:rgba(var(--yellow-rgb,232,184,64),.08)">'
        + '<span style="flex:1">⌚ ' + this.opisOgniwa(st) + '</span>'
        + '<a href="profil.html?open=icu" style="color:var(--accent);font-weight:600;white-space:nowrap">Napraw <span class="ik ik-prawo" aria-hidden="true"></span></a>'
        + '<button type="button" aria-label="Zamknij" onclick="try{localStorage.setItem(this.parentNode.dataset.klucz,\'1\')}catch(e){};this.parentNode.remove()" style="background:none;border:0;color:inherit;font-size:16px;cursor:pointer;padding:0 2px"><span class="ik ik-zamknij" aria-hidden="true"></span></button></div>';
    },

    // 2) STAN — JEDNO źródło prawdy. Zwraca {polaczony, od_kiedy}
    czyPolaczony: async function(athleteId) {
      if (!athleteId) return { polaczony: false, od_kiedy: null };
      const { data } = await window.sb.from('athletes')
        .select('intervals_athlete_id, intervals_connected_at, intervals_can_write, intervals_token_dead_at')
        .eq('id', athleteId).maybeSingle();
      return this.stanZProfilu(data);
    },
    /* Stan zegarka z wiersza athletes, który wołający JUŻ MA (nowe Dziś dokłada te cztery kolumny do swojego jedynego
       zapytania o profil i podaje wynik jako opts.stan do render, żeby plakietka nie kosztowała osobnego zapytania). */
    stanZProfilu: function(data) {
      return { polaczony: !!(data && data.intervals_athlete_id),
               od_kiedy: (data && data.intervals_connected_at) || null,
               moze_wysylac: !!(data && data.intervals_can_write),
               tokenMartwy: !!(data && data.intervals_athlete_id && data.intervals_token_dead_at) };   // E4: połączony ALE token martwy (401)
    },

    /* Odmiana „trening" przez liczbę. ⚠️ Polski ma TRZY formy, nie dwie —
       `n === 1 ? 'trening' : 'treningi'` dałoby „5 treningi". Reguła: 1 →
       trening; 2–4 → treningi, ALE nie 12–14; reszta → treningów. */
    _odmienTrening: function(n) {
      n = Math.abs(Number(n) || 0);
      if (n === 1) return 'trening';
      const d = n % 10, s = n % 100;
      return (d >= 2 && d <= 4 && !(s >= 12 && s <= 14)) ? 'treningi' : 'treningów';
    },

    /* 2b) CZY RURA DOSYŁA — osobno od „czy jest token".
       ⚠️ SAM CZAS NIE ODRÓŻNIA „rura zepsuta" od „człowiek ma przerwę", więc go
       NIE UŻYWAMY jako sygnału. Odróżnia KONTRAST DWÓCH ŹRÓDEŁ: kto ma świeże
       wpisy ręczne i zero z zegarka, ten nie ma przerwy w bieganiu — ma przerwę
       w rurze. Kto nie loguje nic, po prostu nie trenuje i wtedy MILCZYMY.
       Fałszywe oskarżenie o zepsute połączenie jest gorsze niż cisza.

       ⚠️ KOTWICA TO DATA POŁĄCZENIA, NIE OKNO 14 DNI. „Wpisy ręczne z ostatnich
       14 dni" łapało Przemysława, który połączył się WCZORAJ, a te wpisy zrobił
       PRZED połączeniem — czyli oskarżałoby go o zepsutą rurę, zanim rura miała
       okazję zadziałać. Warunek `logged_at > odKiedy` wyklucza go sam, bez
       arbitralnego progu dni. Zmierzone 20.08.2026 na 28 połączonych kontach:
       kotwica daje Adam 31, Szymon 14, Jagoda 11, Marta 2, WSZYSCY POZOSTALI 0.
       Okno 14 dni zostaje jako drugi warunek — żeby wpisy sprzed miesięcy nie
       trzymały panelu przy życiu u kogoś, kto już przestał trenować.

       Zwraca { dosyla, recznePo }. `dosyla === null` = nie wiadomo (brak danych
       / błąd) → wołający NIE pokazuje nic. */
    stanDosylania: async function(athleteId, odKiedy) {
      if (!athleteId || !odKiedy) return { dosyla: null, recznePo: 0 };
      try {
        const zZegarka = await window.sb.from('training_logs')
          .select('id', { count: 'exact', head: true })
          .eq('athlete_id', athleteId).eq('source', 'intervals');
        if (zZegarka.error) return { dosyla: null, recznePo: 0 };
        if ((zZegarka.count || 0) > 0) return { dosyla: true, recznePo: 0 };

        const dni14 = new Date(Date.now() - 14 * 864e5).toISOString();
        const swiezsze = odKiedy > dni14 ? odKiedy : dni14;   // PO połączeniu ORAZ w oknie 14 dni
        const reczne = await window.sb.from('training_logs')
          .select('id', { count: 'exact', head: true })
          .eq('athlete_id', athleteId).neq('source', 'intervals')
          .gt('logged_at', swiezsze);
        if (reczne.error) return { dosyla: null, recznePo: 0 };
        const n = reczne.count || 0;
        return { dosyla: n > 0 ? false : null, recznePo: n };
      } catch (_) { return { dosyla: null, recznePo: 0 }; }
    },

    // 3) RENDER — jedna funkcja, 4 wagi. Async, bo pyta czyPolaczony o stan.
    //    opts = { athleteId, returnTo?, onSkip? (nazwa globalnej fn jako string) }
    render: async function(waga, opts) {
      opts = opts || {};
      this._injectCss();
      const st = (opts.stan && typeof opts.stan === 'object') ? opts.stan : await this.czyPolaczony(opts.athleteId);   // opts.stan = wynik stanZProfilu: bez zapytania
      const ic = this.iconSvg();
      const rt = opts.returnTo ? ("'" + opts.returnTo + "'") : '';
      const skip = opts.onSkip || 'WATCH._noop';

      // Instrukcja "Jak podłączyć zegarek?" — współdzielona (full + status). Statyczny tekst (bez danych usera → bez escape).
      const helpHtml = function(open) {
        return '<details class="wc-help"' + (open ? ' open' : '') + '><summary>Jak podłączyć zegarek?</summary>'
        + '<div class="wc-help-body">'
        + '<p class="wc-help-intro">Treningi z zegarka wpadną tu automatycznie — przez intervals.icu (darmowy pośrednik, który pobiera je z Garmina).</p>'
        + '<ol class="wc-help-steps">'
        + '<li><b>Załóż darmowe konto na intervals.icu</b><br>Wejdź na intervals.icu i zarejestruj się (email, hasło, nazwa, waga — wymagana; resztę pomiń). Maila nie musisz potwierdzać.<img class="wc-help-img" src="' + window.assetUrl('krok1-rejestracja.webp') + '" alt="Krok 1 — rejestracja na intervals.icu" loading="lazy"></li>'
        + '<li><b>Ustawienia → Połączenia</b><br>Kliknij zębatkę ⚙️ w lewej kolumnie, wejdź w zakładkę Połączenia i znajdź kartę Garmin Connect.<img class="wc-help-img" src="' + window.assetUrl('krok2-polaczenia.webp') + '" alt="Krok 2 — Ustawienia → Połączenia" loading="lazy"></li>'
        + '<li><b>Podłącz zegarek</b><br>'
        + '<a class="wc-icu-link" href="' + window.ICU_POLACZENIA_URL + '" target="_blank" rel="noopener noreferrer">Otwórz połączenia intervals.icu <span class="ik ik-zewnetrzny" aria-hidden="true"></span></a>'
        + '<span class="wc-icu-co">Znajdź swój zegarek (Garmin / Polar / Suunto) i kliknij <b>Connect</b>. Potem wróć tutaj.</span>'
        + 'Przy Garminie zaznacz trzy pola (Pobieranie aktywności, Pobierz dane kondycji, Prześlij zaplanowane treningi). Po trzecim przeniesie Cię na stronę Garmina — zaloguj się. Po wpisaniu hasła zegarek jest połączony.<img class="wc-help-img" src="' + window.assetUrl('krok3-garmin.webp') + '" alt="Krok 3 — podłącz Garmin Connect" loading="lazy"></li>'
        + '<li><b>Wróć do BiegaMy</b><br>Kliknij „Autoryzuj przez intervals.icu”, na ekranie zgody zaznacz Aktywności — Czytać ✓ i OK.<img class="wc-help-img" src="' + window.assetUrl('krok4-autoryzacja.webp') + '" alt="Krok 4 — autoryzacja w BiegaMy" loading="lazy"></li>'
        + '</ol>'
        + '<p class="wc-help-done">✅ Gotowe! Od teraz każdy trening wpada sam.</p>'
        + '<p class="wc-help-support">🤝 Problem? Napisz do trenera na czacie albo na biegamy.run@gmail.com — podłączymy razem.</p>'
        + '</div></details>';
      };

      // połączony (poza 'status') → kompaktowe potwierdzenie
      if (st.polaczony && waga !== 'status' && waga !== 'badge') {
        return '<div class="wc-ok">' + ic + '<span>Zegarek połączony <span class="ik ik-ok" aria-hidden="true"></span></span></div>';
      }

      if (waga === 'full') {
        return '<div class="wc wc-full">'
          + '<div class="wc-ic-lg">' + ic + '</div>'
          + '<div class="wc-h1">Treningi wpadną same<br>— bez wpisywania</div>'
          + '<div class="wc-sub">Przez intervals.icu połączysz Garmin / Polar / Suunto. '
          + 'Każdy trening z zegarka trafi tu i do trenera automatycznie.</div>'
          + '<button class="wc-btn" onclick="WATCH.odpalOAuth(' + rt + ')">Połącz z zegarkiem</button>'
          + '<button class="wc-ghost" onclick="' + skip + '()">Pomiń, zrobię później</button>'
          + helpHtml(false)
          + '</div>';
      }
      if (waga === 'medium') {
        return '<div class="wc wc-medium">' + ic
          + '<div class="wc-txt"><b>Połącz zegarek</b><span>Garmin/Polar/Suunto — trening sam wpadnie</span></div>'
          + '<button class="wc-btn-sm" onclick="WATCH.odpalOAuth(' + rt + ')">Połącz <span class="ik ik-strzalka" aria-hidden="true"></span></button></div>';
      }
      if (waga === 'light') {
        return '<button class="wc wc-light" onclick="WATCH.odpalOAuth(' + rt + ')">'
          + '<span class="watch-pulse">' + ic + '</span>'
          + '<span class="wc-light-txt">Masz zegarek? Połącz — nie wpisuj ręcznie</span></button>';
      }
      if (waga === 'status') {
        if (st.polaczony) {
          const d = st.od_kiedy ? new Date(st.od_kiedy).toLocaleDateString('pl-PL',{day:'numeric',month:'short',year:'numeric'}) : '';
          const dead = st.tokenMartwy ?   // E4: token martwy → banner + "Połącz ponownie" (odpalOAuth bezstanowy); NIE chowamy Rozłącz
            '<div class="wc-dead" style="margin-top:8px;padding:10px;border:1px solid var(--yellow,#e8b840);border-radius:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">'
            + '<span>⚠ Połączenie z zegarkiem wygasło — treningi nie wpadają.</span>'
            + '<button class="wc-btn-sm" onclick="WATCH.odpalOAuth(' + rt + ')">Połącz ponownie</button></div>' : '';
          const unlock = st.moze_wysylac ? '' :
            '<div class="wc-unlock" style="margin-top:8px;padding:10px;border:1px solid var(--accent);border-radius:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">'
            + '<span>🔓 Odblokuj wysyłanie treningów na zegarek</span>'
            + '<button class="wc-btn-sm" onclick="WATCH.odpalOAuth(' + rt + ')">Autoryzuj ponownie</button></div>';
          /* ⚠️ STAN POŚREDNI: token jest, treningi nie idą. Do 20.08.2026 nie było
             go NIGDZIE — badge świecił „połączony", bo token istnieje, a ekran
             „Został ostatni krok" pokazywał się RAZ, w onboardingu, i nigdy
             więcej. Kto go pominął, nie miał gdzie zobaczyć, że rura stoi.
             Zmierzone: 4 osoby w tym stanie, najdłużej 47 dni.

             ⚠️ KOMUNIKAT MÓWI JEDNĄ RZECZ. „Połączenie działa, ale nie widzimy
             treningów" byłoby powtórzeniem błędu, który zmylił Maćka na ekranie
             po OAuth: dwa sprzeczne zdania obok siebie, bez wskazania, czyje to
             jest i co z tym zrobić.

             ⚠️ ŚWIADOMIE NIE MÓWIMY „ostatni krok" — decyzja Filipa z 20.08.2026.
             Po stronie intervals.icu może zostać jeszcze synchronizacja z Garminem,
             której NIE KONTROLUJEMY i o której nic nie wiemy. Obietnica „to już
             koniec" byłaby dokładnie tą samą klasą co „Połączono ✓" przy stojącej
             rurze: zdaniem o cudzym systemie, którego nie mamy jak sprawdzić.
             Stan nazwany neutralnie ma tę przewagę, że nie może się zdezaktualizować.

             ⚠️ ŻÓŁTY ZOSTAJE TUTAJ, badge nie zmienia koloru — informacja żyje
             tam, gdzie człowiek i tak zagląda po szczegóły. To nie jest alarm
             ani powiadomienie: zero pushy, zero maili, zero crona. */
          const st2 = await this.stanDosylania(opts.athleteId, st.od_kiedy);
          const brak = (st2.dosyla === false && !st.tokenMartwy) ?
            '<div class="wc-brak">'
            + '<div class="wc-brak-h">Konto połączone</div>'
            + '<div class="wc-brak-p">Zostało podłączyć zegarek po stronie intervals.icu.</div>'
            + '<a class="wc-icu-link" href="' + window.ICU_POLACZENIA_URL + '" target="_blank" rel="noopener noreferrer">Otwórz ustawienia intervals.icu <span class="ik ik-zewnetrzny" aria-hidden="true"></span></a>'
            + '<div class="wc-brak-p">Znajdź swój zegarek (Garmin / Polar / Suunto) i kliknij <b>Connect</b>. Potem wróć i naciśnij ↻ poniżej.</div>'
            + '<div class="wc-brak-d">Od połączenia zapisałeś ' + st2.recznePo + ' ' + WATCH._odmienTrening(st2.recznePo) + ' ręcznie, a z zegarka nie wpadło nic.</div>'
            + helpHtml(false)
            + '</div>' : '';
          /* kreator naprawy (3.11): wiersz intervals_status — bez wiersza nic nie udajemy; „Sprawdź teraz” liczy od nowa */
          const stS = await this.statusSync(opts.athleteId);
          const kreator = this.kreatorHtml(stS, opts.athleteId, rt);
          const brakHtml = kreator && stS && (stS.ogniwo === 'zegarek' || stS.ogniwo === 'garmin') ? '' : brak;   // kreator mówi to samo konkretniej (źródło, kroki) — bez dwóch paneli
          return '<div class="wc-status-wrap" data-athlete="' + opts.athleteId + '"><div class="wc-ok">' + ic + '<span>Połączono <span class="ik ik-ok" aria-hidden="true"></span>' + (d ? ' · od ' + d : '') + '</span>'
            + '<button class="wc-disc" onclick="disconnectIntervals()">Rozłącz</button></div>' + dead + unlock + brakHtml + kreator + '</div>';
        }
        return '<div class="wc-status-connect">'
          + '<button class="wc-btn" onclick="WATCH.odpalOAuth(' + rt + ')">Autoryzuj przez intervals.icu</button>'
          + helpHtml(false)
          + '</div>';
      }
      if (waga === 'badge') {
        // Mała ikona-wskaźnik w topbarze (jak Garmin) — zawsze widoczna, dwa stany.
        if (st.polaczony && st.tokenMartwy) {   // E4: token martwy → żółty ⚠, klik→profil (re-connect); bez ↺ (sync i tak da 401)
          return '<button class="wc-badge wc-badge-warn" title="Zegarek: połączenie wygasło — połącz ponownie" '
            + 'onclick="location.href=\'profil.html?open=icu\'">' + ic
            + '<span class="wc-badge-warn-dot">⚠</span></button>';
        }
        if (st.polaczony) {
          return '<button class="wc-badge wc-badge-ok" title="Zegarek połączony — status/rozłącz" '
            + 'onclick="location.href=\'profil.html?open=icu\'">' + ic
            + '<span class="wc-badge-check"><span class="ik ik-ok" aria-hidden="true"></span></span>'
            + '<span class="wc-refresh" title="Synchronizuj z zegarkiem" onclick="event.stopPropagation(); WATCH._badgeSync(\'' + opts.athleteId + '\', this)">↺</span></button>';
        }
        return '<button class="wc-badge wc-badge-off" title="Połącz zegarek" '
          + 'onclick="location.href=\'profil.html?open=icu\'">' + ic
          + '<span class="wc-badge-dot">!</span></button>';
      }
      return '';
    },

    // 4) IKONA — prosty smartwatch, theme-aware (var(--accent)), animowalny CSS-em
    iconSvg: function() {
      return '<svg class="wc-icon" width="20" height="20" viewBox="0 0 24 24" fill="none"'
        + ' stroke="var(--accent)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
        + '<rect x="7" y="7" width="10" height="10" rx="2.5"/>'
        + '<path d="M9 7 L9.4 3.6 A1 1 0 0 1 10.4 2.7 L13.6 2.7 A1 1 0 0 1 14.6 3.6 L15 7"/>'
        + '<path d="M9 17 L9.4 20.4 A1 1 0 0 0 10.4 21.3 L13.6 21.3 A1 1 0 0 0 14.6 20.4 L15 17"/>'
        + '<path d="M12 9.8 L12 12 L13.5 13"/></svg>';
    },

    _noop: function() {},

    /* ⚠️ TOAST ZNIKA, WIĘC INFORMACJA MUSI ZOSTAĆ GDZIE INDZIEJ. Bez tego człowiek,
       który zamknie ekran, nie ma jak wrócić do pytania „co się nie zaimportowało".
       Piszemy do `client_errors` — jedyna tabela w tym projekcie, która trwale
       przyjmuje sygnały z klienta (INSERT-only, RLS `auth.uid() = user_id`),
       i którą czyta już `tools/przeglad-bledow.js`.
       ⚠️ Reużywamy `_logClientError`, nie własnego insertu: niesie cap 10/load,
       dedup 60 s i self-swallow. Własny zapis obszedłby wszystkie trzy. */
    _zapiszSladPominietych: function(data) {
      try {
        var lista = (data && data.pominiete) || [];
        if (!lista.length || typeof window._logKlienta !== 'function') return;
        window._logKlienta({
          kind: 'import_pominiety',
          message: 'intervals: ' + (data.pominietych || lista.length) + ' pominietych z '
                 + ((data.synced || 0) + (data.pominietych || 0)) + ' — '
                 + lista.map(function(p){
                     return (p.data || '?') + '/' + (p.external_id || '?') + ': ' + (p.powodCzytelny || p.powod || '?');
                   }).join(' | '),
          source: 'WATCH.sync'
        });
      } catch (_) {}
    },

    /* SSOT komunikatu po imporcie — woła go WATCH.sync i profil.html, żeby zdanie
       o pominiętych wierszach nie istniało w dwóch rozjeżdżających się wersjach. */
    _komunikatSync: function(data, prefiks) {
      var n = (data && data.synced) || 0;
      var pom = (data && data.pominietych) || 0;
      var baza = (prefiks || 'Zsynchronizowano ');
      if (!pom) return baza + n + ' treningów ✓';
      /* ⚠️ POWÓD, NIE SAMA LICZBA. „Dwa pominięte" to zagadka dla kogoś, kto
         właśnie podłączył zegarek. Gdy wszystkie odpadły z tego samego powodu —
         mówimy go wprost; gdy z różnych — mówimy „różne powody", zamiast
         wybierać jeden i sugerować, że tłumaczy całość. */
      var lista = (data && data.pominiete) || [];
      var powody = [];
      for (var i = 0; i < lista.length; i++) {
        var pw = lista[i] && (lista[i].powodCzytelny || lista[i].powod);
        if (pw && powody.indexOf(pw) === -1) powody.push(pw);
      }
      var ogon = powody.length === 1 ? ' (' + powody[0] + ')'
               : powody.length > 1  ? ' (różne powody — szczegóły w Narzędziach)'
               : '';
      return baza + n + ' z ' + (n + pom) + ' treningów — ' + pom
           + (pom === 1 ? ' pominięty' : ' pominięte') + ogon + ' ⚠️';
    },

    // 5) SYNC — SSOT importu z zegarka (reużywa EF intervals-sync); profil-button i badge-↺ wołają to samo
    sync: async function(athleteId, onDone, full) {
      if (!athleteId) return { ok:false, error:'no_athlete' };
      try {
        const { data: { session } } = await sb.auth.getSession();
        if (!session) throw new Error('brak sesji');
        const r = await fetch(window.SB_FN_URL + '/intervals-sync', {
          method: 'POST',
          headers: { 'Content-Type':'application/json', Authorization: 'Bearer ' + session.access_token },
          body: JSON.stringify({ athlete_id: athleteId, full: full === true })
        });
        const data = await r.json();
        if (!data.ok) throw new Error(data.error || 'sync failed');
        /* ⚠️ CZĘŚCIOWY IMPORT MUSI BYĆ WIDOCZNY. Do 19.08.2026 jeden zły wiersz
           wywracał cały import i człowiek dostawał „Błąd synchronizacji"; teraz
           reszta wchodzi, więc komunikat musi powiedzieć ILE i ŻE COŚ ODPADŁO —
           inaczej cicha strata jest gorsza niż głośna awaria. */
        if (window.showToast) showToast(window.WATCH._komunikatSync(data));
        window.WATCH._zapiszSladPominietych(data);
        if (typeof onDone === 'function') onDone(data);
        return data;
      } catch (e) {
        if (window.showToast) showToast('Błąd synchronizacji: ' + (e.message || e));
        return { ok:false, error: String(e.message || e) };
      }
    },

    // badge-↺: spin podczas sync + odświeżenie widoku przez globalny hook _onWatchSynced
    _badgeSync: function(athleteId, el) {
      const badge = el.closest('.wc-badge');
      if (badge && badge.classList.contains('syncing')) return;   // anti-double-click
      if (badge) badge.classList.add('syncing');
      this.sync(athleteId, function(){ if (window._onWatchSynced) window._onWatchSynced(); })
          .finally(function(){ if (badge) badge.classList.remove('syncing'); });
    },

    _injectCss: function() {
      if (document.getElementById('wc-css')) return;
      const s = document.createElement('style'); s.id = 'wc-css';
      s.textContent =
        '.wc-kreator{margin-top:10px;padding:12px;border:1px solid var(--yellow,#e8b840);border-radius:12px;background:rgba(var(--yellow-rgb,232,184,64),.06);font-size:13px;line-height:1.5}.wc-kr-h{font-weight:700;margin-bottom:4px}.wc-kr-p{margin:0 0 8px}.wc-kr-kroki{margin:0 0 10px;padding-left:18px}.wc-kr-kroki li{margin-bottom:6px}.wc-kr-kiedy{margin-top:8px;font-size:11px;opacity:.6}' + 
        '.wc-icon{transition:transform .2s}'
        + '@keyframes wc-pulse{0%,100%{opacity:1}50%{opacity:.5}}'
        + '.watch-pulse .wc-icon{animation:wc-pulse 2.4s ease-in-out infinite}'
        + '.wc-full{text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px}'
        + '.wc-ic-lg .wc-icon{width:40px;height:40px}'
        + '.wc-full .wc-h1{font-size:20px;font-weight:600;color:var(--fg);line-height:1.15}'
        + '.wc-full .wc-sub{font-size:13px;color:var(--muted);line-height:1.55;max-width:300px}'
        + '.wc-btn{width:100%;background:var(--accent);color:#fff;border:none;border-radius:12px;padding:14px;font-family:DM Sans,sans-serif;font-size:11px;letter-spacing:.12em;text-transform:uppercase;cursor:pointer}'
        + '.wc-ghost{background:none;border:none;color:var(--muted);font-family:DM Sans,sans-serif;font-size:12px;cursor:pointer;padding:6px}'
        + '.wc-help{font-size:11px;color:var(--muted);font-family:DM Sans,sans-serif;width:100%;box-sizing:border-box;border:1px solid rgba(var(--accent-rgb),.28);border-radius:12px;padding:12px 14px;background:rgba(var(--accent-rgb),.05)}'
        + '.wc-help>summary{cursor:pointer;color:var(--accent);font-weight:600;font-size:12px;letter-spacing:.02em;list-style:none;display:flex;align-items:center;gap:8px}'
        + '.wc-help>summary::-webkit-details-marker{display:none}'
        + '.wc-help>summary::before{content:"▸";display:inline-block;transition:transform .2s;color:var(--accent)}'
        + '.wc-help[open]>summary::before{transform:rotate(90deg)}'
        + '.wc-adv{margin-top:12px;border:1px solid var(--border);border-radius:12px;padding:10px 14px}'
        + '.wc-adv>summary{cursor:pointer;color:var(--muted);font-family:DM Sans,sans-serif;font-size:10px;letter-spacing:.1em;text-transform:uppercase;list-style:none;display:flex;align-items:center;gap:8px}'
        + '.wc-adv>summary::-webkit-details-marker{display:none}'
        + '.wc-adv>summary::before{content:"▸";display:inline-block;transition:transform .2s}'
        + '.wc-adv[open]>summary::before{transform:rotate(90deg)}'
        + '.wc-adv-body{margin-top:12px}'
        + '.wc-status-connect{display:flex;flex-direction:column;gap:10px}'
        + '.wc-help-body{margin-top:8px;line-height:1.55;color:var(--muted);text-align:left;font-family:inherit;font-size:12px}'
        + '.wc-help-intro{margin:0 0 8px}'
        /* Skrót do połączeń intervals.icu — WEWNĄTRZ kroku, nie zamiast niego.
           `display:block` + margines, żeby na wąskim ekranie nie sklejał się
           z tekstem kroku i był oczywistym celem kciuka (min-height 40 px). */
        + '.wc-icu-link{display:block;margin:8px 0 6px;padding:11px 12px;border-radius:10px;'
        + 'background:var(--accent);color:#fff;text-decoration:none;text-align:center;'
        + 'font-family:DM Sans,sans-serif;font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:600}'
        + '.wc-icu-co{display:block;margin:0 0 8px;font-size:11px;line-height:1.5;color:var(--muted)}'
        /* Panel „nie dosyła". Żółty jak `wc-dead` — ta sama waga wizualna, bo to
           ta sama klasa zdarzenia: połączenie jest, ale nic z niego nie wynika. */
        + '.wc-brak{margin-top:8px;padding:12px;border:1px solid var(--yellow,#e8b840);border-radius:12px;background:rgba(var(--yellow-rgb,232,184,64),.06);text-align:left}'
        + '.wc-brak-h{font-family:DM Sans,sans-serif;font-size:11px;letter-spacing:.06em;color:var(--yellow,#e8b840);margin-bottom:6px;font-weight:600}'
        + '.wc-brak-p{font-size:12px;line-height:1.55;color:var(--fg2,#c9c5d0);margin-bottom:8px}'
        + '.wc-brak-d{font-size:10px;line-height:1.5;color:var(--muted);font-family:DM Sans,sans-serif;margin:2px 0 10px}'
        + '.wc-help-steps{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:9px}'
        + '.wc-help-steps li{padding-left:2px}'
        + '.wc-help-steps b{color:var(--fg)}'
        + '.wc-help-done{margin:10px 0 4px;color:var(--accent);font-weight:600}'
        + '.wc-help-support{margin:0}'
        + '.wc-help-img{display:block;width:100%;max-width:280px;margin:10px auto 4px;border-radius:10px;border:1px solid var(--border)}'
        + '.wc-medium{display:flex;align-items:center;gap:12px}'
        + '.wc-medium .wc-txt{flex:1;display:flex;flex-direction:column}'
        + '.wc-medium .wc-txt b{font-size:13px;color:var(--fg)}.wc-medium .wc-txt span{font-size:11px;color:var(--muted)}'
        + '.wc-btn-sm{background:var(--accent);color:#fff;border:none;border-radius:10px;padding:9px 14px;font-family:DM Sans,sans-serif;font-size:10px;letter-spacing:.1em;text-transform:uppercase;cursor:pointer}'
        + '.wc-light{display:flex;align-items:center;gap:8px;width:100%;background:rgba(var(--accent-rgb),.08);border:1px solid rgba(var(--accent-rgb),.25);border-radius:10px;padding:10px 12px;cursor:pointer}'
        + '.wc-light-txt{font-size:12px;color:var(--accent);font-weight:500}'
        + '.wc-ok{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--fg)}'
        + '.wc-disc{margin-left:auto;font-size:10px;font-family:DM Sans,sans-serif;color:var(--muted);background:none;border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:6px 10px;cursor:pointer}';
      s.textContent +=
        '.wc-badge{position:relative;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;border:1px solid var(--border);background:linear-gradient(135deg,rgba(255,255,255,.06),rgba(255,255,255,.02));transition:all .25s ease}'
        + '.wc-badge:hover{border-color:rgba(var(--accent-rgb),.5);background:linear-gradient(135deg,rgba(var(--accent-rgb),.10),rgba(var(--accent-rgb),.03));box-shadow:0 0 18px rgba(var(--accent-rgb),.18);transform:scale(1.04)}'
        + '.wc-badge:hover .wc-icon{stroke:var(--accent)}'
        + '.wc-badge .wc-icon{width:18px;height:18px}'
        + '.wc-badge-off{border-color:rgba(var(--accent-rgb),.45);background:linear-gradient(135deg,rgba(var(--accent-rgb),.10),rgba(var(--accent-rgb),.03))}'
        + '.wc-badge-off .wc-icon{animation:wc-pulse 2.4s ease-in-out infinite}'
        + '.wc-badge-ok{opacity:.55}'
        + '.wc-badge-ok:hover{opacity:1}'
        + '.wc-badge-ok .wc-icon{stroke:var(--muted)}'
        + '.wc-badge-dot{position:absolute;top:-3px;right:-3px;min-width:14px;height:14px;background:var(--accent);border:2px solid var(--bg);border-radius:7px;font-size:8px;font-weight:700;color:#fff;display:flex;align-items:center;justify-content:center;font-family:DM Sans,sans-serif;line-height:1;padding:0 2px}'
        + '.wc-badge-check{position:absolute;bottom:-2px;right:-2px;width:13px;height:13px;background:var(--green,#3db870);border:2px solid var(--bg);border-radius:50%;font-size:8px;font-weight:700;color:#fff;display:flex;align-items:center;justify-content:center;line-height:1}'
        + '.wc-badge-warn{border-color:rgba(var(--yellow-rgb,232,184,64),.6);background:linear-gradient(135deg,rgba(var(--yellow-rgb,232,184,64),.16),rgba(var(--yellow-rgb,232,184,64),.04))}'
        + '.wc-badge-warn .wc-icon{stroke:var(--yellow,#e8b840);animation:wc-pulse 2.4s ease-in-out infinite}'
        + '.wc-badge-warn-dot{position:absolute;top:-3px;right:-3px;min-width:14px;height:14px;background:var(--yellow,#e8b840);border:2px solid var(--bg);border-radius:7px;font-size:9px;font-weight:700;color:#1a1a24;display:flex;align-items:center;justify-content:center;line-height:1;padding:0 1px}';
      s.textContent +=
        '.wc-refresh{display:inline-flex;align-items:center;justify-content:center;margin-left:3px;font-size:13px;line-height:1;color:var(--muted);cursor:pointer;opacity:.75;transition:opacity .2s}'
        + '.wc-refresh:hover{opacity:1;color:var(--accent)}'
        + '.wc-badge.syncing .wc-refresh{animation:wc-spin .8s linear infinite}'
        + '@keyframes wc-spin{to{transform:rotate(360deg)}}';
      document.head.appendChild(s);
    }
  };

  // ═══════════════════════════════════════════════════════════════════
  // window.NAV — SSOT dolnej nawigacji (wzorem WATCH). CSS w theme.css
  // (.bottom-nav/.nav-it/.nav-lbl — kanon Fork A z nutrition). N0: skeleton,
  // jeszcze NIEWPIĘTY w ekrany (czysty dodatek, no-op na prodzie — lokalne
  // reguły nav per plik wygrywają w kaskadzie do czasu migracji).
  // render(activeId, {role,athleteId,onLog}) → HTML <nav>.
  // ═══════════════════════════════════════════════════════════════════
  window.NAV = {
    _ic: {
      home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
      plan:'<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
      food:'<path d="M19 11 c 0 6 -3 10 -7 10 c -4 0 -7 -4 -7 -10 c 0 -3 2 -5 5 -5 c 1 0 2 1 2 1 c 0 0 1 -1 2 -1 c 3 0 5 2 5 5 z"/><path d="M12 2 C 14 4, 14 6, 12 7 C 10 6, 10 4, 12 2"/>',
      forma:'<path d="M3 3v18h18"/><path d="M7 14l4-4 4 4 5-5"/>',
      social:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      profil:'<circle cx="12" cy="8" r="4"/><path d="M6 20v-2a6 6 0 0 1 12 0v2"/>',
      analytics:'<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
      msgs:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
      roster:'<circle cx="8" cy="8" r="3.2"/><path d="M2.5 20v-1.2a4.2 4.2 0 0 1 4.2-4.2h2.6a4.2 4.2 0 0 1 4.2 4.2V20"/><line x1="16" y1="9" x2="21.5" y2="9"/><line x1="16" y1="14" x2="21.5" y2="14"/>',
      settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>'
    },
    _svg: function(k){ return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">' + (this._ic[k] || '') + '</svg>'; },
    _here: function(){ try { return (location.pathname.split('/').pop() || '') + location.search; } catch(e){ return ''; } },
    _item: function(o){
      var cls = 'nav-it' + (o.active ? ' active' : '');
      var attr;
      if (o.onLocal) attr = 'href="#" onclick="' + o.onLocal + ';return false;"';    // pozycja in-page (opts.local) — nie opuszcza ekranu
      else if (o.onLog) attr = 'href="#" onclick="' + o.onLog + '();return false;"';
      else if (o.target === this._here()) attr = 'href="' + o.target + '" onclick="return false;"'; // ta sama strona → nie przeładowuj
      else attr = 'href="' + o.target + '"';
      var icon = o.logo
        ? '<div style="width:48px;height:48px;border-radius:50%;overflow:hidden;margin-top:-18px;box-shadow:0 0 20px rgba(var(--accent-rgb),0.6);"><img src="' + (window.assetUrl ? window.assetUrl('bm-nav.webp') : '') + '" style="width:100%;height:100%;object-fit:cover;" onerror="this.parentElement.style.background=\'var(--accent)\';this.style.display=\'none\'"></div>'
        : this._svg(o.icon);
      return '<a class="' + cls + '" data-navid="' + o.id + '" ' + attr + (o.title ? ' title="' + o.title + '"' : '') + '>' + icon + '<div class="nav-lbl"' + (o.logo ? ' style="margin-top:2px;"' : '') + '>' + o.label + '</div></a>';
    },
    // JEDNO źródło kolejności pozycji per rola (używa render ORAZ window.SWIPE — bez dwóch prawd).
    items: function(role, opts){
      opts = opts || {};
      if (role === 'coach') {
        // Kanon coach = 5 sekcji trenera (in-page na trener.html przez opts.local; href-fallback na profil/kalendarz)
        return [
          {id:'home', label:'Zawodnicy', target:'trener.html', icon:'roster'},
          {id:'plan', label:'Plan', target:'kalendarz.html?role=coach', icon:'plan'},
          {id:'analytics', label:'Analityka', target:'trener.html?tab=analytics', icon:'analytics'},
          {id:'msgs', label:'Czat', target:'trener.html?tab=msgs', icon:'msgs'},
          {id:'social', label:'Społeczność', target:'trener.html?tab=social', icon:'social'},
          {id:'settings', label:'Ustawienia', target:'trener.html?tab=settings', icon:'settings'}
        ];
      }
      // Podgląd trenera: gdy bieżący URL ma ?from=trener (lub przekazano opts.from) — propaguj go do WSZYSTKICH
      // targetów athlety, żeby swipe/nav między ekranami nie gubił kontekstu podglądu (trener nie wypadał z widoku zawodnika).
      var from = (opts.from !== undefined) ? opts.from
                 : (function(){ try { return new URLSearchParams(location.search).get('from') === 'trener' ? 'trener' : null; } catch(e){ return null; } })();
      function wf(t){ return (from && t) ? (t + (t.indexOf('?') >= 0 ? '&' : '?') + 'from=' + from) : t; }
      var prof = opts.athleteId ? ('profil.html?id=' + opts.athleteId) : 'profil.html';
      return [
        {id:'home', label:'Dziś', target:wf('zawodnik.html'), icon:'home'},
        {id:'plan', label:'Plan', target:wf('kalendarz.html?role=athlete'), icon:'plan'},
        {id:'food', label:'Jedzenie', target:wf('nutrition.html'), icon:'food', title:'Odżywianie'},
        {id:'log', label:'Log', logo:true, target:wf('zawodnik.html?log=1'), onLog:(opts.onLog || null)},
        {id:'forma', label:'Forma', target:wf('zawodnik.html?tab=forma'), icon:'forma'},
        {id:'social', label:'Społeczność', target:wf('zawodnik.html?tab=social'), icon:'social'},
        {id:'profil', label:'Profil', target:wf(prof), icon:'profil'}
      ];
    },
    render: function(activeId, opts){
      opts = opts || {};
      var items = this.items(opts.role, opts);
      var self = this;
      return '<nav class="bottom-nav">' + items.map(function(it){ it.active = (it.id === activeId); it.onLocal = (opts.local && opts.local[it.id]) || null; return self._item(it); }).join('') + '</nav>';
    },
    // Zarządzanie active z zewnątrz (in-page sekcje) — class-based, kolory z theme.css, zero dotykania atrybutów svg.
    setActive: function(id){
      try {
        var nav = document.querySelector('.bottom-nav');
        if (!nav) return;
        var els = nav.querySelectorAll('[data-navid]');
        for (var i = 0; i < els.length; i++){ els[i].classList.toggle('active', els[i].getAttribute('data-navid') === id); }
      } catch(e){}
    },
    // ── Strony publiczne bez theme.css (bieg.html, dla-fabianka.html; 23.11, blizna-341): pasek TYLKO dla zalogowanych.
    //    Bez sesji: zero zapytań i zero zmian w DOM (strona jak dotąd). Rola jak w races.html: trener bez wiersza zawodnika → pasek trenera;
    //    konto trener + zawodnik → pasek trenera tylko po wejściu z trener.html, inaczej zawodnika. Strona sama nie czyta tabel (blizna-235): robi to NAV.
    //    Style to kopia reguł paska z theme.css (cały theme.css zmieniłby wygląd strony); test pilnuje zgodności z theme.css.
    _cssBezMotywu: ".bottom-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:420px;background:rgba(7,7,11,0.92);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);border-top:1px solid rgba(255,255,255,0.07);border-radius:28px 28px 0 0;display:flex;padding:10px 6px calc(22px + env(safe-area-inset-bottom, 0px));z-index:50;box-shadow:0 -8px 40px rgba(0,0,0,0.5);}"
      + ".nav-it{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:4px 2px;cursor:pointer;text-decoration:none;position:relative;transition:opacity 0.15s;-webkit-tap-highlight-color:transparent;}"
      + ".nav-it svg{width:22px;height:22px;stroke:var(--muted,#8a8798);stroke-width:1.7;transition:stroke 0.15s;}"
      + ".nav-lbl{font-size:9px;letter-spacing:0.06em;text-transform:uppercase;color:var(--muted,#8a8798);font-family:'DM Sans',sans-serif;white-space:nowrap;transition:color 0.15s;}"
      + "#nav-mount{ position:relative; z-index:50; }"
      + ".bottom-nav,.bottom-nav *{box-sizing:border-box;}"
      + "body.z-paskiem main{padding-bottom:calc(112px + env(safe-area-inset-bottom, 0px));}",
    rolaKonta: async function(uid){
      var sb = window.sb;
      function q(f){ try { return Promise.resolve(f()).then(function(r){ return r && !r.error ? r.data : null; }, function(){ return null; }); } catch(e){ return Promise.resolve(null); } }
      var w = await Promise.all([
        q(function(){ return sb.from('athletes').select('id').eq('user_id', uid).maybeSingle(); }),
        q(function(){ return sb.from('coaches').select('id').eq('id', uid).maybeSingle(); })
      ]);
      var athleteId = w[0] && w[0].id ? w[0].id : null, trener = !!(w[1] && w[1].id), zTrenera = false;
      try { zTrenera = /\/trener\.html$/.test(new URL(document.referrer).pathname); } catch(e){}
      var rola = trener && (!athleteId || zTrenera) ? 'coach' : 'athlete';
      return { rola: rola, athleteId: rola === 'athlete' ? athleteId : null };
    },
    zamontujDlaZalogowanych: async function(){
      var sb = window.sb, s = null;
      if (!sb || !sb.auth || document.getElementById('nav-mount')) return null;
      try { var r = await sb.auth.getSession(); s = r && r.data ? r.data.session : null; } catch(e){ s = null; }
      if (!s || !s.user || !s.user.id) return null;
      var k = await this.rolaKonta(s.user.id);
      if (document.getElementById('nav-mount')) return null;
      var st = document.createElement('style'); st.id = 'nav-css-bez-motywu'; st.textContent = this._cssBezMotywu; document.head.appendChild(st);
      var m = document.createElement('div'); m.id = 'nav-mount'; m.innerHTML = this.render(null, { role: k.rola, athleteId: k.athleteId }); document.body.appendChild(m);
      document.body.classList.add('z-paskiem');
      return k;
    }
  };

  // ═══ SWIPE — gest lewo/prawo między pozycjami nav (S0 szkielet; ZERO wpięć = no-op) ═══
  //   Kolejność bierze z NAV.items(role) (jedno źródło). Strona woła SWIPE.attach() w S1.
  //   attach({ items, activeId, onLocal, local }):
  //     items    = NAV.items(role, opts)  — kolejność
  //     activeId = string | function()    — bieżąca pozycja (null → gest nieaktywny)
  //     onLocal(id) = callback dla pozycji in-page (SWIPE nie zna showSection)
  //     local    = mapa {id:...} jak w NAV.render — które pozycje są in-page (reszta = href)
  window.SWIPE = {
    _enabled: function(){
      try { return localStorage.getItem('bm_swipe') !== 'off' && ('ontouchstart' in window); }
      catch(e){ return false; }
    },
    // ── DEBUG MODE (za flagą localStorage.bm_swipe_debug==='1'; włącz z telefonu przez ?swipedebug=1) ──
    _dbgOn: function(){ try { return localStorage.getItem('bm_swipe_debug') === '1'; } catch(e){ return false; } },
    _sel: function(el){
      if (!el || !el.tagName) return '?';
      var s = el.tagName.toLowerCase();
      if (el.id) s += '#' + el.id;
      if (el.className && typeof el.className === 'string') { var c = el.className.trim().split(/\s+/).slice(0,2).join('.'); if (c) s += '.' + c; }
      return s;
    },
    _dbg: function(msg){
      if (!this._dbgOn()) return;
      try {
        var o = document.getElementById('_swipe_dbg');
        if (!o) {
          o = document.createElement('div'); o.id = '_swipe_dbg';
          o.style.cssText = 'position:fixed;left:8px;right:8px;bottom:96px;z-index:2147483647;background:rgba(0,0,0,0.92);color:#4ade80;font:600 11px/1.45 monospace;padding:9px 11px;border-radius:8px;border:1px solid #4ade80;white-space:pre-wrap;word-break:break-word;pointer-events:none;box-shadow:0 4px 20px rgba(0,0,0,0.5);';
          document.body.appendChild(o);
        }
        o.textContent = '🖐 ' + msg;
        o.style.opacity = '1';
        clearTimeout(this._dbgT);
        this._dbgT = setTimeout(function(){ if (o) o.style.opacity = '0'; }, 2000);
      } catch(e){}
    },
    _scrollableX: function(el){
      try {
        var ox = getComputedStyle(el).overflowX;
        // Blokuj tylko REALNY poziomy scroller: overflow-x auto/scroll ORAZ treść szersza niż kontener.
        // (Sam scrollWidth>clientWidth daje false-positive na overflow:hidden — np. karty Ustawień trenera → blokowały swipe.)
        if ((ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 4) return true;
      } catch(e){}
      return false;
    },
    // Kierunek gestu wg WSPÓLNYCH progów (attach + attachEl — zero zdublowanych 60/600).
    //   1 = swipe w lewo (następny), -1 = swipe w prawo (poprzedni), 0 = brak.
    _dir: function(dx, dy, dt){
      if (Math.abs(dx) < 60 || Math.abs(dx) <= 2 * Math.abs(dy) || dt >= 600) return 0;
      return dx < 0 ? 1 : -1;
    },
    // Guard po ścieżce target→góra: (a) poziomy scroller, (b) canvas, (c) input/textarea/select/contenteditable.
    //   checkModalZ=true → dodatkowo blokuj wewnątrz fixed z-index>=300 (tylko document-level attach).
    _blockedEl: function(target, checkModalZ){
      var el = target;
      while (el && el !== document.body) {
        var tag = (el.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') { this._blockReason = 'input(' + this._sel(el) + ')'; return true; } // (c) — canvas ZDJĘTY
        if (el.isContentEditable) { this._blockReason = 'contenteditable(' + this._sel(el) + ')'; return true; }   // (c)
        if (this._scrollableX(el)) { this._blockReason = 'scrollableX(' + this._sel(el) + ')'; return true; }      // (a) poziomy scroller
        if (checkModalZ) {                                                 // (d) wysoki modal fixed z-index>=300
          try { var cs = getComputedStyle(el); if (cs.position === 'fixed' && parseInt(cs.zIndex, 10) >= 300) { this._blockReason = 'modalZ(' + this._sel(el) + ')'; return true; } } catch(e){}
        }
        el = el.parentElement;
      }
      return false;
    },
    // Pełny guard dla document-level attach (nav-swipe): wyłączony / otwarty modal + _blockedEl z modal-z.
    _blocked: function(target){
      if (!this._enabled()) { this._blockReason = 'disabled'; return true; }                     // (e) wyłączony / brak touch
      if (document.querySelector('.add-overlay.open')) { this._blockReason = 'add-overlay.open'; return true; }  // (d) bottom-sheet
      var gm = document.getElementById('goal-modal');
      if (gm) { try { if (getComputedStyle(gm).display !== 'none') { this._blockReason = 'goal-modal'; return true; } } catch(e){} }  // (d) modal celu
      return this._blockedEl(target, true);
    },
    attach: function(opts){
      opts = opts || {};
      var self = this;
      if (!self._enabled()) return;                                        // no-op gdy wyłączony/desktop
      var items = (opts.items || []).filter(function(it){ return it.id !== 'log'; }); // log slot pomijany
      var getActive = (typeof opts.activeId === 'function') ? opts.activeId : function(){ return opts.activeId; };
      var onLocal = (typeof opts.onLocal === 'function') ? opts.onLocal : function(){};
      var localMap = opts.local || {};
      var blockWhen = (typeof opts.blockWhen === 'function') ? opts.blockWhen : null;  // opcjonalny twardy gate (np. otwarty arkusz dnia); brak = wstecznie zgodne
      var sx = 0, sy = 0, st = 0, tracking = false, blocked = false;

      document.addEventListener('touchstart', function(e){
        tracking = false; blocked = false;
        if (!e.touches || e.touches.length !== 1) { blocked = true; self._blockReason = 'multitouch'; return; }
        if (blockWhen && blockWhen()) { blocked = true; self._blockReason = 'blockWhen'; return; }  // (f) strona-specyficzny gate (S3: arkusz dnia)
        if (self._blocked(e.target)) { blocked = true; return; }            // _blocked ustawia _blockReason
        var t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); tracking = true;
      }, { passive: true });

      document.addEventListener('touchend', function(e){
        if (blocked) { self._dbg('BLOCKED: ' + (self._blockReason || '?')); return; }  // _dbg no-op bez flagi = zero zmian zachowania
        if (!tracking) return;
        tracking = false;
        var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
        var dx = t.clientX - sx, dy = t.clientY - sy, dt = Date.now() - st;
        var dir = self._dir(dx, dy, dt);
        if (!dir) { self._dbg('IGNORED: dx=' + Math.round(dx) + ' dy=' + Math.round(dy) + ' t=' + dt + 'ms'); return; }
        var active = getActive();
        if (active == null) { self._dbg('GESTURE dir=' + dir + ' ale activeId=null (martwy)'); return; }
        var idx = -1;
        for (var i = 0; i < items.length; i++) { if (items[i].id === active) { idx = i; break; } }
        if (idx < 0) { self._dbg('GESTURE dir=' + dir + ' active=' + active + ' — brak w items'); return; }
        var ni = (idx + dir + items.length) % items.length;               // ZAWIJANIE (karuzela): ostatnia↔pierwsza; tylko nav-swipe (attach), day-swipe (attachEl) bez zawijania
        var it = items[ni];
        self._dbg('GESTURE: ' + active + ' dir=' + dir + ' → ' + it.id + ' (' + (localMap[it.id] ? 'local' : ('href ' + it.target)) + ')');
        if (localMap[it.id]) onLocal(it.id);                               // in-page → callback
        else if (it.target) {
          try { sessionStorage.setItem('bm_vt_dir', dir === 1 ? 'fwd' : 'back'); } catch(e){}  // ETAP2: kierunek VT-slide dla nowej strony (odczyt w pagereveal); dir tu W ZASIĘGU
          if (self._dbgOn()) { var _t = it.target; setTimeout(function(){ location.href = _t; }, 1600); }  // debug: pokaż toast przed nawigacją
          else location.href = it.target;                                  // normalnie: natychmiast
        }
      }, { passive: true });
    },
    // Gest lewo/prawo NA ELEMENCIE (np. arkusz dnia). Współdzieli progi (_dir) i guardy (_blockedEl)
    //   z attach — WYJĄTEK: bez modal-z (el sam JEST w overlayu). stopPropagation po rozpoznaniu.
    //   opts: { onLeft, onRight, blockSelector }  (onLeft = swipe w lewo, np. następny dzień)
    attachEl: function(el, opts){
      opts = opts || {};
      var self = this;
      if (!el || !self._enabled()) return;
      var onLeft = (typeof opts.onLeft === 'function') ? opts.onLeft : function(){};
      var onRight = (typeof opts.onRight === 'function') ? opts.onRight : function(){};
      var blockSel = opts.blockSelector || null;
      var sx = 0, sy = 0, st = 0, tracking = false, blocked = false;

      el.addEventListener('touchstart', function(e){
        tracking = false; blocked = false;
        if (!e.touches || e.touches.length !== 1) { blocked = true; return; }
        if (!self._enabled()) { blocked = true; return; }
        if (blockSel && e.target.closest && e.target.closest(blockSel)) { blocked = true; return; }  // jawne wyłączenie (np. galeria)
        if (self._blockedEl(e.target, false)) { blocked = true; return; }  // bez modal-z (el JEST w overlayu)
        var t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); tracking = true;
        e.stopPropagation();   // zabierz gest document-level nav-swipe od startu (pas do blockWhen z części B)
      }, { passive: true });

      el.addEventListener('touchend', function(e){
        if (!tracking || blocked) return;
        tracking = false;
        var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
        var dir = self._dir(t.clientX - sx, t.clientY - sy, Date.now() - st);
        if (!dir) return;
        e.stopPropagation();                                               // nie oddawaj gestu document-level nav-swipe
        if (dir === 1) onLeft(); else onRight();
      }, { passive: true });
    }
  };

  // ── ETAP2: kierunkowy VT slide — ODCZYT kierunku na NOWEJ stronie ──────────
  //   pagereveal odpala PRZED pierwszym renderem/animacją cross-doc VT → atrybut
  //   na :root zdąży, zanim VT policzy keyframes. sb.js to KLASYCZNY parser-blocking
  //   <script src> w <body> (bez defer/async) → wykonuje się w trakcie parsowania,
  //   PRZED pierwszą okazją renderu → ten listener rejestruje się ZANIM pagereveal
  //   poleci. Failure-safe: gdyby (kiedyś) się spóźnił / brak dir → atrybut nie
  //   wchodzi → zostaje cross-fade z ETAPU 1. NIGDY zły kierunek.
  /* PRZEJSCIE CROSS-DOKUMENTOWE MA DWA ZDARZENIA, KAZDE Z WLASNYM `finished`:
     `pageswap` na STARYM dokumencie i `pagereveal` na NOWYM. Oba odrzucaja,
     gdy przegladarka pominie przejscie — a `@view-transition{navigation:auto}`
     w theme.css sprawia, ze przejscie powstaje przy KAZDEJ nawigacji w obrebie
     originu. Do 15.08.2026 nasluchiwalismy wylacznie `pagereveal`, i to tylko
     przy swipie, wiec odrzucenia z pozostalych sciezek nie mialy odbiorcy. */
  /* 23.11 (blizna-347): pominiete przejscie moze odrzucic KAZDA z trzech obietnic obiektu przejscia — ready, finished i updateCallbackDone.
     Do 23.11 lapalismy tylko `finished`, a client_errors dalej dostawal „Transition was skipped…”, „…Viewport size changed” (Android, zmiana
     rozmiaru w trakcie animacji) i Safari „skipTransition() was called” (7 dni: 44 wpisy). Oznaczamy wszystkie trzy jako obsluzone. */
  function _vtPolknij(vt, klucze) {
    (klucze || ['ready', 'finished', 'updateCallbackDone']).forEach(function(k){
      try { var p = vt && vt[k]; if (p && typeof p.catch === 'function') p.catch(function(){}); } catch(_){}
    });
  }
  window.addEventListener('pageswap', function(e){
    /* Stary dokument znika za chwile — nie ma tu czego sprzatac, chodzi
       WYLACZNIE o oznaczenie odrzucen jako obsluzonych. */
    try { if (e && e.viewTransition) _vtPolknij(e.viewTransition); } catch(_){}
  });

  window.addEventListener('pagereveal', function(e){
    if (!e || !e.viewTransition) return;                    // brak aktywnej cross-doc VT (fallback / same-doc)
    _vtPolknij(e.viewTransition, ['ready', 'updateCallbackDone']);   // 23.11 (blizna-347): finished ma nizej wlasny .catch() przed .finally() (sprzatanie atrybutu)
    var d = null;
    try { d = sessionStorage.getItem('bm_vt_dir'); sessionStorage.removeItem('bm_vt_dir'); } catch(_){}
    /* !! NIE MA TU WCZESNEGO WYJSCIA — I TO JEST CALA NAPRAWA.
       Poprzednia wersja wracala w tym miejscu przy nawigacji nie-swipe, ZANIM
       cokolwiek przypiela do `finished`. Promise przegladarki i tak odrzucal
       przy pominietym przejsciu, tylko juz bez odbiorcy.
       Warunkowany jest ATRYBUT, nie przypiecie handlera — animacja zostaje
       bit w bit ta sama: `data-vt-dir` wchodzi wylacznie przy swipie, wiec
       zwykla nawigacja nadal dostaje cross-fade z ETAPU 1.
       ZMIERZONE, ze poprzednia poprawka nie dzialala: build 13318c5 (ten
       Z `.catch()`) nadal produkowal wiersze, bo handler do niego nie dochodzil.
       Patrz .ai/LEKCJE.md #9. */
    var kierunkowa = (d === 'fwd' || d === 'back');
    if (kierunkowa) document.documentElement.setAttribute('data-vt-dir', d);
    /* finished ODRZUCA, gdy przejscie zostanie pominiete albo przerwane.
       .finally() przepuszcza odrzucenie dalej, a try/catch lapie wylacznie rzut
       synchroniczny — stad 42 unhandledrejection u 7 osob w 7 dni w client_errors
       ("Transition was skipped", "Skipping view transition...", "aborted because
       of invalid state"). Pominiete przejscie NIE JEST bledem, wiec polykamy je
       cicho; .catch() PRZED .finally(), zeby sprzatanie atrybutu wykonalo sie
       w obu przypadkach — i zeby `.finally()` nie zwrocil DRUGIEGO, juz
       nieobsluzonego odrzucenia. */
    try { e.viewTransition.finished
            .catch(function(){})
            .finally(function(){ if (kierunkowa) document.documentElement.removeAttribute('data-vt-dir'); }); }
    catch(_){ if (kierunkowa) document.documentElement.removeAttribute('data-vt-dir'); }
  });

  // Włącznik debug z URL (telefon bez konsoli): ?swipedebug=1 → flaga on (persist w localStorage), ?swipedebug=0 → off.
  (function(){ try { var d = new URLSearchParams(location.search).get('swipedebug'); if (d === '1') localStorage.setItem('bm_swipe_debug','1'); else if (d === '0') localStorage.removeItem('bm_swipe_debug'); } catch(e){} })();

  // ─── IKONY POGODY 3D — weather_code/cloud_pct → slug (home + kalendarz) ───
  // Chmury = wariant dark (wygrał A/B 2026-06-17). Opady/burza/śnieg/mgła z code; clear-spectrum (0-3) z cloud_pct.
  window.wxIcon = function(code, cloudPct){
    code = Number(code);
    if (code >= 95) return 'wx-storm';                                  // burza
    if ([71,73,75,77,85,86].indexOf(code) !== -1) return 'wx-snow';     // śnieg
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'wx-rain'; // mżawka/deszcz/przelotne
    if (code === 45 || code === 48) return 'wx-fog';                    // mgła
    // clear-spectrum (0-3): preferuj cloud_pct; gdy brak (np. stary cache sprzed EF v3) → fallback z weather_code
    if (cloudPct == null) {
      if (code === 0) return 'wx-sun';
      if (code === 1) return 'wx-mostly-sun';
      if (code === 2) return 'wx-partly';
      return 'wx-cloud';                                                // code 3 + nieznane
    }
    const c = Number(cloudPct);                                        // clear-spectrum wg zachmurzenia
    if (c < 25) return 'wx-sun';
    if (c < 55) return 'wx-mostly-sun';
    if (c < 80) return 'wx-partly';
    return 'wx-cloud';
  };
  // Zwraca <img> ikony pogody; przy 404/braku helpera → emoji fallback (data-fb, bez JS-in-attr footguna).
  window.wxImg = function(code, cloudPct, emojiFallback, sizePx){
    if (!window.wxIcon || !window.assetUrl) return emojiFallback || '';
    const sz = sizePx || 32;
    const fb = (emojiFallback || '').replace(/"/g, '');
    return '<img src="' + window.assetUrl('icon-' + window.wxIcon(code, cloudPct) + '.webp') +
      '" alt="" data-fb="' + fb + '" style="width:' + sz + 'px;height:' + sz +
      'px;object-fit:contain;vertical-align:middle;" onerror="this.replaceWith(document.createTextNode(this.dataset.fb||\'\'))">';
  };

  // Wykrywanie ukrytego roweru: bieg ≥15km & pace <3:20/km = niemożliwe dla człowieka (zero false-positive).
  // NIE auto-filtr (pole pace brudne) — tylko soft-warning przy logowaniu.
  window.looksLikeBike = function(type, distKm, paceStr) {
    if (!window.isRunType(type)) return false;          // nie-bieg → już Zastępczy/itd.
    const d = parseFloat(distKm);
    if (!(d >= 15)) return false;                        // krótkie → możliwy sprint/interwał
    const m = /^(\d{1,2}):(\d{2})/.exec((paceStr || '').trim());
    if (!m) return false;                                // brak/zły pace → nie oceniamy
    const sec = (+m[1]) * 60 + (+m[2]);
    return sec > 0 && sec < 200;                         // < 3:20/km
  };

  // ── validateWorkoutSteps — walidacja trainings.steps wg BiegaMy_workout_steps_schema.md ──
  // Zwraca { ok:boolean, errors:string[], stepCount:number }. stepCount = kroki po rozwinięciu repeatów (limit Garmina ≤50).
  window.validateWorkoutSteps = (function () {
    var STEP_KINDS = ['warmup', 'run', 'recovery', 'rest', 'cooldown'];
    var DUR_TYPES = ['distance', 'time', 'open'];
    var TGT_TYPES = ['none', 'pace', 'hr', 'hr_zone'];
    var MAX_STEPS = 50;
    function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
    function isPosInt(n) { return isInt(n) && n > 0; }
    function validateDuration(d, path, errs) {
      if (!d || typeof d !== 'object') { errs.push(path + '.duration: brak/zły typ'); return; }
      if (DUR_TYPES.indexOf(d.type) === -1) { errs.push(path + '.duration.type nieprawidłowy: ' + d.type); return; }
      if (d.type === 'distance') { if (!isPosInt(d.m)) errs.push(path + '.duration.m musi być dodatnią liczbą całkowitą (metry)'); }
      else if (d.type === 'time') { if (!isPosInt(d.s)) errs.push(path + '.duration.s musi być dodatnią liczbą całkowitą (sekundy)'); }
    }
    function validateTarget(t, path, errs) {
      if (!t || typeof t !== 'object') { errs.push(path + '.target: brak/zły typ'); return; }
      if (TGT_TYPES.indexOf(t.type) === -1) { errs.push(path + '.target.type nieprawidłowy: ' + t.type); return; }
      if (t.type === 'pace') {
        if (!isPosInt(t.min_s_per_km) || !isPosInt(t.max_s_per_km)) { errs.push(path + '.target pace: min/max_s_per_km muszą być dodatnimi int'); return; }
        if (t.min_s_per_km > t.max_s_per_km) errs.push(path + '.target pace: min_s_per_km (szybsza) musi być ≤ max_s_per_km (wolniejsza)');
      } else if (t.type === 'hr') {
        if (!isPosInt(t.min_bpm) || !isPosInt(t.max_bpm)) { errs.push(path + '.target hr: min/max_bpm muszą być dodatnimi int'); return; }
        if (t.min_bpm > t.max_bpm) errs.push(path + '.target hr: min_bpm ≤ max_bpm');
      } else if (t.type === 'hr_zone') {
        if (!isInt(t.zone) || t.zone < 1 || t.zone > 5) errs.push(path + '.target hr_zone: zone musi być 1–5');
      }
    }
    function validateStep(s, path, errs) {
      if (!s || typeof s !== 'object') { errs.push(path + ': nie jest obiektem'); return; }
      if (STEP_KINDS.indexOf(s.kind) === -1) { errs.push(path + '.kind nieprawidłowy: ' + s.kind); return; }
      validateDuration(s.duration, path, errs);
      validateTarget(s.target, path, errs);
      if (s.note != null && typeof s.note !== 'string') errs.push(path + '.note musi być stringiem');
    }
    return function validateWorkoutSteps(steps) {
      var errs = [], count = 0;
      if (!Array.isArray(steps)) return { ok: false, errors: ['steps musi być tablicą'], stepCount: 0 };
      if (steps.length === 0) return { ok: false, errors: ['steps nie może być pusta'], stepCount: 0 };
      steps.forEach(function (el, i) {
        var path = 'steps[' + i + ']';
        if (el && el.kind === 'repeat') {
          if (!isPosInt(el.count)) errs.push(path + '.count musi być dodatnią liczbą całkowitą');
          if (!Array.isArray(el.steps) || el.steps.length === 0) { errs.push(path + '.steps (repeat) musi być niepustą tablicą'); return; }
          el.steps.forEach(function (cs, j) {
            var cpath = path + '.steps[' + j + ']';
            if (cs && cs.kind === 'repeat') { errs.push(cpath + ': zagnieżdżony repeat niedozwolony (v1)'); return; }
            validateStep(cs, cpath, errs);
          });
          count += (isPosInt(el.count) ? el.count : 0) * el.steps.length;
        } else { validateStep(el, path, errs); count += 1; }
      });
      if (count > MAX_STEPS) errs.push('Za dużo kroków po rozwinięciu repeatów: ' + count + ' > ' + MAX_STEPS + ' (limit Garmina)');
      return { ok: errs.length === 0, errors: errs, stepCount: count };
    };
  })();

  // ── renderWorkoutSteps — trainings.steps → czytelny opis PL (podgląd planu/push/auto-opis) ──
  // Zwraca { lines:string[], text:string }. text = lines.join(' → ').
  window.renderWorkoutSteps = (function () {
    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function fmtDist(m) {
      if (m % 1000 === 0) return (m / 1000) + ' km';
      if (m >= 1000) return (m / 1000).toFixed(1).replace(/\.0$/, '') + ' km';
      return m + ' m';
    }
    function fmtTime(s) {
      if (s % 60 === 0) return (s / 60) + ' min';
      return Math.floor(s / 60) + ':' + pad(s % 60);
    }
    var KIND_PL = { warmup: 'Rozgrzewka', run: 'Bieg', recovery: 'Przerwa (trucht)', rest: 'Przerwa (stój)', cooldown: 'Schłodzenie' };
    function dur(d) {
      if (!d) return '';
      if (d.type === 'distance') return fmtDist(d.m);
      if (d.type === 'time') return fmtTime(d.s);
      if (d.type === 'open') return 'do wciśnięcia lap';
      return '';
    }
    function tgt(t) {
      if (!t || t.type === 'none') return '';
      if (t.type === 'pace') return '@ ' + Math.floor(t.min_s_per_km/60)+':'+pad(t.min_s_per_km%60) + '–' + Math.floor(t.max_s_per_km/60)+':'+pad(t.max_s_per_km%60) + '/km';
      if (t.type === 'hr') return '@ ' + t.min_bpm + '–' + t.max_bpm + ' bpm';
      if (t.type === 'hr_zone') return '@ strefa ' + t.zone;
      return '';
    }
    function stepLine(s) {
      var parts = [KIND_PL[s.kind] || s.kind, dur(s.duration), tgt(s.target)].filter(Boolean);
      var line = parts.join(' ');
      if (s.note) line += ' (' + s.note + ')';
      return line;
    }
    /* PLANER-2 P5: ludzka etykieta serii — po co ten trening (nad techniczna rozpiska) */
    function sensSerii(steps) {
      var maRepeat = steps.some(function (e) { return e && e.kind === 'repeat'; });
      var maTempo = steps.some(function (e) {
        var t = (e && e.target) || ((e.steps || [])[0] || {}).target;
        return t && t.type === 'pace';
      });
      if (maRepeat && maTempo) return 'Akcent \u2014 najmocniejsza część dnia. Rozgrzej się spokojnie, na powtórzeniach trzymaj równe tempo.';
      if (maRepeat) return 'Powtórzenia z przerwami \u2014 równe, kontrolowane, nie zrywaj się od pierwszego.';
      if (maTempo) return 'Równy wysiłek w zadanym tempie \u2014 rytm, nie zryw.';
      return '';
    }
    /* PLANER-2 P6: KROTKI zapis — jak trener na kartce: "rozgrzewka 2km · 5×1km @ 3:50 (przerwa 400m) · schłodzenie 2km" */
    function krotkiEl(el) {
      if (el && el.kind === 'repeat') {
        var biegi = (el.steps || []).filter(function (c) { return c.kind === 'run'; });
        var przerwy = (el.steps || []).filter(function (c) { return c.kind === 'recovery' || c.kind === 'rest'; });
        var glowny = biegi[0] || (el.steps || [])[0] || {};
        var txt = el.count + '×' + (glowny.duration ? dur(glowny.duration) : '');
        var t = tgt(glowny.target); if (t) txt += ' ' + t;
        if (przerwy.length && przerwy[0].duration) txt += ' (przerwa ' + dur(przerwy[0].duration) + ')';
        return txt;
      }
      var nazwa = { warmup: 'rozgrzewka', cooldown: 'schłodzenie' }[el.kind] || (KIND_PL[el.kind] || el.kind).toLowerCase();
      var d = dur(el.duration), tg = tgt(el.target);
      return (nazwa + ' ' + d + (tg ? ' ' + tg : '')).trim();
    }
    function krotki(steps) {
      return steps.map(krotkiEl).filter(Boolean).join(' · ');
    }
    return function renderWorkoutSteps(steps) {
      if (!Array.isArray(steps) || steps.length === 0) return { lines: [], text: '', short: '', sens: '' };
      var lines = steps.map(function (el) {
        if (el && el.kind === 'repeat') {
          var inner = (el.steps || []).map(stepLine).join(' + ');
          return el.count + '× [' + inner + ']';
        }
        return stepLine(el);
      });
      return { lines: lines, text: lines.join(' → '), short: krotki(steps), sens: sensSerii(steps) };
    };
  })();

  /* ═══ PLANVIEW — podgląd planu treningowego (SSOT: trener + zawodnik) ═══
     Wydzielone z trener.html renderPlanView. Zwraca STRING HTML — o tym, gdzie
     go wstawić, decyduje wołający. Zero getElementById, zero globali strony.

     opts (wszystkie opcjonalne) sterują WYŁĄCZNIE przyciskami akcji:
       opts.weekActions(weekNumber, workoutsOfWeek, plan) -> HTML
       opts.workoutActions(workout, plan)                 -> HTML albo [HTML, …]
       opts.footer(plan, workouts)                        -> HTML
     …oraz JEDNA flaga treści:
       opts.bezOstrzezen  — pomija blok ai_warnings.
     Domyślnie FAŁSZ, więc panel trenerski (trener.html) widzi ostrzeżenie jak
     dotąd. Woła to wyłącznie generator w zawodnik.html, bo tam ten sam ZAMKNIECIE
     stoi już w karcie podsumowania NAD podglądem — bez flagi człowiek czytał
     to samo zdanie dwa razy na jednym ekranie. Flaga, nie usunięcie: trener
     ogląda plan bez karty podsumowania, więc jemu ostrzeżenie jest potrzebne.
     Bez opts = czysty podgląd (tryb zawodnika). Gdy workoutActions nic nie zwróci,
     kolumna przycisków w ogóle się nie renderuje.

     Zależności: window.escapeHtml, window.renderWorkoutSteps. icHtml NIE jest
     potrzebny — używały go tylko przyciski trenerskie, które zostały w trener.html.

     ⚠️ NIE „przywracaj zgodności 1:1" ze starym renderem z trener.html.
     Stary kod NIE escapował trzech pól: workout_type, target_pace i
     plan.target_time. Tu są escapowane i tak ma zostać. Powód: dopóki to był
     render panelu trenerskiego, dane pochodziły wyłącznie od trenera. Teraz ten
     sam podgląd konsumuje strona zawodnika, a target_pace to wolne pole
     tekstowe wpisywane ręcznie (w bazie siedzą m.in. „5:;45/km”,
     „Tempo startowe”) — po wpięciu generatora treść przestaje pochodzić tylko
     od trenera. Escapowanie to jedyna celowa różnica w zachowaniu wobec
     oryginału; reszta wyjścia jest identyczna (bramka: scratchpad/p1_regresja.js). */
  window.PLANVIEW = (function () {
    // Etykiety BEZ zaszytej liczby tygodni — „MACRO · 12 tyg" kłamało na 10-tygodniowym
    // planie. Długość liczymy z dat planu, więc zawsze zgadza się z zawartością.
    var PLAN_TYPE_LABELS = { weekly: 'TYDZIEŃ', micro: 'MICRO', meso: 'MESO', macro: 'MACRO' };
    var RACE_LABELS   = { '5k': '5 km', '10k': '10 km', 'half': 'Półmaraton', 'marathon': 'Maraton', 'custom': 'Inny' };
    var STATUS_COLORS = { draft: '#fbbf24', approved: '#22c55e', rejected: '#9ca3af', completed: '#8b5cf6' };
    var STATUS_LABELS = { draft: 'DRAFT', approved: 'AKTYWNY', rejected: 'ODRZUCONY', completed: 'ZAKOŃCZONY' };
    var TYPE_COLORS = {
      'Bieg spokojny': '#3b82f6',
      'Wybieganie': '#06b6d4',
      'Tempo': '#f59e0b',
      'Interwały': '#ef4444',
      'Regeneracja': '#10b981',
      'Wzmacniający': '#8b5cf6',
      'Odpoczynek': '#6b7280',
      'Start': '#e8561e',
      'Zastępczy': '#ec4899'
    };
    var DAY_NAMES = ['Nd','Pn','Wt','Śr','Cz','Pt','Sb'];

    function esc(s) { return window.escapeHtml ? window.escapeHtml(s) : String(s == null ? '' : s); }

    function etykietaTypu(plan) {
      var baza = PLAN_TYPE_LABELS[plan.plan_type] || '';
      if (!plan.start_date || !plan.end_date) return baza;
      var dni = Math.round((new Date(plan.end_date) - new Date(plan.start_date)) / 86400000);
      if (!isFinite(dni) || dni < 0) return baza;
      var tyg = Math.floor(dni / 7) + 1;
      return baza ? (baza + ' · ' + tyg + (tyg === 1 ? ' tydzień' : ' tyg')) : baza;
    }

    function grupujPoTygodniach(workouts) {
      var g = {};
      for (var i = 0; i < workouts.length; i++) {
        var w = workouts[i];
        if (!g[w.week_number]) g[w.week_number] = [];
        g[w.week_number].push(w);
      }
      return g;
    }

    function stepsHtml(w) {
      var r = (window.renderWorkoutSteps && w.steps) ? window.renderWorkoutSteps(w.steps) : null;
      var txt = r ? r.short : '';
      if (!txt) return '';
      var sens = (r && r.sens) || '';
      return (sens ? '<div style="font-size:10px;color:var(--fg);opacity:0.85;margin-bottom:4px;line-height:1.4;font-style:italic;">' + esc(sens) + '</div>' : '')
        + '<div style="font-family:\'DM Sans\',sans-serif;font-size:10px;color:var(--accent);line-height:1.55;margin-top:5px;padding:6px 9px;background:rgba(var(--accent-rgb),0.06);border:1px solid rgba(var(--accent-rgb),0.18);border-radius:6px;white-space:pre-line;">' + esc(txt) + '</div>';
    }

    function render(plan, workouts, opts) {
      workouts = workouts || [];
      opts = opts || {};
      var weekGroups = grupujPoTygodniach(workouts);
      /* Plan bez kilometrów (Pierwszy plan: marszobieg w minutach) nie ma co sumować — „0 km" byłoby kłamstwem o planie. */
      var bezKm = !(Number(plan.total_distance_km) > 0);

      var html = `
    <!-- Header info -->
    <div style="background:linear-gradient(135deg,rgba(34,197,94,0.1),rgba(34,197,94,0.02));border:1px solid rgba(34,197,94,0.3);border-radius:14px;padding:18px;margin-bottom:18px;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
        <span style="background:${STATUS_COLORS[plan.status]}20;color:${STATUS_COLORS[plan.status]};padding:3px 10px;border-radius:5px;font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:0.12em;font-weight:700;">${STATUS_LABELS[plan.status]}</span>
        <span style="font-family:'DM Sans',sans-serif;font-size:10px;color:var(--muted);letter-spacing:0.1em;text-transform:uppercase;">${etykietaTypu(plan)}</span>
      </div>
      <div style="font-family:'Bebas Neue',sans-serif;font-size:28px;letter-spacing:0.02em;color:var(--fg);margin-bottom:4px;">${plan.target_race_type ? RACE_LABELS[plan.target_race_type] : 'Plan ogólny'}${plan.target_time ? ' · ' + esc(plan.target_time) : ''}</div>
      <div style="font-family:'DM Sans',sans-serif;font-size:11px;color:var(--muted);letter-spacing:0.04em;">${new Date(plan.start_date).toLocaleDateString('pl', { day: 'numeric', month: 'long' })} → ${new Date(plan.end_date).toLocaleDateString('pl', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
      <div style="display:flex;gap:18px;margin-top:12px;padding-top:12px;border-top:1px solid rgba(34,197,94,0.15);">
        <div><div style="font-size:9px;color:var(--muted);letter-spacing:0.1em;text-transform:uppercase;font-family:DM Sans,sans-serif;">Treningów</div><div style="font-family:'Bebas Neue',sans-serif;font-size:22px;color:#22c55e;">${plan.total_workouts || 0}</div></div>
        ${bezKm ? '' : `<div><div style="font-size:9px;color:var(--muted);letter-spacing:0.1em;text-transform:uppercase;font-family:DM Sans,sans-serif;">Łącznie</div><div style="font-family:'Bebas Neue',sans-serif;font-size:22px;color:#22c55e;">${plan.total_distance_km || 0} km</div></div>
        <div><div style="font-size:9px;color:var(--muted);letter-spacing:0.1em;text-transform:uppercase;font-family:DM Sans,sans-serif;">Avg/tydz</div><div style="font-family:'Bebas Neue',sans-serif;font-size:22px;color:#22c55e;">${plan.input_target_volume_km || '—'} km</div></div>`}
      </div>
    </div>`;

      if (plan.ai_summary || plan.ai_rationale) {
        html += `
      <div style="background:rgba(255,255,255,0.025);border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:18px;">
        <div style="font-size:9px;letter-spacing:0.18em;text-transform:uppercase;color:#22c55e;font-family:'DM Sans',sans-serif;margin-bottom:8px;">📋 O tym planie</div>
        ${plan.ai_summary ? `<div style="font-family:'DM Sans',sans-serif;font-size:13px;color:var(--fg);line-height:1.6;margin-bottom:10px;">${esc(plan.ai_summary)}</div>` : ''}
        ${plan.ai_rationale ? `<details><summary style="cursor:pointer;font-family:'DM Sans',sans-serif;font-size:10px;color:var(--muted);letter-spacing:0.05em;">Pełne uzasadnienie ▾</summary><div style="font-family:'DM Sans',sans-serif;font-size:12px;color:#cbd5e1;line-height:1.7;margin-top:10px;white-space:pre-wrap;">${esc(plan.ai_rationale)}</div></details>` : ''}
        ${plan.ai_warnings && !opts.bezOstrzezen ? `<div style="margin-top:10px;padding:10px;background:rgba(251,191,36,0.08);border:1px solid rgba(251,191,36,0.25);border-radius:8px;font-family:'DM Sans',sans-serif;font-size:11px;color:#fbbf24;">⚠️ ${esc(plan.ai_warnings)}</div>` : ''}
      </div>`;
      }

      html += '<div style="font-size:9px;letter-spacing:0.18em;text-transform:uppercase;color:var(--muted);font-family:DM Sans,sans-serif;margin-bottom:10px;">📅 Plan po tygodniach</div>';

      var weekNums = Object.keys(weekGroups).map(function (n) { return parseInt(n, 10); }).sort(function (a, b) { return a - b; });
      for (var i = 0; i < weekNums.length; i++) {
        var wn = weekNums[i];
        var wks = weekGroups[wn];
        var weekKm = wks.reduce(function (s, w) { return s + (Number(w.target_distance_km) || 0); }, 0);
        var weekStart = new Date(wks[0].date).toLocaleDateString('pl', { day: 'numeric', month: 'short' });
        var weekEnd = new Date(wks[wks.length - 1].date).toLocaleDateString('pl', { day: 'numeric', month: 'short' });
        var weekActs = opts.weekActions ? (opts.weekActions(wn, wks, plan) || '') : '';

        html += `
      <div style="background:rgba(255,255,255,0.02);border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;">
          <div style="flex:1;min-width:0;">
            <span style="font-family:'Bebas Neue',sans-serif;font-size:18px;color:var(--fg);">Tydzień ${wn}</span>
            <span style="font-family:'DM Sans',sans-serif;font-size:10px;color:var(--muted);margin-left:8px;letter-spacing:0.04em;">${weekStart} – ${weekEnd}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            ${bezKm ? '' : `<span style="font-family:'DM Sans',sans-serif;font-size:11px;color:#22c55e;letter-spacing:0.05em;">${weekKm.toFixed(1)} km</span>`}
            ${weekActs}
          </div>
        </div>`;

        for (var j = 0; j < wks.length; j++) {
          var w = wks[j];
          var date = new Date(w.date);
          var dayLabel = DAY_NAMES[date.getDay()];
          var dateLabel = date.toLocaleDateString('pl', { day: 'numeric', month: 'short' });
          var color = TYPE_COLORS[w.workout_type] || '#6b7280';
          var isRest = w.workout_type === 'Odpoczynek';
          var wActs = opts.workoutActions ? (opts.workoutActions(w, plan) || '') : '';
          if (Array.isArray(wActs)) wActs = wActs.filter(Boolean).join('\n            ');

          html += `
        <div style="display:flex;gap:10px;padding:10px 0;border-top:1px solid rgba(255,255,255,0.05);align-items:flex-start;">
          <div style="min-width:48px;text-align:center;">
            <div style="font-family:'DM Sans',sans-serif;font-size:9px;color:var(--muted);letter-spacing:0.1em;text-transform:uppercase;">${dayLabel}</div>
            <div style="font-family:'Bebas Neue',sans-serif;font-size:14px;color:var(--fg);">${dateLabel}</div>
          </div>
          <div style="flex:1;min-width:0;${isRest ? 'opacity:0.5;' : ''}">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap;">
              <span style="background:${color}20;color:${color};padding:2px 8px;border-radius:4px;font-family:'DM Sans',sans-serif;font-size:9px;letter-spacing:0.1em;font-weight:600;">${esc(String(w.workout_type || '').toUpperCase())}</span>
              ${w.target_distance_km ? `<span style="font-family:'DM Sans',sans-serif;font-size:11px;color:var(--fg);">${w.target_distance_km} km</span>` : ''}
              ${w.target_pace ? `<span style="font-family:'DM Sans',sans-serif;font-size:10px;color:var(--muted);">@ ${esc(w.target_pace)}</span>` : ''}
              ${w.target_hr_zone ? `<span style="font-family:'DM Sans',sans-serif;font-size:10px;color:#ef4444;">HR Z${w.target_hr_zone}</span>` : ''}
            </div>
            ${w.title ? `<div style="font-family:'DM Sans',sans-serif;font-size:12px;color:var(--fg);font-weight:600;margin-bottom:2px;">${esc(w.title)}</div>` : ''}
            ${w.description ? `<div style="font-family:'DM Sans',sans-serif;font-size:11px;color:#cbd5e1;line-height:1.5;">${esc(w.description)}</div>` : ''}
            ${stepsHtml(w)}
          </div>
          ${wActs ? `<div style="display:flex;flex-direction:column;gap:4px;">
            ${wActs}
          </div>` : ''}
        </div>`;
        }

        html += '</div>';
      }

      html += opts.footer ? (opts.footer(plan, workouts) || '') : '';
      return html;
    }

    return {
      render: render,
      PLAN_TYPE_LABELS: PLAN_TYPE_LABELS,
      RACE_LABELS: RACE_LABELS,
      STATUS_COLORS: STATUS_COLORS,
      STATUS_LABELS: STATUS_LABELS,
      TYPE_COLORS: TYPE_COLORS,
      DAY_NAMES: DAY_NAMES
    };
  })();

  /* ═══ blizna-447: warstwy zamykane systemowym „wstecz” ═══
     Arkusz, ekran dnia albo powiększony wykres to nie osobna strona, więc „wstecz” wyrzucało z całej strony zamiast zamknąć to, co na wierzchu.
     Każda warstwa dokłada jeden wpis historii; „wstecz” zdejmuje wierzchnią warstwę i strona pod spodem zostaje w tym samym miejscu przewijania.
     otworz(zamknij) zwraca funkcję zamknięcia ręcznego (krzyżyk, „Zamknij”): cofa historię, a to zamyka warstwę tą samą drogą co „wstecz”. */
  window.bmWarstwa = (function () {
    var stos = [];
    var zdejmij = function (ileZostaje) { while (stos.length > ileZostaje) { var z = stos.pop(); try { z(); } catch (e) {} } };
    try { window.addEventListener('popstate', function (ev) { var g = ev && ev.state && Number(ev.state.bmWarstwa); zdejmij(g > 0 ? Math.floor(g) : 0); }); } catch (e) {}
    return {
      otworz: function (zamknij) {
        if (typeof zamknij !== 'function') return function () {};
        stos.push(zamknij);
        var historia = true;
        try { history.pushState({ bmWarstwa: stos.length }, ''); } catch (e) { historia = false; }
        return function () {
          var i = stos.indexOf(zamknij); if (i < 0) return;
          if (historia && i === stos.length - 1) { try { history.back(); return; } catch (e) {} }
          stos.splice(i, 1); try { zamknij(); } catch (e) {}
        };
      },
      ile: function () { return stos.length; }
    };
  })();

  // ═══ intervals.icu drill-down (SSOT — przeniesione z kalendarz.html; kalendarz+trener konsumują) ═══
// ── intervals.icu drill-down: wykres tempo/HR + splity per km (reużywalne, pod L3 wejście z Formy) ──
let _icuChart = null, _icuHasHr = false, _icuMetricIdx = {}, _icuTypBiegu = null;   // _icuTypBiegu: typ treningu, z ktorego otwarto szczegoly — bramka kadencji (patrz kadencjaSpm)
const _ICU_AXIS = { pace:'yPace', hr:'yHr', resp:'yResp', cad:'yCad', alt:'yAlt', temp:'yTemp' };
const _ICU_BTN  = { pace:'ds-icu-tab-pace', hr:'ds-icu-tab-hr', resp:'ds-icu-tab-resp', cad:'ds-icu-tab-cad', alt:'ds-icu-tab-alt', temp:'ds-icu-tab-temp' };
window._icuFmtPace = function (s){ if (s==null) return '—'; const m=Math.floor(s/60), ss=s%60; return m+':'+String(ss).padStart(2,'0'); }
window._icuTabStyle = function (active){
  return "font-family:'DM Sans',sans-serif;font-size:10px;letter-spacing:0.08em;text-transform:uppercase;padding:5px 12px;border-radius:8px;cursor:pointer;transition:all 0.15s;"
    + (active ? "border:1px solid var(--accent);background:var(--accent);color:#fff;" : "border:1px solid rgba(255,255,255,0.12);background:transparent;color:var(--muted);");
}
// przełącznik metryki — jeden na raz (nigdy dwie naraz; oś Y przełącza się z metryką)
window._icuSetMetric = function (m){
  if (!_icuChart) return;
  if (!(m in _icuMetricIdx)) m = 'pace';
  Object.keys(_icuMetricIdx).forEach(k => _icuChart.setDatasetVisibility(_icuMetricIdx[k], k===m));   // pokaż tylko wybraną
  Object.values(_ICU_AXIS).forEach(ax => { const s=_icuChart.options.scales[ax]; if (s) s.display = (ax===_ICU_AXIS[m]); });
  _icuChart.update();
  Object.keys(_ICU_BTN).forEach(k => { const b=document.getElementById(_ICU_BTN[k]); if (!b) return; b.style.cssText = _icuTabStyle(k===m); if (!(k in _icuMetricIdx)) b.style.display='none'; });   // display PO cssText (cssText je zmazuje) — przycisk bez danych ukryty przy KAŻDYM przełączeniu, nie tylko po 1. renderze
}

window._renderIcuDetail = async function (logs) {
  const card = document.getElementById('ds-icu-card');
  if (!card) return;
  const loading = document.getElementById('ds-icu-loading');
  const chartWrap = document.getElementById('ds-icu-chart-wrap');
  const splitsEl = document.getElementById('ds-icu-splits');
  const msgEl = document.getElementById('ds-icu-msg');
  const multiEl = document.getElementById('ds-icu-multi');
  const statsEl = document.getElementById('ds-icu-stats');
  const zonesEl = document.getElementById('ds-icu-hrzones');
  if (_icuChart) { try { _icuChart.destroy(); } catch(e){} _icuChart = null; }
  loading.style.display='none'; chartWrap.style.display='none'; splitsEl.style.display='none'; msgEl.style.display='none'; multiEl.style.display='none'; if (statsEl) statsEl.style.display='none'; if (zonesEl) zonesEl.style.display='none';
  { const t=document.getElementById('ds-icu-tabs'); if (t) t.style.display='none'; }

  const icuLogs = (logs || []).filter(l => l.source === 'intervals' && l.external_id);
  window._icuMapaSprzataj();   // blizna-465: mapa poprzednio oglądanego treningu (razem ze śladem w jej pamięci)
  { const st = document.getElementById('ds-icu-trasa'); if (st && st.parentNode) st.parentNode.removeChild(st); }   // trasa poprzednio oglądanego treningu
  if (!icuLogs.length) { card.style.display = 'none'; return; }   // brak intervals w dniu → karta ukryta
  card.style.display = 'block';
  window._icuTrasa(icuLogs[0], card);   // blizna-447: sekcja trasy tylko, gdy kształt jest zapisany i wolno go czytać; bez czekania na wykres
  loading.style.display = 'block';
  if (icuLogs.length > 1) { multiEl.textContent = 'trening 1 z ' + icuLogs.length; multiEl.style.display = 'block'; }  // nie gubimy drugiego
  const icuLog = icuLogs[0];
  _icuTypBiegu = icuLog.training_type || null;   // ⚠️ USTAWIC PRZED renderem — kadencja bez typu jest nieodrozninalna od RPM roweru

  try {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw new Error('no_session');
    const fnUrl = (window.SB_FN_URL || 'https://afqojgkaveykxbltxzwm.supabase.co/functions/v1') + '/intervals-activity-detail';
    const res = await fetch(fnUrl, { method:'POST',
      headers:{ 'Authorization':'Bearer '+session.access_token, 'Content-Type':'application/json' },
      body: JSON.stringify({ athlete_id: icuLog.athlete_id, activity_id: icuLog.external_id }) });
    loading.style.display = 'none';
    if (res.status === 403) {   // nie-właściciel (np. trener ogląda cudzy dzień) — łagodnie, bez surowego błędu
      msgEl.textContent = 'Szczegóły dostępne dla zawodnika.'; msgEl.style.display = 'block'; return;
    }
    const d = await res.json().catch(()=>null);
    if (!d || !d.ok) { msgEl.textContent = 'Nie udało się wczytać szczegółów treningu.'; msgEl.style.display = 'block'; return; }

    if (typeof Chart === 'undefined') {   // Chart.js lazy-load (kalendarz go nie ma) — wzorzec sb.js:1431
      await new Promise((resolve, reject) => { const s=document.createElement('script');
        s.src='https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js'; s.onload=resolve; s.onerror=reject; document.head.appendChild(s); });
    }
    chartWrap.style.display = 'block';   // canvas MUSI mieć wymiary PRZED new Chart (inaczej 0×0 → pusty wykres)
    splitsEl.style.display = 'block';
    _icuRenderChart(d);
    _icuRenderSplits(d, splitsEl);
    _icuRenderStats(d);
    _icuRenderHrZones(d);
    // przełącznik metryk (jeden na raz); widoczność przycisków ogarnia _icuSetMetric (ukrywa bez danych, trwale)
    const tabs = document.getElementById('ds-icu-tabs');
    if (tabs) tabs.style.display = 'flex';
    _icuSetMetric('pace');   // domyślnie TEMPO — ustawia styl + widoczność przycisków
    window._icuUzbrojPowiekszenie(chartWrap);
  } catch(e) {
    loading.style.display = 'none';
    msgEl.textContent = 'Nie udało się wczytać szczegółów treningu.'; msgEl.style.display = 'block';
  }
}

/* ── blizna-447: wykres na pełny ekran ──
   Dotknięcie wykresu przenosi go (razem z przełącznikiem metryk) do warstwy na cały ekran; ten sam obiekt wykresu, tylko większy, więc działa też
   w poziomie. „Zamknij” (44 px) i systemowe „wstecz” oddają wykres na miejsce (window.bmWarstwa). */
window._icuUzbrojPowiekszenie = function (wrap) {
  if (!wrap) return;
  wrap.style.cursor = 'zoom-in';
  wrap.onclick = function () { window._icuPowieksz(); };
  let b = document.getElementById('ds-icu-pow');
  if (!b) {
    b = document.createElement('button'); b.id = 'ds-icu-pow'; b.type = 'button';
    b.setAttribute('aria-label', 'Powiększ wykres na pełny ekran');
    b.style.cssText = "position:absolute;top:-6px;right:-6px;z-index:2;width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:none;border:0;padding:0;cursor:pointer;";
    b.innerHTML = '<span aria-hidden="true" style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;background:rgba(15,13,24,0.72);border:1px solid rgba(255,255,255,0.16);color:rgba(240,237,232,0.85);font-size:15px;line-height:1;">⤢</span>';
    b.onclick = function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); window._icuPowieksz(); };
    wrap.appendChild(b);
  }
  b.style.display = 'flex';
};
window._icuPowieksz = function () {
  const wrap = document.getElementById('ds-icu-chart-wrap'), tabs = document.getElementById('ds-icu-tabs');
  if (!wrap || !_icuChart || document.getElementById('ds-icu-pelny')) return;
  const ov = document.createElement('div'); ov.id = 'ds-icu-pelny';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Wykres treningu na pełnym ekranie');
  ov.style.cssText = 'position:fixed;inset:0;z-index:10050;background:#0f0d18;display:flex;flex-direction:column;box-sizing:border-box;'
    + 'padding:max(env(safe-area-inset-top,0px),8px) max(env(safe-area-inset-right,0px),12px) max(env(safe-area-inset-bottom,0px),10px) max(env(safe-area-inset-left,0px),12px);';
  const gora = document.createElement('div');
  gora.style.cssText = 'display:flex;align-items:center;gap:10px;flex:0 0 auto;margin-bottom:8px;';
  const miejsceTabs = document.createElement('div'); miejsceTabs.style.cssText = 'flex:1 1 auto;min-width:0;';
  const zamknij = document.createElement('button'); zamknij.id = 'ds-icu-pelny-zamknij'; zamknij.type = 'button'; zamknij.textContent = 'Zamknij';
  zamknij.style.cssText = "flex:0 0 auto;min-width:44px;min-height:44px;padding:0 16px;border-radius:12px;border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.08);color:#f0ede8;font-family:'DM Sans',sans-serif;font-size:12px;letter-spacing:0.06em;cursor:pointer;";
  gora.appendChild(miejsceTabs); gora.appendChild(zamknij); ov.appendChild(gora);
  const znakW = document.createComment('ds-icu-chart-wrap'), znakT = document.createComment('ds-icu-tabs');
  const pow = document.getElementById('ds-icu-pow');   // szukany PRZED przeniesieniem wykresu: w odłączonej warstwie getElementById go nie znajdzie
  const przed = { wys: wrap.style.height, mb: wrap.style.marginBottom, flex: wrap.style.flex, minH: wrap.style.minHeight, kursor: wrap.style.cursor, tabsMb: tabs ? tabs.style.marginBottom : '' };
  wrap.parentNode.insertBefore(znakW, wrap);
  if (tabs && tabs.parentNode) { tabs.parentNode.insertBefore(znakT, tabs); miejsceTabs.appendChild(tabs); tabs.style.marginBottom = '0'; }
  ov.appendChild(wrap);
  wrap.style.height = 'auto'; wrap.style.flex = '1 1 auto'; wrap.style.minHeight = '0'; wrap.style.marginBottom = '0'; wrap.style.cursor = 'default';
  if (pow) pow.style.display = 'none';
  document.body.appendChild(ov);
  const oddaj = function () {
    if (znakW.parentNode) { znakW.parentNode.insertBefore(wrap, znakW); znakW.parentNode.removeChild(znakW); }
    if (tabs && znakT.parentNode) { znakT.parentNode.insertBefore(tabs, znakT); znakT.parentNode.removeChild(znakT); tabs.style.marginBottom = przed.tabsMb; }
    wrap.style.height = przed.wys; wrap.style.marginBottom = przed.mb; wrap.style.flex = przed.flex; wrap.style.minHeight = przed.minH; wrap.style.cursor = przed.kursor;
    if (pow) pow.style.display = 'flex';
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    try { if (_icuChart) _icuChart.resize(); } catch (e) {}
  };
  zamknij.onclick = window.bmWarstwa.otworz(oddaj);
  try { _icuChart.resize(); } catch (e) {}
  try { zamknij.focus(); } catch (e) {}
};

/* ── blizna-447: trasa treningu (T4a) ──
   Kształt z tabeli trasy (pudełko 0–1000, bez współrzędnych; zapisuje go import za flagą TRASY_WLACZONE). Czytać go może tylko właściciel i jego
   trener (RLS), więc u obcego zapytanie wraca puste i sekcji nie ma. Bez zapisanego kształtu też jej nie ma: żadnej pustej ramki.
   Rysunek: sama linia w kolorze akcentu na tle karty, bez mapy; początek i koniec bez znaczników. */
window._icuDekodujKsztalt = function (napis) {   // ta sama postać co dekoduj() w supabase/functions/_shared/trasa-ksztalt.mjs (zgodność pilnuje blizna-447)
  return String(napis || '').split(' ').filter(Boolean).map(function (t) {
    const out = []; let i = 0, x = 0, y = 0;
    const jedna = function () { let wynik = 0, przes = 0, b; do { b = t.charCodeAt(i++) - 63; wynik |= (b & 0x1f) << przes; przes += 5; } while (b >= 0x20 && i < t.length + 1); return wynik & 1 ? ~(wynik >> 1) : wynik >> 1; };
    while (i < t.length) { x += jedna(); y += jedna(); out.push([x, y]); }
    return out;
  }).filter(function (s) { return s.length > 1 && s.every(function (p) { return isFinite(p[0]) && isFinite(p[1]) && p[0] >= -5 && p[0] <= 1005 && p[1] >= -5 && p[1] <= 1005; }); });
};
window._icuTrasaSvg = function (napis) {
  if (typeof napis !== 'string' || !napis || napis.length > 4000) return '';
  const odc = window._icuDekodujKsztalt(napis);
  if (!odc.length) return '';
  let maxX = 0, maxY = 0;
  odc.forEach(function (s) { s.forEach(function (p) { if (p[0] > maxX) maxX = p[0]; if (p[1] > maxY) maxY = p[1]; }); });
  if (!(maxX > 0 || maxY > 0)) return '';
  const M = 30, W = Math.max(maxX, 200) + 2 * M, H = Math.max(maxY, 200) + 2 * M, dx = M + (Math.max(maxX, 200) - maxX) / 2, dy = M + (Math.max(maxY, 200) - maxY) / 2;
  const linie = odc.map(function (s) { return '<polyline points="' + s.map(function (p) { return Math.round(p[0] + dx) + ',' + Math.round(p[1] + dy); }).join(' ') + '"/>'; }).join('');
  return '<svg viewBox="0 0 ' + Math.round(W) + ' ' + Math.round(H) + '" role="img" aria-label="Kształt trasy treningu" preserveAspectRatio="xMidYMid meet" '
    + 'style="display:block;width:100%;max-height:220px;" fill="none" stroke="var(--accent)" stroke-width="14" stroke-linecap="round" stroke-linejoin="round">' + linie + '</svg>';
};
window._icuTrasa = async function (log, card) {
  try {
    if (!log || !card || typeof log.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(log.id)) return;
    card.dataset.icuTrasa = log.id;
    const r = await sb.from('trasy').select('ksztalt').eq('log_id', log.id).maybeSingle();
    let ksztalt = r && !r.error && r.data ? r.data.ksztalt : null, liniaPubliczna = null;
    /* blizna-479: cudzy trening. Tabela trasy oddaje kształt tylko właścicielowi i jego trenerowi (RLS); obcy pyta funkcję trasa_mapa, która
       za KAŻDYM razem sprawdza zgodę autora i jego profil publiczny i oddaje wersję publiczną: rysunek bez początku i końca trasy oraz linię
       do mapy, ucięte tak samo (400–500 m). Bez zgody nic nie przychodzi i karty trasy nie ma. */
    if (!ksztalt) {
      const p = await sb.rpc('trasa_mapa', { p_log: log.id });
      const d = p && !p.error ? p.data : null;
      if (d && d.swoj !== true && typeof d.ksztalt === 'string' && d.ksztalt && typeof d.linia === 'string' && d.linia) { ksztalt = d.ksztalt; liniaPubliczna = d.linia; }
    }
    if (!ksztalt) return;
    const svg = window._icuTrasaSvg(ksztalt);
    if (card.dataset.icuTrasa !== log.id) return;   // w międzyczasie otwarto inny trening
    if (!svg || document.getElementById('ds-icu-trasa') || !card.parentNode) return;
    /* blizna-462: trasa jest OSOBNĄ kartą NAD kartą wykresów, nie jej ostatnim dzieckiem. Doklejona na końcu karty była widoczna tylko do chwili,
       gdy doszły wykres, kilometry i strefy: wtedy lądowała pod nimi, poza ekranem („ślad miga”, zgłoszenie 1.12). Tu nic jej nie przesuwa. */
    const sek = document.createElement('div'); sek.id = 'ds-icu-trasa'; sek.className = 'ds-card'; sek.dataset.log = log.id;
    sek.innerHTML = '<div class="ds-label">Trasa</div>'
      + (liniaPubliczna ? '<div id="ds-icu-trasa-uwaga" style="margin:-4px 0 8px;font-size:12px;color:rgba(240,237,232,0.6);font-family:\'DM Sans\',sans-serif;">Początek i koniec trasy są ukryte.</div>' : '')
      + '<div id="ds-icu-trasa-linia" style="border-radius:14px;background:rgba(255,255,255,0.03);padding:6px;">' + svg + '</div>';
    /* blizna-465: „Pokaż mapę”. Kartę trasy widzi tylko właściciel i jego trener (RLS tabeli trasy), więc tylko oni mają przycisk; funkcja Edge
       i tak sprawdza to drugi raz. Mapa ładuje się dopiero po dotknięciu (biblioteka i kafle to ok. 1,2 MB).
       blizna-479: obcy dostaje przycisk tylko z linią publiczną z bazy: mapa rysuje ją bez pytania intervals i bez znaczników startu i mety. */
    if (liniaPubliczna) {
      const odcinki = window._icuMapaLinia(liniaPubliczna);
      if (odcinki.length) {
        const b = document.createElement('button'); b.id = 'ds-icu-mapa-btn'; b.type = 'button'; b.textContent = 'Pokaż mapę';
        b.style.cssText = "display:block;width:100%;min-height:44px;margin-top:10px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.07);color:#f0ede8;font-family:'DM Sans',sans-serif;font-size:14px;font-weight:600;cursor:pointer;";
        const inf = document.createElement('div'); inf.id = 'ds-icu-mapa-info'; inf.setAttribute('role', 'status');
        inf.style.cssText = "display:none;margin-top:8px;font-family:'DM Sans',sans-serif;font-size:12px;color:rgba(240,237,232,0.6);";
        b.onclick = function () { window._icuMapaPokaz(log, sek, b, inf, { odcinki: odcinki, bezZnacznikow: true }); };
        sek.appendChild(b); sek.appendChild(inf);
      }
    } else if (typeof log.athlete_id === 'string' && typeof log.external_id === 'string' && log.external_id) {
      const b = document.createElement('button'); b.id = 'ds-icu-mapa-btn'; b.type = 'button'; b.textContent = 'Pokaż mapę';
      b.style.cssText = "display:block;width:100%;min-height:44px;margin-top:10px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.07);color:#f0ede8;font-family:'DM Sans',sans-serif;font-size:12px;letter-spacing:0.06em;cursor:pointer;";
      const inf = document.createElement('div'); inf.id = 'ds-icu-mapa-info'; inf.setAttribute('role', 'status');
      inf.style.cssText = "display:none;margin-top:8px;font-family:'DM Sans',sans-serif;font-size:11px;color:rgba(240,237,232,0.6);";
      b.onclick = function () { window._icuMapaPokaz(log, sek, b, inf); };
      sek.appendChild(b); sek.appendChild(inf);
    }
    card.parentNode.insertBefore(sek, card);
  } catch (e) { /* brak tabeli, sieci albo uprawnień: sekcji po prostu nie ma */ }
};

/* ── blizna-465: mapa trasy w szczególe treningu (właściciel i jego trener) ──
   Po dotknięciu „Pokaż mapę”: ślad z funkcji Edge (pole mapa: true; współrzędne idą z intervals i NIGDZIE nie są zapisywane: ani w bazie, ani
   w pamięci przeglądarki; żyją tylko w tej funkcji i w obiekcie mapy do zamknięcia arkusza), biblioteka MapLibre z CDN (wersja przypięta, z sumą
   kontrolną, jak Chart.js) i kafle OpenFreeMap (bez klucza). Styl: assets/mapa/mapa-noc.json, jedno źródło stylu dla całej aplikacji.
   Gdy cokolwiek nie dojdzie albo mapa nie wstanie w kilka sekund, zostaje dotychczasowa linia trasy i jedno zdanie. */
window.BM_MAPA = { STYL: 'assets/mapa/mapa-noc.json', WERSJA: '5.24.0', CZEKAJ_MS: 8000,
  JS: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.js', JS_SUMA: 'sha384-5+cfbwT0iiub6VsQAdn6yz16nr6sDiQoHx6tm4O8OVYXHYOxcffFmCJBL0dgdvGp',
  CSS: 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.css', CSS_SUMA: 'sha384-uTttxo/aOKbdE5RlD/SPzSDoDmNvGlUYPjONi2MN/b7c9HPSvW07OIuyP7uL6jxK',
  LINIA: '#e8561e', OBRYS: '#0f0d18', START: '#3ddc97', META: '#f0ede8' };
window._icuMapa = null;
let _icuMapaBibl = null;
window._icuMapaSprzataj = function () {
  const m = window._icuMapa;
  if (m) { try { m.remove(); } catch (e) {} window._icuMapa = null; if (typeof m._bmPoZdjeciu === 'function') { try { m._bmPoZdjeciu(); } catch (e) {} } }   // blizna-468: Dziś wraca wtedy do linii
};
window._icuMapaBiblioteka = function () {
  if (window.maplibregl && typeof window.maplibregl.Map === 'function') return Promise.resolve();
  if (!_icuMapaBibl) {
    _icuMapaBibl = new Promise(function (ok, zle) {
      const M = window.BM_MAPA;
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = M.CSS; l.integrity = M.CSS_SUMA; l.crossOrigin = 'anonymous'; document.head.appendChild(l);
      const s = document.createElement('script'); s.src = M.JS; s.integrity = M.JS_SUMA; s.crossOrigin = 'anonymous';
      s.onload = function () { if (window.maplibregl && typeof window.maplibregl.Map === 'function') ok(); else zle(new Error('biblioteka')); };
      s.onerror = function () { zle(new Error('biblioteka')); };
      document.head.appendChild(s);
    }).catch(function (e) { _icuMapaBibl = null; throw e; });   // następne dotknięcie spróbuje jeszcze raz
  }
  return _icuMapaBibl;
};
/** Ślad z odpowiedzi funkcji: tylko odcinki z co najmniej dwóch poprawnych punktów [szer, dł]; wynik w kolejności mapy [dł, szer]. */
window._icuMapaOdcinki = function (slad) {
  if (!Array.isArray(slad) || slad.length > 200) return [];
  const dobry = function (p) { return Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number' && isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180; };
  return slad.filter(function (s) { return Array.isArray(s) && s.length <= 2000; }).map(function (s) { return s.filter(dobry).map(function (p) { return [p[1], p[0]]; }); }).filter(function (s) { return s.length > 1; });
};
/** blizna-479: linia publiczna z bazy (trasa_mapa: już ucięta, kodowanie jak kształt, punkty × 100000) → odcinki [dł, szer] dla mapy. Zły napis = []. */
window._icuMapaLinia = function (napis) {
  if (typeof napis !== 'string' || !napis || napis.length > 6000) return [];
  const odc = napis.split(' ').filter(Boolean).map(function (t) {
    const out = []; let i = 0, x = 0, y = 0;
    const jedna = function () { let wynik = 0, przes = 0, b; do { b = t.charCodeAt(i++) - 63; wynik |= (b & 0x1f) << przes; przes += 5; } while (b >= 0x20 && i < t.length + 1); return wynik & 1 ? ~(wynik >> 1) : wynik >> 1; };
    while (i < t.length) { x += jedna(); y += jedna(); out.push([x / 1e5, y / 1e5]); }
    return out;
  });
  return window._icuMapaOdcinki(odc);
};
/** blizna-479: podpis źródeł mapy zwinięty do „ⓘ”. Biblioteka przy wąskiej mapie pokazuje go rozwiniętego i zasłania dół mapy; dotknięcie „ⓘ”
    rozwija go z „© OpenStreetMap”. Zwijamy raz, po wstaniu mapy (biblioteka nie rozwija go potem sama). */
window._icuMapaZwinPodpis = function (mapa) {
  try {
    const c = mapa && typeof mapa.getContainer === 'function' ? mapa.getContainer() : null;
    const el = c && c.querySelector ? c.querySelector('.maplibregl-ctrl-attrib.maplibregl-compact-show') : null;
    if (el) el.classList.remove('maplibregl-compact-show');
    return !!el;
  } catch (e) { return false; }
};
/* blizna-468: opcje (wszystkie nieobowiązkowe) dla innego miejsca niż arkusz szczegółu, np. kafla „Ostatni trening” w Dziś: linia (element linii trasy),
   zywa() (czy karta wciąż jest na ekranie), idPola, wysokosc (px), poZdjeciu() (mapę zdjął ktoś inny, np. otwarty szczegół). Bez opcji: jak dotąd. */
window._icuMapaPokaz = async function (log, sek, btn, inf, opcje) {
  if (!log || !sek || !btn || btn.disabled) return;
  const M = window.BM_MAPA, o = opcje || {}, linia = o.linia || document.getElementById('ds-icu-trasa-linia');
  let pole = null, koniec = false, zegar = null;
  const zostajeLinia = function () {
    if (koniec) return; koniec = true;
    if (zegar && typeof clearTimeout === 'function') clearTimeout(zegar);
    window._icuMapaSprzataj();
    if (pole && pole.parentNode) pole.parentNode.removeChild(pole);
    if (linia) linia.style.display = '';
    btn.style.display = 'none';
    if (inf) { inf.textContent = 'Mapa jest teraz niedostępna. Zostaje linia trasy.'; inf.style.display = 'block'; }
  };
  btn.disabled = true; btn.textContent = 'Ładuję mapę…';
  try {
    let odc;
    if (Array.isArray(o.odcinki)) {
      odc = o.odcinki;   // blizna-479: linia publiczna z bazy (cudzy trening przy zgodzie autora): bez pytania funkcji i intervals
    } else {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) throw new Error('no_session');
      const fnUrl = (window.SB_FN_URL || 'https://afqojgkaveykxbltxzwm.supabase.co/functions/v1') + '/intervals-activity-detail';
      const res = await fetch(fnUrl, { method: 'POST', cache: 'no-store',
        headers: { 'Authorization': 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ athlete_id: log.athlete_id, activity_id: log.external_id, mapa: true }) });
      const d = res && res.ok ? await res.json().catch(function () { return null; }) : null;
      odc = d && d.ok === true ? window._icuMapaOdcinki(d.slad) : [];
    }
    if (!odc.length) throw new Error('bez_sladu');
    await Promise.race([window._icuMapaBiblioteka(), new Promise(function (_, zle) { setTimeout(function () { zle(new Error('czas')); }, M.CZEKAJ_MS); })]);
    if (!sek.parentNode || (typeof o.zywa === 'function' ? !o.zywa() : document.getElementById('ds-icu-trasa') !== sek)) return;   // w międzyczasie zamknięto arkusz albo otwarto inny trening
    window._icuMapaSprzataj();
    pole = document.createElement('div'); pole.id = o.idPola || 'ds-icu-mapa';
    pole.style.cssText = 'height:' + (o.wysokosc > 0 ? o.wysokosc : 260) + 'px;border-radius:14px;overflow:hidden;background:' + M.OBRYS + ';';
    sek.insertBefore(pole, btn);
    const gl = window.maplibregl, wsz = odc.reduce(function (a, s) { return a.concat(s); }, []);
    let w = wsz[0][0], e = wsz[0][0], s0 = wsz[0][1], n = wsz[0][1];
    wsz.forEach(function (p) { if (p[0] < w) w = p[0]; if (p[0] > e) e = p[0]; if (p[1] < s0) s0 = p[1]; if (p[1] > n) n = p[1]; });
    const mapa = new gl.Map({ container: pole, style: M.STYL, bounds: [[w, s0], [e, n]], fitBoundsOptions: { padding: 28 }, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: true });
    window._icuMapa = mapa; if (typeof o.poZdjeciu === 'function') mapa._bmPoZdjeciu = o.poZdjeciu;
    window._icuMapaZwinPodpis(mapa);   // blizna-479
    let gotowa = false;
    zegar = setTimeout(function () { if (!gotowa) zostajeLinia(); }, M.CZEKAJ_MS);
    mapa.on('error', function () { if (!gotowa) zostajeLinia(); });   // po wstaniu mapy pojedynczy brakujący kafel jej nie zdejmuje
    mapa.on('load', function () {
      if (koniec) return;
      gotowa = true; if (zegar && typeof clearTimeout === 'function') clearTimeout(zegar);
      mapa.addSource('bm-trasa', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: odc } } });
      mapa.addLayer({ id: 'bm-trasa-obrys', type: 'line', source: 'bm-trasa', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': M.OBRYS, 'line-width': 7, 'line-opacity': 0.9 } });
      mapa.addLayer({ id: 'bm-trasa-linia', type: 'line', source: 'bm-trasa', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': M.LINIA, 'line-width': 4 } });
      const punkt = function (kolor, opis) { const el = document.createElement('div'); el.setAttribute('role', 'img'); el.setAttribute('aria-label', opis); el.style.cssText = 'width:12px;height:12px;border-radius:50%;border:2px solid ' + M.OBRYS + ';background:' + kolor + ';'; return el; };
      const ost = odc[odc.length - 1];
      if (!o.bezZnacznikow) {   // blizna-479: na linii publicznej (cudzy trening) start i meta nie są zaznaczane: tam linia jest już ucięta
        new gl.Marker({ element: punkt(M.META, 'Meta') }).setLngLat(ost[ost.length - 1]).addTo(mapa);
        new gl.Marker({ element: punkt(M.START, 'Start') }).setLngLat(odc[0][0]).addTo(mapa);
      }
      window._icuMapaZwinPodpis(mapa);   // blizna-479: po wstaniu mapy podpis źródeł zwinięty do „ⓘ”
      if (linia) linia.style.display = 'none';
      btn.style.display = 'none';
    });
  } catch (e) { zostajeLinia(); }
};

window._icuRenderChart = function (d) {
  // świeży <canvas> co render — omija leftover-state Chart.js przy reużyciu ("Canvas is already in use" / pusty canvas przy 2. otwarciu)
  const oldC = document.getElementById('ds-icu-chart');
  if (oldC && oldC.parentNode) { const f = document.createElement('canvas'); f.id = 'ds-icu-chart'; oldC.parentNode.replaceChild(f, oldC); }
  const S = d.series || {};
  const xy = (arr)=>(arr||[]).map((v,i)=>({x:S.dist_km[i], y:v}));
  const has = (arr)=> !!(arr && arr.some(x=>x!=null));
  _icuHasHr = has(S.hr);   // źródło prawdy = DANE (≥1 realna próbka), NIE flaga d.has_hr (krucha: "false" truthy / [null,null] przeszłoby → martwy przycisk); ten sam has() co cad/alt
  const dsets = []; _icuMetricIdx = {};
  _icuMetricIdx.pace = dsets.length;
  dsets.push({ label:'Tempo', yAxisID:'yPace', borderColor:'#e8561e', backgroundColor:'rgba(232,86,30,0.08)', borderWidth:2, pointRadius:0, tension:0.3, fill:true, spanGaps:true, data:xy(S.pace_s) });
  if (_icuHasHr)      { _icuMetricIdx.hr  = dsets.length; dsets.push({ label:'Tętno',    yAxisID:'yHr',  borderColor:'#ff5b5b', borderWidth:1.5, pointRadius:0, tension:0.3, spanGaps:true, data:xy(S.hr) }); }
  /* Bramka na TYP, nie tylko na obecnosc danych: przy nie-biegu ta seria niosla RPM roweru albo tempo ramion pod etykieta „Kadencja". Brak wpisu w _icuMetricIdx = _icuSetMetric sam chowa przycisk. */
  if (has(S.cad) && window.isRunType(_icuTypBiegu)) { _icuMetricIdx.cad = dsets.length; dsets.push({ label:'Kadencja', yAxisID:'yCad', borderColor:'#5b8cff', borderWidth:1.5, pointRadius:0, tension:0.3, spanGaps:true, data:xy(S.cad.map(v=>v==null?v:window.kadencjaSpm(v,_icuTypBiegu))) }); }
  if (has(S.alt_m))   { _icuMetricIdx.alt = dsets.length; dsets.push({ label:'Wysokość', yAxisID:'yAlt', borderColor:'#3db870', backgroundColor:'rgba(61,184,112,0.08)', borderWidth:1.5, pointRadius:0, tension:0.3, fill:true, spanGaps:true, data:xy(S.alt_m) }); }
  if (has(S.resp))    { _icuMetricIdx.resp = dsets.length; dsets.push({ label:'Oddech',      yAxisID:'yResp', borderColor:'#2dd4bf', borderWidth:1.5, pointRadius:0, tension:0.3, spanGaps:true, data:xy(S.resp) }); }   // gated has() — bez HR brak streamu → null
  if (has(S.temp))    { _icuMetricIdx.temp = dsets.length; dsets.push({ label:'Temperatura', yAxisID:'yTemp', borderColor:'#f2b134', borderWidth:1.5, pointRadius:0, tension:0.3, spanGaps:true, data:xy(S.temp) }); }   // uniwersalna
  const mono = "'DM Sans',sans-serif";
  _icuChart = new Chart(document.getElementById('ds-icu-chart').getContext('2d'), {
    type:'line', data:{ datasets:dsets },
    options:{ maintainAspectRatio:false, animation:false, interaction:{mode:'index',intersect:false},
      scales:{
        x:{ type:'linear', ticks:{ color:'rgba(240,237,232,0.4)', font:{family:mono,size:9}, callback:(v)=>v+' km' }, grid:{color:'rgba(255,255,255,0.05)'} },
        yPace:{ position:'left', reverse:true, ticks:{ color:'#e8561e', font:{family:mono,size:9}, callback:(v)=>_icuFmtPace(v) }, grid:{color:'rgba(255,255,255,0.05)'} },
        yHr:{ position:'right', display:_icuHasHr, ticks:{ color:'#ff5b5b', font:{family:mono,size:9} }, grid:{display:false} },
        yCad:{ position:'right', display:false, ticks:{ color:'#5b8cff', font:{family:mono,size:9}, callback:(v)=>v+' spm' }, grid:{display:false} },
        yAlt:{ position:'right', display:false, ticks:{ color:'#3db870', font:{family:mono,size:9}, callback:(v)=>v+' m' }, grid:{display:false} },
        yResp:{ position:'right', display:false, ticks:{ color:'#2dd4bf', font:{family:mono,size:9}, callback:(v)=>v+' /min' }, grid:{display:false} },
        yTemp:{ position:'right', display:false, ticks:{ color:'#f2b134', font:{family:mono,size:9}, callback:(v)=>v+'°C' }, grid:{display:false} }
      },
      plugins:{ legend:{ display:false },
        tooltip:{ callbacks:{ title:(it)=>it[0].parsed.x.toFixed(2)+' km',
          label:(it)=>{ const a=it.dataset.yAxisID, y=it.parsed.y;
            return a==='yPace' ? ('Tempo '+_icuFmtPace(y)+'/km') : a==='yHr' ? ('HR '+y+' bpm') : a==='yResp' ? ('Oddech '+y+' /min') : a==='yCad' ? ('Kadencja '+y+' spm') : a==='yAlt' ? ('Wysokość '+Math.round(y)+' m') : a==='yTemp' ? ('Temp '+Math.round(y)+'°C') : (''+y); } } } }
    }
  });
}

window._icuRenderHrZones = function (d) {
  const el = document.getElementById('ds-icu-hrzones');
  if (!el) return;
  const z = d.hr_zones;
  if (!d.has_hr || !z || !Array.isArray(z.time_s) || !Array.isArray(z.labels) || !z.time_s.some(t=>t>0) || !window.renderHrZoneBars) {
    el.style.display='none'; el.innerHTML=''; return;   // graceful: bez HR / bez stref / brak helpera → sekcja znika
  }
  const labels = z.labels, times = z.time_s;
  let domI=0; for (let i=1;i<Math.min(labels.length,times.length);i++) if ((times[i]||0)>(times[domI]||0)) domI=i;   // argmax czasu
  const domPL = (window.HR_ZONE_PL||{})[labels[domI]];
  const domCap = 'trening głównie w ' + labels[domI] + (domPL ? ' ('+domPL+')' : '');
  // paski = wspólny helper sb.js (single source; A przepięte z page-local na renderHrZoneBars)
  el.innerHTML = `<div class="ds-label" style="margin:14px 0 3px;">Strefy tętna</div>
    <div style="font-family:'DM Sans',sans-serif;font-size:9px;letter-spacing:0.04em;color:rgba(240,237,232,0.5);margin-bottom:10px;">${domCap}</div>${window.renderHrZoneBars(z)}`;
  el.style.display='block';
}

window._icuRenderStats = function (d) {
  const el = document.getElementById('ds-icu-stats');
  if (!el) return;
  const st = d.stats;
  if (!st) { el.style.display='none'; el.innerHTML=''; return; }   // stare rowy przed self-heal (v<3)
  const cell = (label, val, unit, sub) => (val==null || val==='') ? '' :
    `<div class="ds-stat-cell">
       <div class="ds-stat-label">${label}</div>
       <div style="display:flex;align-items:baseline;gap:3px;"><span class="ds-stat-val">${val}</span>${unit?`<span class="ds-stat-unit">${unit}</span>`:''}</div>
       ${sub?`<div style="font-size:8px;font-family:'DM Sans',sans-serif;color:rgba(240,237,232,0.32);letter-spacing:0.1em;text-transform:uppercase;margin-top:4px;">${sub}</div>`:''}
     </div>`;
  const grp = (title, cells) => { const c = cells.filter(Boolean); return c.length ?
    `<div class="ds-label" style="margin:14px 0 8px;">${title}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">${c.join('')}</div>` : ''; };

  const cad = window.kadencjaSpm(st.avg_cadence, _icuTypBiegu);
  const groups = [
    grp('Tempo', [ cell('GAP', st.gap_pace_s!=null?_icuFmtPace(st.gap_pace_s):null, '/km', 'tempo wg terenu') ]),
    /* blizna-447: podejście i zejście obok siebie, tymi samymi słowami co w tabeli kilometrów (samo „Spadek −7 m” przy min/max wysokości myliło) */
    grp('Teren', [
      cell('W górę', st.elev_gain_m!=null?Math.round(st.elev_gain_m):null, 'm'),
      cell('W dół', st.elev_loss_m!=null?Math.round(Math.abs(st.elev_loss_m)):null, 'm'),
      cell('Min wys.', st.min_alt_m!=null?Math.round(st.min_alt_m):null, 'm'),
      cell('Max wys.', st.max_alt_m!=null?Math.round(st.max_alt_m):null, 'm'),
    ]),
    grp('Ciało', [
      cell('Kadencja', cad, 'spm'),
      cell('Długość kroku', st.avg_stride_m!=null?st.avg_stride_m.toFixed(2):null, 'm'),
      cell('Temp śr', st.avg_temp_c!=null?Math.round(st.avg_temp_c):null, '°C'),
      cell('Temp max', st.max_temp_c!=null?Math.round(st.max_temp_c):null, '°C'),
    ]),
    d.has_hr ? grp('Obciążenie', [   // graceful: cała grupa znika bez HR
      cell('Max HR', st.max_hr, 'bpm'),
      cell('TSS', st.load!=null?Math.round(st.load):null, ''),
      cell('Intensywność', st.intensity!=null?Math.round(st.intensity):null, '%'),
    ]) : '',
  ].filter(Boolean);

  if (!groups.length) { el.style.display='none'; el.innerHTML=''; return; }
  el.innerHTML = groups.join('');
  el.style.display = 'block';
}

window._icuRenderSplits = function (d, el) {
  const sp = d.splits || [];
  if (!sp.length) { el.innerHTML=''; return; }
  const full = sp.filter(s=>s.pace_s!=null && !s.partial).map(s=>s.pace_s);
  const fastest = full.length? Math.min(...full):null, slowest = full.length? Math.max(...full):null;
  const spread = full.length>1 && slowest>fastest;   // ekstrema oznaczaj TYLKO gdy jest realna różnica (wszystkie równe → brak ▲/▼)
  /* blizna-447: na każdy kilometr „+podejście / −zejście”. Zejście jest w odpowiedziach liczonych od tej zmiany; starsza zapisana odpowiedź ma samo podejście
     (wtedy „+X m” jak dotąd, a funkcja Edge uzupełnia ją przy następnym otwarciu przez właściciela albo trenera). */
  const maZejscia = sp.some(x => x && typeof x.elev_loss_m === 'number');
  const maWys = maZejscia || sp.some(x => x && x.elev_gain_m);
  const wysKm = (s) => { const g = Math.round(Number(s.elev_gain_m) || 0), z = Math.round(Math.abs(Number(s.elev_loss_m) || 0));
    return maZejscia ? ('+' + g + ' / −' + z + ' m') : (g ? ('+' + g + ' m') : ''); };
  el.innerHTML = sp.map(s=>{
    const w = (s.pace_s!=null && slowest>fastest) ? Math.round(100*(slowest - s.pace_s)/(slowest-fastest)) : 50;  // szybszy km = dłuższy pasek
    const mark = (!s.partial && spread && s.pace_s===fastest) ? '<span style="color:#3db870;" title="najszybszy">▲</span>'
               : (!s.partial && spread && s.pace_s===slowest) ? '<span style="color:#ff5b5b;" title="najwolniejszy">▼</span>' : '';
    return `<div style="display:flex;align-items:center;gap:8px;padding:4px 0;font-family:'DM Sans',sans-serif;font-size:11px;color:rgba(240,237,232,0.85);">
      <span style="width:36px;color:var(--muted);flex-shrink:0;">${s.partial? s.km.toFixed(2):(s.km+' km')}</span>
      <span style="flex:1;height:4px;background:rgba(255,255,255,0.06);border-radius:2px;overflow:hidden;"><span style="display:block;height:100%;width:${Math.max(4,w)}%;background:var(--accent);"></span></span>
      <span style="width:60px;text-align:right;flex-shrink:0;">${_icuFmtPace(s.pace_s)}/km ${mark}</span>
      ${d.splits.some(x=>x.hr_avg!=null) ? `<span style="width:44px;text-align:right;flex-shrink:0;color:#ff9b9b;">${s.hr_avg!=null?('♥'+s.hr_avg):''}</span>` : ''}
      ${maWys ? `<span class="ds-icu-wys" style="width:${maZejscia?84:44}px;text-align:right;flex-shrink:0;color:var(--muted);white-space:nowrap;">${wysKm(s)}</span>` : ''}
    </div>`;
  }).join('');
}



/* ── blizna-447: arkusz cudzego treningu (wejście z karty w Społeczności) ──
   Tylko to, co publiczne: rodzaj, data, km, czas, tempo, przewyższenie i liczba braw. Dane z widoku public_training_logs (profil publiczny, bez tętna,
   opisu i notatek dla trenera: obcy nie ma dostępu do tabeli treningów), wykres z funkcji Edge, która obcemu oddaje odpowiedź okrojoną.
   Arkusz jest warstwą na tej samej stronie: „wstecz” i „Zamknij” go zamykają, a lista pod spodem zostaje w tym samym miejscu. */
window.bmSzczegolTreningu = async function (logId, info) {
  const esc = window.escapeHtml;
  if (typeof logId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(logId) || document.getElementById('bm-szczegol')) return false;
  let l = null;
  try {
    const r = await sb.from('public_training_logs').select('id,athlete_id,training_type,distance_km,duration,pace,logged_at,elevation_gain,external_id,source').eq('id', logId).maybeSingle();
    l = r && !r.error ? r.data : null;
  } catch (e) { l = null; }
  if (!l) { if (typeof window.toast === 'function') window.toast('Ten trening nie jest już dostępny.'); return false; }
  if (document.getElementById('bm-szczegol')) return false;
  const ov = document.createElement('div'); ov.id = 'bm-szczegol';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Szczegół treningu');
  ov.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,0.85);display:flex;align-items:flex-end;justify-content:center;';
  const km = Number(l.distance_km) > 0 ? Number(l.distance_km).toFixed(1).replace('.', ',') : '';
  const kiedy = l.logged_at ? new Date(l.logged_at).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const kto = info && typeof info.imie === 'string' ? info.imie.trim().slice(0, 30) : '';
  const brawa = info && typeof info.brawa === 'number' && isFinite(info.brawa) && info.brawa >= 0 ? Math.floor(info.brawa) : null;
  const wznios = Number(l.elevation_gain) > 0 ? Math.round(Number(l.elevation_gain)) : null;
  const kom = (etykieta, wartosc, jedn) => (wartosc == null || wartosc === '') ? '' :
    '<div class="ds-stat-cell"><div class="ds-stat-label">' + etykieta + '</div><div style="display:flex;align-items:baseline;gap:3px;"><span class="ds-stat-val">' + esc(String(wartosc)) + '</span>' + (jedn ? '<span class="ds-stat-unit">' + jedn + '</span>' : '') + '</div></div>';
  /* blizna-480: „Brawa N” to przycisk z listą osób, gdy znamy klucz zdarzenia tablicy i strona ma arkusz listy; inaczej zwykła komórka. Klucz idzie
     przez dataset (wzorzec anty-XSS), obsługa kliknięcia po wstawieniu, bez kodu w atrybucie. */
  const kluczBraw = info && typeof info.klucz === 'string' && /^[tzuop]:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(:[0-9]{4}-[0-9]{2}-[0-9]{2})?$/i.test(info.klucz) && typeof window.bmBrawaOsoby === 'function' ? info.klucz : null;
  const komBraw = brawa > 0 && kluczBraw
    ? '<button type="button" id="bm-szczegol-brawa" class="ds-stat-cell" data-klucz="' + esc(kluczBraw) + '" aria-label="Kto dał brawa: ' + brawa + '" style="text-align:left;cursor:pointer;color:inherit;font:inherit;min-height:44px;"><div class="ds-stat-label">Brawa</div><div style="display:flex;align-items:baseline;gap:6px;"><span class="ds-stat-val">' + brawa + '</span><span style="font-family:\'DM Sans\',sans-serif;font-size:12px;color:rgba(240,237,232,0.7);text-decoration:underline;">kto?</span></div></button>'
    : kom('Brawa', brawa > 0 ? brawa : null, '');
  const komorki = [kom('Dystans', km, 'km'), kom('Czas', l.duration, ''), kom('Tempo', l.pace, '/km'), kom('Przewyższenie', wznios != null ? '+' + wznios : null, 'm'), komBraw].join('');   // blizna-462: „Brawa 0” nie pokazujemy
  const styl = '<style>#bm-szczegol .ds-card{background:#161A20;border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:16px;margin-bottom:16px}'
    + "#bm-szczegol .ds-label{font-size:9px;letter-spacing:0.22em;text-transform:uppercase;font-family:'DM Sans',sans-serif;color:rgba(240,237,232,0.5);margin-bottom:10px}"
    + '#bm-szczegol .ds-stat-cell{background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);border-radius:12px;padding:12px 14px}'
    + "#bm-szczegol .ds-stat-label{font-size:9px;font-family:'DM Sans',sans-serif;color:rgba(240,237,232,0.55);letter-spacing:0.12em;text-transform:uppercase;margin-bottom:5px}"
    + "#bm-szczegol .ds-stat-val{font-family:'Bebas Neue',sans-serif;font-size:26px;color:#fff;line-height:1}"
    + "#bm-szczegol .ds-stat-unit{font-family:'DM Sans',sans-serif;font-size:10px;color:rgba(240,237,232,0.55);margin-left:3px}</style>";
  const przyc = (id, m, t) => '<button id="ds-icu-tab-' + id + '" onclick="_icuSetMetric(\'' + m + '\')">' + t + '</button>';
  ov.innerHTML = styl + '<div id="bm-szczegol-arkusz" style="width:100%;max-width:480px;max-height:92vh;max-height:92dvh;background:#0f0d18;border-radius:24px 24px 0 0;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 0 max(env(safe-area-inset-bottom,0px),24px);">'
    + '<div style="position:sticky;top:0;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px 6px 20px;background:#0f0d18;">'
    + '<div style="min-width:0;font-family:\'DM Sans\',sans-serif;font-size:11px;letter-spacing:0.06em;color:rgba(240,237,232,0.6);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(kto) + (kto && kiedy ? ' · ' : '') + esc(kiedy) + '</div>'
    + '<button id="bm-szczegol-zamknij" type="button" style="flex:none;min-width:44px;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.07);color:#f0ede8;font-family:\'DM Sans\',sans-serif;font-size:12px;letter-spacing:0.06em;cursor:pointer;">Zamknij</button></div>'
    + '<div style="padding:4px 20px 0;">'
    + '<h2 style="margin:0 0 14px;font-family:\'Bebas Neue\',sans-serif;font-weight:400;font-size:34px;line-height:1.05;color:#fff;">' + esc(String(l.training_type || 'Trening').slice(0, 40)) + '</h2>'
    + (komorki ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">' + komorki + '</div>' : '')
    + '<div id="ds-icu-card" class="ds-card" style="display:none;">'
    + '<div id="ds-icu-multi" style="display:none;"></div>'
    + '<div id="ds-icu-loading" style="font-family:\'DM Sans\',sans-serif;font-size:11px;color:rgba(240,237,232,0.6);padding:6px 0;">Ładuję szczegóły…</div>'
    + '<div id="ds-icu-tabs" style="display:none;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' + przyc('pace', 'pace', 'Tempo') + przyc('hr', 'hr', 'Tętno') + przyc('resp', 'resp', 'Oddech') + przyc('cad', 'cad', 'Kadencja') + przyc('alt', 'alt', 'Wysokość') + przyc('temp', 'temp', 'Temperatura') + '</div>'
    + '<div id="ds-icu-chart-wrap" style="display:none;position:relative;height:180px;margin-bottom:12px;"><canvas id="ds-icu-chart"></canvas></div>'
    + '<div id="ds-icu-splits" style="display:none;"></div><div id="ds-icu-stats" style="display:none;"></div><div id="ds-icu-hrzones" style="display:none;"></div>'
    + '<div id="ds-icu-msg" style="display:none;font-family:\'DM Sans\',sans-serif;font-size:11px;color:rgba(240,237,232,0.6);padding:6px 0;"></div>'
    + '</div></div></div>';
  const przewijanie = document.body.style.overflow;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const zamknij = window.bmWarstwa.otworz(function () {
    if (_icuChart) { try { _icuChart.destroy(); } catch (e) {} _icuChart = null; }
    window._icuMapaSprzataj();
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    document.body.style.overflow = przewijanie;
    try { if (info && info.wroc && typeof info.wroc.focus === 'function') info.wroc.focus(); } catch (e) {}
  });
  document.getElementById('bm-szczegol-zamknij').onclick = zamknij;
  { const bb = document.getElementById('bm-szczegol-brawa'); if (bb) bb.addEventListener('click', function () { window.bmBrawaOsoby(bb.dataset.klucz, { wroc: bb }); }); }   // blizna-480
  ov.addEventListener('click', function (ev) { if (ev.target === ov) zamknij(); });
  try { document.getElementById('bm-szczegol-zamknij').focus(); } catch (e) {}
  if (l.source === 'intervals' && l.external_id) { try { await window._renderIcuDetail([l]); } catch (e) {} }
  return true;
};

/* ── blizna-480: kto dał brawa (rpc spolecznosc_brawa_osoby, migracja 20261247) ──
   Decyzja Filipa 2.12: dotknięcie liczby braw (wiersz Społeczności, własny wpis, komórka „Brawa” w szczególe) pokazuje listę osób. Kto co widzi,
   pilnuje baza: listę dostaje tylko ten, kto widzi zdarzenie na tablicy; osoby z profilem publicznym z imieniem, zdjęciem i linkiem do profilu,
   osobę z profilem PRYWATNYM z imienia widzi tylko autor (bez zdjęcia i linku), a pozostali dostają ją jako „i N osób” (bez zmiany prywatności
   z 1.12). Arkusz leży nad szczegółem treningu (z-index 9100), zamyka go Zamknij, tło i przycisk wstecz (bmWarstwa). */
window.bmBrawaOsoby = async function (klucz, opcje) {
  const esc = window.escapeHtml, o = opcje || {};
  if (typeof klucz !== 'string' || !/^[tzuop]:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(:[0-9]{4}-[0-9]{2}-[0-9]{2})?$/i.test(klucz) || document.getElementById('bm-brawa')) return false;
  let d = null;
  try { const r = await sb.rpc('spolecznosc_brawa_osoby', { p_klucz: klucz }); d = r && !r.error ? r.data : null; } catch (e) { d = null; }
  if (!d || typeof d !== 'object' || !Array.isArray(d.osoby)) { if (typeof window.toast === 'function') window.toast('Nie udało się pokazać, kto dał brawa.'); return false; }
  if (document.getElementById('bm-brawa')) return false;
  const RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const odm = (n, a, b, c) => (n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c);
  const ukryte = Math.max(0, Math.floor(Number(d.ukrytych) || 0)), ile = Math.max(0, Math.floor(Number(d.ile) || 0));
  const mini = (id, wersja) => {
    const v = Number(wersja); if (!RE.test(id) || !(isFinite(v) && v > 0 && Math.floor(v) === v)) return '';
    try { const u = sb.storage.from('biegamy-assets').getPublicUrl('avatars/' + id.toLowerCase() + '.jpg.mini'); const a = u && u.data && typeof u.data.publicUrl === 'string' ? u.data.publicUrl + '?v=' + v : ''; return a && typeof window.safeUrlAttr === 'function' ? window.safeUrlAttr(a) : ''; } catch (e) { return ''; }
  };
  const wiersze = d.osoby.filter((x) => x && typeof x === 'object').slice(0, 200).map((x) => {
    const ja = x.ja === true, id = !ja && RE.test(String(x.id || '')) ? String(x.id).toLowerCase() : null;
    const imie = ja ? 'Ty' : (typeof x.imie === 'string' && x.imie.trim() ? x.imie.trim().slice(0, 30) : 'Zawodnik');
    const zdj = id ? mini(id, x.awatar) : '';
    const kolko = '<span class="bm-br-av" aria-hidden="true">' + esc((Array.from(imie)[0] || '?').toUpperCase()) + (zdj ? '<img src="' + esc(zdj) + '" alt="" width="40" height="40" loading="lazy">' : '') + '</span>';
    const tresc = kolko + '<span class="bm-br-im">' + esc(imie) + '</span>';
    return '<li>' + (id ? '<a class="bm-br-w" href="profil.html?id=' + encodeURIComponent(id) + '">' + tresc + '</a>' : '<span class="bm-br-w">' + tresc + '</span>') + '</li>';
  });
  if (ukryte > 0) wiersze.push('<li><span class="bm-br-w bm-br-ukr">i ' + ukryte + ' ' + odm(ukryte, 'osoba', 'osoby', 'osób') + '</span></li>');
  const ov = document.createElement('div'); ov.id = 'bm-brawa';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Kto dał brawa');
  ov.style.cssText = 'position:fixed;inset:0;z-index:9100;background:rgba(0,0,0,0.6);display:flex;align-items:flex-end;justify-content:center;';
  ov.innerHTML = '<style>#bm-brawa .bm-br-lista{list-style:none;margin:0;padding:0}#bm-brawa .bm-br-w{display:flex;align-items:center;gap:12px;min-height:52px;color:#f0ede8;text-decoration:none;font:600 15px/1.3 \'DM Sans\',sans-serif}'
    + '#bm-brawa .bm-br-av{position:relative;flex:none;width:40px;height:40px;border-radius:50%;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#262630;color:#f0ede8;font:700 16px/1 \'DM Sans\',sans-serif}'
    + '#bm-brawa .bm-br-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#bm-brawa .bm-br-ukr{color:rgba(240,237,232,0.7);font-weight:400;padding-left:52px}</style>'
    + '<div style="width:100%;max-width:480px;max-height:70vh;max-height:70dvh;overflow-y:auto;background:#0f0d18;border-radius:24px 24px 0 0;padding:10px 20px max(env(safe-area-inset-bottom,0px),20px);">'
    + '<div style="position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 0 8px;background:#0f0d18;">'
    + '<h2 style="margin:0;font:400 26px/1.1 \'Bebas Neue\',sans-serif;color:#fff;">Brawa' + (ile > 0 ? ' · ' + ile : '') + '</h2>'
    + '<button id="bm-brawa-zamknij" type="button" style="flex:none;min-width:44px;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid rgba(255,255,255,0.2);background:rgba(255,255,255,0.07);color:#f0ede8;font:600 14px/1 \'DM Sans\',sans-serif;cursor:pointer;">Zamknij</button></div>'
    + (wiersze.length ? '<ul class="bm-br-lista">' + wiersze.join('') + '</ul>' : '<p style="margin:8px 0 4px;font:400 14px/1.4 \'DM Sans\',sans-serif;color:rgba(240,237,232,0.7);">Nikt jeszcze nie dał brawa.</p>')
    + '</div>';
  ov.querySelectorAll('img').forEach(function (i) { i.addEventListener('error', function () { if (i.parentNode) i.parentNode.removeChild(i); }); });
  document.body.appendChild(ov);
  const zamknij = window.bmWarstwa.otworz(function () {
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    try { if (o.wroc && typeof o.wroc.focus === 'function') o.wroc.focus(); } catch (e) {}
  });
  document.getElementById('bm-brawa-zamknij').onclick = zamknij;
  ov.addEventListener('click', function (ev) { if (ev.target === ov) zamknij(); });
  try { document.getElementById('bm-brawa-zamknij').focus(); } catch (e) {}
  return true;
};

  // Soft confirm 2-przyciskowy (promise). Klik w tło / "To bieg" = 'run'; "To rower" = 'bike'.
  window.askBikeOrRun = function(distKm, paceStr) {
    return new Promise((resolve) => {
      document.getElementById('_bikeAsk')?.remove();
      const m = document.createElement('div');
      m.id = '_bikeAsk';
      m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:10001;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px);';
      const done = (v) => { m.remove(); resolve(v); };
      const detail = (distKm ? Math.round(distKm) + ' km' : '') + (paceStr ? ' po ' + paceStr + '/km' : '');
      m.innerHTML = '<div style="max-width:380px;width:100%;background:linear-gradient(140deg,#1a1422,#13101a);border:1px solid rgba(232,86,30,0.3);border-radius:16px;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,0.6);text-align:center;">'
        + '<div style="font-size:40px;line-height:1;margin-bottom:10px;">🚴</div>'
        + '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:22px;color:#fff;letter-spacing:0.03em;margin-bottom:8px;">To wygląda na rower</div>'
        + '<div style="font-family:\'DM Sans\',sans-serif;font-size:13px;color:rgba(255,255,255,0.7);line-height:1.5;margin-bottom:18px;">' + detail + ' — to tempo jest niemożliwe dla biegu. Zapisać jako trening zastępczy?</div>'
        + '<div style="display:flex;gap:10px;">'
        + '<button id="_baRun" style="flex:1;background:transparent;color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:10px;padding:12px;font-family:\'DM Sans\',sans-serif;font-size:12px;cursor:pointer;">To bieg</button>'
        + '<button id="_baBike" style="flex:1;background:linear-gradient(135deg,#e8561e,#ff8a4c);color:#fff;border:none;border-radius:10px;padding:12px;font-family:\'DM Sans\',sans-serif;font-size:12px;font-weight:700;cursor:pointer;">To rower 🚴</button>'
        + '</div></div>';
      m.addEventListener('click', (e) => { if (e.target === m) done('run'); });  // klik w tło = soft "zostaw bieg"
      document.body.appendChild(m);
      document.getElementById('_baRun').onclick = () => done('run');
      document.getElementById('_baBike').onclick = () => done('bike');
    });
  };

  /* ── ODRZUCONE ZAPISY ────────────────────────────────────────────────────
     Do 16.08.2026 nie mieliśmy ŻADNEJ widoczności, jak często komuś nie udaje
     się czegoś zapisać. PostgREST oddaje błąd jako WARTOŚĆ, nie wyjątek, więc
     `window.addEventListener('error')` go nie widzi, a kod robił tylko
     console.error. O Adamie (2.08, 49 nieudanych prób zapisu treningu)
     dowiedzieliśmy się WYŁĄCZNIE po śladzie w storage — czyli przez usterkę,
     którą naprawiliśmy tego samego dnia. Ten ślad już nie powstanie.

     !! WĄSKI ZAKRES: tylko tam, gdzie człowiek CHCIAŁ coś zapisać i nie mógł.
        W kliencie jest 271 wywołań zapisu; instrumentujemy osiem. Reguła dla
        nowego kodu: jeśli po `{ error }` pokazujesz człowiekowi komunikat —
        zgłoś też zapis. `notifications` (tło: odznaki, pushe) NIE podlega. */

  var _wZglaszaniu = false;

  /* !! NIGDY `details` ANI `hint`. Sprawdzone empirycznie 16.08.2026 na żywej
     bazie: `message` niesie wyłącznie nazwę ograniczenia i tabeli, ale
     `details` niesie CAŁY ODRZUCONY WIERSZ —
       „Failing row contains (8c713bc0…, null, 767aa4e6…, 99999, …)"
     — razem z athlete_id i wszystkimi wartościami. Przy FK jest tam klucz:
       „Key (athlete_id)=(00000000-…) is not present in table athletes".
     Zapisanie tego do client_errors wsadziłoby dane osobowe do tabeli
     diagnostycznej. Pilnuje tego tests/zglaszanie-zapisow.test.js. */
  window.zglosNieudanyZapis = function (operacja, tabela, error) {
    /* Trzy zabezpieczenia przed pętlą — to JEDYNE miejsce, w którym błąd
       w logowaniu błędów mógłby zapętlić aplikację. */
    if (_wZglaszaniu) return;                      // 1) re-entrancy
    if (tabela === 'client_errors') return;        // 2) nigdy o sobie samym
    try { if (!window._authUid) return; } catch (_) { return; }  // 3) bez sesji RLS i tak odrzuci
    _wZglaszaniu = true;
    try {
      var kod = (error && (error.code || error.name)) || 'brak-kodu';
      var tresc = String((error && error.message) || '').slice(0, 300);
      window.sb.from('client_errors').insert({
        user_id: window._authUid,
        url: (location.pathname + location.search).slice(0, 990),
        kind: 'zapis',
        source: String(tabela || '').slice(0, 90),
        message: (operacja || '?') + ' · ' + kod + ' · ' + tresc,
        user_agent: String(navigator.userAgent || '').slice(0, 500),
        app_version: window._appVersion || null,
        created_at: new Date().toISOString()
      }).then(function () { _wZglaszaniu = false; },
              function () { _wZglaszaniu = false; });   // self-swallow: NIE logujemy porażki logowania
    } catch (_) { _wZglaszaniu = false; }
  };

  /* ── DANE, KTÓRYCH NIE UMIEMY ODCZYTAĆ → client_errors, kind='dane' ────────
     Drugi kanał tego samego przyrządu. `zglosNieudanyZapis` mówi „baza odrzuciła
     zapis"; ten mówi „baza oddała wartość, której klient nie rozumie". Do
     13.09.2026 taka wartość była połykana przez `try { JSON.parse } catch { [] }`
     w kilkunastu miejscach — bez śladu, a `[]` w miejscu, które zaraz zapisuje,
     NADPISYWAŁO ją na stałe.
     ⚠️ NIGDY TREŚCI. `race_goals` niesie nazwy startów i daty — dane osobowe.
        Logujemy kolumnę, miejsce, powód, TYP i DŁUGOŚĆ. Tyle wystarcza, żeby
        odróżnić „ucięty napis" od „obiekt zamiast tablicy".
     ⚠️ Przyrząd sprawdzony 13.09.2026 zanim dostał drugi kanał: kod (3/3 inserty
        w piaskownicy z sesją), payload (8/8 kolumn istnieje), RLS (insert jako
        authenticated PRZESZEDŁ), przeglądarka→PostgREST (407 wierszy
        `unhandledrejection` tą samą drogą). Te same trzy bezpieczniki pętli. */
  window.zglosZleDane = function (kolumna, miejsce, powod, typ, dlugosc) {
    if (_wZglaszaniu) return;
    try { if (!window._authUid) return; } catch (_) { return; }
    _wZglaszaniu = true;
    try {
      window.sb.from('client_errors').insert({
        user_id: window._authUid,
        url: (location.pathname + location.search).slice(0, 990),
        kind: 'dane',
        source: String(kolumna || '').slice(0, 90),
        message: (String(miejsce || '?') + ' · ' + String(powod || '?') + ' · typ=' + String(typ || '?')
                  + ' · dl=' + (Number(dlugosc) || 0)).slice(0, 300),
        user_agent: String(navigator.userAgent || '').slice(0, 500),
        app_version: window._appVersion || null,
        created_at: new Date().toISOString()
      }).then(function () { _wZglaszaniu = false; },
              function () { _wZglaszaniu = false; });
    } catch (_) { _wZglaszaniu = false; }
  };

  /* ── race_goals: JEDNO miejsce odczytu i zapisu ─────────────────────────────
     `athletes.race_goals` to kolumna TEKSTOWA z JSON-em (34 osoby, 159 celów,
     max 1922 znaki — stan 13.09.2026). Czytana była w 23 miejscach, pisana
     w 14, każde przez własny `JSON.parse`/`JSON.stringify`.

     ⚠️ DWIE FUNKCJE ODCZYTU, NIE JEDNA — i to jest cała treść tego bloku.
        `parseRaceGoals` zwraca tablicę ZAWSZE i nadaje się do RENDERU: pusta
        lista przy uszkodzonej wartości to prawda ekranu („nie umiem pokazać").
        Ale 7 miejsc robi odczyt → modyfikuj → ZAPISZ, i tam `[]` przy uszkodzonej
        wartości znaczy: dopisz jeden cel do pustej listy i nadpisz kolumnę.
        Uszkodzenie nie „znika po cichu" — jest ZASTĘPOWANE, na stałe, bez śladu
        (w zawodnik.html nawet bez kliknięcia, przy ładowaniu strony). Dlatego
        „0 nieparsowalnych dziś" nie dowodzi, że nikt nie stracił celów.
        Helper zwracający `[]` w takie miejsce przeniósłby cichą utratę
        z siedmiu miejsc do jednego. Stąd `czytajRaceGoals` → { cele, uszkodzone }
        i zasada: MIEJSCE ZAPISU ODMAWIA przy `uszkodzone`, z toastem
        `RACE_GOALS_ODMOWA`, zamiast nadpisywać.

     ⚠️ PRZYJMUJE NAPIS I OBIEKT. Od pierwszego dnia gotowe na `jsonb` — po
        zmianie typu kolumny odczyt zwróci tablicę, nie napis, i nic tu nie
        trzeba ruszać. `serializeRaceGoals` jest jedynym miejscem, które przy
        migracji zmieni się z `JSON.stringify(arr)` na `arr`.

     Nie-tablica (obiekt, liczba) → `[]` + zgłoszenie, NIE opakowanie: obiekt
     `{name,date}` zamiast `[{…}]` to błąd zapisu, nie inny format — opakowanie
     utrwaliłoby go jako legalny. */
  window.RACE_GOALS_ODMOWA = 'Twoje cele są w stanie, którego nie umiem odczytać — nie nadpisuję ich. Napisz do nas.';

  window.czytajRaceGoals = function (raw, miejsce) {
    if (raw == null || raw === '') return { cele: [], uszkodzone: false };
    var v = raw;
    if (typeof raw === 'string') {
      try { v = JSON.parse(raw); }
      catch (_) {
        window.zglosZleDane('athletes.race_goals', miejsce, 'nieparsowalne', 'string', raw.length);
        return { cele: [], uszkodzone: true };
      }
    }
    if (!Array.isArray(v)) {
      window.zglosZleDane('athletes.race_goals', miejsce, 'nie-tablica', v === null ? 'null' : typeof v, String(raw).length);
      return { cele: [], uszkodzone: true };
    }
    /* Element nie-obiekt (null, napis) wypada z listy, ale NIE unieważnia
       całości: reszta celów jest prawdziwa i zapis jej nie zgubi. Zgłaszamy. */
    var czyste = v.filter(function (g) { return g && typeof g === 'object'; });
    if (czyste.length !== v.length) {
      window.zglosZleDane('athletes.race_goals', miejsce, 'element-nie-obiekt', 'array', String(raw).length);
    }
    return { cele: czyste, uszkodzone: false };
  };

  /** Skrót dla RENDERU. Do miejsc, które ZAPISUJĄ, użyj `czytajRaceGoals` i sprawdź `uszkodzone`. */
  window.parseRaceGoals = function (raw, miejsce) {
    return window.czytajRaceGoals(raw, miejsce).cele;
  };

  /** Jedyne miejsce, które wie, w jakiej postaci kolumna przyjmuje wartość. */
  window.serializeRaceGoals = function (cele) {
    return JSON.stringify(Array.isArray(cele) ? cele : []);
  };

  /* PLAN STARTOWY (Okienko, Filip 3.11): starty z planu → cele. Ta sama kolumna i ten sam zapis co modal celu w zawodnik.html: świeży odczyt, czytajRaceGoals (uszkodzone = odmowa),
     dopisanie NA KOŃCU, serializeRaceGoals, goal/target_date z pierwszego celu. Już obecny cel (klucz imprezy albo nazwa + data) zostaje nietknięty. → {dodane} albo {blad}. */
  window.scalCeleStartowe = function (cele, starty) {
    var wynik = (Array.isArray(cele) ? cele : []).slice(), dodane = 0;
    (Array.isArray(starty) ? starty : []).forEach(function (s) {
      var name = s && typeof s.name === 'string' ? s.name.trim().slice(0, 200) : '', date = s && /^\d{4}-\d{2}-\d{2}$/.test(String(s.date || '')) ? s.date : '';
      if (!name || !date) return;
      var jest = wynik.some(function (g) { return (s.impreza_klucz && g.impreza_klucz === s.impreza_klucz) || (String(g.name || '').toLowerCase() === name.toLowerCase() && String(g.date || '').slice(0, 10) === date); });
      if (jest) return;
      var cel = { name: name, date: date, race_id: null };
      if (typeof s.impreza_klucz === 'string' && s.impreza_klucz) cel.impreza_klucz = s.impreza_klucz;
      if (typeof s.miejscowosc === 'string' && s.miejscowosc) cel.miejscowosc = s.miejscowosc.slice(0, 80);
      if (Number(s.distance_km) > 0) cel.distance_km = Number(s.distance_km);
      wynik.push(cel); dodane++;
    });
    return { cele: wynik, dodane: dodane };
  };
  window.dodajCeleStartowe = async function (klient, starty) {
    var sesja = (await klient.auth.getSession()).data.session;
    if (!sesja) return { blad: 'sesja' };
    var o = await klient.from('athletes').select('id,race_goals').eq('user_id', sesja.user.id).maybeSingle();
    if (o.error || !o.data) return { blad: 'odczyt' };
    var odczyt = window.czytajRaceGoals(o.data.race_goals, 'sb.js:dodajCeleStartowe');
    if (odczyt.uszkodzone) return { blad: 'uszkodzone' };
    var s = window.scalCeleStartowe(odczyt.cele, starty);
    if (!s.dodane) return { dodane: 0 };
    var u = await klient.from('athletes').update({ race_goals: window.serializeRaceGoals(s.cele), goal: (s.cele[0] && s.cele[0].name) || null, target_date: (s.cele[0] && s.cele[0].date) || null }).eq('id', o.data.id);
    if (u.error) { if (window.zglosNieudanyZapis) window.zglosNieudanyZapis('update', 'race_goals', u.error); return { blad: 'zapis' }; }
    return { dodane: s.dodane };
  };

  /* Polskie zdanie mówiące, CO ZROBIĆ. Surowy komunikat PostgREST po angielsku
     nie mówi człowiekowi nic — a przy toaście bez `max-width` widać z niego
     jakieś 45 znaków ze środka.
     !! OSTATNI PRZYPADEK JEST NAJWAŻNIEJSZY: kodów, których jeszcze nie
        widzieliśmy, NIE tłumaczymy — bo tłumaczenie czegoś nieobserwowanego
        to zgadywanie. Kod leci wtedy do konsoli I do client_errors, żeby dało
        się dopisać właściwe zdanie, gdy zobaczymy, co realnie występuje. */
  window.komunikatBledu = function (error) {
    var m = String((error && error.message) || '');
    var k = (error && error.code) || '';
    if (k === '42501' || /row-level security/i.test(m))
      return 'Nie masz uprawnień do tego zapisu. Wyloguj się i zaloguj ponownie.';
    if (k === '23503' || /foreign key/i.test(m))
      return 'Twoja sesja wygasła. Zaloguj się ponownie.';
    if (/distance_sane/.test(m))
      return 'Dystans wygląda nieprawidłowo — sprawdź wartość.';
    if (k === 'PGRST116' || /no rows|0 rows/i.test(m))
      return 'Nie udało się zapisać. Odśwież stronę i spróbuj jeszcze raz.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m))
      return 'Brak połączenia. Sprawdź internet — dane nie zostały wysłane.';
    return 'Nie udało się zapisać. Spróbuj ponownie za chwilę.' + (k ? ' (' + k + ')' : '');
  };

  /* Pytanie o drugi trening tego samego dnia. Zastępuje trigger cooldownu,
     zdjęty 16.08.2026 (supabase/migrations/20260816_zdjecie_cooldownu.sql).

     !! MÓWI, CO JUŻ JEST — nie „błąd duplikatu". Człowiek ma rozpoznać własny
        wpis i sam rozstrzygnąć. Stara reguła szła jeszcze dalej i radziła
        USUNĄĆ poprzedni log, czyli skasować prawdziwe dane.

     !! MODAL W DOM-ie, NIE confirm(). W zainstalowanej aplikacji przeglądarka
        potrafi zablokować confirm()/alert() BEZ ŚLADU — wtedy pytanie by się
        nie pokazało, a zapis poszedłby dalej, więc człowiek zapisałby drugi
        wpis nie widząc pytania. Wzorzec z window.askBikeOrRun, sprawdzonej
        w tej samej funkcji saveLog.

     !! Klik w tło = ANULUJ. W askBikeOrRun tło znaczy „zostaw jak jest", bo tam
        obie odpowiedzi są nieszkodliwe. Tutaj jedna dopisuje wiersz, więc
        domyślną musi być ta, która nic nie robi. */
  /* ── PODWOJNY ZAPIS: klucz idempotencji + zamek miedzy kartami ──────────
     Zmierzone 16.08.2026: od zdjecia cooldownu powstalo 10 nadmiarowych
     wierszy u 3 osob i WSZYSTKIE w oknie 30 sekund — czyli sto procent to
     retry, zero swiadomych. Magdalena: cztery identyczne zapisy w 15 s,
     dwa w TEJ SAMEJ sekundzie. Pytanie „Masz juz trening z tego dnia" tego
     nie lapie i nie moglo: dziala miedzy roznymi wypelnieniami formularza,
     a tu chodzi o JEDNO wypelnienie wyslane kilka razy. */

  /* Klucz zycia formularza. Nowy przy KAZDYM otwarciu, ten sam przez cale
     wypelnianie — wiec powtorzone wyslanie tej samej tresci ma ten sam klucz. */
  window.nowyKluczZapisu = function () {
    try {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID();
      }
    } catch (_) {}
    /* Starsze WebView (Messenger) nie ma randomUUID — losowosc wystarczajaca,
       bo klucz zyje minuty, nie lata, i jest unikalny w obrebie jednej osoby. */
    return 'k-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  };

  /* Zamek miedzy KARTAMI. `_savingLog` w zawodnik.html jest zmienna
     per-zaladowanie strony, wiec dwie otwarte karty maja dwa niezalezne
     guardy i zadna nie widzi drugiej. localStorage jest wspolny dla wszystkich
     kart tego samego originu.
     ⚠️ NIE dziala miedzy URZADZENIAMI ani po wyczyszczeniu danych przegladarki
        — to warstwa tania, nie szczelna. Twarda bariera moglaby byc wylacznie
        po stronie bazy (trigger z oknem 60 s), a to osobna decyzja. */
  window.zamekZapisu = function (odcisk, sekundy) {
    var klucz = 'bm_zapis_' + odcisk;
    var okno = (sekundy || 60) * 1000;
    try {
      var byl = +localStorage.getItem(klucz) || 0;
      if (byl && (Date.now() - byl) < okno) return false;   // ktos wlasnie zapisuje
      localStorage.setItem(klucz, String(Date.now()));
      return true;
    } catch (_) { return true; }    /* brak localStorage nie moze BLOKOWAC zapisu */
  };

  /* ⚠️ ZWOLNIENIE ZAMKA PO NIEUDANYM ZAPISIE. Bez tego zamek blokowalby
     LEGALNA powtorke: czlowiekowi padl zapis (siec, RLS), klika „Zapisz"
     jeszcze raz w ciagu 30 sekund i dostaje „juz zapisane" — a NIE JEST.
     To zamienilo by ochrone przed duplikatem w utrate treningu, czyli
     naprawe w gorsza wersje problemu.
     Rozroznienie jest proste, bo zamek zna JEDEN fakt: czy zapis sie UDAL.
     Udal sie  -> zamek zostaje przez okno (blokuje retry TEGO SAMEGO).
     Nie udal  -> zamek znika NATYCHMIAST (powtorka jest w pelni legalna). */
  window.zwolnijZamek = function (odcisk) {
    try { localStorage.removeItem('bm_zapis_' + odcisk); } catch (_) {}
  };

  /* Odcisk tresci — te same dane w tej samej dobie daja ten sam napis. */
  window.odciskZapisu = function (czesci) {
    return (czesci || []).map(function (x) { return String(x == null ? '' : x); })
      .join('|').toLowerCase().replace(/[^a-z0-9|.:-]/g, '');
  };

  window.pytajODrugiTrening = function (opis) {
    return new Promise(function (resolve) {
      try { var s = document.getElementById('_dupAsk'); if (s) s.remove(); } catch (_) {}
      var m = document.createElement('div');
      m.id = '_dupAsk';
      m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:10001;display:flex;'
        + 'align-items:center;justify-content:center;padding:20px;';
      var done = function (v) { try { m.remove(); } catch (_) {} resolve(v); };
      var esc = window.escapeHtml || function (x) { return String(x); };
      m.innerHTML = '<div style="max-width:380px;width:100%;background:linear-gradient(140deg,#1a1422,#13101a);'
        + 'border:1px solid rgba(255,255,255,0.12);border-radius:18px;padding:22px;text-align:center;">'
        + '<div style="font-size:40px;line-height:1;margin-bottom:10px;">🏃</div>'
        + '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:22px;color:#fff;letter-spacing:0.03em;margin-bottom:10px;">'
        + 'Masz już trening z tego dnia</div>'
        + '<div style="font-family:\'DM Sans\',sans-serif;font-size:13px;color:#fff;background:rgba(255,255,255,0.06);'
        + 'border-radius:10px;padding:10px 12px;margin-bottom:12px;">' + esc(opis) + '</div>'
        + '<div style="font-size:13px;color:rgba(255,255,255,0.7);line-height:1.5;margin-bottom:16px;">'
        + 'To drugi trening czy pomyłka?</div>'
        + '<div style="display:flex;gap:10px;">'
        + '<button id="_dupNie" style="flex:1;background:transparent;color:#fff;border:1px solid rgba(255,255,255,0.2);'
        + 'border-radius:12px;padding:12px;font-size:13px;cursor:pointer;">Anuluj</button>'
        + '<button id="_dupTak" style="flex:1;background:linear-gradient(135deg,#e8561e,#ff8a4c);color:#fff;border:none;'
        + 'border-radius:12px;padding:12px;font-size:13px;font-weight:600;cursor:pointer;">Dodaj drugi</button>'
        + '</div></div>';
      m.addEventListener('click', function (e) { if (e.target === m) done(false); });
      document.body.appendChild(m);
      document.getElementById('_dupNie').onclick = function () { done(false); };
      document.getElementById('_dupTak').onclick = function () { done(true); };
    });
  };

  /* ═══════════════════════════════════════════════════════════════
     ZAPIS LOGU — JEDYNE MIEJSCE, KTORE PISZE DO training_logs Z FORMULARZA
     ═══════════════════════════════════════════════════════════════

     Scalone 27.08.2026 z TRZECH kopii: zawodnik.html:saveLog (387 linii),
     kalendarz.html:saveLog (147) i ogona kalendarz.html:saveTraining.
     Kazda kopia miala inny zestaw ochron i innych wad:

       - kalendarz:saveLog nie mial ZADNEJ z czterech warstw → 25 grup
         duplikatow, 38 nadmiarowych logow u 8 osob, odstepy od 111 ms;
       - saveTraining tez nie mial zadnej → 75 par manual+manual;
       - zawodnik mial komplet warstw, ale NIE mial czyszczenia tempa dla
         nie-biegow → 40 nie-biegowych logow ma dzis wypelnione tempo;
       - kalendarz:saveLog nie kompresowal zdjec i nie ponawial uploadu,
         wiec chwilowy blad sieci CICHO gubil zalacznik.

     !! DRYF SZEDL W OBIE STRONY — zadna kopia nie byla kanoniczna. Dlatego
        scalenie, a nie bramka pilnujaca zgodnosci z wzorcem: nie bylo wzorca.

     KONTRAKT `pola`: `undefined` = NIE RUSZAJ kolumny, `null` = WYCZYSC.
     !! To nie kosmetyka. Zawodnik MUSI moc wyczyscic attachment_url, gdy
        czlowiek usunal wszystkie zdjecia, a saveTraining robi UPDATE
        CZESCIOWY (tylko zalacznik/strava/komentarz). Uproszczenie tego do
        „falsy = nie ruszaj" odbiera pierwsza mozliwosc; do „zawsze pisz"
        kasuje dane przy drugiej. Pilnuje tego tests/blizna-27-*. */

  /* Zamek „zapis w toku" WSPOLNY dla wszystkich modali jednego zaladowania
     strony. Wczesniej kazda kopia miala wlasna flage albo zadna, wiec dwa
     otwarte modale zapisywaly rownolegle. */
  var _zapisWToku = false;

  window.zapiszLog = async function (w) {
    if (_zapisWToku) {
      console.warn('[zapiszLog] zapis juz trwa — pomijam');
      return { ok: false, powtorzony: false, komunikat: null, wToku: true };
    }
    _zapisWToku = true;
    var odcisk = null;
    try {
      if (!w || !w.athleteId || !w.dzien) {
        return { ok: false, komunikat: 'Błąd sesji — zaloguj się ponownie' };
      }
      var edycja = !!w.idLoguDoEdycji;
      if (!edycja && !w.typ) {
        return { ok: false, komunikat: 'Brak typu treningu — nie zapisano' };
      }
      var pola = Object.assign({}, w.pola || {});

      /* NIE-BIEG NIE MA TEMPA. Poprawka zyla tylko w kalendarz.html; tutaj
         obowiazuje wszystkich. Nie rusza danych juz zapisanych — 40 wierszy
         z tempem przy nie-biegu zostaje do osobnej decyzji o backfillu. */
      /* ⚠️ TYLKO gdy wolajacy W OGOLE podal tempo. Przy UPDATE czesciowym
         (saveTraining dopina zdjecia do istniejacego logu) `pace` jest
         `undefined` — wyzerowanie go tutaj SKASOWALOBY tempo wpisane
         wczesniej z innego ekranu. Kontrakt „undefined = nie ruszaj"
         obowiazuje takze normalizacje, nie tylko przepisanie pola. */
      if (pola.pace !== undefined && window.isRunType && !window.isRunType(w.typ)) {
        pola.pace = null;
      }

      /* logged_at Z JAWNYM OFFSETEM STREFY. Kalendarz pisal gole
         'T12:00:00', ktore Postgres czyta w strefie sesji (UTC) — wychodzilo
         14:00 czasu polskiego zamiast 12:00. Doba warszawska ta sama, wiec
         klucz dnia byl bezpieczny, ale zmierzone 27.08: 341 z 876 logow
         `manual` i 127 z 251 `ocr` stoi na innej godzinie niz reszta. */
      var wPoludnie = new Date(w.dzien + 'T12:00:00');
      var off = -wPoludnie.getTimezoneOffset();
      var znak = off >= 0 ? '+' : '-';
      var gg = String(Math.floor(Math.abs(off) / 60)).padStart(2, '0');
      var mm2 = String(Math.abs(off) % 60).padStart(2, '0');
      var loggedAt = w.dzien + 'T12:00:00' + znak + gg + ':' + mm2;

      // ── UPLOAD: kompresja → retry → znacznik na obiekcie File ─────────────
      /* Zalaczniki JUZ ZAPISANE (po ewentualnych usunieciach w modalu) —
         nowo wgrane dokladaja sie do nich. Bez tego edycja logu ze zdjeciem
         gubilaby stare zdjecia przy dodaniu nowego. */
      var sciezki = (w.zalacznikiIstniejace || []).slice();
      var pliki = w.pliki || [];
      var baza = Date.now();
      for (var i = 0; i < pliki.length; i++) {
        var plik = pliki[i];
        if (!plik) continue;
        /* WARSTWA C. Znacznik siedzi NA OBIEKCIE File, bo File zyje dokladnie
           tyle co lista wybranych plikow i ginie razem z nia przy zamknieciu
           modala. Osobna mapa wymagalaby wlasnego sprzatania. */
        if (plik._bmPath) { sciezki.push(plik._bmPath); continue; }
        var prep = await window.prepUpload(plik, 1600, 0.85);
        if (!prep.ok) {
          return { ok: false, komunikat: window.komunikatZaDuzy
            ? window.komunikatZaDuzy(plik.size, 15 * 1024 * 1024, 'zrzut')
            : ('Plik za duży (max 15 MB): ' + plik.name) };
        }
        var rand = Math.random().toString(36).slice(2, 7);
        var sciezka = w.athleteId + '/' + baza + '_' + i + '_' + rand + '.' + prep.ext;
        var upWynik = await window.storageUploadRetry(
          'training-screenshots', sciezka, prep.data,
          { upsert: true, contentType: prep.contentType });
        if (upWynik && upWynik.error) {
          /* ⚠️ BLAD UPLOADU PRZERYWA ZAPIS. Kalendarz mial tu `if (!upErr)`
             BEZ `else`, wiec log zapisywal sie BEZ zalacznika i czlowiek nie
             dostawal o tym informacji — cicha utrata danych. */
          return { ok: false, komunikat: 'Błąd uploadu: ' + upWynik.error.message };
        }
        plik._bmPath = sciezka;
        sciezki.push(sciezka);
      }
      /* Trzy stany, nie dwa: sa zalaczniki → zapisz; czlowiek WYRAZNIE usunal
         wszystkie → wyczysc na null; nie dotykal → zostaw `undefined`, czyli
         nie ruszaj kolumny. Srodkowy przypadek jest tym, ktory ginie przy
         „uproszczeniu" kontraktu do falsy/truthy. */
      if (sciezki.length) pola.attachment_url = sciezki.join(',');
      else if (w.wyczyscZalaczniki) pola.attachment_url = null;

      // ── Payload: `undefined` pomijamy, `null` przechodzi jako wyczyszczenie ──
      var payload = {};
      ['distance_km', 'duration', 'pace', 'heart_rate', 'feel', 'comment',
       'strava_link', 'elevation_gain', 'calories', 'casual_effort',
       'attachment_url', 'planned_training_id'].forEach(function (k) {
        if (pola[k] !== undefined) payload[k] = pola[k];
      });
      /* ⚠️ TAK SAMO `training_type`. Przy UPDATE czesciowym wolajacy podaje
         `typ: undefined`, bo dopina zalacznik do CUDZEGO wpisu i nie ma prawa
         zmieniac jego typu. Przy INSERT typ jest wymagany — sprawdzone nizej. */
      if (w.typ !== undefined) payload.training_type = w.typ;

      if (edycja) {
        /* PUSTA ZMIANA = NIC DO ZAPISANIA = SUKCES (26.11.2026, blizna-402). Okno dnia w kalendarzu (saveTraining)
           przy wykonanym treningu dopina do wpisu z tego dnia tylko zdjęcia, link Stravy i komentarz; gdy nie ma
           żadnego z nich, wszystkie pola są `undefined` i zmiana wychodzi pusta. PostgREST pustej zmiany nie
           wykonuje (bez kolumn nie ma `UPDATE … SET`) i oddaje zero wierszy bez błędu, więc niżej wyglądało to
           jak odmowa: okno się nie zamykało, zawodnik klikał „Zapisz” w kółko, a do client_errors szły wpisy
           „update · brak-kodu”. Kontrakt `undefined` = nie ruszaj: nic do ruszenia znaczy, że wszystko zapisane. */
        if (Object.keys(payload).length === 0) {
          return { ok: true, id: w.idLoguDoEdycji, powtorzony: false };
        }
        var wynikU = await sb.from('training_logs').update(payload)
          .eq('id', w.idLoguDoEdycji).eq('athlete_id', w.athleteId).select('id');
        /* Zero wierszy przy NIEPUSTEJ zmianie: wpis zniknął (usunięty w innej karcie, podmieniony przez import)
           albo nie należy do tego konta. Treść techniczna idzie do client_errors, zawodnik dostaje zdanie, co zrobić. */
        var zeroWierszy = !wynikU.error && (!wynikU.data || wynikU.data.length === 0);
        if (zeroWierszy) {
          wynikU.error = { message: 'Brak uprawnień do edycji — sprawdź polityki RLS' };
        }
        if (wynikU.error) {
          if (window.zglosNieudanyZapis) window.zglosNieudanyZapis('update', 'training_logs', wynikU.error);
          return { ok: false, blad: wynikU.error, komunikat: zeroWierszy
            ? 'Nie udało się zapisać, ten wpis mógł zostać usunięty. Odśwież stronę.'
            : window.komunikatBledu(wynikU.error) };
        }
        return { ok: true, id: w.idLoguDoEdycji, powtorzony: false };
      }

      /* WARSTWA B — zamek 60 s na odcisku TRESCI, wylacznie przy INSERT.
         Odcisk z tresci, nie z klucza: dwie karty maja rozne klucze, a ta
         sama tresc. UPDATE jest idempotentny z natury. */
      odcisk = window.odciskZapisu([w.athleteId, w.dzien, w.typ,
                                    payload.distance_km, payload.duration]);
      if (!window.zamekZapisu(odcisk, 60)) {
        odcisk = null;   // nie nasz zamek — nie wolno go zwalniac w catch
        /* ⚠️ KOMUNIKAT MUSI MOWIC, CO ZROBIC. W kalendarzu NIE MA pytania
           „masz juz trening z tego dnia" (istnieje tylko w zawodnik.html),
           wiec dla dwoch RoZNYCH treningow tego samego dnia — rano i wieczor,
           ten sam typ i dystans — zamek jest JEDYNA bariera. Samo „juz
           zapisany" byloby wtedy nieprawda. */
        return { ok: false, zablokowanyZamkiem: true,
                 komunikat: 'Ten trening jest już zapisany. Jeśli to drugi trening '
                          + 'tego dnia — odczekaj chwilę i spróbuj ponownie.' };
      }

      /* WARSTWA D — twarda bariera w BAZIE. Indeks training_logs_external_uniq
         jest CZESCIOWY (WHERE external_source IS NOT NULL AND external_id IS
         NOT NULL), wiec puste pola trzymaly zapis poza ochrona.
         `external_source: 'app'`, NIE 'manual' — kolumna znaczy „z jakiego
         systemu zewnetrznego pochodzi identyfikator", a tu zadnego nie ma. */
      payload.athlete_id = w.athleteId;
      payload.logged_at = loggedAt;
      payload.source = w.zrodlo || 'manual';
      payload.external_source = 'app';
      payload.external_id = w.kluczZapisu || null;

      var wynikI = await sb.from('training_logs').insert(payload).select('id');
      /* 23505 = zlamany unikat, czyli TEN SAM formularz wyslany drugi raz.
         Dla czlowieka to sukces: jego trening JEST zapisany. Nie zglaszamy —
         zglaszanie zasypaloby client_errors retry'ami. */
      if (wynikI.error && wynikI.error.code === '23505') {
        console.warn('[zapiszLog] powtorzony zapis tego samego formularza — pomijam');
        return { ok: true, id: null, powtorzony: true };
      }
      if (wynikI.error) {
        /* ⚠️ ZAPIS PADL → ZWALNIAMY ZAMEK NATYCHMIAST, inaczej ochrona przed
           duplikatem zamienia sie w UTRATE treningu: czlowiek klika „Zapisz"
           ponownie i slyszy „juz zapisane", a nie jest. */
        if (odcisk) window.zwolnijZamek(odcisk);
        odcisk = null;
        if (window.zglosNieudanyZapis) window.zglosNieudanyZapis('insert', 'training_logs', wynikI.error);
        return { ok: false, blad: wynikI.error, komunikat: window.komunikatBledu(wynikI.error) };
      }
      return { ok: true, id: (wynikI.data && wynikI.data[0]) ? wynikI.data[0].id : null, powtorzony: false };
    } catch (e) {
      if (odcisk) { try { window.zwolnijZamek(odcisk); } catch (_) {} }
      console.error('[zapiszLog]', e);
      return { ok: false, blad: e, komunikat: 'Błąd zapisu: ' + (e && e.message ? e.message : e) };
    } finally {
      _zapisWToku = false;
    }
  };

  // ═══════════════════════════════════════════════════════════════
  // 📈 FORMA HELPERS — TRIMP calculation (CTL/ATL/TSB feature)
  // ═══════════════════════════════════════════════════════════════
  window.FORMA_EFFORT_FACTORS = {
    'odpoczynek': 0,
    'regeneracja': 1.0,
    'spacer': 0.5,
    'rower': 1.0,
    'pływanie': 1.0,
    'siłownia': 1.2,
    'joga': 0.6,
    'narty': 1.3,
    'ergometr': 1.2,
    'orbitrek': 1.0,
    'spokojny': 1.5,
    'bieg spokojny': 1.5,
    'wybieganie': 2.0,
    'długi': 2.5,
    'wzmacniający': 1.5,
    'zastępczy': 1.5,
    'tempo': 3.5,
    'progresja': 3.0,
    'interwały': 4.5,
    'start': 5.0,
    'wyścig': 5.0,
  };
  /* ⚠️ 'great' ma mnoznik 1.0, tak samo jak 'good'. To NIE jest przeoczenie:
     mnoznik PODNOSI TRIMP za treningi, ktore bolaly (bad = 1.3), a nie obniza
     za te, ktore poszly dobrze. Powyzej 'good' nie ma juz czego odejmowac.
     Brak oceny (NULL) tez daje 1.0 — patrz formaTRIMP. */
  window.FORMA_FEEL_MODIFIERS = { 'great': 1.0, 'good': 1.0, 'mid': 1.1, 'bad': 1.3 };

  /* ── SAMOPOCZUCIE — SSOT. Do 16.08.2026 skala zyla w DZIEWIECIU kopiach:
       trzy zestawy ikon (emoji 1F60A/1F610/1F613, emoji 1F604/1F610/1F629,
       dwa warianty SVG) i dwa nazewnictwa („Świetnie" vs „DOBRZE" dla TEJ SAMEJ
       wartosci `good`).
     ⚠️ DRABINA PRZESUNIETA: `good` nazywa sie teraz „Dobrze", a „Świetnie" to
        NOWY, najwyzszy poziom `great`. Powod: gałąź w EF brzmi „czuje sie
        SWIETNIE" i odpala wylacznie na szczycie skali — a szczytem bylo `good`
        nazwane „Świetnie", wiec etykieta i tresc raportu mowily co innego.
        Wartosci w bazie sie NIE zmieniaja, zmienia sie tylko warstwa slow.
     ⚠️ BRAK OCENY (NULL) ZWRACA PUSTY NAPIS, nie „neutralna" mine. 1602 z 2649
        logow (60%) nie ma oceny, a cztery miejsca renderowaly je jako 1F610 —
        czyli baza mowila „nie wiem", a ekran „przecietnie". Wszyscy konsumenci
        owijaja wynik w `x ? ... : ''`, wiec pusty napis nie zostawia dziury
        w ukladzie: element po prostu nie powstaje. */
  /* Typy logu, przy których pytamy „czy na maksa". SSOT — tę samą listę
     sprawdza modal w `zawodnik.html`, modal w `kalendarz.html` (osobna
     implementacja) i odczyt przy edycji wpisu.
     ⚠️ `Wyścig` jest tu, bo w bazie występuje obok `Start` (84 wiersze łącznie),
        mimo że dzisiejsze modale oferują tylko `Start`. Pominięcie go zrobiłoby
        z niego wpis, którego nikt nigdy nie oznaczy. */
  window.TYPY_STARTU = ['Start', 'Wyścig'];
  window.jestStartem = (t) => window.TYPY_STARTU
    .some((x) => x.toLowerCase() === String(t || '').toLowerCase().trim());

  window.FEEL_POZIOMY = ['bad', 'mid', 'good', 'great'];
  window.FEEL_ETYKIETY = { bad: 'Ciężko', mid: 'Przeciętnie', good: 'Dobrze', great: 'Świetnie' };
  window.FEEL_EMOJI = {
    bad: String.fromCodePoint(0x1F613), mid: String.fromCodePoint(0x1F610),
    good: String.fromCodePoint(0x1F60A), great: String.fromCodePoint(0x1F601)
  };
  window.FEEL_KOLORY = { bad: '#e05050', mid: '#e8b840', good: '#3db870', great: '#3db870' };

  window.feelEmoji = function (feel) {
    return window.FEEL_EMOJI[feel] || '';          /* brak oceny -> nic */
  };

  /* Ikona wektorowa w stylu reszty aplikacji (feather). Rozmiar parametrem:
     lista logow uzywa 18 px, karta zawodnika 22 px. */
  window.feelSvg = function (feel, px) {
    var USTA = {
      great: '<path d="M7 12.5s2 4 5 4 5-4 5-4"/>',      /* glebszy usmiech niz good */
      good:  '<path d="M8 13s1.5 2 4 2 4-2 4-2"/>',
      mid:   '<line x1="8" y1="13" x2="16" y2="13"/>',
      bad:   '<path d="M16 16s-1.5-2-4-2-4 2-4 2"/>'
    };
    if (!USTA[feel]) return '';                    /* brak oceny -> nic */
    var r = px || 18;
    return '<svg width="' + r + '" height="' + r + '" viewBox="0 0 24 24" fill="none" stroke="'
      + window.FEEL_KOLORY[feel] + '" stroke-width="2" stroke-linecap="round">'
      + '<circle cx="12" cy="12" r="10"/>' + USTA[feel]
      + '<line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>';
  };

  window.formaDurationToMin = function(s) {
    if (!s || typeof s !== 'string') return 0;
    const t = s.trim(); if (!t) return 0;
    if (/^\d+$/.test(t)) return parseInt(t, 10);
    const p = t.split(':').map(x => parseInt(x, 10) || 0);
    if (p.length === 2) return p[0] + p[1] / 60;
    if (p.length === 3) return p[0] * 60 + p[1] + p[2] / 60;
    return 0;
  };

  window.formaTRIMP = function(log) {
    const dur = window.formaDurationToMin(log.duration);
    const key = (log.training_type || '').toLowerCase().trim();
    const effort = (window.FORMA_EFFORT_FACTORS[key] !== undefined) ? window.FORMA_EFFORT_FACTORS[key] : 1.5;
    const feelMod = window.FORMA_FEEL_MODIFIERS[log.feel] || 1.0;
    return Math.round(dur * effort * feelMod);
  };

  // MET factors — kalkulacja kalorii spalonych per trening (formula: MET × kg × hours)
  window.FORMA_MET_FACTORS = {
    'odpoczynek': 0,
    'regeneracja': 6,
    'spacer': 3.5,
    'rower': 7.5,
    'pływanie': 8,
    'siłownia': 5,
    'joga': 3,
    'narty': 9,
    'ergometr': 7,
    'orbitrek': 6.5,
    'spokojny': 8.5,
    'bieg spokojny': 8.5,
    'wybieganie': 9,
    'długi': 9.5,
    'wzmacniający': 5,
    'zastępczy': 6,
    'tempo': 11,
    'progresja': 11,
    'interwały': 13,
    'start': 14,
    'wyścig': 14,
  };

  /* blizna-560: jedyne miejsce, które pyta o wagę do kalorii. Argument to identyfikator KONTA (auth, czyli
     athletes.user_id), bo tak jest kluczowany profil żywieniowy. Wynik: kg = liczba większa od zera albo null
     (brak wagi; nigdy zero ani wartość domyślna), blad = true, gdy pytanie się nie udało. */
  window.bmWagaZawodnika = async function(userId) {
    if (!userId) return { kg: null, blad: false };
    try {
      const { data, error } = await window.sb.from('nutrition_profiles').select('weight_kg').eq('athlete_id', userId).maybeSingle();
      if (error) return { kg: null, blad: true };
      const kg = data ? Number(data.weight_kg) : NaN;
      return { kg: (isFinite(kg) && kg > 0) ? kg : null, blad: false };
    } catch (e) { return { kg: null, blad: true }; }
  };

  window.formaCalories = function(log, weightKg) {
    // Priority: stored value (manual input lub OCR) > MET compute z weight
    if (log && log.calories && log.calories > 0) return log.calories;
    if (!weightKg || weightKg <= 0) return 0;
    const dur = window.formaDurationToMin(log.duration);
    const key = (log.training_type || '').toLowerCase().trim();
    const met = (window.FORMA_MET_FACTORS[key] !== undefined) ? window.FORMA_MET_FACTORS[key] : 8;
    return Math.round(met * weightKg * (dur / 60));
  };

  // Compute forma summary stats — używane przez compare athletes feature (CTL/ATL/TSB + weekly metrics)
  window.computeFormaStats = function(logs, weightKg) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const start = new Date(today); start.setDate(start.getDate() - 90);

    // Daily TRIMP map
    const dailyTRIMP = {};
    (logs || []).forEach(log => {
      const dateStr = (log.logged_at || '').split('T')[0];
      if (!dateStr) return;
      dailyTRIMP[dateStr] = (dailyTRIMP[dateStr] || 0) + window.formaTRIMP(log);
    });

    // EMA loop (CTL 42d, ATL 7d) from start to today
    /* FORMA-SEED v2: seed od OSTATNIEGO ciaglego bloku (dziura >21 dni resetuje punkt startu), jak renderForma */
    let _seedS = 0, _blkS = null;
    { const _sk = Object.keys(dailyTRIMP).sort();
      if (_sk.length) {
        let _bs = _sk[0];
        for (let _i = 1; _i < _sk.length; _i++) { if ((new Date(_sk[_i]) - new Date(_sk[_i-1])) / 864e5 > 21) _bs = _sk[_i]; }
        /* FORMA-SEED v4: pomin wiodace zerowe dni (odpoczynki, TRIMP=0) na starcie bloku — seed od pierwszego REALNEGO treningu (edge A: Malgorzata CTL27, Filip seed=0) */
        for (let _i = 0; _i < _sk.length; _i++) { if (_sk[_i] >= _bs && dailyTRIMP[_sk[_i]] > 0) { _bs = _sk[_i]; break; } }
        _blkS = _bs;
        const _f = new Date(_bs + 'T12:00:00'); _f.setDate(_f.getDate() + 14);
        const _cut = _f.toISOString().slice(0, 10); let _ss = 0;
        let _mx2 = 0; _sk.forEach(function(k){ if (k >= _bs && k < _cut) { _ss += dailyTRIMP[k]; if (dailyTRIMP[k] > _mx2) _mx2 = dailyTRIMP[k]; } }); _seedS = Math.min(_ss / 14, (_ss - _mx2) / 13 * 2.5 + 20); } }   /* FORMA-SEED v3: clamp outliera (pojedynczy ultra w oknie seeda, np. 289->95) */
    let ctl = 0, atl = 0;
    if (_blkS && _blkS <= start.toISOString().slice(0, 10)) { ctl = _seedS; atl = _seedS; }
    for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().slice(0, 10);
      if (_blkS && dateStr === _blkS) { ctl = _seedS; atl = _seedS; }   /* reset na starcie bloku */
      const trimp = dailyTRIMP[dateStr] || 0;
      ctl = ctl + (trimp - ctl) / 42;
      atl = atl + (trimp - atl) / 7;
    }

    // Weekly metrics (last 7 days)
    const weekAgo = new Date(today); weekAgo.setDate(today.getDate() - 7);
    const weekLogs = (logs || []).filter(l => new Date(l.logged_at) >= weekAgo);
    const weekKm = weekLogs.reduce((s, l) => s + (parseFloat(l.distance_km) || 0), 0);
    const weekTrimp = weekLogs.reduce((s, l) => s + window.formaTRIMP(l), 0);
    const weekKcal = (weightKg && weightKg > 0) ? weekLogs.reduce((s, l) => s + window.formaCalories(l, weightKg), 0) : 0;

    return {
      ctl: Math.round(ctl),
      atl: Math.round(atl),
      tsb: Math.round(ctl - atl),
      weekKm: Math.round(weekKm * 10) / 10,
      weekTrimp,
      weekKcal,
      weekTrainings: weekLogs.length,
      totalLogs: (logs || []).length
    };
  };

  /* FORMA-STAN (blizna-545): zakładka Forma zapisuje ostatni stan w pamięci telefonu pod kluczem `bm_forma_stan_<id konta>` (js/forma-zakladka.mjs).
     To dane treningowe konta, więc znikają razem z nim: wylogowanie w aplikacji i usunięcie konta czyszczą całą pamięć (localStorage.clear()),
     a „Wyloguj” na banerze sesji (index.html, login.html) pamięci nie czyści, więc woła tę funkcję. Zakładka woła ją z identyfikatorem konta:
     wtedy zostaje tylko zapis tego konta (zmiana konta na tym samym telefonie nie zostawia cudzego stanu). Zwraca liczbę usuniętych kluczy. */
  window.formaStanWyczysc = function(zostawId, pamiec) {
    const PREFIKS = 'bm_forma_stan_';
    let ile = 0;
    try {
      const s = pamiec || window.localStorage, doKasacji = [];
      for (let i = 0; i < s.length; i++) { const k = s.key(i); if (k && k.indexOf(PREFIKS) === 0 && !(zostawId && k === PREFIKS + zostawId)) doKasacji.push(k); }
      doKasacji.forEach((k) => { try { s.removeItem(k); ile++; } catch (e) {} });
    } catch (e) {}
    return ile;
  };
  /* blizna-548: `bm_gotowosc` (podpowiedź do cytatu na Dziś) to też dana konta. Bez identyfikatora usuwa zapis zawsze (wylogowanie na banerze sesji);
     z identyfikatorem usuwa zapis innego konta i stary zapis bez pola k. Zwraca true, gdy coś usunęła. */
  window.gotowoscWyczysc = function(zostawId, pamiec) {
    try {
      const s = pamiec || window.localStorage, surowy = s.getItem('bm_gotowosc');
      if (surowy === null || surowy === undefined) return false;
      if (zostawId) { let z = null; try { z = JSON.parse(surowy); } catch (e) {} if (z && z.k === zostawId) return false; }
      s.removeItem('bm_gotowosc');
      return true;
    } catch (e) { return false; }
  };

  /* FORMA-SERIA (blizna-537, plan CTL/ATL krok 2): JEDNA funkcja formy dla przeglądarki, przepisana 1:1 z wzorca
     `formaSeria` w supabase/functions/_shared/reguly-treningow.mjs (zasiew v2/v3/v4, krok 1/42 i 1/7, dzień treningu z daty
     zapisanej we wpisie, „dziś” w czasie warszawskim, wynik do dziesiątych). Bramka tools/bramka-reguly.js liczy oboma
     te same sztuczne historie i wymaga równych wyników, więc zmiana tu albo tam bez drugiej strony zatrzyma commit.
     ⚠️ Na razie NIKT jej nie woła: stare pętle (computeFormaStats, renderFormaForAthlete, strony) przechodzą na nią
        w następnych krokach planu. Do tego czasu żadna liczba na ekranie się nie zmienia. */
  window.formaKluczDaty = function(d, strefa) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: strefa || 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(d instanceof Date ? d : new Date(d));
  };
  window.formaSeria = function(logi, opcje) {
    const o = opcje || {};
    const koniec = o.koniec !== undefined ? o.koniec : new Date();
    const dni = o.dni !== undefined ? o.dni : 90;
    const strefa = o.strefa !== undefined ? o.strefa : 'Europe/Warsaw';
    const kluczDaty = window.formaKluczDaty;
    const d1 = (x) => Math.round(x * 10) / 10;
    const dzienne = {};
    for (const l of logi || []) {
      /* dzień treningu = data ZAPISANA we wpisie (jak wzorzec i jak dotychczasowe pętle), nie przeliczenie do strefy */
      const sur = l.logged_at || l.date;
      const k = typeof sur === 'string' ? sur.split('T')[0] : kluczDaty(sur, strefa);
      dzienne[k] = (dzienne[k] || 0) + window.formaTRIMP(l);
    }

    const klucze = Object.keys(dzienne).sort();
    let seed = 0, blokStart = null;
    if (klucze.length) {
      let bs = klucze[0];
      for (let i = 1; i < klucze.length; i++) {
        if ((new Date(klucze[i]) - new Date(klucze[i - 1])) / 864e5 > 21) bs = klucze[i];
      }
      for (let i = 0; i < klucze.length; i++) {
        if (klucze[i] >= bs && dzienne[klucze[i]] > 0) { bs = klucze[i]; break; }
      }
      blokStart = bs;
      const cut = kluczDaty(new Date(new Date(bs + 'T12:00:00Z').getTime() + 14 * 864e5), 'UTC');
      let suma = 0, max = 0;
      for (const k of klucze) {
        if (k >= bs && k < cut) { suma += dzienne[k]; if (dzienne[k] > max) max = dzienne[k]; }
      }
      seed = Math.min(suma / 14, (suma - max) / 13 * 2.5 + 20);
    }

    const kon = kluczDaty(koniec, strefa);
    const start = kluczDaty(new Date(new Date(kon + 'T12:00:00Z').getTime() - dni * 864e5), 'UTC');

    let ctl = 0, atl = 0;
    if (blokStart && blokStart <= start) { ctl = seed; atl = seed; }
    const seria = [];
    for (let d = new Date(start + 'T12:00:00Z'); kluczDaty(d, 'UTC') <= kon; d = new Date(d.getTime() + 864e5)) {
      const k = kluczDaty(d, 'UTC');
      if (blokStart && k === blokStart) { ctl = seed; atl = seed; }
      const t = dzienne[k] || 0;
      ctl += (t - ctl) / 42;
      atl += (t - atl) / 7;
      seria.push({ dzien: k, trimp: t, ctl: d1(ctl), atl: d1(atl), tsb: d1(ctl - atl) });
    }

    const tsb = Math.round(d1(ctl - atl));
    /* nazwa strefy z tych samych progów co formaZoneLabel (jedno miejsce progów w przeglądarce); wzorzec nazywa najwyższą „świeżość” */
    const strefaFormy = String(window.formaZoneLabel(tsb)).toLowerCase();
    return {
      ctl: Math.round(d1(ctl)), atl: Math.round(d1(atl)), tsb: tsb,
      forma: strefaFormy === 'wypoczęty' ? 'świeżość' : strefaFormy,
      seed: Math.round(seed), blok_start: blokStart,
      seria: seria,
    };
  };

  // ────────────────────────────────────────────────────────────────────────
  // computeFormaSeries — time-series CTL/ATL/TSB/TRIMP per day
  // Reusable dla compare.html, future AI reports, future viz
  // Input: logs array (sorted by logged_at asc), days window (default 90)
  // Output: { labels, ctlData, atlData, tsbData, trimpData } — same length arrays
  // ────────────────────────────────────────────────────────────────────────
  window.computeFormaSeries = function(logs, daysWindow) {
    daysWindow = daysWindow || 90;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    start.setDate(start.getDate() - daysWindow + 1);

    // Bucketize logs per ISO date (YYYY-MM-DD)
    const dailyTrimp = {};
    for (const log of (logs || [])) {
      if (!log.logged_at) continue;
      if ((log.training_type || '').startsWith('__badge__')) continue;
      const d = new Date(log.logged_at);
      const key = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
      const trimp = (typeof window.formaTRIMP === 'function') ? window.formaTRIMP(log) : 0;
      dailyTrimp[key] = (dailyTrimp[key] || 0) + trimp;
    }

    const labels = [], ctlData = [], atlData = [], tsbData = [], trimpData = [];
    const CTL_TAU = 42, ATL_TAU = 7;
    const ctlAlpha = 1 - Math.exp(-1 / CTL_TAU);
    const atlAlpha = 1 - Math.exp(-1 / ATL_TAU);
    let ctl = 0, atl = 0;

    for (let i = 0; i < daysWindow; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      const key = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
      const trimp = dailyTrimp[key] || 0;
      ctl = ctl + ctlAlpha * (trimp - ctl);
      atl = atl + atlAlpha * (trimp - atl);
      labels.push(key);
      ctlData.push(Math.round(ctl * 10) / 10);
      atlData.push(Math.round(atl * 10) / 10);
      tsbData.push(Math.round((ctl - atl) * 10) / 10);
      trimpData.push(Math.round(trimp));
    }

    return { labels, ctlData, atlData, tsbData, trimpData };
  };

  // ────────────────────────────────────────────────────────────────────────
  // computeFormaProjection — N dni do przodu CTL/ATL/TSB przy ZAŁOŻENIU braku treningów
  // Strava-style "what if I rest from today" — dashed line w przyszłość
  // EMA: CTL_t = CTL_t-1 + (TRIMP - CTL_t-1) * (1/42), ATL analog z 1/7
  // ────────────────────────────────────────────────────────────────────────
  window.computeFormaProjection = function(currentCTL, currentATL, daysForward) {
    const days = daysForward || 14;
    const projection = { labels: [], ctlData: [], atlData: [], tsbData: [] };
    let ctl = currentCTL;
    let atl = currentATL;
    const today = new Date();
    for (let i = 1; i <= days; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const lbl = (d.getMonth()+1) + '-' + String(d.getDate()).padStart(2,'0');
      // Założenie TRIMP = 0 (brak treningu)
      ctl = ctl + (0 - ctl) * (1/42);
      atl = atl + (0 - atl) * (1/7);
      projection.labels.push(lbl);
      projection.ctlData.push(Math.round(ctl * 10) / 10);
      projection.atlData.push(Math.round(atl * 10) / 10);
      projection.tsbData.push(Math.round((ctl - atl) * 10) / 10);
    }
    return projection;
  };

  // ────────────────────────────────────────────────────────────────────────
  // computeNextRace — z race_goals JSON wyciągnij najbliższy upcoming start
  // Input: raceGoals (array of {name, date, ...} lub stringified JSON)
  // Output: { name, date, daysLeft } | null
  // ────────────────────────────────────────────────────────────────────────
  window.computeNextRace = function(raceGoals) {
    const goals = window.parseRaceGoals(raceGoals, 'sb.js:computeNextRace');
    if (goals.length === 0) return null;
    const now = new Date();
    const upcoming = goals
      .filter(g => g.date && new Date(g.date) >= now)
      .sort((a, b) => new Date(a.date) - new Date(b.date));
    if (!upcoming.length) return null;
    const nearest = upcoming[0];
    const daysLeft = Math.ceil((new Date(nearest.date) - now) / 86400000);
    return {
      name: nearest.name || 'Start',
      date: nearest.date,
      daysLeft: daysLeft
    };
  };

  // ─────────────────────────────────────────────────────────────────────
  // METRIC_TOOLTIPS — content store dla v2 "jak dla debida"
  // Używane przez showMetricTooltip() w zawodnik.html + compare.html
  // Każda metryka ma 3 sekcje: "Co to jest" / "Jak czytać" / "Co robić"
  // ─────────────────────────────────────────────────────────────────────
  window.METRIC_TOOLTIPS = {
    tsb: {
      title: 'TSB · Forma świeża',
      sections: [
        { heading: 'Co to jest', body: 'TSB to <b>wskaźnik świeżości</b> Twojej formy. Pokazuje różnicę między długoterminowym treningiem (CTL, ostatnie 6 tygodni) a krótkoterminowym zmęczeniem (ATL, ostatnie 7 dni).<br><br>Jeśli ostatnio sporo trenowałeś = ATL wysoki = TSB spada. Jeśli odpoczywałeś po build-upie = ATL niski + CTL trzyma = TSB rośnie.' },
        { heading: 'Jak czytać', body: '<b>Linia w górę = jesteś świeższy.</b> (Tak, brzmi nieintuicyjnie — bo zmęczenie "rośnie" gdy linia idzie w dół. To bilans świeżości, nie obciążenia. Wyższy = lepszy.)<br><br>Wartości referencyjne:<br>🟡 <b>TSB &gt; +25</b> — Over-rested, możesz tracić formę<br>🟢 <b>TSB +5 do +15</b> — Optimum, gotowość startowa<br>⚪ <b>TSB -10 do +5</b> — Neutralna, normalny rytm<br>🟠 <b>TSB -10 do -30</b> — Obciążenie, celowy build-up<br>🔴 <b>TSB &lt; -30</b> — Przeciążenie, ryzyko kontuzji' },
        { heading: 'Co robić', body: '• <b>Przed startem</b> (10-14 dni): celuj w TSB +5 do +15 dzień przed<br>• <b>W okresie budowania</b>: TSB -10 do -20 to idealny stres treningowy<br>• <b>Czujesz wypalenie + TSB &lt; -25</b>: dorzucisz 2-3 dni regeneracji<br>• <b>TSB &gt; +20 bez startu w planie</b>: dorzuć intensywność, tracisz formę' }
      ]
    },
    ctl: {
      title: 'CTL · Forma długa',
      sections: [
        { heading: 'Co to jest', body: 'CTL to Twoja <b>forma długoterminowa</b> — średnie obciążenie treningowe z ostatnich ~6 tygodni, ważone w stronę świeższych treningów.<br><br>Im więcej i regularniej trenujesz, tym wyższe CTL. To <b>pojemność</b>, którą organizm wytrzymuje w trybie ciągłym.' },
        { heading: 'Jak czytać', body: 'Wartość rośnie wolno (tygodniami systematyczności) i spada wolno (też tygodniami przerwy). Brak jednoznacznych "stref" — każdy zawodnik ma własną bazę.<br><br>Punkty odniesienia hobbysta-amator:<br>• <b>CTL 30-50</b> — biegacz rekreacyjny, 3-4 treningi/tydz<br>• <b>CTL 50-80</b> — średnio-zaawansowany, 5-6 treningów/tydz<br>• <b>CTL 80-110</b> — zaawansowany, sezonowy peak<br>• <b>CTL &gt; 110</b> — poziom (sub)elity, ryzyko bez monitoringu' },
        { heading: 'Co robić', body: '• <b>Patrz na trend</b>, nie wartość. Rosnące CTL = budujesz formę. Stałe = utrzymujesz. Spadające &gt; 2 tygodnie = tracisz bazę.<br>• <b>Nie podnoś CTL &gt; 5-7 punktów/tydz</b> — próg ryzyka kontuzji (zasada 7% Coggan)<br>• <b>Po starcie</b> CTL spada o 5-15 punktów przez taper — to OK, wróci' }
      ]
    },
    atl: {
      title: 'ATL · Zmęczenie',
      sections: [
        { heading: 'Co to jest', body: 'ATL to <b>zmęczenie krótkoterminowe</b> — średnie obciążenie z ostatnich ~7 dni. Reaguje szybko na to co właśnie zrobiłeś.<br><br>Po ciężkim tygodniu ATL skoczy w górę. Po 2-3 dniach regeneracji szybko spadnie.' },
        { heading: 'Jak czytać', body: 'Wartość zmienna z dnia na dzień. <b>Wysokie ATL</b> = jesteś w okresie obciążenia. <b>Niskie ATL</b> = świeży, zregenerowany.<br><br>ATL sam w sobie nie mówi czy to "dobrze" — kontekst daje porównanie z CTL (czyli wskaźnik TSB).' },
        { heading: 'Co robić', body: '• <b>ATL znacznie wyższe niż CTL</b> (np. ATL 70 / CTL 50) = jesteś przemęczony względem swojej bazy. TSB ujemne = patrz tam.<br>• <b>ATL niskie + CTL wysokie</b> = świeży na peak formy. Dobry moment na start.<br>• <b>ATL śledzi tygodniowy trening</b> — jeśli nie spada mimo "lekkiego tygodnia", sprawdź czy faktycznie odpoczywasz.' }
      ]
    },
    /* ⚠️ TREŚĆ PRZEPISANA 21.08.2026. Stara zaczynała od „TRIMP (Training Impulse)
       to jednostka obciążenia" pod tytułem „TRIMP · Jednostka obciążenia" — czyli
       pierwsze zdanie powtarzało nagłówek, a człowiek, który nie wie, co to TRIMP,
       nadal nie wiedział. Nowa mówi najpierw PO CO to komu, dopiero potem czym jest.
       ⚠️ Liczby w przykładach są ILUSTRACJĄ rzędu wielkości, nie pomiarem — wynikają
       z FORMA_EFFORT_FACTORS i zależą od typu oraz samopoczucia. */
    trimp: {
      title: 'TRIMP · Ile kosztował Cię trening',
      sections: [
        { heading: 'Co to jest', body: 'Jedna liczba mówiąca, <b>ile organizm zapłacił za dany trening</b>. Bierze pod uwagę trzy rzeczy naraz: jak długo biegłeś, jak ciężko i jak się przy tym czułeś.<br><br>Dzięki temu godzina truchtu i godzina interwałów przestają wyglądać tak samo — bo nie są tym samym.<br><br>Dla rzędu wielkości: godzina spokojnego biegu to mniej więcej 50, godzina interwałów około 120, trzygodzinne wybieganie w okolicach 150.' },
        { heading: 'Po co na to patrzeć', body: 'Bo <b>kilometry kłamią</b>. Dziesięć kilometrów na rozmowę i dziesięć na maksa to ten sam dystans i zupełnie inne obciążenie — TRIMP widzi różnicę, licznik kilometrów nie.<br><br>Słupki pokazują dzień po dniu, gdzie naprawdę poszedł Twój wysiłek. To z nich liczy się wszystko wyżej na tym ekranie: zmęczenie, forma i świeżość.' },
        { heading: 'Wysoki czy niski', body: 'Sam w sobie ani dobry, ani zły — znaczenie ma <b>układ słupków w czasie</b>.<br><br>• <b>Wysoki</b> (ponad ~200 w jednym dniu) — ciężka jednostka. Następny dzień powinien być lekki.<br>• <b>Niski albo zero</b> — dzień wolny. Potrzebny, nie stracony: to wtedy forma się buduje.<br>• <b>Same średnie słupki bez przerw</b> — najczęstszy błąd amatora. Ani nie odpoczywasz, ani nie dajesz bodźca.<br>• <b>Tydzień po tygodniu coraz wyżej</b> — dokładaj po trochu, ~5–10% na tydzień. Skok o połowę to prosta droga do kontuzji.' }
      ]
    },
    weekly_km: {
      title: 'Kilometraż tygodniowy',
      sections: [
        { heading: 'Co to jest', body: 'Suma <b>kilometrów przebiegniętych</b> w każdym z ostatnich 8 tygodni. Najprostszy wskaźnik objętości treningu.' },
        { heading: 'Jak czytać', body: 'Wysokość słupka = km tygodnia. Porównuj tygodnie obok siebie — szukasz trendu, nie pojedynczego rekordu.<br><br>Idealny pattern: 3 tygodnie progresji (~10% wzrost) + 1 tydzień regeneracyjny (~20% niżej). Cykl 4-tygodniowy.' },
        { heading: 'Co robić', body: '• <b>Skok &gt; 15% tydzień-do-tygodnia</b> = ryzyko kontuzji. Cofnij się do progresji 5-10%.<br>• <b>Plateau przez 4+ tygodnie</b> = czas na progresję lub zmianę bodźca (więcej intensywności).<br>• <b>Drop &gt; 30%</b> = sprawdź czy intencjonalny (taper, regeneracja), czy "wypadek" (choroba, kontuzja, motywacja).<br>• <b>Long run</b> to zwykle 25-35% tygodniowego kilometrażu — sprawdź czy się mieścisz.' }
      ]
    },
    kalorie: {
      title: 'Kalorie spalone',
      sections: [
        { heading: 'Co to jest', body: 'Sumaryczny <b>wydatek energetyczny</b> treningów. Liczone z OCR screenów (gdy dostępne) lub szacowane wzorem MET × waga × czas (gdy brak danych z zegarka).' },
        { heading: 'Jak czytać', body: 'Tygodniowe słupki — porównuj objętość energetyczną tygodni. Wartości zależne od wagi: 70kg biegacz spala ~60% mniej niż 90kg na tej samej trasie.<br><br>Punkty odniesienia (przy biegu spokojnym):<br>• 30 min biegu = ~300-450 kcal<br>• 1h biegu = ~600-900 kcal<br>• Long run 2h = ~1200-1800 kcal' },
        { heading: 'Co robić', body: '• <b>Łącz z nutrition tracker</b> — jeśli widzisz tydzień 4000+ kcal spalonego treningu, sprawdź czy jesz wystarczająco. Deficyt &gt; 500 kcal/dzień długoterminowo = ryzyko spadku formy.<br>• <b>Po dużym wydatku</b> (long run, race) zwiększ białko i węglowodany przez 24-48h.<br>• <b>Wzór MET</b> to szacunek — z OCR dane z zegarka są dokładniejsze (uwzględniają HR, elevation).' }
      ]
    },
    heatmap: {
      title: 'Heatmap · 13 tygodni',
      sections: [
        { heading: 'Co to jest', body: 'Heatmap to <b>GitHub-style mapa cieplna</b> — 13 tygodni × 7 dni. Każda komórka = jeden dzień, kolor pokazuje intensywność treningu (TRIMP).' },
        { heading: 'Jak czytać', body: '5 poziomów intensywności:<br><br>⬜ <b>0</b> — brak treningu (regeneracja lub odpoczynek)<br>🟩 <b>1-30 TRIMP</b> — lekki (spokojny bieg, krótka aktywność)<br>🟢 <b>31-60 TRIMP</b> — średni (typowy trening 60min)<br>🟠 <b>61-100 TRIMP</b> — wysoki (tempo, długi, interwały)<br>🔴 <b>&gt; 100 TRIMP</b> — bardzo wysoki (long, ciężki interwałowy, race)<br><br>Dotknij dowolnej komórki, żeby zobaczyć datę i TRIMP tego dnia (oraz kalorie, jeśli są policzone). Dzień z treningiem otworzy się w kalendarzu.' },
        { heading: 'Co robić', body: '• <b>Patrz na pattern, nie pojedyncze dni</b> — szukasz mieszanki kolorów. Same zielone = brak intensywności. Same czerwone = brak regeneracji.<br>• <b>Białe dni 2× w tygodniu</b> = zdrowa regeneracja. 0 białych dni &gt; 2 tygodnie = ryzyko przemęczenia.<br>• <b>Dwa czerwone z rzędu</b> = sprawdź czy następny jest biały/zielony. Twardy-twardy-twardy = receptura na kontuzję.' }
      ]
    },
    types_pie: {
      title: 'Typy treningów · 7 dni',
      sections: [
        { heading: 'Co to jest', body: 'Wykres kołowy pokazujący <b>podział kilometrażu wg typu treningu</b> w ostatnich 7 dniach. Spokojny, tempo, interwały, długi, regeneracja itd.' },
        { heading: 'Jak czytać', body: 'Większa wycinka = więcej km tego typu. Kolory zgodne z resztą aplikacji (każdy typ ma swoją barwę).<br><br>Zdrowy podział hobbysty (orientacyjnie):<br>• <b>70-80%</b> spokojny / wybieganie / regeneracja<br>• <b>15-20%</b> tempo / progresja<br>• <b>5-10%</b> interwały / wyścig<br>• <b>+</b> długi 1× tygodniowo (osobno, ~25-30% tygodniowego km)' },
        { heading: 'Co robić', body: '• <b>100% spokojny</b> &gt; 2 tygodnie = brak intensywności = forma się "płaszczy". Dorzuć 1× tempo lub interwał.<br>• <b>&gt; 30% intensywny</b> (tempo+interwały) = duże ryzyko przemęczenia/kontuzji. Łatwiej, łatwiej, łatwiej.<br>• <b>Brak długiego</b> &gt; 2 tygodnie (jeśli plan ma) = zawęża się baza wytrzymałości.' }
      ]
    },
    race_countdown: {
      title: 'Odliczanie do startu',
      sections: [
        { heading: 'Co to jest', body: 'Odliczanie do <b>najbliższego startu</b> zapisanego w Twoich celach startowych. Pokazuje nazwę startu + liczbę dni do daty.' },
        { heading: 'Jak czytać', body: 'Pojawia się tylko gdy masz upcoming start w profil → cele. Aktualizuje się codziennie.<br><br>Strefy taperu (orientacyjnie):<br>• <b>&gt; 28 dni</b> — build phase, normalna progresja<br>• <b>14-28 dni</b> — peak phase, ostatnie ciężkie tygodnie<br>• <b>7-14 dni</b> — taper start, redukcja objętości o 20-40%<br>• <b>0-7 dni</b> — final taper, lekkie treningi, race readiness check<br>• <b>DZIŚ!</b> — race day, powodzenia 🏁' },
        { heading: 'Co robić', body: '• <b>Dodaj kolejny start</b> w profil → cele żeby countdown szedł dalej po wyścigu.<br>• <b>W taperze</b> patrz na TSB — celuj w +5 do +15 dzień przed startem.<br>• <b>48h przed</b> zero ciężkich treningów. Krótkie wybieganie + pasta party.<br>• <b>Race day</b> — śpisz, jesz znanymi rzeczami, nie testujesz nowości.' }
      ]
    }
  };

  // ─────────────────────────────────────────────────────────────────────
  // showMetricTooltip(key) — uniwersalny modal "jak dla debida"
  // Wstrzykuje modal do body, zamyka klik backdrop / ESC / × button
  // ─────────────────────────────────────────────────────────────────────
  window.showMetricTooltip = function(key) {
    const data = window.METRIC_TOOLTIPS && window.METRIC_TOOLTIPS[key];
    if (!data) { console.warn('[tooltip] brak content dla key:', key); return; }

    // Remove existing modal jeśli był
    document.getElementById('metric-tooltip-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'metric-tooltip-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.78);z-index:10000;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px);animation:tipFadeIn 0.2s ease;';
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };

    /* blizna-556: strona może dopisać do objaśnienia własne sekcje z bieżącymi liczbami (słownik METRIC_TOOLTIPS zostaje bez zmian, ma kopię po stronie serwera) */
    const dodatki = (window.FORMA_OBJASNIENIA_DODATKI && window.FORMA_OBJASNIENIA_DODATKI[key]) || [];
    const sectionsHtml = data.sections.concat(dodatki).map(s =>
      '<div style="margin-bottom:16px;">' +
        '<div style="font-family:\'DM Sans\',sans-serif;font-size:9px;letter-spacing:0.18em;text-transform:uppercase;color:#e8561e;font-weight:700;margin-bottom:6px;">' + s.heading + '</div>' +
        '<div style="font-family:\'DM Sans\',sans-serif;font-size:13px;line-height:1.6;color:rgba(255,255,255,0.88);">' + s.body + '</div>' +
      '</div>'
    ).join('');

    modal.innerHTML = '<div style="max-width:520px;width:100%;max-height:85vh;overflow-y:auto;background:linear-gradient(140deg,#1a1422,#13101a);border:1px solid rgba(232,86,30,0.3);border-radius:16px;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,0.6);">' +
      '<div style="display:flex;align-items:start;justify-content:space-between;gap:12px;margin-bottom:20px;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.08);">' +
        '<div style="font-family:\'Bebas Neue\',sans-serif;font-size:20px;letter-spacing:0.04em;color:#fff;">' + data.title + '</div>' +
        '<button onclick="document.getElementById(\'metric-tooltip-modal\')?.remove()" style="background:rgba(255,255,255,0.08);border:none;color:#fff;width:30px;height:30px;border-radius:50%;cursor:pointer;font-size:16px;flex-shrink:0;">×</button>' +
      '</div>' +
      sectionsHtml +
    '</div>';

    document.body.appendChild(modal);

    // ESC close
    const escHandler = (e) => {
      if (e.key === 'Escape') {
        modal.remove();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
  };

  // Helper do generowania (i) icon HTML — używany inline w templates
  window.tooltipIconHtml = function(key, style) {
    style = style || '';
    return '<button onclick="event.stopPropagation();window.showMetricTooltip(\'' + key + '\')" title="Co to znaczy?" style="background:rgba(232,86,30,0.15);border:1px solid rgba(232,86,30,0.35);color:#e8561e;width:18px;height:18px;border-radius:50%;cursor:pointer;font-size:10px;font-family:\'DM Sans\',sans-serif;font-weight:700;padding:0;display:inline-flex;align-items:center;justify-content:center;line-height:1;flex-shrink:0;' + style + '">i</button>';
  };

  // Inject CSS animacja fadeIn raz (jeśli sb.js loaded multiple times — guard)
  if (typeof document !== 'undefined' && !document.getElementById('tip-anim-style')) {
    const s = document.createElement('style');
    s.id = 'tip-anim-style';
    s.textContent = '@keyframes tipFadeIn{from{opacity:0;transform:scale(0.96)}to{opacity:1;transform:scale(1)}}';
    document.head.appendChild(s);
  }

  // Single source of truth dla training_type colors (używane w _renderFormaTypes, statystyki.html, future heatmap)
  window.TRAINING_TYPE_COLORS = {
    'Spokojny':'#3db870','Bieg spokojny':'#3db870','Tempo':'#e8b840','Interwały':'#e05050','Długi':'#5b8cff','Wybieganie':'#5b8cff',
    'Regeneracja':'#9b6dff','Wzmacniający':'#ff7a45','Zastępczy':'#66c0ff','Odpoczynek':'#888','Progresja':'#e8b840','Start':'#dc2626','Wyścig':'#dc2626','Trening':'#e8561e'
  };

  // Ikony 3D typów treningu (SSOT) — nazwa pliku bez 'icon-' i '.webp'
  window.TRAINING_TYPE_ICONS = {
    'Spokojny':'type-spokojny','Interwały':'type-interwaly','Tempo':'type-tempo','Wybieganie':'type-wybieganie',
    'Regeneracja':'type-regeneracja','Wzmacniający':'type-wzmacniajacy','Start':'type-start','Zastępczy':'type-zastepczy','Odpoczynek':'type-odpoczynek'
  };
  // Zwraca <img> ikony typu (lub '' gdy brak). size w px.
  window.trainingTypeIconHtml = function(type, size) {
    const n = (window.TRAINING_TYPE_ICONS || {})[type];
    if (!n || !window.assetUrl) return '';
    size = size || 18;
    return '<img onerror="window._icZapas&&window._icZapas(this)" src="' + window.assetUrl('icon-' + n + '.webp') + '" style="width:' + size + 'px;height:' + size + 'px;vertical-align:-3px;flex-shrink:0;" alt="">';
  };

  // BANERY TYPÓW (31.10.2026, Grafiki v4 / G4): typ → slug; obraz = typ-<slug>.jpg (21:9) z biegamy-assets,
  // zapas = stary banner-<slug>.webp (3:1) przy błędzie ładowania. Klucze = nazwy typów z TRAINING_TYPE_ICONS.
  // Slugi = pula `typ` w tools/kadry/generuj-kadry.mjs (blizna-59). Odpoczynek ma od G4 własny obraz.
  // JEDNO źródło dla miniatury karty „Dzisiejszy trening" i paska planu tygodnia — obrazTypu(type).
  window.TRAINING_TYPE_BANNERS = {
    'Spokojny':'spokojny', 'Bieg spokojny':'spokojny', 'Interwały':'interwaly',
    'Tempo':'tempo', 'Wybieganie':'wybieganie', 'Regeneracja':'regeneracja',
    'Wzmacniający':'wzmacniajacy', 'Start':'start', 'Zastępczy':'zastepczy', 'Odpoczynek':'odpoczynek'
  };
  // Zwraca URL bannera typu (lub '' gdy brak mapowania/assetUrl).
  window.trainingTypeBannerUrl = function(type) {
    const f = (window.TRAINING_TYPE_BANNERS || {})[type];
    return (f && window.assetUrl) ? window.assetUrl('typ-' + f + '.jpg') : '';
  };
  window.trainingTypeBannerZapas = function(type) {
    const f = (window.TRAINING_TYPE_BANNERS || {})[type];
    return (f && window.assetUrl) ? window.assetUrl('banner-' + f + '.webp') : '';
  };
  // {u, zapas} dla typu; nieznany typ → obraz Odpoczynku (jak dotąd banner-odpoczynek). null bez assetUrl.
  window.obrazTypu = function(type) {
    const t = (window.TRAINING_TYPE_BANNERS || {})[type] ? type : 'Odpoczynek';
    const u = window.trainingTypeBannerUrl(t); if (!u) return null;
    return { u: u, zapas: window.trainingTypeBannerZapas(t) };
  };
  // Tło elementu z typu: nowy obraz, przy błędzie sondy Image() → zapas, przy jego błędzie → `naKoniec` (albo nic).
  window.ustawTloTypu = function(el, type, naKoniec) {
    const o = window.obrazTypu(type); if (!el || !o) return false;
    el.style.backgroundImage = 'url("' + o.u + '")';
    if (typeof Image === 'undefined') return true;
    const sonda = new Image();
    sonda.onerror = function() {
      if (!o.zapas) { if (naKoniec) el.style.backgroundImage = naKoniec; return; }
      el.style.backgroundImage = 'url("' + o.zapas + '")';
      const s2 = new Image(); s2.onerror = function() { if (naKoniec) el.style.backgroundImage = naKoniec; }; s2.src = o.zapas;
    };
    sonda.src = o.u;
    return true;
  };

  // Intensity helpers — używane przez heatmap aktywności (GitHub-style)
  // thresholds opcjonalne — default statyczne progi (zachowanie zawodnik.html)
  window.formaIntensityLevel = function(trimp, thresholds) {
    if (!trimp || trimp === 0) return 0;
    const t = thresholds || { l1: 30, l2: 60, l3: 100 };
    if (trimp <= t.l1) return 1;
    if (trimp <= t.l2) return 2;
    if (trimp <= t.l3) return 3;
    return 4;
  };

  // Helper — wylicz percentile thresholds z logów athlete'a (dni > 0 TRIMP)
  // null gdy < 5 dni danych — fallback do statycznych progów
  window.formaComputePercentileThresholds = function(logs) {
    const dailyTRIMP = {};
    for (const log of (logs || [])) {
      if (!log.logged_at) continue;
      if ((log.training_type || '').startsWith('__badge__')) continue;
      const d = new Date(log.logged_at);
      const key = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
      const t = window.formaTRIMP(log);
      dailyTRIMP[key] = (dailyTRIMP[key] || 0) + t;
    }
    const values = Object.values(dailyTRIMP).filter(v => v > 0).sort((a, b) => a - b);
    if (values.length < 5) return null;
    const pct = (p) => values[Math.floor(values.length * p)];
    return { l1: pct(0.25), l2: pct(0.50), l3: pct(0.80) };
  };
  window.formaIntensityColor = function(level) {
    const colors = [
      'rgba(255,255,255,0.04)',  // 0 — brak treningu
      '#4a1d0c',                 // 1 — lekki (1-30 pkt); blizna-556: jedna barwa marki, od ciemnej do jasnej
      '#8f3613',                 // 2 — średni (31-60)
      '#e8561e',                 // 3 — wysoki (61-100)
      '#ffa573',                 // 4 — bardzo wysoki (100+)
    ];
    return colors[level] || colors[0];
  };

  // Zone label + color helpers — używane przez hero TSB tile + chart marker
  window.formaZoneLabel = function(tsb) {
    if (tsb < -30) return 'PRZECIĄŻENIE';
    if (tsb < -10) return 'OBCIĄŻENIE';
    if (tsb < 5) return 'NEUTRALNA';
    if (tsb <= 15) return 'OPTIMUM';
    return 'WYPOCZĘTY';
  };
  window.formaZoneColor = function(tsb) {
    if (tsb < -30) return '#f87171';  // red
    if (tsb < -10) return '#fb923c';  // orange
    if (tsb < 5) return '#60a5fa';    // blue (neutral)
    if (tsb <= 15) return '#4ade80';  // green
    return '#fbbf24';                  // yellow
  };

  // ═══════════════════════════════════════════════════════════════
  // 📖 STORYTELLING — coach voice + data voice + recommendation
  // ═══════════════════════════════════════════════════════════════
  window.formaStory = function(logs, raceMarkers, lastCtl, lastAtl, lastTsb, ctl30dAgo) {
    const logsCount = (logs || []).length;

    // Edge: za mało danych
    if (logsCount < 5) {
      return {
        icon: '📝',
        headline: 'BUDUJ HISTORIĘ',
        subline: 'Loguj więcej treningów, by zobaczyć formę i otrzymywać wskazówki.',
        recommendation: null,
        color: 'rgba(255,255,255,0.7)'
      };
    }

    const today = new Date();
    const upcomingRace = (raceMarkers && raceMarkers[0]) ? raceMarkers[0] : null;
    const daysToRace = upcomingRace ? Math.round((upcomingRace.ms - today.getTime()) / 86400000) : null;
    const ctlTrend = ctl30dAgo > 0 ? Math.round((lastCtl - ctl30dAgo) / ctl30dAgo * 100) : 0;
    const trendStr = ctlTrend > 0 ? '↗ +' + ctlTrend + '%' : ctlTrend < 0 ? '↘ ' + ctlTrend + '%' : '→ stabilna';

    // Rule 1: Race w 0-7 dni — taper time
    if (daysToRace !== null && daysToRace >= 0 && daysToRace <= 7) {
      return {
        icon: '🏁',
        headline: upcomingRace.name.toUpperCase() + ' ZA ' + daysToRace + (daysToRace === 1 ? ' DZIEŃ' : ' DNI'),
        subline: 'Czas na taper. Lekkie treningi, krótkie tempa, sporo snu. TSB powinien rosnąć w stronę +10.',
        recommendation: lastTsb < 5
          ? '⚠ TSB jest niski (' + Math.round(lastTsb) + ') — odpocznij, nie forsuj w tym tygodniu.'
          : '✓ Forma rośnie świetnie, jesteś na dobrej drodze.',
        color: '#e8561e'
      };
    }

    // Rule 2: Race w 8-14 dni — ostatni mocny tydzień
    if (daysToRace !== null && daysToRace > 7 && daysToRace <= 14) {
      return {
        icon: '🎯',
        headline: upcomingRace.name.toUpperCase() + ' ZA ' + daysToRace + ' DNI',
        subline: 'Ostatni mocny tydzień przed taperem. 1-2 quality sesje, potem zacznij obniżać objętość.',
        recommendation: '✓ Wykonaj zaplanowane mocne sesje, w przyszłym tygodniu zacznij taper.',
        color: '#fb923c'
      };
    }

    // Rule 3: Heavy fatigue (TSB < -25)
    if (lastTsb < -25) {
      return {
        icon: '🚨',
        headline: 'WYSOKIE OBCIĄŻENIE',
        subline: 'TSB ' + Math.round(lastTsb) + ' · Twój organizm potrzebuje regeneracji. Ryzyko kontuzji rośnie.',
        recommendation: '⚠ Dorzuć 1-2 dni regeneracji. Zmęczenie (ATL ' + Math.round(lastAtl) + ') znacznie przekracza bazę (CTL ' + Math.round(lastCtl) + ').',
        color: '#f87171'
      };
    }

    // Rule 4: Fresh & ready (TSB +5 to +15)
    if (lastTsb >= 5 && lastTsb <= 15) {
      return {
        icon: '⚡',
        headline: 'ŚWIEŻY · GOTOWY DO STARTU',
        subline: 'TSB +' + Math.round(lastTsb) + ' · idealne okno na mocną sesję, start lub PB attempt. CTL ' + trendStr + ' vs 30 dni.',
        recommendation: ctlTrend > 5
          ? '✓ Baza rośnie — wykorzystaj formę na quality trening.'
          : ctlTrend < -5
            ? '⚠ Baza spada — quality trening OK, ale zwiększ objętość.'
            : '✓ Forma świetna — dobry czas na intensywność.',
        color: '#4ade80'
      };
    }

    // Rule 5: Over-rested (TSB > +15)
    if (lastTsb > 15) {
      return {
        icon: '🌿',
        headline: 'BARDZO WYPOCZĘTY',
        subline: 'TSB +' + Math.round(lastTsb) + ' · możesz tracić formę bez treningu. Wróć do regularnej aktywności.',
        recommendation: '✓ Zacznij od spokojnych treningów, stopniowo dorzucaj intensywność.',
        color: '#fbbf24'
      };
    }

    // Rule 6: Steady state (TSB -10 to +5)
    if (lastTsb >= -10) {
      return {
        icon: '📈',
        headline: 'W TRENINGU · ' + trendStr,
        subline: 'Trenujesz w normalnym rytmie. CTL ' + Math.round(lastCtl) + ' · forma ' + (lastTsb >= 0 ? '+' : '') + Math.round(lastTsb) + ' · zmęczenie ' + Math.round(lastAtl) + '.',
        recommendation: ctlTrend > 10
          ? '✓ Świetny progress — baza buduje się solidnie.'
          : ctlTrend < -5
            ? '⚠ Baza spada — zwiększ objętość lub regularność.'
            : '✓ Kontynuuj plan, stabilna forma.',
        color: '#60a5fa'
      };
    }

    // Rule 7: Moderate fatigue (TSB -10 to -25) — fallback
    return {
      icon: '⚠',
      headline: 'OBCIĄŻENIE',
      subline: 'TSB ' + Math.round(lastTsb) + ' · uważaj na regenerację. Pilnuj snu i jedzenia.',
      recommendation: '⚠ Rozważ łatwiejszy tydzień, jeśli nie czujesz świeżości w nogach.',
      color: '#fb923c'
    };
  };

  // Count-up kafelków Formy — znak-aware (TSB +/-), guard NaN, reduced-motion
  window.formaCountUp = function(el, target, withSign) {
    if (!el) return;
    if (!Number.isFinite(target)) { el.textContent = '—'; return; }
    const fmt = (n) => (withSign && n >= 0 ? '+' : '') + Math.round(n);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.textContent = fmt(target); return; }
    const start = parseInt((el.textContent || '').replace(/[^\d-]/g, ''), 10) || 0;
    if (start === target) { el.textContent = fmt(target); return; }
    const range = target - start, t0 = performance.now(), dur = 700;
    (function step(now) {
      const p = Math.max(0, Math.min(1, (now - t0) / dur));   /* blizna-543: znacznik klatki bywa sprzed t0; ujemny postęp dawał liczby spoza zakresu start..cel */
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(start + range * eased);
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  };

  // ── Strefy tętna: palety + wizual słupków (single source; A=kalendarz przepniemy potem) ──
  window.HR_ZONE_COLORS = { Z1:'#8a94a6', Z2:'#4a90d9', Z3:'#3db870', Z4:'#f2b134', Z5:'#e03e3e', Z5a:'#ef7d3a', Z5b:'#e03e3e', Z5c:'#a02525' };
  window.HR_ZONE_PL     = { Z1:'regeneracja', Z2:'tlenowy', Z3:'tempo', Z4:'próg', Z5:'VO2max', Z5a:'VO2max', Z5b:'beztlenowy', Z5c:'maksymalny' };
  // zwraca HTML słupków (sortowanie malejąco wg czasu, rampa, nazwy PL odporne, bpm-range, czas h:mm/m:ss + %)
  window.renderHrZoneBars = function(z) {
    const labels = z.labels || [], times = z.time_s || [], bounds = Array.isArray(z.bounds) ? z.bounds : [];
    const n = Math.min(labels.length, times.length);
    if (!n) return '';
    const total = times.slice(0,n).reduce((s,t)=>s+(t||0),0) || 1;
    const maxT  = Math.max(...times.slice(0,n).map(t=>t||0)) || 1;
    const fmt = (s)=>{ const h=Math.floor(s/3600), m=Math.floor((s%3600)/60);
      // jednoznaczny zapis z jednostka (unika mylenia 3:18=3h z 33:40=33min)
      if (h) return h + 'h ' + (m ? m + 'm' : '');
      if (m) return m + 'm';
      return Math.round(s) + 's'; };
    const bpmRange = (i)=>{ const hi=bounds[i]; if (hi==null) return ''; const lo=i>0?bounds[i-1]:null;
      return lo!=null ? (lo+'–'+hi) : ('<'+hi); };
    const idx = Array.from({length:n},(_,i)=>i);
    return idx.slice().sort((a,b)=>(times[b]||0)-(times[a]||0)).map(i=>{
      const t=times[i]||0, pct=Math.round(100*t/total), w=Math.max(2, Math.round(100*t/maxT));
      const col=(window.HR_ZONE_COLORS||{})[labels[i]] || '#8a94a6', pl=(window.HR_ZONE_PL||{})[labels[i]], rng=bpmRange(i);
      return `<div style="display:flex;align-items:center;gap:8px;padding:5px 0;font-family:'DM Sans',sans-serif;font-size:11px;">
        <div style="width:88px;flex-shrink:0;line-height:1.25;">
          <div style="color:rgba(240,237,232,0.9);">${labels[i]}</div>
          ${pl?`<div style="font-size:8px;color:rgba(240,237,232,0.5);text-transform:uppercase;letter-spacing:0.05em;">${pl}</div>`:''}
          ${rng?`<div style="font-size:8px;color:rgba(240,237,232,0.35);">${rng}</div>`:''}
        </div>
        <div style="flex:1;height:8px;background:rgba(255,255,255,0.05);border-radius:4px;overflow:hidden;">
          <div style="height:100%;width:${w}%;background:${col};border-radius:4px;"></div>
        </div>
        <div style="width:64px;text-align:right;flex-shrink:0;color:rgba(240,237,232,0.85);">${fmt(t)} <span style="color:rgba(240,237,232,0.4);">${pct}%</span></div>
      </div>`;
    }).join('');
  };

  // Agregat stref HR w Formie (90d z EF intervals-hr-aggregate; cache klient sessionStorage 6h; authz owner+coach = server-side)
  window.renderFormaHrZones = async function(athleteId, idPrefix, opts) {
    const px = idPrefix || 'forma';
    const el = document.getElementById(px + '-hrzones');
    if (!el || !athleteId) return;
    const hide = ()=>{ el.style.display='none'; el.innerHTML=''; };
    try {
      const days = 90, cacheKey = 'hragg_'+athleteId+'_'+days, now = Date.now();
      let d = null;
      try { const c = JSON.parse(sessionStorage.getItem(cacheKey)||'null');
        if (c && c.ts && (now - c.ts) < 6*3600*1000) d = c.data; } catch(e){}   // hit TTL 6h
      if (!d) {
        const { data:{ session } } = await sb.auth.getSession();
        if (!session) return hide();
        const fnUrl = (window.SB_FN_URL || 'https://afqojgkaveykxbltxzwm.supabase.co/functions/v1') + '/intervals-hr-aggregate';
        const res = await fetch(fnUrl, { method:'POST',
          headers:{ 'Authorization':'Bearer '+session.access_token, 'Content-Type':'application/json' },   // ZERO apikey (CORS preflight)
          body: JSON.stringify({ athlete_id: athleteId, days }) });
        d = await res.json().catch(()=>null);
        if (d && d.ok) { try { sessionStorage.setItem(cacheKey, JSON.stringify({ ts:now, data:d })); } catch(e){} }
      }
      if (!d || !d.ok || !d.n_hr || !(d.time_s||[]).some(t=>t>0)) return hide();   // graceful: brak biegów z tętnem
      const labels=d.labels||[], times=d.time_s||[];
      let domI=0; for (let i=1;i<times.length;i++) if ((times[i]||0)>(times[domI]||0)) domI=i;   // dominująca
      const domPL=(window.HR_ZONE_PL||{})[labels[domI]];
      const dom = labels[domI] + (domPL?(' ('+domPL+')'):'');
      const cap = 'ostatnie '+d.days+' dni · '+d.n_hr+' z '+d.n_runs+' biegów z tętnem · głównie '+dom
        + (d.bounds_varied ? ' · progi zmieniły się w oknie' : '');
      el.innerHTML =
        `<div style="font-size:9px;letter-spacing:0.2em;text-transform:uppercase;color:#fff;font-family:'DM Sans',sans-serif;font-weight:700;margin-bottom:6px;">❤️ Strefy tętna</div>
         <div style="font-family:'DM Sans',sans-serif;font-size:9px;letter-spacing:0.03em;color:rgba(240,237,232,0.5);margin-bottom:10px;">${cap}</div>
         ${window.renderHrZoneBars(d)}`;
      el.style.display='block';
    } catch(e){ hide(); }
  };

  // Core forma renderer — parametryzowany athleteId + idPrefix dla reuse w zawodnik.html + trener.html
  /* ═══ E2-K4 TREND EF: baza tlenowa = szybkosc/HR na biegach TLENOWYCH (interwaly/tempo
     falszuja -> wlasny filtr, NIE isRunType). gap_pace preferowane, fallback pace.
     UWAGA kadencja: zapis surowy RPM intervals (jedna noga) — w UI zawsze x2 na spm! ═══ */
  /* ═══ E3-K4+K5 GOTOWOSC DNIA: wellness (RHR/HRV/sen) vs baseline 7 dni; jezyk trenera,
     zero diagnoz. Stany: brak intervals=ukryty · token bez flagi=CTA re-auth (K4) ·
     flaga bez danych=czekamy na Garmina · dane=werdykt. Wspolny renderer -> trener gratis. ═══ */
  /* blizna-556: dwa bloki z zegarka (sygnały i baza tlenowa). Gdy strona ma gotowe miejsce (#<px>-gotowosc, #<px>-ef-trend w „Więcej”),
     blok rysuje się tam; bez niego (panel trenera) dokleja się pod słupkami obciążenia jak dotąd. Bez danych zostaje jedna linia, nie pudło. */
  window._formaBlokZegarka = function(px, id) {
    let el = document.getElementById(px + id);
    if (el) return el;
    const kotw = document.getElementById(px + '-mono-line') || document.getElementById(px + '-weekly-bars');
    if (!kotw) return null;
    el = document.createElement('div');
    el.id = px + id;
    kotw.insertAdjacentElement('afterend', el);
    return el;
  };
  window._formaBlokPelny = function(el, html) {
    el.removeAttribute('data-fz-pusty');
    el.style.cssText = 'margin-top:12px;padding:12px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:12px;';
    el.innerHTML = html;
  };
  window._formaBlokLinia = function(el, nazwa, tekst, przycisk) {
    el.setAttribute('data-fz-pusty', '');
    el.style.cssText = 'margin-top:12px;padding:0 2px;font-size:11.5px;line-height:1.5;color:rgba(255,255,255,0.55);';
    el.innerHTML = '<span style="color:rgba(255,255,255,0.85);font-weight:600;">' + nazwa + '.</span> ' + tekst + (przycisk || '');
  };
  window.FORMA_ZEGAREK_TEKSTY = {
    sygnaly: 'Sygnały z zegarka (tętno spoczynkowe, HRV, sen)',
    sygnalyKrotko: 'Sygnały z zegarka',
    polacz: 'Połącz zegarek, żeby to zobaczyć.',
    ponownie: 'Połącz zegarek ponownie, żeby to zobaczyć.',
    jutro: 'Zegarek nie przysłał jeszcze nowych pomiarów. Wróć jutro.',
    pierwsze: 'Zegarek jest połączony, czekamy na pierwsze pomiary.',
    baza: 'Baza tlenowa',
    potrzeba: 'Potrzeba 5 spokojnych biegów z zapisem tętna (masz {N}).'
  };

  /* Sygnały z zegarka: tętno spoczynkowe, HRV i sen na tle wcześniejszych 7 dni. Stany: brak połączenia = „połącz zegarek” ·
     połączenie bez zgody na pomiary = „połącz ponownie” · zgoda bez pomiarów = czekamy (albo „wróć jutro”, gdy pomiary już kiedyś przyszły) · pomiary = ocena. */
  window._renderFormaWellness = async function(athleteId, px) {
    try {
      const T = window.FORMA_ZEGAREK_TEKSTY;
      const el = window._formaBlokZegarka(px, '-gotowosc');
      if (!el) return;
      const nag = '<div style="font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.5);margin-bottom:8px;">' + T.sygnaly + '</div>';
      const { data: ath } = await sb.from('athletes')
        .select('intervals_connected_at,intervals_can_wellness').eq('id', athleteId).maybeSingle();
      el.style.display = 'block';
      if (!ath || !ath.intervals_connected_at) { window._formaBlokLinia(el, T.sygnalyKrotko, T.polacz); return; }
      if (ath.intervals_can_wellness !== true) {
        window._formaBlokLinia(el, T.sygnalyKrotko, T.ponownie, px === 'forma'
          ? ' <button onclick="window.WATCH&&WATCH.odpalOAuth()" class="fz-odnosnik" style="background:none;border:none;padding:0;color:var(--accent);text-decoration:underline;font:inherit;cursor:pointer;">Połącz ponownie</button>' : '');
        return;
      }
      const od = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
      const { data: w } = await sb.from('wellness')
        .select('date,resting_hr,hrv,sleep_secs,readiness').eq('athlete_id', athleteId)
        .gte('date', od).order('date', { ascending: false }).limit(30);
      const dni = w || [];
      const ost = dni[0] || {}, baza = dni.slice(1, 8);
      const sr = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
      const bR = sr(baza.map(d => d.resting_hr).filter(v => v != null));
      const bH = sr(baza.map(d => d.hrv).filter(v => v != null));
      let alarmy = 0, wiersze = '';
      const row = (naz, val, dop, kolor) => '<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:12px;"><span style="color:rgba(255,255,255,0.6);">' + naz + '</span><span style="font-family:DM Sans,sans-serif;color:' + (kolor || 'rgba(255,255,255,0.85)') + ';">' + val + (dop ? ' <span style="color:rgba(255,255,255,0.4);font-size:10px;">' + dop + '</span>' : '') + '</span></div>';
      if (ost.resting_hr != null) {
        const zle = bR != null && (ost.resting_hr - bR) > 5;
        if (zle) alarmy++;
        wiersze += row('Tętno spoczynkowe', ost.resting_hr + ' ud./min', bR != null ? '(zwykle ' + Math.round(bR) + ')' : '', zle ? '#fb923c' : null);
      }
      if (ost.hrv != null) {
        const zle = bH != null && bH > 0 && (bH - ost.hrv) / bH > 0.15;
        if (zle) alarmy++;
        wiersze += row('HRV', ost.hrv + ' ms', bH != null ? '(zwykle ' + Math.round(bH) + ')' : '', zle ? '#fb923c' : null);
      }
      if (ost.sleep_secs != null) {
        const h = Math.floor(ost.sleep_secs / 3600), m = Math.round(ost.sleep_secs % 3600 / 60);
        const malo = ost.sleep_secs < 6 * 3600;
        wiersze += row('Sen', h + ':' + String(m).padStart(2, '0') + ' h', '', malo ? 'rgba(255,255,255,0.5)' : null);
        if (malo) alarmy += 0.5;
      }
      if (ost.readiness != null) {
        const r = +ost.readiness;
        const zle = r < 40; if (zle) alarmy++;
        wiersze += row('Ocena z zegarka', r + '/100', '', r >= 70 ? '#4ade80' : zle ? '#fb923c' : '#eab308');
      }
      if (!wiersze) {
        /* „wróć jutro” tylko wtedy, gdy pomiary już kiedyś przyszły; inaczej czekamy na pierwsze */
        let bylo = dni.length > 0;
        if (!bylo) {
          const { data: kiedys } = await sb.from('wellness').select('date').eq('athlete_id', athleteId).limit(1);
          bylo = !!(kiedys && kiedys.length);
        }
        window._formaBlokLinia(el, T.sygnalyKrotko, bylo ? T.jutro : T.pierwsze);
        return;
      }
      const wer = alarmy >= 2 ? ['#fb923c', 'Dziś lepiej spokojnie: organizm pracuje'] : alarmy >= 1 ? ['#eab308', 'Trenuj, ale słuchaj organizmu'] : ['#4ade80', 'Pomiary w normie, można trenować mocno'];
      /* mini-wykres tętna spoczynkowego i HRV z ok. 3 tygodni: czy organizm się poprawia */
      var trendHtml = '';
      try {
        var ser = dni.slice().reverse();
        function spark(pole, nazwa, dobryKierunek) {
          var pts = ser.filter(function (d) { return d[pole] != null; }).map(function (d) { return d[pole]; });
          if (pts.length < 5) return '';
          var mn = Math.min.apply(null, pts), mx = Math.max.apply(null, pts), zak = (mx - mn) || 1;
          var W = 60, H = 16;
          var path = pts.map(function (v, i) { return (i === 0 ? 'M' : 'L') + (i / (pts.length - 1) * W).toFixed(1) + ',' + (H - (v - mn) / zak * H).toFixed(1); }).join(' ');
          var pierwsza = pts.slice(0, Math.ceil(pts.length / 3)).reduce(function (a, b) { return a + b; }, 0) / Math.ceil(pts.length / 3);
          var ostatnia = pts.slice(-Math.ceil(pts.length / 3)).reduce(function (a, b) { return a + b; }, 0) / Math.ceil(pts.length / 3);
          var delta = ostatnia - pierwsza;
          var poprawa = dobryKierunek === 'dol' ? delta < -0.5 : delta > 0.5;
          var pogorsz = dobryKierunek === 'dol' ? delta > 0.5 : delta < -0.5;
          var kolor = poprawa ? '#4ade80' : pogorsz ? '#fb923c' : 'rgba(255,255,255,0.5)';
          var I = function (n) { return '<span class="ik ik-' + n + '" aria-hidden="true"></span>'; };
          var strzalka = poprawa ? I('trend-gora') : pogorsz ? I('trend-dol') : I('strzalka');
          return '<div style="display:flex;align-items:center;gap:6px;">'
            + '<span style="font-size:9px;color:rgba(255,255,255,0.45);width:40px;">' + nazwa + '</span>'
            + '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:' + W + 'px;height:' + H + 'px;"><path d="' + path + '" fill="none" stroke="' + kolor + '" stroke-width="1.5"/></svg>'
            + '<span style="font-size:11px;color:' + kolor + ';">' + strzalka + '</span></div>';
        }
        var sRHR = spark('resting_hr', 'tętno', 'dol');
        var sHRV = spark('hrv', 'HRV', 'gora');
        if (sRHR || sHRV) {
          trendHtml = '<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06);">'
            + '<div style="font-size:9px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.1em;margin-bottom:5px;">Trend 3 tygodnie</div>'
            + '<div style="display:flex;flex-direction:column;gap:4px;">' + sRHR + sHRV + '</div></div>';
        }
      } catch (_) {}
      window._formaBlokPelny(el, nag + wiersze + trendHtml + '<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06);font-size:11.5px;font-family:DM Sans,sans-serif;color:' + wer[0] + ';">' + wer[1] + '</div>');
    } catch (e) {}
  };

  /* Baza tlenowa: prędkość na uderzenie serca w SPOKOJNYCH biegach (interwały i tempo fałszują, stąd własny filtr, nie isRunType).
     Tempo wyrównane (gap_pace) ma pierwszeństwo przed zwykłym. */
  window._renderFormaEfTrend = function(logs, px) {
    try {
      var T = window.FORMA_ZEGAREK_TEKSTY;
      var TLEN = /spokoj|wybieg|dług|dlug|regener|trucht|łatwy|latwy/;
      var WYKL = /interwa|tempo|progres|start|wyścig|wyscig|zawod|sprawdzian|sił|sil/;
      var pts = [];
      (logs || []).forEach(function (l) {
        var t = String(l.training_type || '').toLowerCase();
        if (!TLEN.test(t) || WYKL.test(t)) return;
        var hr = +l.heart_rate; if (!hr || hr < 80 || hr > 200) return;
        var p = l.gap_pace || l.pace; if (!p) return;
        var m = String(p).match(/^(\d{1,2}):(\d{2})/); if (!m) return;
        var sek = (+m[1]) * 60 + (+m[2]); if (sek < 150 || sek > 720) return;
        pts.push({ x: new Date(l.logged_at).getTime() / 86400000, y: (1000 / sek) / hr * 1000 });
      });
      var el = window._formaBlokZegarka(px, '-ef-trend');
      if (!el) return;
      if (pts.length < 5) { window._formaBlokLinia(el, T.baza, T.potrzeba.replace('{N}', String(pts.length))); return; }
      var naglowek = '<div style="font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:rgba(255,255,255,0.5);margin-bottom:8px;">' + T.baza + ' · 90 dni</div>';
      var n = pts.length, sx = 0, sy = 0, sxy = 0, sxx = 0;
      pts.forEach(function (p) { sx += p.x; sy += p.y; sxy += p.x * p.y; sxx += p.x * p.x; });
      var slope = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1);
      var srY = sy / n;
      var pct = Math.round(slope * 90 / (srY || 1) * 1000) / 10;
      var oc = pct >= 2 ? ['#4ade80', 'baza tlenowa rośnie'] : pct <= -2 ? ['#fb923c', 'spada, sprawdź regenerację'] : ['#e5e7eb', 'stabilnie'];
      var tygodnie = {};
      pts.forEach(function (p) { var w = Math.floor(p.x / 7); (tygodnie[w] = tygodnie[w] || []).push(p.y); });
      var klucze = Object.keys(tygodnie).sort(function (a, b) { return a - b; }).slice(-12);
      var srW = klucze.map(function (k) { var a = tygodnie[k]; return a.reduce(function (x, y) { return x + y; }, 0) / a.length; });
      var mn = Math.min.apply(null, srW), mx = Math.max.apply(null, srW), zak = (mx - mn) || 1;
      var slupki = srW.map(function (v) {
        var h = 6 + Math.round((v - mn) / zak * 26);
        return '<div style="flex:1;height:' + h + 'px;background:rgba(232,86,30,0.55);border-radius:2px;"></div>';
      }).join('');
      window._formaBlokPelny(el, naglowek
        + '<div style="display:flex;align-items:flex-end;gap:3px;height:34px;margin-bottom:8px;">' + slupki + '</div>'
        + '<div style="font-size:12px;font-family:DM Sans,sans-serif;"><strong style="color:' + oc[0] + ';">' + (pct > 0 ? '+' : '') + String(pct).replace('.', ',') + '% w 90 dni</strong> <span style="color:rgba(255,255,255,0.5);">· ' + oc[1] + ' · spokojnych biegów z tętnem: ' + n + '</span></div>');
    } catch (e) {}
  };


  window.renderFormaForAthlete = async function(athleteId, idPrefix, options) {
    if (!athleteId) return;
    const px = idPrefix || 'forma';
    // v4: visibleMetrics — domyślnie wszystkie ON (backward-compat dla starych wywołań)
    const vm = (options && options.visibleMetrics) ? options.visibleMetrics : { tsb: true, ctl: true, atl: true };

    /* FORMA-B (blizna-543): Chart.js i wtyczka adnotacji przychodzą z sieci. Bez sieci ich brak nie może zrywać całej Formy:
       liczby i słupki własne rysują się dalej, a wynik funkcji mówi `wykres: false` (zakładka pokazuje wtedy zdanie zamiast pustej ramki). */
    const _doladuj = (src) => new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
    try {
      if (typeof Chart === 'undefined') await _doladuj('https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js');
      if (typeof Chart !== 'undefined' && !Chart.registry?.plugins?.get('annotation')) await _doladuj('https://cdn.jsdelivr.net/npm/chartjs-plugin-annotation@3.0.1/dist/chartjs-plugin-annotation.min.js');
    } catch (_) {}
    const _jestWykres = typeof Chart !== 'undefined' && !!Chart.registry?.plugins?.get('annotation');

    // Fetch 90 dni training_logs
    const today = new Date();
    const start = new Date(today);
    start.setDate(start.getDate() - 90);

    const { data: logs, error } = await sb.from('training_logs')
      .select('id,logged_at,duration,training_type,feel,distance_km,pace,heart_rate,gap_pace,cadence,icu_load,elevation_gain,calories,source,external_id')
      .eq('athlete_id', athleteId)
      .not('training_type', 'like', '__badge__%')
      .gte('logged_at', start.toISOString())
      .order('logged_at', { ascending: true });

    if (error) { console.error('[forma] fetch err', error); return { blad: true }; }
    /* CACHE-LOGS: udostepnij pobrane logi (90d, pelne kolumny) dla _renderOdprawa — unika 2. round-tripu */
    try { window._formaLogsCache = { athleteId: athleteId, at: Date.now(), logs: logs || [] }; } catch(_) {}

    // Fetch race_goals
    const { data: ath } = await sb.from('athletes').select('race_goals, user_id').eq('id', athleteId).maybeSingle();
    let raceMarkers = [], _datyStartow = [], _startyOpis = [];
    try {
      const rg = window.parseRaceGoals(ath?.race_goals, 'sb.js:forma');
      _datyStartow = rg.filter(r => r && r.date).map(r => String(r.date).slice(0, 10));   /* blizna-548: zdanie o starcie w karcie formy */
      _startyOpis = rg.filter(r => r && r.date).map(r => ({ data: String(r.date).slice(0, 10), nazwa: r.name ? String(r.name) : '' }));   /* blizna-554: wiersz „Do startu” */
      const todayMs = today.getTime();
      const sixtyDaysLater = todayMs + 60 * 24 * 60 * 60 * 1000;
      raceMarkers = rg
        .filter(r => r && r.date && r.name)
        .map(r => ({ date: r.date, name: r.name, ms: new Date(r.date).getTime() }))
        .filter(r => r.ms >= todayMs && r.ms <= sixtyDaysLater)
        .sort((a, b) => a.ms - b.ms);
    } catch(e) { console.warn('[forma] race_goals parse err', e); }

    /* blizna-560: waga z profilu żywieniowego. Tabela jest kluczowana identyfikatorem KONTA (athletes.user_id),
       nie wiersza zawodnika; pytanie przez athletes.id zawsze wracało puste. null = wagi nie ma (albo nie
       doszła) i nic jej nie zastępuje. */
    const _waga = await window.bmWagaZawodnika(ath && ath.user_id);
    const weightKg = _waga.kg;
    /* blizna-567: w panelu trenera (prefiks 'pfo') waga zawodnika jest za jego zgodą. Przed migracją 20261260 funkcji nie ma,
       błąd = zgody nieznane = jak dotąd; po migracji brak zgody to stan „zawodnik nie udostępnia”, nie „brak danych”. */
    let wagaNieudostepniona = false;
    if (px === 'pfo' && !(weightKg > 0)) {
      try { const _z = await sb.rpc('jedzenie_zgody_trenera', { p_athlete_id: athleteId }); wagaNieudostepniona = !!(_z && !_z.error && _z.data && !Array.isArray(_z.data) && _z.data.waga !== true); } catch (e) { wagaNieudostepniona = false; }
    }

    // Compute endDate dynamic
    const maxRaceFutureDays = raceMarkers.length
      ? Math.ceil((raceMarkers[raceMarkers.length - 1].ms - today.getTime()) / 86400000) + 5
      : 30;
    const cappedMaxFuture = Math.min(maxRaceFutureDays, 90);
    /* FORMA-B (blizna-543): „dziś” i dni prognozy w czasie warszawskim, z tej samej funkcji co formaSeria (dawniej zegar urządzenia). */
    const todayDateStr = window.formaKluczDaty(today);
    const _dzienPo = (n) => new Date(new Date(todayDateStr + 'T12:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);

    /* ═ E1a PROGNOZA (23.07): przyszly TRIMP z ZAPLANOWANYCH treningow (bylo: 0 = czysty rozpad).
       Ten sam wzor co historia: duration_min x FORMA_EFFORT_FACTORS[type] (feel=1.0). Runalyze
       ekstrapoluje — my znamy plan od trenera. Fallback przy braku planu = 0 (stare zachowanie). ═ */
    const planTRIMP = {};
    try {
      const endDateStr = _dzienPo(cappedMaxFuture);
      const { data: plan } = await sb.from('trainings')
        .select('date,type,duration_min,distance_km,status')
        .eq('athlete_id', athleteId)
        .gt('date', todayDateStr)
        .lte('date', endDateStr);
      (plan || []).forEach(t => {
        if (t.status === 'excused') return;   /* odpuszczony za zgodą trenera: nie wchodzi do prognozy obciążenia */
        const key = String(t.type || '').toLowerCase().trim();
        const eff = (window.FORMA_EFFORT_FACTORS && window.FORMA_EFFORT_FACTORS[key] !== undefined)
          ? window.FORMA_EFFORT_FACTORS[key] : 1.0;
        const min = (t.duration_min != null) ? +t.duration_min
          : (t.distance_km ? Math.round(t.distance_km * 6.5) : 0);   /* fallback: ~6:30/km */
        if (min > 0 && eff > 0) planTRIMP[t.date] = (planTRIMP[t.date] || 0) + Math.round(min * eff);
      });
    } catch (e) { /* prognoza opcjonalna — blad = stare zachowanie */ }

    /* FORMA-B (blizna-543, plan CTL/ATL krok 3): historia z JEDNEJ funkcji window.formaSeria (zasiew, krok 1/42 i 1/7, dzień warszawski).
       Własna pętla tej funkcji zdjęta. Tu zostaje wyłącznie PROGNOZA: dni po dziś liczone z planu, od wartości z dziś.
       Prognoza startuje od wartości zaokrąglonych do dziesiątych (tyle oddaje formaSeria), więc może różnić się od dawnej o 0,1. */
    const _fs = window.formaSeria(logs || [], { koniec: today, dni: 90 });
    const labels = [];
    const ctlData = [];
    const atlData = [];
    const tsbData = [];
    const trimpData = [];
    _fs.seria.forEach((p) => {
      labels.push(p.dzien.slice(5)); ctlData.push(p.ctl); atlData.push(p.atl); tsbData.push(p.tsb); trimpData.push(p.trimp);
    });
    {
      const _ost = _fs.seria[_fs.seria.length - 1];
      let ctl = _ost ? _ost.ctl : 0, atl = _ost ? _ost.atl : 0;
      for (let n = 1; n <= cappedMaxFuture; n++) {
        const dateStr = _dzienPo(n);
        const trimp = planTRIMP[dateStr] || 0;   /* E1a PROGNOZA */
        ctl = ctl + (trimp - ctl) / 42;
        atl = atl + (trimp - atl) / 7;
        labels.push(dateStr.slice(5));
        ctlData.push(Math.round(ctl * 10) / 10);
        atlData.push(Math.round(atl * 10) / 10);
        tsbData.push(Math.round((ctl - atl) * 10) / 10);
        trimpData.push(null);
      }
    }

    /* Ile dni z zaplanowanym obciążeniem musi być między dziś a startem, żeby
       prognoza w ogóle miała się z czego wziąć. JEDEN wystarczy, bo próg ma
       odciąć liczenie z CZYSTEJ pustki, a nie oceniać jakość planu.
       ⚠️ ŚWIADOMIE NIE WIĘCEJ — decyzja należy do Filipa, a zmierzony stan
       (mediana 2 dni planu na kilkadziesiąt dni do startu) znaczy, że próg 3 albo
       5 wyciszyłby prognozę PRAKTYCZNIE WSZYSTKIM. To osobna rozmowa: czy taka
       prognoza ma sens przy planie pokrywającym 7% horyzontu. */
    const MIN_DNI_PLANU_DO_PROGNOZY = 1;

    /* ═ E1a: prognoza TSB na dzien najblizszego startu (element opcjonalny per widok) ═ */
    try {
      const tsbStartEl = document.getElementById(idPrefix + '-tsb-start');
      if (tsbStartEl) {
        const przyszle = (raceMarkers || []).filter(r => r.ms > today.getTime()).sort((a,b) => a.ms - b.ms);
        if (przyszle.length) {
          const r0 = przyszle[0];
          const rDate = new Date(r0.ms).toISOString().slice(0, 10);
          const idx = labels.indexOf(rDate.slice(5));
          const tsbR = (idx >= 0) ? tsbData[idx] : null;

          /* ⚠️ POKRYCIE PLANEM — bez tego prognoza liczyła się Z PUSTKI i mówiła
             to na głos jako diagnozę. Zgłoszenie Maćka 20.08.2026: „nie wiem skąd
             info że over rested, skoro nie ma planów w apce".

             MECHANIZM: dla dni przyszłych `planTRIMP[d] || 0`. Zero obciążenia
             znaczy, że ATL rozpada się w ~7 dni, CTL trzyma ~42, więc TSB = CTL−ATL
             ROŚNIE MECHANICZNIE aż przebije +25 i aplikacja ogłasza „over-rested —
             możesz tracić formę". To wynik arytmetyki, nie stanu zawodnika.

             ⚠️ TO NIE JEST PROBLEM SAMYCH ZAWODNIKÓW BEZ TRENERA. Zmierzone
             20.08.2026 na produkcji: najdłuższy plan w CAŁEJ bazie sięga 9 dni
             w przód, pozostałych szesnaście osób ma 2 dni, a nikt bez trenera nie
             ma ani jednego. Zawodnik z trenerem startujący za miesiąc ma dwa dni
             planu i ~30 dni ekstrapolacji z zera — czyli tę samą pustkę, tylko
             o dwa dni krótszą.

             ⚠️ ETYKIETA ZNIKA RAZEM Z LICZBĄ. „wg zaplanowanych treningów
             w kalendarzu" przy pustym kalendarzu kłamie podwójnie: sugeruje, że
             plan istnieje, i że prognoza z niego wynika. */
          let dniZPlanem = 0;
          for (const d in planTRIMP) {
            if (d > todayDateStr && d <= rDate && planTRIMP[d] > 0) dniZPlanem++;
          }

          if (dniZPlanem < MIN_DNI_PLANU_DO_PROGNOZY) {
            tsbStartEl.innerHTML = '<span style="color:rgba(255,255,255,0.55);">'
              + 'Brak zaplanowanych treningów. Prognoza policzy się, gdy pojawi się plan.</span>';
            tsbStartEl.style.display = 'block';
          } else if (tsbR != null) {
            const ocena = tsbR > 25 ? ['#eab308','bardzo wysoka: przy tak lekkim planie kondycja może spadać']
              : tsbR >= 5 ? ['#4ade80','wysoka: tak ma być przed startem']
              : tsbR >= -10 ? ['#e5e7eb','w rytmie']
              : ['#f87171','niska: plan przewiduje ciężki blok przed startem'];
            const dd = rDate.slice(8,10) + '.' + rDate.slice(5,7);
            tsbStartEl.innerHTML = '🎯 <span style="color:rgba(255,255,255,0.85);">Prognoza na start (' + dd + '):</span> '
              + '<strong style="color:' + ocena[0] + ';">forma ' + (tsbR > 0 ? '+' : '') + tsbR + '</strong>'
              + ' <span style="color:rgba(255,255,255,0.55);">· ' + ocena[1] + '</span>'
              + '<span style="display:block;font-size:9px;color:rgba(255,255,255,0.4);margin-top:2px;">wg zaplanowanych treningów w kalendarzu</span>';
            tsbStartEl.style.display = 'block';
          }
        }
      }
    } catch (e) {}

    // ── Update 3 kafelki premium (TSB + CTL + ATL) ──
    /* FORMA-DIAL-TODAY-FIX: petla siega +30 dni w przyszlosc (prognoza), wiec last element = przyszlosc
       (trimp=0 -> TSB sztucznie wysoki, dial zamrozony). Bierzemy indeks DZIS, nie ostatni. */
    let _todayIdx = labels.indexOf(todayDateStr.slice(5));
    if (_todayIdx < 0) _todayIdx = ctlData.length - 1;   /* fallback: gdyby nie znaleziono */
    const lastCtl = ctlData[_todayIdx] || 0;
    const lastAtl = atlData[_todayIdx] || 0;
    const lastTsb = tsbData[_todayIdx] || 0;
    window._formaLast = { ctl: lastCtl, atl: lastAtl, tsb: lastTsb };   /* E1c: most dla predyktora czasow */
    /* ⚠️ MOST DO EKRANU GŁÓWNEGO. Cytat renderuje się na „Dziś", forma liczy się
       tutaj — bez utrwalenia gotowość byłaby znana WYŁĄCZNIE po wejściu w FORMĘ
       i powrocie, czyli prawie nigdy. Zapis niesie DZIEŃ, bo czyta go bramka
       świeżości w `gotowoscDoCytatu` (patrz tam: max doba wstecz).
       localStorage, nie kolumna w bazie: to podpowiedź dla UI, nie dana
       o zawodniku — nie ma po co jej synchronizować ani wozić przez sieć. */
    /* blizna-548: zapis tylko z zakładki zawodnika (podgląd trenera liczy cudzą formę) i z identyfikatorem konta w polu k,
       żeby po zmianie konta na tym samym telefonie dało się go rozpoznać i usunąć (window.gotowoscWyczysc). */
    try {
      if (px === 'forma') localStorage.setItem('bm_gotowosc', JSON.stringify({
        g: Math.max(0, Math.min(100, Math.round(lastTsb + 50))),
        d: window._dzienWaw(new Date().toISOString()),
        k: athleteId,
      }));
    } catch (_) {}
    /* FORMA-PREMIUM-DIAL: orb gotowosci = TSB przeskalowany na 0-100 (clamp(TSB+50)) */
    try {
      const _dialVal = Math.max(0, Math.min(100, Math.round(lastTsb + 50)));
      const _numEl = document.getElementById(px + '-dial-num');
      const _arcEl = document.getElementById(px + '-dial-arc');
      const _haloEl = document.getElementById(px + '-dial-halo');
      const _badgeEl = document.getElementById(px + '-dial-badge');
      const _titleEl = document.getElementById(px + '-dial-title');
      const _subEl = document.getElementById(px + '-dial-sub');
      if (_numEl) _numEl.textContent = _dialVal;
      /* FORMA-BANER-LIVE: zasil zywy wynik w banerze hero (tylko px=forma) */
      if (px === 'forma') { var _bn = document.getElementById('forma-baner-num'); if (_bn) _bn.textContent = _dialVal; }
      let _col, _badge, _title, _sub;
      if (lastTsb >= 15) { _col = '#a074ec'; _badge = 'Wypoczety'; _title = 'Naladowany po brzegi.'; _sub = 'Cialo gotowe na wysilek - zaufaj planowi i sluchaj nog.'; }
      else if (lastTsb >= 5) { _col = '#3ad884'; _badge = 'Swiezy'; _title = 'Forma swieza.'; _sub = 'Dobry moment na mocniejszy akcent albo start.'; }
      else if (lastTsb >= -10) { _col = '#63a6f4'; _badge = 'Neutralnie'; _title = 'Trening idzie rowno.'; _sub = 'Obciazenie pod kontrola - kontynuuj plan.'; }
      else if (lastTsb >= -25) { _col = '#f4c04a'; _badge = 'Obciazenie'; _title = 'Nogi troche ciezkie.'; _sub = 'Wyrazne zmeczenie - pilnuj regeneracji.'; }
      else { _col = '#ff7a45'; _badge = 'Przeciazenie'; _title = 'Zmeczenie siedzi w nogach.'; _sub = 'Dzis nic mocnego - organizm potrzebuje odpoczynku.'; }
      if (_arcEl) { _arcEl.setAttribute('stroke', _col); _arcEl.style.strokeDashoffset = String(Math.round(339 * (1 - _dialVal / 100))); }
      if (_haloEl) _haloEl.style.background = 'radial-gradient(circle,' + _col + '55,transparent 64%)';
      if (_badgeEl) { _badgeEl.innerHTML = '<span style="width:6px;height:6px;border-radius:50%;background:' + _col + ';box-shadow:0 0 8px ' + _col + ';display:inline-block;"></span>' + _badge; _badgeEl.style.color = _col; }
      if (_titleEl) _titleEl.textContent = _title;
      if (_subEl) _subEl.textContent = _sub;
    } catch(_e) { console.warn('[forma-dial]', _e); }
    const animTiles = !!(options && options.animate);

    // TSB: status color + label + scale position
    const tsbValEl = document.getElementById(px + '-tsb-val');
    const tsbDotEl = document.getElementById(px + '-tsb-dot');
    const tsbLabelEl = document.getElementById(px + '-tsb-label');
    const tsbIndicatorEl = document.getElementById(px + '-tsb-indicator');
    if (tsbValEl) { if (animTiles) window.formaCountUp(tsbValEl, Math.round(lastTsb), true); else tsbValEl.textContent = (lastTsb >= 0 ? '+' : '') + Math.round(lastTsb); }

    let tsbColor, tsbLabelText;
    if (lastTsb >= 5 && lastTsb <= 15) { tsbColor = '#4ade80'; tsbLabelText = 'optimum'; }
    else if (lastTsb > 15) { tsbColor = '#fbbf24'; tsbLabelText = 'wypoczęty'; }
    else if (lastTsb >= -10) { tsbColor = '#60a5fa'; tsbLabelText = 'trening'; }
    else if (lastTsb >= -30) { tsbColor = '#fb923c'; tsbLabelText = 'obciążenie'; }
    else { tsbColor = '#f87171'; tsbLabelText = 'przeciążenie'; }

    if (tsbDotEl) { tsbDotEl.style.background = tsbColor; tsbDotEl.style.color = tsbColor; }
    /* SŁOWNIK FORMY (blizna-547): tam, gdzie strona ma js/forma-zdanie.mjs, nazwa stanu pochodzi z jego progów (zmęczony, w rytmie, wypoczęty) */
    if (window.BM_FORMA_ZDANIE) tsbLabelText = window.BM_FORMA_ZDANIE.NAZWY[window.BM_FORMA_ZDANIE.stanFormy(lastTsb)];
    if (tsbLabelEl) tsbLabelEl.textContent = tsbLabelText;
    if (tsbValEl) tsbValEl.style.color = tsbColor;

    // TSB position on scale -30 (0%) to +20 (100%), clamp
    const tsbPct = Math.max(0, Math.min(100, ((lastTsb + 30) / 50) * 100));
    if (tsbIndicatorEl) {
      tsbIndicatorEl.style.left = tsbPct + '%';
      tsbIndicatorEl.style.borderColor = tsbColor;
      tsbIndicatorEl.style.boxShadow = '0 0 6px ' + tsbColor + 'AA';
    }

    // Compute CTL/ATL trend vs 30d ago
    const todayIdx = ctlData.length - 1 - cappedMaxFuture;
    const idx30 = Math.max(0, todayIdx - 30);
    const ctl30dAgo = ctlData[idx30] || 0;
    const atl30dAgo = atlData[idx30] || 0;
    const ctlTrend = ctl30dAgo > 0 ? Math.round((lastCtl - ctl30dAgo) / ctl30dAgo * 100) : 0;
    const atlTrend = atl30dAgo > 0 ? Math.round((lastAtl - atl30dAgo) / atl30dAgo * 100) : 0;

    // CTL tile
    const ctlValEl = document.getElementById(px + '-ctl-val');
    const ctlArrowEl = document.getElementById(px + '-ctl-arrow');
    const ctlLabelEl = document.getElementById(px + '-ctl-label');
    const ctlFillEl = document.getElementById(px + '-ctl-fill');
    const ctlTrendEl = document.getElementById(px + '-ctl-trend');
    if (ctlValEl) { if (animTiles) window.formaCountUp(ctlValEl, Math.round(lastCtl), false); else ctlValEl.textContent = Math.round(lastCtl); }
    if (ctlArrowEl) {
      window.ikonyWTekscie(ctlArrowEl, ctlTrend > 2 ? '↗' : ctlTrend < -2 ? '↘' : '→');
      ctlArrowEl.style.color = ctlTrend > 2 ? '#4ade80' : ctlTrend < -2 ? '#f87171' : '#60a5fa';
    }
    if (ctlLabelEl) ctlLabelEl.textContent = ctlTrend > 5 ? 'rośnie' : ctlTrend < -5 ? 'spada' : 'bez zmian';
    if (ctlFillEl) {
      const ctlFillPct = 50 + Math.max(-50, Math.min(50, ctlTrend));
      ctlFillEl.style.width = ctlFillPct + '%';
    }
    if (ctlTrendEl) {
      // TREND-CZYTELNY: ekstremalne % myli (np. -99% = po prostu swiezy), wiec opis stanu zamiast liczby
      let ctlTxt;
      if (Math.abs(ctlTrend) > 55) ctlTxt = ctlTrend > 0 ? 'kondycja mocno rośnie' : 'kondycja niższa niż miesiąc temu';
      else if (Math.abs(ctlTrend) <= 3) ctlTxt = 'kondycja bez zmian';
      else ctlTxt = (ctlTrend > 0 ? '+' : '') + ctlTrend + '% w miesiąc';
      ctlTrendEl.textContent = ctlTxt;
    }

    // ATL tile
    const atlValEl = document.getElementById(px + '-atl-val');
    const atlArrowEl = document.getElementById(px + '-atl-arrow');
    const atlLabelEl = document.getElementById(px + '-atl-label');
    const atlFillEl = document.getElementById(px + '-atl-fill');
    const atlTrendEl = document.getElementById(px + '-atl-trend');
    if (atlValEl) { if (animTiles) window.formaCountUp(atlValEl, Math.round(lastAtl), false); else atlValEl.textContent = Math.round(lastAtl); }
    if (atlArrowEl) {
      window.ikonyWTekscie(atlArrowEl, atlTrend > 2 ? '↗' : atlTrend < -2 ? '↘' : '→');
      atlArrowEl.style.color = atlTrend > 2 ? '#f87171' : atlTrend < -2 ? '#4ade80' : '#60a5fa';
    }
    if (atlLabelEl) {
      atlLabelEl.textContent = lastAtl > lastCtl * 1.2 ? 'wysokie' : lastAtl < lastCtl * 0.7 ? 'niskie' : 'typowe';
    }
    if (atlFillEl) {
      const ratio = lastCtl > 0 ? Math.min(100, (lastAtl / lastCtl) * 70) : 50;
      atlFillEl.style.width = ratio + '%';
    }
    if (atlTrendEl) {
      // TREND-CZYTELNY: ATL -99% NIE znaczy problem, znaczy "swiezy". Opis zamiast strasznej liczby.
      let atlTxt;
      if (Math.abs(atlTrend) > 55) atlTxt = atlTrend > 0 ? 'dużo większe zmęczenie' : 'dużo mniejsze zmęczenie niż miesiąc temu';
      else if (Math.abs(atlTrend) <= 3) atlTxt = 'zmęczenie bez zmian';
      else atlTxt = (atlTrend > 0 ? '+' : '') + atlTrend + '% w miesiąc';
      atlTrendEl.textContent = atlTxt;
    }

    // Strefa interpretacji
    const zoneEl = document.getElementById(px + '-zone');
    if (zoneEl) {
      let zoneText, zoneColor;
      if ((logs || []).length < 5) {
        zoneText = 'ℹ️ Za mało danych — loguj więcej treningów, by zobaczyć formę';
        zoneColor = 'rgba(255,255,255,0.7)';
      } else if (lastTsb >= 15) { zoneText = '⚠️ Bardzo wypoczęty — możliwy spadek formy bez treningu'; zoneColor = '#fbbf24'; }
      else if (lastTsb >= 5) { zoneText = '🟢 Wypoczęty — gotowy do startów lub mocnych treningów'; zoneColor = '#4ade80'; }
      else if (lastTsb >= -10) { zoneText = '🔵 Trening neutralny — kontynuuj plan'; zoneColor = '#60a5fa'; }
      else if (lastTsb >= -30) { zoneText = '🟠 Wyraźne obciążenie — uważaj na regenerację'; zoneColor = '#fb923c'; }
      else { zoneText = '🔴 Przeciążenie — ryzyko kontuzji, odpocznij'; zoneColor = '#f87171'; }
      zoneEl.textContent = zoneText;
      zoneEl.style.color = zoneColor;
      zoneEl.style.background = zoneColor.startsWith('rgba') ? 'rgba(255,255,255,0.04)' : `${zoneColor}14`;
      zoneEl.style.borderColor = zoneColor.startsWith('rgba') ? 'rgba(255,255,255,0.1)' : `${zoneColor}40`;
    }

    // ── Storytelling header ──
    // ctl30dAgo + todayIdx + idx30 obliczone wcześniej w 3-tile block (CTL trend)
    if (typeof window.formaStory === 'function') {
      const story = window.formaStory(logs || [], raceMarkers, lastCtl, lastAtl, lastTsb, ctl30dAgo);
      const storyContainer = document.getElementById(px + '-story');
      const iconEl = document.getElementById(px + '-story-icon');
      const headlineEl = document.getElementById(px + '-story-headline');
      const sublineEl = document.getElementById(px + '-story-subline');
      const recWrapEl = document.getElementById(px + '-story-rec-wrap');
      const recEl = document.getElementById(px + '-story-rec');
      const bgEl = document.getElementById(px + '-story-bg');

      // Helper: hex → rgb csv dla dynamic radial gradient
      const hexToRgb = (hex) => {
        const h = (hex || '').replace('#', '');
        if (h.length !== 6) return '232,86,30';
        return parseInt(h.substr(0,2), 16) + ',' + parseInt(h.substr(2,2), 16) + ',' + parseInt(h.substr(4,2), 16);
      };

      if (iconEl) iconEl.textContent = story.icon || '📊';
      if (headlineEl) {
        headlineEl.textContent = story.headline;
        headlineEl.style.color = '#fff';  // premium: headline zawsze biały, kolor poprzez ikonę i bg
      }
      if (sublineEl) sublineEl.textContent = story.subline;

      if (recWrapEl && recEl) {
        if (story.recommendation) {
          recEl.textContent = story.recommendation;
          recWrapEl.style.display = 'block';
          recWrapEl.style.borderLeftColor = story.color || '#e8561e';
          const recLabel = recWrapEl.querySelector('div:first-child');
          if (recLabel) recLabel.style.color = story.color || '#e8561e';
        } else {
          recWrapEl.style.display = 'none';
        }
      }

      // Dynamic radial gradient bg (2 punkty emanujące kolorem rule)
      if (bgEl && story.color) {
        const c = story.color.startsWith('rgba') ? '232,86,30' : hexToRgb(story.color);
        bgEl.style.background =
          'radial-gradient(circle at 30% 20%, rgba(' + c + ',0.18) 0%, transparent 50%), ' +
          'radial-gradient(circle at 70% 80%, rgba(' + c + ',0.12) 0%, transparent 50%)';
      }

      // Fade animation na re-render
      if (storyContainer) {
        storyContainer.classList.remove('story-update');
        void storyContainer.offsetWidth; // force reflow
        storyContainer.classList.add('story-update');
      }
    }

    // Build annotations: Dziś + "Tu jesteś" (Strava-pure — race markers w osobnym DIV pod chartem)
    const annotations = {
      // Linia "Dziś"
      today: {
        type: 'line',
        xMin: todayDateStr.slice(5),
        xMax: todayDateStr.slice(5),
        borderColor: 'rgba(255,255,255,0.4)',
        borderWidth: 1.5,
        borderDash: [2, 3],
        label: {
          display: true,
          content: 'Dziś',
          position: 'end',
          backgroundColor: 'rgba(255,255,255,0.15)',
          color: 'rgba(255,255,255,0.85)',
          font: { size: 9, family: 'DM Sans' },
          padding: { top: 3, bottom: 3, left: 6, right: 6 },
          borderRadius: 4,
          yAdjust: -8,
        }
      },
      // MARKER "Tu jesteś" — duża kropka na końcu TSB linii z kolorem per strefa
      you_are_here: {
        type: 'point',
        xValue: todayDateStr.slice(5),
        yValue: lastTsb,
        backgroundColor: lastTsb >= 5 && lastTsb <= 15 ? '#4ade80' : lastTsb > 15 ? '#fbbf24' : lastTsb >= -10 ? '#60a5fa' : lastTsb >= -30 ? '#fb923c' : '#f87171',
        borderColor: '#fff',
        borderWidth: 3,
        radius: 8,
        drawTime: 'afterDatasetsDraw',
        label: {
          display: true,
          content: 'Tu jesteś',
          position: 'top',
          backgroundColor: 'rgba(20,15,30,0.9)',
          color: '#fff',
          font: { size: 9, family: 'DM Sans', weight: 'bold' },
          padding: { top: 3, bottom: 3, left: 7, right: 7 },
          borderRadius: 5,
          yAdjust: -20,
        }
      },
    };

    /* blizna-557 (Filip 9.12): PROGNOZA NA WYKRESIE. Dni po dziś liczą się z planu, a dzień bez wpisu w planie to zero obciążenia. Dopóki plan trwa,
       zero znaczy dzień wolny; PO ostatnim wpisie planu zero znaczy tylko „nie wiemy”, a linia ciągła rysowała je jak plan i kondycja „według planu”
       spadała tygodniami (plan na kilka dni, horyzont do startu za miesiąc). Liczby zostają te same; zmienia się rysunek:
       linia ciągła sięga do ostatniego dnia z wpisem w planie, dalej jest przerywana („jeśli potem nie będziesz trenować”).
       Bez planu po dziś ciągłej części w przyszłości nie ma wcale. Ogon 14 dni za horyzontem liczony tak jak dotąd (zero obciążenia), z datami warszawskimi.
       Liczone tu (poza blokiem wykresu), bo znaczniki startów i słupki dzienne muszą trafiać w te same kolumny. */
    const OGON_DNI = 14;
    const _planDo = Object.keys(planTRIMP).filter((d) => d > todayDateStr && d <= _dzienPo(cappedMaxFuture) && !isNaN(new Date(d + 'T12:00:00Z'))).sort().pop() || null;   /* tylko prawdziwe daty po dziś, w horyzoncie */
    const _dniPlanu = _planDo ? Math.max(0, Math.min(cappedMaxFuture, Math.round((new Date(_planDo + 'T12:00:00Z') - new Date(todayDateStr + 'T12:00:00Z')) / 864e5))) : 0;
    const _koniecPlanu = labels.length - 1 - cappedMaxFuture + _dniPlanu;   /* kolumna ostatniego dnia z planem; bez planu to kolumna „dziś” */
    const projection = { labels: [], ctlData: [], atlData: [], tsbData: [] };
    {
      let ctl = ctlData[ctlData.length - 1] || 0, atl = atlData[atlData.length - 1] || 0;
      for (let n = 1; n <= OGON_DNI; n++) {
        ctl = ctl - ctl / 42; atl = atl - atl / 7;
        projection.labels.push(_dzienPo(cappedMaxFuture + n).slice(5));
        projection.ctlData.push(Math.round(ctl * 10) / 10); projection.atlData.push(Math.round(atl * 10) / 10); projection.tsbData.push(Math.round((ctl - atl) * 10) / 10);
      }
    }
    const extendedLabels = labels.concat(projection.labels);
    const padNullsToProj = (arr) => arr.concat(new Array(OGON_DNI).fill(null));
    const doPlanu = (arr) => arr.map((v, i) => (i > _koniecPlanu ? null : v));                      /* linia ciągła: historia i dni planu */
    const odPlanu = (arr, ogon) => arr.map((v, i) => (i < _koniecPlanu ? null : v)).concat(ogon);   /* przerywana: od ostatniego dnia planu (wspólny punkt) do końca */
    /* blizna-552: linie zaczynają się w pierwszym dniu z treningiem w oknie. Dni przed nim formaSeria liczy od zera (zasiew wchodzi
       dopiero w dniu początku bloku), więc wykres rysował skok kondycji od zera. Liczby i wzór bez zmian: to tylko początek rysunku. */
    const _pierwszyDzien = trimpData.findIndex((t) => t > 0);
    const odPierwszego = (arr) => (_pierwszyDzien > 0 ? arr.map((v, i) => (i < _pierwszyDzien ? null : v)) : arr);

    // Render race markers POD chartem w osobnym DIV (Strava-style) — szuka #PREFIX-races
    const racesContainerEl = document.getElementById(px + '-races');
    if (racesContainerEl) {
      if (!raceMarkers || raceMarkers.length === 0) {
        racesContainerEl.innerHTML = '';
        racesContainerEl.style.display = 'none';
      } else {
        const escHtml = window.escapeHtml || (s => String(s).replace(/[<>"&]/g, c => ({'<':'&lt;','>':'&gt;','"':'&quot;','&':'&amp;'})[c]));
        const labelToIdx = {};
        labels.forEach((lbl, i) => { labelToIdx[lbl] = i; });

        const markers = raceMarkers.map(race => {
          const raceLabelDate = race.date.slice(5);
          const idx = labelToIdx[raceLabelDate];
          if (idx === undefined) return null;
          const pctX = (idx / (extendedLabels.length - 1)) * 100;
          return {
            pctX: pctX,
            name: race.name,
            date: race.date,
            daysFromNow: Math.round((new Date(race.date).getTime() - Date.now()) / 86400000)
          };
        }).filter(m => m !== null);

        if (markers.length === 0) {
          racesContainerEl.innerHTML = '';
          racesContainerEl.style.display = 'none';
        } else {
          racesContainerEl.style.display = 'block';
          racesContainerEl.innerHTML = '<div style="position:relative;height:28px;margin-top:4px;">' +
            markers.map(m => {
              const safeName = escHtml(m.name);
              const daysLabel = m.daysFromNow >= 0 ? ('za ' + m.daysFromNow + ' dni') : (Math.abs(m.daysFromNow) + ' dni temu');
              return '<div style="position:absolute;left:' + m.pctX.toFixed(2) + '%;top:0;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:2px;">' +
                '<div style="font-size:14px;line-height:1;">🏁</div>' +
                '<div title="' + safeName + ' (' + daysLabel + ')" style="font-size:8px;font-family:DM Sans,sans-serif;color:#e8561e;letter-spacing:0.05em;white-space:nowrap;background:rgba(232,86,30,0.12);padding:1px 5px;border-radius:3px;border:1px solid rgba(232,86,30,0.3);max-width:80px;overflow:hidden;text-overflow:ellipsis;">' + safeName + '</div>' +
              '</div>';
            }).join('') +
          '</div>';
        }
      }
    }

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    /* blizna-556: etykiety dni są kluczami MM-DD (linia „Dziś”, znaczniki startów); na osi i w dymku pokazujemy je jako DD.MM */
    const _ddmm = (l) => { const m = /^(\d{1,2})-(\d{2})$/.exec(String(l)); return m ? m[2] + '.' + (m[1].length < 2 ? '0' : '') + m[1] : String(l); };
    const _tytulDymka = (items) => (items && items.length ? _ddmm(items[0].label) : '');

    // v4: TRIMP bars w osobnym mini-chart canvasie POD głównym chartem — szuka #PREFIX-trimp-bars
    const trimpBarsEl = document.getElementById(px + '-trimp-bars');
    if (trimpBarsEl && _jestWykres) {
      const trimpCtx = trimpBarsEl.getContext('2d');
      const trimpChartKey = '_formaTrimpChart_' + px;
      if (window[trimpChartKey]) window[trimpChartKey].destroy();
      window[trimpChartKey] = new Chart(trimpCtx, {
        type: 'bar',
        data: {
          labels: extendedLabels,
          datasets: [{
            label: 'obciążenie dnia',
            data: padNullsToProj(trimpData),
            backgroundColor: 'rgba(255,255,255,0.15)',
            borderColor: 'rgba(255,255,255,0.25)',
            borderWidth: 0,
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: reduce ? false : { duration: 800, easing: 'easeOutQuart' },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: 'rgba(20,15,30,0.95)',
              borderColor: 'rgba(255,255,255,0.1)',
              borderWidth: 1,
              padding: 8,
              titleFont: { family: 'DM Sans', size: 10 },
              bodyFont: { family: 'DM Sans', size: 11 },
              callbacks: { title: _tytulDymka }
            }
          },
          scales: {
            x: { display: false, grid: { display: false } },
            y: {
              position: 'left',
              ticks: { color: 'rgba(255,255,255,0.6)', font: { size: 10, weight: '500' }, maxTicksLimit: 3 },
              grid: { color: 'rgba(255,255,255,0.03)' },
              beginAtZero: true
            }
          }
        }
      });
    }

    // Render Chart — per-prefix instance żeby zawodnik i trener panel mogły coexist
    const chartEl = document.getElementById(px + '-chart');
    if (chartEl && _jestWykres) {
      const ctx = chartEl.getContext('2d');
      const chartKey = '_formaChart_' + px;
      if (window[chartKey]) window[chartKey].destroy();
      window[chartKey] = new Chart(ctx, {
        type: 'line',
        data: {
          labels: extendedLabels,
          datasets: [
            // CTL — GŁÓWNA linia (forma długa = progres sezonu): gruba (3px), wypełniona = ciężar wizualny.
            // order:3 → rysowana ZA liniami pomocniczymi, niebieski fill NIE przemywa TSB/ATL; dominuje grubością.
            vm.ctl && { label: 'kondycja', data: padNullsToProj(doPlanu(odPierwszego(ctlData))), borderColor: '#63a6f4', backgroundColor: 'transparent', tension: 0.35, pointRadius: 0, borderWidth: 2, fill: false, yAxisID: 'y', order: 3 }  /* WYKRES-PROTOTYP: CTL tlo cienkie */,
            // TSB — pomocnicza (cienka), krystaliczna na wierzchu (order:0). Fill tylko w trybie TSB-solo (graceful fallback dawnego widoku).
            vm.tsb && { label: 'forma', data: padNullsToProj(doPlanu(odPierwszego(tsbData))), borderColor: '#f4c04a', backgroundColor: 'rgba(244,192,74,0.14)', tension: 0.35, pointRadius: 0, borderWidth: 2.6, fill: true, yAxisID: 'y', order: 0 }  /* WYKRES-PROTOTYP: TSB zolty bohater + fill */,
            // ATL — pomocnicza (cienka)
            vm.atl && { label: 'zmęczenie', data: padNullsToProj(doPlanu(odPierwszego(atlData))), borderColor: '#ff5a1f', backgroundColor: 'transparent', tension: 0.35, pointRadius: 0, borderWidth: 2, yAxisID: 'y', order: 1 }  /* WYKRES-PROTOTYP: ATL pomaranczowy tlo */,
            // Projection (dashed) — hidden z legend filter
            vm.ctl && { label: 'kondycja (prognoza)', data: odPlanu(ctlData, projection.ctlData), borderColor: 'rgba(99,166,244,0.5)', backgroundColor: 'transparent', tension: 0.3, pointRadius: 0, borderWidth: 1.5, borderDash: [5,5], yAxisID: 'y', order: 5 },
            vm.atl && { label: 'zmęczenie (prognoza)', data: odPlanu(atlData, projection.atlData), borderColor: 'rgba(255,90,31,0.5)', backgroundColor: 'transparent', tension: 0.3, pointRadius: 0, borderWidth: 1.5, borderDash: [5,5], yAxisID: 'y', order: 5 },
            vm.tsb && { label: 'forma (prognoza)', data: odPlanu(tsbData, projection.tsbData), borderColor: 'rgba(244,192,74,0.5)', backgroundColor: 'transparent', tension: 0.3, pointRadius: 0, borderWidth: 1.5, borderDash: [5,5], yAxisID: 'y', order: 5 },
          ].filter(Boolean)
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: reduce ? false : { duration: 1200, easing: 'easeOutQuart' },
          interaction: { mode: 'index', intersect: false },
          plugins: {
            zoom: {
              pan: { enabled: false },   // S3-fix: wyłączony poziomy drag-pan → nie koliduje z nav-swipe (pinch-zoom niżej zostaje)
              zoom: {
                wheel: { enabled: true, speed: 0.1 },
                pinch: { enabled: true },
                mode: 'x'
              },
              limits: { x: { minRange: 7 } }
            },
            legend: {
              display: !document.getElementById(px + '-toggles'),   /* blizna-556: przełączniki nad wykresem zastępują legendę */
              labels: {
                color: 'rgba(255,255,255,0.7)',
                font: { size: 10, family: 'DM Sans' },
                boxWidth: 10,
                padding: 12,
                filter: (item) => !item.text.includes('(prognoza)')
              },
              position: 'bottom',
            },
            tooltip: { backgroundColor: 'rgba(20,15,30,0.95)', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 10, titleFont: { family: 'DM Sans', size: 11 }, bodyFont: { family: 'DM Sans', size: 12 }, callbacks: { title: _tytulDymka } },
            annotation: { annotations: annotations }
          },
          scales: {
            x: {
              ticks: { color: 'rgba(255,255,255,0.6)', font: { size: 10 }, maxRotation: 0, autoSkipPadding: 20, callback: function (v) { return _ddmm(this.getLabelForValue(v)); } },
              grid: { display: false }
            },
            y: {
              position: 'left',
              ticks: { color: 'rgba(255,255,255,0.75)', font: { size: 12, weight: '500' } },
              grid: { color: 'rgba(255,255,255,0.04)' }
            }
          }
        }
      });

      // v5.2: Reset zoom button (Strava-style) — pojawia się gdy user zoomował
      let resetBtnEl = document.getElementById(px + '-reset-zoom');
      if (!resetBtnEl) {
        const chartParent = chartEl.parentElement;
        if (chartParent) {
          chartParent.style.position = 'relative';
          const btn = document.createElement('button');
          btn.id = px + '-reset-zoom';
          btn.textContent = '⟲ Cały zakres';
          btn.style.cssText = 'position:absolute;top:8px;right:8px;background:rgba(0,0,0,0.5);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.2);color:#fff;padding:4px 10px;font-family:DM Sans,sans-serif;font-size:9px;letter-spacing:0.1em;border-radius:6px;cursor:pointer;opacity:0;transition:opacity 0.2s;pointer-events:none;z-index:5;';
          btn.onclick = function() {
            if (window[chartKey] && typeof window[chartKey].resetZoom === 'function') {
              window[chartKey].resetZoom();
              btn.style.opacity = '0';
              btn.style.pointerEvents = 'none';
            }
          };
          chartParent.appendChild(btn);
          resetBtnEl = btn;
        }
      }
      // Re-attach onZoom/onPan callbacks na każdy render (poprzedni chart instance był destroyed)
      if (resetBtnEl && window[chartKey] && window[chartKey].options && window[chartKey].options.plugins && window[chartKey].options.plugins.zoom) {
        const showBtn = function() { resetBtnEl.style.opacity = '1'; resetBtnEl.style.pointerEvents = 'auto'; };
        window[chartKey].options.plugins.zoom.zoom.onZoom = showBtn;
        window[chartKey].options.plugins.zoom.pan.onPan = showBtn;
      }
    }

    // 2 dodatkowe sekcje — pass prefix
    const _tygodnie = window._renderFormaWeekly(logs || [], px, undefined, !!(options && options.animate));
    window._renderFormaTypes(logs || [], px, !!(options && options.animate));
    window._renderFormaHeatmap(logs || [], px, weightKg, undefined, !!(options && options.animate), athleteId);
    window._renderFormaKcalWeekly(logs || [], px, weightKg, undefined, !!(options && options.animate), wagaNieudostepniona);
    const _hrZ = window.renderFormaHrZones ? window.renderFormaHrZones(athleteId, px, { isCoach: px === 'pfo' }) : null;   // agregat stref HR (async, non-blocking; authz owner+coach server-side)
    if (window._renderFormaWatchActs) window._renderFormaWatchActs(logs || [], px, athleteId);
    if (window._renderFormaEfTrend) window._renderFormaEfTrend(logs || [], px);   /* E2-K4 */
    const _wel = window._renderFormaWellness ? window._renderFormaWellness(athleteId, px) : null;   /* E3-K5 (async, fire&forget) */   // ⌚ lista treningów z zegarka → drill-down dnia
    /* FORMA-B (blizna-543): wynik dla zakładki (wiersze z gotową liczbą, próg danych, stan bez wykresu). Panel trenera go nie czyta. */
    const _bezCzasu = (logs || []).filter((l) => !(window.formaDurationToMin(l.duration) > 0) && String(l.training_type || '').toLowerCase().trim() !== 'odpoczynek');
    return {
      ctl: lastCtl, atl: lastAtl, tsb: lastTsb, ctl30: ctl30dAgo,
      ctlStart: ctlData[Math.max(0, _pierwszyDzien)] || 0,   /* blizna-556: kondycja w pierwszym dniu wykresu (początek okna 90 dni albo pierwszy trening w oknie) */
      logow: (logs || []).length,
      bezCzasu: _bezCzasu.length,
      bezCzasuId: _bezCzasu.length ? (_bezCzasu[_bezCzasu.length - 1].id || null) : null,
      wykres: _jestWykres,
      tygodnie: _tygodnie || [],
      zegarek: Promise.allSettled([_hrZ, _wel]),
      startyOpis: _startyOpis,
      planDo: _planDo,   /* blizna-557: ostatni dzień z wpisem w planie (RRRR-MM-DD) albo null; do tego dnia sięga linia ciągła */
      planDni: Object.keys(planTRIMP).length,   /* blizna-552: podpis prognozy na wykresie (według planu albo bez treningów) */
      starty: _datyStartow,
    };
  };

  // ⌚ Ostatnie treningi z zegarka — lista → drill-down dnia (wykresy per-activity).
  // Wzorzec prefiksów jak reszta Formy: 'forma' (zawodnik) / 'pfo' (trener).
  window._renderFormaWatchActs = function(logs, idPrefix, athleteId) {
    const px = idPrefix || 'forma';
    const el = document.getElementById(px + '-watch-acts');
    if (!el) return;
    const acts = (logs || [])
      .filter(l => l && l.source === 'intervals' && l.external_id && l.logged_at)
      .sort((a, b) => String(b.logged_at).localeCompare(String(a.logged_at)))
      .slice(0, 5);
    if (!acts.length) { el.style.display = 'none'; el.innerHTML = ''; return; }
    const esc = window.escapeHtml || (s => String(s));
    const rows = acts.map(l => {
      const dateStr = String(l.logged_at).split('T')[0];
      const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);   // bez walidacji: wiersz bez kliku (XSS-dyscyplina)
      const d = new Date(l.logged_at);
      const label = isNaN(d.getTime()) ? esc(dateStr) : d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
      const bits = [
        l.training_type ? esc(l.training_type) : null,
        l.distance_km ? parseFloat(l.distance_km).toFixed(1).replace('.', ',') + ' km' : null,
        l.pace ? esc(String(l.pace)) + '/km' : null,
        l.heart_rate ? '♥ ' + esc(String(l.heart_rate)) : null
      ].filter(Boolean).join(' · ');
      const navUrl = (px === 'pfo' && athleteId)
        ? 'kalendarz.html?role=coach&athlete=' + athleteId + '&openDay=' + dateStr
        : 'kalendarz.html?role=athlete&openDay=' + dateStr;   // 23.11 (blizna-340): bez roli konto trener+zawodnik lądowało w kalendarzu trenera
      const clickAttr = dateOk ? ' onclick="location.href=\'' + navUrl + '\'" style="cursor:pointer;' : ' style="cursor:default;';
      return '<div' + clickAttr + 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 2px;border-bottom:1px solid rgba(255,255,255,0.05);">'
        + '<div style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:#fff;">' + bits + '</div>'
        + '<div style="display:flex;align-items:center;gap:8px;flex-shrink:0;"><span style="font-size:9px;color:rgba(255,255,255,0.45);font-family:\'DM Sans\',sans-serif;">' + label + '</span><span style="color:var(--accent);font-size:12px;">→</span></div>'
        + '</div>';
    }).join('');
    el.innerHTML =
      '<div style="display:flex;align-items:center;gap:8px;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#fff;font-family:\'DM Sans\',sans-serif;font-weight:700;margin-bottom:6px;">⌚ Treningi z zegarka</div>'
      + rows
      + '<div style="text-align:center;margin-top:8px;font-size:9px;color:rgba(255,255,255,0.4);font-family:\'DM Sans\',sans-serif;letter-spacing:0.03em;">dotknij, żeby zobaczyć wykresy</div>';
    el.style.display = 'block';
  };

  // Weekly bars renderer — parametryzowany prefix
  /* blizna-559 (Filip 9.12, telefon): dymek słupka po KRÓTKIM dotknięciu. Wcześniej dymek pokazywał pointerdown, a chował pointerout, który przy palcu
     przychodzi zaraz po jego podniesieniu: dymek było widać tylko, dopóki palec leżał na słupku, i otwierał się też przy przewijaniu strony.
     Teraz: dotknięcie (palec w dół i w górę bez ruchu ponad 10 px) pokazuje dymek i obrys słupka; zostają do dotknięcia innego słupka albo miejsca
     poza wykresem; drugie dotknięcie tego samego słupka chowa. Liczy się cała kolumna od góry do dołu, przerwy między kolumnami należą do bliższej.
     Najechanie myszą działa jak dotąd. Wspólne dla „Obciążenia tygodnia” i „Kalorii”. */
  window._formaDotykSlupkow = function(el, pokaz, schowaj) {
    const RUCH = 10; let start = null, wybrany = null;
    const obrys = (k, jest) => { const s = k && k.querySelector && k.querySelector('.fwb-bar'); if (s) { s.style.outline = jest ? '2px solid rgba(255,255,255,0.85)' : ''; s.style.outlineOffset = jest ? '1px' : ''; } };
    const kolumna = (x) => { let naj = null, odl = Infinity;
      Array.from(el.querySelectorAll('.fwb-bar-wrap')).forEach((k) => { const r = k.getBoundingClientRect(), d = x < r.left ? r.left - x : (x > r.right ? x - r.right : 0); if (d < odl) { odl = d; naj = k; } });
      return naj; };
    const zaznacz = (k) => { obrys(wybrany, false); wybrany = k; if (k) { obrys(k, true); pokaz(k); } else schowaj(); };
    const ruszyl = (s, e) => Math.abs(e.clientX - s.x) > RUCH || Math.abs(e.clientY - s.y) > RUCH;
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || wybrany) return; const w = e.target && e.target.closest && e.target.closest('.fwb-bar-wrap'); if (w) pokaz(w); });
    el.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse' || wybrany) return; if (!e.relatedTarget || !el.contains(e.relatedTarget)) schowaj(); });
    el.addEventListener('pointerdown', e => { start = { id: e.pointerId, x: e.clientX, y: e.clientY, ruch: false }; });
    el.addEventListener('pointermove', e => { if (start && e.pointerId === start.id && ruszyl(start, e)) start.ruch = true; });
    el.addEventListener('pointercancel', () => { start = null; });   /* przeglądarka przejęła gest: przewijanie strony */
    el.addEventListener('pointerup', e => {
      const s = start; start = null; if (!s || e.pointerId !== s.id || s.ruch || ruszyl(s, e)) return;
      const k = kolumna(e.clientX), tenSam = k && k === wybrany && el.contains(k);   /* po przerysowaniu wykresu dawny słupek nie jest już w wykresie */
      zaznacz(tenSam ? null : k);
    });
    document.addEventListener('pointerdown', e => { if (!el.contains(e.target)) zaznacz(null); });
  };

  window._renderFormaWeekly = function(logs, idPrefix, globalMax, animate) {
    const px = idPrefix || 'forma';
    const el = document.getElementById(px + '-weekly-bars');
    if (!el) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doAnim = !!animate && !reduce;
    const esc = window.escapeHtml || (s => String(s));
    const MON = ['sty','lut','mar','kwi','maj','cze','lip','sie','wrz','paź','lis','gru'];

    /* blizna-553: tydzień warszawski (jak kilometry z bazy), nie zegar urządzenia. Dzień wpisu = dzień warszawski chwili zapisu,
       poniedziałek liczony od warszawskiego „dziś”. Ostatni kubełek to tydzień w toku (wToku), więc nie nadaje się do oceny. */
    const buckets = [];
    const _dzisPol = new Date(window.formaKluczDaty(new Date()) + 'T12:00:00Z');
    const _odPon = (_dzisPol.getUTCDay() + 6) % 7;
    const _dzienWpisu = (l) => { const d = new Date(l && l.logged_at); return isNaN(d.getTime()) ? String((l && l.logged_at) || '').split('T')[0] : window.formaKluczDaty(d); };
    const _dni = logs.map(_dzienWpisu);
    const _dw = (n) => (n < 10 ? '0' : '') + n;
    for (let i = 7; i >= 0; i--) {
      const pon = new Date(_dzisPol.getTime() - (_odPon + i * 7) * 864e5), nd = new Date(pon.getTime() + 6 * 864e5);
      const odK = pon.toISOString().slice(0, 10), doK = nd.toISOString().slice(0, 10);
      const weekLogs = logs.filter((l, j) => _dni[j] >= odK && _dni[j] <= doK);

      const trimp = Math.round(weekLogs.reduce((sum, log) => sum + window.formaTRIMP(log), 0));
      /* E1b MONOTONIA+STRAIN (Foster): mono = srednia dzienna / odch.std (7 dni, dni wolne = 0);
         strain = TRIMP tygodnia x mono. Wysoka mono = ta sama harowka codziennie = ryzyko. */
      const dzienne = new Array(7).fill(0);
      logs.forEach((log, j) => {
        const di = Math.round((new Date(_dni[j] + 'T12:00:00Z') - pon) / 864e5);
        if (di >= 0 && di < 7) dzienne[di] += window.formaTRIMP(log);
      });
      const srD = dzienne.reduce((a, b) => a + b, 0) / 7;
      const sdD = Math.sqrt(dzienne.reduce((a, b) => a + (b - srD) * (b - srD), 0) / 7);
      const mono = (srD <= 0) ? 0 : (sdD > 0 ? Math.min(srD / sdD, 4) : 4);
      const strain = Math.round(trimp * mono);
      const lbl = _dw(pon.getUTCDate()) + '.' + _dw(pon.getUTCMonth() + 1);
      const m1 = MON[pon.getUTCMonth()], m2 = MON[nd.getUTCMonth()];
      const range = (m1 === m2) ? (pon.getUTCDate() + '–' + nd.getUTCDate() + ' ' + m1)
                                : (pon.getUTCDate() + ' ' + m1 + '–' + nd.getUTCDate() + ' ' + m2);
      buckets.push({ trimp, lbl, range, count: weekLogs.length, mono, strain, od: odK, wToku: i === 0 });
    }

    const localMax = Math.max(...buckets.map(b => b.trimp), 1);
    const max = (globalMax && globalMax > 0) ? globalMax : localMax;
    const curIdx = buckets.length - 1;

    el.style.position = 'relative';  // kontener dla absolutnego tooltipa
    el.innerHTML = buckets.map((b, i) => {
      const h = Math.max((b.trimp / max) * 100, 2);
      const isCur = i === curIdx;
      /* blizna-556: wyróżniony jest ostatni PEŁNY tydzień (o nim mówi zdanie nad słupkami), nie rekord i nie tydzień w toku */
      const isPelny = i === curIdx - 1;
      const grad = isPelny ? 'linear-gradient(180deg,#ff7a3d,#ffb27a)' : (isCur ? 'rgba(232,86,30,0.3)' : 'rgba(232,86,30,0.55)');
      const glow = isPelny ? 'box-shadow:0 0 10px rgba(255,122,61,0.45);' : '';
      const barTrans = doAnim ? 'transition:height 0.55s cubic-bezier(0.215,0.61,0.355,1);transition-delay:' + (i * 45) + 'ms;' : '';
      const valTrans = doAnim ? 'transition:opacity 0.3s ease;transition-delay:' + (i * 45 + 480) + 'ms;' : '';
      return '<div class="fwb-bar-wrap" data-week="' + esc(b.range) + '" data-trimp="' + b.trimp + '" data-count="' + b.count + '"' + (b.wToku ? ' data-toku="1"' : '') + (isPelny ? ' data-pelny="1"' : '') + ' style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end;cursor:pointer;">'
        + '<div class="fwb-val" style="font-size:9px;color:rgba(255,255,255,0.6);font-family:DM Sans,sans-serif;opacity:' + (doAnim ? 0 : 1) + ';' + valTrans + '">' + (b.trimp || '') + '</div>'
        + '<div class="fwb-bar" style="width:100%;background:' + grad + ';border-radius:4px 4px 0 0;height:' + (doAnim ? 0 : h) + '%;min-height:2px;' + glow + barTrans + '"></div>'
        + '<div class="fwb-lbl" style="font-size:' + (isCur ? '8' : '9') + 'px;color:rgba(255,255,255,' + (isPelny ? '0.9' : isCur ? '0.6' : '0.4') + ');font-family:DM Sans,sans-serif;white-space:nowrap;">' + (isCur ? 'w toku' : b.lbl) + '</div>'   /* blizna-553: bieżący tydzień podpisany, nie oznaczony kropką */
        + '</div>';
    }).join('')
    + '<div class="fwb-tip" style="position:absolute;bottom:calc(100% + 8px);left:0;transform:translateX(-50%);pointer-events:none;opacity:0;transition:opacity 0.15s ease;background:rgba(20,15,30,0.96);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:7px 10px;font-family:\'DM Sans\',sans-serif;font-size:10px;color:#fff;white-space:nowrap;z-index:5;box-shadow:0 6px 20px rgba(0,0,0,0.45);"></div>';

    // Draw-on-load: flip do docelowych wysokości po 1 klatce (CSS transition + stagger robią resztę)
    if (doAnim) requestAnimationFrame(() => {
      const bars = el.querySelectorAll('.fwb-bar'), vals = el.querySelectorAll('.fwb-val');
      buckets.forEach((b, i) => {
        if (bars[i]) bars[i].style.height = Math.max((b.trimp / max) * 100, 2) + '%';
        if (vals[i]) vals[i].style.opacity = '1';
      });
    });

    /* ═ E1b: linia Monotonia+Strain biezacego tygodnia (Foster) — doklejka pod barami ═ */
    try {
      const cur = buckets[buckets.length - 1];
      const poprz = buckets.slice(-5, -1).filter(b => b.strain > 0);
      const srStrain = poprz.length ? poprz.reduce((a, b) => a + b.strain, 0) / poprz.length : 0;
      let mHtml = '';
      if (cur && cur.trimp > 0) {
        const mo = Math.round(cur.mono * 10) / 10;
        const oc = mo >= 2.5 ? ['#f87171','bardzo monotonnie — zróżnicuj bodźce']
          : mo >= 2.0 ? ['#fb923c','monotonnie — dorzuć lżejszy dzień']
          : ['#4ade80','dobra zmienność bodźców'];
        const sAlert = (srStrain > 0 && cur.strain > srStrain * 1.5)
          ? ' · <span style="color:#fb923c;">strain +' + Math.round((cur.strain / srStrain - 1) * 100) + '% vs 4 tyg.</span>' : '';
        mHtml = 'Monotonia <strong style="color:' + oc[0] + ';">' + mo + '</strong>'
          + ' <span style="color:rgba(255,255,255,0.5);">· ' + oc[1] + '</span>'
          + ' · Strain <strong style="color:rgba(255,255,255,0.85);">' + cur.strain + '</strong>' + sAlert;
      }
      let mEl = document.getElementById(px + '-mono-line');
      if (!mEl) {
        mEl = document.createElement('div');
        mEl.id = px + '-mono-line';
        mEl.style.cssText = 'margin-top:8px;font-size:10px;font-family:DM Sans,sans-serif;letter-spacing:0.3px;color:rgba(255,255,255,0.6);line-height:1.5;';
        el.insertAdjacentElement('afterend', mEl);
      }
      mEl.innerHTML = mHtml;
      if (px === 'forma') {
        /* blizna-556: u zawodnika jednostajność (monotonia) i obciążenie z poprawką (strain) są w objaśnieniu pod „i”, dla ostatniego PEŁNEGO tygodnia */
        const pelny = buckets[buckets.length - 2], wcz = buckets.slice(-6, -2).filter(b => b.strain > 0);
        const srWcz = wcz.length ? wcz.reduce((a, b) => a + b.strain, 0) / wcz.length : 0;
        const dod = [];
        if (pelny && pelny.trimp > 0) {
          const j = Math.round(pelny.mono * 10) / 10;
          const ocena = j >= 2.5 ? 'bardzo jednostajnie, zróżnicuj treningi' : j >= 2.0 ? 'jednostajnie, dorzuć lżejszy dzień' : 'dobra zmienność treningów';
          dod.push({ heading: 'Jednostajność tygodnia', body: 'Ostatni pełny tydzień (' + esc(pelny.range) + '): jednostajność <b>' + String(j).replace('.', ',') + '</b>, ' + ocena + '. '
            + 'Liczymy ją z dziennego obciążenia: im bardziej podobne do siebie dni, tym wyższa. Od 2,0 warto dorzucić lżejszy dzień.<br><br>'
            + 'Obciążenie z poprawką na jednostajność (punkty tygodnia razy jednostajność): <b>' + pelny.strain + ' pkt</b>.'
            + (srWcz > 0 && pelny.strain > srWcz * 1.5 ? ' To o ' + Math.round((pelny.strain / srWcz - 1) * 100) + '% więcej niż średnia z wcześniejszych tygodni.' : '') });
        }
        window.FORMA_OBJASNIENIA_DODATKI = Object.assign({}, window.FORMA_OBJASNIENIA_DODATKI, { weekly_km: dod });
      }
      mEl.style.display = (mHtml && px !== 'forma') ? 'block' : 'none';   /* blizna-556: u zawodnika monotonia jest w objaśnieniu pod „i” */
    } catch (e) {}

    // Tooltip per słupek (hover desktop + tap mobile) — bind RAZ na kontener (przeżywa re-render innerHTML)
    if (!el._fwbBound) {
      el._fwbBound = true;
      const showTip = (wrap) => {
        const tip = el.querySelector('.fwb-tip'); if (!tip || !wrap) return;
        const cn = +wrap.dataset.count;
        const word = cn === 1 ? 'trening' : (cn >= 2 && cn <= 4 ? 'treningi' : 'treningów');
        tip.innerHTML = esc(wrap.dataset.week) + ' · <b>' + wrap.dataset.trimp + ' pkt</b> · ' + cn + ' ' + word + (wrap.dataset.toku === '1' ? ' · w toku' : '');
        const r = wrap.getBoundingClientRect(), er = el.getBoundingClientRect();
        let left = r.left - er.left + r.width / 2;
        const half = tip.offsetWidth / 2, contW = el.clientWidth;
        if (tip.offsetWidth < contW) left = Math.max(half, Math.min(left, contW - half));  // clamp w obrębie kontenera
        tip.style.left = left + 'px';
        tip.style.opacity = '1';
      };
      const hideTip = () => { const tip = el.querySelector('.fwb-tip'); if (tip) tip.style.opacity = '0'; };
      window._formaDotykSlupkow(el, showTip, hideTip);   /* blizna-559 */
    }
    return buckets;
  };

  // Types pie renderer — parametryzowany prefix
  window._renderFormaTypes = function(logs, idPrefix, animate) {
    const px = idPrefix || 'forma';
    const el = document.getElementById(px + '-types-content');
    if (!el) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doAnim = !!animate && !reduce;
    const esc = window.escapeHtml || (s => String(s));

    const today = new Date();
    const weekAgo = new Date(today); weekAgo.setDate(today.getDate() - 7);

    const TYPE_COLORS = window.TRAINING_TYPE_COLORS || {};

    const counts = {};
    logs.forEach(l => {
      const d = new Date(l.logged_at);
      if (d < weekAgo) return;
      const t = l.training_type || 'Trening';
      const km = parseFloat(l.distance_km) || 0;
      counts[t] = (counts[t] || 0) + km;
    });

    const total = Object.values(counts).reduce((s, v) => s + v, 0);
    if (total === 0) {
      el.innerHTML = '<div style="font-size:12px;color:rgba(255,255,255,0.5);text-align:center;padding:20px;">Brak treningów w ostatnich 7 dniach</div>';
      return;
    }

    const cx = 60, cy = 60, r = 50;
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    let startAngle = -Math.PI / 2;
    let paths = '';
    let legend = '';
    entries.forEach(([type, km], si) => {
      const pct = km / total;
      const kmTxt = km.toFixed(1).replace('.', ',');
      const tip = type + ' · ' + kmTxt + ' km · ' + Math.round(pct * 100) + '%';
      const isTop = si === 0;
      const stroke = isTop ? ' stroke="rgba(255,255,255,0.45)" stroke-width="1.5"' : '';
      const endAngle = startAngle + pct * 2 * Math.PI;
      const x1 = cx + r * Math.cos(startAngle), y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle), y2 = cy + r * Math.sin(endAngle);
      const largeArc = pct > 0.5 ? 1 : 0;
      const color = TYPE_COLORS[type] || '#e8561e';
      if (pct >= 0.999) {
        paths += '<circle class="fpie-slice" data-tip="' + esc(tip) + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + color + '"' + stroke + ' style="cursor:pointer;"/>';
      } else {
        paths += '<path class="fpie-slice" data-tip="' + esc(tip) + '" d="M ' + cx + ' ' + cy + ' L ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 ' + largeArc + ' 1 ' + x2 + ' ' + y2 + ' Z" fill="' + color + '"' + stroke + ' style="cursor:pointer;"/>';
      }
      startAngle = endAngle;

      legend += '<div class="fpie-legrow" data-tip="' + esc(tip) + '" style="display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:11px;cursor:pointer;' + (isTop ? 'font-weight:600;' : '') + '">'
        + '<div style="width:10px;height:10px;background:' + color + ';border-radius:2px;flex-shrink:0;"></div>'
        + '<div style="flex:1;color:rgba(255,255,255,0.85);">' + esc(type) + '</div>'
        + '<div style="color:rgba(255,255,255,0.6);font-family:DM Sans,sans-serif;">' + kmTxt + ' km</div>'
        + '</div>';
    });

    const gStyle = doAnim ? 'opacity:0;transform:scale(0.7) rotate(-12deg);transform-box:view-box;transform-origin:60px 60px;transition:opacity 0.5s ease,transform 0.5s cubic-bezier(0.215,0.61,0.355,1);' : '';
    const tipHtml = '<div class="fwb-tip" style="position:absolute;left:0;top:0;transform:translateX(-50%);pointer-events:none;opacity:0;transition:opacity 0.15s ease;background:rgba(20,15,30,0.96);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:6px 9px;font-family:\'DM Sans\',sans-serif;font-size:10px;color:#fff;white-space:nowrap;z-index:5;box-shadow:0 6px 20px rgba(0,0,0,0.45);"></div>';
    el.style.position = 'relative';
    /* blizna-556: jeden rodzaj treningu to pełne koło w jednym kolorze, które nic nie mówi; zostaje sam wiersz */
    el.innerHTML = '<div style="display:flex;align-items:flex-start;gap:16px;flex-wrap:wrap;">'
      + (entries.length > 1 ? '<svg width="120" height="120" viewBox="0 0 120 120" style="flex-shrink:0;overflow:visible;"><g class="fpie-g" style="' + gStyle + '">' + paths + '</g></svg>' : '')
      + '<div style="flex:1;min-width:120px;">' + legend + '</div>'
      + '</div>' + tipHtml;

    // Draw-on-load: pop+settle całego pie po 1 klatce
    if (doAnim) requestAnimationFrame(() => {
      const g = el.querySelector('.fpie-g');
      if (g) { g.style.opacity = '1'; g.style.transform = 'scale(1) rotate(0deg)'; }
    });

    // Tooltip per slice + wiersz legendy (hover + tap) — bind RAZ na kontener
    if (!el._fpieBound) {
      el._fpieBound = true;
      const showTip = (node) => {
        const tip = el.querySelector('.fwb-tip'); if (!tip || !node) return;
        tip.textContent = node.dataset.tip || '';
        const er = el.getBoundingClientRect(), nr = node.getBoundingClientRect();
        const half = tip.offsetWidth / 2;
        let left = nr.left - er.left + nr.width / 2;
        left = Math.max(half, Math.min(left, el.clientWidth - half));  // clamp X
        let top = nr.top - er.top - tip.offsetHeight - 6;
        if (top < 0) top = nr.top - er.top + nr.height + 6;  // flip
        tip.style.left = left + 'px'; tip.style.top = top + 'px'; tip.style.opacity = '1';
      };
      const hideTip = () => { const t = el.querySelector('.fwb-tip'); if (t) t.style.opacity = '0'; };
      el.addEventListener('pointerover', e => { const n = e.target.closest('[data-tip]'); if (n) showTip(n); });
      el.addEventListener('pointerout', e => { if (!e.relatedTarget || !el.contains(e.relatedTarget)) hideTip(); });
      el.addEventListener('pointerdown', e => { const n = e.target.closest('[data-tip]'); if (n) showTip(n); });
      document.addEventListener('pointerdown', e => { if (!e.target.closest('#' + px + '-types-content')) hideTip(); });
    }
  };

  // Heatmap aktywności — 13 tygodni × 7 dni grid (GitHub-style)
  window._renderFormaHeatmap = function(logs, idPrefix, weightKg, useGlobalPercentile, animate, athleteId) {
    const px = idPrefix || 'forma';
    const el = document.getElementById(px + '-heatmap');
    if (!el) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doAnim = !!animate && !reduce;
    const esc = window.escapeHtml || (s => String(s));

    // Percentile thresholds liczone raz dla całych logów (per athlete) — opcjonalnie
    const thresholds = useGlobalPercentile ? window.formaComputePercentileThresholds(logs) : null;

    // Recompute dailyTRIMP + dailyKcal map (kcal display jeśli weightKg > 0)
    const dailyTRIMP = {};
    const dailyKcal = {};
    const hasKcal = weightKg && weightKg > 0;
    (logs || []).forEach(log => {
      const dateStr = (log.logged_at || '').split('T')[0];
      if (!dateStr) return;
      dailyTRIMP[dateStr] = (dailyTRIMP[dateStr] || 0) + window.formaTRIMP(log);
      if (hasKcal) {
        dailyKcal[dateStr] = (dailyKcal[dateStr] || 0) + window.formaCalories(log, weightKg);
      }
    });

    // Anchor: Monday of current week (Polish convention, Mon=1, Sun=0)
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dow = today.getDay();
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const currentMonday = new Date(today);
    currentMonday.setDate(today.getDate() + mondayOffset);

    // Start grid: 12 weeks ago Monday → 13 columns total
    const startMonday = new Date(currentMonday);
    startMonday.setDate(currentMonday.getDate() - 12 * 7);

    // Cell sizing per prefix
    const cellSize = px === 'pfo' ? 9 : 11;
    const gap = px === 'pfo' ? 2 : 3;

    // Day labels (Polish)
    const dayLabels = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];

    // Build grid HTML
    let cells = '';
    let anyClickable = false;   // L3: czy jest choć jeden klikalny dzień (do mikro-podpisu)
    let monthLabels = '';
    let lastMonth = -1;
    for (let w = 0; w < 13; w++) {
      // Month label dla pierwszej kolumny każdego nowego miesiąca
      const weekStart = new Date(startMonday);
      weekStart.setDate(startMonday.getDate() + w * 7);
      const monthIdx = weekStart.getMonth();
      if (monthIdx !== lastMonth) {
        const monthName = weekStart.toLocaleDateString('pl-PL', { month: 'short' });
        monthLabels += '<div style="position:absolute;left:' + (w * (cellSize + gap)) + 'px;top:0;font-size:8px;color:rgba(255,255,255,0.4);font-family:DM Sans,sans-serif;">' + monthName + '</div>';
        lastMonth = monthIdx;
      }
      for (let d = 0; d < 7; d++) {
        const date = new Date(weekStart);
        date.setDate(weekStart.getDate() + d);
        const dateStr = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');   // LOKALNA data (spójne z _calLogs=logged_at.split, kaflami mobile 4680/4708, i labelem toLocaleDateString); NIE toISOString — UTC cofa o dzień w +tz → off-by-one (heatmapa + L3 openDay)
        const trimp = dailyTRIMP[dateStr] || 0;
        const kcal = hasKcal ? (dailyKcal[dateStr] || 0) : 0;
        const level = window.formaIntensityLevel(trimp, thresholds);
        const color = window.formaIntensityColor(level);
        const isFuture = date.getTime() > today.getTime();
        const dayDateLabel = date.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short' });
        const titleAttr = isFuture
          ? dayDateLabel + ' · przyszłość'
          : trimp > 0
            ? dayDateLabel + ' · ' + trimp + ' pkt' + (kcal > 0 ? ' · ' + kcal + ' kcal' : '')
            : dayDateLabel + ' · brak treningu';
        const opacity = isFuture ? 0.25 : 1;
        const isToday = !isFuture && date.getTime() === today.getTime();
        const ring = isToday ? 'outline:1.5px solid #fff;outline-offset:1px;' : '';
        const animStyle = doAnim
          ? 'opacity:0;transform:scale(0.6);transition:opacity 0.3s ease,transform 0.3s cubic-bezier(0.215,0.61,0.355,1);transition-delay:' + (w * 40) + 'ms;'
          : 'opacity:' + opacity + ';transition:transform 0.15s;';
        // L3: klik → drill-down dnia (aktywny dzień; nie-przyszłość). Zawodnik → ?openDay; trener(pfo) → ?role=coach&athlete=<id>&openDay (drill-down zawodnika; wymaga athleteId — coach-auth EF przepuszcza trenera-tego-zawodnika). dateStr generowany → inline onclick bezpieczny
        const clickable = !isFuture && trimp > 0 && (px !== 'pfo' || !!athleteId);
        if (clickable) anyClickable = true;
        const tipFull = clickable ? (titleAttr + ' · otwórz') : titleAttr;
        const navUrl = (px === 'pfo')
          ? 'kalendarz.html?role=coach&athlete=' + athleteId + '&openDay=' + dateStr
          : 'kalendarz.html?role=athlete&openDay=' + dateStr;   // 23.11 (blizna-340): jak wyżej
        const clickAttr = clickable ? ' onclick="location.href=\'' + navUrl + '\'"' : '';
        cells += '<div class="fhm-cell" data-tip="' + esc(tipFull) + '" data-date="' + dateStr + '" data-future="' + (isFuture ? 1 : 0) + '" style="width:' + cellSize + 'px;height:' + cellSize + 'px;background:' + color + ';border-radius:2px;grid-column:' + (w + 2) + ';grid-row:' + (d + 1) + ';' + (clickable ? 'cursor:pointer;' : 'cursor:default;') + ring + animStyle + '"' + clickAttr + ' onmouseover="this.style.transform=\'scale(1.4)\'" onmouseout="this.style.transform=\'scale(1)\'"></div>';
      }
    }

    // Day labels column (1)
    let labels = '';
    for (let d = 0; d < 7; d++) {
      labels += '<div style="font-size:8px;color:rgba(255,255,255,0.4);font-family:DM Sans,sans-serif;line-height:' + cellSize + 'px;grid-column:1;grid-row:' + (d + 1) + ';padding-right:4px;">' + (d % 2 === 0 ? dayLabels[d] : '') + '</div>';
    }

    // Legend
    let legend = '<div style="display:flex;align-items:center;justify-content:flex-end;gap:5px;margin-top:10px;font-size:9px;color:rgba(255,255,255,0.5);font-family:DM Sans,sans-serif;">';
    legend += '<span>Mniej</span>';
    for (let l = 0; l < 5; l++) {
      legend += '<div style="width:' + cellSize + 'px;height:' + cellSize + 'px;background:' + window.formaIntensityColor(l) + ';border-radius:2px;"></div>';
    }
    legend += '<span>Więcej</span>';
    legend += '</div>';

    const tipHtml = '<div class="fwb-tip" style="position:absolute;left:0;top:0;transform:translateX(-50%);pointer-events:none;opacity:0;transition:opacity 0.15s ease;background:rgba(20,15,30,0.96);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:6px 9px;font-family:\'DM Sans\',sans-serif;font-size:10px;color:#fff;white-space:nowrap;z-index:5;box-shadow:0 6px 20px rgba(0,0,0,0.45);"></div>';
    const gridHtml = '<div class="fhm-grid" style="position:relative;display:grid;grid-template-columns:18px repeat(13,' + cellSize + 'px);grid-template-rows:repeat(7,' + cellSize + 'px);gap:' + gap + 'px;padding-top:12px;">' + monthLabels + labels + cells + tipHtml + '</div>';
    // L3: mikro-podpis odkrywalności (mobile-friendly, brak hover) — gdy są klikalne dni (zawodnik i trener); ZERO ramek na komórkach (kolor=intensywność zostaje czysty)
    const hint = anyClickable
      ? '<div style="text-align:center;margin-top:8px;font-size:9px;color:rgba(255,255,255,0.4);font-family:\'DM Sans\',sans-serif;letter-spacing:0.03em;">dotknij dnia z treningiem, żeby zobaczyć szczegóły</div>'
      : '';
    el.innerHTML = gridHtml + legend + hint;

    // Draw-on-load: column-sweep reveal po 1 klatce
    if (doAnim) requestAnimationFrame(() => {
      el.querySelectorAll('.fhm-cell').forEach(c => {
        c.style.opacity = c.dataset.future === '1' ? '0.25' : '1';
        c.style.transform = 'scale(1)';
      });
    });

    // Tooltip per komórka (hover + tap) — bind RAZ na kontener
    if (!el._fhmBound) {
      el._fhmBound = true;
      const showTip = (cell) => {
        const grid = el.querySelector('.fhm-grid'); const tip = grid && grid.querySelector('.fwb-tip');
        if (!tip || !cell) return;
        tip.textContent = cell.dataset.tip || '';
        const gr = grid.getBoundingClientRect(), cr = cell.getBoundingClientRect();
        const half = tip.offsetWidth / 2;
        let left = cr.left - gr.left + cr.width / 2;
        left = Math.max(half, Math.min(left, grid.clientWidth - half));  // clamp X
        let top = cr.top - gr.top - tip.offsetHeight - 6;
        if (top < 0) top = cr.top - gr.top + cr.height + 6;  // flip pod komórkę
        tip.style.left = left + 'px'; tip.style.top = top + 'px'; tip.style.opacity = '1';
      };
      const hideTip = () => { const t = el.querySelector('.fwb-tip'); if (t) t.style.opacity = '0'; };
      el.addEventListener('pointerover', e => { const c = e.target.closest('.fhm-cell'); if (c) showTip(c); });
      el.addEventListener('pointerout', e => { if (!e.relatedTarget || !el.contains(e.relatedTarget)) hideTip(); });
      el.addEventListener('pointerdown', e => { const c = e.target.closest('.fhm-cell'); if (c) showTip(c); });
      document.addEventListener('pointerdown', e => { if (!e.target.closest('#' + px + '-heatmap')) hideTip(); });
    }
  };

  // Kalorie weekly bars — 8 tygodni sum kcal (analog do _renderFormaWeekly ale dla kcal)
  window._renderFormaKcalWeekly = function(logs, idPrefix, weightKg, globalMax, animate, niedostepna) {
    const px = idPrefix || 'forma';
    const el = document.getElementById(px + '-kcal-weekly');
    if (!el) return;
    var _kcalCard = document.getElementById(px + '-kcal-card');
    /* blizna-560: waga jest (> 0): zapisane kalorie mają pierwszeństwo, brakujące liczone z wagi (formaCalories).
       Wagi nie ma albo nie udało się jej wczytać (to samo): sumy liczą wyłącznie kalorie zapisane przy treningach
       (zegarek, wpis ręczny), treningi bez nich nie wchodzą do sumy i nic ich nie zastępuje (ani zero, ani waga
       domyślna), a pod wykresem stoi jedno zdanie drobnym drukiem. Gdy w 8 tygodniach nie ma żadnych zapisanych
       kalorii: karta schowana, bez prośby o wagę i bez odsyłacza. */
    const zWaga = weightKg > 0, kg = zWaga ? weightKg : 0;
    const _kontener = _kcalCard || (px === 'pfo' ? el.parentNode : null);
    const _uwaga = (tekst) => {
      var u = document.getElementById(px + '-kcal-uwaga');
      if (!u && tekst) {
        u = document.createElement('div'); u.id = px + '-kcal-uwaga';
        u.style.cssText = 'font-size:9px;line-height:1.4;color:rgba(255,255,255,0.4);font-family:DM Sans,sans-serif;margin-top:6px;';
        if (el.parentNode) el.parentNode.insertBefore(u, el.nextSibling);
      }
      if (u) { u.textContent = tekst || ''; u.style.display = tekst ? '' : 'none'; }
    };
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doAnim = !!animate && !reduce;
    const esc = window.escapeHtml || (s => String(s));
    const MON = ['sty','lut','mar','kwi','maj','cze','lip','sie','wrz','paź','lis','gru'];

    // 8 tygodni — buckets Monday-Sunday
    const buckets = [];
    const today = new Date();
    for (let i = 7; i >= 0; i--) {
      const weekStart = new Date(today);
      const dow = today.getDay();
      const mondayOffset = dow === 0 ? -6 : 1 - dow;
      weekStart.setDate(today.getDate() + mondayOffset - i * 7);
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 7);

      const weekLogs = logs.filter(l => {
        const d = new Date(l.logged_at);
        return d >= weekStart && d < weekEnd;
      });

      const naLog = weekLogs.map(log => window.formaCalories(log, kg));
      const kcal = Math.round(naLog.reduce((sum, k) => sum + k, 0));
      const lbl = String(weekStart.getDate()).padStart(2, '0') + '.' + String(weekStart.getMonth() + 1).padStart(2, '0');
      const endDt = new Date(weekEnd); endDt.setDate(endDt.getDate() - 1);
      const m1 = MON[weekStart.getMonth()], m2 = MON[endDt.getMonth()];
      const range = (m1 === m2) ? (weekStart.getDate() + '–' + endDt.getDate() + ' ' + m1)
                                : (weekStart.getDate() + ' ' + m1 + '–' + endDt.getDate() + ' ' + m2);
      buckets.push({ kcal, lbl, range, count: zWaga ? weekLogs.length : naLog.filter(k => k > 0).length });
    }

    /* blizna-567: trener widzi wagę zawodnika tylko po jego zgodzie. „Zawodnik nie udostępnia wagi” (zgoda wyłączona)
       to inny stan niż „brak danych”: pudełko zostaje i mówi, czego nie widać, zamiast się chować. */
    const nieUdostepnia = !zWaga && niedostepna === true;
    if (!zWaga && !buckets.some(b => b.kcal > 0)) {
      if (nieUdostepnia) {
        _uwaga('');
        if (_kontener) _kontener.style.display = '';
        el.innerHTML = '<div class="fwb-brak" data-stan="nie-udostepnia-wagi" style="font-size:11px;color:rgba(255,255,255,0.5);text-align:center;padding:14px;width:100%;align-self:center;">Zawodnik nie udostępnia wagi.</div>';
        return;
      }
      _uwaga('');
      if (_kontener) { _kontener.style.display = 'none'; el.innerHTML = ''; }
      else el.innerHTML = '<div class="fwb-brak" style="font-size:11px;color:rgba(255,255,255,0.5);text-align:center;padding:14px;width:100%;align-self:center;">Brak zapisanych kalorii.</div>';
      return;
    }
    if (_kontener) _kontener.style.display = '';
    _uwaga(zWaga ? '' : (nieUdostepnia ? 'Zawodnik nie udostępnia wagi. Tylko treningi z zapisanymi kaloriami.' : 'Tylko treningi z zapisanymi kaloriami.'));

    const localMax = Math.max(...buckets.map(b => b.kcal), 1);
    const max = (globalMax && globalMax > 0) ? globalMax : localMax;
    const peakIdx = buckets.reduce((mi, b, i, a) => b.kcal > a[mi].kcal ? i : mi, 0);
    const curIdx = buckets.length - 1;

    el.style.position = 'relative';  // kontener dla absolutnego tooltipa
    el.innerHTML = buckets.map((b, i) => {
      const h = Math.max((b.kcal / max) * 100, 2);
      const isPeak = b.kcal > 0 && i === peakIdx;
      const isCur = i === curIdx;
      const grad = isPeak ? 'linear-gradient(180deg,#fcd34d,#fbbf24)' : 'linear-gradient(180deg,#fbbf24,#f59e0b)';
      const glow = isPeak ? 'box-shadow:0 0 10px rgba(251,191,36,0.45);' : '';
      const barTrans = doAnim ? 'transition:height 0.55s cubic-bezier(0.215,0.61,0.355,1);transition-delay:' + (i * 45) + 'ms;' : '';
      const valTrans = doAnim ? 'transition:opacity 0.3s ease;transition-delay:' + (i * 45 + 480) + 'ms;' : '';
      return '<div class="fwb-bar-wrap" data-week="' + esc(b.range) + '" data-kcal="' + b.kcal + '" data-count="' + b.count + '" style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end;cursor:pointer;">'
        + '<div class="fwb-val" style="font-size:9px;color:rgba(255,255,255,0.6);font-family:DM Sans,sans-serif;opacity:' + (doAnim ? 0 : 1) + ';' + valTrans + '">' + (b.kcal > 0 ? b.kcal : '') + '</div>'
        + '<div class="fwb-bar" style="width:100%;background:' + grad + ';border-radius:4px 4px 0 0;height:' + (doAnim ? 0 : h) + '%;min-height:2px;' + glow + barTrans + '"></div>'
        + '<div style="font-size:9px;color:rgba(255,255,255,' + (isCur ? '0.85' : '0.4') + ');font-family:DM Sans,sans-serif;display:flex;align-items:center;gap:3px;">' + b.lbl + '</div>'
        + '</div>';
    }).join('')
    + '<div class="fwb-tip" style="position:absolute;bottom:calc(100% + 8px);left:0;transform:translateX(-50%);pointer-events:none;opacity:0;transition:opacity 0.15s ease;background:rgba(20,15,30,0.96);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:7px 10px;font-family:\'DM Sans\',sans-serif;font-size:10px;color:#fff;white-space:nowrap;z-index:5;box-shadow:0 6px 20px rgba(0,0,0,0.45);"></div>';

    // Draw-on-load: flip do docelowych wysokości po 1 klatce
    if (doAnim) requestAnimationFrame(() => {
      const bars = el.querySelectorAll('.fwb-bar'), vals = el.querySelectorAll('.fwb-val');
      buckets.forEach((b, i) => {
        if (bars[i]) bars[i].style.height = Math.max((b.kcal / max) * 100, 2) + '%';
        if (vals[i]) vals[i].style.opacity = '1';
      });
    });

    // Tooltip per słupek (hover desktop + tap mobile) — bind RAZ na kontener
    if (!el._fwbBound) {
      el._fwbBound = true;
      const showTip = (wrap) => {
        const tip = el.querySelector('.fwb-tip'); if (!tip || !wrap) return;
        const cn = +wrap.dataset.count;
        const word = cn === 1 ? 'trening' : (cn >= 2 && cn <= 4 ? 'treningi' : 'treningów');
        tip.innerHTML = esc(wrap.dataset.week) + ' · <b>' + wrap.dataset.kcal + ' kcal</b> · ' + cn + ' ' + word;
        const r = wrap.getBoundingClientRect(), er = el.getBoundingClientRect();
        let left = r.left - er.left + r.width / 2;
        const half = tip.offsetWidth / 2, contW = el.clientWidth;
        if (tip.offsetWidth < contW) left = Math.max(half, Math.min(left, contW - half));  // clamp w obrębie kontenera
        tip.style.left = left + 'px';
        tip.style.opacity = '1';
      };
      const hideTip = () => { const tip = el.querySelector('.fwb-tip'); if (tip) tip.style.opacity = '0'; };
      window._formaDotykSlupkow(el, showTip, hideTip);   /* blizna-559 */
    }
  };

  // ═══════════════════════════════════════════════════════════════
  // 🔗 FILE METADATA — WeakMap dla "side data" przy plikach (OCR tracking)
  // Cross-browser safe (NIE mutuje native File object, iOS Safari tolerant)
  // ═══════════════════════════════════════════════════════════════
  window._fileMeta = window._fileMeta || new WeakMap();

  // Cleanup po usunięciu zoom feature — kasuje stary localStorage flag i resetuje zoom
  try {
    if (localStorage.getItem('zoomLevel')) {
      localStorage.removeItem('zoomLevel');
      if (document.body && document.body.style.zoom) {
        document.body.style.zoom = '';
      }
    }
  } catch(e) {}

  // Cleanup po usunięciu profile completion modal
  try {
    if (localStorage.getItem('profile_completion_dismissed_until')) {
      localStorage.removeItem('profile_completion_dismissed_until');
    }
  } catch(e) {}

  // ============================================================
  // v6.8: Storage helpers — signed URL generation z 1h expiry
  //
  // Po W2 Step 1: training-screenshots ma granular RLS (zawodnicy
  // uploadują do własnego folderu, trenerzy do folderów swoich atletów).
  // Po W2 Step 4 (planowane): bucket będzie private → getPublicUrl
  // przestanie działać, zostają TYLKO signed URLs.
  //
  // Migracja: zapisujemy PATH (np. "athlete_uuid/file.jpg") zamiast
  // pełnego URL w bazie. Przy renderze wywołujemy storageSignedUrl(path).
  //
  // DUAL MODE: w okresie Step 2-3 baza zawiera oba stany — stare
  // permanentne URL ("https://...supabase.co/storage/v1/object/public/...")
  // i nowe PATH. storageResolveUrl() obsługuje oba.
  // ============================================================

  window.storageSignedUrl = async function(path, bucket = 'training-screenshots', expiresIn = 3600) {
    if (!path) return null;
    const delays = [0, 1200];
    let lastErr = null;
    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt] > 0) await new Promise(r => setTimeout(r, delays[attempt]));
      try {
        const { data, error } = await window.sb.storage
          .from(bucket)
          .createSignedUrl(path, expiresIn);
        if (!error) return data?.signedUrl || null;
        lastErr = error;
        const msg = (error.message || '').toLowerCase();
        // permanent — bez retry (brak pliku, brak uprawnień)
        if (msg.includes('not found') || msg.includes('not authorized') || msg.includes('permission')) {
          console.warn('[storageSignedUrl] permanent', path, error.message);
          return null;
        }
        console.warn('[storageSignedUrl] attempt ' + (attempt+1), path, error.message, '(retry)');
      } catch (e) {
        lastErr = e;
        console.warn('[storageSignedUrl] attempt ' + (attempt+1) + ' exception', path, e && e.message);
      }
    }
    console.error('[storageSignedUrl] failed all', path, lastErr && lastErr.message);
    return null;
  };

  window.storageSignedUrls = async function(paths, bucket = 'training-screenshots', expiresIn = 3600) {
    if (!Array.isArray(paths) || paths.length === 0) return [];
    const delays = [0, 1200];
    let lastErr = null;
    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt] > 0) await new Promise(r => setTimeout(r, delays[attempt]));
      try {
        const { data, error } = await window.sb.storage
          .from(bucket)
          .createSignedUrls(paths, expiresIn);
        if (!error) return (data || []).map(d => d?.signedUrl || null);
        lastErr = error;
        console.warn('[storageSignedUrls] attempt ' + (attempt+1), error.message, '(retry)');
      } catch (e) {
        lastErr = e;
        console.warn('[storageSignedUrls] attempt ' + (attempt+1) + ' exception', e && e.message);
      }
    }
    console.error('[storageSignedUrls] failed all', lastErr && lastErr.message);
    return paths.map(() => null);
  };

  // DUAL MODE resolver — bierze "URL lub PATH" i zwraca świeży URL.
  // Wykrywa po prefiksie:
  //   - "https://..." → traktuje jako stary public URL (zwraca as-is)
  //   - cokolwiek innego → traktuje jako PATH, generuje signed URL
  window.storageResolveUrl = async function(urlOrPath, bucket = 'training-screenshots', expiresIn = 3600) {
    if (!urlOrPath) return null;
    if (typeof urlOrPath !== 'string') return null;
    if (urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://')) {
      return urlOrPath; // legacy public URL
    }
    return await window.storageSignedUrl(urlOrPath, bucket, expiresIn);
  };

  window.storageResolveUrls = async function(urlsOrPaths, bucket = 'training-screenshots', expiresIn = 3600) {
    if (!Array.isArray(urlsOrPaths) || urlsOrPaths.length === 0) return [];
    // Rozdziel na legacy URL (zostaw as-is) i PATH (batch signed URL)
    const result = new Array(urlsOrPaths.length).fill(null);
    const pathsToSign = [];
    const pathsIndices = [];
    for (let i = 0; i < urlsOrPaths.length; i++) {
      const v = urlsOrPaths[i];
      if (!v) continue;
      if (typeof v === 'string' && (v.startsWith('http://') || v.startsWith('https://'))) {
        result[i] = v; // legacy
      } else {
        pathsToSign.push(v);
        pathsIndices.push(i);
      }
    }
    if (pathsToSign.length > 0) {
      const signed = await window.storageSignedUrls(pathsToSign, bucket, expiresIn);
      for (let j = 0; j < signed.length; j++) {
        result[pathsIndices[j]] = signed[j];
      }
    }
    return result;
  };

  // ============================================================
  // v6.8: Image placeholder resolver — MutationObserver auto-hydration
  //
  // Renderery są synchroniczne i ich src musi przejść przez safeUrlAttr
  // (https + whitelist). Bare PATH zostałby odrzucony przez XSS sanitizer.
  //
  // Wzorzec: buildery emitują <img data-sp="PATH"> (lub <video data-sp>)
  // z przezroczystym placeholderem jako src. MutationObserver na document.body
  // wykrywa nowe [data-sp], batch-podpisuje przez storageSignedUrls i ustawia
  // .src. Idempotent — po hydration usuwamy data-sp (observer nie złapie 2x).
  //
  // DUAL MODE: legacy https URL renderowane jak dotychczas (przez safeUrlAttr,
  // bez data-sp). Tylko PATH (nowe uploady po W2 Step 2a) idą przez placeholder.
  //
  // Kill switch: window._spObserverEnabled = false wyłącza auto-hydration.
  // Ręczne API window._resolveStorageImgs(container) zachowane (idempotent).
  // ============================================================

  // Przezroczysty 1x1 SVG — placeholder zanim signed URL dojdzie
  var _SP_PLACEHOLDER = 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%201%201%22%2F%3E';

  // Zwraca atrybuty src dla <img>/<video>: legacy https → src="<safe>",
  // PATH → data-sp + placeholder. '' = wartość nieufna/pusta (caller pomija).
  window._spImgSrc = function(urlOrPath) {
    if (!urlOrPath || typeof urlOrPath !== 'string') return '';
    if (urlOrPath.startsWith('http://') || urlOrPath.startsWith('https://')) {
      var safe = window.safeUrlAttr ? window.safeUrlAttr(urlOrPath) : '';
      return safe ? 'src="' + safe + '"' : '';
    }
    return 'data-sp="' + window.escapeHtml(urlOrPath) + '" src="' + _SP_PLACEHOLDER + '"';
  };

  // ── Strategia 2b (2026-05-27): feed = thumb (display) + oryginał (klik/fallback) ──
  window.toThumbPath = function(path) {
    if (!path || typeof path !== 'string' || path.indexOf('http') === 0) return path; // legacy URL → bez thumba
    var m = path.match(/^([^/]+)\/(.+)\.[^.]+$/);
    return m ? m[1] + '/thumbs/' + m[2] + '.jpg' : path;
  };
  // Atrybuty img dla feedu: data-sp=thumb (hydracja), data-orig=oryginał (klik/onerror).
  window._spImgSrcThumb = function(origPath) {
    if (!origPath || typeof origPath !== 'string') return '';
    if (origPath.indexOf('http') === 0) {  // legacy https → render wprost, brak thumba
      var safe = window.safeUrlAttr ? window.safeUrlAttr(origPath) : '';
      return safe ? 'src="' + safe + '"' : '';
    }
    return 'data-sp="' + window.escapeHtml(window.toThumbPath(origPath)) + '" data-orig="' + window.escapeHtml(origPath) + '" src="' + _SP_PLACEHOLDER + '"';
  };
  // onerror: thumb brak (HEIF-skip/straggler) → załaduj oryginał (świeży signed URL). Guard 1×.
  window._spThumbFallback = function(img) {
    if (img._spfb) { img.onerror = null; img.style.display = 'none'; return; }
    img._spfb = true;
    var orig = img.getAttribute('data-orig');
    if (!orig) { img.onerror = null; img.style.display = 'none'; return; }
    img.onerror = function() {  // Strategia 5: oryginał padł → retry 1× po 2s (świeży signed URL), potem hide
      if (img._spRetried) { img.onerror = null; img.style.display = 'none'; return; }
      img._spRetried = true;
      setTimeout(function() {
        window.storageResolveUrl(orig).then(function(u) {
          var s = window.safeUrlAttr ? window.safeUrlAttr(u) : u;
          if (s) img.src = u; else { img.onerror = null; img.style.display = 'none'; }
        }).catch(function() { img.onerror = null; img.style.display = 'none'; });
      }, 2000);
    };
    window.storageResolveUrl(orig).then(function(u){ var s = window.safeUrlAttr ? window.safeUrlAttr(u) : u; if (s) img.src = u; else img.style.display = 'none'; }).catch(function(){ img.style.display = 'none'; });
  };
  // klik → ORYGINAŁ full-res (świeży signed URL).
  window._spOpenOrig = function(img) {
    var orig = img.getAttribute('data-orig');
    if (!orig) { if (img.src) window.open(img.src, '_blank'); return; }
    window.storageResolveUrl(orig).then(function(u){ if (u) window.open(u, '_blank'); });
  };

  // ── Upload z retry+backoff (2026-05-28): łagodzi transient throttle/breaker/network.
  // Permanent errors (RLS/too-large/mime/duplicate) → bez retry. Zwraca {data,error} jak upload().
  window.storageUploadRetry = async function(bucket, path, file, options, retries) {
    retries = retries || 3;
    var delays = [0, 1500, 4000];  // backoff: 0 / 1.5s / 4s
    var lastErr = null;
    for (var attempt = 0; attempt < retries; attempt++) {
      if (delays[attempt] > 0) await new Promise(function(r){ setTimeout(r, delays[attempt]); });
      try {
        var res = await sb.storage.from(bucket).upload(path, file, options);
        if (!res.error) return { data: res.data, error: null };
        lastErr = res.error;
        var msg = (res.error.message || '').toLowerCase();
        if (msg.includes('duplicate') || msg.includes('already exists') || msg.includes('permission') ||
            msg.includes('not authorized') || msg.includes('too large') || msg.includes('exceeded') || msg.includes('mime')) {
          return { data: null, error: res.error };  // permanent — bez retry
        }
        console.warn('[uploadRetry] ' + path + ' attempt ' + (attempt + 1) + ' failed:', res.error.message, '(retry)');
      } catch (e) {
        lastErr = { message: (e && e.message) || 'Network error' };
        console.warn('[uploadRetry] ' + path + ' attempt ' + (attempt + 1) + ' network err:', e && e.message);
      }
    }
    return { data: null, error: lastErr };
  };

  // Pełny <img> tag z DUAL MODE src. '' jeśli wartość nieufna/pusta.
  window._makeStorageImgTag = function(urlOrPath, className, extraStyles) {
    var attrs = window._spImgSrc(urlOrPath);
    if (!attrs) return '';
    return '<img ' + attrs + ' class="' + (className || '') + '" style="' + (extraStyles || '') + '">';
  };

  // v6.8 W2 Step 2b: walidacja PATH wiadomości głosowej PRZED createSignedUrl.
  // Akceptuje TYLKO "uuid/filename.<audio-ext>" — odrzuca URL-e (http/https),
  // schematy (javascript:), path traversal, obce rozszerzenia. Defense przy
  // playVoice (które dostaje wartość z onclick w trusted body).
  window._chatVoicePathValid = function(path) {
    if (!path || typeof path !== 'string') return false;
    // mp4 dodane: builder uploadVoiceMsg produkuje webm/ogg/mp4 (Safari=mp4) — regex musi je objąć
    return /^[a-f0-9-]{36}\/[\w._-]+\.(webm|mp3|ogg|m4a|mp4)$/i.test(path);
  };

  // v6.9 (2026-05-27): downscale image → JPEG blob (max maxDim px) PRZED uploadem.
  // Free-plan egress/storage opt. NIGDY nie rzuca — fallback resolve(file) gdy
  // nie-image / HEIF nie do zdekodowania (Android canvas) / już mały / brak zysku.
  /* blizna-501 (prywatność): opcje.publikacja === true = obraz przeznaczony do publikacji (awatar, zdjęcie wpisu, okładka). ZAWSZE przechodzi przez canvas
     i jest zapisywany od nowa (bez EXIF: GPS i godzina znikają), bez skrótów „mały plik” i „wynik nie mniejszy”. Gdy się nie da (nie-obraz, dekoder
     zawiedzie, np. HEIC) zwraca null, NIGDY oryginał. Bez opcji zachowanie jak dotąd (zrzuty, czat). */
  window.downscaleImage = function(file, maxDim, quality, opcje) {
    maxDim = maxDim || 1600; quality = quality || 0.85;
    var pub = !!(opcje && opcje.publikacja === true), nie = pub ? null : file;
    return new Promise(function(resolve) {
      if (!file || !file.type || file.type.indexOf('image/') !== 0) { resolve(nie); return; }
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function() {
        URL.revokeObjectURL(url);
        try {
          var scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
          if (!pub && scale >= 1 && file.size < 300 * 1024) { resolve(file); return; }
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function(blob) {
            if (!blob) { resolve(nie); return; }
            if (!pub && blob.size >= file.size) { resolve(file); return; }
            resolve(blob);
          }, 'image/jpeg', quality);
        } catch (e) { resolve(nie); }
      };
      img.onerror = function() { URL.revokeObjectURL(url); resolve(nie); };
      img.src = url;
    });
  };
  window.KOMUNIKAT_PRZETWARZANIE = 'Nie udało się przetworzyć zdjęcia. Wybierz inne albo zapisz je jako JPG.';
  window.AWATAR_MAX_BAJTOW = 512 * 1024;   /* awatary (profil.html, zawodnik.html) wołają prepUpload z tym limitem: to one są trybem „publikacja” bez zmiany w zawodnik.html */

  // Przygotowanie pliku do uploadu — SSOT kompresji + strażnik rozmiaru.
  // Nieskompresowalny (wideo / HEIC-fail) i > maxRawBytes → {ok:false,tooBig}. Inaczej {ok,data,ext,contentType}.
  /* Komunikat o za duzym pliku — SSOT. Do 16.08.2026 istnialy CZTERY rozne
     napisy w czterech plikach, z trzema roznymi liczbami.
     !! ALE TYLKO DWA Z NICH DOTYCZA prepUpload. Sprawdzone przed ujednoliceniem:
          kalendarz.html:2539  prepUpload -> „max 15 MB"   <- ten
          profil.html:1991     prepUpload -> „max 15 MB"   <- i ten
          nutrition.html:7720  WLASNA kontrola 10 MB przed wyslaniem zdjecia do
                               analizy AI — inny limit z POWODU (co przyjmuje
                               endpoint), nie storage. NIE ruszamy.
          kalendarz.html:3575  sciezka OCR, wlasny prog 5 MB. NIE ruszamy.
        Ujednolicenie wszystkich czterech zrownaloby rzeczy, ktore tylko
        wygladaja tak samo.
     !! Komunikat mowi TRZY rzeczy: ile plik wazy, ile wolno, i CO ZROBIC.
        Sam limit nie pomaga czlowiekowi, ktory nie wie, skad wzial 12 MB.
     !! RADA jest parametrem, nie stalym napisem — patrz RADY_ZA_DUZY. */
  window.RADY_ZA_DUZY = {
    zrzut: 'Wyślij zrzut ekranu z zegarka albo aplikacji, nie zdjęcie ekranu '
         + 'zrobione telefonem — zrzut waży kilkanaście razy mniej i jest czytelniejszy.',
    awatar: 'Wybierz zdjęcie o mniejszej rozdzielczości albo przytnij je w galerii '
          + 'telefonu — awatar wyświetla się w rozmiarze miniatury.',
    ogolna: 'Wybierz mniejszy plik albo zmniejsz jego rozdzielczość.'
  };

  window.komunikatZaDuzy = function (bajty, maxBajtow, kontekst) {
    var mb = function (b) {
      return (Math.round(b / 1048576 * 10) / 10).toString().replace('.', ',');
    };
    /* !! RADA ZALEZY OD KONTEKSTU. Pierwsza wersja mowila wszedzie „wyslij zrzut
       ekranu z zegarka" — przy AWATARZE to bez sensu, bo nikt nie ustawia sobie
       zrzutu z zegarka jako zdjecia profilowego. Komunikat, ktory doradza rzecz
       niepasujaca do sytuacji, jest gorszy od samego „za duzy plik": wyglada na
       pomylke aplikacji, wiec czlowiek przestaje mu ufac. */
    /* blizna-501: po nieudanym przetworzeniu zdjęcia do publikacji (prepUpload) wołający pokazuje ten sam komunikat „za duży”, więc tu podmieniamy go na prawdziwy powód */
    if (window._bmBladPrzetwarzania && Date.now() - window._bmBladPrzetwarzania < 5000) { window._bmBladPrzetwarzania = 0; return window.KOMUNIKAT_PRZETWARZANIE; }
    var rada = window.RADY_ZA_DUZY[kontekst] || window.RADY_ZA_DUZY.ogolna;
    return 'Plik ma ' + mb(bajty) + ' MB, a maksimum to ' + mb(maxBajtow) + ' MB. ' + rada;
  };

  window.prepUpload = async function(file, maxDim, quality, maxRawBytes, opcje) {
    /* blizna-501: publikacja = jawne opcje.publikacja albo limit awatara (AWATAR_MAX_BAJTOW). Zawsze nowy JPEG z canvasa; porażka = {ok:false, przetwarzanie:true}, oryginał nie wychodzi. */
    var pub = !!(opcje && opcje.publikacja === true) || maxRawBytes === window.AWATAR_MAX_BAJTOW;
    maxRawBytes = maxRawBytes || 15 * 1024 * 1024;
    if (pub) {
      var gotowy = await window.downscaleImage(file, maxDim || 1600, quality || 0.85, { publikacja: true });
      if (!gotowy || gotowy === file) { window._bmBladPrzetwarzania = Date.now(); return { ok: false, przetwarzanie: true, komunikat: window.KOMUNIKAT_PRZETWARZANIE }; }
      if (gotowy.size > maxRawBytes) return { ok: false, tooBig: true };
      return { ok: true, data: gotowy, ext: 'jpg', contentType: 'image/jpeg' };
    }
    var up = await window.downscaleImage(file, maxDim || 1600, quality || 0.85);
    var shrunk = up !== file;
    if (!shrunk && file.size > maxRawBytes) return { ok: false, tooBig: true };
    return { ok: true, data: up, ext: shrunk ? 'jpg' : (file.name.split('.').pop() || 'jpg'),
             contentType: shrunk ? 'image/jpeg' : file.type };
  };

  /* MINIATURA ZDJĘCIA PROFILOWEGO (S-B2, 30.11.2026, blizna-426): obok zdjęcia 400 px wgrywamy małą kopię (dłuższy bok 120 px, zwykle 3–5 kB)
     pod stałą nazwą avatars/<id profilu>.jpg.mini. Czyta ją tablica Społeczności (rpc spolecznosc_tablica oddaje znacznik czasu pliku), więc lista
     20 osób nie pobiera zdjęć po kilkadziesiąt kB. Nazwa przechodzi przez politykę wgrywania (pierwszy człon = własne id, drugi = jpg), a usunięcie
     konta kasuje każde avatars/<id>.*. Wołać PO udanym wgraniu zdjęcia, bez czekania: porażka miniatury niczego nie psuje (zostaje kółko z literą).
     Zwraca true/false, nigdy nie rzuca. Plik większy niż 40 kB po zmniejszeniu (nie-obraz, błąd dekodowania) nie jest wgrywany. */
  window.AWATAR_MINI = { bok: 120, jakosc: 0.8, limit: 40 * 1024, sciezka: function (id) { return 'avatars/' + id + '.jpg.mini'; } };
  window.wgrajMiniatureAwatara = async function (athleteId, plik) {
    try {
      if (!athleteId || !plik || !/^[0-9a-f-]{36}$/i.test(String(athleteId))) return false;
      var maly = await window.downscaleImage(plik, window.AWATAR_MINI.bok, window.AWATAR_MINI.jakosc, { publikacja: true });   // blizna-501: miniatura jest publiczna, więc zawsze nowy JPEG bez EXIF; null = nie wgrywamy
      if (!maly || maly.size > window.AWATAR_MINI.limit) return false;
      var r = await sb.storage.from('biegamy-assets').upload(window.AWATAR_MINI.sciezka(athleteId), maly,
        { upsert: true, contentType: maly === plik ? (plik.type || 'image/jpeg') : 'image/jpeg', cacheControl: '31536000' });
      return !(r && r.error);
    } catch (e) { return false; }
  };

  window._resolveStorageImgs = function(container, bucket = 'training-screenshots') {
    if (!container) return;
    const els = (container.querySelectorAll ? container.querySelectorAll('[data-sp]') : []); // <img> i <video>
    if (!els || els.length === 0) return;
    const paths = [];
    const elements = [];
    els.forEach(el => {
      const p = el.getAttribute('data-sp');
      if (p) { paths.push(p); elements.push(el); }
    });
    if (paths.length === 0) return;
    window.storageSignedUrls(paths, bucket, 21600).then(urls => {
      for (let i = 0; i < elements.length; i++) {
        const url = urls[i];
        const el = elements[i];
        if (!el || !el.isConnected) continue;
        el.removeAttribute('data-sp'); // idempotent — observer nie złapie 2x
        // Walidacja: signed URL = supabase host → przejdzie safeUrlAttr
        const safe = window.safeUrlAttr ? window.safeUrlAttr(url) : (url && url.startsWith('https://') ? url : '');
        if (safe) { el.src = url; }
        else if (el.getAttribute('data-orig') && window._spThumbFallback) { window._spThumbFallback(el); }
        else { el.style.display = 'none'; }
      }
    }).catch(e => { console.error('[_resolveStorageImgs] batch failed', e); });
  };

  // ── Strategia 4 (2026-05-27): LAZY hydration — signed URL dopiero gdy element
  // wjeżdża w viewport (IntersectionObserver). Feed nie ładuje wszystkich thumbów
  // naraz — tylko widoczne. Fallback: brak IO → eager _resolveStorageImgs.
  async function _spSignOne(el, bucket) {
    if (!el || !el.isConnected) return true; // znikł — przestań obserwować
    var path = el.getAttribute('data-sp');
    if (!path) return true;
    var url = await window.storageSignedUrl(path, bucket, 21600);
    if (!el.isConnected) return true;
    var safe = window.safeUrlAttr ? window.safeUrlAttr(url) : (url && url.indexOf('https://') === 0 ? url : '');
    if (safe) {
      el.removeAttribute('data-sp');  // sukces — dopiero teraz
      el.src = url;
      return true;
    }
    // sign FAIL — jeśli jest data-orig (thumb mógł nie istnieć) → fallback od razu
    if (el.getAttribute('data-orig') && window._spThumbFallback) {
      el.removeAttribute('data-sp');
      window._spThumbFallback(el);
      return true;
    }
    // brak fallbacku → NIE pal: zostaw data-sp, pozwól IO spróbować znów przy następnym przecięciu viewportu
    return false;
  }
  var _spIO = null;
  window._spLazyHydrate = function(container, bucket) {
    bucket = bucket || 'training-screenshots';
    if (!container || !container.querySelectorAll) return;
    var els = container.querySelectorAll('[data-sp]');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { window._resolveStorageImgs(container, bucket); return; } // fallback eager
    if (!_spIO) {
      _spIO = new IntersectionObserver(function(entries){
        entries.forEach(function(e){
          if (e.isIntersecting) {
            _spSignOne(e.target, bucket).then(function(done){ if (done) _spIO.unobserve(e.target); });
          }
        });
      }, { rootMargin: '300px' });
    }
    els.forEach(function(el){ _spIO.observe(el); });
  };

  // Auto-hydration observer (debounce 50ms)
  window._spObserverEnabled = true;
  (function _initSpObserver() {
    let pending = null;
    const flush = () => { pending = null; if (window._spObserverEnabled) window._spLazyHydrate(document.body); };
    const schedule = () => { if (!pending) pending = setTimeout(flush, 50); };
    const start = () => {
      if (!document.body) { setTimeout(start, 50); return; }
      const obs = new MutationObserver((muts) => {
        if (!window._spObserverEnabled) return;
        for (const m of muts) {
          for (const node of m.addedNodes) {
            if (node.nodeType !== 1) continue;
            if ((node.matches && node.matches('[data-sp]')) || (node.querySelector && node.querySelector('[data-sp]'))) {
              schedule();
              return;
            }
          }
        }
      });
      obs.observe(document.body, { subtree: true, childList: true });
      schedule(); // initial — placeholdery obecne już przy load
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  })();

  // ── Monitoring błędów klienta → tabela client_errors (INSERT-only, RLS auth.uid()=user_id) ──
  //    Handler NIGDY nie rzuca (błąd w logowaniu przez onerror = pętla). Decyzja A: tylko zalogowani.
  (function _initClientErrorLog() {
    // 1. cache uid bez race (onAuthStateChange + prime getSession)
    try {
      sb.auth.onAuthStateChange(function(_e, s){ window._authUid = (s && s.user && s.user.id) || null; });
      sb.auth.getSession().then(function(r){
        window._authUid = (r && r.data && r.data.session && r.data.session.user && r.data.session.user.id) || null;
      }).catch(function(){});
    } catch (_) {}
    // 2. app_version best-effort z nazw cache SW (nie-PWA/stary browser → null)
    try {
      if (typeof caches !== 'undefined') {
        caches.keys().then(function(ks){
          /* 19.11: tylko pamięć wersji (biegamy-RRRR-…). Samo „biegamy-” łapało też biegamy-obrazy-v1 (pamięć obrazów, bez wersji):
             w client_errors z 18–19.11 tak opisanych było 26 z 60 wierszy. */
          var v = ks.find(function(k){ return /^biegamy-\d{4}-/.test(k); });
          window._appVersion = v ? v.replace(/-(static|runtime|storage)$/, '') : null;
        }).catch(function(){});
      }
    } catch (_) {}

    // 3. dedup + cap (w domknięciu, nie na window)
    var _seen = new Map();          // sygnatura message|source|lineno -> ts
    var _sentThisLoad = 0;
    var CAP = 10;

    // 4. insert best-effort — całość w try/catch, self-swallow, NIGDY nie rzuca
    function _logClientError(o){
      try {
        if (!window._authUid) return;                       // anon/wczesny → pomiń (decyzja A)
        if (_sentThisLoad >= CAP) return;                   // cap 10/load
        var sig = [o.message, o.source, o.lineno].join('|');
        var now = Date.now();
        if (_seen.has(sig) && (now - _seen.get(sig) < 60000)) return;   // dedup 60s
        _seen.set(sig, now);
        _sentThisLoad++;
        sb.from('client_errors').insert({
          user_id: window._authUid,
          url: String(typeof o.url === 'string' ? o.url : (location.pathname + location.search)).slice(0, 990),   // o.url: wołający, którego parametry adresu niosą ID (radio), podaje sam pathname
          kind: o.kind,
          message: String(o.message || '').slice(0, 1900),
          source: String(o.source || '').slice(0, 990),
          lineno: (o.lineno != null ? o.lineno : null),
          colno:  (o.colno  != null ? o.colno  : null),
          stack: String(o.stack || '').slice(0, 4000),
          user_agent: String(navigator.userAgent || '').slice(0, 500),
          app_version: window._appVersion || null
        }).then(function(){}, function(){});                // self-swallow (reject handler pusty, NIE await/.catch)
      } catch (_) {}
    }

    /* ⚠️ WYSTAWIONE ŚWIADOMIE I WĄSKO. Jedyny obecny odbiorca to
       `WATCH._zapiszSladPominietych` — trwały ślad po wierszach pominiętych przy
       imporcie, których inaczej nie da się odzyskać po zniknięciu toasta.
       Kto tu dopisuje kolejne wołanie: cap 10/load i dedup 60 s obowiązują też
       Ciebie, a `kind` ma być NOWY, żeby dało się odfiltrować w przeglądzie. */
    window._logKlienta = _logClientError;

    /* 19.11 SZUM CHROME: wejście ze strony z `@view-transition{navigation:auto}` (theme.css) na stronę bez niego (bieg.html, dla-fabianka.html)
       Chrome kończy odrzuceniem „InvalidStateError: Transition was aborted because of invalid state. ViewTransition opt-in disabled”.
       To odrzucenie należy do przeglądarki: `pagereveal.viewTransition` jest wtedy null, więc strona nie ma do czego podpiąć .catch (handler pagereveal wyżej
       tego nie obejmuje). Odtworzone w Chrome 157 na dwóch stronach-atrapach; skutek dla człowieka żaden (tylko bez animacji wejścia).
       Na Androidzie w TEJ SAMEJ sekundzie przychodzi czasem „Script error.” bez źródła (18–19.11: 12 z 12 przy tym odrzuceniu).
       Pomijamy dokładnie ten wariant odrzucenia i taki „Script error.” w oknie ±2 s od niego; inne odrzucenia przejść (skipped, aborted bez „opt-in disabled”)
       i każdy „Script error.” bez sąsiada idą do client_errors jak dotąd. */
    var _vtSzumT = -1e15;   // chwila ostatniego odrzucenia „opt-in disabled”
    function _szumPrzejscia(r) { try { return !!r && r.name === 'InvalidStateError' && /ViewTransition opt-in disabled/.test(String(r.message || '')); } catch (_) { return false; } }
    function _sasiadSzumu(t) { return Math.abs(t - _vtSzumT) < 2000; }

    // 5. handlery — addEventListener (addytywny, nie nadpisuje window.onerror=)
    window.addEventListener('error', function(e){
      if (!e.message && !e.error) return;                   // resource 404 (<img>/<script>) — nie JS-error, nie zaśmiecaj
      var o = { kind:'error', message:e.message, source:e.filename, lineno:e.lineno, colno:e.colno, stack: e.error && e.error.stack };
      if (e.message === 'Script error.' && !e.filename) {     // bez źródła: zapis dopiero po 2 s, gdy obok nie było odrzucenia przejścia
        var t0 = Date.now();
        if (_sasiadSzumu(t0)) return;
        setTimeout(function(){ if (!_sasiadSzumu(t0)) _logClientError(o); }, 2000);
        return;
      }
      _logClientError(o);
    });
    window.addEventListener('unhandledrejection', function(e){
      var r = e.reason;
      if (_szumPrzejscia(r)) { _vtSzumT = Date.now(); try { e.preventDefault(); } catch (_) {} return; }   // szum Chrome (wyżej): bez wpisu i bez czerwieni w konsoli
      /* 23.11 (blizna-347): nazwa błędu razem z komunikatem („AbortError: Transition was skipped”) — bez niej nie dało się ustalić, co odrzuciło */
      var tresc = (r && r.message) ? ((r.name ? String(r.name) + ': ' : '') + r.message) : String(r);
      _logClientError({ kind:'unhandledrejection', message: tresc, source:null, lineno:null, colno:null, stack: r && r.stack });
    });
  })();
})();

/* ===== WYZWANIA (31.10.2026, Dziś v2 A2b): JEDNO źródło list, rotacji i postępu wyzwań ===== */
/* Do 31.10 wszystko żyło w closure loadChallenges() w wyzwania.html. Kafel „Wyzwania" (Dziś, Profil) pokazuje   */
/* % najbliższego ukończenia — liczony tutaj, tą samą funkcją co paski na wyzwania.html (blizna-60: brak kopii).  */
/* postep(logi, teraz): logi z training_logs od 1. dnia miesiąca (bez __badge__); klucze jak w wyzwania.html:     */
/* id wyzwania tygodniowego i 'm_' + id miesięcznego.                                                            */
window.WYZWANIA = (function(){
    const WEEKLY = [

      {id:'tydzien_mocy',   badge:'tydzien_mocy',   title:'Tydzień mocy',       desc:'3 treningi w tym tygodniu',   target:3,  unit:'treningi', kind:'sessions',color:'#e8a040'},

      {id:'5_dni_ruchu',    badge:'5_dni_ruchu',     title:'5 dni ruchu',        desc:'5 dni z treningiem w tym tygodniu', target:5, unit:'dni',  kind:'days',    color:'#5090e0'},

      {id:'weekend_runner', badge:'weekend_runner',  title:'Weekend runner',     desc:'2 treningi w weekend',        target:2,  unit:'sesje',    kind:'weekend', color:'#9a6fe8'},

      {id:'20km_tydzien',   badge:'20km_tydzien',    title:'20 km / tydzień',    desc:'20 km od poniedziałku',       target:20, unit:'km',       kind:'km',      color:'#3db870'},

      {id:'40km_tydzien',   badge:'40km_tydzien',    title:'40 km / tydzień',    desc:'40 km od poniedziałku',       target:40, unit:'km',       kind:'km',      color:'#e8b840'},

      {id:'60km_tydzien',   badge:'60km_tydzien',    title:'60 km / tydzień',    desc:'60 km od poniedziałku',       target:60, unit:'km',       kind:'km',      color:'#FC4C02'},

      {id:'80km_tydzien',   badge:'80km_tydzien',    title:'80+ km / tydzień',   desc:'80 km od poniedziałku',       target:80, unit:'km',       kind:'km',      color:'#ff4444'},

      {id:'szybki_tydzien', badge:'szybki_tydzien',  title:'Dwa akcenty',       desc:'2× tempo lub interwały',      target:2,  unit:'akcenty',  kind:'jakosc',   color:'#FC4C02'},

      {id:'3_dni_pod_rzad', badge:'3_dni_pod_rzad',  title:'3 dni pod rząd',     desc:'3 kolejne dni treningów',     target:3,  unit:'dni',      kind:'streak',  color:'#e8b840'},

      {id:'forma_rosnie',   badge:'forma_rosnie',    title:'Forma rośnie',       desc:'4 treningi w tym tygodniu',   target:4,  unit:'treningi', kind:'sessions',color:'#3db870'},

      {id:'bez_skipa',      badge:'bez_skipa',       title:'Bez skipa',          desc:'4 dni, żadnej przerwy >2 dni', target:4,  unit:'dni',      kind:'altdays', color:'#aac8ff'},

      {id:'mieszany_ogien', badge:'mieszany_ogien',  title:'Mieszany ogień',     desc:'Easy + Tempo + Interwały',    target:3,  unit:'typy',     kind:'mix',     color:'#FC4C02'},

    ];



    // Wyzwania miesięczne — powiązane z odznakami

    const MONTHLY = [

      {id:'50km_miesiaca',  badge:'50km_miesiaca',  title:'50 km miesiąca',    desc:'50 km w tym miesiącu',       target:50,  unit:'km',       kind:'mkm',     color:'#3db870'},

      {id:'100km_miesiaca', badge:'100km_miesiaca', title:'100 km miesiąca',   desc:'100 km w tym miesiącu',      target:100, unit:'km',       kind:'mkm',     color:'#e8b840'},

      {id:'200km_miesiaca', badge:'200km_miesiaca', title:'200 km miesiąca',   desc:'200 km w tym miesiącu',      target:200, unit:'km',       kind:'mkm',     color:'#FC4C02'},

      {id:'15_treningow',   badge:'15_treningow',   title:'15 treningów',      desc:'15 treningów w miesiącu',    target:15,  unit:'treningi', kind:'msess',   color:'#5090e0'},

      {id:'20_treningow',   badge:'20_treningow',   title:'20 treningów',      desc:'20 treningów w miesiącu',    target:20,  unit:'treningi', kind:'msess',   color:'#9a6fe8'},

      {id:'maraton_m',      badge:'maraton_m',      title:'Maraton miesiąca',  desc:'42 km łącznie w miesiącu',   target:42,  unit:'km',       kind:'mkm',     color:'#e8a040'},

    ];
  function okres(teraz){
    var now = teraz || new Date();
    var dow = now.getDay() === 0 ? 6 : now.getDay() - 1; // 0=pn
    var wS = new Date(now); wS.setDate(now.getDate() - dow); wS.setHours(0,0,0,0);
    var mS = new Date(now.getFullYear(), now.getMonth(), 1);
    var weekNum = Math.floor((wS - new Date(wS.getFullYear(),0,1)) / 604800000);
    return { wS: wS, mS: mS, weekNum: weekNum };
  }
  // 3 tygodniowe (rotacja) + 2 miesięczne (rotacja)
  function aktywne(teraz){
    var o = okres(teraz), weekNum = o.weekNum;
    /* blizna-437: wyzwania miesięczne zmieniają się z miesiącem kalendarzowym (było: co 4 tygodnie roku, czyli w środku miesiąca,
       choć postęp liczy się od 1. dnia miesiąca). */
    var mi = o.mS.getFullYear() * 12 + o.mS.getMonth();
    return { wS: o.wS, mS: o.mS,
      tydzien: [WEEKLY[weekNum % WEEKLY.length], WEEKLY[(weekNum + 3) % WEEKLY.length], WEEKLY[(weekNum + 7) % WEEKLY.length]],
      miesiac: [MONTHLY[mi % MONTHLY.length], MONTHLY[(mi + 1) % MONTHLY.length]] };
  }
  function postep(all, teraz){
    all = all || [];
    var wS = okres(teraz).wS;
    var wl = all.filter(function(l){ return new Date(l.logged_at) >= wS; });
    /* ⚠️ KM JAK W PRZYZNAWANIU (checkBadges, zawodnik.html): tydzień i (od 1.11.2026) miesiąc liczą TYLKO biegi (isRunType).
       Do 31.10 dwie kopie liczyły inaczej: zawodnik.html obie sumy z biegów, wyzwania.html obie ze wszystkiego — pasek
       rozjeżdżał się z odznaką (rower dobijał tydzień do 100 %, a odznaka nie przychodziła). Asymetria tydzień/miesiąc
       to był stan PRZYZNAWANIA do 1.11 (zaległość z 31.10) — od 1.11 miesiąc też tylko z biegów, w obu miejscach naraz. */
    var bieg = function(l){ return window.isRunType ? window.isRunType(l.training_type) : true; };
    var wkm = wl.reduce(function(s,l){ return s+(bieg(l) ? (parseFloat(l.distance_km)||0) : 0); }, 0);
    var mkm = all.reduce(function(s,l){ return s+(bieg(l) ? (parseFloat(l.distance_km)||0) : 0); }, 0);   // 1.11: miesiąc też tylko biegi (blizna-90)
    var wsess = wl.length, msess = all.length;
    var wknd = wl.filter(function(l){ var d = new Date(l.logged_at).getDay(); return d===6||d===0; }).length;
    /* „Dwa akcenty" liczy JEDNOSTKI JAKOSCIOWE, nie same tempowe: generator planu daje JEDEN akcent na tydzien
       i na przemian Tempo/Interwaly, wiec wyzwanie wymagajace dwoch TEMPOWYCH przeczylo planowi. */
    /* blizna-436: rodzaj biegu ze wspólnej reguły (rodzajBiegu), nie z porównania napisu — jak w przyznawaniu odznak. */
    var rodz = function(l){ return window.rodzajBiegu(l.training_type); };
    var wJakosc = wl.filter(function(l){ var r = rodz(l); return r==='tempo' || r==='interwaly'; }).length;
    /* blizna-437: dzień treningu w dobie WARSZAWSKIEJ, jak w przyznawaniu odznak (było: data UTC z napisu — trening po północy
       wpadał karcie w poprzedni dzień, a odznace w bieżący). */
    var wDays = Array.from(new Set(wl.map(function(l){ return window._dzienWaw(l.logged_at); }))).sort();
    /* Najwieksza przerwa miedzy dniami z treningiem — „bez_skipa" mierzy REGULARNOSC, nie sume dni. */
    var wLuka = 0;
    for (var i = 1; i < wDays.length; i++) {
      var l2 = Math.round((new Date(wDays[i]) - new Date(wDays[i-1])) / 86400000);
      if (l2 > wLuka) wLuka = l2;
    }
    var streak = 0, prev = null;
    wDays.forEach(function(d){
      if (!prev) { streak = 1; }
      else { streak = Math.round((new Date(d)-new Date(prev))/86400000)===1 ? streak+1 : 1; }
      prev = d;
    });
    function wProg(ch){
      if (ch.kind==='km')       return wkm;
      if (ch.kind==='sessions') return wsess;
      if (ch.kind==='days')     return wDays.length;   /* blizna-437: „5 dni ruchu" liczy DNI, nie wpisy */
      if (ch.kind==='weekend')  return wknd;
      if (ch.kind==='streak')   return streak;
      if (ch.kind==='jakosc')   return wJakosc;   /* tempo LUB interwaly */
      /* ⚠️ POSTEP POKAZUJE DNI, ale prog zalicza sie TYLKO przy zachowanej regularnosci — przerwa dluzsza
         niz 2 dni trzyma postep pod progiem. */
      if (ch.kind==='altdays')  return wLuka <= 2 ? wDays.length : Math.min(wDays.length, ch.target - 1);
      if (ch.kind==='mix') {
        var types = new Set(wl.map(rodz));
        return [types.has('spokojny'),types.has('tempo'),types.has('interwaly')].filter(Boolean).length;
      }
      return 0;
    }
    var progMap = {};
    WEEKLY.forEach(function(ch){ progMap[ch.id] = wProg(ch); });
    MONTHLY.forEach(function(ch){ progMap['m_'+ch.id] = ch.kind==='mkm' ? mkm : msess; });
    return progMap;
  }
  function pct(ch, prog){ return Math.min(100, Math.round((prog||0) / ch.target * 100)); }
  /* Kafel: % NAJBLIŻSZEGO ukończenia (< 100) spośród aktywnych. Wszystkie ukończone albo brak logów → null
     (kafel bez sygnału — nie „0 %", LEKCJA „nie wiem ≠ nic"). */
  function najblizsze(all, teraz){
    var A = aktywne(teraz), p = postep(all, teraz), best = null;
    A.tydzien.forEach(function(ch){ var v = pct(ch, p[ch.id]); if (v > 0 && v < 100 && (best === null || v > best)) best = v; });
    A.miesiac.forEach(function(ch){ var v = pct(ch, p['m_'+ch.id]); if (v > 0 && v < 100 && (best === null || v > best)) best = v; });
    return best;
  }
  return { WEEKLY: WEEKLY, MONTHLY: MONTHLY, okres: okres, aktywne: aktywne, postep: postep, pct: pct, najblizsze: najblizsze };
})();

/* ===== KAFLE (31.10.2026, Dziś v2 A2b): sygnały kafli Dziś i Profilu ===== */
/* Zasada (Dzis-v2-A2-G5-projekt.md pkt 0): kafel pokazuje LICZBĘ albo KROPKĘ, nigdy obie, i NIC, gdy nie ma czego    */
/* pokazać — żadnych „0", żadnych kropek z braku danych (LEKCJA „nie wiem ≠ nic"): błąd zapytania = brak sygnału.    */
/* Źródła (ZWIAD 31.10 + decyzje Filipa):                                                                             */
/*   cialo    — liczba sesji ćwiczeń (training_logs source='circuit') od poniedziałku; 0 → nic                          */
/*   wyzwania — % najbliższego ukończenia (< 100) z WYZWANIA.najblizsze; brak → nic                                     */
/*   odznaki  — kropka „nowa", gdy achievements > localStorage odznaki_widziane (pierwszy raz: zapis, bez kropki)       */
/*   starty   — dni do najbliższego celu z race_goals (czytajRaceGoals); bez celu → nic, a na Dziś wraca #starty-dot      */
/*   czat     — liczba nieprzeczytanych OD ZNAJOMYCH (peer_messages); od trenera zostaje na dzwonku                     */
/* Liczone raz przy wejściu i po powrocie z tła (visibilitychange) — bez pollingu.                                     */
window.KAFLE = (function(){
  var KLUCZ_ODZNAK = 'odznaki_widziane';
  function dzisWaw(){ try { return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw'}).format(new Date()); } catch(e){ return new Date().toISOString().slice(0,10); } }
  function dniDo(dataStr, dzis){
    var a = Date.UTC(+dzis.slice(0,4), +dzis.slice(5,7)-1, +dzis.slice(8,10));
    var b = Date.UTC(+dataStr.slice(0,4), +dataStr.slice(5,7)-1, +dataStr.slice(8,10));
    return Math.round((b - a) / 86400000);
  }
  /* Czyste reguły (blizna-60) — wejście to surowe dane, wyjście {liczba, jednostka} | {kropka} | null. */
  var reguly = {
    cialo: function(n){ return (typeof n === 'number' && n > 0) ? { liczba: n } : null; },
    wyzwania: function(pct){ return (typeof pct === 'number' && pct > 0 && pct < 100) ? { liczba: pct, jednostka: '%' } : null; },
    odznaki: function(teraz, widziane){ return (typeof teraz === 'number' && typeof widziane === 'number' && teraz > widziane) ? { kropka: true, nowe: true } : null; },
    starty: function(cele, dzis){
      var best = null;
      (cele || []).forEach(function(g){
        var d = String((g && g.date) || '').slice(0,10); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
        var n = dniDo(d, dzis); if (n >= 0 && (best === null || n < best)) best = n;
      });
      return best === null ? null : (best === 0 ? { liczba: 'dziś' } : { liczba: best, jednostka: 'd' });
    },
    czat: function(n){ return (typeof n === 'number' && n > 0) ? { liczba: n > 99 ? '99+' : n } : null; }
  };
  function czytajWidziane(){ try { var v = localStorage.getItem(KLUCZ_ODZNAK); return v == null ? null : +v; } catch(e){ return null; } }
  function zapiszWidziane(n){ try { if (typeof n === 'number') localStorage.setItem(KLUCZ_ODZNAK, String(n)); } catch(e){} }
  async function policz(athleteId){
    var sb = window.sb; var wynik = { cialo:null, wyzwania:null, odznaki:null, starty:null, czat:null };
    if (!sb || !athleteId) return wynik;
    var A = window.WYZWANIA ? window.WYZWANIA.aktywne(new Date()) : null;
    var prosby = [
      A ? sb.from('training_logs').select('id', { count:'exact', head:true }).eq('athlete_id', athleteId).eq('source', 'circuit').gte('logged_at', A.wS.toISOString()) : { error: true },
      A ? sb.from('training_logs').select('distance_km,logged_at,training_type,pace').not('training_type','like','__badge__%').eq('athlete_id', athleteId).gte('logged_at', A.mS.toISOString()) : { error: true },
      sb.from('achievements').select('badge_id', { count:'exact', head:true }).eq('athlete_id', athleteId),
      sb.from('athletes').select('race_goals').eq('id', athleteId).maybeSingle(),
      sb.from('peer_messages').select('id', { count:'exact', head:true }).eq('to_id', athleteId).eq('read', false)
    ];
    var r = await Promise.all(prosby.map(function(p){ return Promise.resolve(p).then(function(x){ return x || { error: true }; }, function(){ return { error: true }; }); }));
    if (!r[0].error) wynik.cialo = reguly.cialo(r[0].count);
    if (!r[1].error && window.WYZWANIA) wynik.wyzwania = reguly.wyzwania(window.WYZWANIA.najblizsze(r[1].data || [], new Date()));
    if (!r[2].error && typeof r[2].count === 'number') {
      var w = czytajWidziane();
      if (w === null) zapiszWidziane(r[2].count);          // pierwszy raz: punkt odniesienia, bez kropki
      else wynik.odznaki = reguly.odznaki(r[2].count, w);
    }
    if (!r[3].error && r[3].data && window.czytajRaceGoals) wynik.starty = reguly.starty(window.czytajRaceGoals(r[3].data.race_goals, 'KAFLE.starty').cele, dzisWaw());
    if (!r[4].error) wynik.czat = reguly.czat(r[4].count);
    return wynik;
  }
  /* Rysuje sygnał w kaflu [data-kafel=<slug>]. Tekst przez textContent (bez innerHTML). Zwraca true, gdy coś narysował. */
  function pokaz(root, slug, s){
    var el = (root || document).querySelector('[data-kafel="' + slug + '"]'); if (!el) return false;
    var stary = el.querySelector('.kafel-syg'); if (stary) stary.remove();
    el.classList.remove('kafel-nowe', 'kafel-ma-liczbe');
    if (!s) return false;
    var span = document.createElement('span');
    if (s.kropka) { span.className = 'kafel-syg kafel-syg--kropka'; span.setAttribute('aria-label', 'nowe'); if (s.nowe) el.classList.add('kafel-nowe'); }
    else { span.className = 'kafel-syg kafel-syg--liczba'; span.textContent = String(s.liczba) + (s.jednostka ? (s.jednostka === '%' ? '%' : ' ' + s.jednostka) : ''); el.classList.add('kafel-ma-liczbe'); }
    el.appendChild(span);
    return true;
  }
  async function odswiez(root, athleteId){
    var s = await policz(athleteId);
    Object.keys(s).forEach(function(k){ pokaz(root, k, s[k]); });
    /* Starty na Dziś: liczba wypiera kropkę „nowe od znajomych" — nigdy obie. */
    var dot = document.getElementById('starty-dot'); if (dot && s.starty) dot.style.display = 'none';
    return s;
  }
  var _sluchacz = null;
  function podepnij(root, athleteIdFn){
    var go = function(){ var id = typeof athleteIdFn === 'function' ? athleteIdFn() : athleteIdFn; if (id) odswiez(root, id); };
    go();
    if (!_sluchacz) { _sluchacz = function(){ if (document.visibilityState === 'visible') go(); }; document.addEventListener('visibilitychange', _sluchacz); }
  }
  return { reguly: reguly, policz: policz, pokaz: pokaz, odswiez: odswiez, podepnij: podepnij, zapiszWidziane: zapiszWidziane, KLUCZ_ODZNAK: KLUCZ_ODZNAK };
})();

/* ===== BANERY: wspólny komponent hero widoków (E3 → 31.10.2026) ===== */
/* Znacznik <section class="bm-hero" data-bm-hero="<widok>"> stoi STATYCZNIE w HTML strony, CSS w theme.css —   */
/* wysokość jest znana od pierwszego malowania, więc dołożenie obrazu nie przesuwa układu. ozyw() dokłada obraz   */
/* WYŁĄCZNIE widokom z FLOTA/STALE: lista w kodzie zamiast sprawdzania w przeglądarce, bo każde sprawdzenie        */
/* (HEAD, Image(), image-set) i tak wysyła żądanie, a Chrome loguje 404 brakującego pliku na czerwono.            */
/* Nowy obraz = plik w repo + JEDNA pozycja tutaj. Brak pozycji = gradient z akcentu, zero żądań.                 */
/* LUK-TYGODNIA: FLOTA 'tydzien' = 7 scen wg dnia (pn=01..nd=07, 08rez poza rotacją); trener = rolująca %6.       */
/* img.onerror → obraz znika, zostaje gradient (bez przesunięcia — sekcja ma stałą wysokość).                     */
/* Flota w MAIN repo assets/ui/banery i assets/ui/naglowki (ścieżka względna, NIE assetUrl/biegamy-assets).       */
window.BANERY = (function(){
  var FLOTA = { login:'tydzien', index:'tydzien', races:'tydzien', wyzwania:'tydzien', statystyki:'tydzien', odznaki:'tydzien', radio:'tydzien', trener:6 };
  var STALE = {
    kalendarz:'assets/ui/naglowki/naglowek-kalendarz.webp', raporty:'assets/ui/naglowki/naglowek-raporty.webp',
    nutrition:'assets/ui/naglowki/naglowek-nutrition.webp', ankieta:'assets/ui/naglowki/naglowek-ankieta.webp',
    compare:'assets/ui/naglowki/naglowek-compare.webp'
  };
  var POZYCJA = { kalendarz:'center 45%', raporty:'center 30%', nutrition:'center 30%', ankieta:'center 30%', compare:'center 40%' };
  /* PEJZAŻE (31.10.2026, Grafiki v4 / G3): 10 widoków z .bm-hero bierze pejzaż dnia 21:9 z biegamy-assets
     (pejzaz-NN.jpg, SOLO.pejzazDnia — pora roku dnia, własna historia). Indeks w STRONY = przesunięcie strony.
     Stary obraz (FLOTA/STALE) zostaje jako zapas: PEJZAZE_N = 0 albo brak SOLO → stary URL od razu;
     błąd ładowania pejzażu → img.onerror podmienia na stary URL, dopiero jego błąd zostawia gradient. */
  var PEJZAZE_N = 40;
  var STRONY = ['races','kalendarz','raporty','nutrition','odznaki','wyzwania','radio','compare','trener','ankieta'];
  var POZ_PEJZAZ = 'center 55%';
  var d = new Date();
  var dayNum = Math.floor((d.getTime() - d.getTimezoneOffset()*60000)/86400000);
  function pejzaz(page){
    var k = STRONY.indexOf(page); if (k < 0 || !(PEJZAZE_N > 0) || !window.SOLO || !window.SOLO.pejzazDnia || !window.assetUrl) return null;
    var n = window.SOLO.pejzazDnia(PEJZAZE_N, dayNum, k); if (!n) return null;
    return window.assetUrl('pejzaz-' + String(n).padStart(2,'0') + '.jpg');
  }
  function stary(page){
    if (STALE[page]) return STALE[page];
    var n = FLOTA[page]; if(!n) return null;
    var idx = (n==='tydzien') ? ((d.getDay()+6)%7 + 1) : (dayNum % n + 1);
    return 'assets/ui/banery/baner-' + page + '-' + String(idx).padStart(2,'0') + '.webp';
  }
  function src(page){ return pejzaz(page) || stary(page); }
  function dolozObraz(sekcja){
    if (sekcja.querySelector('.bm-hero-img')) return;
    var page = sekcja.getAttribute('data-bm-hero');
    var pz = pejzaz(page), zapas = stary(page), s = pz || zapas; if(!s) return;
    var img = document.createElement('img');
    img.className = 'bm-hero-img'; img.alt = ''; img.decoding = 'async';
    var poz = function(){ img.style.setProperty('--bm-hero-poz', (pz && img.src.indexOf('pejzaz-') >= 0) ? POZ_PEJZAZ : (POZYCJA[page] || 'center 38%')); };
    img.onload = function(){ img.classList.add('on'); };
    img.onerror = function(){
      if (pz && zapas && img.getAttribute('data-zapas') !== '1') { img.setAttribute('data-zapas','1'); pz = null; poz(); img.src = zapas; return; }
      img.remove(); sekcja.classList.remove('z-obrazem');
    };
    sekcja.classList.add('z-obrazem');
    sekcja.insertBefore(img, sekcja.firstChild);
    img.src = s; poz();
  }
  function ozyw(root){
    (root || document).querySelectorAll('[data-bm-hero]').forEach(dolozObraz);
  }
  /* Wersja dynamiczna dla stron bez statycznego znacznika (dziś nikt jej nie woła — wszystkie widoki mają znacznik). */
  function hero(page, tytul, opis){
    var el = document.createElement('section'); el.className = 'bm-hero'; el.setAttribute('data-bm-hero', page);
    var tr = document.createElement('div'); tr.className = 'bm-hero-tresc';
    var h = document.createElement('h1'); h.className = 'bm-hero-tytul'; h.textContent = tytul || ''; tr.appendChild(h);
    if (opis) { var p = document.createElement('p'); p.className = 'bm-hero-opis'; p.textContent = opis; tr.appendChild(p); }
    el.appendChild(tr); dolozObraz(el);
    return el;
  }
  function mount(sel, page, tytul, opis){
    var host = document.querySelector(sel); if(!host) return;
    host.appendChild(hero(page, tytul, opis));
  }
  /* else: mikrozadanie, nie od razu — SOLO (pejzazDnia) jest definiowane NIŻEJ w tym pliku; wywołanie wprost przy
     sb.js ładowanym po parsowaniu dokumentu dawałoby zawsze stary obraz. */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ ozyw(); });
  else Promise.resolve().then(function(){ ozyw(); });
  return { src:src, stary:stary, pejzaz:pejzaz, hero:hero, mount:mount, ozyw:ozyw, STRONY:STRONY, _dayNum:dayNum };
})();

/* ===== PUSTKA v1 (WIZUAL E4-P2): ilustrowane puste stany ===== */
/* dekoruj(temat, html): obraz pustki NAD oryginalnym komunikatem.  */
/* img onerror=remove -> brak pliku = stan wyglada jak dotad.       */
window.PUSTKA = (function(){
  function css(){
    if(document.getElementById('pustka-css')) return;
    var st=document.createElement('style'); st.id='pustka-css';
    st.textContent='.pustka-box{text-align:center}.pustka-box>img{width:128px;height:128px;object-fit:cover;border-radius:22px;display:block;margin:14px auto 2px;opacity:.92}';
    document.head.appendChild(st);
  }
  function dekoruj(temat, html){
    css();
    return '<div class="pustka-box"><img src="assets/ui/pustki/pustka-'+temat+'.webp" alt="" loading="lazy" onerror="this.remove()">'+(html||'')+'</div>';
  }
  return { dekoruj:dekoruj };
})();

/* ===== CYTAT (31.10.2026, „Dziś v2"): jedno ujawnienie słów ===== */
/* animuj(el, tekst, opts) — *słowo* → akcent (.cw.ak, CSS w theme.css). Zwraca Promise końca ujawnienia.     */
/* opts.krok (s/słowo, domyślnie .045), opts.odKiedy (ms zwłoki), opts.gdyWidoczny (start dopiero, gdy el      */
/* wjedzie w ekran — Motywacja dnia, Cytat dnia). Tekst jest escape'owany; reduced motion = krok 0, CSS        */
/* pokazuje wszystko od razu. Jedyne miejsce z tą animacją — hero „Dziś", Motywacja dnia, Cytat dnia.           */
window.CYTAT = (function(){
  function html(tekst){
    var esc = String(tekst == null ? '' : tekst).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    var i = 0, out = '';
    esc.split(/(\*[^*]+\*)/g).forEach(function(seg){
      if (!seg) return;
      var ak = seg.length > 1 && seg.charAt(0) === '*' && seg.charAt(seg.length - 1) === '*';
      var t = ak ? seg.slice(1, -1) : seg;
      t.split(/(\s+)/).forEach(function(tok){
        if (tok.trim() === '') { out += tok; return; }
        out += '<span class="cw' + (ak ? ' ak' : '') + '" style="--i:' + (i++) + '">' + tok + '</span>';
      });
    });
    return { html: out, slow: i };
  }
  function redukcja(){ try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function animuj(el, tekst, opts){
    opts = opts || {};
    if (!el) return Promise.resolve();
    var r = html(tekst), krok = redukcja() ? 0 : (opts.krok || .045);
    el.classList.remove('in'); el.classList.add('cyt');
    if (opts.krok) el.style.setProperty('--cyt-krok', opts.krok + 's');
    el.innerHTML = r.html;
    return new Promise(function(res){
      function odpal(){
        requestAnimationFrame(function(){ requestAnimationFrame(function(){ el.classList.add('in'); }); });
        setTimeout(res, r.slow * krok * 1000 + 450);
      }
      function start(){ setTimeout(odpal, opts.odKiedy || 0); }
      if (opts.gdyWidoczny && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function(ent){
          if (ent.some(function(e){ return e.isIntersecting; })) { io.disconnect(); start(); }
        }, { threshold: .35 });
        io.observe(el);
      } else start();
    });
  }
  return { animuj: animuj, html: html };
})();

/* ===== SOLO v1 (DOPASOWANIE): wybor kadru dnia wg treningu i pogody ===== */
/* Wymog Filipa: wszystkie kadry uzyte, ale zero konfliktow (upal->deszcz). */
/* 55% preferencji kontekstu / 45% wolny los; anty-powtorka 10; fallback = rotacja. */
window.SOLO = (function(){
  var TAGI = { 3:{p:'deszcz'},6:{p:'snieg'},11:{t:'regeneracja'},12:{p:'deszcz'},15:{p:'wiatr'},
    19:{t:'regeneracja'},20:{t:'dlugie'},28:{p:'upal'},
    31:{t:'interwaly'},32:{t:'interwaly'},33:{t:'interwaly'},34:{t:'tempo'},35:{t:'tempo'},
    36:{t:'regeneracja'},37:{t:'regeneracja'},38:{t:'regeneracja'},39:{t:'regeneracja'},40:{t:'regeneracja'},
    41:{t:'dlugie'},42:{t:'dlugie'},43:{t:'dlugie'},44:{t:'silownia'},45:{t:'silownia'},
    46:{p:'deszcz'},47:{p:'deszcz'},48:{p:'deszcz'},49:{p:'snieg'},50:{p:'snieg'},51:{p:'snieg'},
    52:{p:'upal'},53:{p:'upal'},54:{p:'upal'},55:{p:'wiatr'},56:{p:'wiatr'},57:{p:'mgla'},58:{p:'mgla'},
    59:{t:'tempo'},60:{t:'interwaly'},
    /* Grafiki v4 / G2 (31.10.2026): 66–89 z JAWNĄ porą s: — wzór dałby 4/7/7/6, a pula ma być 6 na porę.
       66–71 zima, 72–77 lato, 78–83 wiosna, 84–89 jesień; 72 i 84 to noce (n % 12) — podpisy nocne. */
    66:{s:'zima'},67:{s:'zima',p:'snieg'},68:{s:'zima'},69:{s:'zima'},70:{s:'zima',p:'snieg'},71:{s:'zima'},
    72:{s:'lato'},73:{s:'lato'},74:{s:'lato'},75:{s:'lato'},76:{s:'lato',p:'upal'},77:{s:'lato'},
    78:{s:'wiosna'},79:{s:'wiosna'},80:{s:'wiosna'},81:{s:'wiosna'},82:{s:'wiosna',p:'deszcz'},83:{s:'wiosna'},
    84:{s:'jesien'},85:{s:'jesien'},86:{s:'jesien',p:'mgla'},87:{s:'jesien'},88:{s:'jesien'},89:{s:'jesien'} };
  var WYKL = { upal:['deszcz','snieg'], deszcz:['upal','snieg'], snieg:['upal','deszcz'], mgla:['upal'] };
  function pogoda(){
    try{
      for(var i=0;i<sessionStorage.length;i++){
        var k=sessionStorage.key(i); if(!k||k.indexOf('weather:')!==0) continue;
        var c=JSON.parse(sessionStorage.getItem(k)||'null');
        var d=c&&c.data&&c.data.days&&c.data.days[0]; if(!d) continue;
        var wc=+d.weather_code||0, t=+(d.temp_max!=null?d.temp_max:(d.tmax!=null?d.tmax:d.temp))||null;
        if((wc>=71&&wc<=77)||wc===85||wc===86) return 'snieg';
        if((wc>=51&&wc<=67)||(wc>=80&&wc<=82)||wc>=95||(+d.precip_pct||0)>=60) return 'deszcz';
        if(wc===45||wc===48) return 'mgla';
        if(t!=null&&t>=25) return 'upal';
        return null;
      }
    }catch(e){}
    return null;
  }
  function typ(){
    var v='';
    try{ v=(window._todayTraining&&window._todayTraining.training_type)||''; }catch(e){}
    if(!v){ try{var c=JSON.parse(localStorage.getItem('solo_typ')||'null');
      var dz=new Date(); dz=new Date(dz.getTime()-dz.getTimezoneOffset()*60000).toISOString().slice(0,10);
      if(c&&c.d===dz) v=c.t||''; }catch(e){} }
    v=String(v).toLowerCase();
    if(/interwa|powtorzen|szybk/.test(v)) return 'interwaly';
    if(/regener|spokoj|rozbieg|trucht/.test(v)) return 'regeneracja';
    if(/dlug|wybieg/.test(v)) return 'dlugie';
    if(/tempo|prog|bc2|bc3/.test(v)) return 'tempo';
    if(/sil|gym|wzmacn/.test(v)) return 'silownia';
    return null;
  }
  function rnd(seed){ seed=(seed^61)^(seed>>>16); seed=(seed+(seed<<3))|0; seed^=seed>>>4;
    seed=(seed*0x27d4eb2d)|0; seed^=seed>>>15; return ((seed>>>0)%10000)/10000; }
  /* PORA ROKU (31.10.2026, „Dziś v2" B): każdy kadr ma porę roku (tag s:), dzień ma porę roku z daty w Warszawie,
     a kadr innej pory jest TWARDO wykluczony — jak pogoda. Do 31.10 SOLO znało tylko pogodę, więc kadr zimowy bez
     tagu p: mógł wypaść w lipcu. s: = p:snieg → zima, p:upal → lato, kadry nocne (n % 12 = 0) rotują po porach
     (12 wiosna, 24 lato, 36 jesień, 48 zima, 60 wiosna — inaczej wszystkie pięć byłyby wiosenne), reszta n % 4.
     Jawne s: w TAGI (od 66) wygrywa z wzorem — pula nowych numerów jest rozkładana ręcznie, 6 na porę.
     Ta sama funkcja wyznacza porę w prompcie generatora (tools/kadry/generuj-kadry.mjs czyta ją z tego pliku). */
  var PORY = ['wiosna','lato','jesien','zima'];
  function sezonKadru(n, tagi){ var tg=(tagi||TAGI)[n]||{}; return tg.s?tg.s:tg.p==='snieg'?'zima':tg.p==='upal'?'lato':n%12===0?PORY[(n/12-1)%4]:PORY[n%4]; }
  function sezonDnia(teraz){
    var m=0; try{ m=+new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',month:'numeric'}).format(teraz||new Date()); }catch(e){ m=(teraz||new Date()).getMonth()+1; }
    return (m>=3&&m<=5)?'wiosna':(m>=6&&m<=8)?'lato':(m>=9&&m<=11)?'jesien':'zima';
  }
  /* dopasujN (31.10.2026, „Dziś v2"): `ile` kadrów dnia. Wynik dnia jest ZAPAMIĘTANY (solo_dzien) — do 31.10 każde
     wejście dopisywało wylosowany kadr do solo_hist, a historia wykluczała go przy następnym, więc przeładowanie
     tego samego dnia dawało INNY kadr. Kolejność filtrów: pora roku (twardo) → pogoda (twardo) → anty-powtórka.
     Anty-powtórka = min(30, floor(pula pory / 2)) ostatnich kadrów — pula jednej pory to ~16, więc stałe 30
     wyczerpałoby ją w 5 dni. Pula NIGDY pusta: gdy anty-powtórka zjada wszystko, odpada anty-powtórka; gdy
     pogoda — odpada pogoda; gdy pora — cała pula. `teraz` (Date) tylko dla testów. */
  /* PULE (31.10.2026, Grafiki v4 / G3): każda pula ma WŁASNY wynik dnia i WŁASNĄ historię — pejzaże wołane przez
     te same klucze nadpisałyby kadry „Dziś" (solo_dzien) i zjadały ich anty-powtórkę. Pejzaż nie ma tagów: pora roku
     z samego wzoru (sezonKadru bez TAGI), bez wykluczeń pogody i bez preferencji typu treningu. */
  var PULE = { dzis:{ dzien:'solo_dzien', hist:'solo_hist', tagi:null }, pejzaz:{ dzien:'solo_dzien_pejzaz', hist:'solo_hist_pejzaz', tagi:{} } };
  function dopasujN(N, dayNum, ile, teraz, pulaId){
    ile = Math.max(1, (ile|0) || 1);
    var P=PULE[pulaId]||PULE.dzis, TG=P.tagi||TAGI;
    try{ var c=JSON.parse(localStorage.getItem(P.dzien)||'null');
      if(c&&c.d===dayNum&&c.N===N&&c.ile===ile&&Array.isArray(c.nr)&&c.nr.length) return c.nr.slice(); }catch(e){}
    var salt=0; try{ salt=+localStorage.getItem('solo_salt')||0;
      if(!salt){ salt=1+Math.floor(Math.random()*999983); localStorage.setItem('solo_salt',String(salt)); } }catch(e){}
    var hist=[]; try{ hist=JSON.parse(localStorage.getItem(P.hist)||'[]'); }catch(e){}
    var pog=P.tagi?null:pogoda(), tt=P.tagi?null:typ(), sez=sezonDnia(teraz);
    var wszystkie=[], sezonu=[];
    for(var n=1;n<=N;n++){ wszystkie.push(n); if(sezonKadru(n,TG)===sez) sezonu.push(n); }
    var limit=Math.min(30, Math.floor(sezonu.length/2));
    var ostatnie=hist.slice(-limit);
    function filtr(zbior, zPogoda, zHist){
      return zbior.filter(function(n){
        var tg=TG[n]||{};
        if(zPogoda&&pog&&WYKL[pog]&&tg.p&&WYKL[pog].indexOf(tg.p)>=0) return false;   /* twarde wykluczenie pogody */
        if(zHist&&limit>0&&ostatnie.indexOf(n)>=0) return false;                     /* anty-powtórka */
        return true;
      });
    }
    var pula=filtr(sezonu,true,true);
    if(pula.length<ile) pula=filtr(sezonu,true,false);
    if(!pula.length) pula=sezonu.slice();
    if(!pula.length) pula=wszystkie;
    var pref=pula.filter(function(n){ var tg=TG[n]||{}; return (tt&&tg.t===tt)||(pog&&tg.p===pog); });
    var wynik=[];
    for(var k=0;k<ile&&pula.length;k++){
      var r1=rnd(dayNum*2654435761+salt+k*7919), r2=rnd(dayNum*40503+salt*7+k*104729);
      var zbior=(pref.length&&r1<0.55)?pref:pula;
      var nn=zbior[Math.floor(r2*zbior.length)%zbior.length];
      wynik.push(nn);
      pula=pula.filter(function(x){ return x!==nn; }); pref=pref.filter(function(x){ return x!==nn; });
    }
    try{ hist=hist.concat(wynik); while(hist.length>30) hist.shift();
      localStorage.setItem(P.hist,JSON.stringify(hist));
      localStorage.setItem(P.dzien,JSON.stringify({ d:dayNum, N:N, ile:ile, nr:wynik })); }catch(e){}
    return wynik;
  }
  function dopasuj(N, dayNum){ return dopasujN(N, dayNum, 1)[0]; }
  /* pejzazDnia (G3): JEDEN pejzaż dnia z puli (własna historia), a strona `przes` dostaje pejzaż o `przes` dalej
     na liście pejzaży tej pory roku — 10 stron tego samego dnia widzi różne kadry, a wszystkie są z dzisiejszej pory.
     Pora ma ≥ 8 pejzaży przy N = 40, więc przy 10 stronach powtarzają się najwyżej dwie (wiosna). N = 0 → null. */
  function pejzazDnia(N, dayNum, przes, teraz){
    if(!(N>0)) return null;
    var baza=dopasujN(N, dayNum, 1, teraz, 'pejzaz')[0], sez=sezonKadru(baza,{}), lista=[];
    for(var n=1;n<=N;n++) if(sezonKadru(n,{})===sez) lista.push(n);
    var i=lista.indexOf(baza); if(i<0) return baza;
    return lista[(i+((przes|0)%lista.length)+lista.length)%lista.length];
  }
  return { dopasuj:dopasuj, dopasujN:dopasujN, pejzazDnia:pejzazDnia, sezonKadru:sezonKadru, sezonDnia:sezonDnia, _pogoda:pogoda, _typ:typ };
})();

// ════════════════════════════════════════════════════════════════════
// SHARECARD — panel karty do udostępnienia (własne tło + Udostępnij)
// ════════════════════════════════════════════════════════════════════
// Współdzielony przez zawodnik.html i kalendarz.html. Wcześniej żył w jednym
// pliku; wyniesiony tutaj, żeby poprawka kadrownika nie musiała trafiać w dwa
// miejsca — ten sam błąd co przy pace (6 kopii) i przy logice czatu.
//
//   SHARECARD.mount(slotId, log, { mozeEdytowac })
//
// log — obiekt z listy strony (musi mieć id, distance_km, card_bg_url).
//   Komponent MUTUJE log.card_bg_url po zmianie tła i przerysowuje panel.
//   To celowe: strona trzyma ten sam obiekt w swojej liście, więc zostaje
//   zsynchronizowana bez callbacku.
// mozeEdytowac — steruje WYŁĄCZNIE sekcją tła (dodaj/zmień/usuń).
//   Przycisk „Udostępnij" jest widoczny zawsze: trener ma prawo wygenerować
//   kartę podopiecznego, EF mu na to pozwala (403 dotyczy wyłącznie obcych).
//
// ZDARZENIA: wyłącznie addEventListener, ZERO inline onclick i zero funkcji
// eksportowanych na window. Pierwsza wersja używała onclick w innerHTML —
// handlery były na window i widoczne w konsoli (typeof === 'function'), przycisk
// istniał, a kliknięcie nie odpalało niczego. Inline handler zależy od
// rozwiązywania nazw w zasięgu globalnym i od tego, że nikt po drodze nie zjada
// zdarzenia; addEventListener wiąże funkcję bezpośrednio z węzłem i usuwa całą
// tę klasę awarii naraz.
window.SHARECARD = (function () {
  // Strefy tekstu na karcie — te same, na których mierzyliśmy bibliotekę teł.
  // Kadrownik obsługuje WYŁĄCZNIE własne zdjęcia, a te renderują się zawsze portretem
  // (EF wybiera układ po obecności card_bg_url). Zestaw standardowy byłby tu martwym kodem,
  // a martwy kod przy strefach pomiarowych to zaproszenie do mierzenia nie tego, co trzeba.
  //
  // Jeden zestaw stref zasila POMIAR jasności, ESKALACJĘ przyciemnienia, ODMOWĘ i SIATKĘ.
  // `mierz:false` = strefa pokazywana, ale niewchodząca do pomiaru (scrim trzyma je nisko).
  const UKLAD_KADR = {
    scrim: [[0, 0.30], [300, 0.10], [600, 0.14], [780, 0.72], [1350, 0.82]],   // zmierzone
    strefy: [
      { nazwa: 'logo',       x: 60, y: 100,  w: 360,  h: 130 },
      { nazwa: 'tozsamosc',  x: 60, y: 690,  w: 580,  h: 130 },
      { nazwa: 'bohater',    x: 60, y: 820,  w: 640,  h: 175 },
      { nazwa: 'podpis',     x: 60, y: 975,  w: 640,  h: 55  },
      { nazwa: 'statystyki', x: 60, y: 1050, w: 960,  h: 120, mierz: false },
      { nazwa: 'stopka',     x: 0,  y: 1180, w: 1080, h: 170, mierz: false },
    ],
  };
  const STREFY_MIERZONE = UKLAD_KADR.strefy.filter(function (s) { return s.mierz !== false; });
  const STREFA_TOZSAMOSC = UKLAD_KADR.strefy.find(function (s) { return s.nazwa === 'tozsamosc'; });

  const RUCH_PROG = 10;
  // Kolejne stopnie przyciemnienia: [siła lewego gradientu, jego zasięg w szerokości].
  const STOPNIE = [[0.88,0.66],[0.93,0.70],[0.96,0.74],[0.975,0.78],[0.985,0.82]];
  const PROG = 38;

  // CEL komponentu: {typ:'log'|'moment', id}. Wcześniej był wszyty `logId`, bo tło miał
  // wyłącznie trening. Od kiedy kamień też może mieć własne zdjęcie, ta sama ścieżka zapisu
  // musi trafiać raz do `training_logs`, raz do `delivered_moments` — stąd typ przy id,
  // a nie dwa równoległe pola, które trzeba sprawdzać w każdym miejscu z osobna.
  let _stan = { cel: null, slotId: null, log: null, mom: null, mozeEdytowac: true, onZamkniecie: null };
  function _celLog()    { return _stan.cel && _stan.cel.typ === 'log'    ? _stan.cel.id : null; }
  function _celMoment() { return _stan.cel && _stan.cel.typ === 'moment' ? _stan.cel.id : null; }
  // Ścieżka w Storage: prefiks `m-` dla momentu. UUID-y się nie zderzą, ale przy oglądaniu
  // bucketu trzeba widzieć, co jest czym — a `usunTlo` składa tę samą ścieżkę z identyfikatora.
  function _sciezkaTla(uid) {
    if (!_stan.cel) return null;
    return uid + '/' + (_stan.cel.typ === 'moment' ? 'm-' : '') + _stan.cel.id + '.jpg';
  }
  function _tabelaTla()  { return _stan.cel && _stan.cel.typ === 'moment' ? 'delivered_moments' : 'training_logs'; }
  function _biezaceTlo() {
    if (_stan.cel && _stan.cel.typ === 'moment') return _stan.mom && _stan.mom.card_bg_url;
    return _stan.log && _stan.log.card_bg_url;
  }
  let _crop = null;
  let _podgladUrl = null;
  let _plik = null;
  let _url = null;

  function powiadom(msg) {
    if (typeof window.toast === 'function') window.toast(msg);
    else console.warn('[SHARECARD]', msg);
  }

  // _stan ustawiany przy KLIKNIĘCIU, nie przy mount(). Dzięki temu jedna strona może
  // mieć wiele slotów (lista pięciu logów w „Dziś") — każdy przycisk domyka się nad
  // SWOIM logiem i dopiero klik przełącza stan komponentu. Naraz i tak otwarty jest
  // jeden podgląd, więc jeden _stan wystarcza; mapa stanów byłaby przebudową dotykającą
  // kalendarza i edycji, gdzie slot jest jeden i wszystko działa.
  //
  // opts.mozeEdytowac — czy w PODGLĄDZIE pokazać „Zmień tło" i „Usuń własne tło".
  // opts.kompakt      — wariant inline (bez ramki i pełnej szerokości), do wpięcia
  //                     w rząd istniejącej karty; wygląd inny, więc osobna opcja,
  //                     w odróżnieniu od mozeEdytowac:false, które daje ten sam efekt
  //                     co ewentualne „tylkoKarta" i dlatego nie doczekało się nazwy.
  function mount(slotId, log, opts) {
    const slot = document.getElementById(slotId);
    if (!slot) return;
    // EF odbija log bez distance_km błędem 422 — gasimy panel zamiast pokazywać błąd.
    if (!log || !log.id || log.distance_km == null) { slot.innerHTML = ''; return; }
    const mozeEdytowac = !opts || opts.mozeEdytowac !== false;
    const kompakt = !!(opts && opts.kompakt);

    // Sekcja tła zniknęła z panelu: zmiana i usuwanie żyją w PODGLĄDZIE, gdzie widać
    // efekt. Jedno miejsce zamiast dwóch.
    slot.innerHTML = kompakt
      ? '<button type="button" data-sc="share" style="display:inline-flex;align-items:center;gap:4px;font-size:10px;font-family:DM Sans,sans-serif;color:var(--accent);background:none;letter-spacing:0.08em;border:1px solid rgba(212,80,26,0.3);padding:3px 10px;border-radius:6px;cursor:pointer;">Zobacz kartę</button>'
      : '<div style="border:1px solid var(--border);border-radius:12px;padding:12px;">'
        + '<button type="button" data-sc="share" class="btn btn-primary btn-sm" style="width:100%;">Zobacz kartę</button>'
        + '</div>';

    const bShare = slot.querySelector('[data-sc="share"]');
    if (bShare) bShare.addEventListener('click', function (e) {
      e.stopPropagation();                 // karta logu w „Dziś" ma własny onclick → editLog
      _stan = { cel: { typ: 'log', id: log.id }, slotId: slotId, log: log, mom: null, mozeEdytowac: mozeEdytowac };
      przygotujKarte(bShare);
    });
  }

  function przerysuj() {
    if (_stan.slotId && _stan.log) mount(_stan.slotId, _stan.log, { mozeEdytowac: _stan.mozeEdytowac });
  }

  // ── A. WŁASNE TŁO ───────────────────────────────────────────────
  // Input tworzony doraźnie zamiast ukrytego w panelu: dzięki temu „Zmień tło" działa
  // także z nakładki podglądu, gdzie panelu nie ma. Przy okazji znika footgun PWA —
  // świeży element nie potrzebuje resetu value, żeby drugi wybór tego samego pliku
  // odpalił change.
  function wybierzPlik(zPodgladu) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    document.body.appendChild(inp);
    inp.addEventListener('change', function () {
      const file = inp.files && inp.files[0];
      inp.remove();
      if (!file) return;
      const img = new Image();
      img.onload = function () { otworzKadrownik(img, !!zPodgladu); };
      img.onerror = function () { powiadom('Nie udało się otworzyć zdjęcia'); };
      img.src = URL.createObjectURL(file);
    });
    inp.click();
  }

  // Kadrownik: ramka 4:5, przesuwanie palcem, zoom szczypaniem albo suwakiem.
  function otworzKadrownik(img, zPodgladu) {
    const szer = Math.min(window.innerWidth - 40, 380);
    const wys = Math.round(szer * 1.25);
    const ov = document.createElement('div');
    ov.id = 'cb-crop';
    // 9700: NAD podglądem karty (9500), POD toastem (9999) i confetti (9998).
    // Zmierzone, nie zgadnięte — pasmo 9500–9999 jest poza tym puste w obu stronach.
    ov.style.cssText = 'position:fixed;inset:0;z-index:9700;background:rgba(0,0,0,0.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px;';
    ov.innerHTML =
      '<div style="font-size:12px;color:var(--muted);font-family:DM Sans,sans-serif;">Przesuń i przybliż — kadr 4:5 · trzymaj twarze poza polami</div>'
      + '<canvas data-sc="canvas" width="' + szer + '" height="' + wys + '" style="border-radius:12px;touch-action:none;background:#000;"></canvas>'
      + '<input type="range" data-sc="zoom" min="100" max="300" value="100" style="width:' + szer + 'px;">'
      + '<div style="display:flex;gap:10px;">'
      + '<button type="button" data-sc="anuluj" class="btn btn-ghost btn-sm">Anuluj</button>'
      + '<button type="button" data-sc="ok" class="btn btn-primary btn-sm">Użyj tego kadru</button>'
      + '</div>'
      + '<div data-sc="wskazowka" style="font-size:11px;color:var(--accent);font-family:DM Sans,sans-serif;max-width:' + szer + 'px;text-align:center;line-height:1.5;min-height:15px;"></div>'
      + '<div data-sc="stan" style="font-size:11px;color:var(--muted);font-family:DM Sans,sans-serif;min-height:15px;text-align:center;line-height:1.5;"></div>';
    document.body.appendChild(ov);

    const c = ov.querySelector('[data-sc="canvas"]');
    const suwak = ov.querySelector('[data-sc="zoom"]');
    const wsk = ov.querySelector('[data-sc="wskazowka"]');
    const ctx = c.getContext('2d');
    const bazowa = Math.max(szer / img.width, wys / img.height);   // cover
    const st = { skala: bazowa, x: 0, y: 0, img: img, bazowa: bazowa, szer: szer, wys: wys, ov: ov, zPodgladu: !!zPodgladu };
    _crop = st;

    function ogranicz() {
      const w = img.width * st.skala, h = img.height * st.skala;
      st.x = Math.min(0, Math.max(szer - w, st.x));
      st.y = Math.min(0, Math.max(wys - h, st.y));
    }
    // SIATKA BEZPIECZNA — rysowana WYŁĄCZNIE na płótnie kadrownika, NIGDY w pliku.
    // Obraz do wgrania powstaje osobną ścieżką (zatwierdzKadr → własne płótno 1080×1350),
    // która o siatce nie wie. To ta sama zasada, którą złamał kiedyś podwójny scrim:
    // co służy do PATRZENIA, nie może trafić do RENDERU.
    function rysujSiatke() {
      const k = szer / 1080;
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(232,86,30,0.5)';
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      UKLAD_KADR.strefy.forEach(function (s) {
        ctx.fillRect(s.x * k, s.y * k, s.w * k, s.h * k);
        ctx.strokeRect(s.x * k + 0.5, s.y * k + 0.5, s.w * k - 1, s.h * k - 1);
      });
      ctx.restore();
    }
    function rysuj() {
      ogranicz();
      ctx.clearRect(0, 0, szer, wys);
      ctx.drawImage(img, st.x, st.y, img.width * st.skala, img.height * st.skala);
      // Podgląd rysuje TAKŻE scrim — ten sam, który dołoży EF. Bez niego kadrownik
      // pokazywałby zdjęcie jaśniejsze, niż wyjdzie karta, a przełącznik układu
      // przesuwałby tylko ramki i wybór byłby w ciemno. Scrim i siatka istnieją
      // WYŁĄCZNIE na płótnie podglądu; plik do wgrania powstaje osobną ścieżką,
      // która o obu nie wie (lekcja z podwójnego scrimu).
      scrim(ctx, szer, wys, UKLAD_KADR.scrim);
      rysujSiatke();
    }

    // Pomiar na PEŁNEJ rozdzielczości i na SUROWYM kadrze — dwie świadome decyzje:
    //  • próg opisuje piksele karty, a nie podglądu; pomniejszenie ~2,8× zjada wysokie
    //    częstotliwości i zaniżyłoby wynik tam, gdzie chodzi właśnie o drobny szczegół;
    //  • przyciemnienie tłumi gradienty, ale nie usuwa twarzy — mierząc po nim, podpowiedź
    //    milczałaby akurat na zdjęciach, dla których powstała.
    function odswiezWskazowke() {
      if (!wsk) return;
      const W = 1080, k2 = W / szer;
      const p = document.createElement('canvas'); p.width = W; p.height = 1350;
      const pc = p.getContext('2d', { willReadFrequently: true });
      pc.drawImage(img, st.x * k2, st.y * k2, img.width * st.skala * k2, img.height * st.skala * k2);
      const pomiary = STREFY_MIERZONE
        .filter(function (s) { return s.nazwa === 'tozsamosc' || s.nazwa === 'bohater'; })
        .map(function (s) { return { n: s.nazwa, r: ruchliwosc(pc, s) }; });
      // Ślad do kalibracji progu na SUROWYCH zdjęciach — jedyne, czego sweep dać nie mógł,
      // bo pliki w card-bg są już przyciemnione, a przyciemnienie tłumi gradienty.
      console.log('[kadr] ruchliwość: ' +
        pomiary.map(function (g) { return g.n + '=' + g.r.toFixed(2); }).join('  '));
      const gorace = pomiary.some(function (g) { return g.r > RUCH_PROG; });
      // PODPOWIEDŹ, nie blokada: przycisk „Użyj tego kadru" zostaje aktywny. Odmowa należy
      // wyłącznie do jasności — blokujemy nieczytelność, nie kompozycję.
      wsk.textContent = gorace
        ? 'W polu liczb jest dużo szczegółu. Przesuń zdjęcie, żeby twarz trafiła w wolne miejsce.'
        : '';
    }
    // Po geście, nie w trakcie: pełny render to ~1,4 MPx i przy każdej klatce przeciągania
    // zamieniłby płynne kadrowanie w szarpanie.
    function wskazowkaPoGescie() { clearTimeout(st.tWsk); st.tWsk = setTimeout(odswiezWskazowke, 150); }
    st.x = (szer - img.width * bazowa) / 2;
    st.y = (wys - img.height * bazowa) / 2;
    rysuj();
    wskazowkaPoGescie();   // pierwsza ocena kadru bez czekania na gest

    ov.querySelector('[data-sc="anuluj"]').addEventListener('click', zamknijKadrownik);
    ov.querySelector('[data-sc="ok"]').addEventListener('click', function () { zatwierdzKadr(ov); });

    let ostatni = null, dystStart = 0, skalaStart = 0;
    function srodek(t){ return { x:(t[0].clientX+t[1].clientX)/2, y:(t[0].clientY+t[1].clientY)/2 }; }
    function dyst(t){ return Math.hypot(t[0].clientX-t[1].clientX, t[0].clientY-t[1].clientY); }
    c.addEventListener('pointerdown', function(e){ c.setPointerCapture(e.pointerId); ostatni = { x:e.clientX, y:e.clientY }; });
    c.addEventListener('pointermove', function(e){
      if (!ostatni || (e.buttons === 0 && e.pointerType === 'mouse')) return;
      st.x += e.clientX - ostatni.x; st.y += e.clientY - ostatni.y;
      ostatni = { x:e.clientX, y:e.clientY }; rysuj();
    });
    c.addEventListener('pointerup', function(){ ostatni = null; wskazowkaPoGescie(); });
    c.addEventListener('touchstart', function(e){
      if (e.touches.length === 2) { ostatni = null; dystStart = dyst(e.touches); skalaStart = st.skala; }
    }, { passive:true });
    c.addEventListener('touchmove', function(e){
      if (e.touches.length !== 2 || !dystStart) return;
      e.preventDefault();
      const k = dyst(e.touches) / dystStart;
      const nowa = Math.max(bazowa, Math.min(bazowa * 3, skalaStart * k));
      const s = srodek(e.touches), r = c.getBoundingClientRect();
      const px = s.x - r.left, py = s.y - r.top;
      st.x = px - (px - st.x) * (nowa / st.skala);
      st.y = py - (py - st.y) * (nowa / st.skala);
      st.skala = nowa;
      suwak.value = Math.round(nowa / bazowa * 100);
      rysuj();
      wskazowkaPoGescie();
    }, { passive:false });
    suwak.addEventListener('input', function(){
      const nowa = bazowa * (parseInt(this.value, 10) / 100);
      const px = szer / 2, py = wys / 2;
      st.x = px - (px - st.x) * (nowa / st.skala);
      st.y = py - (py - st.y) * (nowa / st.skala);
      st.skala = nowa; rysuj();
      wskazowkaPoGescie();
    });
  }

  function zamknijKadrownik() {
    const ov = document.getElementById('cb-crop'); if (ov) ov.remove();
    _crop = null;
  }

  // Luminancja wg BT.709 — ta sama, na której mierzyliśmy bibliotekę teł.
  function jasnosc(ctx, s) {
    const d = ctx.getImageData(s.x, s.y, s.w, s.h).data;
    let suma = 0;
    for (let i = 0; i < d.length; i += 4) suma += 0.2126*d[i] + 0.7152*d[i+1] + 0.0722*d[i+2];
    return suma / (d.length / 4);
  }

  // Ruchliwość obrazu: średni moduł gradientu (różnica sąsiednich pikseli w poziomie
  // i pionie) na luminancji BT.709 — tej samej, na której mierzymy jasność. Co drugi piksel:
  // wynik zmienia się w trzeciej cyfrze, a pomiar jest cztery razy tańszy.
  function ruchliwosc(ctx, s) {
    const d = ctx.getImageData(s.x, s.y, s.w, s.h).data;
    const L = function (i) { return 0.2126*d[i] + 0.7152*d[i+1] + 0.0722*d[i+2]; };
    let suma = 0, n = 0;
    for (let y = 0; y < s.h - 1; y += 2) {
      for (let x = 0; x < s.w - 1; x += 2) {
        const i = (y * s.w + x) * 4;
        suma += Math.abs(L(i + 4) - L(i)) + Math.abs(L(i + s.w * 4) - L(i));
        n++;
      }
    }
    return n ? suma / n : 0;
  }

  function gradientBazowy(ctx, W, H, sila, zasieg) {
    const g1 = ctx.createLinearGradient(0, 0, W * zasieg, 0);
    g1.addColorStop(0, 'rgba(7,7,10,' + sila + ')');
    g1.addColorStop(1, 'rgba(7,7,10,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W * zasieg, H);
    const g2 = ctx.createLinearGradient(0, 810, 0, H);
    g2.addColorStop(0, 'rgba(7,7,10,0)');
    g2.addColorStop(1, 'rgba(7,7,10,0.70)');
    ctx.fillStyle = g2; ctx.fillRect(0, 810, W, H - 810);
  }

  // Jeden CIĄGŁY scrim — IDENTYCZNY z tym, który rysuje EF, żeby podgląd nie kłamał.
  // Poprzednio były dwie wstęgi (290–500 i 850–1130): na fotografii z fakturą wtapiały
  // się, ale na gładkim tle ich krawędzie czytały się jako doklejone prostokąty.
  // Bez powrotów do zera nie ma czego zobaczyć — czyta się jak winietowanie.
  // Scrim rysowany ze stopów AKTYWNEGO układu — identyczny z tym, który dokłada EF.
  // Stopy podane we współrzędnych płótna 1080×1350 i skalowane do wysokości podglądu,
  // żeby ta sama tablica opisywała pomiar i render.
  function scrim(ctx, W, H, stopy) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    stopy.forEach(function (st) { g.addColorStop(Math.min(1, st[0] / 1350), 'rgba(7,7,10,' + st[1] + ')'); });
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  async function zatwierdzKadr(ov) {
    const st = _crop; if (!st) return;
    const btn = ov.querySelector('[data-sc="ok"]'), stan = ov.querySelector('[data-sc="stan"]');
    btn.disabled = true; stan.textContent = 'Przetwarzam…';
    const W = 1080, H = 1350, k = W / st.szer;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });

    // Adaptacyjne przyciemnienie: eskalujemy siłę, aż wszystkie strefy zejdą pod próg.
    let uzyty = 0;
    for (let i = 0; i < STOPNIE.length; i++) {
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(st.img, st.x * k, st.y * k, st.img.width * st.skala * k, st.img.height * st.skala * k);
      gradientBazowy(ctx, W, H, STOPNIE[i][0], STOPNIE[i][1]);
      uzyty = i;
      if (STREFY_MIERZONE.every(function(s){ return jasnosc(ctx, s) <= PROG; })) break;
    }
    // Scrim NIE jest wypalany w pliku — służy wyłącznie do POMIARU. EF dokłada go
    // przy renderze, więc wypalenie dałoby scrim dwa razy: przy kryciu 0,76 u góry
    // efektywnie ~0,94, czyli niemal czerń. Mierzymy na kopii, wgrywamy oryginał
    // z samym gradientem bazowym — i wtedy pomiar odpowiada dokładnie temu, co
    // zobaczy użytkownik na karcie.
    const pomiar = document.createElement('canvas');
    pomiar.width = W; pomiar.height = H;
    const pctx = pomiar.getContext('2d', { willReadFrequently: true });
    pctx.drawImage(c, 0, 0);
    scrim(pctx, W, H, UKLAD_KADR.scrim);

    // Twarda odmowa: lepiej nie wypuścić karty niż wypuścić nieczytelną z naszym logo.
    // Odmowa WYŁĄCZNIE po jasności strefy tożsamości AKTYWNEGO układu — blokujemy
    // nieczytelność, nie kompozycję. Że układ ma znaczenie, wiemy z pomiaru: te same
    // piksele zdjęcia dają 65,3 w strefie standardowej i 44,4 w portretowej, przy progu 38.
    // Pomiar w złym miejscu przepuściłby kadr nieczytelny na gotowej karcie.
    if (jasnosc(pctx, STREFA_TOZSAMOSC) > PROG) {
      btn.disabled = false; stan.textContent = '';
      zamknijKadrownik();
      powiadom('To zdjęcie jest za jasne tam, gdzie stoi imię. Spróbuj innego kadru.');
      return;
    }

    stan.textContent = 'Wgrywam…';
    const blob = await new Promise(function(r){ c.toBlob(r, 'image/jpeg', 0.86); });
    const uid = window._authUid;
    if (!blob || !uid || !_stan.cel) { btn.disabled = false; stan.textContent = ''; powiadom('Nie udało się przygotować pliku'); return; }
    const sciezka = _sciezkaTla(uid);
    const { error: upErr } = await window.storageUploadRetry('card-bg', sciezka, blob, { upsert: true, contentType: 'image/jpeg' });
    if (upErr) { btn.disabled = false; stan.textContent = ''; powiadom('Nie udało się wgrać tła'); return; }
    const { data: urlData } = window.sb.storage.from('card-bg').getPublicUrl(sciezka);
    const url = urlData.publicUrl + '?t=' + Date.now();   // nowy hash w EF → nowa karta, stare linki żyją
    const { error: dbErr } = await window.sb.from(_tabelaTla()).update({ card_bg_url: url }).eq('id', _stan.cel.id);
    if (dbErr) { btn.disabled = false; stan.textContent = ''; powiadom('Nie udało się zapisać tła'); return; }

    if (_stan.log) _stan.log.card_bg_url = url;   // ten sam obiekt co w liście strony
    if (_stan.mom) _stan.mom.card_bg_url = url;
    const zPodgladu = st.zPodgladu;
    zamknijKadrownik();
    przerysuj();
    powiadom('Tło karty ustawione ✓' + (uzyty > 0 ? ' (przyciemnione)' : ''));
    // Wejście z podglądu: nakładka ZOSTAJE otwarta i przerysowuje się nową kartą.
    // Nowy ?t= w URL-u daje nowy hash8, więc EF wyrenderuje kartę od nowa,
    // a stara zostaje pod swoim kluczem — zgodnie z zasadą o żywych linkach.
    if (zPodgladu) await odswiezPodglad();
  }

  async function usunTlo(btn, zPodgladu) {
    if (!_stan.cel || !window._authUid) return;
    btn.disabled = true;
    await window.sb.storage.from('card-bg').remove([_sciezkaTla(window._authUid)]);
    const { error } = await window.sb.from(_tabelaTla()).update({ card_bg_url: null }).eq('id', _stan.cel.id);
    if (error) { btn.disabled = false; powiadom('Nie udało się usunąć tła'); return; }
    if (_stan.log) _stan.log.card_bg_url = null;
    if (_stan.mom) _stan.mom.card_bg_url = null;
    przerysuj();
    powiadom('Tło usunięte — karta wróci do domyślnego');
    if (zPodgladu) await odswiezPodglad();
  }

  // ── B. ZOBACZ KARTĘ → UDOSTĘPNIJ ────────────────────────────────
  // Krok 1 robi CAŁĄ pracę (render w EF + pobranie pliku) i otwiera podgląd.
  // Krok 2 — przycisk share W NAKŁADCE — jest czystym gestem, bo plik leży już
  // w pamięci, zanim nakładka się pojawi. To zarazem rozwiązanie problemu iOS,
  // który blokuje navigator.share, gdy między gestem a wywołaniem jest await.
  function pokazPodglad(blob) {
    if (_podgladUrl) URL.revokeObjectURL(_podgladUrl);
    _podgladUrl = URL.createObjectURL(blob);
    const szer = Math.min(window.innerWidth - 48, 340);
    const ov = document.createElement('div');
    ov.id = 'sc-podglad';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px;';
    ov.innerHTML =
      '<img src="' + _podgladUrl + '" alt="" style="width:' + szer + 'px;max-height:72vh;object-fit:contain;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,0.6);">'
      // DWA RZĘDY, nie cztery przyciski w jednym. Zmierzone w DM Sans 10 px z letter-spacing
      // 0,14em i paddingiem 2×16: ZAMKNIJ 84 + ZAPISZ 76 + ZMIEŃ TŁO 99 + UDOSTĘPNIJ 121
      // plus odstępy = ~410 px, a na iPhonie zostaje 350 (390 minus padding nakładki), na SE 335.
      // Poleganie na flex-wrap dałoby układ 3+1 zależny od szerokości ekranu; tu drugi rząd
      // jest jawny, a akcja główna dostaje pełną szerokość pod kciukiem.
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">'
      + '<button type="button" data-sc="zamknij" class="btn btn-ghost btn-sm">Zamknij</button>'
      + '<button type="button" data-sc="zapisz" class="btn btn-ghost btn-sm">Zapisz</button>'
      + (_stan.mozeEdytowac ? '<button type="button" data-sc="zmien" class="btn btn-ghost btn-sm">Zmień tło</button>' : '')
      + '</div>'
      + '<div style="display:flex;width:' + szer + 'px;">'
      + '<button type="button" data-sc="udostepnij" class="btn btn-primary btn-sm" style="width:100%;">Udostępnij ↗</button>'
      + '</div>'
      + (_iOS() ? '<div style="font-size:10px;color:var(--muted);font-family:DM Sans,sans-serif;text-align:center;max-width:' + szer + 'px;line-height:1.5;">Na iPhonie plik otwiera się zamiast zapisywać — przytrzymaj obraz i wybierz „Zapisz obraz".</div>' : '')
      + (_stan.mozeEdytowac && _biezaceTlo()
          ? '<button type="button" data-sc="usun" style="background:none;border:none;color:var(--muted);font-size:11px;font-family:DM Sans,sans-serif;cursor:pointer;text-decoration:underline;">Usuń własne tło</button>'
          : '')
      + '<div data-sc="stanPodgladu" style="font-size:11px;color:var(--muted);font-family:DM Sans,sans-serif;min-height:15px;"></div>';
    document.body.appendChild(ov);
    ov.querySelector('[data-sc="zamknij"]').addEventListener('click', zamknijPodglad);
    ov.querySelector('[data-sc="zapisz"]').addEventListener('click', zapisz);
    ov.querySelector('[data-sc="udostepnij"]').addEventListener('click', udostepnij);
    const bZmien = ov.querySelector('[data-sc="zmien"]');
    if (bZmien) bZmien.addEventListener('click', function () { wybierzPlik(true); });
    const bUsun = ov.querySelector('[data-sc="usun"]');
    if (bUsun) bUsun.addEventListener('click', function () { usunTlo(bUsun, true); });
  }

  function zamknijPodglad() {
    const o = document.getElementById('sc-podglad'); if (o) o.remove();
    if (_podgladUrl) { URL.revokeObjectURL(_podgladUrl); _podgladUrl = null; }
    // shown_at ustawia się przy ZAMKNIĘCIU, nie przy otwarciu: dopóki karta jest na ekranie,
    // moment nie jest „zobaczony". Callback odpala się dokładnie raz — zerujemy go PRZED
    // wywołaniem, więc podwójny klik w „Zamknij" nie zrobi dwóch zapisów.
    if (_stan.onZamkniecie) {
      const cb = _stan.onZamkniecie; _stan.onZamkniecie = null;
      try { cb(); } catch (e) { console.error('[SHARECARD] onZamkniecie:', e); }
    }
  }

  // Wspólne dla pierwszego otwarcia podglądu i odświeżenia po zmianie tła.
  // Zwraca blob karty albo null; NIE dotyka UI.
  async function pobierzKarte() {
    const { data: { session } } = await window.sb.auth.getSession();
    if (!session) throw new Error('brak sesji');
    const fnUrl = (window.SB_FN_URL || (window.SB_URL + '/functions/v1')) + '/share-card';
    // Karta momentu idzie INNĄ ścieżką w EF: {moment_id} zamiast {log_id}. Autoryzacja liczy
    // się tam po wierszu momentu, nie po logu — właściciel dostaje 403 dla momentu, którego
    // trener nie zatwierdził. Klient tego nie zakłada, tylko obsługuje (patrz pokazMoment).
    const cialo = _celMoment() ? { moment_id: _celMoment() } : { log_id: _celLog() };
    const res = await fetch(fnUrl, {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify(cialo)
    });
    const d = await res.json().catch(function () { return null; });
    if (!res.ok || !d || !d.url) {
      const err = new Error('ef');
      err.status = res.status;          // 403 = strukturalne (nie ma po co ponawiać), reszta = przejściowe
      throw err;
    }
    _url = d.url;
    return await (await fetch(d.url)).blob();
  }

  async function przygotujKarte(btn) {
    if (!_celLog()) { powiadom('Brak treningu do wygenerowania'); return; }
    btn.disabled = true;
    btn.textContent = 'Renderuję kartę…';
    // Pierwsza karta to cold start EF plus render — bez tej podpowiedzi wygląda
    // na zawieszenie. Kolejne wywołania dla tego samego logu idą z cache.
    // Próg 2500 ms wynika z POMIARU: ciepły render 1,74–1,82 s, zimny 3,42 s,
    // cache 0,73 s. Przy 1500 ms dopisek wyskakiwałby przy KAŻDEJ karcie i kłamał.
    const dopisek = setTimeout(function () {
      if (btn.disabled) {
        btn.innerHTML = 'Renderuję kartę…'
          + '<span style="display:block;font-size:9px;opacity:0.75;margin-top:2px;">Pierwsza karta trwa dłużej</span>';
      }
    }, 2500);
    try {
      const blob = await pobierzKarte();
      _plik = new File([blob], 'biegamy-karta.png', { type: 'image/png' });
      pokazPodglad(blob);
    } catch (e) {
      powiadom('Nie udało się przygotować karty');
    } finally {
      clearTimeout(dopisek);
      btn.disabled = false;
      btn.textContent = 'Zobacz kartę';
    }
  }

  // Po zmianie tła: nowy hash → nowa karta. Podgląd ma się PRZERYSOWAĆ, nie zamknąć —
  // użytkownik ma zobaczyć efekt swojej zmiany bez klikania od nowa.
  async function odswiezPodglad() {
    const ov = document.getElementById('sc-podglad');
    if (!ov) return;
    const img = ov.querySelector('img');
    const info = ov.querySelector('[data-sc="stanPodgladu"]');
    if (info) info.textContent = 'Renderuję nową kartę…';
    try {
      const blob = await pobierzKarte();
      _plik = new File([blob], 'biegamy-karta.png', { type: 'image/png' });
      if (_podgladUrl) URL.revokeObjectURL(_podgladUrl);
      _podgladUrl = URL.createObjectURL(blob);
      img.src = _podgladUrl;
      if (info) info.textContent = '';
    } catch (e) {
      if (info) info.textContent = '';
      powiadom('Nie udało się odświeżyć karty');
    }
  }

  // iOS traktuje `download` inaczej niż reszta świata: plik potrafi otworzyć się w karcie
  // zamiast trafić do Zdjęć. ⚠️ NIE ZWERYFIKOWANE NA URZĄDZENIU — detekcja steruje wyłącznie
  // podpowiedzią, więc błędne trafienie kosztuje jedną zbędną linijkę tekstu, nie działanie.
  function _iOS() {
    const ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
  }

  function zapisz() {
    // Pobieramy z BLOBA, nie z adresu w Storage. Atrybut `download` jest IGNOROWANY przy
    // zasobie z innego origin — przeglądarka po prostu otwiera plik zamiast go zapisać.
    // Blob jest same-origin, więc nazwa i zapis działają wszędzie tam, gdzie w ogóle działają.
    if (!_plik) { powiadom('Karta jeszcze się nie wczytała'); return; }
    const url = URL.createObjectURL(_plik);
    const a = document.createElement('a');
    a.href = url; a.download = 'biegamy-karta.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    powiadom(_iOS() ? 'Jeśli plik się otworzył — przytrzymaj i wybierz „Zapisz obraz"' : 'Karta zapisana');
  }

  function udostepnij() {
    // canShare sprawdzamy PRZED wywołaniem — brak wsparcia dla plików to nie
    // wyjątek, tylko normalny stan przeglądarki.
    if (_plik && navigator.canShare && navigator.canShare({ files: [_plik] })) {
      navigator.share({ files: [_plik] }).catch(function(e){
        if (e && e.name === 'AbortError') return;   // użytkownik anulował — to nie błąd
        powiadom('Nie udało się udostępnić');
      });
      return;
    }
    // Brak Web Share dla plików — spadamy do zapisu. Ta sama funkcja co przycisk „Zapisz",
    // żeby nie było dwóch ścieżek pobierania (stara używała adresu z innego origin, gdzie
    // atrybut `download` i tak jest ignorowany).
    zapisz();
  }

  // Karta MOMENTU — bez slotu i bez przycisku, wołana z banera w „Dziś".
  //
  // WŁASNE TŁO: dostępne WYŁĄCZNIE dla kamienia (zmiana decyzji z 6/8 — wtedy uznaliśmy,
  // że kamień dotyczy setek treningów, więc nie ma naturalnego zdjęcia; praktyka pokazała,
  // że kto przebiega tysiąc kilometrów, chce tam SWOJE zdjęcie). Pozostałe rodzaje idą
  // biblioteką — miesiąc powstaje z crona, więc nie ma momentu, w którym człowiek
  // wybrałby kadr, a pb i tydzień opisują wynik, nie człowieka.
  //
  // Typ czytamy Z BAZY, nie z argumentu: wołający mógłby się pomylić, a przycisk „Zmień tło"
  // przy karcie miesięcznej prowadziłby do zapisu, który EF i tak zignoruje.
  // WŁAŚCICIELSTWA nie sprawdzamy tutaj i nie musimy: UPDATE chroni RLS
  // (`dm_ath_mark_shown` — athlete_id musi należeć do auth.uid()), więc trener, który
  // widzi moment przez `dm_coach_sel`, nie zapisze tła nawet gdyby zobaczył przycisk.
  // To jego kilometry i jego zdjęcie — ta sama granica co przy tle treningu.
  async function pokazMoment(momentId, onZamkniecie) {
    if (!momentId) return;
    _stan = { cel: { typ: 'moment', id: momentId }, slotId: null, log: null, mom: null,
              mozeEdytowac: false, onZamkniecie: onZamkniecie || null };

    const { data: mrow } = await window.sb.from('delivered_moments')
      .select('id,type,card_bg_url').eq('id', momentId).maybeSingle();
    if (mrow) {
      _stan.mom = mrow;
      _stan.mozeEdytowac = mrow.type === 'kamien';
    }

    // Render trwa 1,8–4,6 s, więc klik musi od razu coś pokazać — inaczej wygląda na martwy
    // przycisk. Czekacz leży na tym samym z-indexie co podgląd (9500).
    const czekacz = document.createElement('div');
    czekacz.id = 'sc-czekacz';
    czekacz.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,0.92);display:flex;align-items:center;justify-content:center;color:#a8a5a0;font-family:DM Sans,sans-serif;font-size:12px;';
    czekacz.textContent = 'Przygotowuję kartę…';
    document.body.appendChild(czekacz);

    try {
      const blob = await pobierzKarte();
      _plik = new File([blob], 'biegamy-karta.png', { type: 'image/png' });
      czekacz.remove();
      pokazPodglad(blob);
    } catch (e) {
      czekacz.remove();
      // 403 = moment niezatwierdzony albo cudzy. Ponawianie nic nie da, więc DOMYKAMY —
      // inaczej baner wracałby przy każdym wejściu. Każdy inny błąd traktujemy jako
      // PRZEJŚCIOWY i nie domykamy: powrót po zerwanej sieci to druga szansa, nie pętla.
      if (e && e.status === 403) {
        powiadom('Ta karta nie jest dostępna');
        if (_stan.onZamkniecie) { const cb = _stan.onZamkniecie; _stan.onZamkniecie = null; cb(); }
      } else {
        _stan.onZamkniecie = null;
        powiadom('Nie udało się przygotować karty');
      }
    }
  }

  // Karta TRENINGU bez slotu i bez przycisku (nowe Dziś, 27.11.2026, blizna-411): „Karta dnia ›” w kaflu
  // „Ostatni trening” i „Zrób kartę dnia ›” po „Jak poszło?”. Ten sam podgląd co „Zobacz kartę” (render w EF
  // share-card, Zapisz, Udostępnij, tło), a zanim EF odda kartę, czekacz jak przy momencie: render trwa
  // 0,7–4,6 s, a dotknięty link nie ma własnego napisu „Renderuję…”. Nic nie pobiera, dopóki nikt nie dotknie.
  // → Promise<true> podgląd otwarty, <false> brak wpisu albo błąd (komunikat już pokazany).
  async function otworz(log, opts) {
    if (!log || !log.id || log.distance_km == null) return false;
    if (document.getElementById('sc-czekacz') || document.getElementById('sc-podglad')) return true;   // drugi dotyk w trakcie
    _stan = { cel: { typ: 'log', id: log.id }, slotId: null, log: log, mom: null,
              mozeEdytowac: !opts || opts.mozeEdytowac !== false, onZamkniecie: null };
    const czekacz = document.createElement('div');
    czekacz.id = 'sc-czekacz';
    czekacz.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,0.92);display:flex;align-items:center;justify-content:center;color:#a8a5a0;font-family:DM Sans,sans-serif;font-size:12px;';
    czekacz.textContent = 'Przygotowuję kartę…';
    document.body.appendChild(czekacz);
    try {
      const blob = await pobierzKarte();
      _plik = new File([blob], 'biegamy-karta.png', { type: 'image/png' });
      czekacz.remove();
      pokazPodglad(blob);
      return true;
    } catch (e) {
      czekacz.remove();
      powiadom('Nie udało się przygotować karty');
      return false;
    }
  }

  return { mount: mount, pokazMoment: pokazMoment, otworz: otworz };
})();
