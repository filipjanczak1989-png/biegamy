// Blizna #524 (8.12.2026) — raport moderacji zdjęć we Wpisach (tools/wpisy-moderacja-raport.sh): koszt miesiąca vs MODERACJA_BUDZET_USD,
// wyniki z 7 dni (zatwierdzone / odrzucone / niepewne / błąd), serie odrzuceń per konto jako same liczby. Tylko odczyt, bez id kont.
// Pilnuje, żeby koszt w raporcie liczył się tak samo jak budżet w EF wpis-zdjecie (ceny, nieznany model, próg 80 %, wiersze prób).
// Bez sieci i bez bazy: liczby na bazie sprawdza tools/wpisy-moderacja-raport-test.sh (transakcja wycofana).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const { wyjmij, formatuj, budzetZTekstu } = require(path.join(KORZEN, 'tools/wpisy-moderacja-raport.cjs'));
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

const RAPORT = {
  miesiac_od: '2026-11-30T23:00:00+00:00', koszt_usd: 4.25, proby_miesiaca: 31, tok_we: 900000, tok_wy: 32000, ostrzezenie_80_w_miesiacu: true,
  tydzien: { zatwierdzone: 12, odrzucone: 3, niepewne: 2, blad: 1, limit_doby: 4, budzet: 0, konta: 6 },
  kategorie_tygodnia: { 'tablice_rejestracyjne:tak': 2, 'dzieci:niepewne': 2, 'dzieci:tak': 1 },
  serie: { s1: 2, s2: 1, s3: 1, najdluzsza: 4, zablokowane_dzis: 1 },
};

test('(1) wyjście CLI: JSON po napisie „Using workdir”, tablica wierszy albo { rows }, raport jako obiekt albo tekst; brak raportu = null', () => {
  assert.deepEqual(wyjmij('Using workdir C:/x\nInitialising login role...\n' + JSON.stringify([{ raport: RAPORT }])), RAPORT);
  assert.deepEqual(wyjmij(JSON.stringify({ rows: [{ raport: JSON.stringify(RAPORT) }] })), RAPORT);
  for (const zle of ['', 'unexpected status 400: błąd', '[]', '[{"inne": 1}]', '{"rows": []}', 'Using workdir [x']) assert.equal(wyjmij(zle), null, zle);
});

test('(2) tekst raportu: koszt z budżetem i procentem, wyniki 7 dni, kategorie, serie; same liczby, bez id kont', () => {
  const t = formatuj(RAPORT, 5);
  for (const s of ['Miesiąc (od 2026-11-30, czas Warszawy):', 'koszt 4.25 USD z 5.00 USD (85 %)', '⚠️ ponad 80 % budżetu',
    'próby 31, tokeny wejścia 900000, wyjścia 32000', 'wpis ostrzeżenia 80 % w logu: tak',
    'zatwierdzone 12, odrzucone 3, niepewne 2, błąd 1', 'odmowy przed modelem: limit doby 4, budżet 0; kont z próbą 6',
    'kategorie odrzuceń: dzieci:niepewne 2, dzieci:tak 1, tablice_rejestracyjne:tak 2',
    '1: 2, 2: 1, 3 i więcej: 1; najdłuższa seria 4', 'zablokowane dziś (3 odrzucone z rzędu od początku doby): 1']) assert.ok(t.includes(s), 'brak: ' + s);
  assert.doesNotMatch(t, UUID);
  assert.doesNotMatch(formatuj(RAPORT, 10), /⚠️/, '42 % bez ostrzeżenia');
  const pelny = formatuj({ ...RAPORT, koszt_usd: 5 }, 5);
  assert.ok(pelny.includes('(100 %)') && pelny.includes('budżet wyczerpany: zdjęcia WYŁĄCZONE') && !pelny.includes('ponad 80'));
  assert.ok(formatuj({ ...RAPORT, koszt_usd: 4 }, 5).includes('⚠️ ponad 80 % budżetu'), 'równo 80 % to już ostrzeżenie, jak w EF');
  assert.ok(formatuj(RAPORT, 0).includes('koszt 4.25 USD (budżet nieznany'));
  const pusty = formatuj({}, 5);
  assert.ok(pusty.includes('koszt 0.00 USD z 5.00 USD (0 %)') && pusty.includes('kategorie odrzuceń: brak') && pusty.includes('zatwierdzone 0, odrzucone 0, niepewne 0, błąd 0'));
});

