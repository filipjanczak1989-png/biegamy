// Blizna #644 (24.12.2026) — cofnięcie „to ten sam trening” (migracja 20261285) ma przywrócić wszystko, co wisi na treningu, a nie tylko dwa wiersze dziennika:
// komentarze, reakcje, brawa z ich powiadomieniem, trasę, linię mapy, podgląd z zegarka i znaczniki biegu wirtualnego. Kopie z tętnem mają znikać same.
// Testy idą na pustym PostgreSQL na tym komputerze, z prawdziwymi funkcjami braw i zgody na mapę z supabase/schema. Oba warianty kaskady przy komentarzach i reakcjach.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { jest, MIG, WYC, konto, user, jako, wiersz, zegarek, blad, nowaBaza, odWczoraj } = require('./_powtorki-baza.js');

const tylkoBaza = { skip: !jest && 'brak PostgreSQL' };
const TABELE = { training_logs: 'id', log_comments: 'id', log_reactions: 'id', spolecznosc_brawa: 'id', trasy: 'log_id', trasy_mapa: 'log_id', intervals_activities: 'id', notifications: 'id',
  akcja_bieg_treningi_po_koncu: 'log_id, bieg_id' };
/* Wszystko, co wisi na treningach: do porównania stanu przed połączeniem i po cofnięciu, razem z numerami i datami wierszy. */
const stan = (pg) => JSON.parse(pg.sql('select jsonb_build_object(' + Object.entries(TABELE).map(([t, k]) => `'${t}', (select coalesce(jsonb_agg(to_jsonb(t) order by ${k}), '[]') from public.${t} t)`).join(', ') + ')'));
const Z = (n) => konto(20000 + n), W = (n) => konto(30000 + n), IKSY = [101, 102, 103, 104, 105, 106];
const widoczne = `update public.athletes set is_public = true, trasy_publiczne = true, full_name = 'Osoba' || right(id::text, 3) || ' Nazwisko';\n`;
/* Dzień z jednym biegiem zapisanym dwa razy: wpis człowieka (30 min po biegu) i osobny wiersz z zegarka (godzinę później). */
const dzien = (n, o = {}) => wiersz(n, W(n), { zapis: 1140, opis: 'wpis' }) + zegarek(n, Z(n), 1080, 1170, { nr: 'i' + n, ...o });
const wola = (n, co) => jako(n) + `do $$ declare w text := public.${co[0]}; begin if w <> '${co[1]}' then raise exception '${co[0].slice(0, 20).replace(/'/g, '')} konto ${n}: %', w; end if; end $$; reset role;\n`;
const polacz = (n) => wola(n, [`powtorka_odpowiedz('${Z(n)}', '${W(n)}')`, 'polaczony']), cofnij = (n) => wola(n, [`powtorka_cofnij('${Z(n)}')`, 'cofniety']);
const komentarz = (log, kto, tresc) => `insert into public.log_comments (log_id, athlete_id, body, created_at) values ('${log}', '${konto(kto)}', '${tresc}', now());\n`;
const reakcja = (log, kto, typ) => `insert into public.log_reactions (log_id, athlete_id, reaction_type) values ('${log}', '${konto(kto)}', '${typ}');\n`;
const brawo = (log, kto) => jako(kto) + `do $$ begin if public.spolecznosc_brawo('t:${log}') ? 'blad' then raise exception 'brawo ${kto}'; end if; end $$; reset role;\n`;
const trasa = (log, n, k) => `insert into public.trasy (log_id, athlete_id, ksztalt, dystans_m) values ('${log}', '${konto(n)}', '${k}', 5000);\n`;
const linia = (log, n, k) => `insert into public.trasy_mapa (log_id, athlete_id, linia) values ('${log}', '${konto(n)}', '${k}');\n`;
const lista = (pg, sql) => JSON.parse(pg.sql(`select coalesce(jsonb_agg(x order by x), '[]') from (${sql}) q(x)`));

