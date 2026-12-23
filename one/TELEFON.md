# BiegaMy One • próba na telefonie bez serwera

**P0 • wydania wstrzymane.** Instalator Samsunga z Androidem 13 ponownie nie zakończył instalacji 0.11. [Diagnostyka przed następną próbą](ANDROID_P0.md) ma pierwszeństwo przed wcześniejszymi instrukcjami.


[Android 0.11-local • procedura odbioru i wynik statyczny](ANDROID_RC_11.md). Kod 8365ede9. Otwarta próba na Samsungu i osobne podłączenie po wskazaniu RC1.


## Samsung z Androidem 13 • 0.10-local

Pierwsza próba właściciela zatrzymała się po rozpoznaniu nazwy. Nie ustalono wersji pliku na telefonie ani kodu błędu. Sama nazwa nie potwierdza pełnego transferu, podpisu lub instalacji. Kod WebView startuje dopiero po uruchomieniu aplikacji.

1. Jeżeli instalacja nadal trwa, nie uruchamiaj drugiej. Zapisz dokładny komunikat i etap. W razie potrzeby użyj dostępnego przycisku Anuluj. Nie kasuj danych instalatora ani wcześniejszej aplikacji.
2. Na komputerze otwórz PAKIETY-APK.cmd, następnie 0.10-local. W PowerShell w tym katalogu sprawdź `(Get-FileHash .\app-debug.apk).Hash -eq (Get-Content .\app-debug.apk.sha256 -Raw).Split(' ')[0]`. Wynik musi być True.
3. Skopiuj plik do osobnego folderu 0.10-local w pamięci wewnętrznej telefonu. Sprawdź wolne miejsce i rozmiar 2 842 089 bajtów. Jeśli chcesz potwierdzić transfer, skopiuj plik z telefonu z powrotem do nowego folderu na komputerze i porównaj jego Get-FileHash z oryginałem.
4. W Ustawieniach w sekcji Aplikacje sprawdź, czy próba jest już zainstalowana. Uruchom APK raz z aplikacji Moje pliki. Aktualizacja z tego samego zestawu powinna zachować dane. Jeśli pojawi się ostrzeżenie o blokadzie, konflikcie lub żądanie odinstalowania, zatrzymaj próbę. Nie wyłączaj Play Protect, ochrony producenta ani zasad profilu służbowego.
5. Zanotuj godzinę, czas oczekiwania, nazwę etapu, wersję poprzedniej instalacji i treść komunikatu bez danych osób. Jeśli pojawi się Otwórz, potwierdź wersję 0.10-local w informacjach o aplikacji i wykonaj poniższą próbę offline. Oddziel problem instalatora od pustego ekranu po uruchomieniu.

