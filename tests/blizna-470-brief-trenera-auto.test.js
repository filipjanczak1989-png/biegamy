// Blizna #470 (2.12.2026) — brief trenera generuje się sam przy pierwszym otwarciu panelu danego dnia.
//
//   Brief trenera powstawał tylko po dotknięciu przycisku. Od 15.08 nikt go nie dotknął, więc zdanie o zmianach w planie (blizna-457)
//   nie miało jak dotrzeć do trenera. Decyzja Filipa 2.12: brief generuje się sam, gdy trener pierwszy raz danego dnia otworzy panel;
//   dzień liczony w czasie polskim (wcześniej UTC: brief z 0:30 dostawał wczorajszą datę, a panel do 1:00 szukał wczorajszego);
//   dwa otwarcia naraz (dwie karty, telefon i komputer) nie mogą wywołać modelu dwa razy.
//   Zamek: wiersz-znacznik w daily_briefs; unikalność (coach_id, brief_date) w bazie sprawia, że zajmuje go dokładnie jedno żądanie.
//   Operacje na tabeli stoją w index.ts funkcji, obok klienta serwera (blizna-50: tabela bez polityki zapisu dla zalogowanych; pierwsza
//   wersja trzymała je w module wspólnym z klientem „z zewnątrz” i CI słusznie ją zatrzymało). Moduł wspólny ma samą logikę zamka.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const M = () => import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/brief-dnia.mjs')).href);
const EF = czytaj('supabase/functions/generate-coach-brief/index.ts'), TRENER = czytaj('trener.html'), SKRYPT = czytaj('js/brief-dnia.js');
const goly = (x) => JSON.parse(JSON.stringify(x));
const TRENER_ID = '22222222-3333-4444-8555-666666666666';
/** PRAWDZIWE operacje zamka z funkcji (briefBaza z index.ts, po zdjęciu adnotacji typów), puszczane na atrapie tabeli. */
function operacje(admin, coachId, dzien) {
  const a = EF.indexOf('function briefBaza(admin: any, coachId: string, dzien: string) {'), b = EF.indexOf('\n}\n', a);
  assert.ok(a > 0 && b > a, 'briefBaza w index.ts');
  const js = EF.slice(a, b + 2).replace(/: (any|string)\b/g, '');
  return vm.runInNewContext('(' + js + ')', { MODEL_W_TOKU: 'w_toku' })(admin, coachId, dzien);
}
function panel(fetchFn) { const w = { fetch: fetchFn }; vm.runInNewContext(SKRYPT, { window: w, Intl, Date, Promise, JSON, String }); return w.BM_BRIEF; }

/** Atrapa tabeli daily_briefs z prawdziwą regułą bazy: jeden wiersz na (coach_id, brief_date). Każda operacja kończy się w osobnym takcie. */
function baza(wiersze = []) {
  const t = wiersze.map((x) => Object.assign({}, x)), dziennik = [];
  const pasuje = (w, f) => f.every(([k, v]) => w[k] === v);
  const admin = { from(nazwa) { assert.equal(nazwa, 'daily_briefs'); dziennik.push('from');
    return {
      insert(w) { return Promise.resolve().then(() => { dziennik.push('insert'); if (t.some((x) => x.coach_id === w.coach_id && x.brief_date === w.brief_date)) return { error: { code: '23505' } }; t.push(Object.assign({}, w)); return { error: null }; }); },
      select() { const f = []; const l = { eq(k, v) { f.push([k, v]); return l; }, maybeSingle() { return Promise.resolve().then(() => { const w = t.find((x) => pasuje(x, f)); return { data: w ? goly(w) : null, error: null }; }); } }; return l; },
      update(zm) { const f = []; const l = { eq(k, v) { f.push([k, v]); return l; }, select() { return Promise.resolve().then(() => { const tr = t.filter((x) => pasuje(x, f)); tr.forEach((x) => Object.assign(x, zm)); dziennik.push('update:' + tr.length); return { data: tr.map((x) => ({ brief_date: x.brief_date })), error: null }; }); } }; return l; },
      delete() { const f = []; const l = { eq(k, v) { f.push([k, v]); return l; }, then(a, b) { return Promise.resolve().then(() => { for (let i = t.length - 1; i >= 0; i--) if (pasuje(t[i], f)) t.splice(i, 1); dziennik.push('delete'); return { error: null }; }).then(a, b); } }; return l; },
    }; } };
  return { admin, t, dziennik };
}