for (const kaskada of [true, false]) {
  test(`(1) P2: komentarze, reakcje i brawa wracają do właściwego treningu${kaskada ? '' : ' (tabele bez kaskady)'}`, tylkoBaza, () => {
    const pg = nowaBaza(widoczne, { kaskada });
    try {
      const kto = (log) => ({ kom: lista(pg, `select body from public.log_comments where log_id = '${log}'`),
        rea: lista(pg, `select right(athlete_id::text, 3) || ' ' || reaction_type from public.log_reactions where log_id = '${log}'`),
        bra: lista(pg, `select right(kto::text, 3) from public.spolecznosc_brawa where klucz = 't:${log}'`) });
      pg.sql(MIG + odWczoraj + dzien(1)
        + komentarz(Z(1), 101, 'z1') + komentarz(Z(1), 102, 'z2') + komentarz(W(1), 103, 'w1')
        + reakcja(Z(1), 101, 'fire') + reakcja(Z(1), 102, 'serce') + reakcja(Z(1), 103, 'fire') + reakcja(Z(1), 104, 'fire') + reakcja(W(1), 103, 'fire') + reakcja(W(1), 104, 'fire') + reakcja(W(1), 102, 'fire')
        + [101, 102, 103, 104].map((k) => brawo(Z(1), k)).join('') + [103, 104].map((k) => brawo(W(1), k)).join(''));
      const przed = stan(pg);
      pg.sql(polacz(1) + cofnij(1));
      assert.deepEqual(stan(pg), przed, 'cofnięcie zaraz po połączeniu ma oddać wszystko co do wiersza');

      // Po połączeniu życie toczy się dalej: ktoś kasuje komentarz, ktoś wycofuje reakcję i brawo, ktoś dopisuje nowe.
      pg.sql(polacz(1));
      const kopia = pg.sql('select kopia::text from public.powtorki_decyzje');
      assert.deepEqual([101, 102, 103, 104].filter((k) => kopia.includes(konto(k))), [], 'kopia nie trzyma identyfikatorów innych osób');
      assert.doesNotMatch(kopia, /"z1"|"z2"|"w1"/, 'ani treści ich komentarzy');
      assert.deepEqual(kto(W(1)), { kom: ['w1', 'z1', 'z2'], rea: ['101 fire', '102 fire', '102 serce', '103 fire', '104 fire'], bra: ['101', '102', '103', '104'] });
      pg.sql(`delete from public.log_comments where body = 'z2'; delete from public.log_reactions where log_id = '${W(1)}' and athlete_id in ('${konto(104)}', '${konto(101)}');\n`
        + komentarz(W(1), 105, 'nowy') + reakcja(W(1), 105, 'fire') + brawo(W(1), 104) + brawo(W(1), 101) + brawo(W(1), 105));
      pg.sql(cofnij(1));
      assert.deepEqual(kto(Z(1)), { kom: ['z1'], rea: ['102 serce', '103 fire'], bra: ['102', '103'] }, 'wiersz z zegarka: to, co miał, bez rzeczy wycofanych przez ich autorów');
      assert.deepEqual(kto(W(1)), { kom: ['nowy', 'w1'], rea: ['102 fire', '103 fire', '105 fire'], bra: ['103', '105'] }, 'wpis: to, co miał, i to, co dodano po połączeniu');
    } finally { pg.zamknij(); }
  });
}

test('(2) P2: powiadomienie o brawach idzie za brawami i nie dzwoni drugi raz', tylkoBaza, () => {
  const pg = nowaBaza(widoczne);
  try {
    // Dzwonek dzwoni przy INSERT do notifications (wyzwalacz notifications_send_push), więc liczymy wstawienia.
    pg.sql(MIG + odWczoraj + dzien(1) + dzien(2) + dzien(3) + brawo(Z(1), 101) + brawo(Z(2), 101) + brawo(W(2), 102) + brawo(Z(3), 101) + 'update public.notifications set read = true;'
      + 'create table dzwonki (n int); create function dzwoni() returns trigger language plpgsql as $$ begin insert into dzwonki values (1); return new; end $$; create trigger dzwoni after insert on public.notifications for each row execute function dzwoni();');
    const przed = stan(pg), klucze = (n) => lista(pg, `select klucz || ' ' || message from public.notifications where athlete_id = '${konto(n)}'`);
    pg.sql(polacz(1) + polacz(2));
    assert.deepEqual(klucze(1), [`t:${W(1)} Osoba101 — brawa za Twój trening: Spokojny 5 km`], 'jedno powiadomienie, przy treningu, który został');
    pg.sql(brawo(W(1), 103));
    assert.match(klucze(1).join(), /^t:.{36} Osoba103 i Osoba101 — brawa/);
    pg.sql(polacz(3) + brawo(W(2), 103) + `update public.athletes set is_public = false where id = '${konto(3)}';` + brawo(W(1), 103) + brawo(W(1), 104) + cofnij(1) + cofnij(2) + cofnij(3));
    assert.equal(pg.sql('select count(*) from dzwonki'), '0', 'ani jednego nowego powiadomienia');
    // Konto 1 dostało po połączeniu brawo od 103 (wycofane) i 104 (zostaje przy wpisie), konto 2 od 103 (zostaje), konto 3 ukryło profil.
    assert.deepEqual([1, 2, 3].map(klucze), [[`t:${Z(1)} Osoba101 — brawa za Twój trening: Spokojny 5 km`],
      [`t:${Z(2)} Osoba101 — brawa za Twój trening: Spokojny 5 km`, `t:${W(2)} Osoba103 i Osoba102 — brawa za Twój trening: Spokojny 5 km`], [`t:${Z(3)} Osoba101 — brawa za Twój trening: Spokojny 5 km`]]);
    const po = stan(pg), nr = (s) => s.spolecznosc_brawa.map((b) => b.id + ' ' + b.klucz), swoje = (s, n) => s.notifications.filter((x) => x.athlete_id === konto(n));
    assert.deepEqual(nr(po).filter((x) => nr(przed).includes(x)), nr(przed));
    assert.deepEqual(swoje(po, 3), swoje(przed, 3), 'przeczytane powiadomienie zostaje przeczytane, z tą samą datą');
  } finally { pg.zamknij(); }
});

