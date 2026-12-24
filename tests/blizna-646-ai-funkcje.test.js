/* blizna-646 — co naprawdę wychodzi do modelu AI (24.12.2026). Prawdziwy kod funkcji na bazie w pamięci (tests/_ai-funkcje.js); każde pole o zdrowiu, każdy tekst człowieka
   i każda cudza informacja ma własnego „kanarka”. Szukamy kanarków w tym, co funkcja próbowała wysłać. Tryb main = jak w repozytorium (nikt nie ma zgody). */
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { wywolaj: uruchom, WERSJA } = require('./_ai-funkcje.js');
const { TRENER, JA, JA_KONTO, DRUGI, DRUGI_KONTO, chwila, dzien, TOKENY, ZGODY, baza } = require('./_ai-dane.js');
/* Logi funkcji żyją poza kontem osoby. Każde wywołanie w tym pliku, udane i nie, kończy się sprawdzeniem, że nie ma w nich jej danych, imienia ani numeru. */
const czysteLogi = (r, opis) => assert.doesNotMatch(r.dziennik.join('\n'), /K\d_[A-Z]|KANDYDAT_|Kwiatkowsk|Zieli[nń]sk|Zofi|Gerwaz|\b19[12]\b|[0-9a-f]{8}-0000-4000-8000/, opis + ': dane osoby w logu');
const wywolaj = async (nazwa, o) => { const r = await uruchom(nazwa, o); czysteLogi(r, nazwa); return r; };
const kanarki = (r) => [...new Set(r.wyslane.map((w) => w.tekst).join(' ').match(/K\d_[A-Z_]+|KANDYDAT_\w+/g) || [])].sort();
/* Nigdy, z zgodą i bez: nazwisko, imię w danych, e-mail, identyfikator konta, zrzut, miasto, nazwa biegu, cudza osoba, kandydat. */
function bezOsoby(r, opis) {
  const t = r.wyslane.map((w) => w.tekst).join(' ');
  assert.doesNotMatch(t, /Kwiatkowsk|Zieli[nń]sk|Trenersk|Obca|Zofi|Zosia|Gerwaz/, opis); assert.doesNotMatch(t, /[0-9a-f]{8}-0000-4000-8000/, opis + ': identyfikator');
  assert.doesNotMatch(t, /"type":"image"|K\d_(ZRZUT|MIASTO|BIEG|START|CEL_NOTATKA)\b|KANDYDAT_|K3_/, opis); assert.ok(!r.zapytania.some((q) => /ZRZUT/.test(q.adres || '')), opis + ': zrzut pobrany');
}
const kolumny = (r, tabela) => [...new Set(r.zapytania.filter((q) => q.tabela === tabela).flatMap((q) => q.kolumny || []))].sort();

const RAPORT = '## Wstęp\nHej [IMIE], po [BIEG_2] idzie dobrze.\nPRIORYTET: zielony';
const raport = (o = {}) => wywolaj('generate-athlete-report', { tabele: baza(o.zmien), tokeny: TOKENY, token: o.token || 'trener', tryb: o.tryb || 'main', bledy: o.bledy, cale: o.cale, ai: o.ai || RAPORT, statusAI: o.statusAI, body: { athlete_id: JA, period_days: 7, coach_note: 'K9_DOPISEK', coach_attachments: ['https://atrapa.invalid/K9_ZRZUT.png'] } });

