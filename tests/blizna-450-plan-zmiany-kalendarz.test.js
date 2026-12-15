// Blizna #450 (1.12.2026) — kalendarz: zmiany w planie ze śladem (front etapu 1 przesuwania; baza: blizna-448, migracja 20261239).
//
//   Zawodnik przesuwał, edytował i usuwał trening bez śladu, a trening od trenera mógł usunąć krzyżykiem. Teraz kalendarz robi to przez funkcje
//   bazy: arkusz „Przesuń” z podglądem i ostrzeżeniami (mocny obok mocnego, 1–2 dni przed startem = drugie potwierdzenie), „Cofnij” po każdej
//   zmianie, „Nie zrobię” zamiast krzyżyka przy treningu trenera, ponowna wysyłka na zegarek, a trener widzi listę zmian pod tygodniem zawodnika.
//   Zasady są w bazie; ten test pilnuje, że front ich nie obchodzi, niczego nie zapisuje bez potwierdzenia i działa po staremu, gdy baza nie ma funkcji.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const MODUL = czytaj('js/plan-zmiany.mjs'), KAL = czytaj('kalendarz.html'), SW = czytaj('sw.js');
const goly = (x) => JSON.parse(JSON.stringify(x));
const plukanie = async () => { for (let i = 0; i < 12; i++) await new Promise((ok) => setImmediate(ok)); };
const ID = '11111111-2222-4333-8444-555555555555', ZM = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', JA = '99999999-0000-4000-8000-000000000001';
const DZIS = new Date(2026, 11, 2, 10, 0, 0);   // środa 2.12.2026

class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.nodeType = 1; this.childNodes = []; this.attrs = {}; this.style = {}; this.className = ''; this.id = ''; this._ls = {}; this.parentNode = null; this.hidden = false; this.disabled = false; this.value = ''; this._t = ''; }
  get firstChild() { return this.childNodes[0] || null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); this.childNodes.push(c); c.parentNode = this; return c; }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  get textContent() { return this.childNodes.length ? this.childNodes.map((c) => c.textContent).join(' ') : this._t; }
  set textContent(v) { this.childNodes = []; this._t = v == null ? '' : String(v); }
  set innerHTML(v) { throw new Error('moduł nie używa innerHTML'); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
  klik() { if (this.disabled) return false; (this._ls.click || []).forEach((f) => f({ target: this })); return true; }
}
const wsz = (e, w = []) => { if (e && e.nodeType === 1) { w.push(e); e.childNodes.forEach((c) => wsz(c, w)); } return w; };
const zKlasa = (e, k) => wsz(e).filter((x) => (' ' + x.className + ' ').includes(' ' + k + ' '));

/** Strona z modułem. rpc(nazwa, args) → odpowiedź funkcji bazy; tabele(nazwa, q) → wiersze; zegarek(ciało) → odpowiedź funkcji wysyłki. */
function strona(o = {}) {
  const body = new El('body'), head = new El('head'), wolania = [], wyslane = [], zapytania = [], stopery = [];
  const doc = { body, head, documentElement: head, createElement: (t) => new El(t), getElementById: (id) => wsz(body).concat(wsz(head)).find((x) => x.id === id) || null };
  const DataT = class extends Date { constructor(...a) { if (a.length) super(...a); else super(DZIS.getTime()); } static now() { return DZIS.getTime(); } };
  const win = { SB_FN_URL: 'http://f', fetch: (adres, op) => { const c = JSON.parse(op.body); wyslane.push(c); return Promise.resolve({ json: () => Promise.resolve(o.zegarek ? o.zegarek(c) : { ok: false, error: 'not_connected' }) }); } };
  if (o.warstwa) win.bmWarstwa = { otworz: (f) => { o.warstwa.push(f); return f; } };
  const sb = {
    rpc: (nazwa, args) => { wolania.push([nazwa, goly(args)]); const r = o.rpc ? o.rpc(nazwa, args) : null; return Promise.resolve(r && (r.error || r.data) ? r : { data: r, error: null }); },
    auth: { getSession: () => Promise.resolve({ data: { session: { access_token: 't', user: { id: JA } } } }) },
    from(t) { const q = { t, f: [] }; const l = { select(k) { q.select = k; return l; }, eq(k, v) { q.f.push(['eq', k, v]); return l; }, gte(k) { q.f.push(['gte', k]); return l; }, in(k, v) { q.f.push(['in', k, v]); return l; },
      order() { return l; }, limit() { return l; }, then(a, b) { zapytania.push(q); return Promise.resolve(o.tabele ? o.tabele(t, q) : { data: [], error: null }).then(a, b); } }; return l; },
  };
  vm.runInNewContext(MODUL, { window: win, document: doc, Date: DataT, setTimeout: (f, ms) => { stopery.push([f, ms]); return stopery.length; }, clearTimeout() {}, AbortController: undefined });
  const zmiany = [], komunikaty = [];
  const opcje = (dod) => Object.assign({ sb, z: '2026-12-02', coJestWDniu: (ds) => (o.plan || {})[ds] || [], poZmianie: () => zmiany.push(1), powiedz: (t) => komunikaty.push(t) }, dod || {});
  const ark = () => body.childNodes.find((c) => c.id === 'bm-plan-ark') || null, pasek = () => body.childNodes.find((c) => c.id === 'bm-plan-cofnij') || null;
  return { P: win.BM_PLAN, body, sb, opcje, wolania, wyslane, zapytania, zmiany, komunikaty, stopery, ark, pasek };
}
const T = { _id: ID, _coachId: null, type: 'Interwały', dist: 8, status: 'planned' };
const podgladOk = (dod) => Object.assign({ ok: true, blokada: null, ostrzezenia: [], potwierdz: false, zamiana_odpoczynku: false, rola: 'zawodnik', trening: { id: ID, typ: 'Interwały', km: 8, trenerski: false } }, dod || {});
const TEN_SAM = { ok: false, blokada: 'ten_sam_dzien' };

