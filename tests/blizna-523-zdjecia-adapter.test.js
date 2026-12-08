/* BLIZNA 523 (8.12.2026) — adapter zdjęć we Wpisach pod funkcję wpis-zdjecie (kontrakt E2, blizna 521), otworzWpis z dzwonka, potwierdzenie przed pierwszym zdjęciem.
   (1) GET wpis-zdjecie = limity dnia z Bearer sesji; przycisk zdjęcia tylko przy zdjecia_wlaczone i mozna; wyłączone, brak funkcji, błąd sieci, zły JSON, brak sesji = pole bez zdjęć, bez błędu;
   mozna=false = zdanie z powodu. (2) POST FormData { tresc, zdjecie } z Bearer; sukces = karta od razu ze ścieżką zdjęcia, bez wpis_dodaj; limity odświeżone.
   (3) błąd = komunikat funkcji dosłownie, „Opublikuj bez zdjęcia” idzie wpis_dodaj; 503 ZDJECIA_WYLACZONE = stan normalny (zdjęcie znika, bez komunikatu błędu w polu).
   (4) potwierdzenie (decyzja Filipa 8.12): pierwsze „Dodaj zdjęcie” = karta ze zdaniem i linkiem privacy.html#zdjecia-wpisy; plik dopiero po „Rozumiem”; localStorage w try/catch.
   (5) BM_SPOL.otworzWpis(id): na widocznej Społeczności otwiera wpis bez przeładowania; poza nią false. (6) dzwonek w zawodnik.html woła otworzWpis, inaczej adres jak w 515.
   (7) bez migracji, EF i sekretów; oznaczanie przeczytanych z linku nie weszło (brak RPC, raport). Atrapa strony jak w 520, bez git i bez bazy. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), ZAW = czytaj('zawodnik.html'), PRIV = czytaj('privacy.html'), SAM = czytaj('tests/blizna-523-zdjecia-adapter.test.js');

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
  click() { KLIKI.n++; }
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
  const head = new El('head'), korzen = new El('div');
  if (opcje.widoczny === false) korzen.getClientRects = () => [];
  const doc = { addEventListener() {}, removeEventListener() {}, head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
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
  return { win, korzen, dymki, wolania, fetche, zapisy, magazyn, sb, rpc: (n) => wolania.filter((w) => w[0] === n), get: () => fetche.filter((f) => f[1].method === 'GET'), post: () => fetche.filter((f) => f[1].method === 'POST'), start: () => win.BM_SPOL.start(korzen, sb) };
}
async function ze(zd, obsluga, opcje) { const s = strona(zd, obsluga, opcje); await s.start(); await plukanie(); return s; }
const wpis = (id, dane = {}) => Object.assign({ rodzaj: 'wpis', klucz: 'p:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(8, 10), brawa: 0, moje: false, ja: false, tresc: 'Wpis', komentarze: 0 }, dane);
async function zZdjeciem(s, tresc = 'Ze zdjęciem') {
  const wej = jeden(s, 'sp-zdj-plik'); let klik = 0; wej.click = () => klik++;
  jeden(s, 'sp-zdj-dodaj').klik(); assert.equal(klik, 1, 'potwierdzone: przycisk od razu otwiera wybór pliku');
  wej.files = [jpeg(3 * 1024 * 1024)]; wej.zdarz('change'); await plukanie();
  const pole = jeden(s, 'sp-wpis-pole'); pole.wpisz(tresc); jeden(s, 'sp-wpis-wyslij').klik(); await plukanie();
}

test('(1) GET wpis-zdjecie: adres z SB_FN_URL, Bearer sesji i apikey; przycisk tylko przy zdjecia_wlaczone i mozna', async () => {
  const s = await ze([], {}, { ls: 'ok' });
  assert.equal(s.get().length, 1); const [url, o] = s.get()[0];
  assert.equal(url, FN + '/wpis-zdjecie'); assert.equal(o.headers.Authorization, 'Bearer token-sesji'); assert.equal(o.headers.apikey, 'klucz-publiczny'); assert.equal(o.body, undefined);
  assert.equal(jeden(s, 'sp-zdj-dodaj').textContent, 'Dodaj zdjęcie'); assert.equal(jeden(s, 'sp-zdj-licznik').textContent, 'Zdjęcia dziś: 0 z 3');
  const dwa = await ze([], {}, { ls: 'ok', get: { status: 200, j: LIM({ zdjecia_dzis: 2 }) } });
  assert.equal(jeden(dwa, 'sp-zdj-licznik').textContent, 'Zdjęcia dziś: 2 z 3', 'licznik z funkcji, gdy lista nie zna zdjęć z innych urządzeń');
});

test('(2) zdjęcia wyłączone albo funkcja niedostępna = pole bez zdjęć i bez komunikatu błędu (stan normalny)', async () => {
  const przypadki = [{ get: { status: 200, j: LIM({ zdjecia_wlaczone: false, mozna: false, powod: 'wylaczone' }) } }, { get: { status: 404, j: 'zly' } }, { get: 'rzuc' },
    { get: { status: 500, j: { ok: false, kod: 'BLAD', komunikat: 'Coś poszło nie tak.' } } }, { sesja: false }, { fetch: false }, { get: { status: 200, j: null } }];
  for (const op of przypadki) {
    const s = await ze([], {}, Object.assign({ ls: 'ok' }, op)), box = jeden(s, 'sp-zdj');
    assert.ok(box, 'część zdjęcia istnieje, ale jest pusta'); assert.equal(box.childNodes.length, 0, JSON.stringify(op));
    assert.equal(s.dymki.length, 0, 'bez dymka'); assert.equal(jeden(s, 'sp-wpis-pole').hidden, false);
  }
});

test('(3) mozna=false przy włączonych zdjęciach: zdanie z powodu zamiast przycisku; nieznany powód = nic', async () => {
  const zd = { zdjecia_dzis: 'Na dziś to już 3 zdjęcia. Wróć jutro.', proby_dzis: 'Wykorzystano dzisiejsze 5 prób dodania zdjęcia. Wróć jutro.', odrzucone_z_rzedu: 'Trzy zdjęcia z rzędu zostały odrzucone. Zdjęcia wrócą jutro.',
    uprawnienia: 'Zdjęcia we wpisach odblokują się, gdy konto skończy 3 dni.' };
  for (const [powod, tekst] of Object.entries(zd)) {
    const s = await ze([], {}, { ls: 'ok', get: { status: 200, j: LIM({ mozna: false, powod }) } });
    assert.equal(jeden(s, 'sp-zdj-limit').textContent, tekst, powod); assert.equal(zKlasa(s.korzen, 'sp-zdj-dodaj').length, 0);
  }
  const s = await ze([], {}, { ls: 'ok', get: { status: 200, j: LIM({ mozna: false, powod: 'cokolwiek' }) } });
  assert.equal(jeden(s, 'sp-zdj').childNodes.length, 0);
});

test('(4) POST: FormData { tresc, zdjecie zdjecie.jpg } z Bearer, bez wpis_dodaj; karta od razu ze ścieżką zdjęcia; limity odświeżone', async () => {
  const s = await ze([], {}, { ls: 'ok' });
  await zZdjeciem(s, '  Poranne 10 km  ');
  assert.equal(s.post().length, 1); const [url, o] = s.post()[0];
  assert.equal(url, FN + '/wpis-zdjecie'); assert.equal(o.headers.Authorization, 'Bearer token-sesji'); assert.ok(o.body instanceof FD);
  assert.deepEqual(o.body.wpisy.map((x) => [x[0], typeof x[1] === 'string' ? x[1] : x[1].type, x[2]]), [['tresc', 'Poranne 10 km', undefined], ['zdjecie', 'image/jpeg', 'zdjecie.jpg']]);
  assert.ok(o.body.wpisy[1][1].size <= 1024 * 1024);
  assert.equal(s.rpc('wpis_dodaj').length, 0);
  const st = s.win.BM_SPOL._stan(); assert.equal(st.zdarzenia[0].klucz, 'p:' + P2); assert.equal(st.zdarzenia[0].zdjecie_sciezka, A + '/' + F1 + '.jpg');
  assert.equal(st.zdjecie, null); assert.equal(jeden(s, 'sp-wpis-pole').value, '');
  assert.equal(s.get().length, 2, 'po publikacji świeże limity'); assert.deepEqual(s.dymki, ['Wpis opublikowany.']);
  const zla = await ze([], {}, { ls: 'ok', post: { status: 200, j: { ok: true, id: 'nie-uuid', zdjecie_sciezka: '../x.jpg' } } });
  await zZdjeciem(zla); assert.equal(zla.rpc('spolecznosc_tablica').length, 2, 'dziwna odpowiedź sukcesu = zwykłe przeładowanie listy, bez wstawiania');
});

test('(5) błąd POST: komunikat funkcji dosłownie (dymek i pole), szkic i zdjęcie zostają, „Opublikuj bez zdjęcia” idzie wpis_dodaj', async () => {
  const K = 'Tego zdjęcia nie możemy opublikować. Wybierz inne albo opublikuj wpis bez zdjęcia.';
  const s = await ze([], { wpis_dodaj: ok(P1) }, { ls: 'ok', post: { status: 422, j: { ok: false, kod: 'ZDJECIE_ODRZUCONE', komunikat: K } } });
  await zZdjeciem(s, 'Tekst zostaje');
  assert.deepEqual(s.dymki, [K]); assert.equal(jeden(s, 'sp-zdj-blad').textContent, K);
  assert.equal(jeden(s, 'sp-wpis-pole').value, 'Tekst zostaje'); assert.ok(s.win.BM_SPOL._stan().zdjecie);
  assert.equal(s.get().length, 2, 'po błędzie świeże limity (próba się policzyła)');
  jeden(s, 'sp-zdj-bez').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_dodaj'), [['wpis_dodaj', { p_tresc: 'Tekst zostaje' }]]); assert.equal(s.post().length, 1);
  for (const [post, oczek] of [[{ status: 500, j: 'zly' }, 'Nie udało się sprawdzić zdjęcia.'], ['rzuc', 'Nie udało się sprawdzić zdjęcia.'], [{ status: 429, j: { ok: false, kod: 'LIMIT_PROB', komunikat: '' } }, 'Nie udało się sprawdzić zdjęcia.']]) {
    const x = await ze([], {}, { ls: 'ok', post }); await zZdjeciem(x); assert.deepEqual(x.dymki, [oczek], JSON.stringify(post));
  }
  const bezSesji = await ze([], {}, { ls: 'ok' }); bezSesji.sb.auth.getSession = () => Promise.resolve({ data: { session: null } });
  await zZdjeciem(bezSesji); assert.deepEqual(bezSesji.dymki, ['Zaloguj się ponownie.']); assert.equal(bezSesji.post().length, 0);
});

test('(6) 503 ZDJECIA_WYLACZONE przy wysyłce = stan normalny: zdjęcie znika, w polu żadnego błędu, tekst zostaje i „Opublikuj” idzie wpis_dodaj', async () => {
  const K = 'Dodawanie zdjęć jest chwilowo wyłączone. Wpis bez zdjęcia działa normalnie.';
  const s = await ze([], { wpis_dodaj: ok(P1) }, { ls: 'ok', post: { status: 503, j: { ok: false, kod: 'ZDJECIA_WYLACZONE', komunikat: K } } });
  await zZdjeciem(s, 'Bez zdjęcia dalej');
  assert.equal(s.win.BM_SPOL._stan().zdjecie, null); assert.equal(jeden(s, 'sp-zdj').childNodes.length, 0); assert.equal(zKlasa(s.korzen, 'sp-zdj-blad').length, 0);
  assert.deepEqual(s.dymki, [K]); assert.equal(jeden(s, 'sp-wpis-pole').value, 'Bez zdjęcia dalej');
  jeden(s, 'sp-wpis-wyslij').klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_dodaj'), [['wpis_dodaj', { p_tresc: 'Bez zdjęcia dalej' }]]); assert.equal(s.post().length, 1);
});

test('(7) potwierdzenie przed pierwszym zdjęciem: karta ze zdaniem i linkiem do polityki, plik dopiero po „Rozumiem”, zapis w localStorage, „Anuluj” nic nie zapisuje', async () => {
  const s = await ze([], {}, { ls: 'brak' }); let klik = 0; jeden(s, 'sp-zdj-plik').click = () => klik++;
  jeden(s, 'sp-zdj-dodaj').klik();
  const karta = jeden(s, 'sp-zdj-ai'); assert.ok(karta); assert.equal(klik, 0, 'bez potwierdzenia nie ma wyboru pliku'); assert.equal(zKlasa(s.korzen, 'sp-zdj-dodaj').length, 0);
  assert.equal(jeden(s, 'sp-zdj-ai-t').textContent, 'Zdjęcie jest automatycznie sprawdzane, zanim ktokolwiek je zobaczy. Szczegóły w polityce prywatności.'   /* blizna-527: bez „model AI” */);
  const a = jeden(s, 'sp-zdj-ai-link'); assert.equal(a.tagName, 'A'); assert.equal(a.getAttribute('href'), 'privacy.html#zdjecia-wpisy'); assert.equal(a.getAttribute('target'), '_blank'); assert.equal(a.getAttribute('rel'), 'noopener');
  jeden(s, 'sp-zdj-ai-nie').klik();
  assert.equal(zKlasa(s.korzen, 'sp-zdj-ai').length, 0); assert.deepEqual(s.zapisy, []); assert.equal(klik, 0);
  let klik2 = 0; jeden(s, 'sp-zdj-plik').click = () => klik2++; jeden(s, 'sp-zdj-dodaj').klik();
  assert.ok(jeden(s, 'sp-zdj-ai'), 'po „Anuluj” karta wraca przy następnym dotknięciu'); jeden(s, 'sp-zdj-plik') && (jeden(s, 'sp-zdj-plik').click = () => klik2++);
  assert.equal(zKlasa(s.korzen, 'sp-zdj-dodaj').length, 0, 'karta zamiast przycisku'); assert.equal(zKlasa(s.korzen, 'sp-zdj-plik').length, 1, 'blizna-527: jedno stałe pole pliku zostaje pod kartą');
  jeden(s, 'sp-zdj-ai-ok').klik();
  assert.equal(klik2, 1, '„Rozumiem” od razu otwiera wybór pliku (ten sam gest) na tym samym, stałym polu pliku (blizna-527)'); assert.deepEqual(s.zapisy, [['bm_wpis_zdjecie_ai_ok', '1']]);
  assert.equal(zKlasa(s.korzen, 'sp-zdj-ai').length, 0);
  let klik3 = 0; jeden(s, 'sp-zdj-plik').click = () => klik3++; jeden(s, 'sp-zdj-dodaj').klik(); assert.equal(klik3, 1); assert.equal(zKlasa(s.korzen, 'sp-zdj-ai').length, 0);
  const drugie = await ze([], {}, { ls: 'ok' }); let k4 = 0; jeden(drugie, 'sp-zdj-plik').click = () => k4++; jeden(drugie, 'sp-zdj-dodaj').klik();
  assert.equal(k4, 1, 'potwierdzone wcześniej na tym urządzeniu = bez karty');
});

