# BiegaMy.run: materiał do konsultacji prawnej (ochrona danych)

Stan na 24.12.2026, przygotowany z kodu w repozytorium (gałąź `main`, commit `81b6d79`). Nie jest opinią prawną. Opisuje, co aplikacja faktycznie robi, gdzie to się rozmija z polityką prywatności w wersji 1.7 i jakie decyzje są potrzebne. Szczegóły techniczne i dowody: `docs/prywatnosc/raport-privacy-shield-2026-12-24.md` (kody w nawiasach odsyłają do raportu).

## 1. Kontekst w skrócie

- Aplikacja internetowa (PWA) dla biegaczy: dziennik treningów, plany, współpraca trener i zawodnik, społeczność, dziennik żywienia, akcje charytatywne. Około 225 kont, dwoje trenerów.
- Administrator według polityki: osoba fizyczna, projekt opisany jako niebędący działalnością gospodarczą.
- Infrastruktura: Supabase (baza, logowanie, pliki, region UE), GitHub Pages (pliki statyczne).
- Dane o zdrowiu w rozumieniu art. 9 RODO: tętno z treningu i tętno maksymalne, tętno spoczynkowe, HRV, sen i gotowość z zegarka, samopoczucie i komentarze po treningu, zgłoszenia bólu, waga, wzrost, przemiana materii, posiłki, a w ankiecie startowej kontuzje, choroby, leki i opcjonalnie skan badań krwi.

## 2. Mapa danych

| Kategoria | Skąd | Gdzie leży | Kto widzi | Podstawa według polityki | Termin dziś |
|---|---|---|---|---|---|
| Konto: e-mail, imię i nazwisko, telefon, data urodzenia, płeć, miasto, zdjęcie | użytkownik | `auth.users`, `athletes` | użytkownik, jego trener; profil publiczny tylko po włączeniu | umowa | do usunięcia konta |
| Treningi: dystans, czas, tempo, przewyższenie | użytkownik, zegarek przez intervals.icu | `training_logs` | użytkownik, trener; wersja publiczna bez tętna i komentarzy | umowa | do usunięcia konta |
| Tętno, samopoczucie, komentarz po treningu | jak wyżej | `training_logs` | użytkownik, trener | wyraźna zgoda (deklarowana) | do usunięcia konta |
| Tętno spoczynkowe, HRV, sen, gotowość | zegarek przez intervals.icu | `wellness` | użytkownik, trener | wyraźna zgoda (deklarowana) | do usunięcia konta |
| Zgłoszenia bólu | użytkownik | `injuries` | użytkownik, trener | wyraźna zgoda (deklarowana) | do usunięcia konta |
| Waga, wzrost, przemiana materii, posiłki | użytkownik | `nutrition_profiles`, `nutrition_meals` | użytkownik; trener po włączeniu przez zawodnika | wyraźna zgoda (deklarowana) | do usunięcia konta |
| Ankieta startowa, w tym skan badań | kandydat, także bez konta | `athlete_intake_forms`, prywatny magazyn plików | każdy trener po wysłaniu | zgoda z ankiety | brak terminu (R2) |
| Raporty, alerty i briefy AI | wytwarzane z danych wyżej | `ai_reports`, `ai_alerts`, `daily_briefs` | trener; zawodnik tylko raport udostępniony | zgoda (deklarowana) | brak terminu (R1) |
| Notatki trenera o zawodniku | trener | `coach_athlete_notes` | tylko autor | nieopisane | brak terminu (T3) |
| Kształt trasy, mapa | zegarek | `trasy`, `trasy_mapa` | użytkownik, trener; inni po osobnej zgodzie, bez początku i końca | umowa, zgoda | z treningiem |
| Wpisy, komentarze, brawa, zdjęcia | użytkownik | `wpisy` i pokrewne, prywatny magazyn | według widoczności profilu | umowa | do usunięcia wpisu albo konta (po migracji 20261290) |
| Rozmowy z asystentem | użytkownik | `okienko_*` | użytkownik | zgoda | 1 dzień rozmowa, 30 dni dziennik |
| Zgody | użytkownik | `zgody` | użytkownik | obowiązek rozliczalności | do usunięcia konta (kasowane razem z kontem, decyzja z 17.12) |

