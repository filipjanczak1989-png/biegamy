/* BLIZNA 604 (14.12.2026): generate-training-plan zapisuje zużycie tokenów do ai_usage_log
   (model, tokeny wejścia i wyjścia, rodzaj planu). Bez treści prompta i bez danych zawodnika.
   Wcześniej nie zapisywał nic, więc kosztu planu nie dało się policzyć. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const EF = czytaj('supabase/functions/generate-training-plan/index.ts');
const MIG = czytaj('supabase/migrations/20261272_ai_usage_log_plan.sql');
const WYC = czytaj('supabase/migrations/20261272_WYCOFANIE_ai_usage_log_plan.sql');

let modul;
test.before(async () => {
  modul = await import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/zuzycie-planu.mjs')).href);
});

test('(1) wiersz: tryb plan, tokeny z usage, model i rodzaj', () => {
  const w = modul.wierszZuzyciaPlanu({
    userId: 'u1', model: 'claude-sonnet-4-6', rodzaj: 'weekly',
    usage: { input_tokens: 9000, output_tokens: 3000 },
  });
  assert.deepEqual(w, {
    athlete_id: 'u1', mode: 'plan', cache_hit: false,
    tokens_in: 9000, tokens_out: 3000, model: 'claude-sonnet-4-6', rodzaj: 'weekly',
  });
});

test('(2) tokeny wejścia liczą też odczyt i zapis cache', () => {
  const w = modul.wierszZuzyciaPlanu({
    userId: 'u1', model: 'm', rodzaj: 'meso',
    usage: { input_tokens: 100, cache_read_input_tokens: 20, cache_creation_input_tokens: 3, output_tokens: 7 },
  });
  assert.equal(w.tokens_in, 123);
  assert.equal(w.tokens_out, 7);
});

test('(3) lista pól jest zamknięta: treść z wejścia nie trafia do wiersza', () => {
  const w = modul.wierszZuzyciaPlanu({
    userId: 'u1', model: 'm', rodzaj: 'micro', usage: { input_tokens: 1, output_tokens: 1 },
    prompt: 'TAJNY PROMPT', odpowiedz: 'TRESC', zawodnik: 'Jan K.', coach_note: 'notatka',
  });
  assert.deepEqual(Object.keys(w).sort(),
    ['athlete_id', 'cache_hit', 'mode', 'model', 'rodzaj', 'tokens_in', 'tokens_out']);
  assert.ok(!JSON.stringify(w).includes('TAJNY'));
  assert.ok(!JSON.stringify(w).includes('Jan K.'));
});

test('(4) bez odpowiedzi modelu albo bez wołającego nie ma wiersza', () => {
  assert.equal(modul.wierszZuzyciaPlanu({ userId: 'u1', model: 'm', rodzaj: 'weekly' }), null);
  assert.equal(modul.wierszZuzyciaPlanu({ userId: 'u1', usage: 'x' }), null);
  assert.equal(modul.wierszZuzyciaPlanu({ model: 'm', usage: { input_tokens: 1 } }), null);
  assert.equal(modul.wierszZuzyciaPlanu(), null);
});

test('(5) śmieci w liczbach i rodzaju są oczyszczane', () => {
  const w = modul.wierszZuzyciaPlanu({
    userId: 'u1', model: 'x'.repeat(500), rodzaj: 'cokolwiek',
    usage: { input_tokens: -5, output_tokens: 'abc' },
  });
  assert.equal(w.tokens_in, 0);
  assert.equal(w.tokens_out, 0);
  assert.equal(w.rodzaj, null);
  assert.equal(w.model.length, 80);
});

test('(6) rodzaje planu = te, które zna funkcja (weekly, micro, meso, macro)', () => {
  assert.deepEqual([...modul.RODZAJE_PLANU], ['weekly', 'micro', 'meso', 'macro']);
  const m = /PLAN_WEEKS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(EF);
  assert.ok(m, 'PLAN_WEEKS w EF');
  for (const r of modul.RODZAJE_PLANU) assert.ok(new RegExp('\\b' + r + '\\s*:').test(m[1]), 'PLAN_WEEKS zna ' + r);
});

test('(7) EF: import, przekazanie zuzycie do callClaude i zapis w finally do ai_usage_log', () => {
  assert.match(EF, /import \{ wierszZuzyciaPlanu \} from "\.\.\/_shared\/zuzycie-planu\.mjs";/);
  assert.match(EF, /async function callClaude\(prompt: string, imageMessages: any\[\], zuzycie:/);
  assert.match(EF, /zuzycie\.usage = data\.usage; zuzycie\.model = data\.model \|\| CLAUDE_MODEL;/);
  assert.match(EF, /aiResponse = M\.odkryj\(await callClaude\(prompt, imageMessages, zuzycie, zgoda, M\)\);[^\n]*\s*\} finally \{/);
  assert.match(EF, /\.from\("ai_usage_log"\)\.insert\(wiersz\)/);
});

test('(8) EF: do helpera idą tylko wołający, model, rodzaj i usage; błąd zapisu nie przerywa planu', () => {
  const w = /wierszZuzyciaPlanu\(\{([^}]*)\}\)/.exec(EF);
  assert.ok(w, 'wywołanie helpera');
  assert.equal(w[1].replace(/\s+/g, ' ').trim(),
    'userId: coachId, model: zuzycie.model, rodzaj: plan_type, usage: zuzycie.usage');
  assert.ok(!/prompt|coach_note|athlete_id|athleteCheck/.test(w[1]));
  const blok = /\} finally \{([\s\S]*?)\n    \}\n/.exec(EF);
  assert.ok(blok, 'blok finally');
  assert.match(blok[1], /try \{[\s\S]*\} catch \(eZ\)/, 'zapis w try/catch');
  assert.ok(!/throw/.test(blok[1]), 'finally nie rzuca');
  assert.ok(!/console\.\w+\([^)]*(prompt|aiResponse|coach_note)/.test(blok[1]), 'log błędu bez treści');
});

test('(9) EF: odpowiedź Claude jest brana z callClaude tylko raz, bez drugiego wywołania', () => {
  assert.equal((EF.match(/await callClaude\(/g) || []).length, 1);
});

test('(10) migracja: tryb plan, kolumny model i rodzaj, w transakcji, bez ruszania uprawnień ani danych', () => {
  assert.match(MIG, /^begin;/m);
  assert.match(MIG, /^commit;/m);
  assert.match(MIG, /add column if not exists model text/);
  assert.match(MIG, /add column if not exists rodzaj text/);
  assert.match(MIG, /array\['vision'::text, 'text'::text, 'recipe'::text, 'plan'::text\]/);
  assert.match(MIG, /array\['weekly'::text, 'micro'::text, 'meso'::text, 'macro'::text\]/);
  assert.ok(!/\b(grant|revoke|delete|truncate|drop table|update public)\b/i.test(MIG.replace(/^--.*$/gm, '')), 'bez grantów i kasowania');
  assert.ok(!/policy/i.test(MIG.replace(/^--.*$/gm, '')), 'bez zmian polityk');
});

test('(11) wycofanie: usuwa wiersze plan PRZED przywróceniem starego ograniczenia', () => {
  const kod = WYC.replace(/^--.*$/gm, '');
  const iDel = kod.indexOf("delete from public.ai_usage_log where mode = 'plan'");
  const iChk = kod.indexOf("array['vision'::text, 'text'::text, 'recipe'::text]");
  assert.ok(iDel >= 0 && iChk > iDel, 'kolejność');
  assert.match(kod, /drop column if exists rodzaj/);
  assert.match(kod, /drop column if exists model/);
  assert.match(WYC, /^begin;/m);
  assert.match(WYC, /^commit;/m);
});

test('(12) widok ai_usage_today i limity vision/text nie liczą planów (tryb plan jest osobny)', () => {
  const wszystko = ['sb.js', 'zawodnik.html', 'nutrition.html'].map((p) => { try { return czytaj(p); } catch (e) { return ''; } }).join('\n');
  assert.ok(!/mode['"]?\s*[,=:]\s*['"]plan['"]/.test(wszystko.replace(/generator_proby/g, '')), 'klient nie używa trybu plan');
});

test('(13) verify_jwt generate-training-plan nadal włączone', () => {
  const cfg = czytaj('supabase/config.toml');
  assert.match(cfg, /\[functions\.generate-training-plan\]\s*\nverify_jwt = true/);
});