test('(8) localStorage zablokowany: karta się pokazuje (nigdy nie blokuje), po „Rozumiem” plik się otwiera, w tej stronie karta już nie wraca', async () => {
  for (const ls of ['wyjatek', 'zapis-wyjatek']) {
    const s = await ze([], {}, { ls }); jeden(s, 'sp-zdj-dodaj').klik(); assert.ok(jeden(s, 'sp-zdj-ai'), ls);
    const przed = KLIKI.n; jeden(s, 'sp-zdj-ai-ok').klik(); assert.equal(KLIKI.n - przed, 1, ls);
    let k2 = 0; jeden(s, 'sp-zdj-plik').click = () => k2++; jeden(s, 'sp-zdj-dodaj').klik(); assert.equal(k2, 1, ls);
  }
});

test('(9) BM_SPOL.otworzWpis: widoczna Społeczność = wpis z listy z komentarzami albo wpis_szczegol, bez przeładowania; niewidoczna, zły id, przed startem = false', async () => {
  const s = await ze([wpis(P1)], { wpis_komentarze: ok([]) }, { ls: 'ok' });
  assert.equal(s.win.BM_SPOL.otworzWpis(P1.toUpperCase()), true); await plukanie();
  assert.equal(s.rpc('wpis_komentarze').length, 1); assert.equal(s.rpc('wpis_szczegol').length, 0);
  const t = await ze([wpis(P1)], { wpis_szczegol: ok(wpis(P2, { kiedy: iso(1, 9) })), wpis_komentarze: ok([]) }, { ls: 'ok' });
  assert.equal(t.win.BM_SPOL.otworzWpis(P2), true); await plukanie();
  assert.deepEqual(t.rpc('wpis_szczegol'), [['wpis_szczegol', { p_wpis_id: P2 }]]); assert.equal(jeden(t, 'sp-przyp').hidden, false);
  for (const zly of ['', 'nie-uuid', P1 + "')", null, undefined]) assert.equal(s.win.BM_SPOL.otworzWpis(zly), false, String(zly));
  const ukryta = await ze([wpis(P1)], {}, { ls: 'ok', widoczny: false });
  assert.equal(ukryta.win.BM_SPOL.otworzWpis(P1), false); await plukanie(); assert.equal(ukryta.rpc('wpis_komentarze').length + ukryta.rpc('wpis_szczegol').length, 0);
  const przed = strona([], {}, {}); assert.equal(przed.win.BM_SPOL.otworzWpis(P1), false, 'przed startem zakładki');
});

