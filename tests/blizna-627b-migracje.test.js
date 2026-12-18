/* BLIZNA 627b (4): cztery migracje paczki 627b i ich testy po skutku (decyzje Filipa 17.12.2026, pkt 1, 5, 9 i zgody razem z kontem).
   20261281 delete_my_account kasuje zgody konta i zeruje pola intervals_*; 20261282 kolumny icu_zrodlo i icu_urzadzenie ze strażnikiem pól trenera;
   20261283 porządki wellness (nieodwracalne); 20261284 kasacja kluczy API od 31.12.2026 (strażnik daty: blizna-627b-klucze-api).
   Pilnuje kształtu, który chroni bazę: jedna transakcja z komunikatem jako SELECT po commit, wycofanie usuwa dokładnie to, co migracja wstawia,
   testy w tools/ zawsze kończą się rollback (żadnego commit), bez db push i bez "| grep -q" pod pipefail, bez danych osób w repo publicznym. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { maNazwisko } = require('./_nazwisko.js');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r/g, '');
const M = 'supabase/migrations/';
const PACZKA = [
  { nr: '20261281', mig: '20261281_usuwanie_konta_zgody_intervals.sql', test: 'usuwanie-zgody-test', przed: false, wycofanie: 'zmienia' },
  { nr: '20261282', mig: '20261282_treningi_zrodlo_urzadzenie.sql', test: 'zrodlo-zegarka-test', przed: false, wycofanie: 'zmienia' },
  { nr: '20261283', mig: '20261283_wellness_porzadki.sql', test: 'wellness-porzadki-test', przed: true, wycofanie: 'opis' },
  { nr: '20261284', mig: '20261284_intervals_klucze_api_kasacja.sql', test: 'klucze-api-test', przed: true, wycofanie: 'opis' },
];
const wyc = (p) => p.mig.replace(p.nr + '_', p.nr + '_WYCOFANIE_');
const bezKomentarzy = (s) => s.replace(/--[^\n]*/g, '');

/** wartość deklaracji „nazwa text := literał [|| literał]…;” z bloku DO (literały '…' i E'…' z ucieczkami) */
function napisSql(sql, nazwa) {
  const m = new RegExp('(?<![A-Za-z0-9_])' + nazwa + '\\s+text\\s*:=\\s*').exec(sql);
  assert.ok(m, 'deklaracja ' + nazwa);
  let i = m.index + m[0].length, wynik = '';
  for (;;) {
    while (/\s/.test(sql[i])) i++;
    const e = sql[i] === 'E'; if (e) i++;
    assert.equal(sql[i], "'", nazwa + ': literał'); i++;
    for (;;) {
      const c = sql[i];
      assert.ok(c !== undefined, nazwa + ': niedomknięty literał');
      if (c === "'" && sql[i + 1] === "'") { wynik += "'"; i += 2; continue; }
      if (c === "'") { i++; break; }
      if (e && c === '\\') { const n = sql[i + 1]; wynik += n === 'n' ? '\n' : n; i += 2; continue; }
      wynik += c; i++;
    }
    while (/\s/.test(sql[i])) i++;
    if (sql.startsWith('||', i)) { i += 2; continue; }
    assert.equal(sql[i], ';', nazwa + ': koniec deklaracji');
    return wynik;
  }
}
/** „a = NULL, b = false,” → { a: null, b: false } */
function polaSql(lista) {
  const o = {};
  for (const kaw of lista.split(',').map((s) => s.trim()).filter(Boolean)) {
    const p = /^([a-z_]+) = (NULL|null|false)$/.exec(kaw); assert.ok(p, 'przypisanie: ' + kaw);
    o[p[1]] = p[2] === 'false' ? false : null;
  }
  return o;
}
let ICU = null;
test.before(async () => { ICU = await import(pathToFileURL(path.join(KORZEN, 'supabase/functions/_shared/intervals-zapytanie.mjs')).href); });

