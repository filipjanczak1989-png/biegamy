// Blizna #457 (1.12.2026) — trener nie widział zmian, które zawodnik zrobił w planie.
//
//   Od blizn 448 i 450 zawodnik może przesunąć, zmienić albo odpuścić trening od trenera; trener dostaje powiadomienie w profilu zawodnika,
//   ale współtrenerka nie ma włączonych powiadomień push, a trener bez profilu zawodnika nie dostałby nic. Dlatego (decyzja Filipa 1.12):
//   pigułka „zmiany w planie N” na karcie zawodnika w panelu trenera i jedno zdanie w porannym briefie, oba z ostatnich 48 godzin,
//   bez nowych powiadomień push. Zdanie liczy kod z historii zmian, nie model.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const M = () => import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/zmiany-planu-zdanie.mjs')).href);
const TRENER = czytaj('trener.html'), KAL = czytaj('kalendarz.html'), EF = czytaj('supabase/functions/generate-coach-brief/index.ts');
const T = Date.UTC(2026, 11, 2, 8, 0, 0), g = (h) => new Date(T - h * 3600e3).toISOString();
const z = (konto, kto, rodzaj, h, dod) => Object.assign({ athlete_id: konto, kto, rodzaj, training_id: 't-' + konto, przed: {}, po: {}, utworzono: g(h), cofnieto_at: null }, dod || {});

test('(1) zdanie: kto co zrobił, czas teraźniejszy (bez płci), od najnowszej zmiany, najwyżej trzy osoby', async () => {
  const { zdanieZmianPlanu } = await M();
  const zmiany = [
    z('a', 'ua', 'edycja', 30, { przed: { distance_km: 14 }, po: { distance_km: 10 } }),
    z('a', 'ua', 'przesuniecie', 2, { przed: { date: '2026-12-02' }, po: { date: '2026-12-04' } }),
    z('b', 'ub', 'odpuszczenie', 5, { po: { status: 'missed', powod: 'przeziębienie' } }),
  ];
  const imiona = { a: 'Zuzanna', b: 'Marta', c: 'Kuba', d: 'Ola', e: 'Piotr' }, typy = { 't-a': 'Interwały', 't-b': 'Tempo', 't-c': 'Wybieganie', 't-d': 'Bieg spokojny', 't-e': 'Tempo' };
  assert.equal(zdanieZmianPlanu({ zmiany, imiona, typy, trenerUid: 'TR', teraz: T }), 'Zmiany w planie z ostatnich 48 h: Zuzanna przesuwa Interwały na piątek (+1), Marta odpuszcza Tempo (przeziębienie).');
  const wiecej = zmiany.concat([z('c', 'uc', 'edycja', 6, { przed: { distance_km: 14 }, po: { distance_km: 10 } }), z('d', 'ud', 'usuniecie', 7, { training_id: null, przed: { type: 'Bieg spokojny' }, po: null }), z('e', 'ue', 'edycja', 8, { po: { pace: '5:00' } })]);
  assert.equal(zdanieZmianPlanu({ zmiany: wiecej, imiona, typy, trenerUid: 'TR', teraz: T }),
    'Zmiany w planie z ostatnich 48 h: Zuzanna przesuwa Interwały na piątek (+1), Marta odpuszcza Tempo (przeziębienie), Kuba zmienia Wybieganie (14 → 10 km) i 2 inne osoby.');
  assert.match(zdanieZmianPlanu({ zmiany: wiecej.slice(0, 5), imiona, typy, teraz: T }), / i 1 inna osoba\.$/);
  assert.equal(zdanieZmianPlanu({ zmiany: [z('d', 'ud', 'usuniecie', 1, { training_id: null, przed: { type: 'Bieg spokojny' }, po: null })], imiona, typy, teraz: T }), 'Zmiany w planie z ostatnich 48 h: Ola usuwa Bieg spokojny.');
  assert.equal(zdanieZmianPlanu({ zmiany: [z('x', 'ux', 'odpuszczenie', 1)], imiona: {}, typy: {}, teraz: T }), 'Zmiany w planie z ostatnich 48 h: Zawodnik odpuszcza trening.');
  assert.equal(zdanieZmianPlanu({ zmiany: [z('b', 'ub', 'cos_nowego', 1), z('b', 'ub', 'odpuszczenie', 2)], imiona, typy, teraz: T }), 'Zmiany w planie z ostatnich 48 h: Marta odpuszcza Tempo.', 'nieznany rodzaj zmiany nie dolicza się do „(+N)”');
});