test('(3) P3: trasa i linia mapy — każdy trening odzyskuje swoje, także gdy obie strony miały własne', tylkoBaza, () => {
  const pg = nowaBaza(widoczne);
  try {
    const slad = (n) => pg.sql(`select string_agg(co, ' ' order by co) from (select case when log_id = '${W(n)}' then 'wpis:' else 'zegarek:' end || ksztalt as co from public.trasy where athlete_id = '${konto(n)}'
      union all select case when log_id = '${W(n)}' then 'mapa-wpis:' else 'mapa-zegarek:' end || linia from public.trasy_mapa where athlete_id = '${konto(n)}') q`);
    const T = (log, n, k) => trasa(log, n, 't-' + k) + linia(log, n, 'm-' + k);
    pg.sql(MIG + odWczoraj + [1, 2, 3, 4, 5, 6, 7, 8].map((n) => dzien(n)).join('')
      + T(Z(1), 1, 'zeg') + T(Z(2), 2, 'zeg') + T(W(2), 2, 'moja') + T(W(3), 3, 'moja') + T(Z(5), 5, 'zeg') + T(W(5), 5, 'moja') + T(W(6), 6, 'moja') + T(Z(7), 7, 'zeg') + T(W(7), 7, 'moja') + T(Z(8), 8, 'zeg'));
    const przed = stan(pg);
    pg.sql([1, 2, 3, 4].map((n) => polacz(n)).join(''));
    assert.deepEqual([1, 2, 3, 4].map(slad), ['mapa-wpis:m-zeg wpis:t-zeg', 'mapa-wpis:m-moja wpis:t-moja', 'mapa-wpis:m-moja wpis:t-moja', ''], 'po połączeniu: własna trasa wpisu zostaje, brakującą daje zegarek');
    pg.sql([1, 2, 3, 4].map((n) => cofnij(n)).join(''));
    assert.deepEqual(stan(pg), przed, 'cofnięcie ma oddać obie trasy i obie linie co do wiersza');

    // Dociąganie tras pyta intervals po numerze z zegarka, więc po połączeniu może dopisać trasę albo zastąpić własną trasę wpisu trasą biegu z zegarka.
    const dociagnij = (n) => `insert into public.trasy (log_id, athlete_id, ksztalt, dystans_m) values ('${W(n)}', '${konto(n)}', 't-zeg-nowsza', 5000) on conflict (log_id) do update set ksztalt = excluded.ksztalt, utworzono = now() + interval '1 hour';
      insert into public.trasy_mapa (log_id, athlete_id, linia) values ('${W(n)}', '${konto(n)}', 'm-zeg-nowsza') on conflict (log_id) do update set linia = excluded.linia, utworzono = now() + interval '1 hour';\n`;
    pg.sql([1, 4, 5, 6].map((n) => polacz(n) + dociagnij(n) + cofnij(n)).join(''));
    assert.deepEqual([1, 4, 5, 6].map(slad), ['mapa-zegarek:m-zeg-nowsza zegarek:t-zeg-nowsza', 'mapa-zegarek:m-zeg-nowsza zegarek:t-zeg-nowsza',
      'mapa-wpis:m-moja mapa-zegarek:m-zeg wpis:t-moja zegarek:t-zeg', 'mapa-wpis:m-moja wpis:t-moja'], 'własna trasa wpisu nie ginie, trasa biegu nie zostaje przy wpisie');
  } finally { pg.zamknij(); }
});

