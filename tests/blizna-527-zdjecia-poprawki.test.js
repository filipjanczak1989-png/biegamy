/* BLIZNA 527 (8.12.2026) — poprawki zdjęć we Wpisach po pierwszym teście na żywo (Filip 8.12).
   (1) Pierwsze przejście: brak zapisanego potwierdzenia → „Dodaj zdjęcie” → karta → „Rozumiem” → wybór pliku → zdjęcie jest w polu, pole rozwinięte. Przyczyna:
   „Rozumiem” przerysowuje część zdjęcia, kliknięty przycisk jest już odpięty, gdy dotknięcie dochodzi do document, a strażnik „dotknięcie poza polem zwija”
   (blizna-511) brał odpięty element za dotknięcie poza polem i zwijał puste pole: plik wracał do zwiniętego okienka. Poprawka: odpięty cel to nie „poza polem”,
   pole nie zwija się przy otwartej karcie ani przy przygotowaniu zdjęcia; pole pliku jest jedno na pole Wpis (nie podmieniane przy przerysowaniu), klik na nim
   synchronicznie w tym samym dotknięciu (iOS/Safari). Atrapa przepuszcza dotknięcie do document jak przeglądarka.
   (2) Tekst karty bez „model AI”; podczas wysyłki „Trwa sprawdzanie zdjęcia…”. (3) Bez uwagi o trasie spod domu na ekranie (idzie do regulaminu po decyzji Filipa).
   Atrapa strony jak w 523, bez git i bez bazy. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), SAM = czytaj('tests/blizna-527-zdjecia-poprawki.test.js');

class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this.parentNode = null; this.value = ''; this.disabled = false; }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  zdarz(t, ev) { (this._ls[t] || []).forEach((f) => f(Object.assign({ target: this }, ev || {}))); }
  klik() { this.zdarz('click'); }
  focus() {}
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  wpisz(v) { this.value = v; this.zdarz('input'); }
  scrollIntoView() {}
  click() { KLIKI.n++; KLIKI.el = this; }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n._podpiety === true; }
  querySelector(sel) { const k = sel.replace(/^\./, ''); return wszystkie(this).slice(1).find((x) => (' ' + x.className + ' ').includes(' ' + k + ' ')) || null; }
}
const KLIKI = { n: 0 };
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const jeden = (s, k) => zKlasa(s.korzen, k)[0];
const plukanie = async () => { for (let i = 0; i < 24; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 8, 12, 0, 0).getTime();
const U = (c) => c.repeat(8) + '-' + c.repeat(4) + '-4' + c.repeat(3) + '-8' + c.repeat(3) + '-' + c.repeat(12);
const A = U('1'), B = U('2'), P1 = U('3'), P2 = U('4'), F1 = U('7');
const iso = (d, h) => new Date(2026, 11, d, h, 0, 0).toISOString();
const ok = (data) => ({ data, error: null });
const FN = 'https://projekt.supabase.co/functions/v1';
const LIM = (x = {}) => Object.assign({ ok: true, mozna: true, powod: null, zdjecia_dzis: 0, proby_dzis: 0, odrzucone_z_rzedu: 0, limit_zdjec: 3, limit_prob: 5, limit_odrzucen: 3, zdjecia_wlaczone: true }, x);

function jpeg(rozmiar) {
  const b = Buffer.concat([Buffer.from([0xFF, 0xD8]), Buffer.from([0xFF, 0xE0, 0, 7]), Buffer.from('JFIF\0'), Buffer.from([0xFF, 0xDA, 0, 2])]);
  return new Blob([b, Buffer.alloc(Math.max(0, rozmiar - b.length - 2)), Buffer.from([0xFF, 0xD9])], { type: 'image/jpeg' });
}
class FD { constructor() { this.wpisy = []; } append(k, v, n) { this.wpisy.push([k, v, n]); } }

/** opcje: get (odpowiedź GET albo funkcja), post (odpowiedź POST), sesja (false = brak), ls ('ok' | 'brak' | 'wyjatek' | 'zapis-wyjatek'), widoczny (false), fetch (false = brak) */
function strona(zd, obsluga = {}, opcje = {}) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div'); korzen._podpiety = true;
  if (opcje.widoczny === false) korzen.getClientRects = () => [];
  const dokLs = {}; const doc = { addEventListener(t, f) { (dokLs[t] = dokLs[t] || []).push(f); }, removeEventListener(t, f) { dokLs[t] = (dokLs[t] || []).filter((x) => x !== f); }, head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const dymki = [], wolania = [], fetche = [], zapisy = [];
  const magazyn = {};
  const ls = opcje.ls || 'brak';
  const win = { BM_DZIS: { km: (x) => String(x), kmSuma: (x) => String(x) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html', search: opcje.search || '' },
    _logKlienta() {}, toast: (t) => dymki.push(t), BADGES: [], SB_FN_URL: FN, SB_KEY: 'klucz-publiczny', FormData: FD,
    URL: { createObjectURL: () => 'blob:podglad', revokeObjectURL() {} },
    prepUpload: async () => ({ ok: true, data: jpeg(200 * 1024), ext: 'jpg', contentType: 'image/jpeg' }),
    localStorage: {
      getItem: (k) => { if (ls === 'wyjatek') throw new Error('zablokowane'); if (ls === 'ok') return '1'; return Object.prototype.hasOwnProperty.call(magazyn, k) ? magazyn[k] : null; },
      setItem: (k, v) => { zapisy.push([k, v]); if (ls === 'wyjatek' || ls === 'zapis-wyjatek') throw new Error('pełny'); magazyn[k] = String(v); } } };
  if (opcje.fetch !== false) win.fetch = async (url, o) => {
    fetche.push([url, o]);
    const odp = o.method === 'GET' ? (opcje.get === undefined ? { status: 200, j: LIM() } : opcje.get) : (opcje.post || { status: 200, j: { ok: true, id: P2, zdjecie_sciezka: A + '/' + F1 + '.jpg', komunikat: 'Wpis opublikowany.' } });
    const r = typeof odp === 'function' ? odp(fetche.length) : odp;
    if (r === 'rzuc') throw new TypeError('Failed to fetch');
    return { status: r.status, json: async () => { if (r.j === 'zly') throw new SyntaxError('zły JSON'); return r.j; } };
  };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const sb = {
    rpc: (nazwa, arg) => {
      wolania.push([nazwa, JSON.parse(JSON.stringify(arg || {}))]);
      if (nazwa === 'spolecznosc_tablica') return Promise.resolve(ok({ zdarzenia: zd, dalej: null, dla_ciebie: [], tydzien: null }));
      if (nazwa === 'wpisy_uprawnienia' && !obsluga.wpisy_uprawnienia) return Promise.resolve(ok({ dni_treningowe: 5, wiek_konta_dni: 30, moze_tekst: true, moze_zdjecie: true }));
      const o = Object.prototype.hasOwnProperty.call(obsluga, nazwa) ? obsluga[nazwa] : ok(null);
      return Promise.resolve(typeof o === 'function' ? o(arg) : o);
    },
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u-test' } } }), getSession: () => Promise.resolve({ data: { session: opcje.sesja === false ? null : { access_token: 'token-sesji' } } }) },
    from: () => { const q = { select: () => q, eq: () => q, order: () => q, limit: () => Promise.resolve({ data: [{ id: A, full_name: 'Filip Testowy', city: 'Gdynia', is_public: true }], error: null }) }; return q; },
    storage: { from: () => ({ createSignedUrl: (sc) => Promise.resolve(ok({ signedUrl: 'https://projekt.supabase.co/storage/v1/object/sign/' + sc + '?t=1' })) }) }
  };
  return { dokLs, win, korzen, dymki, wolania, fetche, zapisy, magazyn, sb, rpc: (n) => wolania.filter((w) => w[0] === n), get: () => fetche.filter((f) => f[1].method === 'GET'), post: () => fetche.filter((f) => f[1].method === 'POST'), start: () => win.BM_SPOL.start(korzen, sb) };
}
async function ze(zd, obsluga, opcje) { const s = strona(zd, obsluga, opcje); await s.start(); await plukanie(); return s; }
const wpis = (id, dane = {}) => Object.assign({ rodzaj: 'wpis', klucz: 'p:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(8, 10), brawa: 0, moje: false, ja: false, tresc: 'Wpis', komentarze: 0 }, dane);
/** Dotknięcie jak w przeglądarce: najpierw obsługa na elemencie, potem to samo zdarzenie dochodzi do document (z celem = dotknięty element). */
function dotknij(s, e) { e.zdarz('click'); (s.dokLs.click || []).slice().forEach((f) => f({ target: e })); }
const rozw = (s) => jeden(s, 'sp-wpis-rozw');
async function rozwin(s) { dotknij(s, jeden(s, 'sp-wpis-zwin')); assert.equal(rozw(s).hidden, false); }
async function wybierzPlik(s) { const wej = KLIKI.el; assert.ok(wej && wej.tagName === 'INPUT', 'kliknięte pole pliku'); wej.files = [jpeg(3 * 1024 * 1024)]; wej.zdarz('change'); await plukanie(); return wej; }

test('(1) PIERWSZE przejście (brak potwierdzenia): Dodaj → karta → Rozumiem → wybór pliku → zdjęcie w polu, pole cały czas rozwinięte', async () => {
  const s = await ze([], {}, { ls: 'brak' }); await rozwin(s);
  const przed = KLIKI.n; dotknij(s, jeden(s, 'sp-zdj-dodaj'));
  assert.equal(rozw(s).hidden, false, 'po „Dodaj zdjęcie” pole zostaje rozwinięte'); assert.ok(jeden(s, 'sp-zdj-ai'), 'karta od pierwszego dotknięcia'); assert.equal(KLIKI.n, przed);
  dotknij(s, jeden(s, 'sp-zdj-ai-ok'));
  assert.equal(KLIKI.n - przed, 1, 'wybór pliku w tym samym dotknięciu'); assert.equal(KLIKI.el.isConnected, true, 'kliknięte pole pliku jest w dokumencie');
  assert.equal(rozw(s).hidden, false, 'po „Rozumiem” pole NIE zwija się (to był błąd z pierwszego testu na żywo)');
  await wybierzPlik(s);
  assert.ok(s.win.BM_SPOL._stan().zdjecie, 'zdjęcie w stanie pola'); assert.ok(jeden(s, 'sp-zdj-podglad'), 'podgląd widoczny'); assert.equal(rozw(s).hidden, false);
});

test('(2) drugie przejście (potwierdzenie zapisane) działa tak samo jak pierwsze', async () => {
  const s = await ze([], {}, { ls: 'ok' }); await rozwin(s);
  const przed = KLIKI.n; dotknij(s, jeden(s, 'sp-zdj-dodaj')); assert.equal(KLIKI.n - przed, 1); assert.equal(rozw(s).hidden, false);
  await wybierzPlik(s); assert.ok(s.win.BM_SPOL._stan().zdjecie); assert.equal(rozw(s).hidden, false);
});

test('(3) jedno pole pliku na pole Wpis: przerysowanie (karta, odświeżone limity w trakcie wyboru) go nie podmienia; plik wybrany po przerysowaniu trafia do pola', async () => {
  const s = await ze([], {}, { ls: 'brak' }); await rozwin(s);
  const wej0 = jeden(s, 'sp-zdj-plik'); dotknij(s, jeden(s, 'sp-zdj-dodaj')); dotknij(s, jeden(s, 'sp-zdj-ai-ok'));
  assert.equal(KLIKI.el, wej0, 'kliknięte to samo pole pliku, co przed kartą');
  s.win.BM_SPOL._stan().wczytano = 0; await s.start(); await plukanie();
  assert.equal(jeden(s, 'sp-zdj-plik'), wej0, 'po odświeżeniu limitów to samo pole pliku'); assert.equal(wej0.isConnected, true);
  wej0.files = [jpeg(2 * 1024 * 1024)]; wej0.zdarz('change'); await plukanie();
  assert.ok(s.win.BM_SPOL._stan().zdjecie); assert.equal(rozw(s).hidden, false);
});

test('(4) „Anuluj” na karcie nie zwija pola; dotknięcie naprawdę poza polem dalej zwija puste pole (blizna-511)', async () => {
  const s = await ze([], {}, { ls: 'brak' }); await rozwin(s);
  dotknij(s, jeden(s, 'sp-zdj-dodaj')); dotknij(s, jeden(s, 'sp-zdj-ai-nie'));
  assert.equal(rozw(s).hidden, false); assert.ok(jeden(s, 'sp-zdj-dodaj'));
  const obcy = new El('div'); s.korzen.appendChild(obcy); dotknij(s, obcy);
  assert.equal(rozw(s).hidden, true, 'dotknięcie w innym miejscu strony zwija puste pole jak dotąd');
  await rozwin(s); dotknij(s, jeden(s, 'sp-zdj-dodaj')); dotknij(s, obcy);
  assert.equal(rozw(s).hidden, false, 'przy otwartej karcie potwierdzenia pole się nie zwija');
});

test('(5) wybór pliku synchronicznie w dotknięciu „Rozumiem” (iOS/Safari): bez setTimeout i bez promisa między dotknięciem a kliknięciem pola pliku', () => {
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '');
  const ok = kod.slice(kod.indexOf('tak.addEventListener("click"'), kod.indexOf('nie.addEventListener("click"'));
  assert.ok(ok.length > 20); assert.match(ok, /otworzWyborPliku\(\)/); assert.doesNotMatch(ok, /setTimeout|then\(|Promise|await/);
  const otw = kod.slice(kod.indexOf('function otworzWyborPliku'), kod.indexOf('function kartaPotwierdzenia'));
  assert.doesNotMatch(otw, /setTimeout|then\(|Promise|await/);
});

test('(6) tekst karty bez „model AI”; link do polityki bez zmian; w module i w tekstach Wpisów żadnego „AI” dla użytkownika', async () => {
  const s = await ze([], {}, { ls: 'brak' }); await rozwin(s); dotknij(s, jeden(s, 'sp-zdj-dodaj'));
  assert.equal(jeden(s, 'sp-zdj-ai-t').textContent, 'Zdjęcie jest automatycznie sprawdzane, zanim ktokolwiek je zobaczy. Szczegóły w polityce prywatności.');
  assert.equal(jeden(s, 'sp-zdj-ai-link').getAttribute('href'), 'privacy.html#zdjecia-wpisy');
  const napisy = [...MODUL.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/"([^"\n]*)"/g)].map((m) => m[1]);
  assert.deepEqual(napisy.filter((t) => !/^[a-z0-9 _-]*$/.test(t) && /\bAI\b|model AI|sztuczn/i.test(t)), [], 'żaden napis dla użytkownika nie mówi o AI (nazwy klas sp-zdj-ai* to nie tekst)');
  assert.ok(napisy.includes('sp-zdj-ai-t'), 'filtr klas nie ukrywa całej karty');
});

test('(7) podczas wysyłki i sprawdzania: „Trwa sprawdzanie zdjęcia…” na przycisku i jako status w polu; po odpowiedzi znika', async () => {
  let pusc; const s = await ze([], {}, { ls: 'ok', post: () => ({ status: 200, j: { ok: true, id: P2, zdjecie_sciezka: A + '/' + F1 + '.jpg' } }) });
  const fetch0 = s.win.fetch; s.win.fetch = (u, o) => (o.method === 'POST' ? new Promise((ok) => { pusc = () => ok(fetch0(u, o)); }) : fetch0(u, o));
  await rozwin(s); dotknij(s, jeden(s, 'sp-zdj-dodaj')); await wybierzPlik(s);
  jeden(s, 'sp-wpis-pole').wpisz('Z wysyłką'); jeden(s, 'sp-wpis-wyslij').klik(); await plukanie();
  assert.equal(jeden(s, 'sp-wpis-wyslij').textContent, 'Trwa sprawdzanie zdjęcia…');
  const st = jeden(s, 'sp-zdj-status'); assert.ok(st); assert.equal(st.textContent, 'Trwa sprawdzanie zdjęcia…'); assert.equal(st.getAttribute('role'), 'status');
  pusc(); await plukanie();
  assert.equal(jeden(s, 'sp-wpis-wyslij').textContent, 'Opublikuj'); assert.equal(zKlasa(s.korzen, 'sp-zdj-status').length, 0);
  assert.equal(/Sprawdzam zdjęcie/.test(MODUL), false);
});

test('(8) bez uwagi o trasie spod domu na ekranie (idzie do regulaminu); stały test bez literałów uuid i e-maili', async () => {
  const s = await ze([], {}, { ls: 'ok' }); await rozwin(s);
  assert.equal(zKlasa(s.korzen, 'sp-zdj-rada').length, 0); assert.equal(/pod Twoim domem|spod domu|PODPOWIEDZ_TRASY|sp-zdj-rada/.test(MODUL), false);
  assert.ok(jeden(s, 'sp-zdj-dodaj')); assert.ok(jeden(s, 'sp-zdj-licznik'));
  assert.equal(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(SAM), false); assert.equal(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(SAM), false);
});