test('(2) zdania nie ma: bez zmian, same zmiany trenera, cofnięte, starsze niż 48 h, z przyszłości, nieznany rodzaj, śmieci na wejściu', async () => {
  const { zdanieZmianPlanu, GODZIN } = await M();
  assert.equal(GODZIN, 48);
  const brak = (zmiany) => assert.equal(zdanieZmianPlanu({ zmiany, imiona: { a: 'Zuzanna' }, typy: {}, trenerUid: 'TR', teraz: T }), null, JSON.stringify(zmiany).slice(0, 80));
  brak([]); brak(null); brak('x'); brak([null, {}, { athlete_id: 'a' }]);
  brak([z('a', 'TR', 'przesuniecie', 1, { po: { date: '2026-12-04' } })]);
  brak([z('a', 'ua', 'przesuniecie', 1, { cofnieto_at: g(0.5), po: { date: '2026-12-04' } })]);
  brak([z('a', 'ua', 'odpuszczenie', 48.01)]); brak([z('a', 'ua', 'odpuszczenie', -1)]); brak([z('a', 'ua', 'cos_nowego', 1)]);
  assert.notEqual(zdanieZmianPlanu({ zmiany: [z('a', 'ua', 'odpuszczenie', 47.9)], imiona: {}, typy: {}, teraz: T }), null, 'granica 48 h włącznie');
});

test('(3) tekst z bazy nie rozsadza zdania: długość, znaki sterujące, zła data; dzień tygodnia z samej daty', async () => {
  const { zdanieZmianPlanu, naDzien, opisZmiany } = await M();
  const s = zdanieZmianPlanu({ zmiany: [z('a', 'ua', 'odpuszczenie', 1, { po: { powod: 'bo\ntak\u0007 ' + 'x'.repeat(300) } })], imiona: { a: '  Bardzo\tDługie ' + 'I'.repeat(80) }, typy: { 't-a': 'T'.repeat(90) }, teraz: T });
  assert.ok(!/[\u0000-\u001f]/.test(s), 'bez znaków sterujących'); assert.ok(s.length < 260, 'długość ' + s.length);
  assert.deepEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'].map(naDzien), ['na poniedziałek', 'na wtorek', 'na środę', 'na czwartek', 'na piątek', 'na sobotę', 'na niedzielę']);
  for (const zla of ['', null, '2026-02-30', '2026-13-01', 'jutro', '2026-12-04T10:00:00Z']) assert.equal(naDzien(zla), '', String(zla));
  assert.equal(opisZmiany({ rodzaj: 'przesuniecie', przed: {}, po: { date: 'zepsuta' } }, 'Tempo'), 'przesuwa Tempo', 'zła data: bez dnia, ale zdanie zostaje');
  assert.equal(opisZmiany({ rodzaj: 'edycja', przed: { distance_km: null }, po: { distance_km: 8 } }, 'Tempo'), 'zmienia Tempo (— → 8 km)');
});

test('(4) licznik na kartę: zmiany niecofnięte, nie trenera, z 48 h; ta sama reguła w panelu trenera', async () => {
  const { licznikZmian } = await M();
  const zmiany = [z('a', 'ua', 'edycja', 1), z('a', 'ua', 'przesuniecie', 40), z('a', 'ua', 'odpuszczenie', 50), z('a', 'TR', 'edycja', 1), z('b', 'ub', 'edycja', 1, { cofnieto_at: g(0.5) }), z('c', 'uc', 'usuniecie', 3)];
  assert.deepEqual(licznikZmian(zmiany, 'TR', T), { a: 2, c: 1 }); assert.deepEqual(licznikZmian(null, 'TR', T), {});
  // panel trenera liczy w przeglądarce (strona bez modułów), więc reguła jest tam powtórzona: te same trzy warunki
  assert.match(TRENER, /sb\.from\('plan_zmiany'\)\.select\('athlete_id,kto'\)\n\s*\.in\('athlete_id', _allIds\)\.gte\('utworzono', new Date\(now\.getTime\(\) - 48 \* 3600000\)\.toISOString\(\)\)\.is\('cofnieto_at', null\);/);
  assert.match(TRENER, /\(_zmRows \|\| \[\]\)\.forEach\(r => \{ if \(r && r\.athlete_id && r\.kto !== _jaZ\) _zmianyByAth\[r\.athlete_id\] = \(_zmianyByAth\[r\.athlete_id\] \|\| 0\) \+ 1; \}\);/);
  assert.match(TRENER, /\} catch \(e\) \{ \/\* lista jak przedtem \*\/ \}\n\n  const withLogs = list\.map/, 'brak tabeli albo sieci nie psuje listy zawodników');
  assert.match(TRENER, /zmianyPlanu: _zmianyByAth\[a\.id\] \|\| 0, prosbyPlanu: _prosbyByAth\[a\.id\] \|\| 0 \};/);
});

