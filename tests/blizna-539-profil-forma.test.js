/* blizna-539 (Filip 8.12.2026): sekcja „Forma” w profil.html nad życiówkami, na własnym i cudzym profilu ta sama.
   Dane: sb.rpc('forma_statystyki', { p_athlete_id }) (baza, blizna 533). Rysunek słupków: js/karta-km.mjs (blizna 535), tu 26 tygodni w trybie gęstym.
   Zastępuje liczenie km roku i serii tygodni w przeglądarce z blizny 494 (okno 2 lata, 1000 wpisów, „+”).
   Zasady: wynik null (prywatny, blokada) albo brak zalogowania = sekcji nie ma w DOM; null w polu = „brak danych”, nie zero;
   bez TSB, tętna i kalorii; błąd pobrania = krótki komunikat w miejscu sekcji, reszta profilu działa. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const czytaj = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8').replace(/\r\n/g, '\n');
const P = czytaj('profil.html'), MODUL = czytaj('js/karta-km.mjs'), TEKST = czytaj('js/tekst.mjs'), SW = czytaj('sw.js');
const fn = (n) => { let a = P.indexOf('\nasync function ' + n + '(') + 1; if (a <= 0) a = P.indexOf('\nfunction ' + n + '(') + 1; assert.ok(a > 0, n); return P.slice(a, P.indexOf('\n}', a) + 2); };
const css = (sel) => { const a = P.indexOf('\n' + sel + '{'); assert.ok(a >= 0, sel); return P.slice(a, P.indexOf('}', a) + 1); };
const KOD = ['loadForma', '_pfModel', '_pfKm', '_pfNaglowek', '_pfWstaw'].map(fn).join('\n');

/* ── atrapa DOM: tyle, ile potrzebują sekcja i moduł słupków ── */
class El {
  constructor(tag) { this.tagName = tag; this.children = []; this.parentNode = null; this.style = {}; this.attrs = {}; this.className = ''; this.id = ''; this._t = ''; this._html = ''; this.sluchacze = {}; }
  set textContent(v) { this._t = String(v); this.children = []; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  get innerHTML() { return this._html; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { const i = this.children.indexOf(ref); assert.ok(i >= 0, 'insertBefore: brak punktu odniesienia'); if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.splice(this.children.indexOf(ref), 0, c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); assert.ok(i >= 0, 'removeChild: nie moje dziecko'); this.children.splice(i, 1); c.parentNode = null; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  addEventListener(t, f) { (this.sluchacze[t] = this.sluchacze[t] || []).push(f); }
  contains(x) { for (let e = x; e; e = e.parentNode) if (e === this) return true; return false; }
  wszystkie() { return [this].concat(...this.children.map((c) => c.wszystkie())); }
  poKlasie(k) { return this.wszystkie().filter((e) => (' ' + e.className + ' ').includes(' ' + k + ' ')); }
}
function strona(opcje) {
  const o = opcje || {};
  const mk = (tag, id, tekst) => { const e = new El(tag); if (id) e.id = id; if (tekst !== undefined) e.textContent = tekst; return e; };
  const root = mk('body'), naglowek = mk('div', 'naglowek'), tab = mk('div', 'tab-profile'), sekPB = mk('div'), grid = mk('div', 'pbs-grid'), cele = mk('div', 'goals-section');
  sekPB.className = 'section'; sekPB.appendChild(mk('div', '', 'Życiówki')); sekPB.appendChild(grid);
  for (const [id, t] of [['ps-logs', '—'], ['ps-km', '—'], ['ps-km-lbl', 'km w roku'], ['ps-seria', '—']]) naglowek.appendChild(mk('div', id, t));
  root.appendChild(naglowek); root.appendChild(tab); tab.appendChild(mk('div', 'pb-zawody')); tab.appendChild(sekPB); tab.appendChild(cele);
  const document = { getElementById: (id) => root.wszystkie().find((e) => e.id === id) || null, createElement: (t) => new El(t), addEventListener() {} };
  const wolania = [];
  const ctx = { document, isFinite, Number, String, Math, Array, Date, RegExp, Object, console,
    sb: { rpc: (nazwa, arg) => { wolania.push([nazwa, arg]); return typeof o.rpc === 'function' ? o.rpc(ctx) : Promise.resolve(o.rpc); } } };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(TEKST, ctx);
  if (!o.bezModulu) vm.runInContext(MODUL, ctx);
  vm.runInContext('var _myId = ' + JSON.stringify(o.ja === undefined ? 'ja' : o.ja) + ', _targetId = ' + JSON.stringify(o.cel === undefined ? 'cel' : o.cel) + ';\n' + KOD, ctx);
  const tekst = (id) => document.getElementById(id).textContent;
  return { ctx, root, tab, sekPB, cele, document, wolania, tekst, sekcja: () => document.getElementById('pf-forma') };
}
const okres = (od, km, liczba, inne) => ({ od, treningi: (liczba || 0) + (inne || 0), liczba: liczba || 0, km, czas_s: null, czas_liczba: 0, przewyzszenie_m: null, przewyzszenie_liczba: 0, inne_liczba: inne || 0, inne_km: 0 });
/* odpowiedź w kształcie kontraktu 533: dziś wtorek 8.12.2026, bieżący tydzień od pn 7.12 */
function odpowiedz(zmiany) {
  const tygodnie = [];
  for (let i = 25; i >= 0; i--) tygodnie.push(okres(new Date(Date.UTC(2026, 11, 7) - i * 7 * 864e5).toISOString().slice(0, 10), i === 0 ? 12.34 : 30 + i + 0.25, 4, 0));
  const w = { poziom: 'publiczny', athlete_id: 'cel', dzis: '2026-12-08', tydzien: okres('2026-12-07', 12.34, 2, 1), poprzedni_tydzien: okres('2026-11-30', 31.25, 4, 0),
    miesiac: okres('2026-12-01', 43.6, 5, 3), rok: okres('2026-01-01', 1834.56, 212, 14), calosc: okres('2024-03-02', 4100, 500, 30), tygodnie,
    miesiace: [], lata: [], seria_tygodni: 17, najdluzszy_bieg: { km: 42.2, data: '2026-10-11', czas_s: 13000, typ: 'Start' } };
  Object.defineProperty(w, 'prywatne', { enumerable: true, get() { throw new Error('sekcja profilu nie czyta pola prywatne (tętno, typy)'); } });
  return Object.assign(w, zmiany || {});
}

test('(1) model: trzy kafle, 26 tygodni dla modułu, zdanie ze średniej 4 tygodni, liczby nagłówka', () => {
  const s = strona(), m = s.ctx._pfModel(odpowiedz());
  assert.deepEqual(JSON.parse(JSON.stringify(m.kafle)), [
    { et: 'ten tydzień', km: 12.34, biegi: 2, inne: 1 }, { et: 'ten miesiąc', km: 43.6, biegi: 5, inne: 3 }, { et: 'rok 2026', km: 1834.56, biegi: 212, inne: 14 }]);
  assert.equal(m.rokNr, 2026); assert.equal(m.kmRok, 1834.56); assert.equal(m.seria, 17);
  assert.equal(m.tygodnie.length, 26);
  assert.deepEqual(JSON.parse(JSON.stringify(m.tygodnie[25])), { lbl: '07.12', km: 12, okres: '7–13 gru' }, 'ostatni = bieżący tydzień, km do całości jak w zakładce Forma');
  assert.deepEqual(JSON.parse(JSON.stringify(m.tygodnie[24])), { lbl: '30.11', km: 31, okres: '30 lis–6 gru' }, 'tydzień przez granicę miesiąca');
  assert.deepEqual(JSON.parse(JSON.stringify(m.tygodnie[23])), { lbl: '23.11', km: 32, okres: '23–29 lis' });
  assert.equal(m.tygodnie[0].lbl, '15.06');
  assert.equal(m.zdanie, 'Średnio 32,8 km na tydzień w 4 poprzednich tygodniach.', '(31,25 + 32,25 + 33,25 + 34,25) / 4 = 32,75; bieżący, niepełny tydzień poza średnią');
  const przelom = s.ctx._pfModel(odpowiedz({ tygodnie: [okres('2026-12-28', 10, 1, 0)] })).tygodnie[0];
  assert.equal(przelom.okres, '28 gru–3 sty'); assert.equal(przelom.lbl, '28.12');
});

test('(2) null w polu to „brak danych”, nie zero; śmieci w odpowiedzi nie stają się liczbą', () => {
  const s = strona(), M = (z) => s.ctx._pfModel(odpowiedz(z));
  let m = M({ tydzien: Object.assign(okres('2026-12-07', null, null, null), { km: null, liczba: null, inne_liczba: null }) });
  assert.equal(m.kafle[0].km, null); assert.equal(m.kafle[0].biegi, null); assert.equal(m.kafle[0].inne, null);
  assert.equal(M({ tydzien: okres('2026-12-07', 0, 0, 0) }).kafle[0].km, 0, 'zero z bazy zostaje zerem');
  for (const zle of [undefined, '', 'abc', NaN, -5, true, false, {}, [1, 2], Infinity]) assert.equal(M({ rok: Object.assign(okres('2026-01-01', 1, 1, 0), { km: zle }) }).kmRok, null, String(zle));
  assert.equal(M({ rok: Object.assign(okres('2026-01-01', 1, 1, 0), { km: '12.5' }) }).kmRok, 12.5, 'liczba zapisana tekstem (numeric z bazy)');
  for (const brak of [null, undefined, 'x', 7]) { m = M({ miesiac: brak }); assert.equal(m.kafle[1].km, null); assert.equal(m.kafle[1].biegi, null); }
  assert.equal(M({ seria_tygodni: null }).seria, null); assert.equal(M({ seria_tygodni: 0 }).seria, 0);
  const t = odpowiedz().tygodnie; t[23].km = null;
  m = M({ tygodnie: t }); assert.equal(m.zdanie, '', 'średnia tylko z czterech znanych liczb'); assert.equal(m.tygodnie[23].km, 0, 'słupek bez wysokości');
  assert.equal(M({ tygodnie: odpowiedz().tygodnie.slice(-4) }).zdanie, '', 'mniej niż 4 pełne tygodnie: bez zdania');
  assert.equal(M({ tygodnie: odpowiedz().tygodnie.slice(-5) }).zdanie, 'Średnio 32,8 km na tydzień w 4 poprzednich tygodniach.');
  for (const zle of [null, undefined, 'x', {}]) { m = M({ tygodnie: zle }); assert.equal(m.tygodnie.length, 0); assert.equal(m.zdanie, ''); }
  m = M({ tygodnie: [null, { od: 'wczoraj', km: 5 }, { od: '2026-12-07', km: 5 }] }); assert.equal(m.tygodnie.length, 1, 'wpis bez poprawnej daty pominięty');
  m = M({ dzis: null }); assert.equal(m.rokNr, 2026, 'rok z początku okresu, gdy brak pola dzis'); assert.equal(m.kafle[2].et, 'rok 2026');
  m = M({ dzis: null, rok: null }); assert.equal(m.rokNr, null); assert.equal(m.kafle[2].et, 'ten rok');
  const zera = odpowiedz().tygodnie.map((x) => Object.assign(x, { km: 0 }));
  assert.equal(M({ tygodnie: zera }).zdanie, 'Średnio 0 km na tydzień w 4 poprzednich tygodniach.', 'same zera to liczba, nie brak');
});

test('(3) zapis km: do 100 jedna cyfra po przecinku, od 100 całość; brak liczby słownie', () => {
  const { ctx } = strona(), k = ctx._pfKm;
  assert.equal(k(0), '0'); assert.equal(k(8.24), '8,2'); assert.equal(k(8.25), '8,3'); assert.equal(k(42), '42'); assert.equal(k(99.94), '99,9');
  assert.equal(k(100), '100'); assert.equal(k(100.4), '100'); assert.equal(k(100.5), '101'); assert.equal(k(1834.56).replace(/\s/g, ''), '1835');
  for (const zle of [null, undefined, NaN, Infinity]) assert.equal(k(zle), 'brak danych');
});

test('(4) sekcja w DOM: tuż nad życiówkami, kafle, słupki z modułu, zdanie; ponowne wstawienie nie dubluje; null zdejmuje', () => {
  const s = strona(), m = s.ctx._pfModel(odpowiedz());
  assert.equal(s.sekcja(), null, 'przed pobraniem sekcji nie ma');
  const rysowania = [], prawdziwe = s.ctx.BM_KARTA_KM.rysuj;
  s.ctx.BM_KARTA_KM.rysuj = (b, sumEl, dane, tryb) => { rysowania.push({ wDokumencie: s.root.contains(b), sumEl, tryb, klucze: Object.keys(dane).join(',') }); return prawdziwe(b, sumEl, dane, tryb); };
  const sek = s.ctx._pfWstaw(m);
  assert.equal(s.sekcja(), sek); assert.equal(sek.className, 'section pf-forma');
  assert.equal(s.tab.children.indexOf(sek) + 1, s.tab.children.indexOf(s.sekPB), 'bezpośrednio przed sekcją życiówek');
  assert.equal(sek.poKlasie('section-title')[0].textContent, 'Forma');
  const kafle = sek.poKlasie('pf-k').map((k) => k.children.map((c) => c.className + ': ' + c.textContent));
  assert.deepEqual(kafle, [
    ['pf-k-v: 12,3km', 'pf-k-e: ten tydzień', 'pf-k-p: 2 biegi', 'pf-k-i: inne: 1'],
    ['pf-k-v: 43,6km', 'pf-k-e: ten miesiąc', 'pf-k-p: 5 biegów', 'pf-k-i: inne: 3'],
    [sek.poKlasie('pf-k')[2].children[0].className + ': ' + sek.poKlasie('pf-k')[2].children[0].textContent, 'pf-k-e: rok 2026', 'pf-k-p: 212 biegów', 'pf-k-i: inne: 14']]);
  assert.equal(sek.poKlasie('pf-k-i')[2].attrs.title, 'Inne aktywności (poza biegami): 14');
  assert.deepEqual(sek.poKlasie('pf-k-v').map((e) => e.className), ['pf-k-v', 'pf-k-v', 'pf-k-v'], 'do 5 znaków zwykła wielkość liczby');
  assert.equal(sek.poKlasie('pf-k')[2].children[0].textContent.replace(/\s/g, ''), '1835km');
  const box = s.document.getElementById('pf-wykres');
  assert.ok(box && box.className === 'pf-wykres'); assert.equal((box.innerHTML.match(/data-kmk="/g) || []).length, 26, '26 słupków narysował moduł');
  assert.ok(box.innerHTML.includes('aria-label="7–13 gru · 12 km"')); assert.ok((box.sluchacze.click || []).length === 1, 'dymek po dotknięciu: nasłuch modułu');
  assert.equal(box.attrs.role, 'group');
  assert.deepEqual(rysowania, [{ wDokumencie: true, sumEl: null, tryb: 'week', klucze: 'tygodnie' }], 'rysowanie po wstawieniu do dokumentu (moduł mierzy dymek), tryb tygodni, bez wiersza sumy');
  assert.equal((box.innerHTML.match(/white-space:nowrap;">\d\d\.\d\d<\/div>/g) || []).length, 7, 'podpisy co czwarty tydzień: 7 z 26');
  assert.deepEqual(sek.poKlasie('pf-zdanie').map((e) => e.textContent), ['Średnio 32,8 km na tydzień w 4 poprzednich tygodniach.']);
  assert.deepEqual(sek.children.map((c) => c.className), ['section-hdr', 'pf-liczby', 'pf-wykres', 'pf-zdanie']);
  s.ctx._pfWstaw(m); s.ctx._pfWstaw(m);
  assert.equal(s.root.wszystkie().filter((e) => e.id === 'pf-forma').length, 1, 'jedna sekcja po trzech wstawieniach');
  assert.equal(s.ctx._pfWstaw(null), null); assert.equal(s.sekcja(), null, 'null: sekcji nie ma w DOM'); assert.equal(s.root.wszystkie().filter((e) => /pf-/.test(e.className)).length, 0);
});

test('(5) sekcja: „brak danych” w kaflu, bez wiersza innych aktywności przy zerze, bez zdania i bez wykresu, gdy nie ma z czego', () => {
  const s = strona();
  let m = s.ctx._pfModel(odpowiedz({ tydzien: Object.assign(okres('2026-12-07', 0, 0, 0), { km: null, liczba: null }), miesiac: okres('2026-12-01', 0, 0, 0), rok: okres('2026-01-01', 5, 1, 0), tygodnie: [] }));
  let sek = s.ctx._pfWstaw(m);
  const k = sek.poKlasie('pf-k').map((x) => x.children.map((c) => c.className + ': ' + c.textContent));
  assert.deepEqual(k[0], ['pf-k-v pf-brak: brak danych', 'pf-k-e: ten tydzień'], 'brak liczby: słownie, bez „km” i bez „0 biegów”');
  assert.deepEqual(k[1], ['pf-k-v: 0km', 'pf-k-e: ten miesiąc', 'pf-k-p: 0 biegów'], 'zero z bazy zostaje zerem; bez wiersza innych aktywności');
  assert.deepEqual(k[2], ['pf-k-v: 5km', 'pf-k-e: rok 2026', 'pf-k-p: 1 bieg']);
  assert.deepEqual(sek.children.map((c) => c.className), ['section-hdr', 'pf-liczby'], 'bez tygodni: bez wykresu i bez zdania');
  sek = s.ctx._pfWstaw(s.ctx._pfModel(odpowiedz({ rok: okres('2026-01-01', 12345.6, 1012, 214), miesiac: okres('2026-12-01', 99.94, 1, 0) })));
  assert.deepEqual(sek.poKlasie('pf-k-v').map((e) => e.className), ['pf-k-v', 'pf-k-v', 'pf-k-v pf-dluga'], 'liczba dłuższa niż 5 znaków („12 346”) mniejszą czcionką: przy 26 px wychodziła poza kafel na 320 px; „99,9” i „1 835” zostają');
  assert.equal(sek.poKlasie('pf-k-i')[1].textContent, 'inne: 214');
  for (const [n, forma] of [[2, '2 biegi'], [4, '4 biegi'], [5, '5 biegów'], [12, '12 biegów'], [22, '22 biegi'], [112, '112 biegów']]) {
    sek = s.ctx._pfWstaw(s.ctx._pfModel(odpowiedz({ tydzien: okres('2026-12-07', 1, n, n) })));
    assert.equal(sek.poKlasie('pf-k-p')[0].textContent, forma);
  }
  const bez = strona({ bezModulu: true });
  sek = bez.ctx._pfWstaw(bez.ctx._pfModel(odpowiedz()));
  assert.deepEqual(sek.children.map((c) => c.className), ['section-hdr', 'pf-liczby', 'pf-zdanie'], 'moduł słupków się nie wczytał: liczby i zdanie zostają');
  const bezPB = strona(); bezPB.sekPB.removeChild(bezPB.document.getElementById('pbs-grid'));
  assert.equal(bezPB.ctx._pfWstaw(bezPB.ctx._pfModel(odpowiedz())), null, 'brak sekcji życiówek (inny widok): nic nie wstawia, bez wyjątku');
});

test('(6) pobranie: wynik null, brak zalogowania i brak uprawnień = sekcji nie ma w DOM, nagłówek zostaje „—”', async () => {
  for (const [nazwa, opcje, ileWolan] of [
    ['null (profil prywatny albo blokada)', { rpc: { data: null, error: null } }, 1],
    ['niezalogowany: bez wywołania', { ja: null, rpc: { data: odpowiedz(), error: null } }, 0],
    ['brak celu: bez wywołania', { cel: null, rpc: { data: odpowiedz(), error: null } }, 0],
    ['anon 42501', { rpc: { data: null, error: { code: '42501', message: 'permission denied for function forma_statystyki' } } }, 1],
    ['bez konta P0001', { rpc: { data: null, error: { code: 'P0001', message: 'FORMA_NIEZALOGOWANY' } } }, 1],
    ['tablica zamiast obiektu', { rpc: { data: [odpowiedz()], error: null } }, 1],
    ['tekst zamiast obiektu', { rpc: { data: 'ok', error: null } }, 1],
    ['pusta odpowiedź klienta', { rpc: undefined }, 1],
  ]) {
    const s = strona(opcje); await s.ctx.loadForma();
    assert.equal(s.sekcja(), null, nazwa); assert.equal(s.wolania.length, ileWolan, nazwa);
    assert.equal(s.tekst('ps-km'), '—', nazwa); assert.equal(s.tekst('ps-seria'), '—', nazwa); assert.equal(s.tekst('ps-km-lbl'), 'km w roku', nazwa);
    assert.equal(s.root.wszystkie().filter((e) => /pf-/.test(e.className)).length, 0, nazwa + ': żadnego śladu sekcji');
  }
});

test('(7) pobranie udane: jedno wywołanie funkcji bazy z id oglądanego profilu, sekcja i nagłówek z tej samej odpowiedzi; własny profil tak samo', async () => {
  const s = strona({ rpc: { data: odpowiedz(), error: null } }); await s.ctx.loadForma();
  assert.deepEqual(JSON.parse(JSON.stringify(s.wolania)), [['forma_statystyki', { p_athlete_id: 'cel' }]]);
  assert.ok(s.sekcja()); assert.equal(s.tekst('ps-km').replace(/\s/g, ''), '1835'); assert.equal(s.tekst('ps-km-lbl'), 'km w 2026'); assert.equal(s.tekst('ps-seria'), '17');
  assert.equal(s.tekst('ps-logs'), '—', 'licznik treningów nie jest z tej funkcji');
  const wl = strona({ ja: 'ja', cel: 'ja', rpc: { data: odpowiedz({ poziom: 'pelny' }), error: null } }); await wl.ctx.loadForma();
  assert.deepEqual(JSON.parse(JSON.stringify(wl.wolania)), [['forma_statystyki', { p_athlete_id: 'ja' }]]);
  assert.deepEqual(wl.sekcja().children.map((c) => c.className), ['section-hdr', 'pf-liczby', 'pf-wykres', 'pf-zdanie'], 'własny profil: ta sama sekcja');
  assert.equal(wl.sekcja().textContent, s.sekcja().textContent);
  const z = strona({ rpc: { data: odpowiedz({ rok: null, seria_tygodni: null }), error: null } }); await z.ctx.loadForma();
  assert.equal(z.tekst('ps-km'), '—', 'brak liczby w odpowiedzi: „—”, nie zero'); assert.equal(z.tekst('ps-seria'), '—'); assert.equal(z.tekst('ps-km-lbl'), 'km w 2026');
  const zero = strona({ rpc: { data: odpowiedz({ rok: okres('2026-01-01', 0, 0, 0), seria_tygodni: 0 }), error: null } }); await zero.ctx.loadForma();
  assert.equal(zero.tekst('ps-km'), '0'); assert.equal(zero.tekst('ps-seria'), '0', 'zero z bazy to zero');
  const tekst = s.sekcja().textContent + s.sekcja().wszystkie().map((e) => e.innerHTML).join(' ');
  assert.doesNotMatch(tekst, /TSB|tętn|kalor|kcal|bpm|CTL|ATL/i, 'bez TSB, tętna i kalorii');
});

test('(8) błąd pobrania: krótki komunikat w miejscu sekcji z przyciskiem „Ponów”; ponowienie zastępuje komunikat sekcją', async () => {
  for (const [nazwa, rpc] of [['błąd z bazy', { data: null, error: { code: '57014', message: 'canceling statement due to statement timeout' } }], ['błąd sieci', { data: null, error: { message: 'TypeError: Failed to fetch' } }],
    ['wyjątek klienta', () => Promise.reject(new Error('offline'))], ['wyjątek bez treści', () => Promise.reject(null)]]) {
    const s = strona({ rpc }); await s.ctx.loadForma();
    const sek = s.sekcja(); assert.ok(sek, nazwa);
    assert.equal(s.tab.children.indexOf(sek) + 1, s.tab.children.indexOf(s.sekPB), nazwa + ': w miejscu sekcji');
    assert.deepEqual(sek.children.map((c) => c.className), ['section-hdr', 'pf-blad'], nazwa);
    const b = sek.poKlasie('pf-blad')[0]; assert.equal(b.children[0].textContent, 'Nie udało się wczytać formy.'); assert.equal(b.attrs.role, 'status');
    assert.equal(b.children[1].tagName, 'button'); assert.equal(b.children[1].textContent, 'Ponów'); assert.equal(b.children[1].type, 'button');
    assert.equal(s.tekst('ps-km'), '—', nazwa); assert.equal(s.tekst('ps-seria'), '—', nazwa);
    assert.ok(s.cele.parentNode === s.tab && s.sekPB.parentNode === s.tab, 'reszta profilu nietknięta');
  }
  let odp = { data: null, error: { message: 'x' } };
  const s = strona({ rpc: () => Promise.resolve(odp) }); await s.ctx.loadForma();
  odp = { data: odpowiedz(), error: null };
  s.sekcja().poKlasie('pf-blad')[0].children[1].onclick(); await new Promise((r) => setImmediate(r));
  assert.equal(s.wolania.length, 2); assert.equal(s.sekcja().poKlasie('pf-blad').length, 0); assert.equal(s.sekcja().poKlasie('pf-k').length, 3);
  assert.equal(s.root.wszystkie().filter((e) => e.id === 'pf-forma').length, 1);
  odp = { data: null, error: null }; await s.ctx.loadForma();
  assert.equal(s.sekcja(), null, 'po ponownym wczytaniu z wynikiem null stara sekcja znika');
});

test('(9) odpowiedź dla profilu, którego już nie oglądam, niczego nie wstawia', async () => {
  let puszcz; const czeka = new Promise((r) => { puszcz = r; });
  const s = strona({ rpc: () => czeka }); const p = s.ctx.loadForma();
  vm.runInContext('_targetId = "inny";', s.ctx); puszcz({ data: odpowiedz(), error: null }); await p;
  assert.equal(s.sekcja(), null); assert.equal(s.tekst('ps-km'), '—');
  let puszcz2; const czeka2 = new Promise((r) => { puszcz2 = r; });
  const s2 = strona({ rpc: () => czeka2 }); const p2 = s2.ctx.loadForma();
  vm.runInContext('_targetId = "inny";', s2.ctx); puszcz2({ data: null, error: { message: 'x' } }); await p2;
  assert.equal(s2.sekcja(), null, 'ani komunikatu o błędzie cudzego pobrania');
});

test('(10) moduł słupków, tryb gęsty: ponad 16 słupków podpis co czwarty od końca i bez liczb nad słupkami; do 16 jak dotąd', () => {
  const rysuj = (n) => {
    const s = strona(), box = new El('div'), tyg = [];
    for (let i = 0; i < n; i++) tyg.push({ lbl: 'L' + i, km: 10 + i, okres: 'tydzień ' + i });
    s.ctx.BM_KARTA_KM.rysuj(box, null, { tygodnie: tyg }, 'week');
    return [...box.innerHTML.matchAll(/<div style="flex:1;[^>]*data-kmk="(\d+)" aria-label="([^"]*)"><div[^>]*>([^<]*)<\/div><div[^>]*><\/div><div[^>]*>([^<]*)<\/div><\/div>/g)].map((m) => ({ i: +m[1], aria: m[2], nad: m[3], pod: m[4] }));
  };
  const g = rysuj(26);
  assert.equal(g.length, 26);
  assert.deepEqual(g.filter((k) => k.pod !== '&nbsp;').map((k) => k.i), [1, 5, 9, 13, 17, 21, 25], 'podpis co czwarty, ostatni (bieżący tydzień) zawsze podpisany');
  assert.ok(g.every((k) => k.nad === '&nbsp;'), 'liczby nad słupkami schowane (zachodziłyby na siebie)');
  assert.equal(g[25].aria, 'tydzień 25 · 35 km', 'dystans zostaje w dymku i dla czytnika');
  const d17 = rysuj(17); assert.ok(d17.every((k) => k.nad === '&nbsp;')); assert.deepEqual(d17.filter((k) => k.pod !== '&nbsp;').map((k) => k.i), [0, 4, 8, 12, 16]);
  for (const n of [12, 16]) {
    const r = rysuj(n);
    assert.deepEqual(r.map((k) => k.nad), r.map((k) => String(10 + k.i)), n + ' słupków: liczby nad słupkami jak dotąd');
    assert.deepEqual(r.filter((k) => k.pod !== '&nbsp;').map((k) => k.i), r.map((k) => k.i).filter((i) => (n - 1 - i) % 2 === 0), n + ' słupków: podpis co drugi');
  }
  const m8 = rysuj(8); assert.ok(m8.every((k) => k.pod !== '&nbsp;' && k.nad !== '&nbsp;'), 'do 8 słupków wszystko podpisane');
  assert.match(MODUL, /\n  var GESTO_OD = 16;\n/);
});

test('(11) strona: stare liczenie z 494 zdjęte, moduł słupków dołączony i w pamięci podręcznej, sekcji nie ma w HTML, cele dotyku i szerokość 320 px', () => {
  assert.doesNotMatch(P, /_pbLiczby|od\.setFullYear\(od\.getFullYear\(\) - 2\)|lz\.plus/, 'liczenie km roku i serii w przeglądarce usunięte');
  const ls = fn('loadStats');
  assert.doesNotMatch(ls, /\.limit\(1000\)|logged_at,distance_km,training_type/, 'profil nie pobiera już do 1000 wpisów na liczby nagłówka');
  assert.match(ls, /\n  await loadForma\(\);\n\}$/); assert.match(ls, /count: nTr/, 'licznik treningów zostaje');
  assert.equal(P.split("sb.rpc('forma_statystyki', { p_athlete_id: dla })").length - 1, 1, 'jedno miejsce wywołania');
  assert.equal(P.split('<script src="js/karta-km.mjs"></script>').length - 1, 1); assert.ok(P.indexOf('<script src="js/karta-km.mjs"></script>') < P.indexOf('async function loadForma()'));
  assert.ok(P.indexOf('<script src="sb.js"></script>') < P.indexOf('<script src="js/karta-km.mjs"></script>'));
  assert.ok(SW.includes("'/js/karta-km.mjs',"), 'słupki działają bez sieci');
  assert.doesNotMatch(P, /id="pf-forma"|class="[^"]*pf-forma/, 'sekcja powstaje dopiero z danych: w HTML jej nie ma');
  const wstaw = fn('_pfWstaw');
  assert.doesNotMatch(wstaw, /innerHTML|insertAdjacentHTML|outerHTML/, 'treść przez textContent');
  assert.doesNotMatch(KOD, /prywatne|tetno|hr_|kalor|kcal|tsb|ctl|atl\b/i, 'kod sekcji nie sięga po tętno, kalorie ani TSB');
  assert.match(css('.pf-liczby'), /display:flex;gap:8px;/); assert.match(css('.pf-k'), /flex:1;min-width:0;/, 'trzy kafle dzielą szerokość, także na 320 px');
  assert.match(css('.pf-k-v'), /white-space:nowrap;/); assert.match(css('.pf-k-v.pf-dluga'), /^\n\.pf-k-v\.pf-dluga\{font-size:20px;line-height:26px;\}$/); assert.match(css('.pf-k-e'), /white-space:nowrap;/);
  assert.match(css('.pf-wykres'), /^\n\.pf-wykres\{display:flex;align-items:flex-end;gap:2px;height:130px;\}$/, 'odstęp 2 px: 26 słupków mieści się na 320 px; wysokość celu dotyku 130 px');
  assert.match(css('.pf-blad button'), /min-height:44px;min-width:44px;/);
  assert.ok(P.includes("['.p-tiles-row','.profile-stats','.p-nav-grid']"), 'widok wylogowany dalej chowa liczby nagłówka (i nie woła loadStats)');
  const pub = P.slice(P.indexOf("_myId = null; _myUserId = null; _targetId = a.id;"), P.indexOf("_myId = null; _myUserId = null; _targetId = a.id;") + 4000);
  assert.doesNotMatch(pub, /loadForma|loadStats|forma_statystyki/, 'widok wylogowany nie pobiera formy');
  for (const p of ['tests/blizna-539-profil-forma.test.js']) { const t = czytaj(p); assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i); }
});