test('(1) raport bez zgody: plan, dystans, czas i tempo; ani jednego kanarka, ani jednej kolumny o zdrowiu z treningów; ból podnosi priorytet w kodzie', async () => {
  const r = await raport({ zmien: (t) => t.injuries.push({ athlete_id: JA, poziom: 2, miejsce: 'kolano', created_at: chwila(2), resolved_at: null }) });
  assert.equal(r.status, 200); assert.equal(r.wyslane.length, 1); assert.deepEqual(kanarki(r), []); bezOsoby(r, 'raport');
  const t = r.wyslane[0].cialo.messages[0].content[0].text;
  assert.match(t, /"dystans_km": 8,\n\s+"czas": "48:00",\n\s+"tempo": "6:00"/); assert.doesNotMatch(t, /\b191\b|"tetno"|"samopoczucie"|"komentarz"/);
  assert.match(r.wyslane[0].cialo.system, /ZAKRES DANYCH/); assert.doesNotMatch(r.wyslane[0].tekst, /AKTYWNE ZGŁOSZENIE BÓLU|kolano/);
  assert.deepEqual(kolumny(r, 'training_logs'), ['distance_km', 'duration', 'elevation_gain', 'id', 'logged_at', 'pace', 'training_type']);
  for (const tab of ['messages', 'coach_athlete_notes', 'wellness', 'ai_reports']) assert.ok(!r.zapytania.some((q) => q.tabela === tab && q.co === 'czytaj'), tab);
  assert.deepEqual([r.cialo.zakres, r.cialo.priority, r.cialo.coach_note_included, r.cialo.klaudiusz_brief_included], ['bez_zdrowia', 'yellow', false, false]);
  assert.match(r.cialo.markdown, /Hej Zofia, po K1_START idzie dobrze/, 'prawdziwe imię i nazwa biegu wracają u nas');
  assert.equal(r.tabele.ai_reports.at(-1).raw_data_snapshot.zakres, 'bez_zdrowia');
});

test('(2) raport ze zgodą: własne dane tej osoby, bez nazwiska i cudzych raportów; prywatne notatki tylko wtedy, gdy robi go trener', async () => {
  const zmien = (t) => { t.zgody = ZGODY(JA_KONTO); }, r = await raport({ tryb: 'zgoda', zmien });
  assert.equal(r.cialo.zakres, 'pelny'); bezOsoby(r, 'raport ze zgodą');
  assert.deepEqual(kanarki(r), ['K1_BRIEF', 'K1_CEL', 'K1_CZAT', 'K1_KOMENTARZ', 'K1_NOTATKA', 'K1_NOTATKA_STARTU', 'K1_OPINIA', 'K1_PLAN', 'K1_RAPORT', 'K1_RAPORT_EDYTOWANY', 'K9_DOPISEK']);
  assert.match(r.wyslane[0].tekst, /\b191\b/); assert.match(r.wyslane[0].tekst, /\\"wiek\\": \\"40\+\\"/);
  // Raport wywołany przez samego zawodnika: bez notatek, dopisku i wzorów trenera.
  const sam = await raport({ tryb: 'zgoda', zmien, token: 'zawodnik' });
  assert.equal(sam.status, 200); assert.deepEqual(kanarki(sam), ['K1_CEL', 'K1_CZAT', 'K1_KOMENTARZ', 'K1_OPINIA', 'K1_PLAN']);
  assert.deepEqual([(await raport({ token: 'obcy' })).status, (await raport({ token: 'brak' })).status], [403, 401]);
  // Zgoda innej osoby albo innej wersji niczego nie otwiera.
  for (const zgody of [ZGODY(DRUGI_KONTO), [{ konto: JA_KONTO, nr: 6, wersja: 'analiza-czeslawa-1', wycofana: null }], [{ ...ZGODY(JA_KONTO)[0], wycofana: chwila(1) }]]) assert.deepEqual(kanarki(await raport({ tryb: 'zgoda', zmien: (t) => { t.zgody = zgody; } })), []);
});

test('(3) raport: drugie wywołanie modelu (poprawka) też idzie ze znacznikami', async () => {
  const r = await raport({ ai: ['Hej [IMIE], Twój trener widzi, że [BIEG_2] poszedł dobrze. ' + 'x'.repeat(120), 'Hej [IMIE], widzę, że [BIEG_2] poszedł dobrze. ' + 'y'.repeat(120)] });
  assert.equal(r.wyslane.length, 2); bezOsoby(r, 'poprawka'); assert.match(r.wyslane[1].cialo.messages[0].content, /Hej \[IMIE\], Twój trener/);
  assert.match(r.cialo.markdown, /^Hej Zofia, widzę, że K1_START/);
});

const BRIEF = { greeting: 'Hej [TRENER], [OS1] i [OS2] biegają', urgent: [{ athlete_id: 'OS2', name: '[OS2]', meta: 'X', desc: '[OS2] ma [BIEG_2]', suggested_msg: 'Hej [OS2]' }, { athlete_id: 'OS99', name: '[OS99]' }], warning: [], ok_chips: ['[OS1]', '[OS2]'], actions: [{ athlete_id: 'OS1', to: '[OS1]', icon: '[', text: 'Hej [OS1]' }], stats: {} };
const brief = (o = {}) => wywolaj('generate-coach-brief', { tabele: baza(o.zmien), tokeny: TOKENY, tryb: o.tryb || 'main', bledy: o.bledy, cale: o.cale, ai: o.ai || BRIEF, statusAI: o.statusAI, body: o.body || {} });