## 3. Odbiorcy danych

| Odbiorca | Co dostaje | W polityce | Uwagi |
|---|---|---|---|
| Supabase | wszystko | tak | region UE |
| Anthropic (modele Claude) | raporty, plany, briefy, analiza treningu, zrzuty z zegarka, zdjęcia posiłków, zdjęcia wpisów do sprawdzenia | tak | na `main` bez sprawdzania zgody poza analizą (A1); gotowa naprawa czeka na scalenie |
| Google (modele Gemini) | pytania do asystenta i potrzebne dane z aplikacji, opisy do obrazków | tak | |
| intervals.icu | identyfikator, token; pobieramy treningi oraz tętno spoczynkowe, HRV, sen, gotowość | tak, ale bez snu i HRV (P2) | nowe warunki API od 31.12.2026 |
| Resend | e-mail, treść wiadomości, w tym raport treningowy | tak | raport może zawierać dane o zdrowiu |
| ElevenLabs | tekst do przeczytania głosem na stanowisku trenera | **nie** (P3) | tylko trener i testerzy |
| Unsplash, Open Food Facts, USDA | fraza albo kod produktu | **nie** (P3) | bez konta i bez danych osoby |
| Open-Meteo | nazwa miasta, współrzędne miasta | tak, jako „dostawca prognozy pogody” | |
| Giphy | fraza wyszukiwania | tak | |
| Usługi push przeglądarek | zaszyfrowana treść powiadomienia | tak | |
| OpenFreeMap, jsDelivr, Google Fonts | adres IP przy pobraniu pliku | tak | po stronie przeglądarki |

Polityka opisuje przekazanie do USA na podstawie standardowych klauzul umownych. Do potwierdzenia, czy z każdym z tych dostawców faktycznie obowiązuje umowa powierzenia i klauzule (pytanie 8).

## 4. Rejestr zgód: stan i propozycja

Stan dziś:

| Nr | Znaczenie | Tekst i wersja | Gdzie zbierana | Kto ją sprawdza |
|---|---|---|---|---|
| 1 | dane o zdrowiu | karta „Analiza Czesława”, `analiza-czeslawa-1` | karta przy pierwszym pytaniu o trening, przełącznik w profilu | funkcja analizy |
| 2 | AI z danymi o zdrowiu | ta sama karta, jedno kliknięcie zapisuje 1 i 2 | jak wyżej | funkcja analizy |
| 3 do 5 | zarezerwowane, nieużywane | | | |
| 6 | AI: raporty, briefy, plany trenera | tekst do napisania i zatwierdzenia | karty jeszcze nie ma | brama AI na gałęzi `codex/biegamy-run-prywatnosc-ai` |
| 7 | AI: zrzut treningu, zdjęcie albo opis posiłku | tekst do napisania i zatwierdzenia | karty jeszcze nie ma | jak wyżej |
| poza tabelą | zgoda z ankiety startowej (dane, zdrowie, newsletter) | tekst w `ankieta.html`, bez numeru wersji | ankieta | nikt w kodzie |
| poza tabelą | udostępnianie trenerowi posiłków i wagi | dwie flagi w profilu żywieniowym | ekran Jedzenie | reguły bazy |
| poza tabelą | pokazywanie tras innym | flaga w profilu | pytanie w aplikacji, przełącznik | reguły bazy |

Propozycja do oceny: jeden rejestr numerów i trzy brakujące zgody.