test('(1) dzień briefu w czasie polskim, tak samo w funkcji i w panelu: po północy w Polsce jest już nowy dzień', async () => {
  const { dzienWarszawa } = await M(), B = panel();
  for (const [chwila, dzien] of [['2026-12-01T22:59:59Z', '2026-12-01'], ['2026-12-01T23:00:00Z', '2026-12-02'], ['2026-12-02T00:30:00Z', '2026-12-02'], ['2026-06-30T21:59:59Z', '2026-06-30'], ['2026-06-30T22:00:00Z', '2026-07-01'],
    ['2026-03-29T00:59:59Z', '2026-03-29'], ['2026-10-24T22:30:00Z', '2026-10-25'], ['2026-12-31T23:00:00Z', '2027-01-01'], ['2026-07-15T10:00:00Z', '2026-07-15']]) {
    assert.equal(dzienWarszawa(new Date(chwila)), dzien, 'funkcja: ' + chwila); assert.equal(B.dzien(new Date(chwila)), dzien, 'panel: ' + chwila);
  }
  assert.match(dzienWarszawa(), /^\d{4}-\d{2}-\d{2}$/); assert.equal(B.dzien(), dzienWarszawa());
});

test('(2) zamek: dwa żądania naraz zajmują dzień dokładnie raz; gotowy brief wraca bez generowania; porzucony znacznik przejmuje jedno żądanie', async () => {
  const { zajmijBrief, zwolnijBrief, W_TOKU_MS, MODEL_W_TOKU } = await M();
  const TERAZ = Date.parse('2026-12-02T07:00:00Z'), DZIEN = '2026-12-02';
  const a = baza();
  const [r1, r2, r3] = await Promise.all([zajmijBrief(operacje(a.admin, TRENER_ID, DZIEN), TERAZ), zajmijBrief(operacje(a.admin, TRENER_ID, DZIEN), TERAZ + 5), zajmijBrief(operacje(a.admin, TRENER_ID, DZIEN), TERAZ + 9)]);
  assert.deepEqual([r1.stan, r2.stan, r3.stan].sort(), ['w_toku', 'w_toku', 'zajety'], 'trzy otwarcia naraz: jedno generuje, dwa czekają');
  assert.equal(a.t.length, 1); assert.deepEqual(goly(a.t[0].content_json), { w_toku: true }); assert.equal(a.t[0].model_used, MODEL_W_TOKU); assert.equal(a.t[0].brief_date, DZIEN); assert.equal(a.t[0].coach_id, TRENER_ID);
  /* inny trener i inny dzień mają własne zamki */
  assert.equal((await zajmijBrief(operacje(a.admin, '99999999-3333-4444-8555-666666666666', DZIEN), TERAZ)).stan, 'zajety'); assert.equal((await zajmijBrief(operacje(a.admin, TRENER_ID, '2026-12-03'), TERAZ)).stan, 'zajety');
  /* gotowy brief: oddany, bez zajmowania */
  const BRIEF = { greeting: 'Dzień dobry', urgent: [] };
  const g = baza([{ coach_id: TRENER_ID, brief_date: DZIEN, content_json: BRIEF, generated_at: '2026-12-02T06:00:00.000Z', model_used: 'model' }]);
  assert.deepEqual(goly(await zajmijBrief(operacje(g.admin, TRENER_ID, DZIEN), TERAZ)), { stan: 'gotowy', brief: BRIEF, generated_at: '2026-12-02T06:00:00.000Z' }); assert.deepEqual(g.t[0].content_json, BRIEF, 'gotowy brief nietknięty');
  /* świeży znacznik: w toku; tuż przed 3 minutami dalej w toku */
  const znacznik = (ileTemu) => [{ coach_id: TRENER_ID, brief_date: DZIEN, content_json: { w_toku: true }, generated_at: new Date(TERAZ - ileTemu).toISOString(), model_used: MODEL_W_TOKU }];
  assert.equal(W_TOKU_MS, 180000);
  for (const ms of [0, 60000, W_TOKU_MS - 1]) assert.equal((await zajmijBrief(operacje(baza(znacznik(ms)).admin, TRENER_ID, DZIEN), TERAZ)).stan, 'w_toku', 'znacznik sprzed ' + ms + ' ms');
  /* porzucony znacznik (funkcja padła): przejmuje go dokładnie jedno z dwóch żądań naraz */
  const p = baza(znacznik(W_TOKU_MS + 1000));
  const [p1, p2] = await Promise.all([zajmijBrief(operacje(p.admin, TRENER_ID, DZIEN), TERAZ), zajmijBrief(operacje(p.admin, TRENER_ID, DZIEN), TERAZ + 3)]);
  assert.deepEqual([p1.stan, p2.stan].sort(), ['w_toku', 'zajety']); assert.equal(p.t.length, 1);
  /* błąd bazy inny niż „już jest”: nie generujemy na ślepo */
  const zla = { from: () => ({ insert: () => Promise.resolve({ error: { code: '42501' } }) }) };
  assert.equal((await zajmijBrief(operacje(zla, TRENER_ID, DZIEN), TERAZ)).stan, 'blad'); assert.equal((await zajmijBrief(operacje({ from() { throw new Error('x'); } }, TRENER_ID, DZIEN), TERAZ)).stan, 'blad');
  /* zwolnienie kasuje tylko znacznik */
  const z = baza(znacznik(1000)); await zwolnijBrief(operacje(z.admin, TRENER_ID, DZIEN)); assert.equal(z.t.length, 0);
  await zwolnijBrief(operacje(g.admin, TRENER_ID, DZIEN)); assert.equal(g.t.length, 1, 'gotowy brief zostaje'); await zwolnijBrief(operacje({ from() { throw new Error('x'); } }, TRENER_ID, DZIEN));
});

