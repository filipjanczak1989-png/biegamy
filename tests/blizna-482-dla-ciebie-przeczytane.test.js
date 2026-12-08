// Blizna #482 (2.12.2026) — karta „Dla Ciebie”: brawa z nieprzeczytanych wpisów dzwonka (wspólny stan), 48 h, jeden wiersz na zdarzenie,
// dotknięcie = przeczytane + arkusz z listą osób; „Ktoś z BiegaMy” w jednej funkcji imienia; skrót e-maila w powiadomieniu o rejestracji.
//
//   Zgłoszenie Filipa 19:30: w Społeczności wisiała karta „DLA CIEBIE” z „Zawodnik brawa: Spokojny 6,0 km · 6 min temu” i nic jej nie chowało
//   (stan „przeczytane” nie istniał, dotknięcie nic nie robiło, znikała dopiero po 7 dniach). Decyzje 19:40:
//   1) dotknięcie → arkusz treningu z listą osób i wpis przeczytany (znika); 2) jeden stan z dzwonkiem (bez localStorage); 3) 48 h od ostatniego
//   brawa; 4) jeden wiersz na trening: „<imię> i N innych osób: <trening>”, imiona wg zasad z 17:46; 5) nic nowego = sekcja niewidoczna;
//   6) „Ktoś z BiegaMy” zamiast „Zawodnik” w jednym miejscu; „obserwuje Cię” też 48 h; rejestracja z e-mailem w imieniu: „fi…@…” (bez domeny),
//   stary wpis bez zmian.
//   Baza po skutku: tools/spolecznosc-dla-ciebie-test.sh (przeczytane, obcy nie oznaczy cudzego, nowe brawo wraca, 47/49 h, obserwacje 48 h, pusta
//   karta, profil prywatny autora, prywatna osoba u autora, e-mail w imieniu, rejestracja). Testy tablicy i kafla Dziś znają obie wersje.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/spolecznosc-nowa.mjs');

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
const TERAZ = new Date(2026, 11, 2, 20, 0, 0).getTime(), iso = (h) => new Date(2026, 11, 2, h, 0, 0).toISOString();
const LOG = '11111111-2222-4333-8444-555555555555', B = '22222222-3333-4444-8555-666666666666';
const KT = 't:' + LOG, KO = 'o:' + B + ':2026-12-02';

/** Moduł Społeczności w atrapie: tablica z kolejki; from('notifications').update(...) zapisuje zapytania; arkusz, lista i dzwonek nagrywane. */
function strona(dla, { arkuszOk = true } = {}) {
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(TERAZ); } static now() { return TERAZ; } };
  const head = new El('head'), korzen = new El('div'), sluchacze = {}, zdarzenia = [], aktualizacje = [];
  const doc = { head, createElement: (t) => new El(t), createTextNode: (t) => new Tekst(t), getElementById: (id) => wszystkie(head).find((x) => x.id === id) || null };
  const win = { BM_DZIS: { km: (x) => (Number(x) > 0 ? Number(x).toFixed(1).replace('.', ',') : '—'), kmSuma: (x) => String(Math.round(Number(x))) }, navigator: { onLine: true }, location: { pathname: '/zawodnik.html' },
    _logKlienta() {}, toast() {}, BADGES: [],
    addEventListener: (t, f) => { (sluchacze[t] = sluchacze[t] || []).push(f); },
    bmSzczegolTreningu: (id, info) => { zdarzenia.push(['arkusz', id, info.klucz, info.imie, info.brawa]); return Promise.resolve(arkuszOk); },
    bmBrawaOsoby: (k) => { zdarzenia.push(['lista', k]); return Promise.resolve(true); },
    checkNotifications: () => { zdarzenia.push(['dzwonek']); } };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: () => 1, clearTimeout() {} });
  const sb = { rpc: () => Promise.resolve({ data: { zdarzenia: [], dalej: null, dla_ciebie: dla, tydzien: null }, error: null }),
    from: (t) => { const q = { t, filtry: [] }; const l = { update(v) { q.zmiana = v; return l; }, eq(k, v) { q.filtry.push([k, v]); return l; },
      then(a, b) { aktualizacje.push(JSON.parse(JSON.stringify(q))); return Promise.resolve({ data: null, error: null }).then(a, b); } }; return l; } };
  return { win, korzen, zdarzenia, aktualizacje, wyslij: (t) => (sluchacze[t] || []).forEach((f) => f({ type: t })), start: () => win.BM_SPOL.start(korzen, sb) };
}
const dla = (s) => zKlasa(s.korzen, 'sp-dla')[0];
const wiersze = (s) => zKlasa(dla(s), 'sp-w').map((x) => x.textContent.replace(/\u00a0/g, ' '));
const BRAWO = (klucz, dod) => Object.assign({ rodzaj: 'brawa', klucz, kiedy: iso(19), ile: 3, osoby: [{ id: null, imie: 'Ktoś z BiegaMy' }], co: { rodzaj: 'trening', typ: 'Spokojny', km: 6 } }, dod || {});
const OBS = { rodzaj: 'obserwuje', id: B, imie: 'Ola', awatar: null, kiedy: iso(18) };