test('(10) wejście z adresu raz na stronę: po otworzWpis z dzwonka ponowne wczytanie listy nie wraca do wpisu z adresu', async () => {
  const s = await ze([wpis(P1), wpis(P2)], { wpis_komentarze: ok([]) }, { ls: 'ok', search: '?tab=social&wpis=' + P1 });
  assert.equal(s.rpc('wpis_komentarze').length, 1, 'adres otworzył P1');
  s.win.BM_SPOL.otworzWpis(P2); await plukanie(); assert.equal(s.rpc('wpis_komentarze').length, 2);
  s.win.BM_SPOL._stan().wczytano = 0; await s.start(); await plukanie();
  assert.equal(s.rpc('wpis_komentarze').length, 2, 'P1 z adresu nie otwiera się drugi raz');
});

test('(11) dzwonek w zawodnik.html: otworzWpis, gdy jest i obsłużył (panel znika, bez przeładowania); inaczej adres z 515', () => {
  const a = ZAW.indexOf("} else if (n.type==='wpis_komentarz') {"), b = ZAW.indexOf("} else if (n.type==='badge') {", a); assert.ok(a > 0 && b > a);
  const kod = ZAW.slice(a, b).replace(/^\} else if \(n\.type==='wpis_komentarz'\) \{/, '');
  const ctx = { n: { type: 'wpis_komentarz', klucz: 'p:' + P1 + ':k:' + P2 }, notifClick: '' }; vm.runInNewContext(kod + '\n;globalThis.__w = notifClick;', ctx);
  const klik = ctx.__w;
  const odpal = (spol) => {
    const panel = { usuniety: 0, remove() { this.usuniety++; } }, location = { href: 'zawodnik.html' }, wolane = [];
    const window = spol === undefined ? {} : { BM_SPOL: spol };
    if (spol) { const f = spol.otworzWpis; spol.otworzWpis = (id) => { wolane.push(id); return f(id); }; }
    vm.runInNewContext(klik, { window, BM_SPOL: window.BM_SPOL, document: { getElementById: (id) => (id === 'notif-panel' ? panel : null) }, location });
    return { panel: panel.usuniety, href: location.href, wolane };
  };
  assert.deepEqual(odpal({ otworzWpis: () => true }), { panel: 1, href: 'zawodnik.html', wolane: [P1] });
  assert.deepEqual(odpal({ otworzWpis: () => false }), { panel: 0, href: 'zawodnik.html?tab=social&wpis=' + P1, wolane: [P1] });
  assert.deepEqual(odpal(undefined), { panel: 0, href: 'zawodnik.html?tab=social&wpis=' + P1, wolane: [] });
});

