/* blizna-645 — dane o zdrowiu nie wychodzą do zewnętrznego modelu AI bez zgody, a osoba nie wychodzi z nazwiska (24.12.2026).
   Tu: zgody, maska, sito przed wysłaniem, wyjście, brama w CI, pytania o zdrowie w Okienku. Prawdziwe funkcje: blizna-646. */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const K = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(K, p), 'utf8');
const mjs = (p) => import(pathToFileURL(path.join(K, p)).href);
const KTO = '00000000-0000-4000-8000-000000000001', INNY = '00000000-0000-4000-8000-000000000002';
let B, Z;
test.before(async () => { B = await mjs('supabase/functions/_shared/ai-brama.mjs'); Z = await mjs('supabase/functions/_shared/ai-zgody.mjs'); });

const baza = (wiersze, blad) => { const pytania = []; return { pytania, from: (t) => { const q = { t, f: [] }; pytania.push(q);
  const z = { select: (k) => { q.k = k; return z; }, in: (k, v) => { q.f.push([k, v]); return z; }, eq: (k, v) => { q.f.push([k, v]); return z; }, is: (k, v) => { q.f.push([k, v]); return z; },
    then: (ok, nie) => Promise.resolve(blad || { data: wiersze.filter((w) => q.f.every(([k, v]) => (Array.isArray(v) ? v.includes(w[k]) : w[k] === v))), error: null }).then(ok, nie) }; return z; } }; };

test('(1) w repozytorium nie ma ani jednej zatwierdzonej wersji zgody, więc nikt jej nie ma i nikt nie pyta bazy', async () => {
  assert.deepEqual(Z.ZGODY_AI, { trener: { nr: 6, wersje: [] }, zdjecia: { nr: 7, wersje: [] } });
  assert.ok(Object.isFrozen(Z.ZGODY_AI) && Object.values(Z.ZGODY_AI).every((z) => Object.isFrozen(z) && Object.isFrozen(z.wersje)));
  const b = baza([{ konto: KTO, nr: 6, wersja: 'analiza-czeslawa-1', wycofana: null }, { konto: KTO, nr: 1, wersja: 'analiza-czeslawa-1', wycofana: null }, { konto: KTO, nr: 2, wersja: 'analiza-czeslawa-1', wycofana: null }]);
  for (const rodzaj of ['trener', 'zdjecia', 'nieznany', 'toString']) assert.equal(await B.maZgodeAI(b, KTO, rodzaj), false, rodzaj);
  assert.equal(b.pytania.length, 0);
});

