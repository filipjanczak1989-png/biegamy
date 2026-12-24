/* BLIZNA 654 (24.12.2026, Privacy Shield II): licznik akcji charytatywnej sumuje na żywo training_logs, a usunięcie konta kasuje treningi,
   więc kilometry usuniętego konta znikały z sumy, od której liczone są wpłaty. Zapis na bieg wirtualny usuniętego konta zostawał z imieniem
   (także imieniem dziecka) do sprzątania 90 dni po biegu. Migracja 20261293: kilometry zostają jako suma na dzień bez osoby, zapis traci imię
   od razu, liczby biegu bez zmian. Test na lokalnym PostgreSQL: delete_my_account, akcja_km_okna i akcja_typ_liczy to zrzuty z produkcji z repo. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { jest, start, czytaj } = require('./_prywatnosc-baza.js');
const { KONTA, ZAWODNICY } = require('./_prywatnosc-atrapa.js');

const M = '20261293_akcje_po_usunieciu_konta.sql', W = '20261293_WYCOFANIE_akcje_po_usunieciu_konta.sql';
const AKCJA = '00000000-0000-4000-8000-00000000ac01', PROBA = '00000000-0000-4000-8000-00000000ac02', BIEG = '00000000-0000-4000-8000-00000000b1e9';
/* A: 3 dni temu 12 km bieg i 150 km bieg (limit dobowy 100), 2 dni temu 8 km spacer i 30 km rower (rower się nie liczy), przed startem akcji 20 km.
   B: wczoraj 10 km. Razem w akcji: A = 100 + 8 = 108, B = 10. */
const DANE = `
insert into public.akcje (id, slug, start, wystartowala_at) values ('${AKCJA}', 'atrapa', current_date - 5, now() - interval '5 days');
insert into public.akcje (id, slug, start, wystartowala_at, testowa, konta_testowe) values ('${PROBA}', 'proba', current_date - 5, now() - interval '5 days', true, array['${ZAWODNICY.a}']::uuid[]);
insert into public.training_logs (athlete_id, distance_km, logged_at, training_type) values
  ('${ZAWODNICY.a}', 12, now() - interval '3 days', 'spokojny'), ('${ZAWODNICY.a}', 150, now() - interval '3 days', 'długi'),
  ('${ZAWODNICY.a}', 8, now() - interval '2 days', 'spacer'), ('${ZAWODNICY.a}', 30, now() - interval '2 days', 'rower'),
  ('${ZAWODNICY.a}', 20, now() - interval '9 days', 'spokojny'), ('${ZAWODNICY.b}', 10, now() - interval '1 day', 'spokojny');
insert into public.akcja_biegi (id, nazwa) values ('${BIEG}', 'Bieg atrapa');
insert into public.akcja_bieg_uczestnicy (bieg_id, konto_id, rodzaj, imie, zgoda_imie, numer, dystans_km, oswiadczenie_rodzica_at, zgoda_email, ukonczony_at, odznaka, ranking_zgoda_at) values
  ('${BIEG}', '${ZAWODNICY.a}', 'ja', 'Anna', true, 1, 5, null, true, now(), 'zlota', now()),
  ('${BIEG}', '${ZAWODNICY.a}', 'dziecko', 'Staś', true, 2, null, now(), false, now(), 'zwykla', null),
  ('${BIEG}', '${ZAWODNICY.b}', 'ja', 'Beata', true, 3, 5, null, true, null, 'brak', null);
insert into public.akcja_bieg_maile (bieg_id, konto_id) values ('${BIEG}', '${ZAWODNICY.a}'), ('${BIEG}', '${ZAWODNICY.b}');
insert into public.akcja_bieg_zgody (bieg_id, konto_id, zgoda_email) values ('${BIEG}', '${ZAWODNICY.a}', true), ('${BIEG}', '${ZAWODNICY.b}', true);`;
const SUMA = `select round(public.akcja_km_okna('${AKCJA}', current_date - 30, current_date), 2);`;
const LICZBY = `select count(*) filter (where wycofany_at is null) || ' zapisanych, ' || count(*) filter (where rodzaj = 'dziecko') || ' dzieci, ' || count(*) filter (where ukonczony_at is not null) || ' ukończyło, ' || count(*) filter (where odznaka = 'zlota') || ' złotych' from public.akcja_bieg_uczestnicy where bieg_id = '${BIEG}';`;
const USUN = 'select public.delete_my_account();';

