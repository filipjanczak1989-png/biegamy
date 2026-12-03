// Blizna #432 (1.12.2026) — odznaki sezonowe dopiero po treningu w swoim okresie.
//
//   Audyt odznak 1.12: `swiateczny`, `zimowy_wojownik`, `letnia_forma` i `nowy_rok` dawało samo WEJŚCIE do aplikacji w danym miesiącu
//   (dniu), bez żadnego treningu w tym okresie. 1.12 do 10:23 dostało je 13 kont, z czego 11 bez treningu w grudniu.
//   Teraz liczy się data treningu (doba warszawska), nie data wejścia:
//     swiateczny „Trening w Święta” = 24–26 grudnia · zimowy_wojownik „Trening zimą” = grudzień, styczeń, luty
//     letnia_forma „Trening w lecie” = czerwiec–sierpień · nowy_rok „Trening 1 stycznia” = 1 stycznia
//   Test uruchamia PRAWDZIWE reguły wycięte z zawodnik.html, na stałym zegarze.
'use strict';
process.env.TZ = 'Europe/Warsaw';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ZAW = fs.readFileSync(path.join(__dirname, '..', 'zawodnik.html'), 'utf8').replace(/\r\n/g, '\n');
const KATALOG = fs.readFileSync(path.join(__dirname, '..', 'js', 'odznaki-katalog.js'), 'utf8').replace(/\r\n/g, '\n');   /* blizna-484: lista odznak poza stroną */
const OD = 'async function _checkBadgeRules(logs, ctx) {\n', i0 = ZAW.indexOf(OD), CIALO = ZAW.slice(i0 + OD.length, ZAW.indexOf('\n}\n\n', i0));
const SEZONOWE = ['swiateczny', 'zimowy_wojownik', 'letnia_forma', 'nowy_rok'];
const BIEGOWE = ['spokojny', 'bieg spokojny', 'wybieganie', 'długi', 'tempo', 'progresja', 'interwały', 'start', 'wyścig', 'regeneracja'];
const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit' });
const RD = Date;

/** Reguły w chwili `teraz` (ISO) dla treningów o podanych datach (ISO); → posortowane odznaki sezonowe. */
async function sezonowe(teraz, daty) {
  const T = RD.parse(teraz);
  const D = class extends RD { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } };
  const wynik = new Set();
  const q = { select: () => q, eq: () => q, or: () => q, lt: () => q, maybeSingle: () => q, then: (ok) => ok({ count: 0, data: null, error: null }) };
  const logs = daty.map((d) => ({ logged_at: new RD(d).toISOString().replace('.000Z', '+00:00'), distance_km: 6, training_type: 'Spokojny', pace: '6:00', feel: 'mid' }));
  const f = new Function('logs', 'ctx', 'window', 'awardBadge', 'sb', '_athleteId', 'WYZWANIA', 'Date', 'return (async function () {' + CIALO + '\n})();');
  await f(logs, { follows: 0, signups: 0 }, { isRunType: (t) => BIEGOWE.includes(String(t || '').toLowerCase().trim()), _dzienWaw: (t) => fmt.format(new RD(t)) }, (id) => wynik.add(id), { from: () => q }, 'x', [], D);
  return SEZONOWE.filter((id) => wynik.has(id));
}
const GRUDZIEN = '2026-12-01T10:00:00+01:00';

test('(0) reguły dają się wyciąć i uruchomić; inne odznaki działają jak dotąd', async () => {
  assert.ok(i0 > 0 && CIALO.length > 5000);
  const T = RD.parse(GRUDZIEN), wynik = new Set();
  const D = class extends RD { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } };
  const q = { select: () => q, eq: () => q, or: () => q, lt: () => q, maybeSingle: () => q, then: (ok) => ok({ count: 0, data: null, error: null }) };
  const logs = ['2026-11-10T17:00:00+01:00', '2026-11-11T17:00:00+01:00', '2026-11-12T17:00:00+01:00'].map((d) => ({ logged_at: new RD(d).toISOString(), distance_km: 6, training_type: 'Spokojny', pace: '6:00', feel: 'mid' }));
  await new Function('logs', 'ctx', 'window', 'awardBadge', 'sb', '_athleteId', 'WYZWANIA', 'Date', 'return (async function () {' + CIALO + '\n})();')(
    logs, { follows: 0, signups: 0 }, { isRunType: () => true, _dzienWaw: (t) => fmt.format(new RD(t)) }, (id) => wynik.add(id), { from: () => q }, 'x', [], D);
  for (const id of ['pierwszy_krok', 'pierwsze_10km', '3_z_rzedu', 'pierwsza_5tka']) assert.ok(wynik.has(id), id);
});

test('(1) wejście w grudniu bez treningu w grudniu: żadnej odznaki sezonowej (trening z listopada nie wystarcza)', async () => {
  assert.deepEqual(await sezonowe(GRUDZIEN, ['2026-11-28T17:00:00+01:00', '2026-11-30T23:30:00+01:00']), []);
  assert.deepEqual(await sezonowe('2026-12-25T10:00:00+01:00', ['2026-11-30T12:00:00+01:00']), [], 'wejście w Święta też nic nie daje');
  assert.deepEqual(await sezonowe('2027-01-15T10:00:00+01:00', ['2026-10-01T12:00:00+02:00']), []);
});

