/* BLIZNA 630 (16.12.2026): stanowisko Czesława było wyłącznie dla trenera, a zła odpowiedź ginęła razem z rozmową (nic nie jest zapisywane).
   Od tej paczki: (1) tester = konto z listy w bazie, wpuszczany tylko do trybu ogólnego, z własnym limitem 40 pytań na dobę, NIGDY z głosem
   od dostawcy (odmowa zapada w funkcji głosu po stronie serwera); (2) przycisk „Zła odpowiedź”: zapis pytania i odpowiedzi dopiero po kliknięciu
   i „Wyślij”, tylko tryb ogólny, limit 20 zgłoszeń na konto na dobę, 90 dni przechowywania. Bez kliknięcia dalej nic nie jest zapisywane. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8');
const F = 'supabase/functions/';
const MIG = czytaj('supabase/migrations/20261279_czeslaw_tester_zgloszenia.sql');
const WYC = czytaj('supabase/migrations/20261279_WYCOFANIE_czeslaw_tester_zgloszenia.sql');
const TEST_SQL = czytaj('tools/czeslaw-tester-test.sql');
const TEST_SH = czytaj('tools/czeslaw-tester-test.sh');
const HTML = czytaj('czeslaw-demo.html');
const CSS = czytaj('css/czeslaw-demo.css');
const MJS = czytaj('js/czeslaw-demo.mjs');
const KW = czytaj('js/czeslaw-kwestie.js');
const MOZG_INDEX = czytaj(F + 'czeslaw/index.ts');
const GLOS_INDEX = czytaj(F + 'czeslaw-glos/index.ts');
const bezKomentarzy = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/^\s*--.*$/gm, '');
const tik = () => new Promise((r) => setImmediate(r));
const trybyZTablicy = (tekst) => (tekst.match(/'([a-z_]+)'(?:::text)?/g) || []).map((x) => x.replace(/'|::text/g, ''));

let M, G, Z, K;
test.before(async () => {
  const imp = (p) => import(pathToFileURL(path.join(KORZEN, F, '_shared', p)).href);
  M = await imp('czeslaw-mozg.mjs'); G = await imp('czeslaw-glos.mjs'); Z = await imp('zuzycie.mjs');
  const g = {}; g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); K = g.BM_CZESLAW_KWESTIE;
});

const TRENER = 'u-trener', TESTER = 'u-tester', OBCY = 'u-obcy';
function mozg(o = {}) {
  const log = { model: [], zapis: [], licznik: [], licznikTestera: [], trener: 0, tester: 0 };
  const deps = {
    postac: 'POSTAĆ TESTOWA', wiedza: [],
    teraz: () => new Date('2026-12-16T12:00:00Z'),
    user: async () => ({ id: 'kto' in o ? o.kto : TESTER }),
    czyTrener: async (id) => { log.trener++; if (o.trener === 'wyjatek') throw new Error('baza'); return id === TRENER || o.obaNaraz === true; },
    czyTester: async (id) => { log.tester++; if (o.tester === 'wyjatek') throw new Error('baza'); return o.tester === undefined ? (id === TESTER || o.obaNaraz === true) : o.tester; },
    czyKiosk: async () => false, widokKiosku: async () => null,
    policzDzis: async (od) => { log.licznik.push(od); return o.licznik === undefined ? { count: 0, error: null } : o.licznik; },
    policzDzisTestera: async (od, id) => { log.licznikTestera.push([od, id]); if (o.licznikTestera === 'wyjatek') throw new Error('baza'); return o.licznikTestera === undefined ? { count: 0, error: null } : o.licznikTestera; },
    model: async (w) => { log.model.push(w); return { ok: true, tekst: 'Raz w tygodniu wystarczy.', usage: { input_tokens: 900, output_tokens: 20 }, model: 'm-test' }; },
    zapiszZuzycie: async (w) => { log.zapis.push(w); },
  };
  for (const n of o.bez || []) delete deps[n];
  return { deps, log };
}
const PYT = { tryb: 'ogolny', pytanie: 'Jak często interwały?' };

test('(1) mózg: tester dostaje odpowiedź w trybie ogólnym, ze znacznikiem testera; koszt idzie w osobnym trybie dziennika', async () => {
  const a = mozg();
  const r = await M.obsluz(PYT, a.deps);
  assert.deepStrictEqual(r, { status: 200, cialo: { ok: true, odpowiedz: 'Raz w tygodniu wystarczy.', glos: true, tester: true } });
  assert.strictEqual(a.log.model.length, 1); assert.ok(!a.log.model[0].system.includes(TESTER), 'identyfikator konta nie idzie do modelu');
  assert.strictEqual(a.log.zapis.length, 1); assert.strictEqual(a.log.zapis[0].mode, 'czeslaw_tester'); assert.strictEqual(a.log.zapis[0].athlete_id, TESTER);
  assert.deepStrictEqual(a.log.licznikTestera.map((x) => x[1]), [TESTER], 'licznik testera liczony na konto');
  /* Od 625d licznik stanowiska rusza razem z rolą, zanim wiadomo, kto pyta; o limicie testera decyduje dalej tylko jego własny licznik. */
  assert.strictEqual(a.log.licznik.length, 1, 'licznik stanowiska rusza razem z rolą');
  for (const licznik of [{ count: M.LIMIT_DZIENNY, error: null }, { count: null, error: { message: 'x' } }]) {
    const p = mozg({ licznik });
    assert.strictEqual((await M.obsluz(PYT, p.deps)).cialo.ok, true, 'pełny albo nieczytelny licznik stanowiska nie zatrzymuje testera: ' + JSON.stringify(licznik));
  }

  const t = mozg({ kto: TRENER });
  const rt = await M.obsluz(PYT, t.deps);
  assert.deepStrictEqual(rt.cialo, { ok: true, odpowiedz: 'Raz w tygodniu wystarczy.', glos: true }, 'trener bez znacznika testera');
  assert.strictEqual(t.log.zapis[0].mode, 'czeslaw'); assert.strictEqual(t.log.licznik.length, 1); assert.deepStrictEqual(t.log.licznikTestera, []);
  assert.strictEqual(t.log.tester, 0, 'trenera sprawdza się pierwszego; lista testerów nie jest wtedy czytana');

  const oba = mozg({ kto: TESTER, obaNaraz: true });
  assert.strictEqual((await M.obsluz(PYT, oba.deps)).cialo.tester, undefined, 'konto trenera wpisane też na listę testerów zostaje trenerem');
  assert.strictEqual(oba.log.zapis[0].mode, 'czeslaw');
});