Możliwe przyczyny obejmują konflikt pakietu o tym samym identyfikatorze z innym podpisem, próbę obniżenia wersji, brak miejsca, niekompletną kopię lub zatrzymanie przez zabezpieczenia. Żadna nie jest potwierdzona. [Stany instalatora Androida](https://developer.android.com/reference/android/content/pm/PackageInstaller).

Alpha X. Wersja 0.5-local ma 2 831 946 B. Instrukcja kontroli kopii w [ADB.md](ADB.md). W Jedzeniu dodaj próbny wpis. Wybierz dzisiejszą datę w archiwum, porównaj sumę, zamknij aplikację i ponów odczyt. Nazajutrz sprawdź wczorajszą datę i oddzielny dzisiejszy bilans. Plan wyróżnia dzień według czasu polskiego. Brak kont sieciowych i synchronizacji.

## Archiwalne próby

## Wersja 0.2-local

Na komputerze właściciela odszukaj folder one/android/.cache/wersje. W 0.1-local i 0.2-local znajdziesz po jednym app-debug.apk i app-debug.apk.sha256. Do sprawdzenia sumy według procedury poniżej podstaw nazwę app-debug.apk w odpowiednim katalogu. Kopiuj wyłącznie wybrany plik APK. Android nie był uruchamiany w ramach tej próby.

Wersja 0.2 ma ten sam identyfikator testowy i certyfikat oraz wyższy versionCode. Jeżeli masz już 0.1, zanotuj stan i tydzień. Kontynuuj wyłącznie przy aktualizacji tej samej aplikacji próbnej ze zweryfikowanego pliku. Odmów usunięcia danych lub wymiany podpisu. Po aktualizacji sprawdź zachowanie licznika. Nie ma gwarancji odtworzenia danych po odinstalowaniu. Poprzedni plik zachowano do testu na osobnym profilu. Nie obniżaj wersji w miejscu.

1. W trybie samolotowym sprawdź ekran Mój dzień, zadanie i cel mobilności. Nie ma pomiarów biegu. Plan tygodnia znajdziesz w zakładce Plan.
2. W Jedzeniu dodaj testowe 350 kcal i porcję 150 g z etykietą 200 kcal, 6 g białka, 8 g tłuszczu i 26 g węglowodanów na 100 g. Oczekuj 650 kcal i 9 g białka z jednej opisanej porcji. Po zamknięciu i wznowieniu sprawdź dziennik tego dnia.
3. Wykonaj próby 2 do 6 z tabeli. Do wyjścia użyj Zakończ i zachowaj postęp. Nowa treść po ukończeniu potwierdza zapis tylko lokalny. Jeżeli lokalny głos polski nie jest dostępny, pozostają napisy. Sprawdź zatrzymanie głosu po wyjściu.
4. Historia wyświetla datę z planu, także dla wpisów z poprzednich tygodni. Po zmianie tygodnia rozpocznij nową serię. Sprawdź osobno stare 16/16 i nowe 1/16. Poprzedni tydzień jest tylko do odczytu. Nie przestawiaj zegara telefonu używanego na co dzień.
5. Odbiór dotyczy jednego profilu próbnego. Nie ma synchronizacji z trenerem ani autoryzacji klubu w APK. Formularz z jednorazowym kodem jest w wydaniu komputerowym.

## Wersja 0.1-local • procedura pierwotna

**Tylko do testu właściciela.** Pakiet z 0f2ab10e ma nazwę BiegaMy One • Próba, identyfikator `run.biegamy.one.lab` i wersję 0.1-local. Wymaga Androida 9 lub nowszego i aktualnego Android System WebView. Zawiera jeden profil próbny, tygodniowy plan i ręczną mobilność. Korzystaj z jednego telefonu i jednego profilu systemowego. Nie wpisuj danych osobowych.

## Przygotowanie i instalacja

1. Na komputerze znajdź folder `one\android\.cache` w kopii integracyjnej. Pliki `BiegaMy-One-0f2ab10e-debug.apk` i `BiegaMy-One-0f2ab10e-debug.apk.sha256` są lokalne. Nie pobieraj zamienników z internetu. W folderze z nimi otwórz PowerShell i sprawdź sumę.

   ```powershell
   $apk = 'BiegaMy-One-0f2ab10e-debug.apk'
   $wzorzec = (Get-Content -LiteralPath "$apk.sha256" -Raw).Split(' ')[0]
   if ((Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash -ne $wzorzec) { throw 'Nie instaluj' }
   Write-Output 'Suma zgodna'
   ```

   Brak pliku, błąd lub niezgodność oznacza przerwanie próby. Suma wykrywa zmianę względem zachowanej kopii. Weryfikacja podpisu jest opisana w [instrukcji budowy](ANDROID_BUILD.md).
2. Użyj własnego telefonu testowego. Połącz go przewodem USB w trybie przesyłania plików. Skopiuj tylko APK do Pobranych. Odłącz przewód. Nie włączaj debugowania USB. Serwer One na komputerze ma pozostać wyłączony.
3. W aplikacji Pliki otwórz APK. Jeśli system tego wymaga i polityka telefonu na to pozwala, udziel na czas tej instalacji uprawnienia do instalacji z tego źródła tylko aplikacji Pliki. Po instalacji cofnij to uprawnienie w ustawieniach specjalnego dostępu aplikacji. Nie wyłączaj Play Protect i nie obchodź blokad systemowych. Zobacz [zalecenia Google](https://support.google.com/android/answer/9457058?hl=pl).
4. Jeśli widzisz konflikt podpisu, żądanie odinstalowania dotychczasowej aplikacji, nieoczekiwaną aktualizację albo ostrzeżenie bezpieczeństwa, przerwij próbę. Nie usuwaj istniejących danych. Po poprawnej instalacji wybierz Gotowe. Nie otwieraj jeszcze programu.

## Karta odbioru • do wykonania na telefonie

Włącz tryb samolotowy, wyłącz Wi-Fi i pozostaw komputer odłączony. Wykonaj test w jednym tygodniu według czasu polskiego. Przy każdej próbie zanotuj wersję Androida, WebView, numer kroku, oczekiwaną i widoczną wartość. Nie zapisuj danych osobowych ani identyfikatorów telefonu. Okno jest chronione przed zrzutami ekranu.

| Próba | Czynność | Warunek zaliczenia |
|---|---|---|
| 1. Pierwsze otwarcie | Otwórz BiegaMy One • Próba. | Widać „Plan próbny · bez sieci”, „Mój tydzień” i „Ćwicz · Wt · 0/16”. Brak logowania i pytań o kamerę lub lokalizację. Jeżeli jest poprzedni postęp, nie resetuj go. Odnotuj stan i kontynuuj od niego. |
| 2. Zapis | Wybierz wtorkową mobilność. Po pokazie potwierdź jedno próbne powtórzenie i poczekaj na 1/8. Naciśnij Pauza, potem Wznów i Zakończ. | Na liście „Wznów · Wt · 1/16”. Pauza nie dodaje powtórzeń. |
| 3. Zatrzymanie procesu | W ustawieniach telefonu otwórz Aplikacje, wybierz wyłącznie BiegaMy One • Próba i wymuś zatrzymanie. Otwórz aplikację ponownie. | Bez serwera widzisz 1/16. Po wznowieniu licznik pierwszej serii pokazuje 1/8. |
| 4. Przerwa | Potwierdź pozostałe siedem kroków po jednym. Po rozpoczęciu przerwy wróć do tygodnia, obróć ekran i otwórz sesję. | 8/16. Po przerwie i pokazie druga seria rozpoczyna się od 0/8. Czas pokazu lub przerwy może zacząć się od początku. |
| 5. Restart telefonu | Po pierwszym potwierdzeniu drugiej serii wróć do tygodnia. Uruchom telefon ponownie. Sprawdź, czy sieć nadal jest wyłączona. | 9/16 i po wznowieniu 1/8 w drugiej serii. |
| 6. Ukończenie | Potwierdź pozostałe siedem kroków, wróć do tygodnia i otwórz ponownie po zamknięciu. | „Podsumowanie · Wt · 16/16”, brak możliwości dopisania siedemnastego kroku. W tym APK tekst o widoczności dla trenera jest mylący. Nie ma wysyłki do klubu. |
| 7. Odzyskanie po przerwaniu | W kolejnym tygodniu po potwierdzeniu jednego kroku zamknij aplikację podczas następnego zapisu. Wróć do planu. | Widać ostatni zatwierdzony stan 1/16 albo 2/16, zależnie od momentu zatwierdzenia transakcji. Nigdy 0/16 lub 3/16. Najpierw sprawdź licznik, nie ponawiaj w ciemno. |

**Granice odzyskiwania.** Stan jest przechowywany lokalnie w IndexedDB dla danego tygodnia. Po zmianie tygodnia nowy licznik zaczyna się od zera. Ten APK nie ma importu kopii, odtwarzania z chmury ani ekranu dawnych tygodni. Nie czyść pamięci aplikacji i nie odinstalowuj jej w ramach testu. W razie błędu wybierz „Sprawdź zapis” lub „Odśwież”. Jeżeli stan jest niezgodny, przerwij i zapisz numer kroku. Po próbie przywróć poprzednie ustawienia sieci.

Uwaga o wersjach. W źródłach po d4f01327 zmieniono komunikat podsumowania lokalnego na „Wynik zapisano tylko na tym urządzeniu”. Zachowany APK z 0f2ab10e pozostał bez zmian i nadal ma wcześniejszą treść.

Po ukończeniu 16 kroków otwórz Historię i wybierz „Jak poszło?”. Zapisz ocenę i próbną notatkę. Zamknij aplikację, wróć bez internetu, zmień ocenę i sprawdź ją po kolejnym uruchomieniu. W trybie lokalnym trener jej nie otrzyma.

Alpha XI • 0.6-local. SHA-256 pliku odbiorowego 769c9288d4a47445d21d8f76a36aec10360351b2e1c5d678c24ddb78df7f472b. W Jedzeniu dodaj jeden posiłek próbny i jedną porcję z etykiety. Kliknij Podsumuj tydzień. Suma obejmuje oba wpisy. Makroskładniki dotyczą tylko etykiety. Puste dni mają napis Brak wpisów. Powtórz odczyt bez internetu po zamknięciu i otwarciu aplikacji. Jeśli aktualizujesz wariant 0.5, sprawdź zachowanie posiłków i historii bez czyszczenia danych.

Alpha XII • sprawdź wersję 0.7-local. Zachowaj starsze archiwum. W Jedzeniu dodaj produkt, ułóż przepis, ustaw własny cel i wstaw porcję. Sprawdź energię tygodnia, zamknij aplikację i otwórz bez sieci. Porównaj przepis, cel oraz zapis. Brak automatycznej synchronizacji.

0.8-local • zachowaj dane poprzedniej wersji i nie wyłączaj zabezpieczeń. Po aktualizacji sprawdź wpisy i historię offline. Ustaw cele w gramach. Utwórz przepis, zapisz porcję, podwój gramaturę składnika w przepisie i ponownie uruchom aplikację. Pierwsza porcja musi zachować wartości. W podsumowaniu tygodnia porównaj tylko dni z celem i kompletnymi wpisami. Pakiet lokalny nie zawiera serwera, Voice Lab ani obsługi studia.

Próba 0.9 • SHA-256 f6192c2e384047d94c70f53b54e5a9c93dec9be3284d64eab28e798f82aad041. Przed aktualizacją zanotuj wersję i liczbę testowych wpisów. Po instalacji otwórz Jedzenie bez internetu. W sekcji Bilans 7 dni wybierz koniec okresu, Podsumuj tydzień, 7 dni wcześniej, Do dzisiaj. Sprawdź daty, energię i cel obowiązujący w każdym dniu. Po ponownym uruchomieniu powtórz odczyt. Nie kasuj danych. Jeśli instalator nie kończy pracy, zachowaj komunikat i etap. Weryfikacja statyczna pakietu nie wyjaśnia zawieszenia instalatora.

## Próba 0.10-local

Po aktualizacji sprawdź wcześniejszy trening offline. Dodaj produkt Płatki z etykietą na 100 g (300 kcal, 10 g białka, 5 g tłuszczu, 55 g węglowodanów). Zapisz przepis na 100 g i zjedzoną porcję 50 g. Zmień etykietę na 320 kcal. Po ponownym otwarciu przepis powinien pokazać 300 kcal do zatwierdzenia przeliczenia. Historyczna porcja pozostaje przy 150 kcal także po przeliczeniu. Zapisz wynik i etap ewentualnego błędu.
