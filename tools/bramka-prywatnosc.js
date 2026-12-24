#!/usr/bin/env node
/* BRAMKA PRYWATNOŚCI (blizna 651, Privacy Shield): trzy rzeczy, które rozjeżdżają się po cichu, bo żyją w kilku plikach naraz.
 *
 * CO PILNUJE:
 *   1. USUWANIE KONTA. delete_my_account konta nie kasuje, tylko je anonimizuje, więc kaskady kluczy obcych do athletes i auth.users
 *      nigdy się nie odpalają. Każda tabela z migracji, która wskazuje na osobę, musi więc: stać w delete_my_account, wisieć kaskadą
 *      na tabeli, którą delete_my_account kasuje, albo stać na liście WYJATKI z powodem. Nowa tabela bez żadnego z trzech = czerwono.
 *   2. DOSTAWCY. Każdy zewnętrzny adres w funkcjach Edge stoi na liście HOSTY z opisem danych. Gdy dostawca dostaje dane osób,
 *      jego nazwa musi stać w privacy.html. Nowy adres spoza listy = czerwono.
 *   3. ODCZYT DANYCH O ZDROWIU. Kto czyta tabele z danymi o zdrowiu według migawki supabase/schema/rls: lista CZYTELNICY zapisuje stan
 *      i decyzję. Nowa droga odczytu (np. trener albo każdy zalogowany) = czerwono, dopóki ktoś świadomie nie dopisze jej tutaj.
 * OTWARTE SPRAWY (pole `otwarte`) nie są błędem: bramka je wypisuje przy każdym przebiegu, żeby nie zginęły. Ich opis: docs/prywatnosc/.
 * CZEGO NIE PILNUJE: stanu produkcji (czyta tylko repo), treści wysyłanej do modeli AI (tools/bramka-ai.js na gałęzi
 *   codex/biegamy-run-prywatnosc-ai), plików w Storage ani tabel utworzonych poza migracjami po dacie migawki funkcji. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const KORZEN = path.join(__dirname, '..');
const MIGRACJE = 'supabase/migrations';
const FUNKCJA_ZRZUT = 'supabase/schema/funkcje/delete_my_account.sql';

/* ───────────── 1. USUWANIE KONTA ───────────── */
/* Tabela wskazująca na osobę, której delete_my_account nie dotyka i żadna kaskada z kasowanej tabeli jej nie sięga. `otwarte` = sprawa do decyzji. */
const WYJATKI = {
  akcja_bieg_uczestnicy: { powod: 'bieg wirtualny: własne sprzątanie 90 dni po biegu (akcja_bieg_sprzatanie) i liczniki zbiorcze', otwarte: 'U2: zapis usuniętego konta (imię, także imię dziecka) zostaje do sprzątania po biegu; rozwiązanie gotowe w migracji 20261293 (imię znika od razu, liczby zostają), czeka na audyt i zgodę Dyrektora' },
  akcja_bieg_maile: { powod: 'jak akcja_bieg_uczestnicy', otwarte: 'U2' },
  akcja_bieg_zgody: { powod: 'jak akcja_bieg_uczestnicy', otwarte: 'U2' },
  akcja_bieg_treningi_po_koncu: { powod: 'zamrożone wyniki biegu; wskazuje trening, nie osobę (log_id bez kaskady)', otwarte: 'U2' },
  akcja_cegielki: { powod: 'kolumna `dodal` to konto trenera, które wpisało cegiełkę; konta trenera nie usuwa się tą drogą' },
  akcja_firmy: { powod: 'kolumna `dodal` to konto trenera' },
  akcja_firmy_zgloszenia: { powod: 'kolumna `decyzja_kto` to konto trenera; dane firmy mają własne terminy kasowania (polityka, sekcja 12)' },
  akcja_ulica: { powod: 'kolumna `zmienil` to konto trenera' },
  akcje: { powod: 'ustawienia akcji; `wyprawa_athlete_ids` to dwoje uczestników wyprawy (trenerzy)' },
  konkurs_zgloszenia: { powod: 'znika kaskadą razem z wpisem (wpis_id), a wpisy kasuje delete_my_account od 20261290' },
  moderacja_dziennik: { powod: 'ślad decyzji moderatora: kto i kiedy ukrył treść; zostaje dla rozliczalności', otwarte: 'U3: po usunięciu konta moderatora dziennik wskazuje zanonimizowany wiersz; do potwierdzenia z prawnikiem' },
  przepisy_reczne: { powod: 'przepis zostaje w bibliotece; autor_id wskazuje zanonimizowany wiersz („Usunięty użytkownik”)' },
  okladki_log: { powod: 'dziennik generowania okładek; `kto` to konto trenera' },
};
/* Tabele, które delete_my_account kasuje pośrednio: kaskada z tabeli kasowanej wprost. Lista jawna, żeby było widać, na czym stoimy. */
const KASKADA_Z = ['training_logs', 'nutrition_profiles', 'wpisy', 'wpisy_komentarze', 'trainings', 'training_plans'];