- **Nr 3: dane o zdrowiu w dzienniku.** Zbierana przy pierwszej czynności, która zapisuje dane o zdrowiu (pierwszy trening z tętnem albo samopoczuciem, połączenie zegarka, pierwsze zgłoszenie bólu). Krótka karta w stylu obecnej, bez formularza. Szkic tekstu: „BiegaMy zapisze Twoje tętno, sen i odczucia po treningu, żeby pokazać Ci formę. Widzisz je Ty. Możesz to wyłączyć w Ustawieniach.”
- **Nr 4: wgląd trenera w dane o zdrowiu.** Zbierana, gdy zawodnik prosi o trenera albo trener go przyjmuje. Szkic: „Twój trener zobaczy Twoje tętno, sen, odczucia po treningu i zgłoszenia bólu, żeby dobrze prowadzić trening. Możesz to wyłączyć w Ustawieniach; trener będzie wtedy widział sam plan, kilometry, czas i tempo.” Zerowana przy zmianie trenera, tak jak zgody żywieniowe.
- **Nr 5: wolny** (zapas, na przykład import snu i HRV z zegarka jako osobna zgoda, jeśli prawnik uzna, że nie mieści się w nr 3).

Szkice są celowo krótkie, bo taka jest decyzja produktowa (krótka karta przy funkcji zamiast formularza z polityką). Pytanie, czy tak krótki tekst z odnośnikiem „Więcej” spełnia wymóg zgody wyraźnej i poinformowanej (pytanie 2).

## 5. Projekt: wgląd trenera tylko za zgodą (T1)

Dziś trener widzi dane o zdrowiu zawodnika na podstawie samej relacji trenerskiej. Trzy warianty:

- **A. Zgoda nr 4 i egzekwowanie w bazie.** Tabele w całości zdrowotne (`wellness`, `injuries`) dostają warunek zgody w regule odczytu trenera, wzorem żywienia z migracji 20261260. W `training_logs` zdrowie siedzi w kolumnach obok kilometrów (tętno, samopoczucie, komentarz), a reguła wierszowa nie ukrywa kolumn, więc trener musiałby czytać treningi przez widok albo funkcję, która bez zgody oddaje te kolumny puste. To większa zmiana w `trener.html` i kilku funkcjach.
- **B. Zgoda nr 4 tylko jako zapis.** Zgoda jest zbierana i zapisywana, a brak zgody kończy współpracę trenerską (trener nie przyjmuje zawodnika bez niej). Bez zmian w regułach bazy. Najprostsze, ale wycofanie zgody musi wtedy rozwiązywać relację.
- **C. Bez zmian, inna podstawa.** Uznanie, że wystarcza zgoda z ankiety startowej dla zawodników z ankietą i dopisanie jej odpowiednika dla pozostałych.

Szkic warunku dla wariantu A (niesprawdzony, nie jest migracją, do przepisania i przetestowania po decyzji):

```sql
-- czy wołający jest trenerem zawodnika i zawodnik ma aktywną zgodę nr 4
create function public.trener_ma_zgode_zdrowie(p_athlete_id uuid) returns boolean
language sql stable security definer set search_path = '' as $f$
  select exists (
    select 1 from public.athletes a
      join public.zgody z on z.konto = a.user_id and z.nr = 4 and z.wycofana is null
     where a.id = p_athlete_id and a.coach_id = (select auth.uid()));
$f$;
-- wellness i injuries: reguła odczytu trenera z tym warunkiem zamiast samego coach_id
```

Kolejność wdrożenia, żeby trenerzy nie stracili wglądu z dnia na dzień: najpierw karta i zbieranie zgody, potem po uzgodnionym czasie zmiana reguł.

## 6. Proponowane terminy przechowywania

Polityka mówi dziś ogólnie „tak długo, jak masz konto”. Propozycja dla danych bez terminu (R1, R2), do oceny:

| Dane | Propozycja | Uzasadnienie |
|---|---|---|
| Nieprzyjęta ankieta startowa i skan badań | 30 dni od wysłania, potem usunięcie | osoba bez konta nie usunie jej sama; to dane o zdrowiu |
| Przyjęta ankieta | do końca współpracy z trenerem plus 30 dni | potrzebna tylko do prowadzenia |
| Raporty i alerty AI | 12 miesięcy | starsze nie służą prowadzeniu treningu |
| Brief dnia trenera | 30 dni | dokument roboczy |
| Notatki trenera o zawodniku | do końca współpracy plus 30 dni | po zakończeniu współpracy cel ustaje |
| Dziennik użycia AI, dziennik sprawdzania zdjęć | 90 dni, potem same liczby zbiorcze | rozliczenie kosztów i nadużyć |
| Dziennik błędów aplikacji | 90 dni | diagnostyka |
| Zdarzenia bezpieczeństwa | 12 miesięcy | uzasadniony interes, ślad nadużyć |
| Powiadomienia | 90 dni | |
| Zapis faktu usunięcia konta | bez zmian (sam identyfikator techniczny i data) | rozliczalność |
| Kolejka plików do usunięcia po nieudanej próbie | ponawianie co dobę, alarm po 7 dniach | dziś nic jej nie opróżnia (U4) |