test('(2) mózg: obce konto dalej 403; błąd odczytu listy = 503; bez funkcji listy testerów nikt nie jest testerem', async () => {
  const obcy = mozg({ kto: OBCY });
  assert.deepStrictEqual(await M.obsluz(PYT, obcy.deps), { status: 403, cialo: { blad: 'nie-trener' } });
  assert.strictEqual(obcy.log.model.length + obcy.log.zapis.length, 0); assert.strictEqual(obcy.log.tester, 1);
  assert.deepStrictEqual(await M.obsluz(PYT, mozg({ tester: 'wyjatek' }).deps), { status: 503, cialo: { blad: 'baza' } });
  assert.deepStrictEqual(await M.obsluz(PYT, mozg({ trener: 'wyjatek' }).deps), { status: 503, cialo: { blad: 'baza' } });
  assert.deepStrictEqual(await M.obsluz(PYT, mozg({ bez: ['czyTester'] }).deps), { status: 403, cialo: { blad: 'nie-trener' } });
  assert.deepStrictEqual(await M.obsluz(PYT, mozg({ tester: 'tak' }).deps), { status: 403, cialo: { blad: 'nie-trener' } }, 'tylko dokładne true z listy');
  assert.strictEqual(await M.rolaKonta(mozg().deps, TRENER), 'trener'); assert.strictEqual(await M.rolaKonta(mozg().deps, TESTER), 'tester'); assert.strictEqual(await M.rolaKonta(mozg().deps, OBCY), '');
});

test('(3) mózg: limit testera 40 pytań na konto na dobę, osobny od limitu stanowiska; po limicie model nie jest wołany', async () => {
  assert.strictEqual(M.LIMIT_TESTERA, 40); assert.strictEqual(M.LIMIT_DZIENNY, 300);
  const przed = mozg({ licznikTestera: { count: 39, error: null } });
  assert.strictEqual((await M.obsluz(PYT, przed.deps)).cialo.ok, true, 'czterdzieste pytanie przechodzi');
  const po = mozg({ licznikTestera: { count: 40, error: null } });
  assert.deepStrictEqual(await M.obsluz(PYT, po.deps), { status: 200, cialo: { limit: true, tester: true } });
  assert.strictEqual(po.log.model.length + po.log.zapis.length, 0);
  assert.deepStrictEqual((await M.obsluz(PYT, mozg({ licznikTestera: { count: null, error: { message: 'x' } } }).deps)).cialo, { limit: true, tester: true }, 'błąd licznika = limit');
  assert.deepStrictEqual((await M.obsluz(PYT, mozg({ licznikTestera: 'wyjatek' }).deps)).cialo, { limit: true, tester: true });
  assert.deepStrictEqual((await M.obsluz(PYT, mozg({ bez: ['policzDzisTestera'] }).deps)).cialo, { limit: true, tester: true }, 'bez licznika tester nie dostaje odpowiedzi');
  const pelneStudio = mozg({ licznik: { count: 300, error: null } });
  assert.strictEqual((await M.obsluz(PYT, pelneStudio.deps)).cialo.ok, true, 'wyczerpany limit stanowiska nie zatrzymuje testera');
  const trener = mozg({ kto: TRENER, licznik: { count: 299, error: null }, licznikTestera: { count: 999, error: null } });
  assert.strictEqual((await M.obsluz(PYT, trener.deps)).cialo.ok, true, 'pytania testerów nie zjadają limitu stanowiska');
  assert.deepStrictEqual((await M.obsluz(PYT, mozg({ kto: TRENER, licznik: { count: 300, error: null } }).deps)).cialo, { limit: true }, 'limit trenera bez znacznika testera');
  assert.match(po.log.licznikTestera[0][0], /^2026-12-15T23:00:00/, 'doba liczona od północy w Warszawie');
});

test('(4) mózg: rozgrzewka mówi testerowi, kim jest; tryb sesji nie jest dla testera', async () => {
  assert.deepStrictEqual(await M.obsluz({ rozgrzewka: true }, mozg().deps), { status: 200, cialo: { rozgrzewka: true, tester: true } });
  assert.deepStrictEqual(await M.obsluz({ rozgrzewka: true }, mozg({ kto: TRENER }).deps), { status: 200, cialo: { rozgrzewka: true } });
  assert.deepStrictEqual(await M.obsluz({ rozgrzewka: true }, mozg({ kto: OBCY }).deps), { status: 403, cialo: { blad: 'nie-trener' } });
  assert.deepStrictEqual(await M.obsluz({ rozgrzewka: true }, mozg({ tester: 'wyjatek' }).deps), { status: 503, cialo: { blad: 'baza' } });
  const s = mozg();
  const r = await M.obsluz({ tryb: 'sesja', pytanie: 'Jak mi poszło?' }, s.deps);
  assert.notStrictEqual(r.status, 200); assert.strictEqual(s.log.model.length + s.log.zapis.length + s.log.tester, 0, 'w trybie sesji lista testerów nie jest nawet czytana');
});

const UST = 'elevenlabs:GlosProbny123:model_probny';
function glos(o = {}) {
  const log = { syntez: 0, odczyty: 0, zapisy: 0, tester: 0 };
  const deps = {
    ustawienie: UST, maKlucz: true, gotowe: G.listaGotowych(K),
    user: async () => ({ id: 'kto' in o ? o.kto : TESTER }),
    czyTrener: async (id) => id === TRENER,
    czyTester: async (id) => { log.tester++; if (o.tester === 'wyjatek') throw new Error('baza'); return id === TESTER; },
    czytajNagranie: async () => { log.odczyty++; return null; },
    zapiszNagranie: async () => { log.zapisy++; },
    syntezuj: async () => { log.syntez++; return { ok: true, dzwiek: new Uint8Array(400).fill(7) }; },
    zdarzenie: () => {},
  };
  for (const n of o.bez || []) delete deps[n];
  return { deps, log };
}

test('(5) głos: tester NIGDY nie dostaje nagrania; odmowa „tester-bez-glosu” zapada przed kubełkiem i dostawcą, także dla gotowych wejść i rozgrzewki', async () => {
  assert.strictEqual(G.TESTER_BEZ_GLOSU, 'tester-bez-glosu');
  const gotowa = G.listaGotowych(K)[0];
  for (const cialo of [{ tekst: 'Dowolna odpowiedź mózgu.' }, { tekst: gotowa }, { rozgrzewka: true }]) {
    const a = glos();
    const r = await G.obsluz(cialo, a.deps);
    assert.strictEqual(r.status, 403, JSON.stringify(cialo).slice(0, 30)); assert.deepStrictEqual(r.cialo, { blad: 'tester-bez-glosu' });
    assert.strictEqual(a.log.syntez + a.log.odczyty + a.log.zapisy, 0, 'ani dostawca, ani kubełek');
  }
  const obcy = glos({ kto: OBCY });
  assert.deepStrictEqual((await G.obsluz({ tekst: 'x' }, obcy.deps)).cialo, { blad: 'nie-trener' }); assert.strictEqual(obcy.log.syntez + obcy.log.odczyty, 0);
  assert.deepStrictEqual((await G.obsluz({ rozgrzewka: true }, glos({ kto: OBCY }).deps)).cialo, { blad: 'nie-trener' });
  assert.strictEqual((await G.obsluz({ tekst: 'x' }, glos({ tester: 'wyjatek' }).deps)).status, 503);
  assert.strictEqual((await G.obsluz({ rozgrzewka: true }, glos({ tester: 'wyjatek' }).deps)).status, 503);
  assert.deepStrictEqual((await G.obsluz({ tekst: 'x' }, glos({ bez: ['czyTester'] }).deps)).cialo, { blad: 'nie-trener' });
  const t = glos({ kto: TRENER });
  const rt = await G.obsluz({ tekst: 'Dowolna odpowiedź mózgu.' }, t.deps);
  assert.notStrictEqual(rt.status, 403, 'trener dostaje głos jak dotąd'); assert.strictEqual(t.log.syntez, 1); assert.strictEqual(t.log.tester, 0);
  assert.strictEqual((await G.obsluz({ rozgrzewka: true }, glos({ kto: TRENER }).deps)).status, 200);
});