test('(12) zakres: polityka ma kotwicę zdjecia-wpisy; bez migracji, EF i sekretów w paczce; oznaczanie przeczytanych bez nowego zapisu; test bez literałów uuid i e-maili', () => {
  assert.equal((PRIV.match(/id="zdjecia-wpisy"/g) || []).length, 1);
  const kod = MODUL.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal((kod.match(/notifications/g) || []).length, 2, 'zapisy powiadomień: brawa sprzed 523 (przeczytajBrawa) i komentarze pod wpisem z blizny 526 (TAK Filipa), nic więcej');
  assert.match(kod, /from\("notifications"\)\.update\(\{ read: true \}\)\.eq\("athlete_id", ja\.id\)\.eq\("type", "wpis_komentarz"\)/);
  assert.match(kod, /from\("notifications"\)\.update\(\{ read: true \}\)\.eq\("type", "brawa"\)/);
  assert.equal((kod.match(/wpis-zdjecie/g) || []).length, 1, 'jedna nazwa funkcji'); assert.match(kod, /var EF_ZDJ = "wpis-zdjecie"/);
  assert.equal(/service_role|SERVICE_ROLE|ANTHROPIC|sk-ant/.test(MODUL), false);
  assert.equal(/localStorage\.(getItem|setItem)/.test(kod.replace(/try \{ return !!\(w\.localStorage && w\.localStorage\.getItem\(ZDJ_AI_KLUCZ\) === "1"\); \} catch \(e\) \{ return false; \}/, '').replace(/try \{ if \(w\.localStorage\) w\.localStorage\.setItem\(ZDJ_AI_KLUCZ, "1"\); \} catch \(e\) \{\}/, '')), false, 'localStorage tylko w try/catch potwierdzenia');
  assert.equal(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(SAM), false); assert.equal(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(SAM), false);
});
