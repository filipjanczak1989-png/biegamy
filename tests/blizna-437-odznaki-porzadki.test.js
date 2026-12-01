// Blizna #437 (1.12.2026) — „odznaki-porządki” po audycie odznak i wyzwań (decyzje szefa 1.12 12:35).
//
//   a) OPISY mówią to, co robi reguła (nie_zatrzymuje, szybki_tydzien, bez_skipa, pierwsza_z_pierwszych; nocny_wojownik i early_bird
//      z dopiskiem „z zegarka”, bo wpis ręczny i zrzut mają godzinę 12:00) — identycznie w trzech katalogach.
//   b) REGUŁY: ultra_m od 150 km i granice od 250 km w miesiącu (było: trzy odznaki za 100 km); powrot_silniejszy po 14 dniach przerwy
//      (było: to samo co wracam_do_gry); pierwszy_kumpel / krag_N liczą zaakceptowane znajomości (było: obserwowanych);
//      5_dni_ruchu liczy dni (było: wpisy); wyzwania miesięczne zmieniają się z miesiącem (było: co 4 tygodnie); karty wyzwań liczą
//      dobę warszawską (było: UTC); half_marathon od 21 km, sub_2 tylko biegi, mistrz_tempa miesiąc warszawski.
//   Nikomu nie odbieramy odznak przyznanych wcześniej: nowe progi działają od teraz.
'use strict';
process.env.TZ = 'Europe/Warsaw';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const ZAW = czytaj('zawodnik.html'), ODZ = czytaj('odznaki.html'), NAZWY = czytaj('supabase/functions/_shared/odznaki-nazwy.mjs'), KLIENT = czytaj('s' + 'b.js'), WYZ = czytaj('supabase/functions/_shared/wyzwania.mjs');
const OD = 'async function _checkBadgeRules(logs, ctx) {\n', i0 = ZAW.indexOf(OD), CIALO = ZAW.slice(i0 + OD.length, ZAW.indexOf('\n}\n\n', i0));
const mjs = (p) => import(pathToFileURL(path.join(KORZEN, p)).href);
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' });
const RD = Date, SRODA = '2026-12-02T18:00:00+01:00';

/** Prawdziwe reguły odznak z zawodnik.html na stałym zegarze. wpisy: [iso, typ, km, tempo]. */
async function odznaki(wpisy, ctx = {}, teraz = SRODA) {
  const { rodzajBiegu, isRunType } = await mjs('supabase/functions/_shared/reguly-treningow.mjs');
  const T = RD.parse(teraz), wynik = new Set();
  const D = class extends RD { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } };
  const q = { select: () => q, eq: () => q, or: () => q, lt: () => q, maybeSingle: () => q, then: (ok) => ok({ count: 0, data: null, error: null }) };
  const logs = wpisy.map(([iso, typ, km, tempo]) => ({ logged_at: new RD(iso).toISOString().replace('.000Z', '+00:00'), distance_km: km == null ? 6 : km, training_type: typ || 'Spokojny', pace: tempo === undefined ? '6:00' : tempo, feel: 'mid' }))
    .sort((a, b) => a.logged_at.localeCompare(b.logged_at));
  await new Function('logs', 'ctx', 'window', 'awardBadge', 'sb', '_athleteId', 'WYZWANIA', 'Date', 'return (async function () {' + CIALO + '\n})();')(
    logs, Object.assign({ signups: 0 }, ctx), { isRunType, rodzajBiegu, _dzienWaw: (t) => fmt.format(new RD(t)) }, (id) => wynik.add(id), { from: () => q }, 'x', [], D);
  return wynik;
}
const ma = async (id, ...a) => (await odznaki(...a)).has(id);