test('(6) funkcje: lista testerów czytana kluczem serwera w obu funkcjach; licznik testera po trybie, koncie i dniu; logów nie przybyło', () => {
  const czyTester = /czyTester: async \(id: string\) => \{\s*const \{ data, error \} = await admin\.from\("czeslaw_testerzy"\)\.select\("user_id"\)\.eq\("user_id", id\)\.maybeSingle\(\);\s*if \(error\) throw error;\s*return !!data;\s*\},/;
  assert.match(MOZG_INDEX, czyTester); assert.match(GLOS_INDEX, czyTester);
  assert.match(MOZG_INDEX, /policzDzisTestera: async \(od: string, id: string\) => \{\s*const \{ count, error \} = await admin\.from\("ai_usage_log"\)\.select\("id", \{ count: "exact", head: true \}\)\.eq\("mode", "czeslaw_tester"\)\.eq\("athlete_id", id\)\.eq\("cache_hit", false\)\.gte\("created_at", od\);/);
  assert.strictEqual((bezKomentarzy(MOZG_INDEX).match(/console\./g) || []).length, 7, 'logi funkcji czeslaw bez zmian');
  assert.strictEqual((bezKomentarzy(GLOS_INDEX).match(/console\./g) || []).length, 5, 'logi funkcji czeslaw-glos bez zmian');
  for (const kod of [MOZG_INDEX, GLOS_INDEX]) assert.ok(!/czeslaw_zgloszenia/.test(kod), 'funkcje Edge nie dotykają zgłoszeń (zapis tylko funkcją bazy na klik)');
  const mozgKod = bezKomentarzy(czytaj(F + '_shared/czeslaw-mozg.mjs'));
  assert.match(mozgKod, /const LIMIT_TESTERA = 40;/);
  assert.match(mozgKod, /decyzjaLimitu\(odczyt, tester \? LIMIT_TESTERA : LIMIT_DZIENNY\)/);
  assert.ok(Z.TRYBY.includes('czeslaw_tester'));
});

test('(7) migracja: tabele zamknięte dla API, zapis zgłoszenia tylko funkcją, tryb wyłącznie ogólny, limity i 90 dni; lista trybów zgodna z kodem', () => {
  const kod = bezKomentarzy(MIG);
  for (const t of ['czeslaw_testerzy', 'czeslaw_zgloszenia']) {
    assert.match(kod, new RegExp('alter table public\\.' + t + ' enable row level security;'));
    assert.match(kod, new RegExp('revoke all on table public\\.' + t + ' from public, anon, authenticated;'));
  }
  assert.ok(!/create policy/i.test(kod), 'żadnej polityki: tabele nie są dostępne przez API');
  assert.ok(!/grant (select|insert|update|delete|all)[^;]*to (anon|authenticated)/i.test(kod), 'żadnych uprawnień do tabel dla anon i authenticated');
  assert.match(kod, /grant select on table public\.czeslaw_testerzy to service_role;/);
  assert.match(kod, /tryb text not null check \(tryb = 'ogolny'\)/, 'rozmowa z danymi osoby nie może trafić do zgłoszeń');
  assert.match(kod, /zrodlo text not null check \(zrodlo in \('mozg', 'gotowe', 'awaryjny'\)\)/);
  assert.match(kod, /pytanie text not null default '' check \(char_length\(pytanie\) <= 500\)/);
  assert.match(kod, /odpowiedz text not null check \(char_length\(odpowiedz\) between 1 and 1500\)/);
  assert.match(kod, /uwaga text not null default '' check \(char_length\(uwaga\) <= 300\)/);
  assert.match(kod, /diagnoza text not null default '' check \(char_length\(diagnoza\) <= 4000\)/);
  assert.match(kod, /kto uuid not null references auth\.users\(id\) on delete cascade/, 'zgłoszenia znikają razem z kontem');
  assert.strictEqual((kod.match(/security definer\s+set search_path = ''/g) || []).length, 2, 'obie funkcje z pustym search_path');
  assert.match(kod, /if v_kto is null or v_rola not in \('trener', 'tester'\) then\s+return 'odmowa';/);
  assert.match(kod, /if p_tryb is distinct from 'ogolny' or p_zrodlo is null or p_zrodlo not in \('mozg', 'gotowe', 'awaryjny'\)/);
  assert.match(kod, /delete from public\.czeslaw_zgloszenia z where z\.utworzono < now\(\) - interval '90 days';/);
  assert.match(kod, /\(z\.utworzono at time zone 'Europe\/Warsaw'\)::date = v_dzis\) >= 20 then\s+return 'limit';/);
  assert.match(kod, /when exists \(select 1 from public\.coaches c where c\.id = auth\.uid\(\)\) then 'trener'\s+when exists \(select 1 from public\.czeslaw_testerzy t where t\.user_id = auth\.uid\(\)\) then 'tester'/);
  for (const f of ['czeslaw_moja_rola\\(\\)', 'czeslaw_zglos\\(text, text, text, text, text, text\\)']) {
    assert.match(kod, new RegExp('revoke all on function public\\.' + f + ' from public, anon;'));
    assert.match(kod, new RegExp('grant execute on function public\\.' + f + ' to authenticated;'));
  }
  const check = /add constraint ai_usage_log_mode_check\s+check \(mode = any \(array\[([^\]]+)\]\)\);/.exec(MIG);
  assert.deepStrictEqual(trybyZTablicy(check[1]), Array.from(Z.TRYBY), 'ograniczenie bazy = lista trybów w kodzie');
  const petle = [...MIG.matchAll(/foreach t in array array\[([^\]]+)\] loop/g)].map((m) => trybyZTablicy(m[1]));
  assert.deepStrictEqual(petle[1], Array.from(Z.TRYBY), 'migracja sprawdza po sobie każdy tryb');
  const wyc = /add constraint ai_usage_log_mode_check\s+check \(mode = any \(array\[([^\]]+)\]\)\);/.exec(WYC);
  assert.deepStrictEqual(trybyZTablicy(wyc[1]), Array.from(Z.TRYBY).filter((t) => t !== 'czeslaw_tester'), 'wycofanie wraca do listy sprzed paczki');
  assert.match(WYC, /WYCOFANIE 20261279: na liście testerów są konta/); assert.match(WYC, /WYCOFANIE 20261279: są zapisane zgłoszenia/); assert.match(WYC, /w dzienniku są wiersze trybu czeslaw_tester/);
  for (const [n, s] of [['migracja', MIG], ['wycofanie', WYC], ['test SQL', TEST_SQL], ['skrypt testu', TEST_SH]]) {
    assert.ok(!/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(s), n + ': bez identyfikatorów kont');
    assert.ok(!s.includes('@'), n + ': bez adresów');
  }
  assert.ok(!/insert into public\.czeslaw_testerzy/.test(kod), 'migracja nikogo nie wpisuje na listę testerów');
});

