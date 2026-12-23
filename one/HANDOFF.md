# Niezależny odbiór PR 9 po audycie

1. Zacznij od [czystej instalacji](INSTALACJA.md). Do porównania z pełną regresją użyj wersji kodu 406daad9947536e98e70d9e9ec4bf2934225df11. Dokumentacja i dodatkowe narzędzia odbioru są na gałęzi integracyjnej. Nie scalaj jej.
2. Przeczytaj [ustalenia i odtworzenie](AUDIT_RESPONSE.md), [wyniki](TEST_RESULTS.md) i [179 wymagań](MACIERZ.md). Na Windows i na drugim systemie sprawdź wersję Node, strefę, sumy zasobów, osobne testy i połączenie z lokalnym serwerem.
3. Na świeżej, przygotowanej kopii bez baz i z wolnym portem 8191 uruchom `node one/odbior-restart.mjs` przed ręczną próbą. Polecenie celowo tworzy dane syntetyczne. Sprawdza jednorazowe kody, dwa procesy, powtórzenie i odcięcie poprzedniej sesji. Każda próba zostawia bazy w odrębnym katalogu tymczasowym one-restart-*. Można ją powtórzyć w tej samej kopii. Pełną regresję uruchom przed ręcznym startem serwera, test 420 obejmuje również ignorowane przez Git bazy lokalne.
4. W osobnej kopii ustaw BM_CHROMIUM na ścieżkę Chrome i uruchom `node one/proba.mjs` bez łańcucha publikacji. Program aktualizuje ujęcia w one/widoki. Szerokości Chrome nie zastępują urządzeń. Spróbuj podwójnego check-in, reakcji po wycofaniu publikacji, logowania starego trenera i zmiany konta przy niedokończonym odczycie.
5. Oddzielny odbiór [Androida](ANDROID_BUILD.md) pozostaje zablokowany przed kompilacją. Nie używaj kluczy produkcyjnych.

## Historia przekazania

# Przekazanie do niezależnego audytu • One, runda III

Zakres obejmuje wyłącznie one/ na gałęzi codex/biegamy-one-integration od ec86c5b7. Stan Alpha. Weryfikuj historię commitów i [macierz](MACIERZ.md). Repozytorium pozostaje publiczne. Nie umieszczaj kodów dostępu ani danych rzeczywistych w raportach.

## Odtworzenie

Przygotuj własny klon według [mapy](INTEGRATION_MAP.md). Wymagany Node 24, strefa Europe/Warsaw i dostęp do przypiętych obiektów Git. Uruchom w katalogu repozytorium.

    git rev-parse HEAD
    git status --short
    node one/przygotuj.mjs
    node --test --test-concurrency=2 "tests/*.test.js" "one/*.test.mjs" one/world/test.mjs
    node one/mutacje.mjs
    node one/mutacje-akcji.mjs
    node one/wznow.mjs

Do testu przeglądarki wskaż plik wykonywalny Chrome w BM_CHROMIUM. W osobnej kopii uruchom node one/proba.mjs. Zaktualizuje lokalne ujęcia. Nie uruchamiaj podczas łańcucha publikacji. Pomiary w [raporcie](TEST_RESULTS.md). Porównaj stan Git przed próbą i po niej. Wersja Android ma [osobny opis](ANDROID_BUILD.md).

## Próby wymagające niezależnej oceny

