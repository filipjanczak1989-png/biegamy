/* BLIZNA 634 (17.12.2026, paczka 627z): minimalne zgody konta przed analizą treningów Czesława.
   Migracja 20261280 (tabela zgody, zgody_wyraz, zgody_wycofaj, ma_zgode tylko dla service role) z plikiem wycofania i testem po skutku (tools/zgody-test.sh),
   supabase/functions/_shared/zgody.mjs (maZgode dla funkcji Edge, kontrakt z 624 okna 2), js/zgoda-analizy.mjs (karta „Nowość: Czesław analizuje…”
   i przełącznik „Analiza Czesława” w Ustawieniach profilu), css/zgoda-analizy.css i wpięcie w profil.html.
   Decyzja Filipa 17.12: jedna karta zamiast dwóch przełączników; „Włącz” zapisuje zgody nr 2 i nr 1 jednym kliknięciem (jeden cel), „Nie teraz” nic nie zapisuje
   i karta wraca przy następnym pytaniu o trening, najwyżej raz dziennie; zapis = rodzaj zgody, wersja tekstu karty, czas; bez „akceptuję politykę” na przycisku. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const MIG = czytaj('supabase/migrations/20261280_zgody_minimalne.sql');
const WYC = czytaj('supabase/migrations/20261280_WYCOFANIE_zgody_minimalne.sql');
const TEST_SQL = czytaj('tools/zgody-test.sql');
const TEST_SH = czytaj('tools/zgody-test.sh');
const SHARED = czytaj('supabase/functions/_shared/zgody.mjs');
const MOD = czytaj('js/zgoda-analizy.mjs');
const MOD_KOD = MOD.replace(/^\s*\/\/.*$/gm, '');
const CSS = czytaj('css/zgoda-analizy.css');
const PROFIL = czytaj('profil.html');
const bezKomentarzySql = (s) => s.replace(/--.*$/gm, '');
const MIG_KOD = bezKomentarzySql(MIG);

/* Tekst karty jest częścią zgody: osoba zgadza się na TO, co przeczytała. Zmiana tekstu bez nowej wersji zostawiłaby w bazie stare zgody
   pod nowym tekstem, dlatego skrót tekstu jest przypięty do numeru wersji. Nowy tekst = nowa wersja (KARTA.wersja) i nowy wiersz tutaj. */
const WERSJE_KARTY = { 'analiza-czeslawa-1': '' };
const TEKST_FILIPA = 'Nowość: Czesław analizuje Twoje treningi. Porówna Twój ostatni trening z planem i powie, jak poszło. Do analizy użyje Twoich treningów i tętna.';
const skrot = (t) => crypto.createHash('sha256').update(t, 'utf8').digest('hex').slice(0, 16);
WERSJE_KARTY['analiza-czeslawa-1'] = skrot(TEKST_FILIPA);

/* ── atrapa DOM ───────────────────────────────────────────────────────── */
function dokument() {
  const dok = {
    createElement(tag) {
      const w = {
        tag, ownerDocument: dok, className: '', children: [], attrs: {}, listeners: {}, _tekst: '', hidden: false, disabled: false, checked: false,
        type: '', href: '', target: '', rel: '', tabIndex: 0, parentNode: null,
        get firstChild() { return this.children[0] || null; },
        get textContent() { return this._tekst + this.children.map((c) => c.textContent).join(''); },
        set textContent(t) { this._tekst = String(t); this.children.forEach((c) => { c.parentNode = null; }); this.children = []; },
        appendChild(c) { c.parentNode = this; this.children.push(c); return c; },
        setAttribute(k, v) { this.attrs[k] = String(v); },
        getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; },
        addEventListener(n, f) { (this.listeners[n] = this.listeners[n] || []).push(f); },
        zdarzenie(n, ev) { return (this.listeners[n] || []).map((f) => f(ev || {})); },
        focus() { dok.aktywny = this; },
        wszystkie(fn) { let r = fn(this) ? [this] : []; for (const c of this.children) r = r.concat(c.wszystkie(fn)); return r; }
      };
      return w;
    },
    aktywny: null
  };
  return dok;
}
const przycisk = (kor, t) => { const p = kor.wszystkie((e) => e.tag === 'button' && e.textContent === t); assert.equal(p.length, 1, 'przycisk „' + t + '”: ' + p.length); return p[0]; };
const klik = (el) => { assert.ok(!el.disabled, 'klik w wyłączony element'); return Promise.all(el.zdarzenie('click', { preventDefault() {} })); };
/* przeglądarka: klik w pole wyboru najpierw przełącza checked, potem zdarzenie click; preventDefault cofa przełączenie i nie ma zdarzenia change */
async function klikPrzelacznik(we) {
  assert.ok(!we.disabled, 'klik w wyłączony przełącznik');
  we.checked = !we.checked;
  let cofniete = false;
  await Promise.all(we.zdarzenie('click', { preventDefault() { cofniete = true; } }));
  if (cofniete) { we.checked = !we.checked; return 'cofniete'; }
  await Promise.all(we.zdarzenie('change', {}));
  return 'zmienione';
}
const klasy = (e) => String(e.className).split(/\s+/).filter(Boolean);
const czekaj = () => new Promise((r) => setImmediate(r));
const ustal = async () => { for (let i = 0; i < 10; i++) await czekaj(); };