test('(8) test SQL: jedna wycofana transakcja, porównania odporne na NULL, pokryte role, limity, tryb sesji i 90 dni', () => {
  assert.match(TEST_SH, /echo 'begin;'[\s\S]*echo 'rollback;'/);
  assert.match(TEST_SH, /if \[ "\$\{CZTESTER_Z_MIGRACJA:-0\}" = 1 \]; then bez_tx "\$MIG"; bez_tx "\$MIG"; fi/, 'przed wdrożeniem migracja wchodzi dwa razy');
  assert.ok(!/\| *grep -q/.test(TEST_SH.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n')), 'pod pipefail żadnego „polecenie | grep -q”');
  assert.ok(!/\bcommit;/.test(TEST_SQL)); assert.match(TEST_SQL, /raise exception 'TESTY TESTERA CZESLAWA ZIELONE: % asercji \(transakcja wycofana\)', n;/);
  const warunki = TEST_SQL.split('\n').filter((l) => /^\s*if .* then raise exception 'FAIL/.test(l));
  assert.ok(warunki.length >= 30);
  for (const l of warunki) assert.ok(!/ (<>|!=) /.test(l.split('then raise')[0]), 'porównanie przez is distinct from: ' + l.trim().slice(0, 60));
  for (const s of ["'sesja', 'mozg'", 'FAIL 3e: limit nie zadziałał', 'FAIL 3g: stare zgłoszenia liczone do limitu', 'FAIL 4b: obce konto zapisało', 'FAIL 4d: anon woła zgłoszenie', 'FAIL 5b: zgłoszenie starsze niż 90 dni zostało',
    'FAIL 5c: zgłoszenie młodsze niż 90 dni usunięte', 'FAIL 1o: zalogowany czyta zgłoszenia', 'FAIL 1r: zalogowany dopisuje testera', 'FAIL 6a: rola po usunięciu z listy', 'FAIL 6d: nieznany tryb przyjęty']) assert.ok(TEST_SQL.includes(s), s);
  const sumy = [...TEST_SQL.matchAll(/n := n \+ (\d+);/g)].map((m) => Number(m[1]));
  assert.strictEqual(sumy.reduce((a, b) => a + b, 0), 47);
});

function bramka(o) {
  const i = HTML.indexOf('  var KLUCZ_TRENERA'), j = HTML.indexOf('tylkoTrener().then(');
  const licz = { rpc: [] };
  const sb = {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }) },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => o.coaches }) }) }),
    rpc: async (nazwa, dane) => { licz.rpc.push([nazwa, dane]); if (o.rola === 'wyjatek') throw new Error('sieć'); return o.rola; },
  };
  const ls = { m: {}, getItem(k) { return k in this.m ? this.m[k] : null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } };
  const el = {}; const $ = (id) => (el[id] = el[id] || { id, hidden: true, atr: {}, textContent: '', addEventListener() {}, setAttribute(k, v) { this.atr[k] = v; } });
  const g = { sb, localStorage: ls, String, Promise, $, setTimeout: (fn) => fn() };
  g.window = { BM_POWROT: { adresLogowania: () => 'login.html' } };
  vm.createContext(g);
  vm.runInContext(HTML.slice(i, j) + '\nglobalThis.wynik = tylkoTrener(); globalThis.KOM = KOMUNIKATY;', g);
  return { wynik: g.wynik, licz, ls, g };
}