test('(1) pliki: każda migracja ma wycofanie i test po skutku; numery tylko w tej paczce; ścieżka absolutna, nigdy db push', () => {
  const wszystkie = fs.readdirSync(path.join(KORZEN, M));
  for (const p of PACZKA) {
    assert.deepEqual(wszystkie.filter((f) => f.startsWith(p.nr + '_')).sort(), [wyc(p), p.mig].sort(), p.nr + ': numer zajęty tylko przez tę paczkę');
    const sh = 'tools/' + p.test + '.sh';
    for (const f of [sh, 'tools/' + p.test + '.sql'].concat(p.przed ? ['tools/' + p.test + '-przed.sql'] : [])) assert.ok(fs.existsSync(path.join(KORZEN, f)), f);
    const t = czytaj(sh), m = czytaj(M + p.mig);
    assert.ok(t.includes(M + p.mig), sh + ': domyślny plik migracji');
    if (p.wycofanie === 'zmienia') assert.ok(t.includes('WYC=' + M + wyc(p)), sh + ': plik wycofania');
    assert.ok(m.includes('tools/' + p.test + '.sh'), p.mig + ': nagłówek wskazuje test');
    for (const f of [p.mig, wyc(p)]) {
      const r = czytaj(M + f).match(/supabase db query --linked --workdir ~\/\.cache\/sb-audit -f "([^"]+)"/);
      assert.ok(r && r[1] === 'C:/Users/ja/biegamy-627b/' + M + f, f + ': ścieżka absolutna do tego pliku');
      assert.doesNotMatch(czytaj(M + f), /db push/, f);
    }
  }
});

test('(2) kształt: jedno begin; i jedno commit; w migracji, lock_timeout, komunikat jako SELECT po commit; bez raise notice i bez <>', () => {
  for (const p of PACZKA) {
    for (const [f, rodzaj] of [[p.mig, 'migracja'], [wyc(p), p.wycofanie]]) {
      const s = czytaj(M + f), linie = s.split('\n');
      const tx = linie.filter((l) => /^\s*(begin|commit|end|rollback|abort|start\s+transaction)\s*;/i.test(l));
      if (rodzaj === 'opis') { assert.deepEqual(tx, [], f + ': wycofanie bez transakcji'); assert.doesNotMatch(bezKomentarzy(s), /\b(insert|update|delete|alter|drop|create|execute)\b/i, f + ': niczego nie zmienia'); }
      else {
        assert.deepEqual(tx, ['begin;', 'commit;'], f + ': transakcja z gołymi begin;/commit; (test zdejmuje je sedem)');
        assert.equal(linie[linie.indexOf('begin;') + 1], "set local lock_timeout = '5s';", f);
      }
      const ost = linie.filter((l) => l.trim()).pop(), wynik = s.slice(s.lastIndexOf('\nselect ') + 1);
      assert.ok(/ as wynik;$/.test(ost) && wynik.startsWith("select '" + (rodzaj === 'migracja' ? 'ZASTOSOWANO ' : 'WYCOFAN') ), f + ': komunikat jako select na końcu');
      if (rodzaj !== 'opis') assert.ok(s.lastIndexOf('\ncommit;') < s.lastIndexOf('\nselect '), f + ': select po commit');
      assert.ok(wynik.includes(p.nr), f + ': numer w komunikacie');
      assert.doesNotMatch(s, /raise notice/i, f + ': notice nie dochodzi do Filipa');
      assert.doesNotMatch(bezKomentarzy(s), /<>|!=/, f + ': porównanie przez is distinct from');
    }
  }
});