test('(4) cofnięcie zgody na mapę: linia znika też z kopii i nie wraca, trasa prywatna wraca', tylkoBaza, () => {
  const pg = nowaBaza(widoczne);
  try {
    const T = (log, n, k) => trasa(log, n, 't-' + k) + linia(log, n, 'm-' + k), zgoda = (n, jest) => `update public.athletes set trasy_publiczne = ${jest} where id = '${konto(n)}';\n`;
    pg.sql(MIG + odWczoraj + [1, 2, 3, 4].map((n) => dzien(n) + T(Z(n), n, 'zegarek' + n) + T(W(n), n, 'moja' + n) + polacz(n)).join(''));
    // 1: cofnięta zgoda, 2: cofnięta i dana od nowa, 3: zmiana czegoś innego, 4: ukryty profil
    pg.sql(zgoda(1, false) + zgoda(2, false) + zgoda(2, true) + `update public.athletes set full_name = 'Inne Imię', trasy_publiczne = true where id = '${konto(3)}'; update public.athletes set is_public = false where id = '${konto(4)}';`);
    const kopie = pg.sql("select string_agg(kopia::text, ' ' order by zegarek_id) from public.powtorki_decyzje");
    assert.deepEqual(['zegarek', 'moja'].flatMap((k) => [1, 2, 3, 4].filter((n) => kopie.includes('m-' + k + n))), [3, 3], 'w kopii są linie tylko tych kont, które nadal mają zgodę');
    pg.sql([1, 2, 3, 4].map((n) => cofnij(n)).join(''));
    assert.deepEqual(lista(pg, 'select linia from public.trasy_mapa'), ['m-moja3', 'm-zegarek3']);
    assert.equal(lista(pg, 'select ksztalt from public.trasy').length, 8);
  } finally { pg.zamknij(); }
});

test('(5) podgląd z zegarka i znacznik „zmieniony po końcu biegu” wracają do swojego treningu', tylkoBaza, () => {
  const pg = nowaBaza(widoczne);
  try {
    const akt = (log, nr) => `insert into public.intervals_activities (athlete_id, intervals_activity_id, linked_training_log_id) values ('${konto(1)}', '${nr}', '${log}');\n`;
    pg.sql(MIG + odWczoraj + dzien(1) + akt(Z(1), 'i1') + akt(W(1), 'dawny') + `insert into public.akcja_biegi values ('${konto(77)}'), ('${konto(78)}'); insert into public.akcja_bieg_treningi_po_koncu (log_id, bieg_id) values ('${Z(1)}', '${konto(77)}'), ('${W(1)}', '${konto(78)}');`);
    const przed = stan(pg);
    pg.sql(polacz(1));
    assert.equal(pg.sql(`select count(*) from public.intervals_activities where linked_training_log_id = '${W(1)}'`), '2');
    pg.sql(cofnij(1));
    assert.deepEqual(stan(pg), przed);
    // Bieg wirtualny usunięty w międzyczasie nie blokuje cofnięcia; podgląd dociągnięty po połączeniu należy do biegu z zegarka.
    pg.sql(`delete from public.intervals_activities where intervals_activity_id = 'i1';` + polacz(1) + akt(W(1), 'i1') + `delete from public.akcja_biegi where id = '${konto(77)}';` + cofnij(1));
    assert.deepEqual(lista(pg, "select intervals_activity_id || ' ' || linked_training_log_id from public.intervals_activities"), ['dawny ' + W(1), 'i1 ' + Z(1)]);
    assert.deepEqual(lista(pg, 'select log_id::text from public.akcja_bieg_treningi_po_koncu'), [W(1)]);
  } finally { pg.zamknij(); }
});

