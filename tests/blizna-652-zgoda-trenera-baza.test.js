/* BLIZNA 652 (24.12.2026, Privacy Shield II): zgoda zawodnika nr 4 na wgląd trenera w dane o zdrowiu. Relacja trenerska nie zastępuje zgody.
   20261291 dodaje samą infrastrukturę (funkcje i wycofanie zgody przy zmianie trenera) i niczego nie odbiera; 20261292 zmienia reguły odczytu
   wellness i injuries i ma bezpiecznik: odmawia, gdy nikt jeszcze nie ma zgody. Test idzie na lokalnym PostgreSQL z atrapą (dane sztuczne):
   prawdziwa migracja zgód 20261280, polityki trenera słowo w słowo jak w migawce z produkcji. Gdzie nie ma PostgreSQL, testy bazy się pomijają. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { jest, start, czytaj } = require('./_prywatnosc-baza.js');
const { KONTA, ZAWODNICY } = require('./_prywatnosc-atrapa.js');

const M91 = '20261291_zgoda_trenera_zdrowie.sql', W91 = '20261291_WYCOFANIE_zgoda_trenera_zdrowie.sql';
const M92 = '20261292_zgoda_trenera_egzekwowanie.sql', W92 = '20261292_WYCOFANIE_zgoda_trenera_egzekwowanie.sql';
const DANE = `
insert into public.wellness (athlete_id, date, resting_hr, hrv, sleep_secs, readiness) values ('${ZAWODNICY.a}', current_date, 48, 70, 27000, 80), ('${ZAWODNICY.b}', current_date, 52, 60, 25000, 70);
insert into public.injuries (athlete_id, poziom, miejsce) values ('${ZAWODNICY.a}', 2, 'kolano'), ('${ZAWODNICY.b}', 1, 'łydka');`;
const ILE_W = 'select count(*) from public.wellness;', ILE_B = 'select count(*) from public.injuries;';
const CZYJE_W = `select coalesce(string_agg(case athlete_id when '${ZAWODNICY.a}' then 'A' else 'B' end, '' order by athlete_id), '') from public.wellness;`;
const wyraz = (d, konto) => d.wartosc("select public.zgody_wyraz(array[4], 'trener-zdrowie-1');", konto);
const wycofaj = (d, konto) => d.wartosc('select public.zgody_wycofaj(array[4]);', konto);
const stan = (d, konto, zawodnik) => d.wartosc(`select coalesce(public.zgoda_trenera_zdrowie_stan('${zawodnik}')::text, 'null');`, konto);

test('652: migawka z produkcji ma polityki trenera, które migracja 20261292 podmienia i wycofanie przywraca', () => {
  assert.match(czytaj('supabase/schema/rls/wellness.txt'), /\[1\] wellness_coach\n\s+polecenie : SELECT[\s\S]*?warunek\s+: \(athlete_id IN \( SELECT athletes\.id FROM athletes WHERE \(athletes\.coach_id = auth\.uid\(\)\)\)\)/);
  assert.match(czytaj('supabase/schema/rls/injuries.txt'), /\[1\] injuries_trener_select\n\s+polecenie : SELECT[\s\S]*?warunek\s+: \(athlete_id IN \( SELECT athletes\.id FROM athletes WHERE \(athletes\.coach_id = auth\.uid\(\)\)\)\)/);
  const w = czytaj('supabase/migrations/' + W92);
  assert.equal(w.split('using (athlete_id in (select athletes.id from public.athletes where athletes.coach_id = auth.uid()));').length - 1, 2, 'wycofanie przywraca oba warunki');
});

test('652: migracje nie zapisują zgody za nikogo, a 20261292 mówi wprost, że odbiera dostęp', () => {
  for (const m of [M91, M92]) {
    const kod = czytaj('supabase/migrations/' + m).replace(/--[^\n]*/g, '');
    assert.doesNotMatch(kod, /insert\s+into\s+public\.zgody/i, m + ': zgodę zapisuje tylko osoba przez zgody_wyraz');
    assert.doesNotMatch(czytaj('supabase/migrations/' + m), /db push/);
  }
  assert.match(czytaj('supabase/migrations/' + M92), /⚠️ TA MIGRACJA ODBIERA DOSTĘP/);
});