const bezKomentarzySql = (s) => s.replace(/--[^\n]*/g, '');
function tabeleZMigracji(czytaj, listaMigracji) {
  const tabele = new Map();
  for (const plik of listaMigracji) {
    if (/WYCOFANIE/.test(plik)) continue;
    const sql = bezKomentarzySql(czytaj(MIGRACJE + '/' + plik));
    for (const m of sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.(\w+)\s*\(([\s\S]*?)\n\)\s*;/gi)) {
      const kolumny = [];
      for (const linia of m[2].split('\n')) {
        const k = /^\s*(\w+)\s+uuid(\[\])?\b(.*)$/i.exec(linia);
        if (!k) continue;
        const ref = /references\s+(auth\.users|public\.\w+)/i.exec(k[3]);
        const cel = ref ? ref[1].toLowerCase().replace(/^public\./, '') : null;
        const osoba = (cel && /^(auth\.users|athletes|profiles|coaches)$/.test(cel)) || (!cel && /^(athlete_id|user_id|konto|konto_id|owner_id|kto)$/i.test(k[1])) || (k[2] && /athlete|user|konto/i.test(k[1]));
        kolumny.push({ nazwa: k[1], cel, kaskada: /on\s+delete\s+cascade/i.test(k[3]), osoba: !!osoba });
      }
      tabele.set(m[1].toLowerCase(), { plik, kolumny });
    }
    for (const m of sql.matchAll(/drop\s+table\s+(?:if\s+exists\s+)?public\.(\w+)/gi)) tabele.delete(m[1].toLowerCase());
  }
  return tabele;
}
/* Tabele, których dotyka delete_my_account: zrzut funkcji z bazy i każda migracja, która zmienia jej treść.
   Liczy się tylko polecenie z warunkiem po v_uid albo v_athlete_id (zmienne tej funkcji), żeby inne DELETE z tej samej migracji nie udawały kasowania konta. */
function kasowane(czytaj, listaMigracji) {
  const wynik = new Set(), zbierz = (sql) => { for (const m of sql.matchAll(/(?:delete\s+from|update)\s+public\.(\w+)\b[^;]*?\bv_(?:uid|athlete_id)\b/gi)) wynik.add(m[1].toLowerCase()); };
  zbierz(czytaj(FUNKCJA_ZRZUT));
  for (const plik of listaMigracji) {
    if (/WYCOFANIE/.test(plik)) continue;
    const sql = czytaj(MIGRACJE + '/' + plik);
    if (/delete_my_account/.test(bezKomentarzySql(sql))) zbierz(sql);
  }
  return wynik;
}
function sprawdzUsuwanie(czytaj, listaMigracji) {
  const bledy = [], otwarte = [], tabele = tabeleZMigracji(czytaj, listaMigracji), kas = kasowane(czytaj, listaMigracji);
  for (const [nazwa, t] of tabele) {
    const osobowe = t.kolumny.filter((k) => k.osoba);
    if (!osobowe.length || kas.has(nazwa)) continue;
    const kaskada = t.kolumny.some((k) => k.kaskada && k.cel && KASKADA_Z.includes(k.cel) && kas.has(k.cel));
    const wyj = Object.hasOwn(WYJATKI, nazwa) ? WYJATKI[nazwa] : null;
    if (wyj) { if (wyj.otwarte) otwarte.push(`usuwanie konta, ${nazwa}: ${wyj.otwarte}`); continue; }
    if (kaskada) continue;
    bledy.push(`${nazwa} (${t.plik}): kolumna ${osobowe.map((k) => k.nazwa).join(', ')} wskazuje na osobę, a usunięcie konta tej tabeli nie rusza. `
      + 'Kaskada do athletes albo auth.users nie zadziała, bo konto jest anonimizowane. Dopisz DELETE do delete_my_account albo wpis z powodem w WYJATKI (tools/bramka-prywatnosc.js).');
  }
  for (const nazwa of Object.keys(WYJATKI)) {
    if (kas.has(nazwa)) bledy.push(`${nazwa}: stoi w WYJATKI, a delete_my_account już ją kasuje. Usuń wpis.`);
    else if (!tabele.has(nazwa) && !istniejePozaMigracjami(czytaj, nazwa)) bledy.push(`${nazwa}: stoi w WYJATKI, a takiej tabeli nie ma. Usuń wpis.`);
  }
  return { bledy, otwarte };
}
const istniejePozaMigracjami = (czytaj, nazwa) => { try { czytaj('supabase/schema/rls/' + nazwa + '.txt'); return true; } catch { return false; } };