test('(1) jeden wiersz na zdarzenie: najnowsze imię i „i N innych osób: <za co>”; cały wiersz to przycisk; zero = bez „i N”', async () => {
  const s = strona([BRAWO(KT), BRAWO(KO, { kiedy: iso(17), ile: 1, osoby: [{ id: B, imie: 'Ola' }], co: { rodzaj: 'odznaki', ile: 1 } }), OBS]);
  await s.start(); await plukanie();
  assert.equal(dla(s).hidden, false);
  assert.deepEqual(wiersze(s), ['👏Ktoś z BiegaMy i 2 inne osoby: Spokojny 6,0 km1 h temu', 'OOla obserwuje Cię2 h temu', '👏Ola: odznaka3 h temu']);
  const b = zKlasa(dla(s), 'sp-dla-b'); assert.equal(b.length, 2, 'tylko wiersze braw są przyciskami');
  assert.equal(b[0].tagName, 'BUTTON'); assert.equal(b[0].getAttribute('type'), 'button');
  assert.equal(b[0].getAttribute('aria-label').replace(/\u00a0/g, ' '), 'Ktoś z BiegaMy i 2 inne osoby: brawa za Spokojny 6,0 km. Pokaż, kto dał brawa');
  for (const [ile, t] of [[2, 'i 1 inna osoba'], [5, 'i 4 inne osoby'], [6, 'i 5 innych osób'], [13, 'i 12 innych osób'], [23, 'i 22 inne osoby']]) {
    const x = strona([BRAWO(KT, { ile })]); await x.start(); await plukanie(); assert.ok(wiersze(x)[0].includes('Ktoś z BiegaMy ' + t + ':'), t);
  }
  assert.match(MODUL, /"#spol-nowa \.sp-dla-b\{[^"]*min-height:44px/, 'cel dotyku 44 px');
});

test('(2) dotknięcie treningu: wpis przeczytany (zapytanie jak w dzwonku), wiersz znika od razu, arkusz treningu, potem lista osób, licznik dzwonka', async () => {
  const s = strona([BRAWO(KT), OBS]); await s.start(); await plukanie();
  zKlasa(dla(s), 'sp-dla-b')[0].klik(); await plukanie();
  assert.deepEqual(s.aktualizacje, [{ t: 'notifications', zmiana: { read: true }, filtry: [['type', 'brawa'], ['klucz', KT]] }], 'jedno zapytanie: ten wpis „brawa” (RLS: tylko własne)');
  assert.deepEqual(s.zdarzenia.slice().sort(), [['arkusz', LOG, KT, 'Ty', 3], ['dzwonek'], ['lista', KT]].sort(), 'arkusz treningu, lista osób na nim, odświeżony dzwonek');
  assert.ok(s.zdarzenia.findIndex((z) => z[0] === 'arkusz') < s.zdarzenia.findIndex((z) => z[0] === 'lista'), 'lista po arkuszu');
  assert.deepEqual(wiersze(s), ['OOla obserwuje Cię2 h temu'], 'wiersz braw zniknął, obserwacja została');
  assert.deepEqual(s.win.BM_SPOL._stan().dla.map((x) => x.rodzaj), ['obserwuje']);
  const bez = strona([BRAWO(KT)], { arkuszOk: false }); await bez.start(); await plukanie();
  zKlasa(dla(bez), 'sp-dla-b')[0].klik(); await plukanie();
  assert.ok(!bez.zdarzenia.some((z) => z[0] === 'lista'), 'arkusz się nie otworzył: bez listy na pustym tle');
  assert.equal(dla(bez).hidden, true, 'jedyny wiersz zniknął: sekcja niewidoczna');
});

test('(3) dotknięcie odznak albo biegu: wpis przeczytany i sama lista osób (bez arkusza treningu)', async () => {
  const s = strona([BRAWO(KO, { co: { rodzaj: 'odznaki', ile: 2 } }), BRAWO('z:' + LOG, { co: { rodzaj: 'zapis', bieg: 'Bieg Próbny' } })]); await s.start(); await plukanie();
  zKlasa(dla(s), 'sp-dla-b')[0].klik(); await plukanie();
  assert.deepEqual(s.aktualizacje[0].filtry, [['type', 'brawa'], ['klucz', KO]]);
  assert.ok(s.zdarzenia.some((z) => z[0] === 'lista' && z[1] === KO)); assert.ok(!s.zdarzenia.some((z) => z[0] === 'arkusz'));
  assert.equal(wiersze(s).length, 1);
});