test('(2) z zatwierdzoną wersją: liczy się numer, wersja, brak wycofania i konto; błąd bazy to błąd, a nie „brak zgody” ani „jest zgoda”', async () => {
  const { registerHooks } = require('node:module');
  const hak = registerHooks({ resolve: (s, c, dalej) => (/\/ai-zgody\.mjs$/.test(s) && /proba-645/.test(c.parentURL || '') ? { url: 'data:text/javascript,export const ZGODY_AI={trener:{nr:6,wersje:["t-2"]},zdjecia:{nr:7,wersje:["z-1"]}}', shortCircuit: true } : dalej(s, c)) });
  const P = await import(pathToFileURL(path.join(K, 'supabase/functions/_shared/ai-brama.mjs')).href + '?proba-645'); hak.deregister();
  const w = (o) => ({ konto: KTO, nr: 6, wersja: 't-2', wycofana: null, ...o });
  assert.equal(await P.maZgodeAI(baza([w({})]), KTO, 'trener'), true);
  for (const o of [{ wersja: 't-1' }, { wersja: 'analiza-czeslawa-1' }, { nr: 7 }, { nr: 2 }, { wycofana: '2026-12-24' }, { konto: INNY }]) assert.equal(await P.maZgodeAI(baza([w(o)]), KTO, 'trener'), false, JSON.stringify(o));
  assert.equal(await P.maZgodeAI(baza([w({ nr: 7, wersja: 'z-1' })]), KTO, 'zdjecia'), true);
  const kilka = baza([w({}), w({ konto: INNY, wersja: 't-1' }), w({ konto: KTO.replace('0001', '0003') })]);
  assert.deepEqual([...await P.kontaZeZgodaAI(kilka, [KTO, INNY, KTO, null, 'x'], 'trener')], [KTO]);
  assert.deepEqual(kilka.pytania[0].f, [['konto', [KTO, INNY]], ['nr', 6], ['wycofana', null]], 'baza oddaje tylko te konta, o które pytamy');
  assert.equal(await P.maZgodeAI(baza([], { data: [{ konto: INNY, wersja: 't-2' }], error: null }), KTO, 'trener'), false, 'cudzy wiersz w odpowiedzi bazy nie jest zgodą tej osoby');
  assert.equal((await P.kontaZeZgodaAI(baza([], { data: [{ konto: INNY, wersja: 't-2' }], error: null }), [KTO], 'trener')).size, 0, 'ani zgodą kogoś, o kogo nie pytaliśmy');
  for (const zle of [{ data: null, error: { message: 'x' } }, { data: null, error: null }, null]) await assert.rejects(P.maZgodeAI(baza([], zle || {}), KTO, 'trener'), (e) => e.kod === 'zgody-baza');
  await assert.rejects(P.maZgodeAI({ from: () => { throw new Error('sieć'); } }, KTO, 'trener'), (e) => e.kod === 'zgody-baza');
  const pusta = baza([w({})]); assert.equal(await P.maZgodeAI(pusta, 'nie-uuid', 'trener'), false); assert.equal(pusta.pytania.length, 0);
});

test('(3) sito: pole o zdrowiu na dowolnej głębokości zatrzymuje wysłanie, puste przechodzi, plan i kilometry przechodzą', () => {
  const plan = { logi: [{ data: '2026-12-20', typ: 'Tempo', dystans_km: 8, czas: '40:00', tempo: '5:00', tetno: null, komentarz: '' }], stats: { watchLogsCount: 4, feel_distribution: {} }, analityka: null, notatki: [], coachNotes: [{ tag: 'start', event_date: '2027-01-03', note: null }] };
  assert.equal(B.poleZdrowia(plan), null); B.wymagajBezZdrowia(plan);
  const pola = ['heart_rate', 'hr', 'avg_hr', 'tetno', 'feel', 'samopoczucie', 'srednie_samopoczucie', 'hrv', 'resting_hr', 'sleep_secs', 'sleep_hours', 'sen_h', 'readiness', 'wellness', 'gotowosc', 'bol_aktywny', 'injuries',
    'prior_injuries_history', 'chronic_conditions', 'medications', 'stress_level', 'intake_context', 'main_blocker', 'topics_to_avoid', 'analityka', 'analityka_formy', 'tsb', 'ctl', 'forma', 'monotonia_7d', 'calories', 'waga', 'wiek', 'date_of_birth',
    'comment', 'komentarz', 'coach_comment', 'log_comments_recent', 'note', 'notatki', 'coach_notes', 'desc', 'description', 'messages_recent', 'chatMessages', 'unanswered_athlete_msgs', 'athlete_feedback', 'aiReports', 'recent_ai_reports',
    'content_markdown_edited', 'summary', 'klaudiusz_brief', 'attachment_url', 'watchInsights', 'raw_data', 'recentBadComments', 'problematicDays', 'recentEasyHrAvg'];
  for (const p of pola) {
    assert.equal(B.poleZdrowia({ a: [{ b: { [p]: 'x' } }] }), p);
    assert.throws(() => B.wymagajBezZdrowia({ [p]: 7 }), (e) => e.kod === 'zdrowie-bez-zgody:' + p);
    for (const puste of [null, undefined, '', 0, false, [], {}, [null], { a: null }]) assert.equal(B.poleZdrowia({ [p]: puste }), null, p + ' ' + JSON.stringify(puste));
  }
});