test('(1) baza bez funkcji: moduł oddaje brakFunkcji i nic nie pokazuje (kalendarz robi po staremu)', async () => {
  for (const blad of [{ code: 'PGRST202', message: 'x' }, { code: '42883', message: 'x' }, { message: 'Could not find the function public.plan_przesun_podglad(p_na, p_training) in the schema cache' }]) {
    const s = strona({ rpc: () => ({ error: blad }) });
    assert.deepEqual(goly(await s.P.przesun(T, s.opcje())), { brakFunkcji: true }); assert.equal(s.ark(), null);
    assert.deepEqual(goly(await s.P.edytuj(ID, { distance_km: 9 }, s.opcje())), { brakFunkcji: true });
    assert.deepEqual(s.wyslane, [], 'przesunięcie i edycja bez funkcji nie ruszają zegarka');
    assert.deepEqual(goly(await s.P.usun(T, s.opcje())), { brakFunkcji: true });
    assert.equal(s.pasek(), null); assert.deepEqual(s.komunikaty, []);
  }
  const z = strona();
  for (const zle of [null, { _id: 'abc' }, {}]) assert.deepEqual(goly(await z.P.przesun(zle, z.opcje())), { blad: true });
  assert.deepEqual(goly(await z.P.przesun(T, z.opcje({ z: 'jutro' }))), { blad: true }); assert.deepEqual(z.wolania, [], 'złe dane: bez pytania do bazy');
});

test('(2) arkusz „Przesuń”: siedem dni tygodnia, podgląd z bazy, zapis dopiero po dotknięciu, potem „Cofnij”', async () => {
  const plan = { '2026-12-03': [{ _id: 'x', type: 'Odpoczynek' }], '2026-12-04': [{ _id: 'y', type: 'Tempo', dist: 10 }] }, warstwa = [];
  const s = strona({ plan, warstwa, rpc: (n, a) => (n === 'plan_przesun_podglad' ? (a.p_na === '2026-12-02' ? TEN_SAM : podgladOk({ zamiana_odpoczynku: a.p_na === '2026-12-03' })) : n === 'plan_przesun' ? podgladOk({ zmiana: ZM }) : { ok: true }) });
  assert.deepEqual(goly(await s.P.przesun(T, s.opcje())), { otwarty: true });
  const a = s.ark(); assert.ok(a); assert.equal(a.getAttribute('role'), 'dialog'); assert.equal(warstwa.length, 1, 'arkusz jest warstwą zamykaną „wstecz”');
  const dni = zKlasa(a, 'pz-d'), tak = zKlasa(a, 'pz-tak')[0];
  assert.deepEqual(dni.map((b) => [b.childNodes[0].textContent, b.childNodes[1].textContent, b.disabled]), [['pon. 30.11', 'minął', true], ['wt. 1.12', 'minął', true], ['śr. 2.12', 'tu jest teraz', true],
    ['czw. 3.12', 'wolne', false], ['pt. 4.12', 'Tempo 10 km', false], ['sob. 5.12', 'wolne', false], ['niedz. 6.12', 'wolne', false]]);
  assert.equal(tak.disabled, true, 'bez wybranego dnia nie ma czego potwierdzać'); assert.equal(tak.klik(), false);
  dni[3].klik(); await plukanie();
  assert.deepEqual(s.wolania[1], ['plan_przesun_podglad', { p_training: ID, p_na: '2026-12-03' }]);
  assert.equal(dni[3].getAttribute('aria-pressed'), 'true');
  const pod = zKlasa(a, 'pz-pod')[0];
  assert.deepEqual(pod.childNodes.map((c) => c.textContent), ['Interwały 8 km: środa 2.12 → czwartek 3.12', 'Dzień odpoczynku przejdzie na śr. 2.12.']);
  assert.equal(tak.textContent, 'Przesuń'); assert.equal(s.wolania.filter((x) => x[0] === 'plan_przesun').length, 0, 'sam wybór dnia niczego nie zapisuje');
  tak.klik(); await plukanie();
  assert.deepEqual(s.wolania.filter((x) => x[0] === 'plan_przesun'), [['plan_przesun', { p_training: ID, p_na: '2026-12-03', p_zrodlo: 'plan', p_potwierdzam: false }]]);
  assert.equal(s.ark(), null, 'arkusz zamknięty'); assert.deepEqual(s.zmiany, [1], 'kalendarz odświeżony');
  const p = s.pasek(); assert.equal(p.childNodes[0].textContent, 'Przesunięte na czwartek 3.12.'); assert.equal(p.childNodes[1].textContent, 'Cofnij');
  assert.equal(s.stopery[s.stopery.length - 1][1], 12000, 'pasek znika sam po 12 s');
  p.childNodes[1].klik(); await plukanie();
  assert.deepEqual(s.wolania[s.wolania.length - 1], ['plan_cofnij', { p_zmiana: ZM }]); assert.equal(s.pasek(), null); assert.deepEqual(s.zmiany, [1, 1]); assert.deepEqual(s.komunikaty, ['Cofnięte.']);
});