test('(3) 20261281: wycofanie usuwa dokładnie dwa wstawione kawałki; pola konta = POLA_ROZLACZENIA; zgody kasowane po koncie z auth', () => {
  const m = czytaj(M + PACZKA[0].mig), w = czytaj(M + wyc(PACZKA[0]));
  const k1 = napisSql(m, 'k1'), n1 = napisSql(m, 'n1'), k2 = napisSql(m, 'k2'), n2 = napisSql(m, 'n2'), b1 = napisSql(w, 'b1'), b2 = napisSql(w, 'b2');
  assert.equal(b1 + k1, n1, 'blok zgód: wycofanie = migracja'); assert.equal(k2 + b2, n2, 'blok pól intervals: wycofanie = migracja');
  assert.equal(n1.split('\n')[0], 'DELETE FROM public.zgody              WHERE konto = v_uid;');
  assert.deepEqual(polaSql(b2), { ...ICU.POLA_ROZLACZENIA }, 'te same wartości co rozlacz() i delete-account (627a)');
  assert.ok(m.includes("position('" + b2.trim() + "' in src)"), 'samokontrola szuka pełnego bloku pól');
  assert.ok(m.includes("'DELETE FROM public.zgody              WHERE konto = v_uid;'"), 'samokontrola liczy blok zgód');
  assert.match(m, /if to_regclass\('public\.zgody'\) is null then/);
  assert.match(m, /p\.proconfig is distinct from array\['search_path=pg_catalog, public'\]/, 'security definer i search_path sprawdzone po zmianie');
  for (const s of [m, w]) assert.match(s, /select replace\(pg_get_functiondef\(p\.oid\), E'\\r\\n', E'\\n'\) into def from pg_proc p where p\.oid = to_regprocedure\('public\.delete_my_account\(\)'\);/, 'treść z bazy, nie z pamięci');
});

test('(4) 20261282: wycofanie zdejmuje dokładnie dwie linie strażnika; widok publiczny i anon bez nowych kolumn; kolejność przed wdrożeniem funkcji', () => {
  const m = czytaj(M + PACZKA[1].mig), w = czytaj(M + wyc(PACZKA[1]));
  const k = napisSql(m, 'k'), n = napisSql(m, 'n'), b = napisSql(w, 'b');
  assert.equal(k + b, n, 'strażnik: wycofanie = migracja');
  for (const kol of ['icu_zrodlo', 'icu_urzadzenie']) {
    assert.ok(b.includes('  if new.' + kol + ' is distinct from old.' + kol + " then zmienione := array_append(zmienione, '" + kol + "'); end if;"), kol + ': trener nie zmieni pola zawodnika');
    assert.match(m, new RegExp('alter table public\\.training_logs add column if not exists ' + kol + ' text;'));
    assert.match(w, new RegExp('alter table public\\.training_logs drop column if exists ' + kol + ';'));
  }
  assert.match(m, /table_name = 'public_training_logs'\s+and c\.column_name in \('icu_zrodlo', 'icu_urzadzenie'\)\) then\s+raise exception/, 'obcy nie widzi urządzenia');
  assert.match(m, /has_column_privilege\('anon', 'public\.training_logs', 'icu_zrodlo', 'select'\) or has_column_privilege\('anon', 'public\.training_logs', 'icu_urzadzenie', 'select'\)/);
  for (const s of [m, w]) { assert.ok(s.indexOf("notify pgrst, 'reload schema';") > 0 && s.indexOf("notify pgrst, 'reload schema';") < s.indexOf('\ncommit;'), 'PostgREST widzi kolumny od razu'); }
  assert.match(m, /^-- KOLEJNOŚĆ: migracja PRZED wdrożeniem funkcji 627b/m);
  assert.match(w, /^-- ⚠️ NAJPIERW wdrożyć intervals-sync i intervals-webhook sprzed 627b/m);
});