test('(9) link, tło karty i „start treningowy” dodane przy biegu z zegarka przechodzą do wpisu, a po cofnięciu wracają', tylkoBaza, () => {
  const pg = nowaBaza(widoczne);
  try {
    const pola = (id) => pg.sql(`select concat_ws(' ', coalesce(strava_link, '-'), coalesce(card_bg_url, '-'), coalesce(casual_effort::text, '-'), coalesce(athlete_reaction, '-')) from public.training_logs where id = '${id}'`);
    pg.sql(MIG + odWczoraj + dzien(1) + dzien(2) + `update public.training_logs set strava_link = 'z', card_bg_url = 'tlo-z', casual_effort = true, athlete_reaction = 'ok-z' where id in ('${Z(1)}', '${Z(2)}');
      update public.training_logs set strava_link = '', casual_effort = false where id = '${W(1)}'; update public.training_logs set strava_link = 'w', card_bg_url = 'tlo-w', athlete_reaction = 'ok-w' where id = '${W(2)}';`);
    const przed = stan(pg);
    pg.sql(polacz(1) + polacz(2));
    assert.deepEqual([pola(W(1)), pola(W(2))], ['z tlo-z true ok-z', 'w tlo-w true ok-w']);
    pg.sql(cofnij(1) + cofnij(2));
    assert.deepEqual(stan(pg), przed);
  } finally { pg.zamknij(); }
});

test('(6) 80 losowych dni: stan po cofnięciu zgadza się z regułą, osoba po osobie', tylkoBaza, () => {
  let ziarno = 644, nr = 0; const los = (n) => { ziarno = (ziarno * 48271) % 2147483647; return ziarno % n; };
  const pg = nowaBaza(widoczne), DNI = 80, start = [], zmiany = [], oczekiwane = [];
  const pozniej = "update public.spolecznosc_brawa set utworzono = utworzono - interval '2 hours' where utworzono > now() - interval '1 hour';\n";   // jedna osoba może dać 60 braw na godzinę
  const przelacz = (n, kto, typ, jest) => (jest ? `delete from public.log_reactions where log_id = '${W(n)}' and athlete_id = '${konto(kto)}' and reaction_type = '${typ}';\n` : reakcja(W(n), kto, typ));
  try {
    for (let n = 1; n <= DNI; n++) {
      const w = { z: [], w: [] }; start.push(dzien(n));
      for (const kto of IKSY) {
        for (const [strona, log] of [['z', Z(n)], ['w', W(n)]]) if (los(3) === 0) {   // komentarz, czasem skasowany po połączeniu
          const k = 'k' + ++nr; start.push(komentarz(log, kto, k)); if (los(4) === 0) zmiany.push(`delete from public.log_comments where body = '${k}';\n`); else w[strona].push(k); }
        if (los(5) === 0) { const k = 'k' + ++nr; zmiany.push(komentarz(W(n), kto, k)); w.w.push(k); }
        // Reakcja i brawo tej osoby: przy zegarku, przy wpisie, przy obu albo wcale; potem 0, 1 albo 2 dotknięcia przycisku przy połączonym treningu.
        for (const co of ['fire', 'brawo']) {
          const uZ = los(2) === 0, uW = los(2) === 0, dotkniec = los(3), dotknij = (log, jest) => (co === 'brawo' ? brawo(log, kto) : przelacz(n, kto, co, jest));
          if (uZ) start.push(co === 'brawo' ? brawo(Z(n), kto) : reakcja(Z(n), kto, co)); if (uW) start.push(co === 'brawo' ? brawo(W(n), kto) : reakcja(W(n), kto, co));
          let jest = uZ || uW; for (let i = 0; i < dotkniec; i++) { zmiany.push(dotknij(W(n), jest)); jest = !jest; }
          const nazwa = co + kto; if (!dotkniec) { if (uZ) w.z.push(nazwa); if (uW) w.w.push(nazwa); } else if (jest) w.w.push(nazwa);
        }
      }
      start.push(pozniej); zmiany.push(pozniej); oczekiwane.push([w.z.sort(), w.w.sort()]);
    }
    pg.sql(MIG + odWczoraj + start.join(''));
    const wszystkie = (co) => Array.from({ length: DNI }, (_, i) => co(i + 1)).join('');
    pg.sql(wszystkie(polacz) + zmiany.join('') + wszystkie(cofnij));
    const jest = JSON.parse(pg.sql(`select jsonb_object_agg(log, co) from (select log, jsonb_agg(co) co from (select log_id::text log, body co from public.log_comments
      union all select log_id::text, reaction_type || right(athlete_id::text, 3) from public.log_reactions union all select substr(klucz, 3), 'brawo' || right(kto::text, 3) from public.spolecznosc_brawa) q group by log) q`));
    for (let n = 1; n <= DNI; n++) assert.deepEqual([(jest[Z(n)] || []).sort(), (jest[W(n)] || []).sort()], oczekiwane[n - 1], 'dzień ' + n);
  } finally { pg.zamknij(); }
});

