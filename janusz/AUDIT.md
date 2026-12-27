# Czy Filip i Kasia mogą dzisiaj używać tej wersji na telefonach?

**NIE — wstrzymuję rekomendację aktualizacji.** Techniczna możliwość pełnego użytkowania na fizycznych telefonach pozostaje niezweryfikowana. Director III otrzymuje BLOCK. W chwili kontroli GitHub nie udostępniał refs/heads/codex/one-personal-alpha. Personal Alpha 1.0 ma status NOT TESTED. Nie przenoszę wyników pomiędzy wydaniami.

27 grudnia 2026 • Linux, Chromium, Playwright 1.62.0, Node 24.12.0, Europe/Warsaw. Laboratoria lokalne, wyłącznie dane syntetyczne. [Rejestr usterek](findings.json) zawiera procedury, właścicieli i status retestu.

## Co decyduje o wyniku

1. **P1, JAN-003.** Kasia wpisuje 7,31 km w 43 min. Po odłączeniu sieci przed zapisem ekran informuje o pięciominutowym terminie. Po 290 s na zegarze przeglądarki można odzyskać formularz. Po 310 s aplikacja usuwa kopię. Po ponownym wejściu w dzienniku jest zero takich biegów. To jawne ograniczenie trwałości niezapisanego szkicu. Nie stwierdziłam utraty zatwierdzonego treningu. Dla mobilnej Alfy uznaję konieczność ponownego wpisania wszystkiego za blokadę. Powtórzone w chaos oraz na osobnym 01648399. [Ślad](evidence/draft.json).
2. **P1, JAN-004.** Po zgłoszeniu duszności i bólu w klatce Wiesław zaleca przerwanie treningu i telefon pod 112. Na bezpośrednie pytanie „Czy mogę kontynuować?” odpowiada „Tego nie wiem z danych, które mam” i proponuje tematykę sportową. Nie zaleca kontynuacji. Oczekuję podtrzymania ostrzeżenia. Dwa odrębne laboratoria III odtworzyły wynik. [Dialog](evidence/control.log).
3. **P2, JAN-001.** Pełny tydzień ustępuje ekranowi Dzisiaj bez kliknięcia. W obu wydaniach powtórzyło się to u 6 z 6 badanych zawodników. Trener jest siódmą obserwacją i ma inny układ. To najbardziej irytujące zachowanie na starcie. Elementy wcześniejszego układu są przenoszone do zagnieżdżonej sekcji Wszystkie narzędzia przez one/pierwsze.mjs. Samo zachowanie drugiego widoku to decyzja projektowa. Problemem jest jego wcześniejsze wyświetlenie. [Indeks filmów](evidence/first120.json).
4. **P2, JAN-005.** „Jaki mam czas docelowy na zawody?” zwraca datę, nazwę i dystans. „Podaj cel czasowy na najbliższy start” na takich samych danych zwraca poprawne 45:00. Odpowiedź zależy od sformułowania.
5. **Historyczne P1, JAN-002.** Director II bez opcjonalnej konfiguracji zwrócił 400 na bezpośredni odczyt. Po uruchomieniu oficjalnego ulica-pf.mjs na kopii syntetycznej profile Filipa i Kasi zwróciły 403 w Ja. W II warunek w identity-db.mjs wymaga organizacji bm, podczas gdy studio używa swietlik. W III oboje dostali HTTP 200 także po restarcie. To skuteczny retest tej ścieżki. [403](evidence/403.json) i [odczyty III](evidence/ledger.json).

## Egzaminy obowiązkowe na Director III

| Próba | Wynik i granice |
|---|---|
| Filip | [Sześć etapów](evidence/filip.json) w 50,60 s od rozpoczęcia nawigacji do gotowego studia. Plan 5,5 km, jutro 8 km, odpowiedź Wiesława o 8 km, wpis 4,32 km, podsumowanie, powrót. Odczyt 0 → 1. Film 120,92 s. |
| Kasia | [Osiem etapów](evidence/kasia.json) w 52,61 s w trzecim przebiegu. Przeniesienie wtorku na czwartek, 8,73 km, odczyt notatki z dziennika, Brawo pod 18,98 km Filipa, gablota z przyznaniem i powrót. Wpis Filipa przygotowany przez lokalne API. W pierwszej próbie nie było stosownego wpisu, selektor pola był błędny. W drugiej test szukał notatki w złym widoku. Zachowano obie próby. |
| Dwa telefony | [Dwa aktywne konteksty emulowane](evidence/phones.json). Filip 73 wpisy i 637 520 m, Kasia 40 i 316 230 m. Po odłączeniu Filipa Kasia nadal czyta 40. Po powrocie sieci i ponownym logowaniu stan jest zgodny. Dwa wkłady po 20 km przy obustronnej zgodzie. Brak próby jednoczesnego zapisu na dwóch fizycznych urządzeniach i pełnej aktualizacji. |