test('(4) maska: imię w odmianie, nazwisko, nazwy biegów i cudze osoby; po odpowiedzi wraca to samo', () => {
  const m = B.maska([{ znak: 'IMIE', nazwa: 'Marek Wiśniewski-Kopeć' }]);
  assert.equal(m.zakryj('Marek, Marka, Markowi, Markiem Wiśniewskim; Kopeć. Marketing i marker zostają'), '[IMIE], [IMIE], [IMIE], [IMIE]; [IMIE]. Marketing i marker zostają');
  assert.equal(m.tekst('Hej Marek, Kasia Nowak pyta, mail jan@przyklad.pl, tel 600 700 800'), 'Hej [IMIE], [OSOBA] pyta, mail [e-mail], tel [telefon]');
  assert.equal(m.tekst('Z Tomkiem interwały i boli kolano. Anna Nowak, Piotrek i wojtek też; marka butów, 3 maja, Zosia. Jutro luz'), 'Z [OSOBA] interwały i boli kolano. [OSOBA], [OSOBA] i [OSOBA] też; marka butów, 3 maja, [OSOBA]. Jutro luz');
  assert.equal(m.tekst('z radkiem nie, radek tak, Radkiem tak, grzesiek'), 'z radkiem nie, [OSOBA] tak, [OSOBA] tak, [OSOBA]');
  assert.equal(m.tekst('tętno 145 150 155, 2026-12-24 10:00, 5:00 4:55 4:50'), 'tętno 145 150 155, 2026-12-24 10:00, 5:00 4:55 4:50'.replace('145 150 155', '[telefon]'), 'trzy tętna z rzędu wyglądają jak telefon: wolimy zamazać');
  const k = B.maska([{ znak: 'IMIE', nazwa: 'Kasia Maj' }]);
  assert.equal(k.zakryj('Kasię i Kasi 5 maja, z Kasią'), '[IMIE] i [IMIE] 5 maja, z [IMIE]');
  assert.deepEqual(['Bieg Zimowy', 'bieg zimowy ', 'Maraton', ''].map((n) => k.nazwa('BIEG', n)), ['[BIEG_1]', '[BIEG_1]', '[BIEG_2]', '']);
  assert.deepEqual(k.odkryj({ a: ['Hej [IMIE], po [BIEG_1] i [BIEG_2]', 5, null], b: '[OSOBA] [NIEZNANY] [x]' }), { a: ['Hej Kasia, po Bieg Zimowy i Maraton', 5, null], b: '[OSOBA] [NIEZNANY] [x]' });
  assert.equal(B.maska([{ znak: 'IMIE', nazwa: '' }]).odkryj('[IMIE]'), 'Zawodnik');
  for (const x of [null, undefined, '', 5]) { assert.equal(m.zakryj(x), x); assert.equal(m.tekst(x), x); }
  assert.deepEqual(['Kasia Maj', 'Marek', 'Kuba Nowak', 'BARNABA', '', null].map(B.formaImienia), ['żeńska', 'męska', 'męska', 'męska', 'nieznana', 'nieznana']);
});