/* ───────────── 2. DOSTAWCY ───────────── */
/* dane: co dostaje. polityka: słowo, które musi stać w privacy.html, gdy dostawca dostaje dane osób; null = bez danych osób. */
const HOSTY = {
  'www.w3.org': { dane: 'nazwa przestrzeni SVG w kodzie karty; to nie jest wywołanie sieciowe', polityka: null },
  'esm.sh': { dane: 'pobranie bibliotek przy starcie funkcji; bez danych osób', polityka: null },
  'deno.land': { dane: 'pobranie bibliotek przy starcie funkcji; bez danych osób', polityka: null },
  'biegamy.run': { dane: 'własna domena (adresy w mailach, CORS)', polityka: null },
  'api.biegamy.run': { dane: 'własna domena', polityka: null },
  'run.biegamy.app': { dane: 'własna domena aplikacji', polityka: null },
  'filipjanczak1989-png.github.io': { dane: 'własny hosting plików statycznych', polityka: 'GitHub Pages' },
  'afqojgkaveykxbltxzwm.supabase.co': { dane: 'własny projekt Supabase', polityka: 'Supabase' },
  'api.anthropic.com': { dane: 'raporty, plany, brief, analizy, zrzuty treningów, zdjęcia posiłków i wpisów', polityka: 'Anthropic' },
  'generativelanguage.googleapis.com': { dane: 'pytania do Okienka i dane z aplikacji potrzebne do odpowiedzi; opisy do obrazków', polityka: 'Gemini' },
  'intervals.icu': { dane: 'identyfikator i token połączenia; pobranie treningów, tętna spoczynkowego, HRV, snu i gotowości', polityka: 'intervals.icu',
    otwarte: 'P2: polityka (sekcja 4) nie wymienia snu, HRV, tętna spoczynkowego i gotowości z intervals.icu ani zgłoszeń bólu' },
  'api.resend.com': { dane: 'adres e-mail i treść wiadomości (także raport treningowy)', polityka: 'Resend' },
  'api.giphy.com': { dane: 'fraza wyszukiwania', polityka: 'Giphy' },
  'api.open-meteo.com': { dane: 'współrzędne miasta do prognozy', polityka: 'prognozy pogody' },
  'geocoding-api.open-meteo.com': { dane: 'nazwa miasta', polityka: 'prognozy pogody' },
  'api.elevenlabs.io': { dane: 'tekst do przeczytania na głos na stanowisku Czesława (trener i testerzy)', polityka: null,
    otwarte: 'P3: ElevenLabs nie stoi w polityce (sekcja 5); do decyzji, czy tekst wpisany przez trenera lub testera to dane osób' },
  'api.unsplash.com': { dane: 'fraza do wyszukania zdjęcia potrawy; bez konta', polityka: null, otwarte: 'P3: dostawca niewymieniony w polityce (fraza bez osoby)' },
  'world.openfoodfacts.org': { dane: 'kod kreskowy albo nazwa produktu; bez konta', polityka: null, otwarte: 'P3: dostawca niewymieniony w polityce (fraza bez osoby)' },
  'api.nal.usda.gov': { dane: 'nazwa produktu; bez konta', polityka: null, otwarte: 'P3: dostawca niewymieniony w polityce (fraza bez osoby)' },
};
const kodBezKomentarzy = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'`])\/\/.*$/gm, '$1');
function sprawdzDostawcow(czytaj, plikiFunkcji) {
  const bledy = [], otwarte = [], widziane = new Map();
  for (const p of plikiFunkcji) {
    for (const m of kodBezKomentarzy(czytaj(p)).matchAll(/https?:\/\/([a-z0-9][a-z0-9.-]*\.[a-z]{2,})/gi)) {
      const host = m[1].toLowerCase();
      if (!widziane.has(host)) widziane.set(host, p);
    }
  }
  const polityka = czytaj('privacy.html');
  for (const [host, plik] of widziane) {
    const wpis = Object.hasOwn(HOSTY, host) ? HOSTY[host] : null;
    if (!wpis) { bledy.push(`${host} (${plik}): zewnętrzny adres spoza listy HOSTY (tools/bramka-prywatnosc.js). Dopisz go z opisem danych, a gdy dostaje dane osób, najpierw do polityki prywatności.`); continue; }
    if (wpis.polityka && !polityka.includes(wpis.polityka)) bledy.push(`${host}: dostaje dane osób, a w privacy.html nie ma słowa „${wpis.polityka}”.`);
    if (wpis.otwarte) otwarte.push(`dostawca ${host}: ${wpis.otwarte}`);
  }
  for (const host of Object.keys(HOSTY)) if (!widziane.has(host)) bledy.push(`${host}: stoi na liście HOSTY, a żadna funkcja go nie woła. Usuń wpis.`);
  return { bledy, otwarte };
}