test('(3) panel: jedno żądanie naraz z tej karty, treść auto: true, rozpoznanie „gotowy”, „w toku” i błędu', async () => {
  const zadania = []; let odp = { status: 200, json: { success: true, brief: { greeting: 'x' }, generated_at: '2026-12-02T06:00:00Z' } }, zwolnij;
  const fetchFn = (adres, op) => { zadania.push([adres, op]); return new Promise((ok) => { zwolnij = () => ok({ ok: odp.status >= 200 && odp.status < 300, json: () => (odp.json === 'zle' ? Promise.reject(new Error('x')) : Promise.resolve(odp.json)) }); }); };
  const B = panel(fetchFn), o = { adres: 'https://x/functions/v1/generate-coach-brief', token: 'tok', klucz: 'klucz' };
  const p1 = B.auto(o), p2 = B.auto(o);
  assert.deepEqual(goly(await p2), { stan: 'w_toku' }, 'drugie wywołanie w tej samej karcie nie wysyła żądania');
  await new Promise((ok) => setImmediate(ok)); assert.equal(zadania.length, 1);
  assert.equal(zadania[0][0], o.adres); assert.equal(zadania[0][1].method, 'POST'); assert.deepEqual(JSON.parse(zadania[0][1].body), { auto: true });
  assert.equal(zadania[0][1].headers.Authorization, 'Bearer tok'); assert.equal(zadania[0][1].headers.apikey, 'klucz');
  zwolnij(); assert.deepEqual(goly(await p1), { stan: 'gotowy', brief: { greeting: 'x' }, generated_at: '2026-12-02T06:00:00Z' });
  for (const [o2, stan] of [[{ status: 200, json: { success: false, w_toku: true } }, 'w_toku'], [{ status: 200, json: { success: false, error: 'parse_error' } }, 'blad'], [{ status: 500, json: { error: 'x' } }, 'blad'],
    [{ status: 200, json: 'zle' }, 'blad'], [{ status: 200, json: { success: true, brief: { w_toku: true } } }, 'blad'], [{ status: 200, json: { success: true } }, 'blad'], [{ status: 403, json: { error: 'Nie jesteś trenerem' } }, 'blad'], [{ status: 500, json: { success: true, brief: { greeting: 'x' } } }, 'blad']]) {
    odp = o2; const p = B.auto(o); await new Promise((ok) => setImmediate(ok)); zwolnij(); assert.equal((await p).stan, stan, JSON.stringify(o2));
  }
  const siec = panel(() => Promise.reject(new Error('sieć'))); assert.deepEqual(goly(await siec.auto(o)), { stan: 'blad' }); assert.deepEqual(goly(await siec.auto(o)), { stan: 'blad' }, 'po błędzie kolejna próba jest możliwa');
  assert.deepEqual([B.CZEKAJ_MS, B.PROB], [6000, 30]);
  assert.doesNotMatch(SKRYPT, /localStorage|sessionStorage/, 'o tym, czy brief jest, decyduje baza, nie pamięć przeglądarki');
});