test('(5) wyjście: czyści całe żądanie, bez zgody nie puszcza obrazu, nieznanego celu ani bloku', async () => {
  const wyslane = [], fetchFn = async (u, o) => { wyslane.push([u, o]); return 'odp'; }, m = B.maska([{ znak: 'IMIE', nazwa: 'Zofia Kwiatkowska' }]);
  const obraz = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAAA' } };
  const ciało = { model: 'x', max_tokens: 5, system: 'Jesteś Zofią? ' + KTO, messages: [{ role: 'user', content: [{ type: 'text', text: 'Pani Kwiatkowskiej, a@b.pl ' + INNY }] }] };
  assert.equal(await B.wyslij({ cel: 'raport', zgoda: false, klucz: 'k', maskaOsob: m, cialo: ciało, fetchFn }), 'odp');
  assert.equal(wyslane[0][0], 'https://api.anthropic.com/v1/messages'); assert.equal(wyslane[0][1].headers['x-api-key'], 'k');
  assert.deepEqual(JSON.parse(wyslane[0][1].body), { model: 'x', max_tokens: 5, system: 'Jesteś Zofią? [id]', messages: [{ role: 'user', content: [{ type: 'text', text: 'Pani [IMIE], [e-mail] [id]' }] }] });
  const probuj = (o) => B.wyslij({ cel: 'raport', zgoda: false, klucz: 'k', cialo: { model: 'x', messages: [{ role: 'user', content: 'x' }] }, fetchFn, ...o });
  const kod = (o, k) => assert.throws(() => probuj(o), (e) => e.name === 'BladBramy' && e.kod === k, k);
  kod({ cel: 'inny' }, 'nieznany-cel'); kod({ cel: 'constructor' }, 'nieznany-cel');
  for (const z of [false, undefined, null, 1, 'tak']) { kod({ zgoda: z, cialo: { messages: [{ role: 'user', content: [obraz] }] } }, 'obraz-bez-zgody'); for (const cel of ['zrzut', 'posilek']) kod({ cel, zgoda: z }, 'brak-zgody'); }
  kod({ zgoda: true, cialo: { messages: [{ role: 'user', content: [{ type: 'document', source: {} }] }] } }, 'nieznany-blok'); kod({ cialo: { system: [obraz], messages: [] } }, 'obraz-bez-zgody');
  assert.equal(wyslane.length, 1, 'odmowa nie dotyka sieci');
  await probuj({ cel: 'zrzut', zgoda: true, cialo: { messages: [{ role: 'user', content: [obraz] }] } }); assert.equal(wyslane.length, 2);
  await probuj({ cel: 'przepis' }); assert.equal(wyslane.length, 3);
});

test('(6) brama w CI: lista drzwi zgadza się z kodem, a celowe naruszenia są łapane', () => {
  const G = require('../tools/bramka-ai.js');
  assert.deepEqual(G.sprawdz(czytaj), []);
  assert.deepEqual(G.samokontrola(), { ile: 5, slepe: [] });
  assert.ok(!G.pliki().some((p) => /^[^/]+\.(js|mjs)$/.test(p)), 'plików .js z katalogu głównego nie czyta');
});