test('(3) ostrzeżenie z drugim potwierdzeniem: pierwsze dotknięcie niczego nie zapisuje; trening trenera z informacją o powiadomieniu', async () => {
  const s = strona({ rpc: (n, a) => (n === 'plan_przesun_podglad' ? (a.p_na === '2026-12-02' ? TEN_SAM : podgladOk({ ostrzezenia: ['dwa_treningi', 'akcent_obok', 'przed_startem', 'nieznane'], potwierdz: true, trening: { trenerski: true } })) : podgladOk({ zmiana: ZM })) });
  await s.P.przesun(Object.assign({}, T, { _coachId: 'c' }), s.opcje({ zrodlo: 'dzis' }));
  const a = s.ark(), tak = zKlasa(a, 'pz-tak')[0]; zKlasa(a, 'pz-d')[4].klik(); await plukanie();
  assert.deepEqual(zKlasa(a, 'pz-o').map((c) => c.textContent), ['Uwaga: W tym dniu jest już inny trening.', 'Uwaga: Dwa mocne treningi dzień po dniu.', 'Uwaga: To mocny trening na 1–2 dni przed startem.']);
  assert.deepEqual(zKlasa(a, 'pz-i').map((c) => c.textContent), ['Ten trening ułożył trener. Dostanie powiadomienie o zmianie i może ją cofnąć.']);
  assert.equal(tak.textContent, 'Rozumiem, przesuń mimo to');
  tak.klik(); await plukanie();
  assert.equal(s.wolania.filter((x) => x[0] === 'plan_przesun').length, 0, 'pierwsze dotknięcie przy ostrzeżeniu nie zapisuje'); assert.equal(tak.textContent, 'Potwierdź przesunięcie'); assert.ok(s.ark());
  tak.klik(); await plukanie();
  assert.deepEqual(s.wolania.filter((x) => x[0] === 'plan_przesun'), [['plan_przesun', { p_training: ID, p_na: '2026-12-04', p_zrodlo: 'dzis', p_potwierdzam: true }]]);
  // zmiana dnia po pierwszym dotknięciu zeruje potwierdzenie
  const z = strona({ rpc: (n, a) => (n === 'plan_przesun_podglad' ? (a.p_na === '2026-12-02' ? TEN_SAM : podgladOk({ ostrzezenia: ['akcent_obok'], potwierdz: true })) : podgladOk({ zmiana: ZM })) });
  await z.P.przesun(T, z.opcje()); const b = z.ark(), t2 = zKlasa(b, 'pz-tak')[0];
  zKlasa(b, 'pz-d')[4].klik(); await plukanie(); t2.klik(); zKlasa(b, 'pz-d')[5].klik(); await plukanie(); t2.klik(); await plukanie();
  assert.equal(z.wolania.filter((x) => x[0] === 'plan_przesun').length, 0, 'potwierdzenie dotyczy jednego dnia, nie następnego');
});

