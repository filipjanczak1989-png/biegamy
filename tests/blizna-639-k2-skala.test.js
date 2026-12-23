// Blizna #639 (23.12.2026) — ile treningów mogło zniknąć przez K2 (tools/k2-skala.{sql,sh,cjs}). Zapytanie ma być bezpieczne dla produkcji: tylko odczyt,
// limit czasu, wycofana transakcja, same liczby. Klasy sprawdza prawdziwy PostgreSQL uruchomiony na tym komputerze (tools/lokalny-postgres.cjs), nigdy
// baza połączona. Gdzie nie ma PostgreSQL, testy bazy się pomijają.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { formatuj } = require('../tools/k2-skala.cjs');
const { jest, uruchom } = require('../tools/lokalny-postgres.cjs');

const KORZEN = path.join(__dirname, '..');
const czytaj = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8').replace(/\r\n/g, '\n');
const kod = (t) => t.split('\n').map((l) => l.replace(/\s*--.*$/, '')).filter((l) => l.trim()).join('\n');
const ZAPYTANIE = czytaj('tools/k2-skala.sql');
const raport = (pg) => { const w = pg.sql(ZAPYTANIE).split('\n').filter((l) => l.startsWith('{')); assert.equal(w.length, 1); return JSON.parse(w[0]); };

const FUNKCJE = ['is_run_type', 'akcja_typ_liczy'].map((n) => czytaj('supabase/schema/funkcje/' + n + '.sql') + ';').join('\n');
const schemat = (typStartu) => `drop schema public cascade; create schema public; ${FUNKCJE}
  create table public.training_logs (id uuid primary key default gen_random_uuid(), athlete_id uuid, training_type text, distance_km numeric, duration text, logged_at timestamptz,
    created_at timestamptz, source text, external_source text, external_id text, external_type text);
  create table public.intervals_activities (athlete_id uuid, intervals_activity_id text, start_date_local ${typStartu}, moving_time integer);
  create table public.akcje (slug text, start date, koniec date);
  insert into public.akcje values ('dla-fabianka', '2026-11-08', null);`;

const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b', C = '00000000-0000-4000-8000-00000000000c';
const n = (x) => (x === null || x === undefined ? 'null' : "'" + x + "'");
const w = (t) => (t === null ? null : t + ' Europe/Warsaw');   // chwila podana zegarem polskim
let nr = 0;
/** Wiersz training_logs. Wpis człowieka ma południe dnia, bieg z zegarka prawdziwy start. */
function wiersz(kto, dzien, zapisany, o = {}) {
  const { km = 5, czas = '30:00', typ = 'Spokojny', source = 'manual', ext = 'app', id = 'k' + (++nr), start = dzien + ' 12:00', rodzaj = null } = o;
  return `insert into public.training_logs (athlete_id, training_type, distance_km, duration, logged_at, created_at, source, external_source, external_id, external_type)
    values ('${kto}', ${n(typ)}, ${km}, ${n(czas)}, ${n(w(start))}, ${n(w(zapisany))}, ${n(source)}, ${n(ext)}, ${n(id)}, ${n(rodzaj)});`;
}
const polaczony = (kto, dzien, zapisany, id, o = {}) => wiersz(kto, dzien, zapisany, { ext: 'intervals', id, ...o });
const szczegol = (kto, id, start, sek = 1810) => `insert into public.intervals_activities values ('${kto}', '${id}', '${start}', ${sek});`;
const zegarek = (kto, dzien, godzina, zapisany, o = {}) => wiersz(kto, dzien, zapisany, { source: 'intervals', ext: 'intervals', id: 'i' + (90000 + (++nr)), start: dzien + ' ' + godzina, rodzaj: 'Run', ...o });