test('(4) brief: każda osoba według własnej zgody, kandydaci tylko jako liczba, prawdziwe imiona wstawia kod', async () => {
  const bol = (t) => t.injuries.push({ athlete_id: JA, poziom: 3, miejsce: 'kolano', created_at: chwila(2), resolved_at: null });
  for (const body of [{}, { auto: true }]) {
    const r = await brief({ zmien: bol, body });
    assert.equal(r.status, 200); assert.equal(r.wyslane.length, 1); assert.deepEqual(kanarki(r), []); bezOsoby(r, 'brief');
    assert.doesNotMatch(r.wyslane[0].tekst, /\b19[12]\b|bol_aktywny\\": \{/); assert.match(r.wyslane[0].tekst, /bez_danych_o_zdrowiu\\": true/); assert.match(r.wyslane[0].tekst, /nieodpisana_wiadomosc_godzin\\": 72/);
    assert.match(r.wyslane[0].tekst, /\\"id\\": \\"OS1\\"/); assert.doesNotMatch(r.wyslane[0].tekst, /Filip/);
    assert.ok(!kolumny(r, 'messages').includes('body')); assert.ok(!kolumny(r, 'training_logs').some((k) => /heart|feel|comment/.test(k))); assert.ok(!r.zapytania.some((q) => q.tabela === 'athlete_intake_forms' && (q.kolumny || []).includes('full_name')));
    const b = r.cialo.brief;
    assert.equal(b.greeting, 'Hej Filip, Zofia i Gerwazy biegają'); assert.deepEqual(b.actions[0], { athlete_id: JA, to: 'Zofia', icon: 'Z', text: 'Hej Zofia' });
    assert.deepEqual(b.urgent.map((x) => [x.athlete_id, x.name, x.desc.slice(0, 40)]), [[DRUGI, 'Gerwazy Zieliński', 'Gerwazy ma K2_BIEG'], [JA, 'Zofia Kwiatkowska', 'Zofia Kwiatkowska zgłosił ból: kolano, n']], 'zgłoszony ból dopisuje kod; nieznany znacznik wypada');
    assert.deepEqual(b.ok_chips, []);
  }
  const r = await brief({ tryb: 'zgoda', zmien: (t) => { bol(t); t.zgody = ZGODY(DRUGI_KONTO); } }); bezOsoby(r, 'brief ze zgodą');
  assert.deepEqual(kanarki(r), ['BRIEF', 'CEL', 'CHOROBA', 'CZAT', 'KOMENTARZ', 'KOMENTARZ_TRENERA', 'LEKI', 'MOTYWACJA', 'NOTATKA', 'NOTATKA_STARTU', 'OPINIA', 'OPIS', 'PLAN_OPIS', 'POD_TRENINGIEM', 'SKROT', 'TYTUL', 'URAZ'].map((x) => 'K2_' + x));
  assert.doesNotMatch(r.wyslane[0].tekst, /\b191\b/); assert.match(r.wyslane[0].tekst, /\b192\b/);
  assert.deepEqual(r.zapytania.filter((q) => q.tabela === 'coach_athlete_notes').map((q) => q.ile), [2], 'notatki czytamy tylko o osobie ze zgodą');
});

const PLAN = { summary: '[IMIE], idziemy na [BIEG_1]', rationale: 'ok', warnings: 'uważaj', target_volume_km: 30, workouts: Array.from({ length: 7 }, (_, i) => ({ date: dzien(-1 - i), week_number: 1, workout_type: i % 2 ? 'Odpoczynek' : 'Spokojny', title: 'Bieg', description: 'Lekko, [IMIE]', target_distance_km: i % 2 ? 0 : 8, target_pace: '6:00' })) };
const pogoda = async (a) => (a.includes('get-weather') ? new Response(JSON.stringify({ ok: true, city: 'K1_MIASTO', days: [{ date: dzien(-1), temp_min: 1, temp_max: 5, label: 'chmury', precip_mm: 0, precip_pct: 0, wind_kmh: 5 }] }), { status: 200 }) : null);
const plan = (o = {}) => wywolaj('generate-training-plan', { tabele: baza((t) => { if (o.bol) t.injuries.push({ athlete_id: JA, poziom: o.bol, miejsce: 'kolano', notatka: 'K1_BOL', created_at: chwila(2), resolved_at: null }); if (o.zmien) o.zmien(t); }), tokeny: TOKENY, statusAI: o.statusAI, inne: pogoda,
  tryb: o.tryb || 'main', bledy: o.bledy, cale: o.cale, ai: o.ai || PLAN, body: { athlete_id: JA, plan_type: 'weekly', start_date: dzien(-1), coach_note: 'K9_DOPISEK', coach_attachments: ['https://atrapa.invalid/K9_ZRZUT.png'] } });

test('(5) plan bez zgody: zero kanarków, a zgłoszony ból działa jako ograniczenie bez podania powodu', async () => {
  for (const bol of [0, 1, 2]) {
    const r = await plan({ bol });
    assert.equal(r.status, 200); assert.equal(r.wyslane.length, 1); assert.deepEqual(kanarki(r), []); bezOsoby(r, 'plan'); assert.equal(r.cialo.zakres, 'bez_zdrowia');
    const t = r.wyslane[0].cialo.messages[0].content;
    assert.doesNotMatch(t, /\b191\b|ZGŁOSIŁ BÓL/); assert.equal(/OGRANICZENIE OD TRENERA/.test(t), bol > 0); assert.equal(/Objętość 60 % tego/.test(t), bol === 2); assert.match(t, /PROGNOZA POGODY/); assert.ok(t.includes(dzien(-4)), 'data startu z notatki zostaje');
    const w = r.cialo.warnings;
    assert.equal(w, bol === 0 ? 'uważaj' : bol === 1 ? 'W tym planie nie ma nowych akcentów, bo zgłosiłeś ból kolana. Wrócą, gdy oznaczysz, że minęło. uważaj'
      : 'Ten plan jest lżejszy, bo zgłosiłeś ból kolana. Wróci do normy, gdy oznaczysz, że minęło. To jest plan na czas dolegliwości, nie plan docelowy. uważaj');
    assert.equal(r.cialo.summary, 'Zofia, idziemy na K1_BIEG'); assert.equal(r.tabele.training_plans.at(-1).input_current_pb[0].race_name, 'K1_BIEG', 'w bazie zostają prawdziwe cele');
  }
  const r3 = await plan({ bol: 3 });
  assert.deepEqual([r3.status, r3.cialo.kod, r3.wyslane.length], [409, 'bol-bez-zgody', 0]); assert.match(r3.cialo.error, /Ułóż ten plan ręcznie/);
});

test('(6) plan ze zgodą: własne dane tej osoby; opisy pisane do innych zawodników, miasto i nazwisko nie wychodzą', async () => {
  const r = await plan({ tryb: 'zgoda', bol: 3, zmien: (t) => { t.zgody = ZGODY(JA_KONTO); } });
  assert.equal(r.status, 200); bezOsoby(r, 'plan ze zgodą'); assert.equal(r.cialo.zakres, 'pelny'); assert.match(r.wyslane[0].cialo.messages[0].content, /ZGŁOSIŁ BÓL — KOLANO/);
  const k = kanarki(r); assert.ok(k.every((x) => /^K[19]_/.test(x)), k.join()); for (const x of ['K1_KOMENTARZ', 'K1_NOTATKA', 'K1_CZAT', 'K1_BOL', 'K9_DOPISEK', 'K1_STREFA']) assert.ok(k.includes(x), x);
});

const OBRAZ = { images: [{ image_base64: 'AAAA', media_type: 'image/png' }] };
test('(7) zrzut i posiłek: bez zgody 403 i nic nie wychodzi; ze zgodą sam obraz, bez osoby', async () => {
  const ocr = (tryb, zgody) => wywolaj('ocr-training-screen', { tryb, tabele: baza((t) => { t.zgody = zgody || []; }), tokeny: TOKENY, token: 'zawodnik', body: OBRAZ, ai: { ok: true, distance_km: 8 } });
  const jedz = (tryb, zgody, body) => wywolaj('food-recognize', { tryb, tabele: baza((t) => { t.zgody = zgody || []; }), tokeny: TOKENY, token: 'zawodnik', body, ai: { items: [{ name: 'ryż' }] } });
  const NA_ZDJECIA = [{ konto: JA_KONTO, nr: 7, wersja: WERSJA, wycofana: null }];
  for (const f of [(t, z) => ocr(t, z), (t, z) => jedz(t, z, { mode: 'vision', image_base64: 'AAAA' }), (t, z) => jedz(t, z, { mode: 'text', text: 'ryż' })]) {
    for (const [tryb, zgody] of [['main', NA_ZDJECIA], ['zgoda', []], ['zgoda', ZGODY(JA_KONTO)]]) { const r = await f(tryb, zgody); assert.deepEqual([r.status, r.cialo.error, r.wyslane.length], [403, 'brak_zgody', 0]); }
    const r = await f('zgoda', NA_ZDJECIA); assert.deepEqual([r.status, r.wyslane.length], [200, 1]); assert.doesNotMatch(r.wyslane[0].tekst, /[0-9a-f]{8}-0000|Kwiatkowsk/);
  }
});

test('(8) przepis: model dostaje wielkość posiłku zaokrągloną do 50 kcal i nastawienie, bez celu diety, białka i nadchodzącego treningu', async () => {
  const r = await wywolaj('generate-recipe', { tabele: baza(), tokeny: TOKENY, token: 'zawodnik', ai: { ok: false, reason: 'x' }, body: { context: { remaining_kcal: 637, remaining_protein_g: 43, goal: 'surplus', bias_tag: 'zbalansowane', upcoming_training: { type: 'K1_TRENING', distance_km: 21, date: '2026-12-25' } } } });
  assert.equal(r.wyslane.length, 1); const t = r.wyslane[0].cialo.messages[0].content;
  assert.match(t, /^Wygeneruj JEDEN przepis ~650 kcal, nastawienie: zbalansowane\./); assert.doesNotMatch(t, /637|43 g|surplus|nadwyżk|K1_TRENING|21 km/i);
});

test('(10) ostatnie sito: gdy baza odda więcej, niż prosiliśmy, dane o zdrowiu bez zgody zatrzymują całe żądanie', async () => {
  for (const f of [raport, plan]) { const r = await f({ cale: true }); assert.deepEqual([r.status, r.wyslane.length], [500, 0]); assert.match(r.cialo.error, /^zdrowie-bez-zgody:/); }
  const b = await brief({ cale: true }); assert.equal(b.status, 200); assert.deepEqual(kanarki(b), [], 'brief składa dane osoby bez zgody z listy pól, więc nadmiar z bazy nie ma którędy wyjść'); bezOsoby(b, 'brief');
  assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname, '../supabase/functions/generate-coach-brief/index.ts'), 'utf8'), /\n      wymagajBezZdrowia\(dane\);\n      return dane;/);
});

