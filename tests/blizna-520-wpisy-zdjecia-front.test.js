/* BLIZNA 520 (8.12.2026) — paczka E3, etap przygotowawczy (front zdjęć we Wpisach), bez kontraktu funkcji wpis-zdjecie (E2).
   (1) przygotowanie w telefonie: plik z galerii/aparatu, prepUpload w trybie publikacji, 1280 px, jakość w dół do ≤ 1 MB, JPEG bez APP1 (Exif/XMP), podgląd i „Usuń zdjęcie”,
   podpowiedź o trasie spod domu; (2) pole Wpis: przycisk tylko przy moze_zdjecie, inaczej zdanie z progiem, licznik dzisiejszych zdjęć z listy bez zapytań;
   (3) karta: zdjecie_sciezka → podpis createSignedUrl(1 h), leniwie, ramka 4:3, jedno ponowienie, potem cisza, pełny podgląd przez bmWarstwa; to samo na profilu;
   (4) wysyłka tylko przez adapter wyslijZdjecieWpisu(tresc, blob) (tu atrapa), komunikaty w jednej mapie, „Opublikuj bez zdjęcia” po błędzie, szkic nie ginie.
   Atrapa strony jak w 508/515, bez git i bez bazy. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs'), PROFIL = czytaj('profil.html'), ZAW = czytaj('zawodnik.html'), SAM = czytaj('tests/blizna-520-wpisy-zdjecia-front.test.js');
const MIGRACJA = czytaj('supabase/migrations/20261254_wpisy_zdjecia_baza.sql');
const BLOK = MODUL.slice(MODUL.indexOf('/* ── zdjęcia we wpisach, front (blizna-520'), MODUL.indexOf('  /** Wejście w zakładkę.'));

/* ── atrapa strony ── */
class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this._html = null; this.parentNode = null; this.value = ''; this.disabled = false; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this._html != null ? '' : this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) { this.childNodes = []; this._html = null; if (v != null && v !== '') this.appendChild(new Tekst(v)); }
  set innerHTML(v) { this.childNodes = []; this._html = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  zdarz(t, ev) { (this._ls[t] || []).forEach((f) => f(Object.assign({ target: this }, ev || {}))); }
  klik() { this.zdarz('click'); }
  focus() { this._fokus = (this._fokus || 0) + 1; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  wpisz(v) { this.value = v; this.zdarz('input'); }
  scrollIntoView() {}
  querySelector(sel) { const k = sel.replace(/^\./, ''); return wszystkie(this).slice(1).find((x) => (' ' + x.className + ' ').includes(' ' + k + ' ')) || null; }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const plukanie = async () => { for (let i = 0; i < 16; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 8, 12, 0, 0).getTime();
const U = (c) => c.repeat(8) + '-' + c.repeat(4) + '-4' + c.repeat(3) + '-8' + c.repeat(3) + '-' + c.repeat(12);   /* kształt uuid składany w locie */
const A = U('1'), B = U('2'), P1 = U('3'), P2 = U('4'), P3 = U('5'), P4 = U('6'), F1 = U('7'), F2 = U('8'), F3 = U('9');
const iso = (d, h, m = 0) => new Date(2026, 11, d, h, m, 0).toISOString();
const ok = (data) => ({ data, error: null }), blad = (msg) => ({ data: null, error: { message: msg } });
const MB = 1024 * 1024;

/* JPEG: SOI + (opcjonalnie APP1 Exif) + APP0 + SOS; reszta to wypełnienie do zadanego rozmiaru */
function jpeg(rozmiar, zExif) {
  const czesci = [Buffer.from([0xFF, 0xD8])];
  if (zExif) { const t = Buffer.from('Exif\0\0GPS-dane'); czesci.push(Buffer.from([0xFF, 0xE1, 0, t.length + 2]), t); }
  const j = Buffer.from('JFIF\0'); czesci.push(Buffer.from([0xFF, 0xE0, 0, j.length + 2]), j, Buffer.from([0xFF, 0xDA, 0, 2]));
  const b = Buffer.concat(czesci); return new Blob([b, Buffer.alloc(Math.max(0, rozmiar - b.length - 2)), Buffer.from([0xFF, 0xD9])], { type: 'image/jpeg' });
}

function strona(tablica, obsluga = {}, opcje = {}) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const dok = {}; const doc = { addEventListener(t, f) { (dok[t] = dok[t] || []).push(f); }, removeEventListener(t, f) { dok[t] = (dok[t] || []).filter((x) => x !== f); }, head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const dymki = [], wolania = [], prep = [], podpisy = [], warstwy = [], url = { nowe: [], cofniete: [] }, wysylki = [];
  const win = { BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1) : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html', search: '' },
    _logKlienta() {}, toast: (t) => dymki.push(t), BADGES: [], bmSzczegolTreningu: () => Promise.resolve(true),
    URL: { createObjectURL: (b) => { const u = 'blob:podglad-' + url.nowe.length; url.nowe.push([u, b]); return u; }, revokeObjectURL: (u) => url.cofniete.push(u) },
    bmWarstwa: { otworz: (f) => { const w = { zamknij: f, zamknieta: 0 }; warstwy.push(w); return () => { w.zamknieta++; f(); }; } } };
  if (opcje.prepUpload !== null) win.prepUpload = opcje.prepUpload || (async (plik, bok, q, max, o) => { prep.push([bok, q, max, JSON.stringify(o)]); return { ok: true, data: jpeg(200 * 1024), ext: 'jpg', contentType: 'image/jpeg' }; });
  if (opcje.IO) win.IntersectionObserver = opcje.IO;
  win.localStorage = { getItem: () => (opcje.aiOk === false ? null : '1'), setItem() {} };   /* blizna-523: potwierdzenie AI zapisane (osobno w teście 523) */
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const LIM = { ok: true, mozna: true, powod: null, zdjecia_dzis: 0, limit_zdjec: 3, limit_prob: 5, zdjecia_wlaczone: true };   /* blizna-523: odpowiedź GET wpis-zdjecie */
  if (opcje.wysylka !== null) win.BM_SPOL._wysylkaZdjecia(opcje.wysylka || (async (tresc, blob) => { wysylki.push([tresc, blob]); return { ok: true }; }), opcje.limity || (async () => LIM));
  else win.BM_SPOL._wysylkaZdjecia(null, null);
  const sb = {
    rpc: (nazwa, arg) => {
      wolania.push([nazwa, JSON.parse(JSON.stringify(arg || {}))]);
      if (nazwa === 'spolecznosc_tablica') return Promise.resolve(ok(tablica));
      const o = Object.prototype.hasOwnProperty.call(obsluga, nazwa) ? obsluga[nazwa] : ok(null);
      return typeof o === 'function' ? Promise.resolve(o(arg)) : Promise.resolve(o);
    },
    auth: { getUser: () => Promise.resolve({ data: { user: { id: 'u-test' } } }) },
    from: () => { const q = { select: () => q, eq: () => q, order: () => q, limit: () => Promise.resolve({ data: [{ id: A, full_name: 'Filip Testowy', city: 'Gdynia', is_public: true }], error: null }) }; return q; },
    storage: { from: (kubel) => ({ createSignedUrl: (sc, ttl) => { podpisy.push([kubel, sc, ttl]); const o = opcje.podpis ? opcje.podpis(sc, podpisy.length) : ok({ signedUrl: 'https://projekt.supabase.co/storage/v1/object/sign/' + kubel + '/' + sc + '?token=t' + podpisy.length }); return Promise.resolve(o); } }) },
  };
  return { dok, win, korzen, dymki, wolania, prep, podpisy, warstwy, url, wysylki, rpc: (n) => wolania.filter((w) => w[0] === n), start: () => win.BM_SPOL.start(korzen, sb) };
}
const UPR = (dni, wiek, zdj) => ok({ dni_treningowe: dni, wiek_konta_dni: wiek, moze_tekst: dni >= 1, moze_zdjecie: zdj });
const wpis = (id, dane = {}, d = 8, h = 10) => Object.assign({ rodzaj: 'wpis', klucz: 'p:' + id, id: B, imie: 'Ola', miasto: 'Gdańsk', kiedy: iso(d, h), brawa: 0, moje: false, ja: false, tresc: 'Wpis ' + id.slice(0, 1), komentarze: 0 }, dane);
const dane = (zd) => ({ zdarzenia: zd, dalej: null, dla_ciebie: [], tydzien: null });
async function ze(zd, upr, obsluga = {}, opcje = {}) { const s = strona(dane(zd), Object.assign({ wpisy_uprawnienia: upr }, obsluga), opcje); await s.start(); await plukanie(); return s; }
const pole = (s) => zKlasa(s.korzen, 'sp-wpis-pole')[0], wyslij = (s) => zKlasa(s.korzen, 'sp-wpis-wyslij')[0], jeden = (s, k) => zKlasa(s.korzen, k)[0];
async function wybierz(s, plik = jpeg(4 * MB)) { const wej = jeden(s, 'sp-zdj-plik'); wej.files = [plik]; wej.zdarz('change'); await plukanie(); }
const sciezka = (u, f) => u + '/' + f + '.jpg';

test('(1) bez adaptera wysyłki (stan przed E2) pole Wpis wygląda jak dotąd: żadnego wyboru pliku, żadnego progu; publikacja idzie wpis_dodaj z samą treścią', async () => {
  const s = await ze([], UPR(5, 30, true), { wpis_dodaj: ok(P1) }, { wysylka: null });
  assert.equal(zKlasa(s.korzen, 'sp-zdj').length, 0); assert.equal(wszystkie(s.korzen).some((x) => x.tagName === 'INPUT'), false);
  pole(s).wpisz('Bez zdjęcia'); wyslij(s).klik(); await plukanie();
  assert.deepEqual(s.rpc('wpis_dodaj'), [['wpis_dodaj', { p_tresc: 'Bez zdjęcia' }]]);
});

test('(2) próg: bez moze_zdjecie spokojne zdanie z progiem (3 dni treningowe, ile masz), młode konto osobnym zdaniem; bez przycisku i bez wyboru pliku', async () => {
  const s = await ze([], UPR(1, 30, false));
  assert.equal(jeden(s, 'sp-zdj-prog').textContent, 'Zdjęcia we wpisach odblokują się po 3 dniach treningowych (masz 1).');
  assert.equal(zKlasa(s.korzen, 'sp-zdj-dodaj').length, 0); assert.equal(zKlasa(s.korzen, 'sp-zdj-plik').length, 0);
  const m = await ze([], UPR(4, 2, false));
  assert.equal(jeden(m, 'sp-zdj-prog').textContent, 'Zdjęcia we wpisach odblokują się, gdy konto skończy 3 dni.');
  const n = await ze([], UPR(0, 30, false));
  assert.equal(zKlasa(n.korzen, 'sp-zdj').length, 0, 'bez prawa do tekstu nie ma pola, więc i progu zdjęć');
});

test('(3) z moze_zdjecie: „Dodaj zdjęcie”, ukryte pole pliku image/* (galeria i aparat), podpowiedź o trasie spod domu, licznik dzisiejszych zdjęć z listy bez dodatkowych zapytań', async () => {
  const moje = [wpis(P1, { ja: true, id: A, zdjecie_sciezka: sciezka(A, F1) }), wpis(P2, { ja: true, id: A, zdjecie_sciezka: sciezka(A, F2) }, 8, 9), wpis(P3, { ja: true, id: A, zdjecie_sciezka: sciezka(A, F3) }, 7, 9), wpis(P4, { zdjecie_sciezka: sciezka(B, F3) }, 8, 8)];
  const s = await ze(moje, UPR(3, 3, true));
  const wej = jeden(s, 'sp-zdj-plik');
  assert.equal(jeden(s, 'sp-zdj-dodaj').textContent, 'Dodaj zdjęcie'); assert.equal(wej.getAttribute('type'), 'file'); assert.equal(wej.getAttribute('accept'), 'image/*'); assert.equal(wej.getAttribute('capture'), null, 'bez capture: telefon daje wybór galeria albo aparat'); assert.equal(wej.hidden, true);
  assert.equal(zKlasa(s.korzen, 'sp-zdj-rada').length, 0, 'blizna-527: uwaga o trasie spod domu zdjęta z ekranu (do regulaminu)');
  assert.equal(jeden(s, 'sp-zdj-licznik').textContent, 'Zdjęcia dziś: 2 z 3', 'liczą się tylko własne, dzisiejsze, z poprawną ścieżką');
  assert.deepEqual(s.wolania.map((w) => w[0]).sort(), ['spolecznosc_tablica', 'wpisy_uprawnienia']);
  let klik = 0; wej.click = () => klik++; jeden(s, 'sp-zdj-dodaj').klik(); assert.equal(klik, 1, 'przycisk otwiera wybór pliku');
  const tab = dane([]); const pozniej = strona(tab, { wpisy_uprawnienia: UPR(3, 3, true) }); await pozniej.start(); await plukanie();
  assert.equal(jeden(pozniej, 'sp-zdj-licznik').textContent, 'Zdjęcia dziś: 0 z 3');
  tab.zdarzenia = moje.slice(0, 2); pozniej.win.BM_SPOL._stan().wczytano = 0; await pozniej.start(); await plukanie();
  assert.equal(jeden(pozniej, 'sp-zdj-licznik').textContent, 'Zdjęcia dziś: 2 z 3', 'licznik idzie za listą, która przyszła po zbudowaniu pola');
  const pelno = await ze(moje.concat([wpis(F1, { ja: true, id: A, zdjecie_sciezka: sciezka(A, P4) }, 8, 7)]), UPR(3, 3, true));
  assert.equal(jeden(pelno, 'sp-zdj-limit').textContent, 'Na dziś to już 3 zdjęcia. Wróć jutro.'); assert.equal(zKlasa(pelno.korzen, 'sp-zdj-dodaj').length, 0);
});

test('(4) przygotowanie: prepUpload w trybie publikacji, 1280 px, limit 1 MB, jakość schodzi, aż się zmieści; podgląd z adresu blob i „Usuń zdjęcie” (adres zwolniony)', async () => {
  const proby = [];
  const s = await ze([], UPR(3, 5, true), {}, { prepUpload: async (plik, bok, q, max, o) => { proby.push([bok, q, max, o && o.publikacja]); return q > 0.7 ? { ok: false, tooBig: true } : { ok: true, data: jpeg(900 * 1024), ext: 'jpg', contentType: 'image/jpeg' }; } });
  jeden(s, 'sp-wpis-zwin').klik(); await wybierz(s);
  assert.deepEqual(proby, [[1280, 0.85, MB, true], [1280, 0.78, MB, true], [1280, 0.7, MB, true]]);
  const img = zKlasa(jeden(s, 'sp-zdj-podglad'), '').find((x) => x.tagName === 'IMG');
  assert.equal(img.getAttribute('src'), 'blob:podglad-0'); assert.equal(s.url.nowe[0][1].size, 900 * 1024);
  assert.equal(zKlasa(s.korzen, 'sp-zdj-dodaj').length, 0, 'jedno zdjęcie na wpis');
  (s.dok.click || []).forEach((f) => f({ target: new El('div') })); assert.equal(jeden(s, 'sp-wpis-rozw').hidden, false, 'samo zdjęcie bez tekstu: dotknięcie poza polem go nie zwija');
  jeden(s, 'sp-zdj-usun').klik();
  assert.deepEqual(s.url.cofniete, ['blob:podglad-0']); assert.equal(zKlasa(s.korzen, 'sp-zdj-podglad').length, 0); assert.equal(jeden(s, 'sp-zdj-dodaj').textContent, 'Dodaj zdjęcie');
});

test('(5) nagłówek EXIF: wynik z APP1 (Exif/GPS) albo nie-JPEG nie trafia do podglądu; porażka przetwarzania i plik za duży przy każdej jakości mają własne zdania', async () => {
  const przypadki = [
    [async () => ({ ok: true, data: jpeg(50 * 1024, true), ext: 'jpg', contentType: 'image/jpeg' }), 'Nie udało się usunąć danych z pliku zdjęcia. Wybierz inne.'],
    [async () => ({ ok: true, data: new Blob([Buffer.from('GIF89a........')], { type: 'image/jpeg' }), ext: 'jpg', contentType: 'image/jpeg' }), 'Nie udało się usunąć danych z pliku zdjęcia. Wybierz inne.'],
    [async () => ({ ok: true, data: jpeg(50 * 1024), ext: 'heic', contentType: 'image/heic' }), 'Nie udało się przygotować zdjęcia. Wybierz inne albo zapisz je jako JPG.'],
    [async () => ({ ok: false, przetwarzanie: true }), 'Nie udało się przygotować zdjęcia. Wybierz inne albo zapisz je jako JPG.'],
    [async () => ({ ok: false, tooBig: true }), 'Zdjęcie jest za duże nawet po zmniejszeniu. Wybierz inne.'],
    [async () => ({ ok: true, data: jpeg(MB + 10), ext: 'jpg', contentType: 'image/jpeg' }), 'Nie udało się przygotować zdjęcia. Wybierz inne albo zapisz je jako JPG.'],
    [async () => { throw new Error('canvas'); }, 'Nie udało się przygotować zdjęcia. Wybierz inne albo zapisz je jako JPG.'],
    [null, 'Nie udało się przygotować zdjęcia. Wybierz inne albo zapisz je jako JPG.'],
  ];
  for (const [prepUpload, zdanie] of przypadki) {
    const s = await ze([], UPR(3, 5, true), {}, { prepUpload }); await wybierz(s);
    assert.deepEqual(s.dymki, [zdanie]); assert.equal(zKlasa(s.korzen, 'sp-zdj-podglad').length, 0); assert.equal(s.url.nowe.length, 0);
    assert.equal(jeden(s, 'sp-zdj-dodaj').disabled, false, 'można wybrać inne');
  }
  const czysty = await ze([], UPR(3, 5, true)); await wybierz(czysty); assert.equal(zKlasa(czysty.korzen, 'sp-zdj-podglad').length, 1, 'JPEG bez APP1 przechodzi');
});

test('(6) publikacja ze zdjęciem: jedno wywołanie adaptera (treść, blob), bez wpis_dodaj; sukces czyści szkic i zdjęcie i odświeża tablicę', async () => {
  const s = await ze([], UPR(3, 5, true), { wpis_dodaj: ok(P1) });
  jeden(s, 'sp-wpis-zwin').klik(); pole(s).wpisz('  Las rano  '); await wybierz(s);
  const blob = s.url.nowe[0][1]; const przed = s.rpc('spolecznosc_tablica').length;
  wyslij(s).klik(); await plukanie();
  assert.equal(s.wysylki.length, 1); assert.equal(s.wysylki[0][0], 'Las rano'); assert.equal(s.wysylki[0][1], blob);
  assert.equal(s.rpc('wpis_dodaj').length, 0, 'zdjęcie nie idzie przez wpis_dodaj (baza odrzuca ścieżkę: WPIS_ZDJECIE_TYLKO_Z_MODERACJA)');
  assert.equal(pole(s).value, ''); assert.equal(zKlasa(s.korzen, 'sp-zdj-podglad').length, 0); assert.deepEqual(s.url.cofniete, ['blob:podglad-0']);
  assert.equal(s.rpc('spolecznosc_tablica').length, przed + 1); assert.ok(s.dymki.includes('Wpis opublikowany.'));
  assert.equal(jeden(s, 'sp-zdj-licznik').textContent, 'Zdjęcia dziś: 1 z 3', 'licznik z sesji, zanim lista odda ścieżkę');
});

test('(7) błąd adaptera: zdanie z jednej mapy, szkic i zdjęcie zostają, „Opublikuj bez zdjęcia” publikuje samą treść; nieznany kod i wyjątek = zdanie ogólne', async () => {
  for (const [wynik, zdanie] of [[{ ok: false, kod: 'WPIS_ZDJECIE_LIMIT_DOBOWY' }, 'Na dziś to już 3 zdjęcia. Wróć jutro albo opublikuj bez zdjęcia.'], [{ ok: false, kod: 'WPIS_ZDJECIE_NIEDOSTEPNE' }, 'Zdjęcia we wpisach odblokują się po 3 dniach treningowych.'],
    [{ ok: false, kod: 'WPIS_LIMIT_DOBOWY' }, 'Na dziś to już 10 wpisów. Wróć jutro.'], [{ ok: false, kod: 'COS_NOWEGO_Z_E2' }, 'Nie udało się sprawdzić zdjęcia.'], [{ ok: false }, 'Nie udało się sprawdzić zdjęcia.'], [null, 'Nie udało się sprawdzić zdjęcia.'], ['rzuca', 'Nie udało się sprawdzić zdjęcia.']]) {
    const s = await ze([], UPR(3, 5, true), { wpis_dodaj: ok(P2) }, { wysylka: async () => { if (wynik === 'rzuca') throw new Error('x'); return wynik; } });
    jeden(s, 'sp-wpis-zwin').klik(); pole(s).wpisz('Szkic'); await wybierz(s); wyslij(s).klik(); await plukanie();
    assert.deepEqual(s.dymki, [zdanie]); assert.equal(jeden(s, 'sp-zdj-blad').textContent, zdanie);
    assert.equal(pole(s).value, 'Szkic', 'szkic nie ginie'); assert.equal(zKlasa(s.korzen, 'sp-zdj-podglad').length, 1, 'zdjęcie zostaje'); assert.equal(wyslij(s).disabled, false);
    const bez = jeden(s, 'sp-zdj-bez'); assert.equal(bez.textContent, 'Opublikuj bez zdjęcia'); bez.klik(); await plukanie();
    assert.deepEqual(s.rpc('wpis_dodaj'), [['wpis_dodaj', { p_tresc: 'Szkic' }]]);
    assert.equal(pole(s).value, ''); assert.equal(zKlasa(s.korzen, 'sp-zdj-podglad').length, 0);
  }
  const off = await ze([], UPR(3, 5, true)); jeden(off, 'sp-wpis-zwin').klik(); pole(off).wpisz('Bez sieci'); await wybierz(off); off.win.navigator.onLine = false; wyslij(off).klik(); await plukanie();
  assert.equal(off.wysylki.length, 0); assert.deepEqual(off.dymki, ['Bez internetu. Wpis nie został opublikowany.']); assert.ok(jeden(off, 'sp-zdj-bez')); assert.equal(pole(off).value, 'Bez sieci');
});

test('(8) szkic przeżywa przebudowę pola (zmiana uprawnień przy ponownym wczytaniu): tekst i wybrane zdjęcie zostają, pole rozwinięte', async () => {
  let upr = UPR(3, 5, true);
  const s = strona(dane([]), { wpisy_uprawnienia: () => upr }); await s.start(); await plukanie();
  jeden(s, 'sp-wpis-zwin').klik(); pole(s).wpisz('Pisane długo'); await wybierz(s);
  upr = UPR(3, 5, false); s.win.BM_SPOL._stan().wczytano = 0; await s.start(); await plukanie();
  assert.equal(pole(s).value, 'Pisane długo'); assert.equal(jeden(s, 'sp-wpis-zwin').hidden, true); assert.ok(jeden(s, 'sp-zdj-prog'));
  upr = UPR(3, 5, true); s.win.BM_SPOL._stan().wczytano = 0; await s.start(); await plukanie();
  assert.equal(pole(s).value, 'Pisane długo'); assert.equal(zKlasa(s.korzen, 'sp-zdj-podglad').length, 1, 'wybrane zdjęcie wraca z przebudową');
  const zwijanie = s.dok.click || []; zwijanie.forEach((f) => f({ target: new El('div') })); assert.equal(jeden(s, 'sp-wpis-rozw').hidden, false, 'pole ze szkicem nie zwija się');
});

test('(9) karta: zdjecie_sciezka → podpis z kubełka wpisy-zdjecia na 3600 s, ramka 4:3 i leniwe ładowanie; brak pola, null albo obca postać ścieżki = brak zdjęcia i brak zapytań', async () => {
  const s = await ze([wpis(P1, { zdjecie_sciezka: sciezka(B, F1) }), wpis(P2, {}, 8, 9), wpis(P3, { zdjecie_sciezka: null }, 8, 8), wpis(P4, { zdjecie_sciezka: '../' + sciezka(B, F2) }, 8, 7), wpis(F3, { zdjecie_sciezka: sciezka(B, F2).replace('.jpg', '.png') }, 8, 6)], UPR(3, 5, true));
  const foto = zKlasa(s.korzen, 'sp-wpis-foto'); assert.equal(foto.length, 1);
  assert.deepEqual(s.podpisy, [['wpisy-zdjecia', sciezka(B, F1), 3600]]);
  const img = wszystkie(foto[0]).find((x) => x.tagName === 'IMG');
  assert.match(img.getAttribute('src'), /^https:\/\/projekt\.supabase\.co\/storage\/v1\/object\/sign\/wpisy-zdjecia\//);
  assert.equal(img.getAttribute('loading'), 'lazy'); assert.equal(img.getAttribute('width'), '1280'); assert.equal(img.getAttribute('height'), '960'); assert.equal(img.getAttribute('alt'), '');
  assert.match(MODUL, /"#spol-nowa \.sp-wpis-foto\{[^"]*aspect-ratio:4\/3/, 'ramka 4:3 w CSS od początku: lista nie skacze');
  const wiersz = foto[0].parentNode; assert.ok(zKlasa(wiersz, 'sp-wpis-tresc').length === 1, 'zdjęcie pod treścią wpisu');
});

test('(10) leniwie: z IntersectionObserver podpis dopiero, gdy karta wjeżdża na ekran; ten sam adres użyty ponownie bez nowego podpisu', async () => {
  const obs = [];
  class IO { constructor(f, o) { this.f = f; this.o = o; obs.push(this); } observe(x) { this.x = x; } disconnect() { this.off = true; } }
  const s = await ze([wpis(P1, { zdjecie_sciezka: sciezka(B, F1) }), wpis(P2, { zdjecie_sciezka: sciezka(B, F1) }, 8, 9)], UPR(3, 5, true), {}, { IO });
  assert.equal(s.podpisy.length, 0, 'nic przed wjazdem na ekran'); assert.equal(obs[0].o.rootMargin, '300px 0px');
  obs[0].f([{ isIntersecting: false }]); await plukanie(); assert.equal(s.podpisy.length, 0);
  obs[0].f([{ isIntersecting: true }]); await plukanie(); assert.equal(s.podpisy.length, 1); assert.equal(obs[0].off, true);
  obs[1].f([{ isIntersecting: true }]); await plukanie(); assert.equal(s.podpisy.length, 1, 'podpis z pamięci, ważny jeszcze prawie godzinę');
});

test('(11) wygasły adres: błąd obrazu = jeden nowy podpis; drugi błąd albo błąd podpisu = zdjęcie znika bez komunikatu', async () => {
  const s = await ze([wpis(P1, { zdjecie_sciezka: sciezka(B, F1) })], UPR(3, 5, true));
  const f = jeden(s, 'sp-wpis-foto'), img = wszystkie(f).find((x) => x.tagName === 'IMG');
  const pierwszy = img.getAttribute('src'); img.zdarz('error'); await plukanie();
  assert.equal(s.podpisy.length, 2); assert.notEqual(img.getAttribute('src'), pierwszy); assert.equal(f.hidden, false);
  img.zdarz('error'); await plukanie(); assert.equal(s.podpisy.length, 2, 'bez trzeciego podpisu'); assert.equal(f.hidden, true); assert.deepEqual(s.dymki, []);
  const z = await ze([wpis(P1, { zdjecie_sciezka: sciezka(B, F1) })], UPR(3, 5, true), {}, { podpis: () => blad('Object not found') });
  assert.equal(jeden(z, 'sp-wpis-foto').hidden, true); assert.deepEqual(z.dymki, []);
  const h = await ze([wpis(P1, { zdjecie_sciezka: sciezka(B, F1) })], UPR(3, 5, true), {}, { podpis: () => ok({ signedUrl: 'javascript:alert(1)' }) });
  assert.equal(jeden(h, 'sp-wpis-foto').hidden, true, 'adres nie-https odrzucony');
});

test('(12) pełny podgląd: dotknięcie zdjęcia otwiera warstwę bmWarstwa w #spol-nowa; krzyżyk, tło i Escape zamykają; „wstecz” zdejmuje ją tą samą drogą', async () => {
  const s = await ze([wpis(P1, { zdjecie_sciezka: sciezka(B, F1) })], UPR(3, 5, true));
  const src = wszystkie(jeden(s, 'sp-wpis-foto')).find((x) => x.tagName === 'IMG').getAttribute('src');
  jeden(s, 'sp-wpis-foto-b').klik();
  const o = jeden(s, 'sp-podglad'); assert.equal(o.parentNode, s.korzen); assert.equal(o.getAttribute('role'), 'dialog');
  assert.equal(wszystkie(o).find((x) => x.tagName === 'IMG').getAttribute('src'), src); assert.equal(s.warstwy.length, 1);
  jeden(s, 'sp-wpis-foto-b').klik(); assert.equal(zKlasa(s.korzen, 'sp-podglad').length, 1, 'drugi podgląd się nie nakłada');
  jeden(s, 'sp-podglad-x').klik(); assert.equal(zKlasa(s.korzen, 'sp-podglad').length, 0); assert.equal(s.warstwy[0].zamknieta, 1);
  jeden(s, 'sp-wpis-foto-b').klik(); const o2 = jeden(s, 'sp-podglad'); o2.zdarz('click', { target: o2 }); assert.equal(zKlasa(s.korzen, 'sp-podglad').length, 0, 'tło zamyka');
  jeden(s, 'sp-wpis-foto-b').klik(); (s.dok.keydown || []).slice().forEach((f) => f({ key: 'Escape' })); assert.equal(zKlasa(s.korzen, 'sp-podglad').length, 0, 'Escape zamyka');
  assert.equal((s.dok.keydown || []).length, 0, 'nasłuch klawiatury zdjęty');
  jeden(s, 'sp-wpis-foto-b').klik(); s.warstwy[3].zamknij(); assert.equal(zKlasa(s.korzen, 'sp-podglad').length, 0, 'systemowe „wstecz”');
});

test('(13) profil.html, zakładka Wpisy: zdjęcie z podpisanego adresu (1 h) w tym samym kliencie, ramka 4:3, jedno ponowienie, potem cisza; brak pola = brak zdjęcia', async () => {
  const OD = PROFIL.indexOf('/* ── blizna-520 (E3): zdjęcie wpisu na profilu'), DO = PROFIL.indexOf('function _wpisyKarta(', OD);
  assert.ok(OD > 0 && DO > OD); assert.ok(OD > PROFIL.indexOf('function _wpisyKiedy('), 'blok w wycinku, który wykonują testy 508 i 515');
  const podpisy = [], warstwy = [], body = new El('body');
  const ctx = { document: { createElement: (t) => new El(t), body, querySelector: (s) => body.querySelector(s), addEventListener() {}, removeEventListener() {} }, Promise, Date, String, window: { bmWarstwa: { otworz: (f) => { warstwy.push(f); return f; } } },
    sb: { storage: { from: (k) => ({ createSignedUrl: async (sc, ttl) => { podpisy.push([k, sc, ttl]); return ok({ signedUrl: 'https://projekt.supabase.co/s/' + podpisy.length }); } }) } } };
  vm.runInNewContext(PROFIL.slice(OD, DO), ctx);
  assert.equal(ctx._wpisZdjecie({ id: P1, tresc: 'x' }), null); assert.equal(ctx._wpisZdjecie({ zdjecie_sciezka: null }), null); assert.equal(ctx._wpisZdjecie({ zdjecie_sciezka: 'a/b.jpg' }), null); assert.equal(podpisy.length, 0);
  const f = ctx._wpisZdjecie({ zdjecie_sciezka: sciezka(A, F1) }); await plukanie();
  const img = wszystkie(f).find((x) => x.tagName === 'IMG');
  assert.deepEqual(podpisy, [['wpisy-zdjecia', sciezka(A, F1), 3600]]); assert.equal(img.getAttribute('src'), 'https://projekt.supabase.co/s/1'); assert.equal(img.getAttribute('loading'), 'lazy');
  img.zdarz('error'); await plukanie(); assert.equal(podpisy.length, 2); assert.equal(f.hidden, false);
  img.zdarz('error'); await plukanie(); assert.equal(podpisy.length, 2); assert.equal(f.hidden, true);
  const g = ctx._wpisZdjecie({ zdjecie_sciezka: sciezka(A, F2) }); await plukanie(); zKlasa(g, 'pb-wpis-foto-b')[0].klik();
  assert.equal(zKlasa(body, 'pb-wpis-podglad').length, 1); assert.equal(warstwy.length, 1); warstwy[0](); assert.equal(zKlasa(body, 'pb-wpis-podglad').length, 0);
  assert.match(PROFIL, /\.pb-wpis-foto\{[^}]*aspect-ratio:4\/3/);
  assert.match(PROFIL, /tresc\.textContent = String\(w\.tresc == null \? '' : w\.tresc\); k\.appendChild\(tresc\);\n  var zf = _wpisZdjecie\(w\); if \(zf\) k\.appendChild\(zf\);/);
});

test('(14) jedna droga wysyłki: wysylkaZdjecia wołana tylko z adaptera wyslijZdjecieWpisu, adapter tylko z publikacji; w bloku brak fetch, upload, invoke i innerHTML', () => {
  assert.ok(BLOK.length > 8000);
  const KOD = MODUL.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal((KOD.match(/wysylkaZdjecia\(/g) || []).length, 1, 'jedno wywołanie implementacji');
  assert.equal((KOD.match(/wyslijZdjecieWpisu\(/g) || []).length, 2, 'definicja + jedno wywołanie');
  assert.match(BLOK, /function wyslijZdjecieWpisu\(tresc, blob\) \{/);
  assert.match(BLOK, /var wysylkaZdjecia = adapterWyslij, limityZdjec = adapterLimity;/, 'blizna-523: implementacja to adapter funkcji wpis-zdjecie (test 523)');
  const BEZ_ADAPTERA = BLOK.slice(0, BLOK.indexOf('/* ── adapter funkcji wpis-zdjecie')) + BLOK.slice(BLOK.indexOf('  var wysylkaZdjecia = adapterWyslij'));
  assert.ok(BEZ_ADAPTERA.length < BLOK.length - 1500, 'adapter wycięty');
  assert.equal(/\bfetch\(|\.upload\(|functions\.invoke|XMLHttpRequest|innerHTML|insertAdjacentHTML|outerHTML|getPublicUrl|p_zdjecie_sciezka/.test(BEZ_ADAPTERA), false);
  assert.equal(/^\s*(import|export)\s/m.test(MODUL), false);
  assert.equal(MODUL.split('\n').filter((l) => /\.innerHTML\s*=/.test(l)).length, 1, 'jak dotąd jedno innerHTML (stała ikona)');
  assert.match(BLOK, /createSignedUrl\(sciezka, ZDJ_TTL_S\)/); assert.match(BLOK, /ZDJ_TTL_S = 3600/); assert.match(BLOK, /ZDJ_KUBEL = "wpisy-zdjecia"/);
  assert.match(BLOK, /w\.prepUpload\(plik, ZDJ_BOK, q, ZDJ_MAX, \{ publikacja: true \}\)/);
});

test('(15) komunikaty w jednym miejscu: każdy kod zdjęć z migracji 20261254 ma zdanie w BLEDY_ZDJECIA, poza mapą żadnych zdań o zdjęciach; CSS pod #spol-nowa', () => {
  const kody = [...new Set(MIGRACJA.match(/WPIS_ZDJECIE_[A-Z_]+/g))];
  assert.ok(kody.length >= 6);
  const mapa = BLOK.slice(BLOK.indexOf('var BLEDY_ZDJECIA = {'), BLOK.indexOf('};', BLOK.indexOf('var BLEDY_ZDJECIA = {')));
  kody.forEach((k) => assert.ok(mapa.includes(k + ':'), 'zdanie dla ' + k));
  ['ZDJECIA_NIEGOTOWE', 'PRZETWARZANIE', 'ZA_DUZE', 'METADANE', 'SIEC'].forEach((k) => assert.ok(mapa.includes(k + ':')));
  const pozaMapa = BLOK.replace(mapa, ''); assert.equal(/powiedz\("/.test(pozaMapa.replace(/powiedz\("Wpis opublikowany[^"]*"\)/g, '')), false, 'toasty błędów tylko przez komunikatZdjecia');
  const css = MODUL.split('\n').filter((l) => /sp-zdj|sp-wpis-foto|sp-podglad/.test(l) && /^\s*"/.test(l));
  assert.ok(css.length >= 10); css.forEach((l) => assert.match(l, /^\s*"#spol-nowa /, l.slice(0, 60)));
});

test('(16) SPOL_V = skrót modułu; w pliku testu nie ma literałów uuid ani adresów e-mail', () => {
  const V = crypto.createHash('sha256').update(fs.readFileSync(path.join(KORZEN, 'js/spolecznosc-nowa.mjs'))).digest('hex').slice(0, 10);
  assert.ok(ZAW.includes("const SPOL_V = '" + V + "';"));
  assert.equal(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(SAM), false);
  assert.equal(/@[a-z0-9-]+\.[a-z]{2,}/i.test(SAM), false);
});