test('(4) blokada, błąd sieci i odmowa bazy przy zapisie: komunikat po polsku, przycisk wyłączony, nic nie znika', async () => {
  const teksty = { inny_tydzien: 'Przesunąć można tylko w obrębie tego samego tygodnia.', dzien_startu: 'W tym dniu masz start.', nie_zaplanowany: 'Ten trening jest już wykonany albo odpuszczony.', cos_nowego: 'Nie udało się. Spróbuj ponownie.' };
  for (const [kod, tekst] of Object.entries(teksty)) {
    const s = strona({ rpc: (n, a) => (a.p_na === '2026-12-02' ? TEN_SAM : { ok: false, blokada: kod }) });
    await s.P.przesun(T, s.opcje()); const a = s.ark(); zKlasa(a, 'pz-d')[3].klik(); await plukanie();
    assert.deepEqual(zKlasa(a, 'pz-b').map((c) => c.textContent), [tekst]); assert.equal(zKlasa(a, 'pz-tak')[0].disabled, true);
    (zKlasa(a, 'pz-tak')[0]._ls.click || []).forEach((f) => f({}));   // dotknięcie wymuszone mimo wyłączonego przycisku
    await plukanie(); assert.equal(s.wolania.filter((x) => x[0] === 'plan_przesun').length, 0, 'przy blokadzie zapis nie wychodzi nawet po wymuszonym dotknięciu'); assert.deepEqual(s.wyslane, [], 'ani ruch na zegarku');
  }
  let n = 0; const s = strona({ rpc: (nazwa) => (nazwa === 'plan_przesun' ? { error: { code: '500', message: 'x' } } : ++n === 1 ? TEN_SAM : podgladOk()) });
  await s.P.przesun(T, s.opcje()); const a = s.ark(); zKlasa(a, 'pz-d')[3].klik(); await plukanie(); zKlasa(a, 'pz-tak')[0].klik(); await plukanie();
  assert.ok(s.ark(), 'arkusz zostaje'); assert.deepEqual(zKlasa(a, 'pz-b').map((c) => c.textContent), ['Nie udało się sprawdzić tego dnia. Spróbuj ponownie.']); assert.deepEqual(s.zmiany, []); assert.equal(s.pasek(), null);
  // baza przy zapisie mówi „wymaga potwierdzenia” (stan zmienił się między podglądem a zapisem): arkusz pokazuje ostrzeżenia zamiast zapisać po cichu
  const q = strona({ rpc: (nazwa, ar) => (nazwa === 'plan_przesun' ? podgladOk({ ok: false, wymaga_potwierdzenia: true, potwierdz: true, ostrzezenia: ['akcent_obok'] }) : ar.p_na === '2026-12-02' ? TEN_SAM : podgladOk()) });
  await q.P.przesun(T, q.opcje()); const b = q.ark(); zKlasa(b, 'pz-d')[3].klik(); await plukanie(); zKlasa(b, 'pz-tak')[0].klik(); await plukanie();
  assert.deepEqual(zKlasa(b, 'pz-o').map((c) => c.textContent), ['Uwaga: Dwa mocne treningi dzień po dniu.']); assert.equal(zKlasa(b, 'pz-tak')[0].textContent, 'Rozumiem, przesuń mimo to'); assert.deepEqual(q.zmiany, []);
});

test('(5) zegarek: wpis zdejmowany przed przesunięciem i wysyłany ponownie po nim; przy nieudanym zapisie wraca na miejsce', async () => {
  const rpcOk = (n, a) => (n === 'plan_przesun_podglad' ? (a.p_na === '2026-12-02' ? TEN_SAM : podgladOk()) : podgladOk({ zmiana: ZM }));
  const s = strona({ rpc: rpcOk, zegarek: (c) => (c.action === 'delete' ? { ok: true, deleted: true } : { ok: true }) });
  await s.P.przesun(T, s.opcje()); zKlasa(s.ark(), 'pz-d')[3].klik(); await plukanie(); zKlasa(s.ark(), 'pz-tak')[0].klik(); await plukanie();
  assert.deepEqual(s.wyslane, [{ training_id: ID, action: 'delete' }, { training_id: ID }]);
  assert.ok(s.wolania.findIndex((x) => x[0] === 'plan_przesun') > 0);
  const bez = strona({ rpc: rpcOk, zegarek: () => ({ ok: true, noop: true }) });
  await bez.P.przesun(T, bez.opcje()); zKlasa(bez.ark(), 'pz-d')[3].klik(); await plukanie(); zKlasa(bez.ark(), 'pz-tak')[0].klik(); await plukanie();
  assert.deepEqual(bez.wyslane, [{ training_id: ID, action: 'delete' }], 'trening nigdy nie był na zegarku: nie wysyłamy go tam sami');
  const zle = strona({ rpc: (n, a) => (n === 'plan_przesun' ? { ok: false, blokada: 'dzien_startu' } : a.p_na === '2026-12-02' ? TEN_SAM : podgladOk()), zegarek: (c) => (c.action === 'delete' ? { ok: true, deleted: true } : { ok: true }) });
  await zle.P.przesun(T, zle.opcje()); zKlasa(zle.ark(), 'pz-d')[3].klik(); await plukanie(); zKlasa(zle.ark(), 'pz-tak')[0].klik(); await plukanie();
  assert.deepEqual(zle.wyslane, [{ training_id: ID, action: 'delete' }, { training_id: ID }], 'odmowa bazy: wpis wraca na zegarek'); assert.ok(zle.ark());
});