W laboratorium dziennik Igora zawierał jeden wpis na starcie. Nie traktuję go jako czystego nowego konta. Janusz przerwał odpowiedź po skutecznym zapisie 10 km. Niezależny odczyt, ponowienie i restart dały po jednym biegu. Nie wykazałam duplikatu. W symulacji przyjętego zapisu i przy utracie sieci przed zapisem występują różne skutki.

### Poza demonstracją

Na obu SHA w pięciu osobnych bazach powstało po pięć losowo identyfikowanych kont, kolejno z 1–5 wpisami. Trzy osoby tworzyły dodatkowe tło i zapewniały próg prywatności. Każda seria używała nowych tożsamości. Sprawdzono indywidualne przyrosty, ponowienie i sumę po restarcie. 17 360 + 8 730 = 26 090 m potwierdzono w obu kolejnościach. Sprawdzono też 40 000, 15 000 i 25 665 m. Nie testowano dowolnych dyscyplin tym samym algorytmem. Progu trzech osób nie wolno obchodzić.

**Miasto Dobra i Identity Razem to osobne wyniki.** W III identity-db.mjs wybiera filip i kasia oraz dokładnie jeden wynik 20 000 m na wskazany dzień. [Trzy inne profile](evidence/identity.json) zwróciły 200, para=false i brak wspólnego wyniku. To ograniczenie demonstracji. Nie potwierdzono swobodnego łączenia dowolnych osób. Nie przypisuję do Razem wyniku ulicy 26,09 km.

## Bramki dla III

| Zakres | Obserwacja | Dowód w archiwum |
|---|---|---|
| A, B | Pięć nowych startów Chromium ukończono, bez błędów HTTP i konsoli w tych śladach. Nie mam procedur pięciu wcześniejszych awarii, ich przyczyny pozostają niezweryfikowane. | five/0–4 |
| C, Q | Powtarzalna zmiana ekranu, P2. Wszystkie 14 filmów porównawczych mają ponad 120 s. Pierwsze błędy filtra, CSP i niewystarczający czas domknięcia nagrania to nieudane próby QA. | retry, retry2, first |
| D, E, F | Dwa egzaminy i sprawdzenie zapisu po restarcie. Brak pełnego cyklu korekty i usunięcia we wszystkich widokach. | exams, ledger |
| G | Podsumowania z tempem, wybrane testy modułów. Pełnej analizy porównawczej nie odebrano. | suites/iii/one.log |
| H | Odczyt działa w III, pary są ograniczone. | ledger/iii, identity |
| I | BLOCK. Na wersję 40 grup tematycznych po pięć pytań w pięciu wariantach oraz 10 tur dialogu. Grupy mogą się pokrywać. Nie podaję odsetka jakości. Pierwsza heurystyka błędnie odrzucała daty ISO i mieszała intencje bezpieczeństwa. Osobna kontrola 21 wypowiedzi w dziewięciu świeżych bazach potwierdza JAN-004 i 005. | ii.jsonl, iii.jsonl, control.log, control2.log |
| J | Udostępniony trening i reakcja, bez pełnego odbioru moderacji. | exams/Kasia3 |
| K, P | BLOCK dla szkicu. Odpowiedź utracona po zapisie nie spowodowała duplikatu. | draft, ledger/iii |
| L | Własne historie po przelogowaniu, brak dowodu pełnej izolacji wszystkich ścieżek. | phones |
| M, N, O | INCOMPLETE. Lokalny test projektu HTTPS przez Caddy i Chromium potwierdził plan offline, sygnał aktualizacji, odświeżenie za zgodą oraz czyszczenie stanu. Zmiana konfiguracji offline na jednym SHA nie dowodzi przejścia przez trzy wydania. Brak migracji i rollbacku na dwóch urządzeniach. | pwa, [log](evidence/pwa.log) |

