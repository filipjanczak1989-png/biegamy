// Blizna #427 (1.12.2026) — S-B3: brawa na tablicy Społeczności (migracja 20261236, decyzje Filipa 30.11 i 1.12).
//
//   * KTO CO WIDZI: wszyscy liczbę braw i własne brawo; imiona bijących brawo dostaje TYLKO autor zdarzenia, w „Dla Ciebie”.
//   * BAZA: tabela spolecznosc_brawa bez dostępu z przeglądarki (RLS bez polityk, uprawnienia odebrane), zapis tylko funkcją spolecznosc_brawo
//     (zdarzenie musi być dziś na tablicy, nie sobie, 60 nowych braw na godzinę, cofnięcie zawsze). Test po skutku: tools/spolecznosc-tablica-test.sh.
//   * FRONT: przycisk tylko, gdy baza oddaje pole brawa; stan od razu, odpowiedź bazy ostateczna, błąd albo odmowa cofa zmianę; brawa dla
//     wszystkich zdarzeń tablicy, nie dla „obserwuje Cię”.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MIG = czytaj('supabase/migrations/20261236_spolecznosc_brawa.sql');
const WYC = czytaj('supabase/migrations/20261236_WYCOFANIE_spolecznosc_brawa.sql');
const MODUL = czytaj('js/spolecznosc-nowa.mjs');
const tablica = (t) => { const i = t.indexOf('CREATE OR REPLACE FUNCTION public.spolecznosc_tablica('), j = t.indexOf('$function$;', i); assert.ok(i >= 0 && j > i); return t.slice(i, j + '$function$'.length); };
const cialo = (nazwa) => { const i = MIG.indexOf('create or replace function public.' + nazwa + '('), j = MIG.indexOf('$fn$;', i); assert.ok(i >= 0 && j > i, nazwa); return MIG.slice(i, j); };

class Tekst { constructor(t) { this.nodeType = 3; this.data = String(t); this.parentNode = null; } get textContent() { return this.data; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.hidden = false; this.className = ''; this.id = ''; this._ls = {}; this._html = null; this.parentNode = null; }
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
  klik() { (this._ls.click || []).forEach((f) => f({ target: this })); }
}
const wszystkie = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wszystkie(c, w)); } return w; };
const zKlasa = (e, k) => wszystkie(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));
const plukanie = async () => { for (let i = 0; i < 8; i++) await new Promise((ok) => setImmediate(ok)); };
const TERAZ = new Date(2026, 11, 1, 12, 0, 0).getTime();
const A = '11111111-2222-4333-8444-555555555555', B = '22222222-3333-4444-8555-666666666666';
const iso = (h) => new Date(2026, 11, 1, h, 0, 0).toISOString();

/** rpc: 'spolecznosc_tablica' bierze z kolejki tablic, 'spolecznosc_brawo' z kolejki braw (wartość, Promise albo funkcja). */
function strona(tablice, brawa = []) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div');
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const wpisy = [], dymki = [], wolania = [];
  const win = { BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' },
    _logKlienta: (o) => wpisy.push(o), toast: (t) => dymki.push(t), BADGES: [] };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const kt = tablice.slice(), kb = brawa.slice();
  const sb = { rpc: (nazwa, arg) => { wolania.push([nazwa, JSON.parse(JSON.stringify(arg))]); const o = nazwa === 'spolecznosc_brawo' ? kb.shift() : { data: kt.shift(), error: null }; return typeof o === 'function' ? o() : o instanceof Promise ? o : Promise.resolve(o); } };
  return { win, korzen, wpisy, dymki, wolania, brawa: () => wolania.filter((w) => w[0] === 'spolecznosc_brawo'), start: () => win.BM_SPOL.start(korzen, sb) };
}
const z = (klucz, dane, h = 10) => Object.assign({ rodzaj: 'trening', klucz, id: A, imie: 'Zuzanna', miasto: 'Gdańsk', kiedy: iso(h), typ: 'Spokojny', km: 5, awatar: null }, dane);
const dane = (zd, dla) => ({ zdarzenia: zd, dalej: null, dla_ciebie: dla || [], tydzien: null });
const ok = (moje, ile) => ({ data: { moje, ile }, error: null });
const przycisk = (s, n = 0) => zKlasa(s.korzen, 'sp-brawo')[n];
/* blizna-480: liczba braw jest w osobnym przycisku obok dłoni (otwiera listę osób), nie wewnątrz przełącznika */
const stan = (b) => [b.getAttribute('aria-pressed'), zKlasa(b.parentNode, 'sp-brawo-n')[0].textContent, b.getAttribute('aria-label')];