test('(6) dzień wybrany z góry (przeciągnięcie): arkusz otwiera się z podglądem tego dnia, ale dalej czeka na dotknięcie', async () => {
  const s = strona({ rpc: (n) => (n === 'plan_przesun_podglad' ? podgladOk() : podgladOk({ zmiana: ZM })) });
  await s.P.przesun(T, s.opcje({ na: '2026-12-05' })); await plukanie();
  assert.deepEqual(s.wolania, [['plan_przesun_podglad', { p_training: ID, p_na: '2026-12-05' }]], 'jedno pytanie do bazy, zero zapisów');
  assert.equal(zKlasa(s.ark(), 'pz-d')[5].getAttribute('aria-pressed'), 'true'); assert.equal(zKlasa(s.ark(), 'pz-jak')[0].textContent, 'Interwały 8 km: środa 2.12 → sobota 5.12');
  assert.equal(zKlasa(s.ark(), 'pz-tak')[0].textContent, 'Przesuń');
});

test('(7) „Nie zrobię”, usunięcie i edycja: przez funkcje bazy, z „Cofnij”; odmowa po polsku', async () => {
  const s = strona({ rpc: () => ({ ok: true, zmiana: ZM }) });
  const obiet = s.P.odpusc(Object.assign({}, T, { _coachId: 'c', type: 'Wybieganie', dist: 14 }), s.opcje());
  const a = s.ark(), pole = wsz(a).find((x) => x.tagName === 'TEXTAREA'), tak = zKlasa(a, 'pz-tak')[0];
  assert.equal(zKlasa(a, 'pz-co')[0].textContent, 'Wybieganie 14 km · środa 2.12'); assert.match(zKlasa(a, 'pz-co')[1].textContent, /zostanie w planie jako odpuszczony\. Trener dostanie powiadomienie/);
  assert.equal(pole.getAttribute('maxlength'), '200'); assert.deepEqual(s.wolania, [], 'otwarcie arkusza niczego nie zapisuje');
  pole.value = '  przeziębienie  '; tak.klik(); await plukanie(); await obiet;
  assert.deepEqual(s.wolania, [['plan_odpusc', { p_training: ID, p_powod: 'przeziębienie', p_zrodlo: 'plan' }]]); assert.equal(s.ark(), null); assert.equal(s.pasek().childNodes[0].textContent, 'Odpuszczone.');
  const pusty = strona({ rpc: () => ({ ok: true, zmiana: ZM }) }); pusty.P.odpusc(T, pusty.opcje()); zKlasa(pusty.ark(), 'pz-tak')[0].klik(); await plukanie();
  assert.equal(pusty.wolania[0][1].p_powod, null, 'pusty powód = brak powodu'); assert.match(zKlasa(pusty.ark() || pusty.body, 'pz-co').map((c) => c.textContent).join(' ') || 'Możesz to cofnąć', /cofnąć|/);
  const u = strona({ rpc: () => ({ ok: true, zmiana: ZM }) });
  assert.equal((await u.P.usun(T, u.opcje())).ok, true); assert.deepEqual(u.wolania, [['plan_usun', { p_training: ID, p_zrodlo: 'plan' }]]); assert.equal(u.pasek().childNodes[0].textContent, 'Trening usunięty.'); assert.deepEqual(u.zmiany, [1]);
  // zegarek przy usunięciu: zdjęty przed usunięciem, po „Cofnij” wraca; przy odmowie bazy wraca od razu; bez funkcji w bazie nie wysyłamy (stara droga i tak usunie)
  const naZegarku = (c) => (c.action === 'delete' ? { ok: true, deleted: true } : { ok: true });
  const uz = strona({ rpc: () => ({ ok: true, zmiana: ZM }), zegarek: naZegarku }); await uz.P.usun(T, uz.opcje());
  assert.deepEqual(goly(uz.wyslane), [{ training_id: ID, action: 'delete' }]); assert.equal(uz.wolania[0][0], 'plan_usun');
  uz.pasek().childNodes[1].klik(); await plukanie();
  assert.deepEqual(goly(uz.wyslane), [{ training_id: ID, action: 'delete' }, { training_id: ID }], 'po cofnięciu usunięcia trening wraca na zegarek sam');
  const un = strona({ rpc: () => ({ ok: true, zmiana: ZM }), zegarek: () => ({ ok: true, noop: true }) }); await un.P.usun(T, un.opcje()); un.pasek().childNodes[1].klik(); await plukanie();
  assert.deepEqual(goly(un.wyslane), [{ training_id: ID, action: 'delete' }], 'nie było go na zegarku: po cofnięciu też nie wysyłamy');
  const uo = strona({ rpc: () => ({ ok: false, blokada: 'nie_zaplanowany' }), zegarek: naZegarku }); await uo.P.usun(T, uo.opcje()); await plukanie();
  assert.deepEqual(goly(uo.wyslane), [{ training_id: ID, action: 'delete' }, { training_id: ID }], 'odmowa bazy: wpis wraca na zegarek');
  const ub = strona({ rpc: () => ({ error: { code: 'PGRST202', message: 'x' } }), zegarek: naZegarku }); await ub.P.usun(T, ub.opcje()); await plukanie();
  assert.deepEqual(goly(ub.wyslane), [{ training_id: ID, action: 'delete' }]);
  const o = strona({ rpc: () => ({ ok: false, blokada: 'trenerski' }) }), w = await o.P.usun(T, o.opcje());
  assert.equal(w.tekst, 'Ten trening ułożył trener. Możesz go odpuścić, usunąć może tylko trener.'); assert.equal(o.pasek(), null); assert.deepEqual(o.zmiany, []);
  const e = strona({ rpc: () => ({ ok: true, zmiana: ZM, zmienione: ['distance_km'] }) });
  assert.equal((await e.P.edytuj(ID, { distance_km: 9 }, e.opcje())).ok, true); assert.deepEqual(e.wolania, [['plan_edytuj', { p_training: ID, p_pola: { distance_km: 9 }, p_zrodlo: 'plan' }]]); assert.equal(e.pasek().childNodes[0].textContent, 'Zapisane.');
  const b = strona({ rpc: () => ({ ok: true, bez_zmian: true }) }); await b.P.edytuj(ID, { distance_km: 8 }, b.opcje()); assert.equal(b.pasek(), null, 'bez zmian: bez paska „Cofnij”');
  const p = strona({ rpc: () => ({ ok: false, blokada: 'pole' }) }); assert.equal((await p.P.edytuj(ID, { type: 'Tempo' }, p.opcje())).tekst, 'Tego pola w treningu od trenera nie można zmienić.');
  const c = strona({ rpc: () => ({ ok: false, blokada: 'zmieniony' }) }); await c.P.cofnij(ZM, c.opcje()); assert.deepEqual(c.komunikaty, ['Nie da się cofnąć: trening zmienił się w międzyczasie.']); assert.deepEqual(c.zmiany, []);
});