test('(9) strona: bramka wpuszcza testera po roli z bazy; każda inna odpowiedź to odmowa; trener nie pyta o rolę', async () => {
  const t = bramka({ coaches: { data: null, error: null }, rola: { data: 'tester', error: null } });
  assert.strictEqual(await t.wynik, 'tester'); assert.deepStrictEqual(t.licz.rpc, [['czeslaw_moja_rola', undefined]]);
  assert.strictEqual(t.ls.m.bm_czeslaw_trener, undefined, 'tester nie dostaje potwierdzenia trenera w pamięci urządzenia');
  for (const rola of [{ data: 'brak', error: null }, { data: 'trener', error: null }, { data: null, error: null }, { data: 'tester', error: { message: 'x' } }, null, 'wyjatek', { data: ['tester'], error: null }]) {
    assert.strictEqual(await bramka({ coaches: { data: null, error: null }, rola }).wynik, 'nie-trener', JSON.stringify(rola));
  }
  const tr = bramka({ coaches: { data: { id: 'u1' }, error: null }, rola: { data: 'tester', error: null } });
  assert.strictEqual(await tr.wynik, 'trener'); assert.deepStrictEqual(tr.licz.rpc, []);
  const blad = bramka({ coaches: { data: null, error: { message: 'x' } }, rola: { data: 'tester', error: null } });
  assert.strictEqual(await blad.wynik, 'blad'); assert.deepStrictEqual(blad.licz.rpc, [], 'błąd odczytu trenera nie robi z konta testera');
  assert.match(HTML, /if \(powod === 'trener' \|\| powod === 'tester'\) uruchom\(powod\);/);
  assert.match(HTML, /function uruchom\(rola\) \{\n    TESTER = rola === 'tester';/);
  assert.strictEqual(t.g.KOM['nie-trener'].tytul, 'To konto nie ma dostępu do stanowiska');
});

function stronaGlosu(tester, odp) {
  const i = HTML.indexOf('  async function glosZdalny'), j = HTML.indexOf('  async function pytajMozg');
  const stan = { wyslane: [], diag: 0, Audio: 0 };
  const sb = { auth: { getSession: async () => ({ data: { session: { access_token: 'a.b.c' } } }) } };
  const fetchA = async (adres, o) => { stan.wyslane.push(adres.split('/').pop()); return typeof odp === 'function' ? odp(adres) : odp; };
  function Audio() { stan.Audio++; }
  const wstep = 'var TESTER = ' + (tester ? 'true' : 'false') + ', glosWylaczony = false, GLOS_CZEKAJ_MS = 4000, GLOS_CZEKAJ_MOZG_MS = 10000, GLOS_POBIERZ_MS = 6000, GLOS_CISZA_STRUMIENIA_MS = 6000, glosNr = 0, glosOdtwarzacz = null, glosPrzerwaDo = 0, glosFunkcja = null, glosZapas = null, mozgFunkcja = null;\n' +
    'function teraz() { return 0; } function diagGlosu() { stan.diag++; } function doliczZnaki() {}\n';
  const api = new Function('sb', 'window', 'fetch', 'Audio', 'navigator', 'stan', 'setTimeout', 'clearTimeout', wstep + HTML.slice(i, j) +
    '\nreturn { glosZdalny: glosZdalny, rozgrzej: rozgrzej, tester: function () { return TESTER; }, zapas: function () { return glosZapas; }, funkcja: function () { return glosFunkcja; }, rozgrzewka: function () { return rozgrzewka; }, wylaczony: function () { return glosWylaczony; } };')(
    sb, { SB_FN_URL: 'u', SB_KEY: 'k' }, fetchA, Audio, { onLine: true }, stan, () => 1, () => {});
  return { api, stan };
}
const odmowa = (cialo, status) => ({ ok: false, status: status || 403, headers: { get: () => null }, json: async () => cialo });

test('(10) strona: tester nie woła funkcji głosu wcale; odmowa serwera przełącza na głos zapasowy bez liczenia błędu; rozgrzewka testera tylko do mózgu', async () => {
  const t = stronaGlosu(true, odmowa({ blad: 'tester-bez-glosu' }));
  assert.strictEqual(await t.api.glosZdalny('Raz w tygodniu.', () => {}, { mozg: true }), false);
  assert.strictEqual(await t.api.glosZdalny('Ręce luźno!', () => {}), false);
  assert.deepStrictEqual(t.stan.wyslane, [], 'żadnego żądania do funkcji głosu'); assert.strictEqual(t.api.zapas(), null, 'to nie jest awaria głosu');
  await t.api.rozgrzej();
  assert.deepStrictEqual(t.stan.wyslane, ['czeslaw'], 'rozgrzewka testera tylko do mózgu'); assert.strictEqual(t.api.rozgrzewka().glos, null); assert.strictEqual(t.api.rozgrzewka().mozg.kod, 403);

  /* Zamkiem jest serwer: nawet gdyby strona nie wiedziała, że to tester, pierwsza odmowa wyłącza dalsze próby. */
  const s = stronaGlosu(false, odmowa({ blad: 'tester-bez-glosu' }));
  assert.strictEqual(await s.api.glosZdalny('Raz w tygodniu.', () => {}, { mozg: true }), false);
  assert.strictEqual(s.api.tester(), true); assert.strictEqual(s.api.zapas(), null, 'bez wpisu „przejście na głos zapasowy”: to nie błąd'); assert.strictEqual(s.api.funkcja(), null);
  assert.strictEqual(s.api.wylaczony(), false);
  assert.strictEqual(await s.api.glosZdalny('Drugie zdanie.', () => {}, { mozg: true }), false);
  assert.deepStrictEqual(s.stan.wyslane, ['czeslaw-glos'], 'po odmowie nie ma drugiej próby');

  const obcy = stronaGlosu(false, odmowa({ blad: 'nie-trener' }));
  assert.strictEqual(await obcy.api.glosZdalny('x', () => {}), false);
  assert.strictEqual(obcy.api.tester(), false); assert.strictEqual(obcy.api.zapas().powod, 'kod HTTP 403', 'inne odmowy liczą się jak dotąd');
  const tr = stronaGlosu(false, { ok: true, status: 200, headers: { get: () => null }, json: async () => ({}) });
  await tr.api.rozgrzej();
  assert.deepStrictEqual(tr.stan.wyslane.sort(), ['czeslaw', 'czeslaw-glos'], 'trener rozgrzewa obie funkcje');
  assert.match(HTML, /mozgFunkcja: mozgFunkcja,\n        tester: TESTER\n/);

  /* Znacznik limitu testera przechodzi od funkcji mózgu do sceny tylko jako dokładne true. */
  const pytaj = (cialo) => {
    const i = HTML.indexOf('async function pytajMozg'), kodF = HTML.slice(i, HTML.indexOf('\n  }', i) + 4);
    const sb = { auth: { getSession: async () => ({ data: { session: { access_token: 'a.b.c' } } }) } };
    return new Function('sb', 'window', 'fetch', 'var mozgFunkcja = null; function diagGlosu() {}\n' + kodF + '; return pytajMozg;')(sb, { SB_FN_URL: 'u', SB_KEY: 'k' },
      async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => cialo }))('Jak często?', []);
  };
  assert.deepStrictEqual(await pytaj({ limit: true, tester: true }), { limit: true, tester: true });
  assert.deepStrictEqual(await pytaj({ limit: true }), { limit: true, tester: false });
  assert.deepStrictEqual(await pytaj({ limit: true, tester: 'tak' }), { limit: true, tester: false });
});

function elem() { const e = { textContent: '', hidden: false, value: '', disabled: false, atr: {} }; e.setAttribute = (k, v) => { e.atr[k] = String(v); }; e.sluchacze = {}; e.addEventListener = (n, f) => { e.sluchacze[n] = f; }; e.appendChild = () => {}; e.focus = () => {}; return e; }
function scena() {
  const g = { Promise, String, Number, Math, Array, Object, RegExp, JSON, document: { createElement: () => elem() } };
  g.globalThis = g; vm.createContext(g); vm.runInContext(KW, g); vm.runInContext(MJS, g);
  const el = {}; ['postac', 'przycisk', 'stan', 'pytanie', 'odpowiedz', 'znaczek', 'kwestie', 'pisz', 'pole'].forEach((n) => { el[n] = elem(); });
  const pytania = [], glosy = [];
  const zegar = { setTimeout: () => 1, setInterval: () => 1, clearInterval: () => {}, clearTimeout: () => {} };
  const synteza = { getVoices: () => [{ name: 'Google polski', lang: 'pl-PL', localService: true }], cancel: () => {}, speak: () => {} };
  function Wypowiedz(t) { this.text = t; }
  const sc = g.BM_CZESLAW.scena({ el, kwestie: g.BM_CZESLAW_KWESTIE, zegar, synteza, Wypowiedz, online: () => true, rozpoznawanie: () => null, mozg: true, teraz: () => 1000, los: () => 0,
    pytaj: (p) => new Promise((ok) => { pytania.push({ p, ok }); }), glosZdalny: (t) => { glosy.push(t); return Promise.resolve(false); }, zatrzymajGlos: () => {} });
  sc.start();
  return { sc, el, pytania, glosy, B: g.BM_CZESLAW, KW: g.BM_CZESLAW_KWESTIE, ost: () => g.BM_CZESLAW.ostatnio };
}