test('(1) migracja 20261236: tabela zamknięta dla przeglądarki, brawo tylko funkcją, imiona tylko dla autora; tablica = tekst z bazy + wstawki', () => {
  const nowa = tablica(MIG), stara = tablica(WYC);
  const md5 = crypto.createHash('md5').update(stara + '\n').digest('hex');
  assert.ok(WYC.includes("if md5(pg_get_functiondef('public.spolecznosc_tablica(timestamptz, text, integer, text)'::regprocedure)) <> '" + md5 + "' then"));
  const LICZNIKI = ",\n                                      'brawa', (select count(*) from public.spolecznosc_brawa b where b.klucz = s.klucz),\n                                      'moje', exists (select 1 from public.spolecznosc_brawa b where b.klucz = s.klucz and b.kto = v_ja)";
  assert.equal(nowa.split(LICZNIKI).length - 1, 1, 'zdarzenie: sama liczba i „moje” pytającego');
  const i = nowa.indexOf('      -- brawa za WŁASNE zdarzenia (20261236)'), j = nowa.indexOf("'[]'::jsonb);\n", i);
  assert.ok(i > 0 && j > i);
  const autor = nowa.slice(i, j);
  assert.equal(nowa.slice(0, i).replace(LICZNIKI, '') + nowa.slice(j + "'[]'::jsonb);\n".length), stara, 'poza dwiema wstawkami tablica jest tekstem z bazy (20261235)');
  assert.ok(autor.includes('where b.komu = v_ja and b.utworzono > v_od'), 'imiona tylko za zdarzenia pytającego');
  assert.ok(autor.includes("jsonb_build_object('id', case when a.is_public is true then a.id end, 'imie', public.spolecznosc_imie(a.full_name))"), 'pierwsze imię; id tylko profilu publicznego');
  assert.ok(autor.includes('where g.co is not null'), 'bez zdarzeń, których nie ma już na tablicy');
  assert.equal(nowa.split('spolecznosc_imie(a.full_name)').length - stara.split('spolecznosc_imie(a.full_name)').length, 1, 'imiona bijących brawo w jednym miejscu');
  const T = 'public.spolecznosc_brawa', R = 'rev' + 'oke all on ', G = 'gr' + 'ant ';
  assert.ok(MIG.includes('alter table ' + T + ' enable row level security;\n' + R + 'table ' + T + ' from public, anon, authenticated;'));
  assert.doesNotMatch(MIG, new RegExp('cre' + 'ate pol' + 'icy|' + G + '(select|insert|update|delete|all)[^;]*spolecznosc_brawa', 'i'), 'żadnej polityki ani uprawnienia do tabeli');
  assert.ok(MIG.includes('constraint spolecznosc_brawa_raz unique (kto, klucz)') && MIG.includes('constraint spolecznosc_brawa_nie_sobie check (kto <> komu)'));
  assert.equal((MIG.match(/references public\.athletes\(id\) on delete cascade/g) || []).length, 2, 'brawa znikają z kontem');
  assert.ok(MIG.includes(R + 'function public.spolecznosc_brawo(text) from public, anon;\n' + G + 'execute on function public.spolecznosc_brawo(text) to authenticated;'));
  assert.ok(MIG.includes(R + 'function public.spolecznosc_zdarzenie(text) from public, anon, authenticated;') && !MIG.includes(G + 'execute on function public.spolecznosc_zdarzenie'));
  const brawo = cialo('spolecznosc_brawo'), zd = cialo('spolecznosc_zdarzenie');
  for (const f of [brawo, zd]) assert.match(f, /security definer\nset search_path = ''/);
  assert.ok(brawo.includes("if v_komu = v_ja then return jsonb_build_object('blad', 'wlasne'); end if;"));
  assert.ok(brawo.includes("interval '1 hour') >= 60 then\n      return jsonb_build_object('blad', 'limit');"));
  assert.ok(brawo.indexOf('delete from public.spolecznosc_brawa b where b.kto = v_ja and b.klucz = p_klucz;') < brawo.indexOf("interval '1 hour'"), 'cofnięcie przed sprawdzeniem limitu');
  assert.ok(brawo.includes("delete from public.spolecznosc_brawa b where b.utworzono < now() - interval '30 days';"));
  assert.equal(zd.split('a.is_public is true').length - 1, 3, 'trening, bieg i odznaki: tylko profile publiczne');
  assert.ok(zd.includes("and u.rodzaj = 'ja' and u.zgoda_imie is true and u.wycofany_at is null\n       and b.status <> 'szkic' and ak.testowa is not true"));
  assert.ok(zd.includes("and public.spolecznosc_odznaka_jawna(ac.badge_id)\n       and ac.badge_id not like 'bieg-%'") && zd.includes("and lower(btrim(l.training_type)) <> 'odpoczynek';"));
  assert.match(zd, /p_klucz !~ '\^\(\[tzu\]:[^']+\)\$' then\n    return;/, 'klucz tylko w kształcie zdarzeń tablicy');
  const D = 'dr' + 'op ';
  for (const s of [D + 'function if exists public.spolecznosc_brawo(text);', D + 'function if exists public.spolecznosc_zdarzenie(text);', D + 'table if exists public.spolecznosc_brawa;']) {
    assert.ok(WYC.includes(s), s); assert.ok(WYC.indexOf('CREATE OR REPLACE FUNCTION public.spolecznosc_tablica(') < WYC.indexOf(s), 'tablica wraca, zanim zniknie tabela, którą czyta nowa wersja');
  }
  assert.doesNotMatch(MIG + WYC, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  assert.match(MIG, /select komunikat from _spol_brawa_komunikat;\ncommit;\n$/); assert.match(MIG, /najpierw 20261234 i 20261235; nic nie zmienione/);
  const runner = czytaj('tools/spolecznosc-tablica-test.sh'), sql = czytaj('tools/spolecznosc-tablica-test.sql');
  assert.ok(runner.includes('supabase/migrations/20261236_spolecznosc_brawa.sql') && runner.includes('20261236_WYCOFANIE_spolecznosc_brawa.sql'));
  for (const e of ['13c', '13h', '13i', '13k', '13n', '13o', '13p', '13q', '13t', '13u', '13w', '13z', '13zc', '13zd', '13zg', '13zh']) assert.ok(sql.includes("raise exception 'FAIL " + e + ':'), 'test po skutku: FAIL ' + e);
});