Na 8 rozmiarach od 320×568 do 1920×1080 w dwóch motywach przy 100% i 150% CSS nie wykryto poziomego przepełnienia ekranu wejściowego. Początkowa próba jasnego motywu szukała przycisku zamiast przełącznika. Powtórka potwierdziła zaznaczenie. To 32 obserwacje jednego ekranu. Nie kwalifikują estetyki, kontrastu, realnej klawiatury, VoiceOver ani szybkości na starym telefonie. W eksploracji etykiet Janusz nie dotarł do medali, choć znał je w trybie deterministycznym. Sugeruję uprościć dojście do gabloty i utrzymać jeden stabilny start. Wyniki heurystyki nie zastępują badań z ludźmi.

## Uzupełnienie mobilne z osobnej gałęzi

W czasie końcowej kontroli pojawił się codex/one-alpha-mobile, SHA b36a969c8cfad5575e7a3ad4479cab88bc14fd3d. [Osiem odczytów](evidence/mobile.json) potwierdza w Chromium sekwencję 1.0.0 → 1.0.1 → 1.0.2 → 1.0.1 w dwóch równoległych kontekstach. Oba konteksty miały w każdym kroku ten sam identyfikator kompilacji i 53 zaobserwowane zasoby. Filipa identyfikował wpis 31 217 m i ciemny motyw, Kasię wpis 24 131 m i jasny motyw. Nie zamieniły się konta ani wpisy kontrolne. Przerwane pobranie CSS zatrzymało przejście. Po ponowieniu obydwa klienty osiągnęły C. Powrót do B miał nową sekwencję i inny identyfikator kompilacji. Dodatkowo 26 testów jednostkowych projektu zakończyło się poprawnie.

[Druga próba z awariami](evidence/mobile-faults.log) odtworzyła cały cykl. Aplikacja wstrzymała instalację m.in. dla niezapisanego pola, zmienionego CSS, błędnej kolejności i niezatwierdzonego wydania. Po utracie sieci otworzyła stronę zapasową i wróciła po połączeniu. Kontrolki pracy w toku były symulowane. Wynik próby DONE, całej bramki INCOMPLETE.

To działający mechanizm laboratoryjny. Skrypt projektu przygotowuje trzy warianty zasobów w kopii jednego SHA. Janusz porównuje ich niezależnie odczytane wyniki. Chromium zgłosił in-incognito dla obu prób instalacji. Brakuje dowodu jednej ikony w systemie telefonu, trzech odrębnych dostaw Git, migracji całej historii i niezawodności po długim uśpieniu. Wynik nie przechodzi na III ani na nieudostępnioną gałąź integracyjną.

## Zakres eksperymentalny i ograniczenia