/* ───────────── 3. ODCZYT DANYCH O ZDROWIU ───────────── */
/* Kto czyta (SELECT albo ALL) według migawki. wlasciciel = własne wiersze; trener = trener tej osoby, bez pytania o zgodę; trener-za-zgoda = trener
   po zgodzie zawodnika; trener-swoje = własne notatki i briefy trenera; kazdy-trener = każde konto trenera; zalogowani = każdy zalogowany; anonim-z-kluczem = formularz bez konta. */
const CZYTELNICY = {
  training_logs: { kto: ['trener', 'wlasciciel'], otwarte: 'T1: trener czyta tętno, samopoczucie i komentarze bez zapisanej zgody na dane o zdrowiu' },
  wellness: { kto: ['trener', 'wlasciciel'], otwarte: 'T1: trener czyta tętno spoczynkowe, HRV, sen i gotowość bez zapisanej zgody (decyzja Filipa 9.12.2026, do potwierdzenia z prawnikiem)' },
  injuries: { kto: ['trener', 'wlasciciel'], otwarte: 'T1: trener czyta zgłoszenia bólu bez zapisanej zgody' },
  nutrition_meals: { kto: ['trener', 'wlasciciel'], otwarte: 'T2: migawka sprzed 20261260 (trener bez zgody); po zrzucie z produkcji ma tu stać trener-za-zgoda' },
  nutrition_profiles: { kto: ['trener', 'wlasciciel'], otwarte: 'T2: jak nutrition_meals' },
  ai_reports: { kto: ['trener', 'wlasciciel'] },
  ai_alerts: { kto: ['trener'], otwarte: 'T3: zawodnik nie widzi alertów AI o sobie; prawo dostępu obsługiwane ręcznie' },
  intervals_activities: { kto: ['wlasciciel'] },
  strava_activities: { kto: ['wlasciciel'] },
  athlete_intake_forms: { kto: ['anonim-z-kluczem', 'kazdy-trener'], otwarte: 'T4: wysłaną ankietę (kontuzje, choroby, skan badań krwi) czyta każde konto trenera, zanim którykolwiek ją przyjmie' },
  coach_athlete_notes: { kto: ['trener-swoje'], otwarte: 'T3: notatki trenera o zawodniku zostają u byłego trenera po zmianie trenera i nie są widoczne dla zawodnika' },
  daily_briefs: { kto: ['trener-swoje'] },
  okienko_pamiec: { kto: ['wlasciciel'] },
};
function czytelnicyZMigawki(tresc) {
  const kto = new Set();
  for (const blok of tresc.split(/\n\s*\[\d+\]\s+/).slice(1)) {
    if (!/polecenie\s*:\s*(SELECT|ALL)\b/.test(blok)) continue;
    const warunek = (/warunek\s*:\s*(.*)/.exec(blok) || [, ''])[1], role = (/role\s*:\s*(.*)/.exec(blok) || [, ''])[1].trim();
    if (/x-intake-token/.test(warunek)) { kto.add('anonim-z-kluczem'); continue; }
    if (/_trener_ma_zgode\(/.test(warunek)) { kto.add('trener-za-zgoda'); continue; }
    if (/auth_is_coach\(\)/.test(warunek)) { kto.add('kazdy-trener'); continue; }
    if (/auth\.role\(\)\s*=\s*'authenticated'|^\(?true\)?$|auth\.uid\(\) IS NOT NULL\)?$/.test(warunek.trim())) kto.add('zalogowani');
    if (/user_id = auth\.uid\(\)|auth\.uid\(\) = athlete_id/.test(warunek)) kto.add('wlasciciel');
    if (/athletes\.coach_id = auth\.uid\(\)|a\.coach_id = auth\.uid\(\)/.test(warunek)) kto.add('trener');
    else if (/coach_id = auth\.uid\(\)|coaches\.id = auth\.uid\(\)/.test(warunek)) kto.add('trener-swoje');
    if (role === 'anon') kto.add('anonim');
  }
  return [...kto].sort();
}
function sprawdzOdczyt(czytaj) {
  const bledy = [], otwarte = [];
  for (const [tabela, wpis] of Object.entries(CZYTELNICY)) {
    let tresc;
    try { tresc = czytaj('supabase/schema/rls/' + tabela + '.txt'); } catch { bledy.push(`${tabela}: brak migawki supabase/schema/rls/${tabela}.txt. Zrób zrzut albo usuń wpis z CZYTELNICY.`); continue; }
    if (!/RLS\s*:\s*WŁĄCZONE/.test(tresc)) bledy.push(`${tabela}: tabela z danymi o zdrowiu bez włączonego zabezpieczenia wierszy.`);
    if (/anon\s*:\s*(?!— brak)\S/.test((/UPRAWNIENIA \(tabelowe\)([\s\S]*?)UPRAWNIENIA \(kolumnowe/.exec(tresc) || [, ''])[1]) && !wpis.kto.includes('anonim-z-kluczem')) bledy.push(`${tabela}: rola anon ma uprawnienia do tabeli z danymi o zdrowiu.`);
    const jest = czytelnicyZMigawki(tresc), ma = [...wpis.kto].sort();
    if (JSON.stringify(jest) !== JSON.stringify(ma)) bledy.push(`${tabela}: według migawki czytają [${jest.join(', ')}], a lista CZYTELNICY mówi [${ma.join(', ')}]. Nowa droga odczytu danych o zdrowiu wymaga decyzji i wpisu w tools/bramka-prywatnosc.js.`);
    if (wpis.otwarte) otwarte.push(`odczyt ${tabela}: ${wpis.otwarte}`);
  }
  return { bledy, otwarte };
}

/* ───────────── całość ───────────── */
function plikiFunkcji() {
  const wynik = [], idz = (d) => { for (const e of fs.readdirSync(path.join(KORZEN, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) idz(p); else if (/\.(ts|mjs|js)$/.test(e.name)) wynik.push(p); } };
  idz('supabase/functions');
  return wynik.sort();
}
const listaMigracji = () => fs.readdirSync(path.join(KORZEN, MIGRACJE)).filter((n) => n.endsWith('.sql')).sort();
function sprawdz(czytaj, migracje = listaMigracji(), funkcje = plikiFunkcji()) {
  const czesci = [sprawdzUsuwanie(czytaj, migracje), sprawdzDostawcow(czytaj, funkcje), sprawdzOdczyt(czytaj)];
  return { bledy: czesci.flatMap((c) => c.bledy), otwarte: czesci.flatMap((c) => c.otwarte) };
}

function samokontrola() {
  const prawda = (p) => fs.readFileSync(path.join(KORZEN, p), 'utf8'), migracje = listaMigracji(), funkcje = plikiFunkcji();
  const podmien = (plik, f) => (p) => (p === plik ? f(prawda(p)) : prawda(p));
  const NOWA = '20269999_proba_bramki.sql', PUSH = 'supabase/functions/send-push/index.ts';
  const zNowa = (sql) => [(p) => (p === MIGRACJE + '/' + NOWA ? sql : prawda(p)), migracje.concat(NOWA)];
  const proby = [
    ['nowa tabela z athlete_id i kaskadą do athletes, bez kasowania', ...zNowa('create table public.proba_bramki (\n  id bigint primary key,\n  athlete_id uuid not null references public.athletes (id) on delete cascade\n);')],
    ['nowa tabela z kontem bez klucza obcego', ...zNowa('create table if not exists public.proba_bramki (\n  id bigint primary key,\n  konto uuid not null\n);')],
    ['nowy zewnętrzny adres w funkcji', podmien(PUSH, (s) => s + '\nawait fetch("https://api.nowy-dostawca.example.com/v1");'), migracje],
    ['dostawca danych osób zniknął z polityki', podmien('privacy.html', (s) => s.replaceAll('Resend', 'Dostawca poczty')), migracje],
    ['każdy zalogowany czyta tętno spoczynkowe i sen', podmien('supabase/schema/rls/wellness.txt', (s) => s + '\n  [3] wellness_wszyscy\n      polecenie : SELECT   rodzaj: PERMISSIVE\n      role      : authenticated\n      warunek   : (auth.uid() IS NOT NULL)\n'), migracje],
    ['trener czyta cudze treningi z zegarka', podmien('supabase/schema/rls/intervals_activities.txt', (s) => s + '\n  [2] nowa\n      polecenie : SELECT   rodzaj: PERMISSIVE\n      role      : authenticated\n      warunek   : (athlete_id IN ( SELECT athletes.id FROM athletes WHERE (athletes.coach_id = auth.uid())))\n'), migracje],
    ['zabezpieczenie wierszy wyłączone na zgłoszeniach bólu', podmien('supabase/schema/rls/injuries.txt', (s) => s.replace(/RLS(\s*): WŁĄCZONE/, 'RLS$1: WYŁĄCZONE')), migracje],
  ];
  const slepe = proby.filter(([, czytaj, m]) => !sprawdz(czytaj, m, funkcje).bledy.length).map(([n]) => n);
  if (sprawdz(prawda, migracje, funkcje).bledy.length) slepe.push('prawdziwe pliki nie przechodzą, więc próby nic nie mówią');
  return { ile: proby.length, slepe };
}

module.exports = { sprawdz, samokontrola, sprawdzUsuwanie, sprawdzDostawcow, sprawdzOdczyt, czytelnicyZMigawki, tabeleZMigracji, kasowane, WYJATKI, HOSTY, CZYTELNICY, listaMigracji, plikiFunkcji };
if (require.main === module) {
  if (process.argv.includes('--samokontrola')) {
    const { ile, slepe } = samokontrola();
    if (slepe.length) { console.error('BRAMKA PRYWATNOŚCI ślepa na: ' + slepe.join('; ')); process.exit(1); }
    console.log(`Samokontrola bramki prywatności: ${ile} celowych naruszeń, każde złapane.`);
  } else {
    const { bledy, otwarte } = sprawdz((p) => fs.readFileSync(path.join(KORZEN, p), 'utf8'));
    if (otwarte.length) console.log('OTWARTE SPRAWY (' + otwarte.length + ', opis w docs/prywatnosc/):\n- ' + otwarte.join('\n- '));
    if (bledy.length) { console.error('BRAMKA PRYWATNOŚCI:\n- ' + bledy.join('\n- ')); process.exit(1); }
    console.log(`Bramka prywatności: usuwanie konta, ${Object.keys(HOSTY).length} zewnętrznych adresów i ${Object.keys(CZYTELNICY).length} tabel z danymi o zdrowiu zgodne z listami.`);
  }
}
