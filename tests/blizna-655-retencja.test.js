/* BLIZNA 655 (24.12.2026, Privacy Shield II): kontrolowana retencja. Terminy przechowywania to wiersze w tabeli retencja_terminy, a nie stałe w kodzie.
   Migracja 20261294 niczego nie kasuje i nie zakłada harmonogramu: każdy termin jest wyłączony, dopóki ktoś go świadomie nie włączy,
   a retencja_podglad pokazuje wcześniej same liczby. Test na lokalnym PostgreSQL z atrapą (dane sztuczne). */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { jest, start, czytaj } = require('./_prywatnosc-baza.js');
const { KONTA } = require('./_prywatnosc-atrapa.js');

const M = '20261294_retencja_kontrolowana.sql', W = '20261294_WYCOFANIE_retencja_kontrolowana.sql';
const DANE = `
insert into public.client_errors (user_id, created_at, tresc) values (null, now() - interval '200 days', 'stary'), (null, now() - interval '91 days', 'tuż po terminie'), (null, now() - interval '89 days', 'tuż przed terminem'), (null, now(), 'nowy');
insert into public.notifications (athlete_id, created_at, type) values (null, now() - interval '400 days', 'a'), (null, now() - interval '100 days', 'b'), (null, now() - interval '100 days', 'c'), (null, now(), 'a');
insert into public.wpisy_zdjecia_log (athlete_id, kiedy) values (null, now() - interval '300 days');`;