test('(1) opisy w trzech katalogach identyczne i zgodne z regułą', () => {
  const OPISY = { nie_zatrzymuje: '10 zapisanych treningów', szybki_tydzien: '2 akcenty w tygodniu: tempo lub interwały', bez_skipa: '4 dni treningu w tygodniu, bez przerwy ponad 2 dni',
    pierwsza_z_pierwszych: 'Konto z pierwszych miesięcy BiegaMy', nocny_wojownik: 'Trening po 22:00 (z zegarka)', early_bird: 'Trening przed 6:00 (z zegarka)', ultra_m: '150 km w miesiącu', granice: '250 km w miesiącu',
    powrot_silniejszy: 'Powrót po 14 dniach przerwy', '5_dni_ruchu': '5 dni z treningiem w tygodniu', wracam_do_gry: 'Powrót po 7 dniach przerwy', '100km_miesiaca': '100 km w jednym miesiącu', half_marathon: '21 km w jednym treningu',
    pierwszy_kumpel: 'Pierwsza zaakceptowana znajomość', krag_5: '5 znajomych' };
  for (const [id, opis] of Object.entries(OPISY)) {
    for (const [nazwa, t] of [['zawodnik.html', ZAW], ['odznaki.html', ODZ]]) { const m = new RegExp("\\{id:'" + id + "',[^\\n]*?desc:'([^']*)'").exec(t); assert.ok(m, nazwa + ': ' + id); assert.equal(m[1], opis, nazwa + ': ' + id); }
    assert.ok(NAZWY.includes('"' + id + '": "' + opis + '"'), 'nazwy dla funkcji Edge: ' + id);
  }
  const kat = (t) => new Function('return [' + t.slice(t.indexOf('const BADGES = [') + 16, t.indexOf('\n];', t.indexOf('const BADGES = ['))) + ']')();
  const z = kat(ZAW), o = new Map(kat(ODZ).map((b) => [b.id, b]));
  for (const b of z) { assert.equal(o.get(b.id).desc, b.desc, 'opis różni się między katalogami: ' + b.id); assert.equal(o.get(b.id).name, b.name, b.id); }
});

test('(2) kilometry miesiąca: 100 km daje tylko „100 km miesiąca”, „Ultra” od 150, „Granice” od 250', async () => {
  const mies = (km) => odznaki([['2026-12-01T08:00:00+01:00', 'Spokojny', km / 2], ['2026-12-02T08:00:00+01:00', 'Wybieganie', km / 2]]);
  const z = async (km) => ['100km_miesiaca', 'ultra_m', 'granice'].filter((id) => true).map(((s) => (id) => s.has(id))(await mies(km)));
  assert.deepEqual(await z(99), [false, false, false]); assert.deepEqual(await z(100), [true, false, false], 'przed poprawką: trzy odznaki naraz');
  assert.deepEqual(await z(149.9), [true, false, false]); assert.deepEqual(await z(150), [true, true, false]);
  assert.deepEqual(await z(249.9), [true, true, false]); assert.deepEqual(await z(250), [true, true, true]);
  assert.ok(!(await odznaki([['2026-12-01T08:00:00+01:00', 'Rower', 300]])).has('ultra_m'), 'rower dalej się nie liczy');
});

test('(3) przerwa: ponad 7 dni = „Wracam do gry”, ponad 14 dni = „Powrót silniejszy”', async () => {
  const przerwa = async (dni) => { const s = await odznaki([['2026-10-01T12:00:00+02:00'], [new RD(RD.parse('2026-10-01T12:00:00+02:00') + dni * 86400000).toISOString()]]); return [s.has('wracam_do_gry'), s.has('powrot_silniejszy')]; };
  assert.deepEqual(await przerwa(7), [false, false]); assert.deepEqual(await przerwa(8), [true, false], 'przed poprawką: obie naraz');
  assert.deepEqual(await przerwa(14), [true, false]); assert.deepEqual(await przerwa(15), [true, true]);
  const dwie = await odznaki([['2026-09-01T12:00:00+02:00'], ['2026-09-10T12:00:00+02:00'], ['2026-10-01T12:00:00+02:00']]);
  assert.ok(dwie.has('wracam_do_gry') && dwie.has('powrot_silniejszy'), 'krótsza przerwa wcześniej nie zasłania dłuższej później');
});