test('(7) Okienko: pytanie o zdrowie dostaje stałe zdanie, zanim cokolwiek pójdzie do modelu albo sieci, i nie zostaje w dzienniku', async () => {
  const R = await mjs('supabase/functions/okienko/router.mjs'), M = await mjs('supabase/functions/okienko/model.mjs'), L = await mjs('supabase/functions/okienko/limity.mjs'), L2 = await mjs('supabase/functions/okienko-v2/log-v2.mjs');
  const pytania = ['mam cukrzycę, co jeść przed maratonem', 'biorę leki na nadciśnienie i biegam', 'czy w ciąży można biegać', 'mam astmę wysiłkową', 'wyniki badań krwi przed startem', 'po operacji przepukliny wracam do treningów', 'boli mnie kolano', 'mam gorączkę'];
  for (const p of pytania) { assert.equal(R.czyZdrowie(p), true, p); assert.equal((R.dopasuj(p, '2026-12-24') || {}).log, 'zdrowie', p); assert.equal(R.doDziennika(p), '[pytanie o zdrowie]'); }
  for (const p of ['kto wygrał maraton w Poznaniu', 'ile km zrobiłem w tym tygodniu', 'jakie tempo na 10 km', 'lekki trening na jutro', 'lekarski maraton w Krakowie', 'wyniki biegu w Poznaniu']) { assert.equal(R.czyZdrowie(p), false, p); assert.equal(R.doDziennika(p), p); }
  const wpisy = [], adm = { from: () => ({ insert: async (w) => { wpisy.push(w); return { error: null }; } }) };
  await L.zapiszLog(adm, { athlete_id: 'a', tekst: 'mam cukrzycę', tryb: 'router', powod_odrzucenia: 'feedback: biorę leki' }); await L2.zapiszLogV2(adm, { athlete_id: 'a', tekst: 'mam cukrzycę', tryb: 'router', powod_odrzucenia: 'feedback: biorę leki' });
  for (const w of wpisy) assert.deepEqual([w.tekst, w.powod_odrzucenia], ['[pytanie o zdrowie]', '[pytanie o zdrowie]']);
  assert.match(czytaj('supabase/functions/okienko-v2/potok.mjs'), /slice\(-3\)\.filter\(\(h\) => !czyZdrowie\(h && h\.q\)\)/);

  // Do modelu nie idą opisy treningów, imiona innych osób, własne nazwisko z rocznikiem ani forma; u nas zostaje całość.
  const wynik = { od: 'x', biegali: 1, osoby: [{ id: KTO, nazwa: 'Jan Nowak', km: 12, treningi: 2 }] };
  assert.deepEqual(M.dlaModelu('znajomi_tydzien', wynik), { od: 'x', biegali: 1, osoby: [{ km: 12, treningi: 2 }] });
  assert.deepEqual(M.dlaModelu('osoby_z_miasta', { miasto: 'Środa', liczba: 3, osoby: [{ nazwa: 'Jan' }] }), { liczba: 3 });
  assert.deepEqual(M.dlaModelu('moj_plan', { treningi: [{ typ: 'Tempo', opis: 'uważaj na kolano', km: 8 }] }), { treningi: [{ typ: 'Tempo', km: 8 }] });
  assert.deepEqual(M.dlaModelu('moje_wyniki', { wyniki: { nazwa: 'Jan Nowak', rocznik: 1980, starty: 4 }, wybor: [{ klucz: 'x' }] }), { wyniki: { starty: 4 } });
  for (const n of ['moja_forma', 'moj_trener']) assert.deepEqual(Object.keys(M.dlaModelu(n, { tsb: -20, trener: { nazwa: 'X' } })), ['na_karcie', 'uwaga']);
  assert.deepEqual(M.dlaModelu('moje_treningi', { km: 5 }), { km: 5 });
  const wyslane = [], odp = [{ functionCall: { name: 'moj_trener', args: {} } }, { text: '{"zdania":["Odpowiedź jest na karcie."],"karty_z":["moj_trener"]}' }];
  const sb = { from: (t) => { const z = { select: () => z, eq: () => z, maybeSingle: async () => ({ data: t === 'athletes' ? { coach_id: 'c' } : { full_name: 'Filip Trenerski' }, error: null }) }; return z; } };
  const r = await M.zapytajModel({ fetchFn: async (u, o) => { wyslane.push(o.body); return new Response(JSON.stringify({ candidates: [{ content: { parts: [odp.shift()] } }] })); }, klucz: 'k', sb, athleteId: 'a', tekst: 'a kto mnie prowadzi', dzis: '2026-12-24', teraz: new Date(),
    historia: [{ q: 'mam cukrzycę', a: 'Zapytaj lekarza.' }, { q: 'ile km w tym tygodniu', a: '20 km' }] });
  assert.equal(wyslane.length, 2); assert.doesNotMatch(wyslane.join(' '), /cukrzyc|Trenersk/); assert.match(wyslane[0], /ile km w tym tygodniu/);
  assert.equal(r.uzyte[0].wynik.trener.nazwa, 'Filip Trenerski', 'karta ma pełny wynik');
});