test('654: zrzut licznika z produkcji sumuje żywe treningi, a delete_my_account je kasuje', () => {
  assert.match(czytaj('supabase/schema/funkcje/akcja_km_okna.sql'), /from public\.training_logs l/);
  const f = czytaj('supabase/schema/funkcje/delete_my_account.sql');
  assert.equal(f.split('DELETE FROM public.training_logs       WHERE athlete_id = v_athlete_id;').length - 1, 1, 'kotwica migracji dokładnie raz');
  assert.doesNotMatch(f, /akcja_bieg_/, 'zapisów na bieg funkcja dotąd nie ruszała');
});

test('654: migracja nie daje niczego przeglądarce i nie zmienia treści dotychczasowego licznika', () => {
  const kod = czytaj('supabase/migrations/' + M).replace(/--[^\n]*/g, '');
  assert.match(kod, /alter function public\.akcja_km_okna\(uuid, date, date, uuid\[\]\) rename to akcja_km_okna_zywe;/, 'zmiana nazwy, nie przepisywanie treści');
  assert.doesNotMatch(kod, /create or replace function public\.akcja_km_okna_zywe/);
  assert.match(kod, /revoke all on table public\.akcja_km_po_usunieciu from public, anon, authenticated;/);
  assert.match(kod, /revoke all on function public\.akcje_przed_usunieciem_konta\(uuid\) from public, anon, authenticated;/);
  const tabela = /create table public\.akcja_km_po_usunieciu \(([\s\S]*?)\n\);/.exec(kod)[1];
  assert.deepEqual([...tabela.matchAll(/^\s*(\w+) (?:uuid|date|numeric)/gm)].map((m) => m[1]), ['akcja_id', 'dzien', 'km'], 'tabela kilometrów: akcja, dzień, liczba; bez wskazania osoby');
  assert.match(czytaj('supabase/migrations/' + W), /w akcja_km_po_usunieciu są zapisane kilometry; wycofanie zmniejszyłoby licznik akcji/);
});