const opcje = { skip: jest ? false : 'brak lokalnego PostgreSQL' };
test('652: baza', opcje, async (t) => {
  const s = start();
  t.after(() => s.zamknij());

  await t.test('20261291 niczego nie odbiera: trener czyta jak dotąd, a o zgodę da się zapytać', () => {
    const d = s.baza();
    d.ok(DANE);
    assert.equal(d.wartosc(ILE_W, KONTA.trener), '2', 'przed migracją trener czyta oboje');
    assert.ok(d.migracja(M91).ok);
    assert.ok(d.migracja(M91).ok, 'ponowne zastosowanie przechodzi');
    assert.equal(d.wartosc(ILE_W, KONTA.trener), '2', 'po 20261291 bez zmian');
    assert.equal(d.wartosc(ILE_B, KONTA.trener), '2');
    assert.equal(stan(d, KONTA.a, ZAWODNICY.a), 'false', 'właściciel: zgody nie ma');
    assert.equal(stan(d, KONTA.trener, ZAWODNICY.a), 'false', 'trener: zawodnik nie udostępnia');
    assert.equal(stan(d, KONTA.trener2, ZAWODNICY.a), 'null', 'obcy trener nie dowiaduje się niczego');
    assert.equal(stan(d, KONTA.b, ZAWODNICY.a), 'null', 'inny zawodnik też nie');
    assert.equal(wyraz(d, KONTA.a), 'zapisane');
    assert.equal(stan(d, KONTA.trener, ZAWODNICY.a), 'true');
    assert.equal(d.wartosc(`select public.trener_ma_zgode_zdrowie('${ZAWODNICY.a}');`, KONTA.trener), 't');
    assert.equal(d.wartosc(`select public.trener_ma_zgode_zdrowie('${ZAWODNICY.a}');`, KONTA.trener2), 'f', 'zgoda nie działa dla innego trenera');
    assert.equal(d.wartosc(`select public.trener_ma_zgode_zdrowie('${ZAWODNICY.b}');`, KONTA.trener), 'f', 'relacja bez zgody to za mało');
    assert.equal(d.wartosc(`select has_function_privilege('anon', 'public.trener_ma_zgode_zdrowie(uuid)', 'execute') or has_function_privilege('anon', 'public.zgoda_trenera_zdrowie_stan(uuid)', 'execute');`), 'f');
  });

  await t.test('20261292 odmawia, gdy nikt nie ma zgody; ze zgodą trener widzi tylko tego, kto ją dał', () => {
    const d = s.baza();
    d.ok(DANE);
    d.odmowa(czytaj('supabase/migrations/' + M92), /20261292: brak funkcji trener_ma_zgode_zdrowie/, 'bez 20261291');
    assert.ok(d.migracja(M91).ok);
    d.odmowa(czytaj('supabase/migrations/' + M92), /20261292: żaden zawodnik z trenerem nie ma zgody nr 4/, 'bezpiecznik');
    assert.equal(d.wartosc(ILE_W, KONTA.trener), '2', 'po odmowie nic się nie zmieniło');
    assert.equal(wyraz(d, KONTA.a), 'zapisane');
    const r = d.migracja(M92);
    assert.ok(r.ok, r.blad);
    assert.match(r.wyjscie, /Zawodników z trenerem: 2, w tym ze zgodą: 1/);
    assert.equal(d.wartosc(CZYJE_W, KONTA.trener), 'A', 'trener: tylko zawodnik ze zgodą');
    assert.equal(d.wartosc(ILE_B, KONTA.trener), '1');
    assert.equal(d.wartosc(CZYJE_W, KONTA.a), 'A', 'właściciel czyta swoje');
    assert.equal(d.wartosc(CZYJE_W, KONTA.b), 'B', 'właściciel bez zgody też czyta swoje');
    assert.equal(d.wartosc(ILE_W, KONTA.trener2), '0', 'obcy trener nic');
    assert.equal(wycofaj(d, KONTA.a), 'wycofane');
    assert.equal(d.wartosc(ILE_W, KONTA.trener), '0', 'po wycofaniu zgody trener traci wgląd od razu');
    assert.equal(d.wartosc(ILE_B, KONTA.trener), '0');
  });

  await t.test('zmiana trenera wycofuje zgodę: nowy trener nie dziedziczy wglądu', () => {
    const d = s.baza();
    d.ok(DANE);
    assert.ok(d.migracja(M91).ok);
    assert.equal(wyraz(d, KONTA.a), 'zapisane');
    assert.equal(wyraz(d, KONTA.b), 'zapisane');
    assert.ok(d.migracja(M92).ok);
    assert.equal(d.wartosc(CZYJE_W, KONTA.trener), 'AB');
    d.ok(`update public.athletes set coach_id = '${KONTA.trener2}' where id = '${ZAWODNICY.a}';`);
    assert.equal(d.wartosc(ILE_W, KONTA.trener2), '0', 'nowy trener bez zgody nie widzi');
    assert.equal(d.wartosc(CZYJE_W, KONTA.trener), 'B', 'były trener stracił wgląd w A, B bez zmian');
    assert.equal(d.wartosc(`select count(*) filter (where wycofana is null) || '/' || count(*) from public.zgody where konto = '${KONTA.a}' and nr = 4;`), '0/1', 'zgoda A wycofana, historia zostaje');
    assert.equal(d.wartosc(`select count(*) from public.zgody where konto = '${KONTA.b}' and nr = 4 and wycofana is null;`), '1', 'zgoda B nietknięta');
    assert.equal(wyraz(d, KONTA.a), 'zapisane', 'zawodnik może dać zgodę nowemu trenerowi');
    assert.equal(d.wartosc(CZYJE_W, KONTA.trener2), 'A');
    d.ok(`update public.athletes set coach_id = null where id = '${ZAWODNICY.a}';`);
    assert.equal(d.wartosc(`select count(*) from public.zgody where konto = '${KONTA.a}' and nr = 4 and wycofana is null;`), '0', 'koniec współpracy też wycofuje');
    d.ok(`update public.athletes set full_name = 'Atrapa B2' where id = '${ZAWODNICY.b}';`);
    assert.equal(d.wartosc(`select count(*) from public.zgody where konto = '${KONTA.b}' and nr = 4 and wycofana is null;`), '1', 'inna zmiana wiersza zgody nie rusza');
  });

  await t.test('wycofania: kolejność pilnowana, zgody zostają, stan wraca', () => {
    const d = s.baza();
    d.ok(DANE);
    assert.ok(d.migracja(M91).ok);
    assert.equal(wyraz(d, KONTA.a), 'zapisane');
    assert.ok(d.migracja(M92).ok);
    d.odmowa(czytaj('supabase/migrations/' + W91), /wycofanie 20261291: polityka RLS nadal korzysta z trener_ma_zgode_zdrowie/, 'najpierw 92');
    assert.ok(d.migracja(W92).ok);
    assert.equal(d.wartosc(ILE_W, KONTA.trener), '2', 'po wycofaniu 92 trener znów czyta po relacji');
    d.odmowa(czytaj('supabase/migrations/' + W92), /wycofanie 20261292: polityki trenera nie są w stanie po 20261292/, 'drugie wycofanie');
    assert.ok(d.migracja(W91).ok);
    assert.equal(d.wartosc("select count(*) from pg_proc where proname in ('trener_ma_zgode_zdrowie', 'zgoda_trenera_zdrowie_stan', 'athletes_wycofaj_zgode_trenera');"), '0');
    assert.equal(d.wartosc(`select count(*) from public.zgody where nr = 4;`), '1', 'zapisana zgoda zostaje');
    d.odmowa(czytaj('supabase/migrations/' + W91), /wycofanie 20261291: funkcji trener_ma_zgode_zdrowie nie ma/, 'drugie wycofanie 91');
    assert.ok(d.migracja(M91).ok, 'i od nowa');
  });

  await t.test('numer 4 zajęty przez coś innego: 20261291 staje', () => {
    const d = s.baza();
    d.ok(`insert into public.zgody (konto, nr, wersja) values ('${KONTA.a}', 4, 'cos-innego-1');`);
    d.odmowa(czytaj('supabase/migrations/' + M91), /20261291: w bazie stoi zgoda nr 4 z wersją inną niż trener-zdrowie-\*/);
  });

  await t.test('świadome obejście bezpiecznika działa tylko z ustawieniem w tej samej sesji', () => {
    const d = s.baza();
    d.ok(DANE);
    assert.ok(d.migracja(M91).ok);
    const r = d.sql("set bm.egzekwuj_bez_zgod = 'tak';\n" + czytaj('supabase/migrations/' + M92));
    assert.ok(r.ok, r.blad);
    assert.equal(d.wartosc(ILE_W, KONTA.trener), '0');
  });
});