test('655: migracja sama niczego nie kasuje, nie zakłada harmonogramu i nie wpuszcza przeglądarki', () => {
  const kod = czytaj('supabase/migrations/' + M).replace(/--[^\n]*/g, '');
  assert.doesNotMatch(kod, /cron\.schedule/, 'harmonogram to osobna decyzja, tylko w komentarzu');
  assert.doesNotMatch(kod, /select\s+public\.retencja_sprzataj\(\)/i, 'migracja nie woła sprzątania');
  assert.doesNotMatch(kod, /wlaczone\s*=\s*true|\(tabela, kolumna_czasu, dni, opis, wlaczone/i, 'żadna propozycja nie jest włączona');
  assert.match(kod, /wlaczone boolean not null default false/);
  assert.match(kod, /revoke all on table public\.retencja_terminy from public, anon, authenticated;/);
  assert.doesNotMatch(kod, /grant[^;]*\bto[^;]*\b(anon|authenticated)\b/i);
  for (const t of ['zgody', 'athletes', 'training_logs', 'account_deletions_audit']) assert.ok(kod.includes("'" + t + "'"), t + ' na liście tabel, których retencja nie rusza');
  assert.doesNotMatch(kod, /athlete_intake_forms/, 'ankiety wskazują pliki w Storage, więc nie idą przez samo kasowanie wierszy');
});

const opcje = { skip: jest ? false : 'brak lokalnego PostgreSQL' };
test('655: baza', opcje, async (t) => {
  const s = start();
  t.after(() => s.zamknij());

  await t.test('po migracji wszystko wyłączone: podgląd liczy, sprzątanie nie kasuje niczego', () => {
    const d = s.baza();
    d.ok(DANE);
    const r = d.migracja(M);
    assert.ok(r.ok, r.blad);
    assert.match(r.wyjscie, /wszystkie terminy WYŁĄCZONE\. Wierszy: 3; pominięte \(brak tabeli albo kolumny czasu\): ai_usage_log security_events daily_briefs ai_alerts czeslaw_zgloszenia generator_proby/);
    assert.ok(d.migracja(M).ok, 'ponowne zastosowanie przechodzi');
    assert.equal(d.wartosc("select string_agg(tabela || ':' || dni || ':' || wlaczone || ':' || do_usuniecia, ' ' order by tabela) from public.retencja_podglad();"),
      'client_errors:90:false:2 notifications:90:false:3 wpisy_zdjecia_log:90:false:1');
    assert.equal(d.wartosc('select public.retencja_sprzataj();'), '0');
    assert.equal(d.wartosc('select (select count(*) from public.client_errors) + (select count(*) from public.notifications) + (select count(*) from public.wpisy_zdjecia_log);'), '9', 'nic nie ubyło');
  });

  await t.test('włączony termin kasuje tylko wiersze po terminie i tylko w swojej tabeli', () => {
    const d = s.baza();
    d.ok(DANE);
    assert.ok(d.migracja(M).ok);
    d.ok("update public.retencja_terminy set wlaczone = true where tabela = 'client_errors';");
    assert.equal(d.wartosc('select public.retencja_sprzataj();'), '2');
    assert.equal(d.wartosc("select string_agg(tresc, ',' order by created_at) from public.client_errors;"), 'tuż przed terminem,nowy');
    assert.equal(d.wartosc('select count(*) from public.notifications;'), '4', 'wyłączona tabela nietknięta');
    assert.equal(d.wartosc("select ostatnio_usunieto || ':' || (ostatnio_at is not null) from public.retencja_terminy where tabela = 'client_errors';"), '2:true', 'zapisane kiedy i ile');
    assert.equal(d.wartosc('select public.retencja_sprzataj();'), '0', 'drugi przebieg nie ma czego kasować');
  });

  await t.test('filtr „kolumna = wartość” zawęża kasowanie', () => {
    const d = s.baza();
    d.ok(DANE);
    assert.ok(d.migracja(M).ok);
    d.ok("update public.retencja_terminy set wlaczone = true, filtr_kolumna = 'type', filtr_wartosc = 'b' where tabela = 'notifications';");
    assert.equal(d.wartosc("select do_usuniecia from public.retencja_podglad() where tabela = 'notifications';"), '1');
    assert.equal(d.wartosc('select public.retencja_sprzataj();'), '1');
    assert.equal(d.wartosc("select string_agg(type, '' order by created_at) from public.notifications;"), 'aca');
  });

  await t.test('literówka, zła kolumna, chroniona tabela i wstrzyknięcie w nazwie nie przejdą', () => {
    const d = s.baza();
    assert.ok(d.migracja(M).ok);
    d.odmowa("insert into public.retencja_terminy (tabela, kolumna_czasu, dni, opis) values ('nie_ma_takiej', 'created_at', 30, 'próba testu');", /retencja: w public\.nie_ma_takiej nie ma kolumny czasu created_at/);
    d.odmowa("insert into public.retencja_terminy (tabela, kolumna_czasu, dni, opis) values ('akcje', 'slug', 30, 'próba testu');", /retencja: w public\.akcje nie ma kolumny czasu slug/, 'kolumna tekstowa to nie czas');
    d.odmowa("insert into public.retencja_terminy (tabela, kolumna_czasu, dni, opis) values ('zgody', 'wyrazona', 30, 'próba testu');", /retencja: tabela zgody nie podlega automatycznemu kasowaniu/);
    d.odmowa("insert into public.retencja_terminy (tabela, kolumna_czasu, dni, opis) values ('training_logs', 'logged_at', 30, 'próba testu');", /retencja: tabela training_logs nie podlega/);
    d.odmowa("insert into public.retencja_terminy (tabela, kolumna_czasu, dni, opis) values ('client_errors; drop table public.athletes', 'created_at', 30, 'próba testu');", /retencja: w public\.client_errors; drop table public\.athletes nie ma kolumny czasu|violates check constraint/);
    assert.equal(d.wartosc("select coalesce(to_regclass('public.athletes')::text, 'brak');"), 'athletes', 'tabela stoi');
    d.odmowa("update public.retencja_terminy set dni = 0 where tabela = 'client_errors';", /violates check constraint/);
    d.odmowa("update public.retencja_terminy set filtr_kolumna = 'tresc' where tabela = 'client_errors';", /retencja_filtr_w_parze/);
    d.ok("update public.retencja_terminy set filtr_kolumna = 'tresc', filtr_wartosc = $$x' or 'a'='a$$, wlaczone = true where tabela = 'client_errors';");
    d.ok("insert into public.client_errors (created_at, tresc) values (now() - interval '200 days', 'stary');");
    assert.equal(d.wartosc('select public.retencja_sprzataj();'), '0', 'wartość filtra jest literałem, nie kodem');
  });

  await t.test('przeglądarka nie widzi listy i nie woła funkcji; rola serwera woła podgląd i sprzątanie', () => {
    const d = s.baza();
    assert.ok(d.migracja(M).ok);
    for (const rola of ['anon', 'authenticated']) {
      d.odmowa(`set role ${rola}; select * from public.retencja_terminy;`, /permission denied for table retencja_terminy/, rola);
      d.odmowa(`set role ${rola}; select public.retencja_sprzataj();`, /permission denied for function retencja_sprzataj/, rola);
      d.odmowa(`set role ${rola}; select * from public.retencja_podglad();`, /permission denied for function retencja_podglad/, rola);
    }
    assert.equal(d.wartosc('set role service_role; select public.retencja_sprzataj();'), '0');
    void KONTA;
  });

  await t.test('wycofanie zdejmuje wszystko i nie przywraca usuniętych wierszy', () => {
    const d = s.baza();
    d.ok(DANE);
    assert.ok(d.migracja(M).ok);
    assert.ok(d.migracja(W).ok);
    assert.equal(d.wartosc("select count(*) from pg_proc where proname like 'retencja%';"), '0');
    assert.equal(d.wartosc("select coalesce(to_regclass('public.retencja_terminy')::text, 'brak');"), 'brak');
    d.odmowa(czytaj('supabase/migrations/' + W), /wycofanie 20261294: tabeli retencja_terminy nie ma/);
    assert.ok(d.migracja(M).ok);
  });
});