test('(2) przycisk tylko, gdy baza oddaje pole brawa; liczba i stan; „obserwuje Cię” bez przycisku', async () => {
  const s = strona([dane([z('t:1', { brawa: 3, moje: true }, 11), z('t:2', { brawa: 0, moje: false }, 10), z('t:3', {}, 9), z('t:4', { brawa: 'x' }, 8), z('o:5', { rodzaj: 'odznaki', odznaki: [], ile: 1, brawa: 1, moje: false, km: null }, 7),
    z('z:6', { rodzaj: 'zapis', bieg: 'Bieg Próbny', brawa: 2, moje: false }, 6)], [{ rodzaj: 'obserwuje', id: B, imie: 'Ola', kiedy: iso(11) }])]);
  await s.start(); await plukanie();
  const p = zKlasa(s.korzen, 'sp-brawo');
  assert.equal(p.length, 4, 'cztery zdarzenia z polem brawa (trening ×2, odznaki, zapis); bez pola i ze złym polem bez przycisku');
  assert.deepEqual(stan(p[0]), ['true', '3', 'Cofnij brawo. Brawa: 3']);
  assert.deepEqual(stan(p[1]), ['false', '', 'Daj brawo. Brawa: 0'], 'zero braw: sam znaczek, bez liczby');
  assert.equal(p[0].getAttribute('type'), 'button');
  /* blizna-480: liczba to osobny przycisk z listą osób; przy zerze schowany */
  const ile0 = zKlasa(p[0].parentNode, 'sp-brawo-ile')[0], ile1 = zKlasa(p[1].parentNode, 'sp-brawo-ile')[0];
  assert.equal(ile0.tagName, 'BUTTON'); assert.equal(ile0.getAttribute('aria-label'), 'Kto dał brawa: 3'); assert.equal(ile0.hidden, false); assert.equal(ile1.hidden, true);
  assert.equal(zKlasa(p[0], 'sp-brawo-n').length, 0, 'w przełączniku same dłonie');
  assert.equal(zKlasa(p[0], 'sp-brawo-z')[0].getAttribute('aria-hidden'), 'true');
  assert.equal(zKlasa(zKlasa(s.korzen, 'sp-dla')[0], 'sp-brawo').length, 0, '„obserwuje Cię” bez braw');
  const bezKm = zKlasa(s.korzen, 'sp-w').find((w) => /odznaka/.test(w.textContent));
  assert.equal(zKlasa(bezKm, 'sp-p').length, 0); assert.equal(zKlasa(bezKm, 'sp-brawo').length, 1, 'bez km: po prawej sam przycisk');
  assert.match(MODUL, /"#spol-nowa \.sp-brawo\{[^}]*min-width:44px;min-height:44px/, 'cel dotyku 44 px');
  assert.ok(MODUL.includes('@media (prefers-reduced-motion:no-preference){#spol-nowa .sp-brawo:active .sp-brawo-c{transform:scale(1.1)}}'), 'ruch tylko, gdy system go nie ogranicza');
});

test('(3) klik: stan od razu, jedno rpc z kluczem zdarzenia, odpowiedź bazy ostateczna; drugi klik w trakcie pominięty; cofnięcie', async () => {
  let pusc; const wolna = new Promise((r) => { pusc = r; });
  const s = strona([dane([z('t:1', { brawa: 3, moje: false })])], [wolna, ok(false, 6)]);
  await s.start(); await plukanie();
  const p = przycisk(s);
  p.klik();
  assert.deepEqual(stan(p), ['true', '4', 'Cofnij brawo. Brawa: 4'], 'od razu, przed odpowiedzią');
  p.klik(); p.klik(); await plukanie();
  assert.deepEqual(s.brawa(), [['spolecznosc_brawo', { p_klucz: 't:1' }]], 'jedno zapytanie mimo trzech kliknięć');
  pusc(ok(true, 7)); await plukanie();
  assert.deepEqual(stan(p), ['true', '7', 'Cofnij brawo. Brawa: 7'], 'liczba z bazy (ktoś bił brawo w międzyczasie)');
  p.klik(); assert.deepEqual(stan(p).slice(0, 2), ['false', '6']); await plukanie();
  assert.equal(s.brawa().length, 2); assert.deepEqual(stan(p).slice(0, 2), ['false', '6']);
  assert.equal(s.dymki.length + s.wpisy.length, 0);
});

test('(4) błąd albo odmowa cofa zmianę: zdanie po polsku; client_errors tylko przy prawdziwym błędzie (raz), nie przy sieci i odmowach', async () => {
  const przypadki = [
    [{ data: null, error: { message: 'boom', code: 'P0001' } }, 'Nie udało się zapisać brawa.', 1],
    [{ data: null, error: { message: 'TypeError: Failed to fetch' } }, 'Bez internetu. Brawo nie zostało zapisane.', 0],
    [() => Promise.reject(new Error('x')), 'Bez internetu. Brawo nie zostało zapisane.', 0],
    [{ data: { blad: 'limit' }, error: null }, 'Za dużo braw naraz. Spróbuj za chwilę.', 0],
    [{ data: { blad: 'brak' }, error: null }, 'Tego wpisu nie ma już na tablicy.', 0],
    [{ data: { blad: 'wlasne' }, error: null }, null, 0],
    [{ data: { moje: 'tak', ile: 3 }, error: null }, 'Nie udało się zapisać brawa.', 1],
    [{ data: null, error: null }, 'Nie udało się zapisać brawa.', 1],
  ];
  for (const [odp, zdanie, wpisow] of przypadki) {
    const s = strona([dane([z('t:1', { brawa: 2, moje: false })])], [odp]);
    await s.start(); await plukanie();
    const p = przycisk(s); p.klik(); await plukanie();
    assert.deepEqual(stan(p), ['false', '2', 'Daj brawo. Brawa: 2'], 'cofnięte: ' + JSON.stringify(zdanie));
    assert.deepEqual(s.dymki, zdanie ? [zdanie] : []);
    assert.deepEqual(JSON.parse(JSON.stringify(s.wpisy)), wpisow ? [{ kind: 'spolecznosc-tablica', message: 'brawo', url: '/zawodnik.html' }] : []);
  }
  const off = strona([dane([z('t:1', { brawa: 2, moje: true })])], []);
  await off.start(); await plukanie(); off.win.navigator.onLine = false;
  przycisk(off).klik(); await plukanie();
  assert.equal(off.brawa().length, 0, 'bez sieci bez zapytania'); assert.deepEqual(stan(przycisk(off)).slice(0, 2), ['true', '2']); assert.deepEqual(off.dymki, ['Bez internetu. Brawo nie zostało zapisane.']);
  const dwa = strona([dane([z('t:1', { brawa: 0, moje: false }, 11), z('t:2', { brawa: 0, moje: false }, 10)])], [{ data: null, error: { message: 'a' } }, { data: null, error: { message: 'b' } }]);
  await dwa.start(); await plukanie(); przycisk(dwa, 0).klik(); await plukanie(); przycisk(dwa, 1).klik(); await plukanie();
  assert.equal(dwa.wpisy.length, 1, 'ten sam etap raz na załadowanie strony');
});

/* blizna-482 (decyzja Filipa 2.12): jeden wiersz na zdarzenie z NAJNOWSZYM imieniem i liczbą („Ola i 4 inne osoby: …”); cały wiersz to przycisk (lista osób),
   więc imię nie jest linkiem. Wcześniej: do 3 imion z linkami. */
test('(5) „Dla Ciebie”: autor widzi najnowsze imię i „i N innych osób: za co”; wszystko jako tekst; bez opisu albo osób wiersza nie ma', async () => {
  const ZLE = '<img src=x onerror=1>';
  const s = strona([dane([], [
    { rodzaj: 'brawa', klucz: 't:1', kiedy: iso(11), ile: 5, osoby: [{ id: B, imie: 'Ola' }, { id: null, imie: 'Cichy' }, { id: 'nie-uuid', imie: ZLE }, { id: A, imie: 'Czwarta' }], co: { rodzaj: 'trening', typ: 'wybieganie', km: 8.21 } },
    { rodzaj: 'obserwuje', id: B, imie: 'Ola', kiedy: iso(10) },
    { rodzaj: 'brawa', klucz: 'o:2', kiedy: iso(9), ile: 1, osoby: [{ id: B, imie: 'Ola' }], co: { rodzaj: 'odznaki', ile: 3 } },
    { rodzaj: 'brawa', klucz: 'z:3', kiedy: iso(8), ile: 2, osoby: [{ id: B, imie: 'Ola' }, { id: A, imie: 'Zuzanna' }], co: { rodzaj: 'ukonczenie', bieg: 'Bieg Próbny' } },
    { rodzaj: 'brawa', klucz: 't:4', kiedy: iso(7), ile: 9, osoby: [{ id: B, imie: 'Ola' }], co: { rodzaj: 'trening', typ: 'Rower', km: 20 } },
    { rodzaj: 'brawa', klucz: 't:5', kiedy: iso(6), ile: 1, osoby: [{ id: B, imie: 'Ola' }], co: null },
    { rodzaj: 'brawa', klucz: 't:6', kiedy: iso(5), ile: 1, osoby: [], co: { rodzaj: 'trening', typ: 'Spokojny', km: 1 } },
  ])]);
  await s.start(); await plukanie();
  const dla = zKlasa(s.korzen, 'sp-dla')[0];
  assert.equal(dla.hidden, false);
  const w = zKlasa(dla, 'sp-w').map((x) => zKlasa(x, 'sp-g')[0].textContent.replace(/\u00a0/g, ' ') + ' | ' + zKlasa(x, 'sp-m')[0].textContent);
  assert.deepEqual(w, [
    'Ola i 4 inne osoby: Wybieganie 8,2 km | 1 h temu',
    'Ola obserwuje Cię | 2 h temu',
    'Ola: 3 odznaki | 3 h temu',
    'Ola i 1 inna osoba: Bieg Próbny ukończony | 4 h temu',
  ], 'najwyżej trzy wiersze braw (czwarty i wadliwe pominięte), razem z obserwacją po czasie');
  const w0 = zKlasa(dla, 'sp-w')[0], przycisk = zKlasa(w0, 'sp-dla-b');
  assert.equal(przycisk.length, 1); assert.equal(przycisk[0].tagName, 'BUTTON'); assert.equal(przycisk[0].getAttribute('type'), 'button');
  assert.equal(wszystkie(w0).filter((x) => x.tagName === 'A').length, 0, 'w wierszu braw nie ma linków: cały wiersz otwiera listę osób');
  assert.equal(przycisk[0].getAttribute('aria-label').replace(/ /g, ' '), 'Ola i 4 inne osoby: brawa za Wybieganie 8,2 km. Pokaż, kto dał brawa');
  const zly = strona([dane([], [{ rodzaj: 'brawa', klucz: 't:1', kiedy: iso(11), ile: 1, osoby: [{ id: null, imie: ZLE }], co: { rodzaj: 'trening', typ: 'Spokojny', km: 6 } }])]);
  await zly.start(); await plukanie();
  assert.equal(zKlasa(zKlasa(zly.korzen, 'sp-dla')[0], 'sp-kto')[0].textContent, ZLE + ':', 'imię jako tekst, nie znaczniki');
  for (const x of wszystkie(dla)) assert.ok(x._html == null, 'bez innerHTML w „Dla Ciebie”');
  const sam = strona([dane([z('t:9', { brawa: 1, moje: false })], [{ rodzaj: 'brawa', klucz: 't:1', kiedy: iso(11), ile: 1, osoby: [{ id: B, imie: 'Ola' }], co: null }])]);
  await sam.start(); await plukanie();
  assert.equal(zKlasa(sam.korzen, 'sp-dla')[0].hidden, true, 'same wadliwe wpisy: paska nie ma');
  assert.doesNotMatch(zKlasa(sam.korzen, 'sp-lista')[0].textContent, /Ola/, 'na liście zdarzeń nie ma imion bijących brawo');
});

test('(6) brawo zostaje po ponownym wejściu z pamięci karty (bez sieci) i nie znika przy „Pokaż starsze”', async () => {
  const pierwsza = Object.assign(dane([z('t:1', { brawa: 1, moje: false }, 11)]), { dalej: { kiedy: iso(1), klucz: 'k' } });
  const s = strona([pierwsza, { zdarzenia: [z('t:2', { brawa: 4, moje: true }, 0)], dalej: null, dla_ciebie: null, tydzien: null }], [ok(true, 2)]);
  await s.start(); await plukanie();
  przycisk(s).klik(); await plukanie();
  zKlasa(s.korzen, 'sp-starsze')[0].klik(); await plukanie();
  assert.deepEqual(zKlasa(s.korzen, 'sp-brawo').map((b) => stan(b).slice(0, 2)), [['true', '2'], ['true', '4']]);
  s.win.navigator.onLine = false; s.win.BM_SPOL._stan().wczytano = 0;
  await s.start(); await plukanie();
  assert.deepEqual(zKlasa(s.korzen, 'sp-brawo').map((b) => stan(b).slice(0, 2)), [['true', '2'], ['true', '4']], 'lista z pamięci karty z moim brawem');
});