/* ── atrapa klienta Supabase ─────────────────────────────────────────── */
function klient(o) {
  o = o || {};
  const wywolania = [];
  let aktywne = (o.aktywne || []).slice();
  const sb = {
    from(tabela) {
      const z = { tabela, kroki: [] };
      wywolania.push(['from', z]);
      const lancuch = {
        select(k) { z.kroki.push(['select', k]); return lancuch; },
        is(k, v) {
          z.kroki.push(['is', k, v]);
          if (o.stanRzuca) return Promise.reject(new Error('sieć'));
          if (o.stanBlad) return Promise.resolve({ data: null, error: { message: 'relation "public.zgody" does not exist' } });
          if (o.stanNieTablica) return Promise.resolve({ data: { nr: 1 }, error: null });
          return Promise.resolve({ data: aktywne.map((nr) => ({ nr, wersja: 'analiza-czeslawa-1' })), error: null });
        }
      };
      return lancuch;
    },
    rpc(nazwa, arg) {
      wywolania.push(['rpc', nazwa, arg]);
      if (o.rpcRzuca) return Promise.reject(new Error('sieć'));
      if (o.rpcBlad) return Promise.resolve({ data: null, error: { message: 'x' } });
      if (o.rpcOdpowiedz) return Promise.resolve({ data: o.rpcOdpowiedz, error: null });
      if (nazwa === 'zgody_wyraz') { aktywne = Array.from(new Set(aktywne.concat(arg.p_numery))); return Promise.resolve({ data: 'zapisane', error: null }); }
      if (nazwa === 'zgody_wycofaj') { aktywne = aktywne.filter((n) => !arg.p_numery.includes(n)); return Promise.resolve({ data: 'wycofane', error: null }); }
      return Promise.resolve({ data: null, error: { message: 'nieznana funkcja' } });
    }
  };
  return { sb, wywolania, rpc: () => wywolania.filter((w) => w[0] === 'rpc'), aktywne: () => aktywne.slice(), ustaw: (a) => { aktywne = a.slice(); } };
}
function schowek(o) {
  const m = new Map(); const zapisy = [];
  return {
    getItem(k) { if (o && o.rzuca) throw new Error('zablokowane'); return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { if (o && o.rzuca) throw new Error('zablokowane'); zapisy.push([k, v]); m.set(k, String(v)); },
    zapisy, m
  };
}
function zaladuj() {
  const g = {};
  new Function('globalThis', MOD)(g);
  return g.BM_ZGODA_ANALIZY;
}
const BM = zaladuj();
const KONTO = '00000000-0000-4000-8000-000000000634';
const T = (iso) => () => new Date(iso);

/* ── 1. migracja ──────────────────────────────────────────────────────── */
test('(1) migracja 20261280: transakcja, tabela z historią, jedna aktywna zgoda na numer, RLS z odczytem tylko swoich, zapis wyłącznie przez funkcje', () => {
  assert.match(MIG, /^-- 20261280_zgody_minimalne\.sql \(blizna 634, paczka 627z\)/);
  assert.equal((MIG_KOD.match(/^begin;$/gm) || []).length, 1);
  assert.equal((MIG_KOD.match(/^commit;$/gm) || []).length, 1);
  assert.match(MIG_KOD, /create table if not exists public\.zgody \(\n  id bigint generated always as identity primary key,\n  konto uuid not null references auth\.users\(id\) on delete cascade,\n  nr smallint not null check \(nr between 1 and 7\),\n  wersja text not null check \(char_length\(wersja\) between 1 and 60\),\n  wyrazona timestamptz not null default now\(\),\n  wycofana timestamptz,\n  constraint zgody_wycofana_po_wyrazonej check \(wycofana is null or wycofana >= wyrazona\)\n\);/);
  assert.match(MIG_KOD, /create unique index if not exists zgody_aktywna on public\.zgody \(konto, nr\) where wycofana is null;/);
  assert.match(MIG_KOD, /alter table public\.zgody enable row level security;/);
  assert.match(MIG_KOD, /revoke all on table public\.zgody from public, anon, authenticated;/);
  const granty = [...MIG_KOD.matchAll(/^grant ([a-z, ]+) on table public\.zgody to ([a-z_]+);$/gm)].map((m) => m[1] + ' → ' + m[2]);
  assert.deepEqual(granty, ['select → authenticated', 'select → service_role'], 'zalogowany tylko czyta; zapis wprost nie istnieje');
  const polityki = [...MIG_KOD.matchAll(/create policy (\w+) on public\.zgody([^;]*);/g)];
  assert.equal(polityki.length, 1);
  assert.equal(polityki[0][1], 'zgody_swoje');
  assert.equal(polityki[0][2], ' for select to authenticated using (konto = (select auth.uid()))');
  assert.doesNotMatch(MIG_KOD, /\b(insert|update|delete)\b[^;]*\bto (anon|authenticated|public)\b/i, 'żadnej polityki ani uprawnienia zapisu dla przeglądarki');
  assert.doesNotMatch(MIG_KOD, /^\s*(drop table|drop function|truncate\b|delete from)/im, 'migracja niczego nie usuwa');
  assert.doesNotMatch(MIG, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, 'żadnych identyfikatorów kont w migracji');
  assert.doesNotMatch(MIG, /@/, 'żadnych adresów');
  assert.match(MIG, /\nselect 'ZASTOSOWANO 20261280: zgody ' \|\|/);
});

test('(2) migracja: trzy funkcje z uprawnieniami właściciela i pustym search_path; konto z auth.uid(); ma_zgode tylko dla service role', () => {
  const funkcje = [...MIG_KOD.matchAll(/create or replace function (public\.\w+)\(([^)]*)\)\nreturns (\w+)\nlanguage (\w+)\n(stable\n)?security definer\nset search_path = ''\nas \$f\$([\s\S]*?)\$f\$;/g)];
  assert.deepEqual(funkcje.map((f) => f[1] + '(' + f[2] + ') ' + f[3] + ' ' + f[4]), [
    'public.zgody_wyraz(p_numery integer[], p_wersja text) text plpgsql',
    'public.zgody_wycofaj(p_numery integer[]) text plpgsql',
    'public.ma_zgode(p_konto uuid, p_nr integer) boolean sql'
  ]);
  assert.equal((MIG_KOD.match(/create or replace function/g) || []).length, 3);
  const [wyraz, wycofaj, ma] = funkcje.map((f) => f[6]);
  for (const [nazwa, cialo] of [['zgody_wyraz', wyraz], ['zgody_wycofaj', wycofaj]]) {
    assert.match(cialo, /v_konto uuid := auth\.uid\(\);/, nazwa);
    assert.match(cialo, /if v_konto is null then\n    return 'odmowa';/, nazwa);
    assert.match(cialo, /perform pg_advisory_xact_lock\(hashtextextended\('zgody:' \|\| v_konto::text, 0\)\);/, nazwa);
    assert.match(cialo, /cardinality\(p_numery\) not between 1 and 7/, nazwa);
    assert.match(cialo, /array_position\(p_numery, null\) is not null/, nazwa);
    assert.match(cialo, /u\.n not between 1 and 7/, nazwa);
    assert.match(cialo, /count\(distinct u\.n\) from unnest\(p_numery\) as u\(n\)\) <> cardinality\(p_numery\)/, nazwa);
    assert.match(cialo, /perform pg_advisory_xact_lock\(hashtextextended\('zgody:' \|\| v_konto::text, 0\)\);\n  v_teraz := clock_timestamp\(\);\n/, nazwa + ': czas z zegara dopiero po blokadzie konta (kolejność dat = kolejność zmian)');
    assert.doesNotMatch(cialo, /p_konto|now\(\)/, nazwa + ': konto z tokenu, czas jeden na wywołanie, nie z początku transakcji');
    assert.equal((cialo.match(/clock_timestamp\(\)/g) || []).length, 1, nazwa + ': jedna chwila na całe wywołanie');
  }
  assert.match(wyraz, /v_wersja text := btrim\(coalesce\(p_wersja, ''\)\);/);
  assert.match(wyraz, /char_length\(v_wersja\) not between 1 and 60/);
  assert.match(wyraz, /if not exists \(select 1 from public\.zgody z where z\.konto = v_konto and z\.nr = v_nr and z\.wycofana is null and z\.wersja = v_wersja\) then\n      update public\.zgody z set wycofana = v_teraz where z\.konto = v_konto and z\.nr = v_nr and z\.wycofana is null;\n      insert into public\.zgody \(konto, nr, wersja, wyrazona\) values \(v_konto, v_nr, v_wersja, v_teraz\);/);
  assert.match(wyraz, /return 'zapisane';/);
  assert.match(wycofaj, /update public\.zgody z set wycofana = v_teraz where z\.konto = v_konto and z\.nr = any \(p_numery\) and z\.wycofana is null;\n  return 'wycofane';/);
  assert.equal(ma.trim(), 'select exists (select 1 from public.zgody z where z.konto = p_konto and z.nr = p_nr and z.wycofana is null);');
  const uprawnienia = [...MIG_KOD.matchAll(/^(revoke all|grant execute) on function (public\.\w+)\([^)]*\) (?:from|to) ([a-z_, ]+);$/gm)].map((m) => m[1] + ' ' + m[2] + ' ' + m[3]);
  assert.deepEqual(uprawnienia, [
    'revoke all public.zgody_wyraz public, anon', 'grant execute public.zgody_wyraz authenticated',
    'revoke all public.zgody_wycofaj public, anon', 'grant execute public.zgody_wycofaj authenticated',
    'revoke all public.ma_zgode public, anon, authenticated', 'grant execute public.ma_zgode service_role'
  ]);
});