test('(9) nie da się odczytać zgody = 503 i nic nie wychodzi', async () => {
  const bledy = { zgody: 'awaria' }, tab = { tabele: baza(), tokeny: TOKENY, tryb: 'zgoda', bledy, ai: 'x' };
  for (const r of [await raport({ tryb: 'zgoda', bledy }), await brief({ tryb: 'zgoda', bledy }), await plan({ tryb: 'zgoda', bledy }), await wywolaj('ocr-training-screen', { ...tab, token: 'zawodnik', body: OBRAZ }), await wywolaj('food-recognize', { ...tab, token: 'zawodnik', body: { mode: 'text', text: 'ryż' } })]) {
    assert.deepEqual([r.status, r.wyslane.length], [503, 0]);
  }
});

test('(11) logi przy błędach: zła odpowiedź modelu, błąd dostawcy i błąd bazy zostawiają kod i długość, bez treści', async () => {
  const TRESC = 'Zofia Kwiatkowska ma tętno 191, K1_KOMENTARZ', zgoda = (t) => { t.zgody = [...ZGODY(JA_KONTO, DRUGI_KONTO), { konto: JA_KONTO, nr: 7, wersja: WERSJA, wycofana: null }]; };
  const BLAD = { type: 'error', error: { type: 'invalid_request_error', message: 'messages.0: ' + TRESC } }, wspolne = { tryb: 'zgoda', tokeny: TOKENY };
  const wolania = {
    raport: (o) => raport({ tryb: 'zgoda', zmien: zgoda, ...o }), brief: (o) => brief({ tryb: 'zgoda', zmien: zgoda, ...o }), plan: (o) => plan({ tryb: 'zgoda', zmien: zgoda, ...o }),
    zrzut: (o) => wywolaj('ocr-training-screen', { ...wspolne, tabele: baza(zgoda), token: 'zawodnik', body: OBRAZ, ...o }), posilek: (o) => wywolaj('food-recognize', { ...wspolne, tabele: baza(zgoda), token: 'zawodnik', body: { mode: 'text', text: 'ryż' }, ...o }),
    przepis: (o) => wywolaj('generate-recipe', { ...wspolne, tabele: baza(zgoda), token: 'zawodnik', body: { context: { remaining_kcal: 600 } }, ...o }),
  };
  const wpisy = {};
  for (const [nazwa, wolaj] of Object.entries(wolania)) {
    for (const ai of [TRESC, '{"summary": "' + TRESC, '{ ' + TRESC + ' } }']) { const r = await wolaj({ ai }); if (nazwa !== 'raport') assert.ok(r.dziennik.some((l) => /znaków|length/.test(l)), nazwa + ': zła odpowiedź bez śladu w logu'); }
    const r = await wolaj({ ai: BLAD, statusAI: 400 }); wpisy[nazwa] = r.dziennik.filter((l) => /invalid_request_error/.test(l)).length;
    assert.doesNotMatch(JSON.stringify(r.cialo), /Kwiatkowsk|K1_/, nazwa + ': treść błędu dostawcy w odpowiedzi');
    const zerwane = await wolaj({ ai: Object.assign(new Error('połączenie zerwane: "' + TRESC + '"'), { details: TRESC }) });
    assert.ok(zerwane.status >= 500 && zerwane.dziennik.some((l) => /połączenie zerwane: \[…\]/.test(l)), nazwa + ': wyjątek bez śladu w logu'); assert.doesNotMatch(JSON.stringify(zerwane.cialo), /Kwiatkowsk|K1_/, nazwa + ': treść wyjątku w odpowiedzi');
    for (const tabela of ['training_logs', 'training_plans', 'ai_reports', 'daily_briefs', 'ai_cache', 'recipes', 'injuries']) await wolaj({ bledy: { [tabela]: 'invalid input syntax: "' + TRESC + '"' }, ai: TRESC });
  }
  assert.deepEqual(wpisy, { raport: 1, brief: 1, plan: 1, zrzut: 1, posilek: 2, przepis: 1 }, 'rodzaj błędu zostaje w logu, żeby było z czego szukać przyczyny');
});