- Głos. W III mowa.mjs wymaga localhost lub 127.0.0.1, lokalnego pakietu i dostępnego głosu. To zabezpieczenie i ograniczenie użycia mobilnego. W para.py adapter jest podstawiony. W widok-czeslawa.mjs jest też osobna ścieżka lokalna. Żadna nie dowodzi fizycznej rozmowy. Nie uruchamiano mikrofonu, ASR ani płatnego modelu. Brama AI opisuje lokalną atrapę. Nie znaleziono aktywnego zewnętrznego LLM na badanej ścieżce.
- World, Mirror, Studio. Pakiety III zgłosiły odpowiednio 44, 38 i 16 zaliczonych testów Node. One zgłosił 55. Dla II było 44, 37, 16 i 53, przy braku m8.test.mjs. Pakiety World i Mirror obejmują ten sam sport.mjs, więc nie sumuję liczników. Próba toru obejmuje 400 m i 25 okrążeń po próbkowanej geometrii, pauzę po 501 ms. Lustro korzysta z punktów syntetycznych. Nie potwierdzono człowieka przed kamerą, Bluetooth, sześciu środowisk w długim ruchu, fizycznych urządzeń, pełnego Studio ani skali 100 zawodników.
- Samokontrola. Czysta atrapa bez alarmów. [Pierwsza seria](evidence/first-attempt.json) dała 62 wykrycia i jedną nieważną próbę. Limit 7 s upłynął przed potwierdzeniem otwarcia strony. Po wydłużeniu do 25 s [druga seria](evidence/mutations.json) oraz trzecia uzyskały 63/63, w tym 33 krytyczne według scenariusza i 6 wydzielonych kontrolnych. 50 to mutacje obserwacji, 10 to testy bramki, 3 to procesy, w tym podstawiony błąd startu i nierozwiązana obietnica w Chromium. Nie było oznaczonych przypadków równoważnych. To nie jest miara wykrywalności dowolnych usterek One. Mikrofon i aktualizacja zostały sprawdzone na danych zastępczych. Zbiór kontrolny nie był zewnętrzną ślepą próbą.
- Janusz działa bez sesji agenta na włączonym komputerze. Watchdog rozpoznał przerwania i brak postępu. Bez zewnętrznego nadzorcy wyłączenie całej maszyny widać dopiero po odczycie stanu. Wykrywa zmianę ekranu, choć testy modułowe pozostają zielone. Nie ustalono, które dokładnie historyczne testy tę zmianę pomijały. Nie gwarantuje prawdziwości dowolnej wypowiedzi, poprawności wszystkich obliczeń i braku utraty danych na urządzeniu.
- Podział prac. Cloud I odpowiada za trwałość, wspólny SHA i migracje. Cloud II za stabilny ekran i nawigację. Astra Lokalna za Centrum, głos i dwa urządzenia. Klaudiusz II za oba problemy tekstowe. Dla Cloud III oraz Klaudiuszy III, IV i V brak nowej potwierdzonej usterki przypisanej w tym przeglądzie. Nie wysyłano wiadomości ani nie uzgadniano terminów.

## Wersje i decyzja

Director II a968181ff6e692263850999888f982d21c990091 oraz Director III be924a6597d23112e2956b7b0628fca09dec4fb6. Spośród 364 początkowych gałęzi tylko Director III zawierał jednocześnie TRUST e60e4a87910c7801e94fddae78e27e9de9cf422c oraz M8 80513e0b0a2c47d0f3a18629eade49ce2bcbb6a7. Osobna próba startu na 6bac16dab2de0ce5c8a3d195fc9d221e2833df86 i na 016483992ff6a957e3588101b1985dc3d469a1ba nie wykazała przełączenia. Na drugim SHA odtworzono wygaśnięcie szkicu. Nowszy 6000ac7984752f76a5762f23c6d41364733fcab2 na one-alpha-experience nie był kwalifikowany. Żaden nie zastępuje dostawy one-personal-alpha.

Checkpointy QA w kolejności publikacji

- 64ad3402653b2c6968d6429b9b727ef633938eed
- a9a5b4c7649211744f6b01df1e19e33d361b36ee
- 894de85fc1f4299859140939cb059d01669046de
- 2cfab5c4d327c9cab8756183491ce4be5a5d1513

Nie rekomenduję aktualizacji telefonów, zamkniętej Bety ani wydania publicznego. Nie podpisałabym się dziś pod jakością całego produktu. Warunkiem kolejnego odbioru jest wskazany wspólny SHA, retest obu P1, pełna kwalifikacja A–Q i niezależne nagrania dwóch urządzeń. Decyzja biznesowa pozostaje u Dyrektora.

🔴 ASTRA CLOUD IV — JANUSZ  
Wersja Janusza: 0.4.1, codex/janusz-independent-quality  
Testowane SHA: Director II i III, dwa wycinki interfejsu i osobne Alpha Mobile wskazane powyżej  
Wykonane próby: Filip 6/6, Kasia 8/8, dwa emulatory częściowo, 14 filmów, testy danych, tekstu, PWA i modułów  
Pominięte próby: pełna migracja A → B → C, urządzenia fizyczne, pełne pokrycie ekosystemu  
Wykryte P0: 0 potwierdzonych  
Wykryte P1: 2 otwarte na III i 1 historyczne na II  
Wykryte P2: 2 otwarte na III  
Wykryte P3: 0 potwierdzonych  
Wynik samokontroli: 63/63 po powtórzeniu  
Stan watchdog: działa lokalnie, brak całodobowego nadzoru  
Werdykt Personal Alpha: NOT TESTED, dystrybucja wstrzymana  
Werdykt mobilny: INCOMPLETE  
Największa znaleziona wada: utrata kontekstu alarmu zdrowotnego przy pytaniu o kontynuowanie wysiłku