test('(1) zapytanie: transakcja read only z limitem czasu, na końcu rollback, żadnego zapisu, bez id w wyniku', () => {
  const z = kod(ZAPYTANIE);
  assert.match(z, /^begin;\nset transaction read only;\nset local statement_timeout = '30s';\nset local lock_timeout = '2s';\nset local timezone = 'UTC';\nwith\n/);
  assert.match(z, /\) as raport;\nrollback;$/);
  assert.equal((z.match(/;/g) || []).length, 7, 'dokładnie siedem poleceń: początek, cztery ustawienia, odczyt i wycofanie');
  assert.doesNotMatch(z, /\b(insert|update|delete|truncate|alter|drop|create|grant|copy|call|do|commit|nextval|setval|pg_sleep|dblink|net)\b/i);
  const wynik = z.slice(z.indexOf('select jsonb_build_object('));
  assert.doesNotMatch(wynik, /'(id|athlete_id|dzien|created_at|logged_at)'/);
  assert.doesNotMatch(z, /full_name|email|comment|heart_rate|feel/, 'zapytanie nie czyta nazwisk, notatek ani tętna');
  const funkcje = [...new Set([...z.matchAll(/public\.([a-z_]+)\(/g)].map((x) => x[1]))].sort();
  assert.deepEqual(funkcje, ['akcja_typ_liczy', 'is_run_type'], 'z funkcji bazy tylko dwie listy typów');
  for (const f of funkcje) assert.match(czytaj('supabase/schema/funkcje/' + f + '.sql'), /IMMUTABLE/);
});

test('(2) runner: tylko produkcyjna komenda odczytu z repozytorium, bez zapisu na dysk', () => {
  const s = czytaj('tools/k2-skala.sh');
  assert.match(s, /supabase db query --linked --workdir "\$\{BM_SB_WORKDIR:-\$HOME\/\.cache\/sb-audit\}" -o json -f "\$\(pwd -W 2>\/dev\/null \|\| pwd\)\/tools\/k2-skala\.sql"/);
  assert.doesNotMatch(s, /db push|>\s*[^&/\s]/);
});