test('(4) wspólny stan z dzwonkiem: otwarcie dzwonka zdejmuje brawa z karty od razu; obserwacje zostają; nic nie zostało = sekcja niewidoczna', async () => {
  const s = strona([BRAWO(KT), BRAWO(KO, { co: { rodzaj: 'odznaki', ile: 1 } }), OBS]); await s.start(); await plukanie();
  s.wyslij('bm-powiadomienia-przeczytane');
  assert.deepEqual(wiersze(s), ['OOla obserwuje Cię2 h temu']);
  const t = strona([BRAWO(KT)]); await t.start(); await plukanie();
  assert.equal(dla(t).hidden, false); t.wyslij('bm-powiadomienia-przeczytane'); assert.equal(dla(t).hidden, true);
  const Z = czytaj('zawodnik.html');
  assert.match(Z, /await sb\.from\('notifications'\)\.update\(\{ read: true \}\)\.eq\('athlete_id', _athleteId\)\.eq\('read', false\);\n\s*try \{ window\.dispatchEvent\(new Event\('bm-powiadomienia-przeczytane'\)\); \} catch \(e\) \{\}/, 'dzwonek ogłasza „przeczytane” po zapisie');
  assert.doesNotMatch(MODUL.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^.*localStorage.*ZDJ_AI_KLUCZ.*$/gm, ''), /localStorage|sessionStorage/, 'bez osobnego „ukryte” w pamięci przeglądarki');   /* blizna-523: wyjątek tylko potwierdzenie AI zdjęć */
});

test('(5) pusta karta: brak wpisów albo same wadliwe = sekcja niewidoczna (bez pustej karty)', async () => {
  for (const d of [[], [BRAWO(KT, { co: null })], [BRAWO(KT, { osoby: [] })], [BRAWO('', {})]]) {
    const s = strona(d); await s.start(); await plukanie(); assert.equal(dla(s).hidden, true, JSON.stringify(d).slice(0, 60));
  }
});

test('(6) migracja 20261248: brawa z nieprzeczytanych wpisów dzwonka, 48 h, jedno imię; obserwacje 48 h; „Ktoś z BiegaMy” w jednej funkcji; skrót e-maila', () => {
  const M = czytaj('supabase/migrations/20261248_spolecznosc_dla_ciebie_48h.sql'), W = czytaj('supabase/migrations/20261248_WYCOFANIE_spolecznosc_dla_ciebie_48h.sql');
  const kod = (t) => t.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
  assert.match(kod(M), /from public\.notifications n\n\s*where n\.athlete_id = v_ja and n\.type = 'brawa' and n\.read is not true and n\.klucz is not null\n\s*and n\.created_at > now\(\) - interval '48 hours' and n\.created_at <= now\(\)/);
  assert.match(kod(M), /order by b2\.utworzono desc, b2\.id desc limit 1\) o/, 'jedno, najnowsze imię');
  assert.match(kod(M), /and f\.created_at > now\(\) - interval '48 hours' and f\.created_at <= now\(\)/, 'obserwacje 48 h');
  assert.match(kod(M), /then 'Ktoś z BiegaMy'/); assert.doesNotMatch(kod(M), /then 'Zawodnik'/);
  assert.match(kod(M), /public\.spolecznosc_imie\(a\.full_name\) as imie,/, 'kafel Dziś woła tę samą funkcję');
  assert.match(kod(M), /regexp_replace\(NEW\.full_name, '\(\[\^\[:space:\]@\]\{1,2\}\)\[\^\[:space:\]@\]\*@\[\^\[:space:\]@\]\+', '\\1…@…', 'g'\)/, 'skrót e-maila bez domeny');
  assert.match(kod(M), /execute replace\(pg_get_functiondef\('public\.notify_filip_new_athlete\(\)'::regprocedure\)/, 'funkcja rejestracji podmieniana w bazie, nie przepisana');
  for (const t of [M, W]) {
    assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'żadnych identyfikatorów kont w repo');
    assert.doesNotMatch(t, /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[a-z]{2,}/, 'żadnych adresów e-mail');
    assert.match(t, /^begin;$/m); assert.match(t, /^commit;$/m);
    assert.equal((t.match(/ not in \('[0-9a-f]{32}', '[0-9a-f]{32}'\)/g) || []).length, 4, 'strażnik skrótu dla czterech funkcji');
  }
  assert.match(kod(W), /then 'Zawodnik'/); assert.doesNotMatch(kod(W), /n\.read is not true/);
  assert.match(M, /-f "C:\/Users\/ja\/biegamy-dla-ciebie\/supabase\/migrations\/20261248_spolecznosc_dla_ciebie_48h\.sql"/, 'ścieżka bezwzględna w opisie uruchomienia');
  const sql = czytaj('tools/spolecznosc-dla-ciebie-test.sql');
  for (const f of ['1a', '1b', '2a', '2b', '2c', '2d', '3a', '4a', '4c', '4d', '4e', '5a', '5b', '5c', '6a', '6b', '7a', '8a', '9a', '9b', '9c', '9d', '9e']) assert.ok(sql.includes("'FAIL " + f + ':'), 'test bazy: FAIL ' + f);
  assert.match(czytaj('tools/spolecznosc-tablica-test.sh'), /SPT_Z_DLA48:-0/); assert.match(czytaj('tools/spolecznosc-dzis-test.sh'), /SD_Z_DLA48:-0/);
});
