/* BLIZNA 613 (15.12.2026): dziennik kosztów modeli (ai_usage_log) gubił zapisy po cichu.
   Produkcja przyjmowała tylko tryby vision, text i recipe, a brief trenera zapisywał coach_brief (bez konta)
   i plan zapisywał plan z kolumnami, których nie było. Nikt nie czytał błędu zapisu: klient Supabase nie rzuca
   wyjątku, tylko oddaje pole error. Raport zawodnika (najdroższy model) nie zapisywał kosztu wcale.
   Naprawa: migracja 20261277 (wszystkie tryby z kodu, kolumny model i rodzaj), wspólny kształt wiersza
   w _shared/zuzycie.mjs, błąd zapisu zawsze w console.error, zapis kosztu raportu.
   Ten test pilnuje przede wszystkim, żeby lista trybów w kodzie i w bazie nie rozeszły się drugi raz. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const FUNKCJE = path.join(KORZEN, 'supabase', 'functions');
const MIG = czytaj('supabase/migrations/20261277_ai_usage_log_tryby.sql');
const WYC = czytaj('supabase/migrations/20261277_WYCOFANIE_ai_usage_log_tryby.sql');
const TEST_SQL = czytaj('tools/ai-usage-tryby-test.sql');
const WYC_SQL = czytaj('tools/ai-usage-tryby-wycofanie-test.sql');
const TEST_SH = czytaj('tools/ai-usage-tryby-test.sh');
const MODUL = czytaj('supabase/functions/_shared/zuzycie.mjs');
const BRIEF = czytaj('supabase/functions/generate-coach-brief/index.ts');
const PRZEPIS = czytaj('supabase/functions/generate-recipe/index.ts');
const JEDZENIE = czytaj('supabase/functions/food-recognize/index.ts');
const RAPORT = czytaj('supabase/functions/generate-athlete-report/index.ts');
const PLAN = czytaj('supabase/functions/generate-training-plan/index.ts');
const STARE = ['vision', 'text', 'recipe'];
const WSZYSTKIE = ['vision', 'text', 'recipe', 'plan', 'coach_brief', 'report', 'czeslaw'];
/* Od blizny 630 doszedł tryb testera Czesława (migracja 20261279, pilnuje test blizna-630); migracja 20261277 zostaje ze swoją listą. */
const PO_630 = WSZYSTKIE.concat(['czeslaw_tester']);

let Z, ZP;
test.before(async () => {
  Z = await import(pathToFileURL(path.join(FUNKCJE, '_shared', 'zuzycie.mjs')).href);
  ZP = await import(pathToFileURL(path.join(FUNKCJE, '_shared', 'zuzycie-planu.mjs')).href);
});

function plikiFunkcji(dir, wynik) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) plikiFunkcji(p, wynik);
    else if (/\.(ts|mjs|js)$/.test(e.name)) wynik.push(p);
  }
  return wynik;
}
const bezKomentarzy = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
const trybyZTablicy = (tekst) => (tekst.match(/'([a-z_]+)'(?:::text)?/g) || []).map((x) => x.replace(/'|::text/g, ''));

test('(1) lista trybów: kod, ograniczenie w migracji, sprawdzenie w migracji i test SQL mówią to samo', () => {
  assert.deepStrictEqual(Array.from(Z.TRYBY), PO_630);
  const check = /add constraint ai_usage_log_mode_check\s+check \(mode = any \(array\[([^\]]+)\]\)\);/.exec(MIG);
  assert.ok(check, 'ograniczenie trybów w migracji');
  assert.deepStrictEqual(trybyZTablicy(check[1]), WSZYSTKIE);
  const petla = /foreach t in array array\[([^\]]+)\] loop/.exec(MIG);
  assert.ok(petla, 'migracja sprawdza po sobie każdy tryb');
  assert.deepStrictEqual(trybyZTablicy(petla[1]), WSZYSTKIE);
  const wTescie = /tryby text\[\] := array\[([^\]]+)\];/.exec(TEST_SQL);
  assert.deepStrictEqual(trybyZTablicy(wTescie[1]), WSZYSTKIE);
  assert.match(TEST_SQL, /foreach v in array tryby loop/);
  assert.match(TEST_SQL, /FAIL 2a: tryb % nie przechodzi/);
  assert.match(TEST_SQL, /FAIL 3: nieznany tryb/);
  assert.match(MODUL, /const TRYBY = \[/);
});