test('(12) opis błędu do logu: swój komunikat zostaje, cytaty wartości i treść parsera odpadają', async () => {
  const { opisBledu, rodzajBleduAI, BladBramy } = await import('../supabase/functions/_shared/ai-brama.mjs');
  assert.equal(opisBledu(new Error('Brak planu')), 'Brak planu'); assert.equal(opisBledu(new BladBramy('zgody-baza')), 'zgody-baza');
  assert.equal(opisBledu(new Error('invalid input syntax for type integer: "191 Zofia"')), 'invalid input syntax for type integer: […]');
  let zly; try { JSON.parse('Zofia'); } catch (e) { zly = e; }
  assert.equal(opisBledu(zly), 'SyntaxError', 'parser JSON cytuje początek tekstu');
  assert.equal(opisBledu({ code: '23514', message: 'x', details: 'Failing row contains (Zofia, 191)' }), '23514');
  assert.deepEqual([null, undefined, {}, 'tekst Zofii'].map(opisBledu), ['nieznany', 'nieznany', 'nieznany', 'nieznany']); assert.ok(opisBledu(new Error('a'.repeat(999))).length <= 160);
  assert.deepEqual(['{"error":{"type":"overloaded_error","message":"Zofia"}}', '{"error":{"type":"Zofia 191"}}', 'Zofia', ''].map(rodzajBleduAI), ['overloaded_error', 'nieznany', 'nieznany', 'nieznany']);
});