1. Dwie sesje zawodnika i sesja trenera. Cofnij i ponów zgodę w jednej. Stara rewizja nie może przywrócić dostępu ani potwierdzić wiadomości. Wymuś zamknięcie i restart usługi. Zbadaj odstęp między odpowiedzią i usunięciem treści z aktywnego widoku. Kontrola co 2 sekundy nie usuwa już odczytanych danych z pamięci odbiorcy.
2. Przełącz trenera na zawodnika i organizację klubową. Stary identyfikator ma być nieważny. Zmień przypisanie syntetyczne. Sprawdź podział wątków oraz zachowanie dotychczasowych par testowych. Zobacz karty.test.mjs i klub.test.mjs.
3. Właściciel rezerwuje i potwierdza jedno wejście. Administrator siłowni nie dostaje listy klientów ani nazw uczestników. Pracownik nie może parować. Operator ma dostęp tylko do agregatów. Konfiguracja urządzeń jest symulowana.
4. Odznaki próbne są oddzielone od prawdziwego profilu. Sprawdź integralność źródeł, ponowienie, konflikt prób i brak przyznań World. Przegląd dotyczy określonych logów, bez pełnego odwzorowania wszystkich warunków katalogu. Zobacz odznaki.test.mjs. Awaria reguł nie powinna blokować planu.
5. Cele i wyzwania. Nie traktuj próbnego przeliczenia progów jako licznika. Miasto Dobra nie ma dostępu do zatwierdzonego archiwum. Nie generuj danych historycznych. Bieguś pozostaje wyłączony. [Projekt](BIEGUS_WORLD.md) nie zmienia bramki 41.

## Kryteria zatrzymania

Jakikolwiek dostęp między organizacjami, reaktywacja udostępnienia przez ponowienie, wyjście poza lokalne usługi, przesłanie obrazu, podwójne naliczenie lub zaliczenie symulacji jako sportu blokują integrację. Dodatkowo pozostają niezweryfikowane wszystkie urządzenia fizyczne, rzeczywiste usługi i zgody. Bez migracji, publikacji ani uruchamiania sprzętu.

Uzupełnienie rundy III. W proba.mjs odwzorowano zmianę zgody na dwóch kartach. Mutacje obejmują osobno wybór organizacji we własnym profilu i w rozmowie. Na Windows niezależnie od ustawień Git test normalizuje CRLF przed wyszukiwaniem miejsc mutacji.

## Runda V • kontrola zmian
1. W trybie trwałym według INSTALACJA.md wybierz testowego zawodnika, zachowaj szkic i uruchom ponownie. Zweryfikuj historię decyzji, osobno przetestuj odebranie uprawnienia przed akceptacją. Wybór w widoku nie jest prawem do danych. Raport sezonu obejmuje potwierdzenia mobilności i decyzje zarejestrowane przez One.
2. Przyjmij parę jako duplikat. Oceń próbne medale, zmień 5000 na 4000 m. Oczekiwane tempo 6:15/km, wkład do celu 13%, zmiana statusu próbnej odznaki 5 km. Wycofaj i przywróć. Po zmianie zgody trener ma stracić dostęp do raportu. Dane próbne są z 1 stycznia 2026.
3. Po sesji World otwórz historię na dole tygodnia i sprawdź po restarcie. Scenariusz odbior-restart.mjs wymaga wolnego portu 8191. Wyniki wirtualne nie mogą trafić do rozliczeń. Osobno sprawdź wyniki-world.test.mjs. Poprzedni błąd sesji sterującej pozostaje otwarty. Do diagnostyki zbierz etap, zdarzenie, czas, utratę WebGL i stan ramki z proba.mjs.
4. Instrukcja ANDROID_BUILD.md opisuje test bez serwera. Chrome ładuje paczkę z testowym przechwyceniem żądań. Do wykonania osobno kompilacja i odbiór Androida. Nie włączaj prawdziwych danych.
5. Materiały obejmują widoki/sezon.jpg, korekta.jpg, world-bieg.jpg i android-offline.jpg w tym samym katalogu. Zobacz MACIERZ.md i wyniki na przypiętym SHA w opisie PR 9. To Alpha do audytu.

Aktualizacja Android • debug APK z 0f2ab10e zbudowano lokalnie i sprawdzono według ANDROID_BUILD.md. Odbiór WebView pozostaje otwarty. APK obejmuje próbny plan i mobilność bez serwera.

[Odbiór na telefonie](TELEFON.md) pozostaje ręczny. Właściciel nie zatwierdził dodatkowych składników SDK. Testy Chrome dotyczą warstwy webowej. APK i raport sumy poza repozytorium.

Odbiór weekendowy opisano w [FABLE_HANDOFF.md](FABLE_HANDOFF.md). Zestawienie i punkty kontrolne zawiera [raport](WEEKEND_REPORT.md).