## 7. Prawa osób: jak są dziś obsługiwane

| Prawo | Dziś | Luka |
|---|---|---|
| Dostęp i kopia | na prośbę mailem, ręcznie | brak spisanej procedury i listy tabel do eksportu; zawodnik nie widzi alertów AI i notatek trenera o sobie (T3) |
| Przenoszenie | jak wyżej | brak formatu; propozycja: jeden plik JSON z treningami, planami, żywieniem, zgodami i wpisami |
| Sprostowanie | samodzielnie w profilu | |
| Usunięcie | samodzielnie w aplikacji, natychmiast | wpisy i dane społeczności zostawały (U1, naprawa gotowa); zapisy na bieg wirtualny zostają do 90 dni po biegu (U2); konto trenera tylko ręcznie (U5); kopie zapasowe opisane ogólnie |
| Wycofanie zgody | przełączniki: analiza, trasy, żywienie dla trenera | brak przełącznika dla raportów i planów AI (będzie z bramą AI) i dla wglądu trenera (T1) |
| Ograniczenie, sprzeciw | mailem | |

Minimalny zakres samodzielnego eksportu, gdyby miał powstać: przycisk w Ustawieniach, plik JSON składany w przeglądarce z własnych wierszy użytkownika (reguły bazy i tak oddają tylko jego dane), bez nowej funkcji po stronie serwera.

## 8. Pytania do prawnika

1. **Podstawa dla danych o zdrowiu.** Polityka deklaruje wyłącznie wyraźną zgodę (art. 9 ust. 2 lit. a). Zgoda jest zapisywana tylko dla Analizy Czesława. Czy dla samego prowadzenia dziennika (tętno, sen, samopoczucie, ból) potrzebna jest osobna, zapisana zgoda przy pierwszym użyciu (propozycja nr 3), czy wystarczy inna konstrukcja?
2. **Forma zgody.** Czy krótka karta z jednym zdaniem i odnośnikiem „Więcej” do sekcji polityki, z zapisem wersji tekstu i czasu, spełnia wymogi zgody wyraźnej? Czy jedno kliknięcie może zapisywać dwie zgody naraz (1 i 2), skoro mają jeden cel?
3. **Wgląd trenera.** Czy udostępnienie trenerowi tętna, snu, HRV, odczuć i zgłoszeń bólu wymaga wyraźnej zgody zawodnika, czy może opierać się na umowie o prowadzenie treningu? Który z wariantów A, B, C z części 5 jest wystarczający?
4. **Ankieta startowa.** Tekst zgody mówi „dostępne tylko dla trenera (Filip i Kasia)”. Dane z ankiety trafiają też do modelu AI przy briefie trenera. Jak to naprawić: zmiana tekstu, osobna zgoda czy wyłączenie ankiety z briefu? Czy brak zapisanej wersji tekstu zgody w ankiecie jest problemem dla zgód już zebranych?
5. **Zgody już zebrane i dane już przekazane.** Raporty, plany i briefy były generowane z danymi o zdrowiu bez zapisanej zgody. Czy potrzebne są działania wobec użytkowników (informacja, ponowna zgoda) i czy sytuacja wymaga oceny pod kątem naruszenia ochrony danych?
6. **Dzieci.** Polityka: konto od 16 lat, młodsi za zgodą opiekuna. W biegu wirtualnym rodzic dopisuje dziecko (imię, dystans). Czy obecne oświadczenie rodzica wystarcza i czy potrzebna jest weryfikacja wieku przy rejestracji?
7. **Status administratora.** Osoba fizyczna, projekt opisany jako niebędący działalnością gospodarczą, przy płatnym prowadzeniu zawodników i planowanej działalności. Jak poprawnie opisać administratora teraz i po rejestracji działalności? Czy drugi trener jest współadministratorem, osobą upoważnioną czy procesorem?
8. **Dostawcy.** Czy z Anthropic, Google, Resend, ElevenLabs i intervals.icu obowiązują umowy powierzenia i standardowe klauzule? Czy ElevenLabs, Unsplash, Open Food Facts i USDA trzeba wymienić w polityce, skoro nie dostają danych konta? Czy wolno nie wymieniać dostawców AI z nazwy i podać samą kategorię (administrator wolałby kategorię)?
9. **Ocena skutków (DPIA) i rejestr czynności.** Czy przetwarzanie danych o zdrowiu z użyciem AI przy tej skali wymaga oceny skutków? Czy potrzebny jest rejestr czynności przetwarzania?
10. **Retencja.** Czy terminy z części 6 są do obrony? Jak opisać w polityce kopie zapasowe dostawcy?
11. **Usunięcie konta a treści u innych.** Polityka mówi, że komentarze zostają jako „Usunięty użytkownik”, a kod je kasuje. Która wersja jest lepsza prawnie i co z dziennikiem moderacji (U3)?
12. **Notatki trenera i alerty AI.** Czy zawodnik ma prawo dostępu do notatek trenera o sobie i alertów AI, i jak długo były trener może je trzymać (T3)?
13. **Decyzje zautomatyzowane.** Plan z generatora, analiza Czesława i moderacja zdjęć działają automatycznie. Czy któraś z nich to decyzja z art. 22 i co trzeba dopisać w polityce?
14. **Polityka 1.7.** Rozbieżności do poprawienia w wersji 2: sen, HRV, tętno spoczynkowe, gotowość i zgłoszenia bólu w sekcji 4 (P2), zdanie o braku danych o śnie przy zegarku, dostawcy z punktu 8, opis wycofania zgody i jego skutków.