const opcje = { skip: jest ? false : 'brak lokalnego PostgreSQL' };
test('654: baza', opcje, async (t) => {
  const s = start();
  t.after(() => s.zamknij());

  await t.test('bez migracji usunięcie konta zmniejsza licznik akcji i zostawia imiona w zapisach na bieg', () => {
    const d = s.baza();
    d.ok(DANE);
    assert.equal(d.wartosc(SUMA), '118.00', 'A 108 (limit dobowy, bez roweru i bez dnia sprzed startu) + B 10');
    assert.equal(d.wartosc(USUN, KONTA.a), '');
    assert.equal(d.wartosc(SUMA), '10.00', 'luka: kilometry A zniknęły z sumy akcji');
    assert.equal(d.wartosc(`select string_agg(imie, ',' order by numer) from public.akcja_bieg_uczestnicy where konto_id = '${ZAWODNICY.a}';`), 'Anna,Staś', 'luka: imiona zostały');
  });

  await t.test('z migracją suma akcji i liczby biegu zostają, imiona i zgody znikają', () => {
    const d = s.baza();
    d.ok(DANE);
    const przed = d.wartosc(LICZBY);
    assert.ok(d.migracja(M).ok);
    assert.equal(d.wartosc(SUMA), '118.00', 'sama migracja nie zmienia sumy');
    assert.equal(d.wartosc(`select round(public.akcja_km_okna('${AKCJA}', current_date - 30, current_date, array['${ZAWODNICY.a}']::uuid[]), 2);`), '108.00', 'wkład jednej osoby jak dotąd');
    assert.equal(d.wartosc(USUN, KONTA.a), '');
    assert.equal(d.wartosc(SUMA), '118.00', 'po usunięciu konta suma akcji bez zmian');
    assert.equal(d.wartosc(`select count(*) from public.training_logs where athlete_id = '${ZAWODNICY.a}';`), '0', 'treningi skasowane');
    assert.equal(d.wartosc(`select string_agg(km::text, ',' order by dzien) from public.akcja_km_po_usunieciu where akcja_id = '${AKCJA}';`), '100,8', 'zapisane sumy na dzień: z limitem dobowym, bez roweru, bez dnia sprzed startu');
    assert.equal(d.wartosc(`select count(*) from public.akcja_km_po_usunieciu where akcja_id = '${PROBA}';`), '0', 'akcja testowa nic nie zapisuje');
    assert.equal(d.wartosc(`select round(public.akcja_km_okna('${AKCJA}', current_date - 30, current_date, array['${ZAWODNICY.a}']::uuid[]), 2);`), '0.00', 'wkład usuniętego konta: 0, zapisanych kilometrów nie dolicza nikomu');
    assert.equal(d.wartosc(`select round(public.akcja_km_okna('${AKCJA}', current_date - 2, current_date), 2);`), '18.00', 'okno dni działa także dla zapisanych kilometrów');
    assert.equal(d.wartosc(`select string_agg(imie || ':' || zgoda_imie || ':' || zgoda_email || ':' || coalesce(ranking_zgoda_at::text, '-'), ',' order by numer) from public.akcja_bieg_uczestnicy where konto_id = '${ZAWODNICY.a}';`),
      'Uczestnik:false:false:-,Dziecko:false:false:-', 'imię osoby i dziecka zdjęte, zgody na imię, e-mail i ranking wyłączone');
    assert.equal(d.wartosc(LICZBY), przed, 'liczby biegu bez zmian: ' + przed);
    assert.equal(d.wartosc(`select (select count(*) from public.akcja_bieg_maile where konto_id = '${ZAWODNICY.a}') + (select count(*) from public.akcja_bieg_zgody where konto_id = '${ZAWODNICY.a}');`), '0');
    assert.equal(d.wartosc(`select imie || ':' || zgoda_imie from public.akcja_bieg_uczestnicy where konto_id = '${ZAWODNICY.b}';`), 'Beata:true', 'zapis B nietknięty');
    assert.equal(d.wartosc(`select (select count(*) from public.akcja_bieg_maile where konto_id = '${ZAWODNICY.b}') + (select count(*) from public.akcja_bieg_zgody where konto_id = '${ZAWODNICY.b}');`), '2');
    assert.equal(d.wartosc(`select full_name from public.athletes where id = '${ZAWODNICY.a}';`), 'Usunięty użytkownik', 'funkcja przeszła całą treść');
    assert.equal(d.wartosc(USUN, KONTA.b), '');
    assert.equal(d.wartosc(SUMA), '118.00', 'drugie usunięte konto: suma nadal bez zmian');
  });

  await t.test('dwa konta usunięte z kilometrami tego samego dnia sumują się w jednym wierszu', () => {
    const d = s.baza();
    d.ok(DANE + `insert into public.training_logs (athlete_id, distance_km, logged_at, training_type) values ('${ZAWODNICY.b}', 7, now() - interval '3 days', 'tempo');`);
    assert.ok(d.migracja(M).ok);
    d.wartosc(USUN, KONTA.a); d.wartosc(USUN, KONTA.b);
    assert.equal(d.wartosc(`select string_agg(km::text, ',' order by dzien) from public.akcja_km_po_usunieciu where akcja_id = '${AKCJA}';`), '107,8,10');
    assert.equal(d.wartosc(SUMA), '125.00');
  });

  await t.test('przeglądarka nie czyta tabeli i nie woła funkcji pomocniczej; uprawnienia licznika jak przed migracją', () => {
    const d = s.baza();
    d.ok(DANE);
    const ACL = "select string_agg(x.grantee::regrole::text || ':' || x.privilege_type, ',' order by x.grantee::regrole::text) from pg_proc p, aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x where p.oid = 'public.akcja_km_okna(uuid, date, date, uuid[])'::regprocedure;";
    const acl = d.wartosc(ACL);
    assert.equal(acl, 'authenticated:EXECUTE,postgres:EXECUTE,service_role:EXECUTE', 'atrapa: licznik wołają tylko role nazwane');
    assert.ok(d.migracja(M).ok);
    assert.equal(d.wartosc(ACL), acl, 'nowa funkcja ma te same uprawnienia i nic ponad');
    d.odmowa(`select set_config('request.jwt.claims', '{"sub":"${KONTA.b}"}', false); set role authenticated; select public.akcje_przed_usunieciem_konta('${ZAWODNICY.a}');`, /permission denied for function akcje_przed_usunieciem_konta/, 'cudzego konta nie da się „przygotować do usunięcia” z przeglądarki');
    d.odmowa('set role authenticated; select * from public.akcja_km_po_usunieciu;', /permission denied for table akcja_km_po_usunieciu/);
    assert.equal(d.wartosc(`select string_agg(imie, ',' order by numer) from public.akcja_bieg_uczestnicy where konto_id = '${ZAWODNICY.a}';`), 'Anna,Staś', 'odmowa niczego nie zmieniła');
  });

  await t.test('ponowna migracja odmawia; wycofanie działa tylko przy pustej tabeli kilometrów i oddaje funkcje w stanie sprzed', () => {
    const d = s.baza();
    d.ok(DANE);
    const md5 = "select md5(pg_get_functiondef('public.delete_my_account()'::regprocedure)) || md5(pg_get_functiondef('public.akcja_km_okna(uuid, date, date, uuid[])'::regprocedure));", przed = d.wartosc(md5);
    assert.ok(d.migracja(M).ok);
    d.odmowa(czytaj('supabase/migrations/' + M), /20261293: akcja_km_okna_zywe już istnieje/);
    assert.ok(d.migracja(W).ok);
    assert.equal(d.wartosc(md5), przed, 'obie funkcje bajt w bajt jak przed migracją');
    d.odmowa(czytaj('supabase/migrations/' + W), /wycofanie 20261293: migracja nie jest zastosowana/);
    assert.ok(d.migracja(M).ok);
    d.wartosc(USUN, KONTA.a);
    d.odmowa(czytaj('supabase/migrations/' + W), /w akcja_km_po_usunieciu są zapisane kilometry/, 'po pierwszym usuniętym koncie wycofanie odmawia');
    assert.equal(d.wartosc(SUMA), '118.00');
  });

  await t.test('strażnik: inna treść delete_my_account albo brak tabeli biegu = nic nie zapisane', () => {
    const d = s.baza();
    d.ok("do $z$ begin execute replace(pg_get_functiondef('public.delete_my_account()'::regprocedure), 'DELETE FROM public.training_logs       WHERE athlete_id = v_athlete_id;', 'DELETE FROM public.training_logs WHERE athlete_id = v_athlete_id;'); end $z$;");
    d.odmowa(czytaj('supabase/migrations/' + M), /20261293: delete_my_account ma inną treść niż znana \(kotwica training_logs 0 razy\)/);
    assert.equal(d.wartosc("select count(*) from pg_proc where proname = 'akcja_km_okna_zywe';"), '0', 'transakcja wycofana w całości');
    assert.equal(d.wartosc("select coalesce(to_regclass('public.akcja_km_po_usunieciu')::text, 'brak');"), 'brak');
    const d2 = s.baza();
    d2.ok('drop table public.akcja_bieg_zgody;');
    d2.odmowa(czytaj('supabase/migrations/' + M), /20261293: brak tabeli akcja_bieg_zgody/);
  });
});