test('(5) pigułka na karcie: tylko przy zmianach, otwiera kalendarz zawodnika na liście zmian, identyfikator przez dataset', () => {
  const p = /\$\{a\.zmianyPlanu > 0 \? `<div data-badge="zmiany"([^\n]*)<\/div>` : ''\}\n\$\{a\.bol \? `<div data-badge="bol"/.exec(TRENER);
  assert.ok(p, 'pigułka nad zgłoszeniem bólu, tylko gdy są zmiany');
  assert.match(p[1], /data-athlete-id="\$\{sid\}" onclick="event\.stopPropagation\(\);location\.href='kalendarz\.html\?role=coach&athlete='\+encodeURIComponent\(this\.dataset\.athleteId\)\+'#plan-historia'"/, 'adres z dataset, nie z tekstu wklejonego w kod');
  assert.match(p[1], /role="link" tabindex="0"/); assert.match(p[1], /onkeydown="if\(event\.key==='Enter'\)\{this\.click\(\);\}"/);
  assert.match(p[1], />zmiany w planie \$\{Number\(a\.zmianyPlanu\)\}$/);
  assert.match(KAL, /if \(p && typeof p\.then === 'function' && location\.hash === '#plan-historia' && !window\._planHistoriaPokazana\) \{\n\s*p\.then\(function \(ile\) \{ if \(ile > 0 && !window\._planHistoriaPokazana\) \{ window\._planHistoriaPokazana = true; try \{ k\.scrollIntoView\(\{ block: 'start' \}\); \}/);
});

test('(6) brief: zdanie dopisuje kod po wygenerowaniu, błąd go nie wywraca; panel pokazuje je jako tekst', () => {
  assert.match(EF, /import \{ zdanieZmianPlanu, GODZIN as GODZIN_ZMIAN \} from "\.\.\/_shared\/zmiany-planu-zdanie\.mjs";/);
  assert.match(EF, /if \(brief && typeof brief === 'object'\) \{\n\s*try \{\n\s*const zdanie = await zmianyPlanuDlaTrenera\(admin, coach\.id, context\.athletes\);\n\s*if \(zdanie\) brief\.zmiany_planu = zdanie; else delete brief\.zmiany_planu;\n\s*\} catch \(e\) \{[^\n]*\}\n\s*\}\n\s*await saveBrief\(admin, coach\.id, brief, tokens_in, tokens_out, dzien\);/);   /* blizna-470: zapis z dniem w czasie polskim */
  assert.ok(EF.includes("} catch (e) { console.error('[Klaudiusz] zmiany planu:', opisBledu(e)); }"), 'rodzaj błędu zostaje w logu (blizna-646: bez danych osób), brief zapisuje się bez niego');
  const f = EF.slice(EF.indexOf('async function zmianyPlanuDlaTrenera('), EF.indexOf('async function saveBrief('));
  assert.match(f, /\.in\("athlete_id", ids\)\.gte\("utworzono", od\)\.is\("cofnieto_at", null\)/, 'tylko zawodnicy tego trenera, 48 h, niecofnięte');
  assert.match(f, /return zdanieZmianPlanu\(\{ zmiany, imiona, typy, trenerUid: coachId \}\);/); assert.match(f, /split\(\/\\s\+\/\)\[0\] \|\| "Zawodnik"/, 'samo imię');
  assert.doesNotMatch(EF.slice(EF.indexOf('const systemPrompt'), EF.indexOf('async function zmianyPlanuDlaTrenera(')), /zmiany_planu/, 'model nie dostaje i nie pisze tego pola');
  assert.doesNotMatch(f, /notifications|send-push|push_subscriptions/, 'bez nowych powiadomień');
  assert.match(TRENER, /\$\{brief\.zmiany_planu \? `<div class="kb-zmiany">\$\{kbEscape\(String\(brief\.zmiany_planu\)\)\}<\/div>` : ''\}/);
  assert.match(TRENER, /\.kb-zmiany\{padding:0 20px 10px;font-size:14px;color:var\(--st-uwaga\);line-height:1\.5;\}/);
});