test('(4) funkcja: zamek tylko dla żądań samoczynnych, przed zebraniem danych i przed modelem; każda porażka zwalnia dzień; data polska przy zapisie', () => {
  const gdzie = (s) => { const i = EF.indexOf(s); assert.ok(i >= 0, 'brak: ' + s); return i; };
  const zamek = gdzie('if (body && body.auto === true) {');
  assert.ok(gdzie('return jsonResp({ error: "Nie jesteś trenerem" }, 403);') < zamek, 'najpierw sprawdzenie, że to trener');
  assert.ok(zamek < gdzie('const context = await collectCoachContext(admin, coach.id);') && zamek < gdzie('await callClaude(coach, context);'), 'zamek przed zebraniem danych i przed modelem');
  const g = EF.slice(zamek, gdzie('console.log(`[Klaudiusz] Generuję brief dla trenera`);'));
  assert.match(g, /const db = briefBaza\(admin, coach\.id, dzien\);\n\s*const z = await zajmijBrief\(db\);/);
  assert.match(g, /if \(z\.stan === "gotowy"\) return jsonResp\(\{ success: true, brief: z\.brief, generated_at: z\.generated_at, z_bazy: true \}\);/);
  assert.match(g, /if \(z\.stan === "w_toku"\) return jsonResp\(\{ success: false, w_toku: true \}\);/);
  assert.match(g, /if \(z\.stan !== "zajety"\) return jsonResp\(\{ success: false, error: "blokada" \}\);/);
  assert.match(g, /error: "blokada" \}\);\n\s*zajetyPrzez = db;\n\s*\}/, 'zajęty dzień jest zapamiętany, żeby dało się go zwolnić');
  /* blizna-50: każda operacja na daily_briefs stoi w index.ts i idzie klientem admin utworzonym w tym pliku kluczem serwera; moduł wspólny nie dotyka bazy */
  const wspolny = czytaj('supabase/functions/_shared/brief-dnia.mjs');
  assert.doesNotMatch(wspolny.split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join('\n'), /\.from\(|createClient|daily_briefs/, 'moduł wspólny bez dostępu do bazy');
  assert.match(EF, /const admin = createClient\(SUPABASE_URL, SERVICE_ROLE_KEY\);/);
  const bz = EF.slice(EF.indexOf('function briefBaza('), EF.indexOf('async function saveBrief('));
  assert.equal(bz.split('admin.from("daily_briefs")').length - 1, 4, 'cztery operacje, wszystkie klientem admin'); assert.equal(bz.split('.from(').length - 1, 4);
  assert.match(bz, /przejmij: [^\n]*\.eq\("model_used", MODEL_W_TOKU\)\.eq\("generated_at", staraChwila\)\.select\("brief_date"\)/, 'przejęcie tylko znacznika z dokładnie tą starą chwilą');
  assert.match(bz, /zwolnij: [^\n]*\.delete\(\)\.eq\("coach_id", coachId\)\.eq\("brief_date", dzien\)\.eq\("model_used", MODEL_W_TOKU\)/, 'zwolnienie kasuje tylko znacznik tego trenera i dnia');
  for (const op of ['wstaw', 'czytaj', 'przejmij', 'zwolnij']) assert.match(bz, new RegExp(op + ': [^\\n]*coachId[^\\n]*dzien|' + op + ': [^\\n]*coach_id: coachId, brief_date: dzien'), op + ': zawężone do trenera i dnia');
  assert.equal(EF.split('zajmijBrief(').length - 1, 1, 'ręczne „↻” (bez auto) nie przechodzi przez zamek i generuje zawsze');
  assert.match(EF, /const dzien = dzienWarszawa\(\);/); assert.equal(EF.split('zwolnijBrief(').length - 1, 2, 'zwolnienie po złej odpowiedzi modelu i po wyjątku');
  assert.match(EF, /if \(!brief\) \{\n\s*if \(zajetyPrzez\) await zwolnijBrief\(/); assert.match(EF, /console\.error\("\[Klaudiusz\] Błąd:", opisBledu\(e\)\);\n\s*if \(zajetyPrzez\) await zwolnijBrief\(/);
  const zapis = EF.slice(gdzie('async function saveBrief('), gdzie('if (error) throw new Error(`Zapis briefa nieudany'));
  assert.match(zapis, /tokens_out: number, dzien: string\) \{\n\s*const today = dzien;/); assert.doesNotMatch(zapis, /toISOString\(\)\.slice\(0, 10\)/, 'data briefu nie z UTC');
  assert.match(zapis, /onConflict: "coach_id,brief_date"/, 'zapis nadpisuje znacznik gotowym briefem');
  assert.equal(EF.split('await saveBrief(').length - 1, 2); assert.equal(EF.split(', dzien);').length - 1 >= 2, true, 'oba zapisy z dniem żądania');
  assert.doesNotMatch(EF, /Generuję brief dla trenera: \$\{coach\.full_name\}/, 'imienia trenera nie ma w logu');
});

test('(5) panel trenera: brak briefu na dziś = generowanie bez przycisku; znacznik = czekanie z limitem; przycisk i „↻” zostają jako wyjście awaryjne', () => {
  assert.ok(TRENER.indexOf('<script src="js/brief-dnia.js"></script>') > 0 && TRENER.indexOf('<script src="js/brief-dnia.js"></script>') < TRENER.indexOf('async function kbLoad(){'));
  const kbLoad = TRENER.slice(TRENER.indexOf('async function kbLoad(){'), TRENER.indexOf('/* ── blizna-470: samoczynny brief ──'));
  assert.match(kbLoad, /const today = window\.BM_BRIEF\.dzien\(\);/); assert.doesNotMatch(kbLoad, /toISOString\(\)\.slice\(0,10\)/);
  assert.match(kbLoad, /if \(data && !window\.BM_BRIEF\.toZnacznik\(data\.content_json\)\) \{\n\s*_kbProby = 0;\n\s*kbRender\(data\.content_json, data\.generated_at\);\n\s*\} else if \(data\) \{\n\s*kbCzekaj\(\);\n\s*\} else \{\n\s*kbAuto\(\);\n\s*\}/);
  const auto = TRENER.slice(TRENER.indexOf('/* ── blizna-470: samoczynny brief ──'), TRENER.indexOf('function kbRenderEmpty(msg, showButton){'));
  assert.match(auto, /if \(_kbProby >= window\.BM_BRIEF\.PROB\) \{ _kbProby = 0; kbRenderEmpty\('Brief na dziś jeszcze nie został wygenerowany\.', true\); return; \}/, 'czekanie ma koniec');
  assert.match(auto, /setTimeout\(kbLoad, window\.BM_BRIEF\.CZEKAJ_MS\);/);
  assert.match(auto, /wynik = await window\.BM_BRIEF\.auto\(\{ adres: `\$\{window\.SB_FN_URL\}\/generate-coach-brief`, token: session\.access_token, klucz: window\.SB_KEY \}\);/);
  assert.match(auto, /if \(wynik\.stan === 'gotowy'\) \{ _kbProby = 0; kbRender\(wynik\.brief, wynik\.generated_at\); \}\n\s*else if \(wynik\.stan === 'w_toku'\) kbCzekaj\(\);\n\s*else kbRenderEmpty\('Brief na dziś jeszcze nie został wygenerowany\.', true\);/);
  assert.match(TRENER, /onclick="kbGenerate\(\)"><span class="ik ik-blyskawica" aria-hidden="true"><\/span> Wygeneruj brief<\/button>/); assert.match(TRENER, /onclick="kbGenerate\(true\)" title="Wygeneruj ponownie"/);
  const reczne = TRENER.slice(TRENER.indexOf('window.kbGenerate = async function(force){'), TRENER.indexOf("kbToast('✓ Brief gotowy');"));
  assert.match(reczne, /body: JSON\.stringify\(\{\}\),/, 'ręczne generowanie bez auto: zawsze liczy od nowa');
  assert.match(TRENER, /\.or\('model_used\.is\.null,model_used\.neq\.w_toku'\)/, 'archiwum bez znacznika');
});