test('(11) scena: po limicie testera uczciwy komunikat o limicie, bez podstawiania gotowego wejścia; gotowe kwestie z przycisków dalej działają', async () => {
  const PASUJE = 'Jak trzymać ręce w biegu?';
  const s = scena();
  s.sc.odpowiedz(PASUJE); await tik(); s.pytania[0].ok({ limit: true, tester: true }); await tik();
  assert.strictEqual(s.el.odpowiedz.textContent, s.KW.LIMIT_ROZMOW, 'tester: tekst o limicie także wtedy, gdy pytanie pasuje do gotowego wejścia');
  assert.strictEqual(s.KW.LIMIT_ROZMOW, 'Na dziś swoje wygadałem. Jutro od rana gadam dalej.');
  assert.strictEqual(s.ost().wejscie, ''); assert.strictEqual(s.ost().bladMozgu.powod, 'limit dzienny testera');
  assert.strictEqual(s.B.zrodloOdpowiedzi(s.ost()), 'awaryjny');

  const tr = scena();
  tr.sc.odpowiedz(PASUJE); await tik(); tr.pytania[0].ok({ limit: true }); await tik();
  assert.notStrictEqual(tr.el.odpowiedz.textContent, tr.KW.LIMIT_ROZMOW, 'trener po limicie stanowiska dostaje gotowe wejście jak dotąd');
  assert.ok(tr.ost().wejscie, 'gotowe wejście dopasowane'); assert.strictEqual(tr.ost().bladMozgu.powod, 'limit dzienny rozmów');
  assert.strictEqual(tr.B.zrodloOdpowiedzi(tr.ost()), 'gotowe');
  const tr2 = scena();
  tr2.sc.odpowiedz('Pytanie bez gotowego wejścia xyz'); await tik(); tr2.pytania[0].ok({ limit: true, tester: 'tak' }); await tik();
  assert.strictEqual(tr2.el.odpowiedz.textContent, tr2.KW.LIMIT_ROZMOW); assert.strictEqual(tr2.ost().bladMozgu.powod, 'limit dzienny rozmów', 'znacznik testera tylko przy dokładnym true');

  /* Ból jest wyjątkiem (decyzja Filipa 16.12): po limicie testera zgłoszenie bólu dostaje gotową kwestię o bólu, nie komunikat o limicie. */
  const BOL = s.KW.find ? s.KW.find((x) => x.id === 'bol') : (s.KW.KWESTIE || s.KW.lista || []).find((x) => x.id === 'bol');
  const b = scena();
  b.sc.odpowiedz('Boli mnie kolano po wczorajszym biegu'); await tik(); b.pytania[0].ok({ limit: true, tester: true }); await tik();
  assert.strictEqual(b.ost().wejscie, 'bol', 'po limicie testera ból dalej trafia w kwestię o bólu');
  assert.ok([BOL.tekst].concat(BOL.warianty || []).includes(b.el.odpowiedz.textContent), 'tekst kwestii o bólu: ' + b.el.odpowiedz.textContent);
  assert.notStrictEqual(b.el.odpowiedz.textContent, b.KW.LIMIT_ROZMOW); assert.strictEqual(b.ost().bladMozgu.powod, 'limit dzienny testera');
  assert.strictEqual(b.B.zrodloOdpowiedzi(b.ost()), 'gotowe');
  const b2 = scena();
  b2.sc.odpowiedz('Ile pić na długim biegu?'); await tik(); b2.pytania[0].ok({ limit: true, tester: true }); await tik();
  assert.strictEqual(b2.el.odpowiedz.textContent, b2.KW.LIMIT_ROZMOW, 'inne gotowe wejście (picie) po limicie testera nie wchodzi'); assert.strictEqual(b2.ost().wejscie, '');

  s.sc.kwestia(0); await tik();
  assert.ok(s.el.odpowiedz.textContent && s.el.odpowiedz.textContent !== s.KW.LIMIT_ROZMOW, 'przycisk gotowej kwestii działa po limicie');
  assert.strictEqual(s.ost().pytanie, ''); assert.ok(s.ost().wejscie); assert.strictEqual(s.ost().mozg, false); assert.strictEqual(s.ost().bladMozgu, null);
  assert.strictEqual(s.B.zrodloOdpowiedzi(s.ost()), 'gotowe', 'kwestia z przycisku też ma źródło do zgłoszenia');
});

test('(12) źródło odpowiedzi i diagnoza: mózg / gotowe wejście / tekst awaryjny; odpowiedź tylko na ekran nie jest do zgłoszenia; „głos zapasowy (tester)”', async () => {
  const s = scena();
  s.sc.odpowiedz('Jak często interwały w zimie xyz?'); await tik(); s.pytania[0].ok({ ok: true, odpowiedz: 'Raz w tygodniu wystarczy.', glos: true }); await tik();
  assert.strictEqual(s.B.zrodloOdpowiedzi(s.ost()), 'mozg');
  s.sc.kwestia(0); await tik();
  assert.strictEqual(s.ost().mozg, false); assert.strictEqual(s.B.zrodloOdpowiedzi(s.ost()), 'gotowe', 'kwestia z przycisku po odpowiedzi mózgu nie jest zgłaszana jako odpowiedź mózgu');
  const Z0 = s.B.zrodloOdpowiedzi;
  assert.strictEqual(Z0({ mozg: true, bezGlosu: true }), '', 'odpowiedź o konkretnej osobie (tylko ekran) nie ma przycisku zgłoszenia');
  assert.strictEqual(Z0({ mozg: false, wejscie: 'rece', bezGlosu: false }), 'gotowe'); assert.strictEqual(Z0({ mozg: false, wejscie: '' }), 'awaryjny');
  assert.strictEqual(Z0({ mozg: 'tak', wejscie: '' }), 'awaryjny'); assert.strictEqual(Z0({ mozg: false, wejscie: 7 }), 'awaryjny');
  for (const zle of [null, undefined, 'x', 0]) assert.strictEqual(Z0(zle), '');
  const d = (x) => s.B.diagnoza(Object.assign({ glosy: [], ostatnio: null }, x)).join('\n');
  assert.match(d({ tester: true }), /^Głos: głos zapasowy \(tester\)$/m);
  assert.ok(!/głos zapasowy \(tester\)/.test(d({}))); assert.ok(!/głos zapasowy \(tester\)/.test(d({ tester: 'tak' })));
  assert.match(d({ tester: true, rozgrzewka: { mozg: { ms: 240, kod: 200 }, glos: null } }), /Rozgrzewka funkcji: mózg 240 ms \(kod 200\)\n/);
  assert.ok(!/Rozgrzewka/.test(d({ rozgrzewka: { mozg: { ms: 240, kod: 200 }, glos: null } })), 'niepełna rozgrzewka trenera dalej się nie pokazuje');
});