test('(2) każdy tryb zapisywany w kodzie funkcji należy do listy (nowy tryb bez migracji = czerwony test)', () => {
  const znalezione = new Set();
  const zrodla = [];
  for (const p of plikiFunkcji(FUNKCJE, [])) {
    const s = bezKomentarzy(fs.readFileSync(p, 'utf8'));
    if (!/ai_usage_log|wierszZuzycia/.test(s)) continue;
    zrodla.push(path.relative(FUNKCJE, p).replace(/\\/g, '/'));
    for (const m of s.matchAll(/\bmode:\s*["']([a-z_]+)["']/g)) znalezione.add(m[1]);
  }
  /* 624: analiza treningu Czesława (osobna funkcja czeslaw-analiza, tryby czeslaw i czeslaw_tester jak rozmowa, bez nowego trybu). */
  assert.deepStrictEqual(zrodla.sort(), ['_shared/czeslaw-analiza.mjs', '_shared/czeslaw-mozg.mjs', '_shared/zuzycie-planu.mjs', '_shared/zuzycie.mjs', 'czeslaw-analiza/index.ts', 'czeslaw/index.ts', 'food-recognize/index.ts', 'generate-athlete-report/index.ts',
    'generate-coach-brief/index.ts', 'generate-recipe/index.ts', 'generate-training-plan/index.ts'], 'nowe miejsce zapisu kosztu trzeba dopisać do tego testu i do listy wdrożeń');
  for (const t of znalezione) assert.ok(PO_630.includes(t), 'tryb „' + t + '” zapisywany w kodzie nie jest w ograniczeniu bazy');
  for (const t of ['recipe', 'coach_brief', 'report', 'plan', 'czeslaw']) assert.ok(znalezione.has(t), 'tryb ' + t + ' jest zapisywany');
  assert.match(JEDZENIE, /if \(mode !== "vision" && mode !== "text"\) \{/, 'food-recognize przyjmuje tylko vision i text, zanim zapisze tryb ze zmiennej');
  assert.strictEqual(ZP.wierszZuzyciaPlanu({ userId: 'u', model: 'm', rodzaj: 'weekly', usage: { input_tokens: 1, output_tokens: 1 } }).mode, 'plan');
  assert.deepStrictEqual(Array.from(Z.RODZAJE), Array.from(ZP.RODZAJE_PLANU), 'rodzaje planu w obu modułach');
  assert.match(MIG, /check \(rodzaj is null or rodzaj = any \(array\['weekly'::text, 'micro'::text, 'meso'::text, 'macro'::text\]\)\);/);
});

test('(3) każdy zapis do dziennika czyta błąd i wypisuje go przez console.error; żadnego połykania', () => {
  let zapisow = 0;
  for (const p of plikiFunkcji(FUNKCJE, [])) {
    const nazwa = path.relative(FUNKCJE, p).replace(/\\/g, '/');
    const s = bezKomentarzy(fs.readFileSync(p, 'utf8'));
    const linie = s.split('\n');
    linie.forEach((l, i) => {
      if (!/\.from\(["']ai_usage_log["']\)/.test(l) && !/["']ai_usage_log["']\)\s*$/.test(l)) return;
      const okno = linie.slice(i, i + 3).join('\n');
      if (!/\.insert\(/.test(okno)) return;   // odczyt limitu, nie zapis
      zapisow++;
      assert.match(l, /const \{ error: eZuz \} = await \w+\.from\("ai_usage_log"\)\.insert\(wiersz\);/, nazwa + ': zapis musi odebrać pole error: ' + l.trim());
      assert.match(linie[i + 1], /^\s*if \(eZuz\) console\.error\(/, nazwa + ': błąd zapisu musi trafić do console.error w następnej linii');
    });
    assert.ok(!/usage log skip|console\.warn\("usage log/.test(s), nazwa + ': stare ciche ostrzeżenie');
    assert.ok(!/ai_usage_log"\)\.insert\([^)]*\);?\s*\}\s*catch\s*\(_\)\s*\{\s*\}/.test(s), nazwa + ': zapis w pustym catch');
  }
  assert.strictEqual(zapisow, 7, 'siedem miejsc zapisu: jedzenie, przepis, brief, raport, plan, Czesław (blizna 614), analiza Czesława (blizna 624)');
  for (const [n, s] of [['generate-coach-brief', BRIEF], ['generate-recipe', PRZEPIS], ['food-recognize', JEDZENIE], ['generate-athlete-report', RAPORT]]) {
    assert.match(s, /import \{ wierszZuzycia, opisBleduZuzycia \} from "\.\.\/_shared\/zuzycie\.mjs";/, n + ' importuje wspólny moduł');
    assert.strictEqual((s.match(new RegExp('console\\.error\\(opisBleduZuzycia\\("' + n + '", eZuz\\)\\)', 'g')) || []).length, 1, n + ': błąd z bazy');
    assert.strictEqual((s.match(new RegExp('catch \\(eZ\\) \\{ console\\.error\\(opisBleduZuzycia\\("' + n + '", eZ\\)\\); \\}', 'g')) || []).length, 1, n + ': wyjątek');
  }
  assert.match(PLAN, /if \(eZuz\) console\.error\("\[generate-training-plan\] zapis zużycia nieudany:", eZuz\.code \|\| eZuz\.message\);/, 'plan (604) bez zmian');
});

test('(4) wiersz: zamknięta lista pól, konto wymagane, nieznany tryb = brak wiersza', () => {
  const w = Z.wierszZuzycia({ userId: 'u1', mode: 'report', model: 'claude-sonnet-4-6', usage: { input_tokens: 9000, output_tokens: 3000 }, tresc: 'tajne', prompt: 'x', athlete: { imie: 'A' } });
  assert.deepStrictEqual(w, { athlete_id: 'u1', mode: 'report', cache_hit: false, tokens_in: 9000, tokens_out: 3000, model: 'claude-sonnet-4-6', rodzaj: null });
  assert.strictEqual(Z.wierszZuzycia({ mode: 'report', usage: {} }), null, 'bez konta');
  assert.strictEqual(Z.wierszZuzycia({ userId: '', mode: 'report' }), null);
  assert.strictEqual(Z.wierszZuzycia({ userId: 123, mode: 'report' }), null, 'konto musi być napisem');
  assert.strictEqual(Z.wierszZuzycia({ userId: 'u1', mode: 'raport' }), null, 'nieznany tryb');
  assert.strictEqual(Z.wierszZuzycia({ userId: 'u1' }), null);
  assert.strictEqual(Z.wierszZuzycia(), null);
  for (const t of WSZYSTKIE) assert.strictEqual(Z.wierszZuzycia({ userId: 'u1', mode: t }).mode, t);
});

test('(5) wiersz: tokeny z usage (z pamięcią podręczną) albo z liczb; zapas = zera i brak modelu; model przycięty; rodzaj tylko z listy', () => {
  const a = Z.wierszZuzycia({ userId: 'u', mode: 'czeslaw', model: 'm', usage: { input_tokens: 100, cache_read_input_tokens: 20, cache_creation_input_tokens: 3, output_tokens: 7 } });
  assert.strictEqual(a.tokens_in, 123); assert.strictEqual(a.tokens_out, 7);
  const b = Z.wierszZuzycia({ userId: 'u', mode: 'coach_brief', model: 'm', tokensIn: 50, tokensOut: 9 });
  assert.strictEqual(b.tokens_in, 50); assert.strictEqual(b.tokens_out, 9); assert.strictEqual(b.cache_hit, false);
  const c = Z.wierszZuzycia({ userId: 'u', mode: 'recipe', model: 'm', cacheHit: true, tokensIn: 50, tokensOut: 9 });
  assert.deepStrictEqual([c.cache_hit, c.tokens_in, c.tokens_out, c.model], [true, 0, 0, null]);
  assert.strictEqual(Z.wierszZuzycia({ userId: 'u', mode: 'recipe', cacheHit: 'tak' }).cache_hit, false, 'zapas tylko przy dokładnym true');
  const d = Z.wierszZuzycia({ userId: 'u', mode: 'text', usage: { input_tokens: -5, output_tokens: 'abc' } });
  assert.deepStrictEqual([d.tokens_in, d.tokens_out], [0, 0]);
  const e = Z.wierszZuzycia({ userId: 'u', mode: 'text', tokensIn: 12.9, tokensOut: 1e12 });
  assert.deepStrictEqual([e.tokens_in, e.tokens_out], [12, 0]);
  assert.strictEqual(Z.wierszZuzycia({ userId: 'u', mode: 'report', model: 'x'.repeat(200) }).model.length, 80);
  assert.strictEqual(Z.wierszZuzycia({ userId: 'u', mode: 'report', model: 5 }).model, null);
  assert.strictEqual(Z.wierszZuzycia({ userId: 'u', mode: 'plan', rodzaj: 'meso' }).rodzaj, 'meso');
  assert.strictEqual(Z.wierszZuzycia({ userId: 'u', mode: 'plan', rodzaj: 'dziwny' }).rodzaj, null);
  assert.match(MIG, /check \(model is null or char_length\(model\) <= 80\);/);
});

test('(6) opis błędu: nazwa funkcji i kod, nigdy treść komunikatu ani wiersza', () => {
  const o = Z.opisBleduZuzycia('generate-coach-brief', { code: '23514', message: 'new row violates check, wiersz: (tajne-konto, coach_brief)', details: 'Failing row contains (tajne)' });
  assert.strictEqual(o, '[zuzycie] generate-coach-brief: zapis kosztu nieudany (23514)');
  assert.strictEqual(Z.opisBleduZuzycia('f', new TypeError('fetch failed: tajne')), '[zuzycie] f: zapis kosztu nieudany (TypeError)');
  assert.strictEqual(Z.opisBleduZuzycia('f', null), '[zuzycie] f: zapis kosztu nieudany (bez kodu)');
  assert.strictEqual(Z.opisBleduZuzycia('f', 'napis'), '[zuzycie] f: zapis kosztu nieudany (bez kodu)');
  assert.strictEqual(Z.opisBleduZuzycia('f', {}), '[zuzycie] f: zapis kosztu nieudany (bez kodu)');
  assert.ok(Z.opisBleduZuzycia('f', { code: 'k'.repeat(500) }).length < 120);
  assert.ok(!/^\s*import\s/m.test(MODUL), 'moduł bez importów (bez bazy i sieci)');
  assert.ok(!/createClient|fetch\(|Deno\./.test(bezKomentarzy(MODUL)), 'moduł czysty');
  assert.match(MODUL, /export \{ TRYBY, RODZAJE, wierszZuzycia, opisBleduZuzycia \};\s*$/, 'eksport listą na końcu pliku');
});

test('(7) brief trenera: wiersz z kontem trenera i modelem; stary zapis bez konta zniknął', () => {
  assert.match(BRIEF, /wierszZuzycia\(\{ userId: coach\.id, mode: "coach_brief", model: MODEL, tokensIn: tokens_in, tokensOut: tokens_out \}\)/);
  assert.ok(!/insert\(\{\s*mode: "coach_brief"/.test(BRIEF), 'zapis bez athlete_id');
  assert.match(BRIEF, /\.eq\("id", user\.id\)/, 'coach.id to konto, które wywołało (wiersz coaches po id konta)');
  const iZapis = BRIEF.indexOf('mode: "coach_brief"'), iOdp = BRIEF.indexOf('return jsonResp({ success: true, brief });');
  assert.ok(iZapis > 0 && iOdp > iZapis, 'zapis kosztu przed odpowiedzią');
  assert.ok(BRIEF.indexOf('await saveBrief(admin, coach.id, brief, tokens_in, tokens_out, dzien);') < iZapis, 'brief zapisany przed kosztem');
});

test('(8) raport zawodnika: koszt obu wywołań modelu, konto wywołującego, ta sama nazwa modelu w wywołaniu i w dzienniku', () => {
  assert.match(RAPORT, /wierszZuzycia\(\{ userId: caller\.id, mode: "report", model, usage \}\)/);
  assert.match(RAPORT, /await zapiszZuzycieRaportu\(ANTHROPIC_MODEL, anthropicData\.usage\);/);
  assert.match(RAPORT, /await zapiszZuzycieRaportu\(MODEL_POPRAWKI, fixData\.usage\);/);
  assert.match(RAPORT, /const MODEL_POPRAWKI = "claude-sonnet-4-5-20250929";/);
  assert.match(RAPORT, /model: MODEL_POPRAWKI,\n\s*max_tokens: period_days === 1 \? 1000/);
  assert.strictEqual((RAPORT.match(/"claude-sonnet-4-5-20250929"/g) || []).length, 1, 'nazwa modelu poprawki w jednym miejscu');
  const iDane = RAPORT.indexOf('const anthropicData = await anthropicResp.json();');
  const iZapis = RAPORT.indexOf('await zapiszZuzycieRaportu(ANTHROPIC_MODEL');
  const iPusty = RAPORT.indexOf('"Empty response from Anthropic"');
  assert.ok(iDane > 0 && iZapis > iDane && iPusty > iZapis, 'koszt zapisany zaraz po odpowiedzi, także gdy raport potem odpadnie');
  assert.ok(RAPORT.indexOf('const { data: { user: caller }') < iZapis);
  const iFix = RAPORT.indexOf('const fixData = await fixResp.json();');
  assert.ok(RAPORT.indexOf('await zapiszZuzycieRaportu(MODEL_POPRAWKI') > iFix);
});

test('(9) przepis i jedzenie: wspólny wiersz; limit przepisów czyta dziennik jak dotąd (decyzja: błąd odczytu przepuszcza)', () => {
  assert.match(PRZEPIS, /await zapiszZuzycie\(supabase, wierszZuzycia\(\{ userId, mode: "recipe", cacheHit: true \}\)\);/);
  assert.match(PRZEPIS, /await zapiszZuzycie\(supabase, wierszZuzycia\(\{ userId, mode: "recipe", model: MODEL, usage: aData\.usage \|\| \{\} \}\)\);/);
  assert.match(PRZEPIS, /async function zapiszZuzycie\(supabase: any, wiersz: any\) \{\n\s*if \(!wiersz\) return;/);
  assert.match(PRZEPIS, /\.eq\("athlete_id", userId\)\.eq\("mode", "recipe"\)\.eq\("cache_hit", false\)/);
  assert.match(PRZEPIS, /if \(\(count \|\| 0\) >= RECIPE_DAILY_LIMIT\) \{/);
  assert.match(PRZEPIS, /const RECIPE_DAILY_LIMIT = 10;/);
  assert.match(JEDZENIE, /wierszZuzycia\(\{ userId: athleteId, mode, model: MODEL, tokensIn, tokensOut, cacheHit \}\)/);
  assert.strictEqual((JEDZENIE.match(/await logUsage\(supa, user\.id, mode, /g) || []).length, 3, 'trzy wywołania zapisu w food-recognize jak dotąd');
});

test('(10) migracja: samowystarczalna, nic nie usuwa, w transakcji, z komunikatem; bez danych osób', () => {
  assert.match(MIG, /alter table public\.ai_usage_log add column if not exists model text;/);
  assert.match(MIG, /alter table public\.ai_usage_log add column if not exists rodzaj text;/);
  assert.match(MIG, /alter table public\.ai_usage_log drop constraint if exists ai_usage_log_mode_check;\nalter table public\.ai_usage_log add constraint ai_usage_log_mode_check/);
  const kod = MIG.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n');
  assert.ok(!/\b(delete|truncate|update)\b|drop column|drop table|not null|grant |revoke |policy/i.test(kod), 'migracja nie usuwa danych, nie zmienia uprawnień ani wymogu kolumn');
  assert.match(kod, /^begin;/m); assert.match(kod, /^commit;/m);
  assert.ok(kod.indexOf('raise exception') < kod.indexOf('commit;'), 'sprawdzenie po sobie przed commit');
  assert.match(kod, /select 'ZASTOSOWANO 20261277: tryby '/);
  for (const [n, s] of [['migracja', MIG], ['wycofanie', WYC], ['test', TEST_SQL], ['test wycofania', WYC_SQL], ['skrypt', TEST_SH]]) {
    assert.ok(!/[A-Za-z0-9._-]+@[A-Za-z0-9-]+\.[a-z]{2,}/.test(s), n + ' bez adresów');
    assert.ok(!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(s), n + ' bez identyfikatorów kont');
    assert.ok(!s.includes('\r'), n + ' w LF');
  }
});

test('(11) wycofanie: usuwa dokładnie wiersze nowych trybów, wraca do trzech trybów i zdejmuje kolumny', () => {
  const del = /delete from public\.ai_usage_log where mode = any \(array\[([^\]]+)\]\);/.exec(WYC);
  assert.ok(del);
  assert.deepStrictEqual(trybyZTablicy(del[1]), WSZYSTKIE.filter((t) => !STARE.includes(t)));
  const check = /add constraint ai_usage_log_mode_check\s+check \(mode = any \(array\[([^\]]+)\]\)\);/.exec(WYC);
  assert.deepStrictEqual(trybyZTablicy(check[1]), STARE);
  assert.match(WYC, /drop column if exists rodzaj;/); assert.match(WYC, /drop column if exists model;/);
  assert.ok(WYC.indexOf('delete from') < WYC.indexOf('add constraint ai_usage_log_mode_check'), 'najpierw wiersze, potem stare ograniczenie');
  assert.match(WYC, /⚠️ USUWA wiersze/);
  const wTescie = /foreach v in array array\[([^\]]+)\] loop\s+begin\s+insert into public\.ai_usage_log \(athlete_id, mode, tokens_in, tokens_out\) values \(u, v, 1, 1\);\s+raise exception 'FAIL W3/.exec(WYC_SQL);
  assert.deepStrictEqual(trybyZTablicy(wTescie[1]), WSZYSTKIE.filter((t) => !STARE.includes(t)));
});

test('(12) skrypt testu na bazie: zawsze wycofana transakcja, migracja dwa razy, wynik przez napis ZIELONE', () => {
  assert.strictEqual((TEST_SH.match(/echo 'begin;'/g) || []).length, 2);
  assert.strictEqual((TEST_SH.match(/echo 'rollback;'/g) || []).length, 2);
  assert.ok(!/echo 'commit;'/.test(TEST_SH));
  assert.match(TEST_SH, /bez_tx\(\) \{ tr -d '\\r' < "\$1" \| sed -e '\/\^begin;\$\/d' -e '\/\^commit;\$\/d'; \}/);
  assert.match(TEST_SH, /if \[ "\$\{AI_USAGE_TRYBY_Z_MIGRACJA:-0\}" = 1 \]; then bez_tx "\$MIG"; bez_tx "\$MIG"; fi/);
  assert.match(TEST_SH, /uruchom 'TESTY DZIENNIKA KOSZTOW ZIELONE'/);
  assert.match(TEST_SH, /uruchom 'TESTY WYCOFANIA DZIENNIKA KOSZTOW ZIELONE'/);
  assert.ok(!/db push/.test(TEST_SH));
  assert.match(TEST_SQL, /raise exception 'TESTY DZIENNIKA KOSZTOW ZIELONE: % sprawdzeń', n;/);
  assert.ok(!/ <> /.test(TEST_SQL.split('\n').filter((l) => /^\s*if /.test(l)).join('\n')), 'porównania w if przez is distinct from (NULL w IF = fałsz)');
  assert.match(TEST_SQL, /l\.created_at >= now\(\)/, 'licznik próbny nie liczy prawdziwych wpisów konta');
});

test('(13) funkcje z zapisem kosztu wymagają JWT (config.toml bez zmian)', () => {
  const C = czytaj('supabase/config.toml');
  for (const f of ['food-recognize', 'generate-coach-brief', 'generate-recipe', 'generate-athlete-report', 'generate-training-plan']) {
    assert.match(C, new RegExp('\\[functions\\.' + f + '\\]\\s*\\nverify_jwt = true'), f);
  }
});