## 9. Gdzie to jest w repozytorium

- Polityka: `privacy.html` (wersja 1.7 z 18.12.2026), `privacy-en.html`, regulamin `terms.html`, strona `usun-dane.html`.
- Zgody: `supabase/migrations/20261280_zgody_minimalne.sql`, `js/zgoda-analizy.mjs`, `supabase/functions/_shared/zgody.mjs`.
- Usuwanie konta: `supabase/functions/delete-account/index.ts`, funkcja `delete_my_account` (zrzut w `supabase/schema/funkcje/`), migracje 20261267, 20261268, 20261281, 20261290.
- Reguły dostępu: `supabase/schema/rls/` (migawka z produkcji, do odświeżenia: T2).
- Brama AI: gałąź `codex/biegamy-run-prywatnosc-ai`.
- Bramka prywatności i lista otwartych spraw: `node tools/bramka-prywatnosc.js`.

## 10. Uzupełnienie po Fazie II

- **Zgoda nr 4** (wgląd trenera) ma już szkic tekstu i mechanizm w bazie: `zgoda-trenera-projekt.md`. Do oceny: sam tekst, to, czy kliknięcie „Coś boli” wystarcza jako zgoda na powiadomienie trenera o bólu, oraz to, że raport dla trenera z danymi o zdrowiu wymaga dwóch zgód naraz (nr 4: człowiek widzi, nr 6: model AI dostaje).
- **Akcje charytatywne:** po usuniętym uczestniku zostają liczby bez osoby (kilometry na dzień, zapis na bieg bez imienia). Pytanie o numer startowy na liście ukończonych: `akcje-usuwanie-kont.md`.
- **Komentarze i wiadomości po usunięciu konta:** trzy warianty w `komentarze-warianty.md`; pytanie 11 z części 8 dotyczy wyboru między nimi.
- **Retencja:** mechanizm w 20261294, terminy z części 6 pozostają propozycją.
- **Eksport:** zakres pliku w `eksport-i-retencja.md`. Pytanie 12 (notatki trenera i alerty AI) rozstrzyga, czy mają do niego wejść.