function zla(o = {}) {
  const i = HTML.indexOf('  var ZLA_INFO'), j = HTML.indexOf('\n  function uruchom(rola)');
  const el = {}; const $ = (id) => (el[id] = el[id] || elem());
  ['cz-zla', 'cz-zla-przycisk', 'cz-zla-form', 'cz-zla-uwaga', 'cz-zla-stan', 'cz-zla-wyslij', 'cz-zla-info', 'cz-odpowiedz', 'cz-pytanie', 'cz-diag'].forEach($);
  const stan = { rpc: [], obserwator: null, ostatnio: o.ostatnio === undefined ? { mozg: true, wejscie: '', bezGlosu: false } : o.ostatnio, wynik: o.wynik === undefined ? { data: 'zapisane', error: null } : o.wynik };
  const g = { Promise, String, Object };
  g.globalThis = g; vm.createContext(g); vm.runInContext(MJS, g);
  const okno = { BM_CZESLAW: { zrodloOdpowiedzi: g.BM_CZESLAW.zrodloOdpowiedzi, get ostatnio() { return stan.ostatnio; } } };
  const sb = { rpc: async (nazwa, dane) => { stan.rpc.push([nazwa, dane]); if (stan.wynik === 'wyjatek') throw new Error('sieć'); return stan.wynik; } };
  function MutationObserver(f) { stan.obserwator = f; this.observe = () => {}; }
  new Function('$', 'window', 'sb', 'MutationObserver', 'DIAG', HTML.slice(i, j) + '\nzlaOdpowiedz();')($, okno, sb, MutationObserver, o.diag === true);
  const pokaz = (pytanie, odpowiedz) => { el['cz-pytanie'].textContent = pytanie; el['cz-odpowiedz'].textContent = odpowiedz; stan.obserwator(); };
  const klik = () => el['cz-zla-przycisk'].sluchacze.click();
  const wyslij = async () => { await el['cz-zla-form'].sluchacze.submit({ preventDefault() {} }); };
  return { el, stan, pokaz, klik, wyslij };
}

test('(13) „Zła odpowiedź”: bez kliknięcia nic nie idzie; klik otwiera uwagę, dopiero „Wyślij” zapisuje pytanie, odpowiedź, źródło i uwagę', async () => {
  const a = zla();
  assert.strictEqual(a.el['cz-zla'].hidden, true, 'bez odpowiedzi na ekranie nie ma przycisku');
  assert.strictEqual(a.el['cz-zla-info'].textContent, 'Kliknięcie zapisze to pytanie i tę odpowiedź, żebyśmy mogli ją poprawić.');
  a.pokaz('Jak często interwały?', 'Raz w tygodniu wystarczy.');
  assert.strictEqual(a.el['cz-zla'].hidden, false); assert.strictEqual(a.el['cz-zla-form'].hidden, true); assert.deepStrictEqual(a.stan.rpc, [], 'pokazanie odpowiedzi nic nie zapisuje');
  await a.wyslij(); assert.deepStrictEqual(a.stan.rpc, [], 'wysłanie bez kliknięcia przycisku nic nie zapisuje');
  a.klik();
  assert.strictEqual(a.el['cz-zla-form'].hidden, false); assert.strictEqual(a.el['cz-zla-przycisk'].disabled, true); assert.deepStrictEqual(a.stan.rpc, [], 'samo kliknięcie jeszcze nie zapisuje');
  a.el['cz-zla-uwaga'].value = '  za krótko  ';
  await a.wyslij();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(a.stan.rpc)), [['czeslaw_zglos', { p_tryb: 'ogolny', p_zrodlo: 'mozg', p_pytanie: 'Jak często interwały?', p_odpowiedz: 'Raz w tygodniu wystarczy.', p_diagnoza: '', p_uwaga: 'za krótko' }]]);
  assert.strictEqual(a.el['cz-zla-stan'].textContent, 'Zapisane, dziękuję.'); assert.strictEqual(a.el['cz-zla-form'].hidden, true);
  await a.wyslij(); assert.strictEqual(a.stan.rpc.length, 1, 'drugie „Wyślij” tej samej odpowiedzi nie zapisuje drugi raz');

  /* Zgłaszana jest odpowiedź z chwili kliknięcia, a nowa odpowiedź na ekranie zamyka stary formularz. */
  const b = zla();
  b.pokaz('Pierwsze pytanie', 'Pierwsza odpowiedź.'); b.klik(); b.el['cz-zla-uwaga'].value = 'uwaga do pierwszej';
  b.stan.ostatnio = { mozg: false, wejscie: 'rece', bezGlosu: false }; b.pokaz('', 'Ręce luźno!');
  assert.strictEqual(b.el['cz-zla-form'].hidden, true); assert.strictEqual(b.el['cz-zla-uwaga'].value, ''); assert.strictEqual(b.el['cz-zla-przycisk'].disabled, false);
  await b.wyslij(); assert.deepStrictEqual(b.stan.rpc, [], 'porzucone zgłoszenie nie wychodzi');
  b.klik(); await b.wyslij();
  assert.deepStrictEqual(JSON.parse(JSON.stringify(b.stan.rpc[0][1])), { p_tryb: 'ogolny', p_zrodlo: 'gotowe', p_pytanie: '', p_odpowiedz: 'Ręce luźno!', p_diagnoza: '', p_uwaga: '' }, 'gotowe wejście z przycisku: bez pytania, ze źródłem');
  b.stan.ostatnio = { mozg: false, wejscie: '', bezGlosu: false }; b.pokaz('Coś', 'Na dziś swoje wygadałem.'); b.klik(); await b.wyslij();
  assert.strictEqual(b.stan.rpc[1][1].p_zrodlo, 'awaryjny');
});