test('(7) retencja: kopie z tętnem znikają po 14 dniach same, bez otwierania ekranu pytań', tylkoBaza, () => {
  const pg = nowaBaza(widoczne);
  try {
    pg.sql(MIG + odWczoraj + [1, 2, 3].map((n) => dzien(n) + polacz(n)).join('') + dzien(4) + wola(4, [`powtorka_odpowiedz('${Z(4)}')`, 'osobny']));
    const starsze = (n, ile) => `update public.powtorki_decyzje set kiedy = now() - interval '${ile}' where zegarek_id = '${Z(n)}';\n`;
    pg.sql(starsze(1, '14 days 1 minute') + starsze(2, '13 days 23 hours') + starsze(4, '15 days'));
    const zadania = JSON.parse(pg.sql("select coalesce(jsonb_agg(jsonb_build_array(jobname, schedule, active)), '[]') from cron.job"));
    assert.deepEqual(zadania, [['powtorki-kopie-14d', '23 * * * *', true]]);
    // Zadanie chodzi samo co godzinę; tu uruchamiamy dokładnie jego polecenie. Nikt nie woła powtorki_moje().
    pg.sql(pg.sql("select command from cron.job where jobname = 'powtorki-kopie-14d'"));
    assert.deepEqual(lista(pg, 'select zegarek_id::text from public.powtorki_decyzje'), [Z(2), Z(3)]);
    assert.equal(pg.sql("select count(*) from public.powtorki_decyzje where kopia::text like '%heart_rate%'"), '2');
    pg.sql(cofnij(2) + wola(1, [`powtorka_cofnij('${Z(1)}')`, 'nieaktualne']));
    // Drugie zabezpieczenie, gdyby zadanie stanęło: ekran pytań też usuwa stare kopie, wszystkich kont, a po 14 dniach cofnąć się nie da.
    pg.sql(starsze(3, '14 days 1 minute') + wola(3, [`powtorka_cofnij('${Z(3)}')`, 'nieaktualne']) + jako(9) + 'select public.powtorki_moje(); reset role;');
    assert.equal(pg.sql('select count(*) from public.powtorki_decyzje'), '0');
    pg.sql(MIG);
    assert.equal(pg.sql('select count(*) from cron.job'), '1', 'ponowna migracja nie dokłada drugiego zadania');
  } finally { pg.zamknij(); }
});

test('(8) wycofanie nie zostawia kopii bez sprzątania, a bez pg_cron migracja nie wchodzi', tylkoBaza, () => {
  const pg = nowaBaza(widoczne), bez = nowaBaza(widoczne, { cron: false });
  try {
    assert.match(blad(() => bez.sql(MIG)), /20261285: .*pg_cron.*nic nie zapisane/);
    assert.equal(bez.sql("select count(*) from pg_class where relname like 'powtorki%'"), '0');
    for (const t of ['log_reactions', 'trasy', 'trasy_mapa', 'akcja_bieg_treningi_po_koncu']) {   // z takiej kolumny kopia nie wróciłaby do tabeli
      pg.sql(`alter table public.${t} add column liczona integer generated always as (1 + 1) stored`);
      assert.match(blad(() => pg.sql(MIG)), new RegExp(`20261285: ${t} ma kolumnę liczoną przez bazę.*nic nie zapisane`));
      pg.sql(`alter table public.${t} drop column liczona`);
    }
    pg.sql(MIG + odWczoraj + dzien(1) + polacz(1));
    assert.match(pg.sql(WYC), /tabele zostały, kopii do cofnięcia: 1/);
    assert.equal(pg.sql('select count(*) from cron.job'), '1', 'tabele z kopiami zostały, więc sprzątanie też');
    pg.sql("update public.powtorki_decyzje set kiedy = now() - interval '15 days'");
    pg.sql(pg.sql("select command from cron.job where jobname = 'powtorki-kopie-14d'"));
    assert.equal(pg.sql('select count(*) from public.powtorki_decyzje'), '0');
    assert.match(pg.sql(WYC), /tabele usunięte/);
    assert.equal(pg.sql('select count(*) from cron.job'), '0', 'zadanie nie może chodzić po usuniętej tabeli');
    assert.equal(pg.sql("select (select count(*) from pg_trigger where tgname like 'powtorki%') + (select count(*) from pg_proc where proname like 'powtork%')"), '0', 'po wycofaniu nie zostaje nic');
  } finally { pg.zamknij(); bez.zamknij(); }
});