test('(4) „5 dni ruchu” to pięć dni z treningiem, nie pięć wpisów; karta wyzwania liczy tak samo', async () => {
  const jedenDzien = Array.from({ length: 5 }, (_, i) => ['2026-12-01T' + String(8 + i).padStart(2, '0') + ':00:00+01:00']);
  assert.equal(await ma('5_dni_ruchu', jedenDzien), false, 'pięć wpisów jednego dnia (przed poprawką: odznaka)');
  const NIEDZIELA = '2026-12-06T20:00:00+01:00', piecDni = ['11-30', '12-01', '12-02', '12-03', '12-04'].map((d) => ['2026-' + d + 'T08:00:00+01:00']);
  assert.equal(await ma('5_dni_ruchu', piecDni, {}, NIEDZIELA), true); assert.equal(await ma('5_dni_ruchu', piecDni.slice(0, 4), {}, NIEDZIELA), false);
  assert.equal(await ma('tydzien_mocy', jedenDzien), true, 'odznaki liczące wpisy bez zmian');
  const { WYZWANIA: W } = await mjs('supabase/functions/_shared/wyzwania.mjs');
  const l = (iso) => ({ logged_at: new RD(iso).toISOString(), distance_km: 5, training_type: 'Spokojny' });
  assert.equal(W.postep(jedenDzien.map((x) => l(x[0])), new RD(SRODA))['5_dni_ruchu'], 1); assert.equal(W.postep(piecDni.map((x) => l(x[0])), new RD(NIEDZIELA))['5_dni_ruchu'], 5);
  const karta = W.WEEKLY.find((x) => x.id === '5_dni_ruchu'); assert.deepEqual([karta.kind, karta.unit, karta.target, karta.desc], ['days', 'dni', 5, '5 dni z treningiem w tym tygodniu']);
  assert.equal(W.postep(jedenDzien.map((x) => l(x[0])), new RD(SRODA)).tydzien_mocy, 5, 'karty liczące wpisy bez zmian');
});

test('(5) znajomi: liczą się zaakceptowane znajomości, nie obserwowani; brak odczytu = brak odznaki', async () => {
  const jeden = [['2026-12-01T08:00:00+01:00']];
  assert.equal(await ma('pierwszy_kumpel', jeden, { znajomi: 1 }), true); assert.equal(await ma('pierwszy_kumpel', jeden, { znajomi: 0, follows: 9 }), false, 'dziewięciu obserwowanych to nie znajomość');
  assert.equal(await ma('krag_5', jeden, { znajomi: 5 }), true); assert.equal(await ma('krag_5', jeden, { znajomi: 4 }), false);
  assert.equal(await ma('krag_25', jeden, { znajomi: 25 }), true); assert.equal(await ma('krag_50', jeden, { znajomi: 49 }), false);
  for (const brak of [null, undefined]) assert.equal(await ma('pierwszy_kumpel', jeden, { znajomi: brak }), false, 'awaria odczytu nie jest zerem ani jedynką');
  assert.ok(ZAW.includes("_cnt(sb.from('friendships').select('id', { count: 'exact', head: true }).eq('status', 'accepted').or('requester_id.eq.' + _athleteId + ',addressee_id.eq.' + _athleteId)),"));
  assert.ok(ZAW.includes('const ctx = { znajomi: ctxZnajomi, signups: ctxSignups };')); assert.doesNotMatch(ZAW, /ctx\.follows|ctxFollows/);
});

test('(6) drobne: półmaraton od 21,0 km; „Sub-2” tylko z biegu; „Mistrz tempa” liczy miesiąc warszawski', async () => {
  assert.equal(await ma('half_marathon', [['2026-12-01T08:00:00+01:00', 'Wybieganie', 21]]), true, 'przed poprawką próg 21,0975');
  assert.equal(await ma('half_marathon', [['2026-12-01T08:00:00+01:00', 'Wybieganie', 20.99]]), false); assert.equal(await ma('half_marathon', [['2026-12-01T08:00:00+01:00', 'Rower', 40]]), false);
  assert.equal(await ma('sub_2', [['2026-12-01T08:00:00+01:00', 'Start', 21.1, '5:30']]), true); assert.equal(await ma('sub_2', [['2026-12-01T08:00:00+01:00', 'Rower', 21.1, '5:30']]), false, 'rower z wpisanym tempem');
  assert.equal(await ma('sub_2', [['2026-12-01T08:00:00+01:00', 'Start', 21.1, '5:50']]), false);
  const cztery = ['03', '10', '17', '24'].map((d) => ['2026-11-' + d + 'T18:00:00+01:00', 'Tempo']);
  assert.equal(await ma('mistrz_tempa', cztery.concat([['2026-10-31T23:30:00Z', 'Tempo']])), true, '1.11 00:30 w Warszawie to listopad (w UTC październik)');
  assert.equal(await ma('mistrz_tempa', cztery.concat([['2026-11-30T23:30:00Z', 'Tempo']])), false, '1.12 00:30 w Warszawie to już grudzień');
});