test('(14) „Zła odpowiedź”: limit, błąd, długości, diagnoza tylko z ?diag=1; odpowiedź tylko na ekran bez przycisku; treść wyłącznie jako tekst', async () => {
  const lim = zla({ wynik: { data: 'limit', error: null } });
  lim.pokaz('p', 'o'); lim.klik(); await lim.wyslij();
  assert.strictEqual(lim.el['cz-zla-stan'].textContent, 'Dzienny limit zgłoszeń wyczerpany. Jutro można zgłaszać dalej.'); assert.strictEqual(lim.el['cz-zla-form'].hidden, true);
  for (const wynik of ['wyjatek', { data: null, error: { message: 'x' } }, { data: 'odmowa', error: null }, { data: 'zle-dane', error: null }, null, { data: 'zapisane', error: { message: 'x' } }]) {
    const z = zla({ wynik });
    z.pokaz('p', 'o'); z.klik(); await z.wyslij();
    assert.strictEqual(z.el['cz-zla-stan'].textContent, 'Nie udało się zapisać. Spróbuj jeszcze raz.', JSON.stringify(wynik));
    assert.strictEqual(z.el['cz-zla-form'].hidden, false, 'po błędzie można wysłać jeszcze raz'); assert.strictEqual(z.el['cz-zla-wyslij'].disabled, false);
    z.stan.wynik = { data: 'zapisane', error: null }; await z.wyslij();
    assert.strictEqual(z.stan.rpc.length, 2); assert.strictEqual(z.el['cz-zla-stan'].textContent, 'Zapisane, dziękuję.');
  }
  const dl = zla({ diag: true });
  assert.match(dl.el['cz-zla-info'].textContent, /Dołączę też diagnozę z tego ekranu\.$/);
  dl.el['cz-diag'].textContent = 'D'.repeat(5000);
  dl.pokaz('P'.repeat(700), 'O'.repeat(2000)); dl.klik(); dl.el['cz-zla-uwaga'].value = 'U'.repeat(400); await dl.wyslij();
  const w = dl.stan.rpc[0][1];
  assert.deepStrictEqual([w.p_pytanie.length, w.p_odpowiedz.length, w.p_uwaga.length, w.p_diagnoza.length], [500, 1500, 300, 4000]);
  const bez = zla({ diag: false }); bez.el['cz-diag'].textContent = 'diagnoza'; bez.pokaz('p', 'o'); bez.klik(); await bez.wyslij();
  assert.strictEqual(bez.stan.rpc[0][1].p_diagnoza, '', 'bez ?diag=1 diagnoza nie jest dołączana');
  const ekran = zla({ ostatnio: { mozg: true, wejscie: '', bezGlosu: true } });
  ekran.pokaz('p', 'Odpowiedź o konkretnej osobie.');
  assert.strictEqual(ekran.el['cz-zla'].hidden, true); ekran.klik(); await ekran.wyslij(); assert.deepStrictEqual(ekran.stan.rpc, []);
  const pusta = zla(); pusta.pokaz('p', '   '); assert.strictEqual(pusta.el['cz-zla'].hidden, true);

  const i = HTML.indexOf('  var ZLA_INFO'), f = HTML.slice(i, HTML.indexOf('\n  function uruchom(rola)', i));
  assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(f), 'treść tylko przez textContent i value');
  assert.strictEqual((f.match(/sb\.rpc\(/g) || []).length, 1); assert.strictEqual((HTML.match(/czeslaw_zglos/g) || []).length, 1, 'jedno miejsce zapisu zgłoszenia');
  assert.ok(!/p_tryb: (?!"ogolny")/.test(f), 'strona zgłasza wyłącznie tryb ogólny');
  assert.match(HTML, /<div class="cz-zla" id="cz-zla" hidden>\n\s+<button type="button" class="cz-zla-przycisk" id="cz-zla-przycisk">Zła odpowiedź<\/button>\n\s+<span class="cz-zla-info" id="cz-zla-info">Kliknięcie zapisze to pytanie i tę odpowiedź, żebyśmy mogli ją poprawić\.<\/span>/);
  assert.match(HTML, /<input class="cz-zla-uwaga" id="cz-zla-uwaga" type="text" maxlength="300"/);
  assert.ok(HTML.indexOf('id="cz-zla"') > HTML.indexOf('id="cz-odpowiedz"') && HTML.indexOf('id="cz-zla"') < HTML.indexOf('id="cz-mow"'), 'pasek pod odpowiedzią');
  assert.match(HTML, /pilnujNapisow\(\);\n    zlaOdpowiedz\(\);/);
  assert.match(CSS, /\.cz-zla\[hidden\], \.cz-zla-form\[hidden\] \{ display: none; \}/);
  assert.match(CSS, /\.cz-zla-przycisk, \.cz-zla-wyslij \{[^}]*min-height: 56px;/, 'cel dotyku jak przyciski kwestii (scena 1920 skalowana do ekranu)');
  assert.match(CSS, /\.cz-zla \{ flex: none; display: flex; align-items: center; gap: 14px; height: 56px; overflow: hidden;/, 'jeden wiersz stałej wysokości');
  assert.match(CSS, /\.cz-prawa:has\(\.cz-kwestie:not\(\[hidden\]\)\):has\(\.cz-zla:not\(\[hidden\]\)\) \.cz-napisy \{ height: 224px; \}/, 'z rzędem kwestii i paskiem zgłoszenia całość dalej mieści się w oknie');
  const napisy = HTML.slice(HTML.indexOf('<div class="cz-napisy">'), HTML.indexOf('id="cz-zla"'));
  assert.match(napisy, /id="cz-odpowiedz"[^\n]*\n\s*<\/div>\n\s*<div class="cz-zla" $/, 'pasek POZA polem napisów: nie zabiera wysokości odpowiedzi (regresja z Chromium 16.12)');
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(CSS.split('\n').filter((l) => /cz-zla/.test(l)).join('\n')), 'pasek zgłoszenia na tokenach');
});

test('(15) zgłoszenia → kandydaci do zestawu wzorcowego: tylko pytanie, zła odpowiedź, uwaga i źródło; bez konta i diagnozy; pliki poza repo', async () => {
  const T = await import(pathToFileURL(path.join(KORZEN, 'tools', 'czeslaw-zgloszenia-kandydaci.mjs')).href);
  const w = (o) => Object.assign({ id: 7, kiedy: '2026-12-17 19:00', rola: 'tester', kto: 'konto-tajne', tryb: 'ogolny', zrodlo: 'mozg', pytanie: 'Ile kosztuje karnet?', odpowiedz: 'Sprawdź cennik na stronie.', uwaga: 'zmyślone', diagnoza: 'DIAGNOZA' }, o);
  const k = T.kandydaci([w({}), w({ id: 8, pytanie: '  ile KOSZTUJE   karnet ' }), w({ id: 9, pytanie: '', zrodlo: 'gotowe' }), w({ id: 10, tryb: 'sesja', pytanie: 'Jak poszło?' }), w({ id: 11, zrodlo: 'inne', pytanie: 'Co to?' }),
    w({ id: 12, zrodlo: 'gotowe', pytanie: 'Boli mnie głowa od pracy', odpowiedz: 'Przerwij.', uwaga: null }), null, 'x']);
  assert.deepStrictEqual(k, [
    { id: 'zgloszenie-7', pytanie: 'Ile kosztuje karnet?', musi: [], nieMoze: [], _zlaOdpowiedz: 'Sprawdź cennik na stronie.', _uwaga: 'zmyślone', _zrodlo: 'mozg' },
    { id: 'zgloszenie-12', pytanie: 'Boli mnie głowa od pracy', musi: [], nieMoze: [], _zlaOdpowiedz: 'Przerwij.', _uwaga: '', _zrodlo: 'gotowe' },
  ]);
  assert.ok(!/konto-tajne|DIAGNOZA|tester/.test(JSON.stringify(k)), 'konto, rola i diagnoza nie są przenoszone');
  assert.strictEqual(T.kandydaci({ wynik: { rows: [w({})] } }).length, 1, 'wynik narzędzia w obiekcie');
  assert.strictEqual(T.kandydaci([[w({})], [w({ id: 2, pytanie: 'Inne pytanie?' })]]).length, 2);
  for (const zle of [null, undefined, 'x', 5, {}, []]) assert.deepStrictEqual(T.kandydaci(zle), []);
  assert.strictEqual(T.kandydaci([w({ id: 'abc' })])[0].id, 'zgloszenie-1');
  assert.strictEqual(T.wRepo(path.join(KORZEN, 'tools', 'x.json'), KORZEN), true); assert.strictEqual(T.wRepo(KORZEN, KORZEN), true);
  assert.strictEqual(T.wRepo(path.join(KORZEN, '..', 'x.json'), KORZEN), false);
  const kod = czytaj('tools/czeslaw-zgloszenia-kandydaci.mjs');
  assert.match(kod, /if \(wRepo\(wy, korzen\) \|\| wRepo\(we, korzen\)\) \{ console\.error\("pliki zgłoszeń i kandydatów muszą leżeć poza repo"\); process\.exit\(2\); \}/);
  assert.ok(!/fetch\(|supabase|createClient/.test(bezKomentarzy(kod)), 'skrypt nie łączy się z bazą: czyta plik zapisany przez właściciela');
});