test('(5) 20261283: zeruje dokładnie cztery pola, których intervals-sync już nie pisze; puste wiersze z katalogu; nieodwracalne i tak opisane', () => {
  const m = czytaj(M + PACZKA[2].mig), sync = czytaj('supabase/functions/intervals-sync/index.ts');
  const zerowane = m.match(/update public\.wellness set ([^\n]+)\n/)[1].split(',').map((s) => s.trim().replace(/ = null$/, ''));
  assert.deepEqual(zerowane, ['weight', 'sleep_score', 'vo2max', 'spo2']);
  const znane = m.match(/c\.column_name in \(([^)]+)\)\) is distinct from 8/)[1].split(',').map((s) => s.trim().replace(/'/g, ''));
  const i = sync.indexOf('.map((d: any) => ({'), wiersz = sync.slice(i, sync.indexOf('}))', i));
  assert.ok(i > 0, 'wiersz wellness w intervals-sync');
  const pisane = [...wiersz.matchAll(/^\s*([a-z_]+)\s*[:,]/gm)].map((x) => x[1]);
  assert.deepEqual(pisane.filter((x) => znane.includes(x)).sort(), ['hrv', 'readiness', 'resting_hr', 'sleep_secs']);
  for (const z of zerowane) assert.ok(znane.includes(z) && !pisane.includes(z), z + ': znane i niepisane');
  const pomijane = m.match(/c\.column_name not in \(([^)]+)\);/)[1].split(',').map((s) => s.trim().replace(/'/g, ''));
  for (const p of pisane.filter((x) => !znane.includes(x))) assert.ok(pomijane.includes(p), p + ': kolumna techniczna nie trzyma wiersza');
  assert.match(m, /execute 'delete from public\.wellness where ' \|\| warunek;/);
  assert.match(m, /position\('resting_hr is null' in warunek\) = 0 or position\('readiness is null' in warunek\) = 0/, 'warunek zawiera pola, które zostają');
  assert.match(m, /^-- ⚠️ NIEODWRACALNE/m); assert.match(m, /^-- KOLEJNOŚĆ: po wdrożeniu intervals-sync z 627a/m);
  assert.match(czytaj(M + wyc(PACZKA[2])), /NIC nie przywraca/);
});

test('(6) testy po skutku: zawsze jedna transakcja zakończona rollback, migracja bez begin/commit, wynik ze zmiennej, -o json, bez commit w plikach SQL', () => {
  for (const p of PACZKA) {
    const sh = czytaj('tools/' + p.test + '.sh');
    assert.match(sh, /^set -euo pipefail$/m);
    assert.ok(sh.includes("bez_tx() { tr -d '\\r' < \"$1\" | sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^notify pgrst/d'; }"), p.test + ': migracja w teście bez własnego commit');
    assert.ok(sh.includes('SBQ() { supabase db query --linked --workdir "${BM_SB_WORKDIR:-$HOME/.cache/sb-audit}" -o json -f "$TMP" 2>&1 || true; }'), p.test + ': format jak u człowieka');
    assert.equal((sh.match(/echo 'begin;'/g) || []).length, 1, p.test); assert.equal((sh.match(/echo 'rollback;'/g) || []).length, 1, p.test);
    const kod = sh.split('\n').filter((l) => !/^\s*#/.test(l) && !l.startsWith('bez_tx() {')).join('\n');
    assert.doesNotMatch(kod, /commit|db push|\|\s*grep\s+-q/i, p.test + ': bez commit, db push i grep -q w potoku (poza komentarzem i sedem bez_tx)');
    assert.match(sh, /<<< "\$OUT"/, p.test + ': dopasowanie ze zmiennej');
    const pliki = ['tools/' + p.test + '.sql'].concat(p.przed ? ['tools/' + p.test + '-przed.sql'] : []);
    for (const f of pliki) {
      const s = czytaj(f);
      assert.deepEqual(s.split('\n').filter((l) => /^\s*(commit|end|rollback|abort)\s*;/i.test(l)), [], f + ': plik testu nie kończy transakcji');
    }
    const zielony = sh.match(/(TESTY [A-Z ]+ ZIELONE)/)[1];
    assert.ok(czytaj('tools/' + p.test + '.sql').includes("raise exception '" + zielony + ':'), p.test + ': zielony wynik też przerywa transakcję');
  }
});

test('(7) repo publiczne: bez UUID, adresów e-mail i nazwiska w migracjach, testach SQL i skryptach paczki', () => {
  const pliki = PACZKA.flatMap((p) => [M + p.mig, M + wyc(p), 'tools/' + p.test + '.sh', 'tools/' + p.test + '.sql'].concat(p.przed ? ['tools/' + p.test + '-przed.sql'] : []));
  for (const f of pliki) {
    const s = czytaj(f);
    assert.doesNotMatch(s, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, f + ': UUID');
    assert.doesNotMatch(s, /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[a-z]{2,}/, f + ': adres');
    assert.equal(maNazwisko(s), false, f);
  }
});