test('(7) wyzwania miesięczne zmieniają się z miesiącem kalendarzowym, nie w jego środku; grudzień 2026 bez zmiany', async () => {
  const { WYZWANIA: W } = await mjs('supabase/functions/_shared/wyzwania.mjs');
  const akt = (iso) => W.aktywne(new RD(iso)).miesiac.map((x) => x.id).join(',');
  assert.equal(akt('2026-12-01T10:00:00+01:00'), 'maraton_m,50km_miesiaca', 'zestaw aktywny dziś zostaje (przed poprawką ten sam)');
  let poprzedni = null;
  for (let m = 0; m < 14; m++) {
    const r = 2026 + Math.floor((11 + m) / 12), mm = String(((11 + m) % 12) + 1).padStart(2, '0'), dni = new RD(r, Number(mm), 0).getDate();
    const w = [1, 8, 15, 22, dni].map((d) => akt(r + '-' + mm + '-' + String(d).padStart(2, '0') + 'T12:00:00+01:00'));
    assert.equal(new Set(w).size, 1, 'jeden zestaw przez cały miesiąc ' + r + '-' + mm + ': ' + w.join(' | '));
    assert.notEqual(w[0], poprzedni, 'nowy miesiąc = nowy zestaw'); poprzedni = w[0];
    assert.equal(new Set(w[0].split(',')).size, 2, 'dwa różne wyzwania');
  }
  assert.doesNotMatch(WYZ, /Math\.floor\(weekNum\/4\)/); assert.doesNotMatch(KLIENT, /Math\.floor\(weekNum\/4\)/);
});

test('(8) karty wyzwań liczą dni w dobie warszawskiej, jak odznaki', async () => {
  const { WYZWANIA: W } = await mjs('supabase/functions/_shared/wyzwania.mjs');
  const l = (iso) => ({ logged_at: iso, distance_km: 5, training_type: 'Spokojny' }), T = new RD('2026-12-03T10:00:00+01:00');
  const p = W.postep([l('2026-11-30T11:00:00+00:00'), l('2026-12-01T11:00:00+00:00'), l('2026-12-01T23:30:00+00:00')], T);
  assert.equal(p['3_dni_pod_rzad'], 3, '1.12 23:30 UTC to 2.12 w Warszawie: trzy kolejne dni (w UTC byłyby dwa)');
  assert.equal(p['5_dni_ruchu'], 3);
  assert.ok(WYZ.includes('wl.map(function(l){ return kluczDaty(l.logged_at); })') && KLIENT.includes('wl.map(function(l){ return window._dzienWaw(l.logged_at); })'));
  assert.doesNotMatch(WYZ + KLIENT.slice(KLIENT.indexOf('function postep(all, teraz){'), KLIENT.indexOf('function pct(')), /logged_at\.slice\(0,10\)/, 'żadna kopia nie bierze dnia z napisu UTC');
  for (const s of ["kind:'days',", "if (ch.kind==='days')     return wDays.length;", 'var mi = o.mS.getFullYear() * 12 + o.mS.getMonth();', 'miesiac: [MONTHLY[mi % MONTHLY.length], MONTHLY[(mi + 1) % MONTHLY.length]] };']) {
    assert.ok(WYZ.includes(s), 'kopia Edge: ' + s); assert.ok(KLIENT.includes(s), 'kopia w przeglądarce: ' + s);
  }
});