test('(3) klasy wpisów połączonych z zegarkiem, licznik akcji i strefa czasu', { skip: !jest && 'brak PostgreSQL' }, () => {
  const pg = uruchom();
  try {
    for (const typ of ['timestamptz', 'timestamp', 'text']) {
      pg.sql("set timezone='UTC';" + schemat(typ) + [
        polaczony(A, '2026-12-10', '2026-12-10 08:05', 'i1'), szczegol(A, 'i1', '2026-12-10T18:00:00'),                     // zniknął wieczorny bieg
        polaczony(A, '2026-12-11', '2026-12-11 19:00', 'i2'), szczegol(A, 'i2', '2026-12-11T18:00:00'),                     // ten sam
        polaczony(B, '2026-12-12', '2026-12-12 18:28:09', 'i3'), szczegol(B, 'i3', '2026-12-12T18:00:00'),                  // sekunda przed granicą (30:10 bez 2 min)
        polaczony(B, '2026-12-13', '2026-12-13 18:28:10', 'i4'), szczegol(B, 'i4', '2026-12-13T18:00:00'),                  // dokładnie granica
        polaczony(B, '2026-08-20', '2026-08-20 08:05', 'i5'), szczegol(B, 'i5', '2026-08-20T07:00:00'),                     // lato, czas lokalny
        polaczony(A, '2026-12-14', '2026-12-15 09:00', 'i6'),                                                              // wpisany następnego dnia
        polaczony(A, '2026-12-15', '2026-12-16 00:20', 'i7'),                                                              // po północy, ale bieg mógł się jeszcze nie skończyć
        polaczony(A, '2026-12-16', '2026-12-16 10:00', 'i8'), polaczony(A, '2026-12-17', '2026-12-17 13:00', 'i9'),
        polaczony(C, '2026-12-18', '2026-12-18 17:10', 'i10', { typ: 'Rower', km: 40, czas: '1:30:00' }),                    // rower nie liczy się w akcji
        polaczony(C, '2026-10-01', '2026-10-01 21:30', 'i11', { km: 8 }),                                                  // przed akcją
        polaczony(C, '2026-05-01', null, 'i12', { km: 12 }),
        szczegol(A, 'i6x', '2026-12-14T10:00:00'), szczegol(B, 'i8', '2026-12-16T18:00:00'),                                // szczegóły innego treningu i innego konta
        wiersz(A, '2026-12-10', '2026-12-10 09:00', { km: 7 }), polaczony(A, '2026-12-10', '2026-12-10 09:00', 'i13', { typ: '__badge__x' }), polaczony(A, '2026-12-10', '2026-12-10 09:00', 'i14', { km: 0 }),
      ].join('\n'));
      const r = raport(pg);
      assert.deepEqual(r.klasy, { zgubiony: { treningi: 2, konta: 2, km: 10 }, ten_sam: { treningi: 4, konta: 2, km: 20 }, mozliwy: { treningi: 5, konta: 2, km: 63 },
        bez_chwili_zapisu: { treningi: 1, konta: 1, km: 12 } }, typ);
      assert.deepEqual(r.polaczone, { treningi: 12, konta: 3, km: 105 });
      assert.deepEqual(r.pory, { do_12: 1, od_12_do_17: 1, od_17_do_21: 1, po_21: 2 });
      assert.deepEqual(r.akcja, { treningi: 5, km: 25 });
      assert.doesNotMatch(JSON.stringify(r), /[0-9a-f]{8}-[0-9a-f]{4}-|"i\d/);
    }
  } finally { pg.zamknij(); }
});

test('(4) częstość dwóch równych biegów i odwrotny błąd, także dla startów sprzed poprawki z 1.12', { skip: !jest && 'brak PostgreSQL' }, () => {
  const pg = uruchom();
  try {
    pg.sql("set timezone='UTC';" + schemat('timestamptz') + [
      zegarek(A, '2026-12-10', '07:00', '2026-12-10 07:35'), zegarek(A, '2026-12-10', '18:00', '2026-12-10 18:35', { czas: '31:00' }),     // dwa równe biegi
      zegarek(A, '2026-12-11', '07:00', '2026-12-11 07:35'), zegarek(A, '2026-12-11', '07:10', '2026-12-11 07:45'),                         // nakładają się: dubel, nie drugi bieg
      zegarek(B, '2026-12-12', '07:00', '2026-12-12 07:35', { km: 0.4, czas: '1:30' }), zegarek(B, '2026-12-12', '07:08', '2026-12-12 07:35', { km: 0.4, czas: '1:30' }),   // odcinki
      zegarek(B, '2026-12-13', '07:00', '2026-12-13 07:35'),                                                                               // jeden wpis po biegu
      wiersz(B, '2026-12-13', '2026-12-13 07:33'),
      zegarek(B, '2026-12-14', '18:00', '2026-12-14 19:30'), wiersz(B, '2026-12-14', '2026-12-14 08:05'), wiersz(B, '2026-12-14', '2026-12-14 19:00'),    // rano i wieczorem
      zegarek(B, '2026-12-15', '18:00', '2026-12-15 21:00'), wiersz(B, '2026-12-15', '2026-12-15 20:00'), wiersz(B, '2026-12-15', '2026-12-15 20:01'),    // oba wpisane wieczorem
      zegarek(B, '2026-12-16', '18:00', '2026-12-16 21:00'), wiersz(B, '2026-12-16', '2026-12-16 20:00', { czas: null }),                                 // bez czasu
      zegarek(B, '2026-12-17', '18:00', '2026-12-17 18:35'), wiersz(B, '2026-12-17', '2026-12-17 08:05'),                                                 // wpis sprzed biegu
      zegarek(B, '2026-12-18', '18:00', '2026-12-18 21:00'), wiersz(B, '2026-12-18', '2026-12-18 20:00', { czas: '45:00' }),                              // inny czas
      zegarek(B, '2026-12-19', '18:00', '2026-12-19 18:35'), wiersz(B, '2026-12-19', '2026-12-19 20:00'),                                                 // wpis po imporcie: człowiek już odpowiedział
      zegarek(B, '2026-12-20', '18:00', '2026-12-20 21:00'), wiersz(B, '2026-12-20', null),                                                               // bez chwili zapisu
      // Trzy pary, których raport nie liczy: rower obok biegu, wpis z inną liczbą km i wpis już połączony z innym biegiem.
      zegarek(C, '2026-12-13', '18:00', '2026-12-13 21:00'), wiersz(C, '2026-12-13', '2026-12-13 20:00', { typ: 'Rower' }), wiersz(C, '2026-12-13', '2026-12-13 20:00', { km: 6 }),
      polaczony(C, '2026-12-13', '2026-12-13 20:00', 'i77'),
      // Import sprzed poprawki: 17:00 polskiego czasu zapisane jako 17:00 UTC, czyli 18:00 w Warszawie. Bieg skończył się 17:30, wpis z 17:35.
      zegarek(B, '2026-11-20', '18:00', '2026-11-20 17:40'), wiersz(B, '2026-11-20', '2026-11-20 17:35'),
    ].join('\n'));
    const r = raport(pg);
    assert.deepEqual(r.czestosc, { dni: 12, dwa_rowne: 1 });
    assert.deepEqual(r.powtorki, { od_8_12: { jednoznaczne: { treningi: 2, km: 10 }, niejednoznaczne: { treningi: 3, km: 15 }, osobne: { treningi: 2, km: 10 } },
      wczesniej: { jednoznaczne: { treningi: 1, km: 5 } } });
    assert.deepEqual(r.polaczone, { treningi: 1, konta: 1, km: 5 });
    // Pusta baza też daje raport, a transakcja nie wpuszcza zapisu.
    pg.sql(schemat('timestamptz'));
    assert.deepEqual(raport(pg).klasy, {});
    assert.throws(() => pg.sql(ZAPYTANIE.replace('rollback;', "insert into public.akcje values ('x', null, null);\nrollback;")), /read-only transaction/);
  } finally { pg.zamknij(); }
});

test('(5) tekst raportu: górna granica, szacunek i odwrotny błąd, bez id', () => {
  const t = formatuj({ wpisy: 9000, polaczone: { treningi: 120, konta: 14, km: 900 }, klasy: { zgubiony: { treningi: 1, konta: 1, km: 5 }, mozliwy: { treningi: 40, konta: 9, km: 310.5 },
    ten_sam: { treningi: 70, konta: 12, km: 520 } }, pory: { do_12: 10, od_12_do_17: 5, od_17_do_21: 20, po_21: 5 }, akcja: { treningi: 30, km: 230 }, czestosc: { dni: 2000, dwa_rowne: 20 },
    powtorki: { od_8_12: { jednoznaczne: { treningi: 1, km: 5 }, niejednoznaczne: { treningi: 3, km: 21 } } } });
  assert.match(t, /drugi trening na pewno zniknął: 1 trening, 5 km, u 1 konta/);
  assert.match(t, /Górna granica \(bez dawnych wpisów\): 41 treningów, 315,5 km\./);
  assert.match(t, /Dla Fabianka brakuje najwyżej: 230 km \(30 treningów\)/);
  assert.match(t, /w 20 z 2000 dni z biegiem, więc z 40 niepewnych zniknęło około 0,4\./);
  assert.match(t, /od 8\.12\.2026: pasuje dokładnie jeden wpis 1 \(5 km\), musi zdecydować zawodnik 3 \(21 km\), prawdziwe dwa treningi 0/);
  assert.doesNotMatch(t, /[0-9a-f]{8}-[0-9a-f]{4}-|NaN|undefined/);
  assert.doesNotMatch(formatuj({}), /NaN|undefined/);
});