test('(3) migracja: samokontrola po zastosowaniu przerywa całość przy RLS, polityce, uprawnieniach i search_path', () => {
  const sk = MIG_KOD.slice(MIG_KOD.indexOf('do $$'), MIG_KOD.indexOf('end $$;'));
  assert.ok(sk.length > 500, 'blok samokontroli');
  for (const w of [/c\.relrowsecurity/, /p\.policyname <> 'zgody_swoje' or p\.cmd <> 'SELECT'/, /p\.roles = array\['authenticated'\]::name\[\]/,
    /has_table_privilege\('anon', 'public\.zgody', 'select'\)/, /has_any_column_privilege\('authenticated', 'public\.zgody', 'insert'\)/,
    /has_any_column_privilege\('authenticated', 'public\.zgody', 'update'\)/, /has_table_privilege\('authenticated', 'public\.zgody', 'delete'\)/,
    /has_function_privilege\('authenticated', 'public\.ma_zgode\(uuid, integer\)', 'execute'\)/, /has_function_privilege\('anon', 'public\.zgody_wyraz\(integer\[\], text\)', 'execute'\)/,
    /not has_function_privilege\('service_role', 'public\.ma_zgode\(uuid, integer\)', 'execute'\)/, /p\.prosecdef/, /d not in \('search_path=', 'search_path=""'\)/]) {
    assert.match(sk, w, String(w));
  }
  assert.equal((sk.match(/raise exception '20261280: [^']*; nic nie zapisane'/g) || []).length, 8, 'każdy błąd samokontroli kończy się „nic nie zapisane” (wycofanie całej transakcji)');
});

test('(4) wycofanie: odmawia przy jakichkolwiek wierszach (to oświadczenia osób), potem usuwa funkcje i tabelę', () => {
  const kod = bezKomentarzySql(WYC);
  assert.match(kod, /if to_regclass\('public\.zgody'\) is not null then\n    execute 'select count\(\*\) from public\.zgody' into v_ile;\n    if v_ile > 0 then\n      raise exception '20261280 WYCOFANIE: w tabeli zgody są wiersze \(%\); nic nie zmienione', v_ile;/,
    'liczenie dynamiczne: drugie uruchomienie bez tabeli nie kończy się błędem planowania');
  const kolejnosc = [...kod.matchAll(/^drop (function|table) if exists ([^;]+);$/gm)].map((m) => m[2]);
  assert.deepEqual(kolejnosc, ['public.ma_zgode(uuid, integer)', 'public.zgody_wycofaj(integer[])', 'public.zgody_wyraz(integer[], text)', 'public.zgody']);
  assert.ok(kod.indexOf('raise exception') < kod.indexOf('drop function'), 'najpierw sprawdzenie, potem usuwanie');
  assert.doesNotMatch(kod, /delete from|truncate|cascade/i, 'wycofanie nie kasuje zgód osób');
  assert.match(kod, /\nselect 'WYCOFANO 20261280: tabela zgody '/);
});

test('(5) test po skutku: jedna wycofana transakcja, migracja dwa razy przed wdrożeniem, wycofanie i cykl, licznik asercji zgodny z etykietami', () => {
  assert.match(TEST_SH, /^#!\/usr\/bin\/env bash\n/);
  assert.match(TEST_SH, /\nset -euo pipefail\n/);
  assert.match(TEST_SH, /if \[ "\$\{ZGODY_Z_MIGRACJA:-0\}" = 1 \]; then bez_tx "\$MIG"; bez_tx "\$MIG"; fi\n  if \[ "\$\{ZGODY_Z_WYCOFANIEM:-0\}" = 1 \]; then bez_tx "\$WYC"; fi\n  if \[ "\$\{ZGODY_CYKL:-0\}" = 1 \]; then bez_tx "\$WYC"; bez_tx "\$MIG"; fi\n  tr -d '\\r' < tools\/zgody-test\.sql/);
  assert.match(TEST_SH, /WYC=supabase\/migrations\/20261280_WYCOFANIE_zgody_minimalne\.sql/);
  assert.match(TEST_SQL, /^do \$T\$\ndeclare[^\n]*\n[^\n]*\nbegin\n  if to_regclass\('public\.zgody'\) is null or to_regprocedure\('public\.zgody_wyraz\(integer\[\], text\)'\) is null\n/m, 'FAIL 0 przed pierwszym odwołaniem do tabeli (tryb wycofania)');
  const fail0 = TEST_SQL.indexOf("raise exception 'FAIL 0: brak tabeli albo funkcji zgód");
  assert.ok(fail0 > 0 && fail0 < TEST_SQL.indexOf('public.zgody where'), 'FAIL 0 jest i stoi przed pierwszym zapytaniem');
  assert.match(TEST_SH, /\{ echo 'begin;'\n/);
  assert.match(TEST_SH, /echo 'rollback;'; \} > "\$TMP"/);
  assert.match(TEST_SH, /MIG=supabase\/migrations\/20261280_zgody_minimalne\.sql/);
  assert.doesNotMatch(TEST_SH.replace(/^#.*$/gm, ''), /\|\s*grep\s+-q/, 'pod pipefail żadnego „polecenie | grep -q”');
  assert.doesNotMatch(TEST_SH, /db push/);
  assert.match(TEST_SH, /case "\$OUT" in \*"TESTY ZGOD ZIELONE"\*\) exit 0 ;; esac/);
  assert.match(TEST_SQL, /raise exception 'TESTY ZGOD ZIELONE: % asercji \(transakcja wycofana\)', n;\nend \$T\$;\n$/);
  assert.doesNotMatch(TEST_SQL, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-(?!000000000000)[0-9a-f]{12}/i, 'konta tylko z bazy w chwili testu');
  assert.doesNotMatch(TEST_SQL, /\s<>\s/, 'porównania przez is distinct from (NULL w IF nie podnosi FAIL)');
  // licznik: w każdej sekcji tyle asercji, ile etykiet FAIL; sekcja 9 sprawdza dwie rzeczy dla każdej z trzech funkcji
  const sekcje = TEST_SQL.split(/\n  -- (?=\d\. )/).slice(1);
  assert.equal(sekcje.length, 9);
  let suma = 0;
  for (const s of sekcje) {
    const nr = s[0];
    const etykiety = new Set((s.match(new RegExp("FAIL " + nr + "[a-z]", 'g')) || []));
    const dodane = Number((s.match(/n := n \+ (\d+);/) || [])[1]);
    const oczekiwane = nr === '9' ? etykiety.size + 4 : etykiety.size;
    assert.equal(dodane, oczekiwane, 'sekcja ' + nr + ': licznik ' + dodane + ', etykiet ' + etykiety.size);
    suma += dodane;
  }
  assert.equal(suma, 70);
  for (const w of ['FAIL 3a: zapis wprost', 'FAIL 3b: zmiana daty wprost', 'FAIL 3d: zalogowany woła ma_zgode', 'FAIL 6c: drugie konto wycofało cudze zgody',
    'FAIL 7a: anon czyta zgody', 'FAIL 7d: anon woła ma_zgode', 'FAIL 1d: wersja, stan albo czas zapisu', 'FAIL 4j: historia zgody 2',
    'FAIL 1g: zgody z jednego kliknięcia mają różne chwile', 'FAIL 4l: ponowna zgoda z datą wcześniejszą niż wycofanie poprzedniej',
    'FAIL 5h: stara wersja nie zamknięta w chwili otwarcia nowej']) assert.ok(TEST_SQL.includes(w), w);
});

/* ── 2. moduł funkcji Edge ───────────────────────────────────────────── */
async function shared() { return import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/zgody.mjs')).href); }
function admin(odp) {
  const w = [];
  return { w, rpc(n, a) { w.push([n, a]); return typeof odp === 'function' ? odp(n, a) : odp; } };
}

test('(6) _shared/zgody.mjs: kontrakt dla 624 (nazwy, numery), bez importów i bez odczytu tabel wprost', async () => {
  const Z = await shared();
  assert.deepEqual(Object.keys(Z).sort(), ['ZGODA', 'ZGODY_ANALIZY', 'maZgode', 'maZgodeNaAnalize']);
  assert.deepEqual({ ...Z.ZGODA }, { ZDROWIE: 1, AI_ZDROWIE: 2 });
  assert.ok(Object.isFrozen(Z.ZGODA) && Object.isFrozen(Z.ZGODY_ANALIZY));
  assert.deepEqual([...Z.ZGODY_ANALIZY], [1, 2]);
  assert.deepEqual([...Z.ZGODY_ANALIZY], [...BM.NUMERY], 'te same numery na stronie (zapis) i w funkcjach Edge (odczyt)');
  assert.doesNotMatch(SHARED, /^\s*import\b/m);
  assert.doesNotMatch(SHARED, /\.from\(/, 'tylko rpc ma_zgode');
  assert.doesNotMatch(SHARED, /SERVICE_ROLE|Deno\.env|createClient/, 'klienta podaje wołający');
  assert.equal(Z.maZgode.length, 3);
});

test('(7) maZgode: złe konto albo numer = false bez pytania bazy; true tylko przy odpowiedzi dokładnie true', async () => {
  const { maZgode } = await shared();
  const a = admin({ data: true, error: null });
  for (const k of [undefined, null, '', 42, 'abc', KONTO + 'x', ' ' + KONTO, KONTO.replace(/-/g, ''), { id: KONTO }]) assert.equal(await maZgode(a, k, 1), false, String(k));
  for (const n of [0, 8, -1, 1.5, '1', null, undefined, NaN, Infinity]) assert.equal(await maZgode(a, KONTO, n), false, String(n));
  assert.equal(a.w.length, 0, 'baza nie była pytana');
  assert.equal(await maZgode(a, KONTO, 1), true);
  assert.equal(await maZgode(a, KONTO.toUpperCase(), 7), true, 'wielkie litery w uuid są poprawne');
  assert.deepEqual(a.w, [['ma_zgode', { p_konto: KONTO, p_nr: 1 }], ['ma_zgode', { p_konto: KONTO.toUpperCase(), p_nr: 7 }]]);
  for (const d of [false, null, undefined, 'true', 1, {}, [true]]) assert.equal(await maZgode(admin({ data: d, error: null }), KONTO, 2), false, JSON.stringify(d));
});

test('(8) maZgode: błąd bazy, sieci albo pusta odpowiedź = wyjątek z kodem zgody-baza (funkcja odpowiada 503), nigdy „brak zgody” ani „jest zgoda”', async () => {
  const { maZgode } = await shared();
  const blad = { message: 'permission denied for function ma_zgode' };
  await assert.rejects(maZgode(admin({ data: null, error: blad }), KONTO, 1), (e) => e.kod === 'zgody-baza' && e.cause === blad);
  await assert.rejects(maZgode(admin({ data: true, error: blad }), KONTO, 1), (e) => e.kod === 'zgody-baza', 'błąd wygrywa z danymi');
  const siec = new Error('fetch failed');
  await assert.rejects(maZgode(admin(() => Promise.reject(siec)), KONTO, 1), (e) => e.kod === 'zgody-baza' && e.cause === siec);
  await assert.rejects(maZgode(admin(() => { throw siec; }), KONTO, 1), (e) => e.kod === 'zgody-baza' && e.cause === siec);
  await assert.rejects(maZgode(admin(undefined), KONTO, 1), (e) => e.kod === 'zgody-baza');
  await assert.rejects(maZgode(admin(null), KONTO, 1), (e) => e.kod === 'zgody-baza');
});

test('(9) maZgodeNaAnalize: obie zgody (1 i 2) po kolei; brak pierwszej kończy bez pytania o drugą; wyjątek przechodzi dalej', async () => {
  const { maZgodeNaAnalize } = await shared();
  const obie = admin({ data: true, error: null });
  assert.equal(await maZgodeNaAnalize(obie, KONTO), true);
  assert.deepEqual(obie.w.map((x) => x[1].p_nr), [1, 2]);
  const bezPierwszej = admin((n, a) => ({ data: a.p_nr !== 1, error: null }));
  assert.equal(await maZgodeNaAnalize(bezPierwszej, KONTO), false);
  assert.deepEqual(bezPierwszej.w.map((x) => x[1].p_nr), [1]);
  const bezDrugiej = admin((n, a) => ({ data: a.p_nr !== 2, error: null }));
  assert.equal(await maZgodeNaAnalize(bezDrugiej, KONTO), false);
  await assert.rejects(maZgodeNaAnalize(admin((n, a) => (a.p_nr === 2 ? { data: null, error: { message: 'x' } } : { data: true, error: null })), KONTO), (e) => e.kod === 'zgody-baza');
  assert.equal(await maZgodeNaAnalize(admin({ data: true, error: null }), 'nie-uuid'), false);
});

/* ── 3. moduł strony ─────────────────────────────────────────────────── */
test('(10) karta: tekst Filipa słowo w słowo, przypięty do wersji; „Więcej” do polityki; przyciski bez akceptowania polityki', () => {
  assert.equal(BM.KARTA.tekst, TEKST_FILIPA);
  assert.ok(Object.prototype.hasOwnProperty.call(WERSJE_KARTY, BM.KARTA.wersja), 'nowa wersja karty: dopisz ją do WERSJE_KARTY');
  assert.equal(skrot(BM.KARTA.tekst), WERSJE_KARTY[BM.KARTA.wersja], 'zmiana tekstu karty bez nowej wersji: zgody w bazie wskazywałyby inny tekst');
  assert.match(BM.KARTA.wersja, /^[a-z0-9-]{1,60}$/, 'wersja mieści się w kolumnie (1-60 znaków)');
  assert.equal(BM.KARTA.wlacz, 'Włącz');
  assert.equal(BM.KARTA.nieTeraz, 'Nie teraz');
  assert.equal(BM.KARTA.wiecej, 'Więcej');
  assert.equal(BM.KARTA.adres, 'privacy.html#zdrowie');
  assert.ok(/id="zdrowie"/.test(czytaj('privacy.html')), 'kotwica #zdrowie w polityce');
  assert.equal(BM.PROFIL.nazwa, 'Analiza Czesława');
  for (const t of [BM.KARTA.wlacz, BM.KARTA.nieTeraz, BM.KARTA.wiecej, BM.PROFIL.nazwa, BM.PROFIL.link, BM.PROFIL.opis, BM.KARTA.tekst]) {
    assert.doesNotMatch(t, /akcept|zgadzam|regulamin/i, t);
  }
  assert.doesNotMatch(MOD_KOD, /akceptuj/i);
  assert.deepEqual([...BM.NUMERY], [1, 2]);
  assert.ok(Object.isFrozen(BM.KARTA) && Object.isFrozen(BM.PROFIL) && Object.isFrozen(BM.NUMERY));
});

test('(11) moduł strony: bez innerHTML, bez import/export, bez konsoli i alertów; zapis tylko przez zgody_wyraz i zgody_wycofaj, odczyt tylko własnych aktywnych', () => {
  assert.doesNotMatch(MOD_KOD, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.doesNotMatch(MOD_KOD, /^\s*(import|export)\b/m);
  assert.doesNotMatch(MOD_KOD, /console\.|\balert\(|\bconfirm\(|\bprompt\(/);
  assert.deepEqual([...new Set([...MOD_KOD.matchAll(/\.rpc\("(\w+)"/g)].map((m) => m[1]))].sort(), ['zgody_wycofaj', 'zgody_wyraz']);
  assert.deepEqual([...MOD_KOD.matchAll(/\.from\("(\w+)"\)/g)].map((m) => m[1]), ['zgody']);
  assert.doesNotMatch(MOD_KOD, /\.(insert|update|upsert|delete)\(/, 'zapis wprost nie istnieje (RLS go nie wpuści)');
  assert.doesNotMatch(MOD_KOD, /p_konto|user_id|athlete/, 'konto bierze baza z tokenu');
  assert.doesNotMatch(MOD, /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u, 'bez emoji');
  assert.ok(!(MOD + CSS).includes(String.fromCharCode(160)), 'bez twardych spacji');
});

test('(12) dzień „Nie teraz” liczony w Warszawie (zima UTC+1, lato UTC+2), zła data = pusty', () => {
  assert.equal(BM.dzien(new Date('2026-12-17T22:59:00Z')), '2026-12-17');
  assert.equal(BM.dzien(new Date('2026-12-17T23:00:00Z')), '2026-12-18');
  assert.equal(BM.dzien(new Date('2026-06-30T21:59:00Z')), '2026-06-30');
  assert.equal(BM.dzien(new Date('2026-06-30T22:00:00Z')), '2026-07-01');
  assert.equal(BM.dzien(new Date('x')), '');
  assert.equal(BM.dzien(null), '');
  assert.equal(BM.dzien('2026-12-17'), '');
});

test('(13) stan: tylko aktywne wiersze własnej tabeli; włączona = obie zgody; błąd, brak tabeli albo dziwna odpowiedź = nie wiadomo', async () => {
  const k = klient({ aktywne: [1, 2] });
  assert.deepEqual(await BM.stan(k.sb), { wlaczona: true });
  const z = k.wywolania[0][1];
  assert.equal(z.tabela, 'zgody');
  assert.deepEqual(z.kroki, [['select', 'nr, wersja'], ['is', 'wycofana', null]]);
  assert.deepEqual(await BM.stan(klient({ aktywne: [1] }).sb), { wlaczona: false }, 'sama zgoda 1 to nie analiza');
  assert.deepEqual(await BM.stan(klient({ aktywne: [2] }).sb), { wlaczona: false });
  assert.deepEqual(await BM.stan(klient({ aktywne: [] }).sb), { wlaczona: false });
  assert.deepEqual(await BM.stan(klient({ aktywne: [1, 2, 3] }).sb), { wlaczona: true });
  assert.deepEqual(await BM.stan(klient({ stanBlad: true }).sb), { wlaczona: null });
  assert.deepEqual(await BM.stan(klient({ stanRzuca: true }).sb), { wlaczona: null });
  assert.deepEqual(await BM.stan(klient({ stanNieTablica: true }).sb), { wlaczona: null });
  assert.deepEqual(await BM.stan({ from() { throw new Error('brak klienta'); } }), { wlaczona: null });
});

test('(14) wlacz i wylacz: jedno wywołanie z numerami 1 i 2 i wersją karty; inna odpowiedź niż oczekiwana = błąd zapisu', async () => {
  const k = klient();
  assert.deepEqual(await BM.wlacz(k.sb), { ok: true });
  assert.deepEqual(k.rpc(), [['rpc', 'zgody_wyraz', { p_numery: [1, 2], p_wersja: 'analiza-czeslawa-1' }]]);
  assert.deepEqual(await BM.wylacz(k.sb), { ok: true });
  assert.deepEqual(k.rpc()[1], ['rpc', 'zgody_wycofaj', { p_numery: [1, 2] }]);
  k.rpc()[0][2].p_numery.push(9);
  assert.deepEqual([...BM.NUMERY], [1, 2], 'wywołanie dostaje kopię numerów');
  const zle = { ok: false, blad: 'Nie udało się zapisać. Spróbuj ponownie.' };
  for (const o of [{ rpcBlad: true }, { rpcRzuca: true }, { rpcOdpowiedz: 'odmowa' }, { rpcOdpowiedz: 'zle-dane' }]) {
    assert.deepEqual(await BM.wlacz(klient(o).sb), zle, JSON.stringify(o));
    assert.deepEqual(await BM.wylacz(klient(o).sb), zle, JSON.stringify(o));
  }
  assert.deepEqual(await BM.wlacz(klient({ rpcOdpowiedz: 'wycofane' }).sb), zle, 'wlacz czeka na „zapisane”');
  assert.deepEqual(await BM.wylacz(klient({ rpcOdpowiedz: 'zapisane' }).sb), zle, 'wylacz czeka na „wycofane”');
});

test('(15) karta: budowa bez HTML, „Włącz” zapisuje i woła poWlaczeniu, błąd zostawia kartę z komunikatem i odblokowanymi przyciskami', async () => {
  const dok = dokument();
  const k = klient();
  const s = schowek();
  let wlaczono = 0;
  const el = BM.karta(dok, { sb: k.sb, konto: KONTO, schowek: s, teraz: T('2026-12-17T10:00:00Z'), poWlaczeniu: () => { wlaczono++; } });
  assert.deepEqual(klasy(el), ['st-karta', 'zg-karta']);
  assert.equal(el.attrs.role, 'group');
  assert.equal(el.attrs['aria-label'], 'Analiza Czesława');
  const tekst = el.wszystkie((e) => klasy(e).includes('zg-tekst'));
  assert.equal(tekst.length, 1);
  assert.equal(tekst[0].textContent, TEKST_FILIPA);
  const a = el.wszystkie((e) => e.tag === 'a')[0];
  assert.deepEqual([a.textContent, a.href, a.target, a.rel], ['Więcej', 'privacy.html#zdrowie', '_blank', 'noopener']);
  const tak = przycisk(el, 'Włącz');
  const nie = przycisk(el, 'Nie teraz');
  assert.deepEqual(klasy(tak), ['st-przycisk', 'zg-wlacz']);
  assert.deepEqual(klasy(nie), ['st-przycisk', 'st-przycisk--drugi', 'zg-nie-teraz']);
  assert.equal(tak.type, 'button');
  const blad = el.wszystkie((e) => klasy(e).includes('zg-blad'))[0];
  assert.equal(blad.hidden, true);
  assert.equal(blad.attrs.role, 'alert');
  const p = klik(tak);
  assert.ok(tak.disabled && nie.disabled, 'w trakcie zapisu oba przyciski wyłączone (bez podwójnego zapisu)');
  await p;
  assert.equal(wlaczono, 1);
  assert.deepEqual(k.rpc(), [['rpc', 'zgody_wyraz', { p_numery: [1, 2], p_wersja: 'analiza-czeslawa-1' }]]);
  assert.deepEqual(s.zapisy, [], '„Włącz” nie zapisuje dnia odłożenia');

  const kz = klient({ rpcBlad: true });
  let w2 = 0;
  const el2 = BM.karta(dok, { sb: kz.sb, konto: KONTO, schowek: schowek(), poWlaczeniu: () => { w2++; } });
  await klik(przycisk(el2, 'Włącz'));
  const b2 = el2.wszystkie((e) => klasy(e).includes('zg-blad'))[0];
  assert.equal(w2, 0);
  assert.equal(b2.hidden, false);
  assert.equal(b2.textContent, 'Nie udało się zapisać. Spróbuj ponownie.');
  assert.ok(!przycisk(el2, 'Włącz').disabled && !przycisk(el2, 'Nie teraz').disabled);
});

test('(16) „Nie teraz”: nic w bazie, tylko dzień w pamięci przeglądarki (osobno dla konta); w profilu nawet tego nie', async () => {
  const dok = dokument();
  const k = klient();
  const s = schowek();
  let odlozono = 0;
  const el = BM.karta(dok, { sb: k.sb, konto: KONTO, schowek: s, teraz: T('2026-12-17T23:30:00Z'), poOdlozeniu: () => { odlozono++; } });
  await klik(przycisk(el, 'Nie teraz'));
  assert.equal(odlozono, 1);
  assert.deepEqual(k.wywolania, [], 'żadnego wywołania bazy');
  assert.deepEqual(s.zapisy, [['bm_analiza_nie_teraz_' + KONTO, '2026-12-18']], 'dzień w Warszawie (23:30 UTC = 00:30 następnego dnia)');
  assert.equal(BM.odlozonaDnia(s, KONTO), '2026-12-18');
  assert.equal(BM.odlozonaDnia(s, 'inne-konto'), '', 'inne konto na tym samym urządzeniu widzi kartę');
  const s2 = schowek();
  const el2 = BM.karta(dok, { sb: k.sb, konto: KONTO, schowek: s2, odkladaj: false, poOdlozeniu: () => { odlozono++; } });
  await klik(przycisk(el2, 'Nie teraz'));
  assert.equal(odlozono, 2);
  assert.deepEqual(s2.zapisy, []);
  const zablokowany = schowek({ rzuca: true });
  const el3 = BM.karta(dok, { sb: k.sb, konto: KONTO, schowek: zablokowany, poOdlozeniu: () => { odlozono++; } });
  await klik(przycisk(el3, 'Nie teraz'));
  assert.equal(odlozono, 3, 'zablokowana pamięć przeglądarki nie psuje „Nie teraz”');
  assert.equal(BM.odlozonaDnia(zablokowany, KONTO), '');
  assert.equal(BM.odlozonaDnia(null, KONTO), '');
});

test('(17) czyPokazacKarte: tylko przy analizie na pewno wyłączonej i nieodłożonej tego dnia', () => {
  const t = new Date('2026-12-17T12:00:00Z');
  assert.equal(BM.czyPokazacKarte({ wlaczona: false }, '', t), true);
  assert.equal(BM.czyPokazacKarte({ wlaczona: false }, '2026-12-16', t), true, 'odłożona wczoraj = dziś znowu');
  assert.equal(BM.czyPokazacKarte({ wlaczona: false }, '2026-12-17', t), false);
  assert.equal(BM.czyPokazacKarte({ wlaczona: true }, '', t), false);
  assert.equal(BM.czyPokazacKarte({ wlaczona: null }, '', t), false, 'nie wiadomo = bez karty');
  assert.equal(BM.czyPokazacKarte(null, '', t), false);
});

test('(18) przedPytaniem (ekran Czesława): karta, „Nie teraz” do końca dnia, następnego dnia znowu; „Włącz” otwiera pytanie', async () => {
  const dok = dokument();
  const kont = dok.createElement('div');
  const k = klient();
  const s = schowek();
  const zdarzenia = [];
  let teraz = new Date('2026-12-17T08:00:00Z');
  const o = { sb: k.sb, konto: KONTO, schowek: s, teraz: () => teraz, poWlaczeniu: () => zdarzenia.push('wlaczona'), poOdlozeniu: () => zdarzenia.push('odlozona') };
  assert.equal(await BM.przedPytaniem(kont, o), 'karta');
  assert.equal(kont.children.length, 1);
  assert.equal(kont.children[0].wszystkie((e) => klasy(e).includes('zg-tekst'))[0].textContent, TEKST_FILIPA);
  await klik(przycisk(kont, 'Nie teraz'));
  assert.deepEqual(zdarzenia, ['odlozona']);
  assert.equal(kont.children.length, 0, 'karta znika, pytanie idzie dalej');
  teraz = new Date('2026-12-17T22:59:00Z');
  assert.equal(await BM.przedPytaniem(kont, o), 'odlozona', 'ten sam dzień w Warszawie: bez karty');
  assert.equal(kont.children.length, 0);
  teraz = new Date('2026-12-17T23:00:00Z');
  assert.equal(await BM.przedPytaniem(kont, o), 'karta', 'północ w Warszawie: karta wraca');
  await klik(przycisk(kont, 'Włącz'));
  assert.deepEqual(zdarzenia, ['odlozona', 'wlaczona']);
  assert.equal(kont.children.length, 0);
  assert.deepEqual(k.aktywne().sort(), [1, 2]);
  assert.equal(await BM.przedPytaniem(kont, o), 'wlaczona');
  assert.equal(kont.children.length, 0);
  assert.equal(await BM.przedPytaniem(dok.createElement('div'), { sb: klient({ stanBlad: true }).sb, konto: KONTO, schowek: schowek() }), 'nie-wiadomo');
  assert.deepEqual(k.rpc().map((r) => r[1]), ['zgody_wyraz'], 'jedno wywołanie zapisu przez cały przebieg');
});

test('(19) przełącznik w profilu: schowany, dopóki nie wiadomo; włączenie tylko przez kartę z tekstem zgody; wyłączenie od razu jednym kliknięciem', async () => {
  const dok = dokument();
  const kont = dok.createElement('div');
  const k = klient();
  const komunikaty = [];
  const pk = BM.przelacznik(kont, { sb: k.sb, konto: KONTO, komunikat: (t) => komunikaty.push(t) });
  assert.equal(kont.hidden, true, 'przed odczytem stanu schowany');
  const et = kont.children[0];
  assert.deepEqual(klasy(et), ['st-przelacznik', 'zg-przelacznik']);
  assert.equal(et.tag, 'label');
  const we = et.children[0];
  assert.deepEqual([we.tag, we.type, we.attrs.role], ['input', 'checkbox', 'switch']);
  assert.deepEqual(klasy(et.children[1]), ['st-przelacznik-suwak']);
  assert.equal(et.children[1].attrs['aria-hidden'], 'true');
  assert.equal(et.textContent, 'Analiza Czesława');
  assert.equal(kont.children[1].textContent, BM.PROFIL.opis);
  assert.deepEqual([kont.children[2].tag, kont.children[2].textContent, kont.children[2].href], ['a', 'Polityka prywatności', 'privacy.html#zdrowie']);
  const miejsce = kont.children[3];

  await pk.odswiez();
  assert.equal(kont.hidden, false);
  assert.equal(we.checked, false);
  assert.equal(await klikPrzelacznik(we), 'cofniete', 'klik nie włącza bez karty');
  assert.equal(we.checked, false);
  assert.deepEqual(k.rpc(), [], 'sam klik w przełącznik niczego nie zapisuje');
  assert.equal(miejsce.children.length, 1, 'pod przełącznikiem karta z tekstem zgody');
  assert.equal(dok.aktywny, miejsce.children[0], 'fokus na karcie');
  assert.equal(await klikPrzelacznik(we), 'cofniete');
  assert.equal(miejsce.children.length, 1, 'drugi klik nie dokłada drugiej karty');
  await klik(przycisk(miejsce, 'Nie teraz'));
  assert.equal(miejsce.children.length, 0);
  assert.equal(dok.aktywny, we, 'po „Nie teraz” fokus wraca na przełącznik (karta z fokusem znika)');
  assert.deepEqual(k.wywolania, [['from', k.wywolania[0][1]]], '„Nie teraz” w profilu: nic w bazie');

  await klikPrzelacznik(we);
  assert.equal(dok.aktywny, miejsce.children[0]);
  await klik(przycisk(miejsce, 'Włącz'));
  assert.equal(we.checked, true);
  assert.equal(miejsce.children.length, 0);
  assert.equal(dok.aktywny, we, 'po „Włącz” fokus wraca na przełącznik');
  assert.deepEqual(komunikaty, ['Analiza Czesława włączona']);
  assert.deepEqual(k.aktywne().sort(), [1, 2]);

  assert.equal(await klikPrzelacznik(we), 'zmienione', 'wyłączenie bez karty i bez pytania');
  assert.equal(we.checked, false);
  assert.deepEqual(k.aktywne(), []);
  assert.deepEqual(komunikaty, ['Analiza Czesława włączona', 'Analiza Czesława wyłączona']);
  assert.deepEqual(k.rpc().map((r) => r[1]), ['zgody_wyraz', 'zgody_wycofaj']);
  assert.equal(we.disabled, false);
});

test('(20) przełącznik: nieudane wycofanie zostawia włączony z komunikatem; stan z bazy przy każdym otwarciu Ustawień; nie wiadomo = schowany', async () => {
  const dok = dokument();
  const kont = dok.createElement('div');
  const k = klient({ aktywne: [1, 2] });
  const komunikaty = [];
  const pk = BM.przelacznik(kont, { sb: k.sb, konto: KONTO, komunikat: (t) => komunikaty.push(t) });
  const we = kont.children[0].children[0];
  await pk.odswiez();
  assert.equal(we.checked, true);
  const zly = klient({ aktywne: [1, 2], rpcBlad: true });
  const kont2 = dok.createElement('div');
  const pk2 = BM.przelacznik(kont2, { sb: zly.sb, konto: KONTO, komunikat: (t) => komunikaty.push(t) });
  const we2 = kont2.children[0].children[0];
  await pk2.odswiez();
  await klikPrzelacznik(we2);
  assert.equal(we2.checked, true, 'zgoda nadal jest w bazie, więc przełącznik też');
  assert.deepEqual(komunikaty, ['Nie udało się zapisać. Spróbuj ponownie.']);
  k.ustaw([1]);
  await pk.odswiez();
  assert.equal(we.checked, false, 'zgoda 2 wycofana gdzie indziej: przełącznik pokazuje stan bazy');
  const kont3 = dok.createElement('div');
  const pk3 = BM.przelacznik(kont3, { sb: klient({ stanBlad: true }).sb, konto: KONTO });
  await pk3.odswiez();
  assert.equal(kont3.hidden, true, 'przed migracją (brak tabeli) wiersza nie widać');
  assert.equal(await klikPrzelacznik(kont3.children[0].children[0]), 'cofniete');
  assert.equal(kont3.children[3].children.length, 0, 'bez stanu nie ma karty');
});

/* ── 4. CSS i profil.html ────────────────────────────────────────────── */
test('(21) CSS: tylko tokeny wzornika, pismo od 12 px, link i przyciski z celem dotyku od 44 px', () => {
  assert.doesNotMatch(CSS, /#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d|hsla?\(/, 'bez literałów kolorów');
  for (const m of CSS.matchAll(/font: \d{3} (\d+)px/g)) assert.ok(Number(m[1]) >= 12, 'pismo ' + m[1] + ' px');
  assert.match(CSS, /\.zg-wiecej \{ display: inline-flex; align-items: center; min-height: 44px; min-width: 44px;/, '„Więcej” ma 42 px tekstu: cel 44 × 44');
  assert.match(CSS, /\n\.zg-przelacznik \{ position: relative; \}\n/, 'ukryte pole wzornika liczy się od etykiety, nie od nieprzewijanej nakładki Ustawień');
  assert.match(CSS, /\.zg-przyciski \.st-przycisk \{ flex: 1 1 120px; \}/);
  assert.match(CSS, /\.zg-wiersz\[hidden\], \.zg-blad\[hidden\] \{ display: none; \}/, 'hidden działa mimo display z klas');
  assert.doesNotMatch(CSS, /!important/);
});

test('(22) profil.html: moduł i CSS raz, wiersz w grupie Prywatność, wywołanie w openSettings, konto = auth.uid() (_myUserId), nie athletes.id', () => {
  assert.equal((PROFIL.match(/<script src="js\/zgoda-analizy\.mjs"><\/script>/g) || []).length, 1);
  assert.equal((PROFIL.match(/<link rel="stylesheet" href="css\/zgoda-analizy\.css">/g) || []).length, 1);
  const grupa = PROFIL.slice(PROFIL.indexOf('<div class="st-group" id="grupa-prywatnosc">'), PROFIL.indexOf('<div class="st-group" id="grupa-blokady"'));
  assert.ok(grupa.length > 100);
  assert.match(grupa, /<div id="zg-analiza" class="zg-wiersz" hidden><\/div>/);
  assert.equal((PROFIL.match(/id="zg-analiza"/g) || []).length, 1);
  const os = PROFIL.slice(PROFIL.indexOf('function openSettings() {'), PROFIL.indexOf('function pokazBezpieczenstwo() {'));
  assert.match(os, /\n  if \(typeof pokazZgodeAnalizy === 'function'\) pokazZgodeAnalizy\(\);/, 'wywołanie jak pokazBezpieczenstwo (testy wycinające openSettings nie mają tej funkcji)');
  const f = PROFIL.slice(PROFIL.indexOf('function pokazZgodeAnalizy() {'), PROFIL.indexOf('/* blizna-508: Zablokowane konta w Ustawieniach.'));
  assert.match(f, /if \(!_isOwnProfile \|\| !_myId \|\| !_myUserId \|\| !window\.BM_ZGODA_ANALIZY\) \{ el\.hidden = true; return; \}/);
  assert.match(f, /konto: _myUserId/);
  assert.doesNotMatch(f, /konto: _myId\b|_targetId/);
  assert.match(f, /komunikat: function \(t\) \{ showToast\(t\); \}/);
  assert.doesNotMatch(PROFIL, /akceptuj[eę] polityk/i);
});

test('(23) profil.html: pokazZgodeAnalizy na własnym profilu tworzy przełącznik raz i odświeża przy każdym otwarciu; cudzy profil i konto bez zawodnika = schowane', () => {
  const zrodlo = PROFIL.slice(PROFIL.indexOf('var _zgodaAnalizy = null;'), PROFIL.indexOf('/* blizna-508: Zablokowane konta w Ustawieniach.'));
  function uruchom(stan) {
    const el = { hidden: false };
    const wolania = { przelacznik: [], odswiez: 0 };
    const okno = { BM_ZGODA_ANALIZY: stan.bezModulu ? undefined : { przelacznik(k, o) { wolania.przelacznik.push([k, o]); return { odswiez() { wolania.odswiez++; } }; } } };
    const toasty = [];
    const f = new Function('document', 'window', 'sb', 'showToast', '_isOwnProfile', '_myId', '_myUserId',
      zrodlo + '\nreturn function () { pokazZgodeAnalizy(); };');
    const wolaj = f({ getElementById: (id) => (id === 'zg-analiza' ? el : null) }, okno, { klient: 1 }, (t) => toasty.push(t), stan.wlasny, stan.myId, stan.userId);
    return { el, wolania, wolaj, toasty };
  }
  const w = uruchom({ wlasny: true, myId: 'a-1', userId: 'u-1' });
  w.wolaj(); w.wolaj();
  assert.equal(w.wolania.przelacznik.length, 1, 'jeden przełącznik na stronę');
  assert.equal(w.wolania.odswiez, 2, 'stan z bazy przy każdym otwarciu');
  assert.equal(w.wolania.przelacznik[0][1].konto, 'u-1');
  assert.deepEqual(w.wolania.przelacznik[0][1].sb, { klient: 1 });
  w.wolania.przelacznik[0][1].komunikat('x');
  assert.deepEqual(w.toasty, ['x']);
  for (const s of [{ wlasny: false, myId: 'a-1', userId: 'u-1' }, { wlasny: true, myId: null, userId: 'u-1' }, { wlasny: true, myId: 'a-1', userId: null }, { wlasny: true, myId: 'a-1', userId: 'u-1', bezModulu: true }]) {
    const c = uruchom(s);
    c.wolaj();
    assert.equal(c.el.hidden, true, JSON.stringify(s));
    assert.equal(c.wolania.przelacznik.length, 0, JSON.stringify(s));
  }
});