test('(8) Okienko: każde narzędzie na bazie pełnej danych o zdrowiu i nazwisk oddaje modelowi wynik bez nich; nowe narzędzie wchodzi do testu samo', async () => {
  const N = await mjs('supabase/functions/okienko/narzedzia.mjs'), M = await mjs('supabase/functions/okienko/model.mjs');
  const teraz = new Date('2026-12-24T10:00:00Z'), dzis = '2026-12-24';
  // Kolumny bez danych wrażliwych mają zwykłe wartości. Każda inna, także dopisana kiedyś do zapytania, wraca jako TAJNE.
  const ZWYKLE = { id: 'r1', 'athletes.id': 'z1', athlete_id: 'z1', requester_id: 'ja', addressee_id: 'z1', coach_id: 'c1', is_public: true, plan_source: 'generator', badge_id: 'pierwszy_krok', earned_at: '2026-12-20T10:00:00Z',
    logged_at: '2026-12-22T10:00:00Z', date: dzis, training_type: 'Spokojny', type: 'Tempo', distance_km: 8, duration: '45:00', duration_min: 45, pace: '5:37', status: 'planned',
    'races.city': 'Wymyślin', race_goals: [{ name: 'Bieg Zmyślony', date: '2027-02-01', race_id: 'r1', distance_km: 10 }], ...Object.fromEntries(['5k', '10k', 'half', 'marathon'].flatMap((d) => [['pb_' + d, '45:00'], ['pb_' + d + '_year', 2025]])) };
  const czytane = new Set();
  const sb = { from: (tabela) => { let kolumny = []; const wiersz = () => Object.fromEntries(kolumny.map((k) => [k, ZWYKLE[tabela + '.' + k] ?? ZWYKLE[k] ?? 'TAJNE ' + k]));
    const z = new Proxy({}, { get: (_, m) => {
      if (m === 'select') return (k) => { kolumny = k.split(',').map((x) => x.trim()); kolumny.forEach((x) => czytane.add(tabela + '.' + x)); return z; };
      if (m === 'maybeSingle') return async () => ({ data: wiersz(), error: null });
      if (m === 'then') return (ok, nie) => Promise.resolve({ data: [wiersz(), wiersz()], count: 2, error: null }).then(ok, nie);
      return () => z; } }); return z; } };
  const ARGUMENTY = { moj_plan: { data: dzis }, moje_treningi: { od: '2026-12-01', do: dzis }, moje_rekordy: { szanse: true } };
  const Z_MASZYNY = ['moje_wyniki', 'biegi_nadchodzace'];   // czytają maszynę wyników, nie bazę: wynik zawodów po czyszczeniu sprawdza (7), kalendarz imprez nie zna osób
  const OPIS_ZE_SLOWNIKA = ['odznaki_moje'];               // opis odznaki jest z listy w kodzie, taki sam dla wszystkich
  const surowe = [];
  for (const nazwa of N.NAZWY) {
    if (Z_MASZYNY.includes(nazwa)) { await assert.rejects(N.wykonaj(sb, 'ja', nazwa, {}, teraz), /brak tokenu F6/); continue; }
    const pelny = await N.wykonaj(sb, 'ja', nazwa, ARGUMENTY[nazwa] || {}, teraz), dla = M.dlaModelu(nazwa, pelny), tekst = JSON.stringify(dla);
    if (/TAJNE/.test(JSON.stringify(pelny))) surowe.push(nazwa);
    assert.ok(!/TAJNE/.test(tekst), nazwa + ' oddaje modelowi: ' + tekst);
    const bez = OPIS_ZE_SLOWNIKA.includes(nazwa) ? { ...dla, ostatnie: dla.ostatnie.map(({ opis, ...o }) => o) } : dla;
    assert.equal(B.poleZdrowia(bez), null, nazwa + ' oddaje modelowi pole o zdrowiu');
  }
  assert.deepEqual(surowe.sort(), ['moj_plan', 'moj_trener', 'osoby_z_miasta', 'znajomi_tydzien'], 'baza testu naprawdę podaje TAJNE');
  assert.ok(czytane.has('training_logs.feel') && czytane.has('trainings.description') && czytane.has('athletes.full_name'), [...czytane].join());
});