test('(3) zgodność z EF wpis-zdjecie: budżet z tekstu jak budzetZEnv, próg 80 %, ceny i nieznany model w SQL jak CENY w budzet.mjs', async () => {
  const ef = await import(pathToFileURL(path.join(KORZEN, 'supabase/functions/wpis-zdjecie/budzet.mjs')).href);
  for (const w of ['5', ' 5 ', '5,5', '', undefined, 'abc', '-1', '0', 'Infinity', '7.25']) assert.equal(budzetZTekstu(w), ef.budzetZEnv(w), String(w));
  assert.equal(ef.PROG_OSTRZEZENIA, 0.8);
  const sql = czytaj('tools/wpisy-moderacja-raport.sql'), budzet = czytaj('supabase/functions/wpis-zdjecie/budzet.mjs');
  const ceny = [...sql.matchAll(/\('(claude-[a-z0-9-]+)', ([0-9.]+)::numeric, ([0-9.]+)::numeric\)/g)].map((m) => [m[1], [Number(m[2]), Number(m[3])]]);
  assert.deepEqual(Object.fromEntries(ceny), ef.CENY);
  const nieznany = budzet.match(/const CENA_NIEZNANEGO = \[(\d+), (\d+)\];/);
  assert.ok(sql.includes('coalesce(c.we, ' + nieznany[1] + ')') && sql.includes('coalesce(c.wy, ' + nieznany[2] + ')'), 'nieznany model jak w EF');
  assert.ok(sql.includes("l.wynik in ('zatwierdzone', 'odrzucone', 'blad')"), 'koszt z tych samych wierszy co logiMiesiaca w EF');
  assert.ok(czytaj('supabase/functions/_shared/wpisy-zdjecia-baza.mjs').includes('.in("wynik", ["zatwierdzone", "odrzucone", "blad"])'));
  assert.ok(sql.includes("(date_trunc('month', now() at time zone 'Europe/Warsaw')) at time zone 'Europe/Warsaw' as od_miesiaca"), 'miesiąc od północy w Warszawie');
  const lim = czytaj('supabase/migrations/20261254_wpisy_zdjecia_baza.sql');
  assert.ok(lim.includes("v_od timestamptz := (date_trunc('day', now() at time zone 'Europe/Warsaw')) at time zone 'Europe/Warsaw';") && lim.includes('when v_rzad >= 3 then'));
  assert.ok(sql.includes('count(*) filter (where seria_dzis >= 3) as zablokowane_dzis'), '„zablokowane dziś” jak limit odrzuceń w wpis_zdjecie_limity');
});

test('(4) tylko odczyt i bez id kont: transakcja read only z rollback, wynik bez athlete_id, skrypt bez zapisu; test bazy wycina to samo zapytanie', () => {
  const sql = czytaj('tools/wpisy-moderacja-raport.sql'), sh = czytaj('tools/wpisy-moderacja-raport.sh');
  assert.match(sql, /^begin;\nset transaction read only;\n/m);
  assert.match(sql, /\nrollback;\n$/);
  assert.doesNotMatch(sql, /\bcommit\b/i);
  const kod = sql.split('\n').filter((l) => !l.startsWith('--')).join('\n');
  assert.doesNotMatch(kod, new RegExp('\\b(insert|update|de' + 'lete|dr' + 'op|alter|create|gr' + 'ant|re' + 'voke|truncate)\\b', 'i'));
  const wynik = sql.slice(sql.indexOf('select jsonb_build_object('));
  assert.doesNotMatch(wynik, /'athlete_id'|'konto'|'konta_id'/, 'id kont nie trafia do wyniku');
  assert.match(sql, /count\(distinct l\.athlete_id\)/, 'konta tylko policzone');
  assert.match(sh, /supabase db query --linked --workdir "\$\{BM_SB_WORKDIR:-\$HOME\/\.cache\/sb-audit\}" -o json -f "\$\(pwd -W 2>\/dev\/null \|\| pwd\)\/tools\/wpisy-moderacja-raport\.sql"/, 'ścieżka absolutna do -f');
  assert.match(sh, /BUDZET="\$\{1:-\$\{MODERACJA_BUDZET_USD:-\}\}"/);
  assert.doesNotMatch(sh, /secrets (set|unset)|functions deploy|db push|migration/);
  const tsh = czytaj('tools/wpisy-moderacja-raport-test.sh');
  assert.ok(tsh.includes("sed -n '/^with$/,/^) as raport;$/p'"), 'test bazy bierze zapytanie z pliku raportu');
  assert.ok(sql.includes('\nwith\n') && sql.includes('\n) as raport;\n'), 'znaczniki wycięcia są w raporcie');
  assert.match(tsh, /echo 'rollback;'; \} > "\$TMP"/);
  assert.match(czytaj('tools/wpisy-moderacja-raport-test-asercje.sql'), /TESTY RAPORTU MODERACJI ZIELONE: 20 asercji/);
  for (const p of ['tools/wpisy-moderacja-raport.sql', 'tools/wpisy-moderacja-raport-test.sql', 'tools/wpisy-moderacja-raport-test-asercje.sql', 'tools/wpisy-moderacja-raport.cjs', 'tools/wpisy-moderacja-raport.sh']) {
    const t = czytaj(p);
    assert.doesNotMatch(t, UUID, p + ': UUID'); assert.doesNotMatch(t, /[\w.+-]+@[\w-]+\.[a-z]{2,}/i, p + ': e-mail');
  }
});