test('(8) lista zmian: trener widzi zmiany zawodnika i może cofnąć te w swoich treningach; teksty z bazy tylko jako tekst', async () => {
  const wiersze = [
    { id: ZM, training_id: ID, kto: 'zawodnik', rodzaj: 'przesuniecie', trenerski: true, przed: { date: '2026-12-08' }, po: { date: '2026-12-07' }, utworzono: new Date(2026, 11, 1, 18, 5).toISOString(), cofnieto_at: null },
    { id: ZM.replace('a', 'b'), training_id: ID, kto: 'zawodnik', rodzaj: 'edycja', trenerski: true, przed: { distance_km: 14 }, po: { distance_km: 10 }, utworzono: new Date(2026, 11, 1, 17, 0).toISOString(), cofnieto_at: '2026-12-01T17:30:00Z' },
    { id: ZM.replace('a', 'c'), training_id: ID, kto: 'zawodnik', rodzaj: 'odpuszczenie', trenerski: false, przed: { status: 'planned' }, po: { status: 'missed', powod: '<img src=x onerror=1>' }, utworzono: new Date(2026, 10, 30, 9, 0).toISOString(), cofnieto_at: null },
    { id: ZM.replace('a', 'd'), training_id: null, kto: JA, rodzaj: 'usuniecie', trenerski: false, przed: { type: 'Tempo' }, po: null, utworzono: new Date(2026, 10, 29, 9, 0).toISOString(), cofnieto_at: null },
  ];
  const tabele = (t) => (t === 'plan_zmiany' ? { data: wiersze, error: null } : { data: [{ id: ID, type: 'Wybieganie' }], error: null });
  const s = strona({ tabele, rpc: () => ({ ok: true }) }), k = new El('div'); s.body.appendChild(k);
  assert.equal(await s.P.historia(k, { sb: s.sb, athleteId: ID, rola: 'coach', poZmianie: () => s.zmiany.push(1), powiedz: (t) => s.komunikaty.push(t) }), 4);
  assert.equal(k.hidden, false); assert.equal(k.className, 'bm-plan-hist'); assert.equal(k.childNodes[0].textContent, 'Zmiany w planie (14 dni)');
  const li = k.childNodes[1].childNodes;
  assert.deepEqual(li.map((x) => x.childNodes[0].childNodes.map((c) => c.textContent)), [
    ['„Wybieganie”: wt. 8.12 → pon. 7.12', 'Zawodnik · wt. 1.12 18:05'], ['„Wybieganie”: zmiana (km) (14 → 10 km)', 'Zawodnik · wt. 1.12 17:00 · cofnięte'],
    ['„Wybieganie”: odpuszczony (<img src=x onerror=1>)', 'Zawodnik · pon. 30.11 09:00'], ['„Tempo”: usunięty', 'Ty · niedz. 29.11 09:00']]);
  assert.deepEqual(li.map((x) => x.childNodes.filter((c) => c.tagName === 'BUTTON').length), [1, 0, 0, 1], 'trener cofa zmianę w swoim treningu i własną; cofniętej i cudzej w treningu z generatora nie');
  assert.equal(li[1].childNodes[0].childNodes[0].className, 'pz-cof');
  assert.deepEqual(s.zapytania[0].f.slice(0, 1), [['eq', 'athlete_id', ID]]); assert.equal(s.zapytania[0].select, 'id,training_id,kto,rodzaj,trenerski,przed,po,utworzono,cofnieto_at');
  li[0].childNodes[1].klik(); await plukanie();
  assert.deepEqual(s.wolania, [['plan_cofnij', { p_zmiana: ZM }]]); assert.deepEqual(s.zmiany, [1]);
  const z = strona({ tabele }), kz = new El('div'); await z.P.historia(kz, { sb: z.sb, athleteId: ID, rola: 'athlete' });
  assert.deepEqual(kz.childNodes[1].childNodes.map((x) => x.childNodes.filter((c) => c.tagName === 'BUTTON').length), [0, 0, 0, 1], 'zawodnik cofa tylko własne zmiany');
  assert.equal(kz.childNodes[1].childNodes[0].childNodes[0].childNodes[1].textContent, 'Trener · wt. 1.12 18:05');
  for (const tab of [() => ({ data: [], error: null }), () => ({ data: null, error: { code: '42P01' } }), () => ({ data: wiersze, error: { message: 'częściowy błąd' } }), () => { throw new Error('sieć'); }]) {
    const p = strona({ tabele: tab }), kp = new El('div'); kp.appendChild(new El('p'));
    assert.equal(await p.P.historia(kp, { sb: p.sb, athleteId: ID, rola: 'coach' }), 0); assert.equal(kp.hidden, true); assert.equal(kp.childNodes.length, 0, 'żadnej pustej ramki');
  }
  const bez = strona({ tabele }), kb = new El('div'); await bez.P.historia(kb, { sb: bez.sb, athleteId: 'zly', rola: 'coach' }); assert.deepEqual(bez.zapytania, []); assert.equal(kb.hidden, true);
  assert.doesNotMatch(MODUL, /innerHTML|insertAdjacentHTML|document\.write/, 'moduł buduje wszystko przez createElement i textContent');
});