test('(2) trening w grudniu daje „Zimowego wojownika”; „Świąteczny” dopiero za trening 24–26 grudnia', async () => {
  assert.deepEqual(await sezonowe(GRUDZIEN, ['2026-11-30T12:00:00+01:00', '2026-12-01T07:00:00+01:00']), ['zimowy_wojownik']);
  assert.deepEqual(await sezonowe('2026-12-20T10:00:00+01:00', ['2026-12-23T12:00:00+01:00']), ['zimowy_wojownik'], '23 grudnia to jeszcze nie Święta');
  for (const d of ['2026-12-24T12:00:00+01:00', '2026-12-25T08:00:00+01:00', '2026-12-26T23:30:00+01:00']) assert.deepEqual(await sezonowe('2026-12-27T10:00:00+01:00', [d]), ['swiateczny', 'zimowy_wojownik'], d);
  assert.deepEqual(await sezonowe('2026-12-28T10:00:00+01:00', ['2026-12-27T12:00:00+01:00']), ['zimowy_wojownik'], '27 grudnia już po Świętach');
});

test('(3) liczy się doba warszawska treningu, nie UTC', async () => {
  assert.deepEqual(await sezonowe('2026-12-28T10:00:00+01:00', ['2026-12-23T23:30:00Z']), ['swiateczny', 'zimowy_wojownik'], '24.12 00:30 w Warszawie');
  assert.deepEqual(await sezonowe('2026-12-28T10:00:00+01:00', ['2026-12-26T23:30:00Z']), ['zimowy_wojownik'], '27.12 00:30 w Warszawie');
  assert.deepEqual(await sezonowe(GRUDZIEN, ['2026-11-30T23:30:00Z']), ['zimowy_wojownik'], '1.12 00:30 w Warszawie');
  assert.deepEqual(await sezonowe(GRUDZIEN, ['2026-11-30T22:30:00Z']), [], '30.11 23:30 w Warszawie');
});

test('(4) zima = grudzień, styczeń, luty; lato = czerwiec, lipiec, sierpień; liczy się data treningu, nie data wejścia', async () => {
  for (const d of ['2027-01-10T12:00:00+01:00', '2027-02-28T12:00:00+01:00']) assert.deepEqual(await sezonowe('2027-04-01T10:00:00+02:00', [d]), ['zimowy_wojownik'], d);
  for (const d of ['2026-11-30T12:00:00+01:00', '2027-03-01T12:00:00+01:00']) assert.deepEqual(await sezonowe('2027-01-05T10:00:00+01:00', [d]), [], d);
  for (const d of ['2026-06-01T12:00:00+02:00', '2026-07-15T12:00:00+02:00', '2026-08-31T12:00:00+02:00']) assert.deepEqual(await sezonowe(GRUDZIEN, [d]), ['letnia_forma'], d + ': trening z lata liczy się także przy wejściu w grudniu');
  for (const d of ['2026-05-31T12:00:00+02:00', '2026-09-01T12:00:00+02:00']) assert.deepEqual(await sezonowe('2026-07-10T10:00:00+02:00', [d]), [], 'wejście w lipcu bez treningu w lecie: ' + d);
});

test('(5) „Nowy rok”: trening 1 stycznia, nie wejście 1 stycznia', async () => {
  assert.deepEqual(await sezonowe('2027-01-01T09:00:00+01:00', ['2026-12-31T12:00:00+01:00']), ['zimowy_wojownik'], 'wejście 1.01 bez treningu tego dnia');
  assert.deepEqual(await sezonowe('2027-01-03T09:00:00+01:00', ['2027-01-01T11:00:00+01:00']), ['zimowy_wojownik', 'nowy_rok']);
  assert.deepEqual(await sezonowe('2027-01-03T09:00:00+01:00', ['2027-01-02T00:30:00+01:00']), ['zimowy_wojownik']);
});

test('(6) w regułach nie ma już odznaki zależnej wyłącznie od dzisiejszej daty', () => {
  assert.doesNotMatch(CIALO, /now\.getMonth\(\)\s*===|const month = now\.getMonth\(\)|now\.getDate\(\)\s*===/);
  for (const id of SEZONOWE) assert.equal(CIALO.split("awardBadge('" + id + "')").length - 1, 1, id + ' przyznawana w jednym miejscu');
  const opisy = { swiateczny: 'Trening w Święta', zimowy_wojownik: 'Trening zimą', letnia_forma: 'Trening w lecie', nowy_rok: 'Trening 1 stycznia' };
  for (const [id, opis] of Object.entries(opisy)) assert.match(KATALOG, new RegExp("\\{id:'" + id + "',[^}]*desc:'" + opis + "'"), 'opis widoczny dla zawodnika: ' + id);
});