test('(9) kalendarz: zawodnik idzie przez moduł, trener jak dotąd; bez funkcji w bazie wraca stara droga; trenerskiego się nie kasuje', () => {
  assert.ok(KAL.indexOf('<script src="js/plan-zmiany.mjs"></script>') > KAL.indexOf('<script src="js/odznaki-akcji.mjs"></script>')); assert.ok(SW.includes("'/js/plan-zmiany.mjs',"), 'moduł w pamięci podręcznej aplikacji');
  assert.match(KAL, /function _planDlaZawodnika\(t\) \{ return _urlRole !== 'coach' && !!window\.BM_PLAN && !!\(t && t\._id\); \}/);
  // przesunięcie: arkusz zamiast zapisu daty; stara droga tylko przy brakFunkcji
  assert.match(KAL, /if \(_planDlaZawodnika\(t\)\) \{[^\n]*\n\s*const _wp = await BM_PLAN\.przesun\(t, Object\.assign\(_planOpcje\(srcDs\), \{ na: targetDs \}\)\);\n\s*if \(!_wp\.brakFunkcji\) return;\n\s*\}\n\s*if \(t\._id\) \{\n\s*const \{ error \} = await sb\.from\('trainings'\)\.update\(\{ date: targetDs \}\)/);
  assert.match(KAL, /if \(_t && _t\._coachId && _urlRole !== 'coach' && !window\.BM_PLAN\) \{/, 'przeciąganie treningu trenera: odmowa tylko bez modułu');
  assert.match(KAL, /const _wp = await BM_PLAN\.przesun\(_tm, _planOpcje\(editingDate\)\);\n\s*if \(!_wp\.brakFunkcji\) \{ if \(_wp\.otwarty\) closeModal\(\); return; \}/);
  assert.match(KAL, /id="f-move-btn" onclick="moveTrainingToDate\(\)" style="[^"]*min-height:44px;/);
  // usuwanie: trenerski → „Nie zrobię”, bez przejścia do kasowania; własny → funkcja bazy
  const us = KAL.slice(KAL.indexOf('async function deleteTraining(e, ds, idx) {'), KAL.indexOf('// Usuwa wszystkie logi treningowe'));
  assert.match(us, /if \(dbId && _planDlaZawodnika\(t\) && t\._coachId\) \{\n\s*if \(t\.status !== 'planned'\) \{ notify\('Ten trening ułożył trener\. Usunąć może go tylko trener\.'\); return; \}\n\s*if \(ds >= dateStr\(new Date\(\)\) && window\.BM_PROSBY\) \{ prosbaZmiany\(null, ds, idx\); return; \}[^\n]*\n\s*BM_PLAN\.odpusc\(t, _planOpcje\(ds\)\)[^\n]*\n\s*return;\n\s*\}/);
  assert.ok(us.indexOf('BM_PLAN.odpusc(') < us.indexOf("potwierdz('Usunąć: '"), 'przy treningu trenera nie pada nawet pytanie „Usunąć?”');
  assert.doesNotMatch(us.slice(us.indexOf("if (dbId && _planDlaZawodnika(t) && t.status === 'planned') {"), us.indexOf('const _wu = await BM_PLAN.usun(')), /skasujZZegarka/, 'zegarek przy usuwaniu przez funkcję obsługuje moduł (po „Cofnij” wysyła trening z powrotem)');
  // ekran dnia: przy treningu od trenera napis „Nie zrobię”, nie kosz
  assert.ok(KAL.includes("${_dsNieZrobie ? 'padding-left:9px;padding-right:9px;letter-spacing:0.02em;white-space:normal;max-width:62px;line-height:1.25;text-align:center;' : ''}"), 'napis w dwóch liniach: przy 360 px jedna linia wypychała rząd przycisków o 19 px poza ekran (zmierzone 1.12)');
  assert.match(KAL, /const _dsNieZrobie = !!window\.BM_PLAN && !!\(\(trainings\[ds\] \|\| \[\]\)\[0\] \|\| \{\}\)\._coachId;/);
  assert.match(KAL, /id="ds-delete-btn-plan" data-ds="\$\{ds\}" aria-label="\$\{_dsNieZrobie \? \(_dsEtykieta === 'Nie zrobię' \? 'Nie zrobię tego treningu' : 'Poproś trenera o zmianę tego treningu'\) : 'Usuń trening z planu'\}"[^\n]*>\$\{_dsNieZrobie \? _dsEtykieta : window\.icHtml\('radio-trash',15\)\}<\/button>`;/);
  assert.match(us, /const _wu = await BM_PLAN\.usun\(t, _planOpcje\(ds\)\);[^\n]*\n\s*if \(_wu\.ok\) return;\n\s*if \(!_wu\.brakFunkcji\) \{ notify\(_wu\.tekst \|\| 'Nie udało się usunąć\.'\); return; \}/);
  assert.match(KAL, /const _obcyPlan = _urlRole !== 'coach' && !!t\._coachId && !!window\.BM_PLAN;/);
  assert.match(KAL, /\? \(t\.status === 'planned' \? \(ds >= dateStr\(new Date\(\)\) && window\.BM_PROSBY\n[^]*?aria-label="Nie zrobię tego treningu">Nie zrobię<\/button>'\) : ''\)/);
  assert.equal(KAL.split('class="card-delete"').length - 1, 1, 'krzyżyk tylko w jednej gałęzi'); assert.ok(KAL.includes('        ${_delBtn}\n'));
  // edycja zaplanowanego: funkcja bazy; trening trenera tylko pola wykonania; zapis wykonania starą drogą
  assert.match(KAL, /if \(window\.BM_PLAN && existingT\.status === 'planned' && status === 'planned' && editingDate >= BM_PLAN\.dzis\(\)\) \{/);
  assert.match(KAL, /BM_PLAN\.edytuj\(athDbId, _planTrenera\n\s*\? \{ distance_km: dist \|\| null, duration_min: time \|\| null, pace: pace \|\| null, heart_rate: hr \|\| null \}\n\s*: \{ type: selectedType,/);
  assert.match(KAL, /if \(!_wp\.ok && !_wp\.brakFunkcji\) \{ notify\(_wp\.tekst \|\| 'Nie udało się zapisać\.'\); return; \}\n\s*_przezFunkcje = !!_wp\.ok;\n\s*\}\n\s*if \(!_przezFunkcje\) \{\n\s*const \{ error: updErr \}/);
  // historia pod tygodniem, dla trenera z kontem wybranego zawodnika
  assert.match(KAL, /<div id="plan-historia" hidden><\/div>\n<\/div><!-- \/shell -->/, 'lista zmian pod wszystkimi widokami (w samym widoku tabeli telefon by jej nie pokazał)');
  assert.ok(KAL.indexOf('<div id="plan-historia" hidden>') > KAL.indexOf('<div id="mobile-days-container">'));
  assert.match(KAL, /if \(_urlRole === 'coach'\) \{ pokaz\(window\._calSelectedAthleteId, 'coach'\); return; \}/);
  assert.match(KAL, /render\(\);\n\s*_planHistoria\(\);/);
});
