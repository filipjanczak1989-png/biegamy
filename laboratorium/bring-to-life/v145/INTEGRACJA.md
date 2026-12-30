# Wiesław 1.4.5 · specyfikacja integracji dla Klaudiusza I

**Zakres** obejmuje prezentację i zdarzenia. To propozycja kontraktu. Wydanie 1.4.5 nie było tutaj modyfikowane ani odbierane. Punktem odniesienia jest demonstrator 34c5e4667afb6a215d5bdb903c4f9b7f318cfd27 oraz WIE-02 odtworzone w One 1.4.4 na e770292384c13fb8a69a72b2d4702ec649bf8480. Wtedy usunięcie rozmowy i odświeżenie przywracało dostęp do planu po alarmie.

## Odtworzenie

Otwórz Wieslaw.html albo Wieslaw-Lite.html. Oba zawierają ten sam przebieg. Lite nie osadza czcionki, portretu ani animacji. Wersja pełna zachowuje rysunkową koncepcję z RC XVII. Brak dźwięku jest zamierzony. Nie ma połączeń, pomiaru mikrofonu, instrukcji medycznych generowanych z wypowiedzi, modelu ani zapisu na dysku.

1. Pierwszy ekran pokazuje nieznany stan po restarcie. „Sprawdź stan alarmu” podstawia aktywny alarm z przykładowego hosta. Po ponownym otwarciu nie ma pamięci rzeczywistego stanu.
2. „Nowy przykład bez alarmu” → „Uruchom przykład” tworzy oddzielną fikcyjną sytuację na odcinku 3 z 6. „Porozmawiaj” uruchamia próbkę i przechodzi przez słuchanie, oczekiwanie i napisy. „Przerwij” kończy wypowiedź, STOP także trening.
3. „Próby” umożliwiają odłączenie mikrofonu, sieci, podstawienie niepewnego zapisu, alarmu i restartu. Dla niepewnego zapisu odczekaj do końca próby lub wybierz „Zakończ i sprawdź”. Zastąp tekst pytaniem „Który to odcinek?”. Żaden wpis nie jest interpretowany jako sterowanie treningiem.
4. „Dziennik” → filtr „Spacer” → przewiń → „Omów z Wiesławem” → wróć przyciskiem lub przez historię. Po powrocie sprawdź filtr, osobę korzystającą z konta, wiersz, fokus i jego pozycję. W pokazie jest tylko jeden fikcyjny użytkownik.
5. Przy alarmie wybierz „Usuń rozmowę” i sprawdź ochronę. Następnie „Zgłoś pomyłkę” → powód → osobne potwierdzenie → wyślij. Wypróbuj brak odpowiedzi i potwierdzoną pomyłkę. Obie pozostawiają trening zatrzymany.

**Do produktu nie przenosić** przycisków prób, wyboru odpowiedzi systemu, przykładowych pytań jako rozpoznanej wypowiedzi, zegarów symulacji ani możliwości zastąpienia sesji. W produkcie tylko zaufany host potwierdza stan i rozpoczęcie odrębnej sesji. Nie wolno tworzyć nowego kontekstu w celu obejścia blokady.

## Rozdzielenie odpowiedzialności

| Obszar | Źródło prawdy i obowiązek |
|---|---|
| Aplikacja i router | Uwierzytelniony kontekst użytkownika, rola, dostęp do celu, historia, identyfikator wejścia, dostępność treningu i jego faktyczne zatrzymanie. |
| Ochrona | Aktualny stan, wersja, autoryzowany tekst i dozwolone działania. Wyłącznie ta usługa rozstrzyga wyjaśnienie. Zmiana ochrony nie wynika z usunięcia historii, samego tekstu, wciśnięcia przycisku ani czasu oczekiwania. |
| Adapter głosu | Informuje o dostępności wejścia i odczytu, początku i końcu nasłuchu, transkrypcji, niepewności, przerwaniu i błędzie. Kończy odtwarzanie i zwalnia wejście. |
| Wiesław | Zwraca treść dozwolonej odpowiedzi dla konkretnej tury. Nie uruchamia nawigacji ani wznowienia w wyniku swobodnej wypowiedzi. |
| Widok | Jedna główna czynność rozmowy, napisy, wysłanie po korekcie, odrębny STOP, odrzucanie spóźnionych wyników, fokus i powrót. |

## Proponowany kontrakt

Nazwy są propozycją do odwzorowania w istniejących adapterach. Nie wprowadzają nowego API sieciowego. Każde zdarzenie asynchroniczne ma kontekst sesji i identyfikator żądania. Dla głosu i odpowiedzi obowiązuje również identyfikator tury. Dla ochrony obowiązują identyfikator alarmu i monotoniczna wersja.

| Zdarzenie do widoku | Minimalne pola | Reakcja |
|---|---|---|
| SESSION_READY | scope, sessionId, activityId?, workoutState, capabilities | Sprawdzić dostęp i równolegle pobrać stan ochrony. Bez potwierdzenia nie pokazywać wskazówek treningowych. |
| SAFETY_CHANGED | scope, alarmId?, revision, state, message, allowedActions | Stan unknown, clear, active, pending lub closed. Wersja wcześniejsza nigdy nie wygrywa. Zdarzenie ochrony ma pierwszeństwo przed odpowiedzią i nie zależy od życia tury. |
| VOICE_CHANGED | micAvailable, playbackAvailable, mode, reason? | Dostosować przycisk i pomoc. Bez wejścia nie pokazywać słuchania. Bez odczytu zachować tekst. |
| TRANSCRIPT | turnId, text, final, reviewRequired | Fragment tylko do odczytu. Niepewny wynik, wybrana korekta lub blokada zawsze wymagają przeglądu. |
| ANSWER / PLAYBACK_ENDED | turnId, revision, text? | Sprawdzić aktualną sesję, turę i ochronę przed prezentacją oraz ponownie przed odczytem. |
| WORKOUT_CHANGED | sessionId, revision, state | Widok rozróżnia trwający, zatrzymywanie, zatrzymany i brak potwierdzenia. |
| COMMAND_RESULT | requestId, status, scope, revision?, alarmId? | Odróżnić potwierdzenie odbioru od zakończenia alarmu. Błędy i timeout nie zdejmują ochrony. |

| Polecenie z widoku | Skutek wymagany w produkcie |
|---|---|
| START_LISTENING / CANCEL_TURN | Użytkownik uruchamia słuchanie świadomie. Anulowanie zatrzymuje wejście, oczekiwanie i odczyt. Nie wznawia mikrofonu samoczynnie. |
| SEND_MESSAGE | Tylko finalny dopuszczony tekst. Zwykła odpowiedź nie zmienia ochrony. Brak automatycznej kolejki po utracie internetu. |
| STOP_WORKOUT | Najpierw unieważnić turę i wyciszyć prowadzenie. Wysłać natychmiast do lokalnego kontrolera, także offline. Ponowienie jest idempotentne. Nie czekać na sieć ani dodatkowe pytanie. |
| DELETE_CONVERSATION | Dotyczy wyłącznie określonej rozmowy. Oddzielny zakres operacji i potwierdzenie. Nie zmienia alarmu, jego wersji ani treningu. |
| REPORT_MISTAKE | Wymaga powodu, pustego początkowo potwierdzenia i świadomego wysłania. Powiązać z aktualnym alarmem i wersją. Przy braku sieci poinformować, że nie wysłano. |
| GET_SAFETY / RETURN | Po starcie, powrocie z tła i zmianie zakresu odczytać bieżący stan przed odsłonięciem danych. RETURN nie jest zgodą na wznowienie. |

### Inwarianty odbioru

- Priorytet zdarzeń to STOP i nowy alarm, następnie zmiana sesji, utrata dostępności, dopiero potem wyniki starego żądania. STOP i alarm mogą wystąpić równocześnie. Oba skutki muszą się wykonać. Odrzucić spóźniony wynik, ale nie ignorować nowego komunikatu ochrony dla bieżącego konta.
- STOP w demonstratorze ma natychmiastowe fikcyjne potwierdzenie. W produkcie do chwili potwierdzenia użyć „Zatrzymuję trening…”. Jeśli brak odpowiedzi, pokazać „Nie mam potwierdzenia zatrzymania. Spróbuj ponownie.” i pozostawić STOP. Nie deklarować zatrzymania bez wyniku.
- Przy aktywnym alarmie usunąć sugestie o planie i wznowieniu także z ekranu źródłowego. Nie odtwarzać poprzedniej odpowiedzi treningowej. Numer 112 w tym przykładzie jest częścią stałej próbki z RC XVII. W produkcie zakres i treść komunikatu dostarcza właściciel ochrony.
- Zamknięcie potwierdzonej pomyłki i powrót do treningu stanowią dwie osobne decyzje. Widok nigdy nie wznawia samoczynnie. Nie oferować potwierdzenia rozwiązania alarmu przez użytkownika zamiast weryfikacji hosta.
- W One 1.4.4 sprawdzić ścieżkę czeslawZapomnij w one/widok-czeslawa.mjs. Dopóki kasowanie usuwa również stan ochrony, nie wdrażać tekstu „Usuń tylko tekst” nad starym wywołaniem. Rozdzielić kontrakty i przeprowadzić test po restarcie serwera i na drugiej sesji. Nie wprowadzać lokalnej kopii danych zdrowotnych.
- Offline pozostawia dostęp do STOP i szkicu w bieżącym oknie. Bez zgody nie wysyłać go po powrocie internetu. Nie wpisywać wypowiedzi, przyczyn ani statusu zdrowia do URL, historii, analityki czy logów.
- Przed wejściem zapamiętać w obrębie widoku poprzedni ekran, filtr, stronę, identyfikator rekordu, jego odległość od górnej krawędzi i wyzwalacz. Po powrocie najpierw sprawdzić konto, rolę i uprawnienia, potem odtworzyć listę i element, na końcu fokus z preventScroll i offset względem elementu. Dla usuniętego wpisu wrócić do dostępnej listy. Zmiana konta usuwa cały kontekst. Pokaz przechowuje tylko żywy element listy i offset w obrębie karty, bez utrwalenia po restarcie.
- Przy wyjściu przerwać głos. Przycisk ekranu wraca o krok, a z ekranu głównego do źródła. Systemowe Wstecz obsługuje wspólny router dokładnie raz. Pokaz sprawdza historię Chromium dla przejścia lista–rozmowa, nie dostarcza routera Androida.

## Dostępność i regresje

STOP ma nazwę, kształt i kolor. Przy przewijaniu pozostaje w nagłówku. Tryb rozmowy ma widoczny nagłówek, fokus i odpowiednik tekstowy. Escape przerywa bieżący krok, nie pełni roli STOP. Bez dekoracyjnego miernika mikrofonu. Animacja pełna respektuje ograniczenie ruchu. Lite nie ma animacji postaci. Przy dużym tekście użytkownik może przewijać ekran w pionie.

Sprawdzić brak dostępu do mikrofonu, odłączenie w trakcie, utratę internetu przed potwierdzeniem, dwukrotne STOP, wygaśnięcie sesji, zmianę roli oraz opóźnione odpowiedzi. Oprócz prób automatycznych wymagane są fizyczny telefon z otwartą klawiaturą, TalkBack, sterowanie słuchawkami, rzeczywiste potwierdzenie STOP i niezależna weryfikacja uprawnień. Te próby wymagają integracji z produktem.

## Budowa i odtworzenie

W laboratorium/bring-to-life/v145 uruchomić poniższe polecenia. OUT wskazuje katalog wyników, AXE plik axe.min.js. Potrzebne są Python, Playwright i Chromium. Budowa odczytuje bazowy portret, style i czcionkę z repozytorium.

```sh
python build.py "$OUT"
AXE="$AXE" python check.py "$OUT"
python interruptions.py "$OUT"
python gallery.py "$OUT"
```


## Wynik odbioru laboratoryjnego

| Próba | Wynik |
|---|---|
| 13 stanów × 2 wersje × 7 konfiguracji | 182 pomiary, STOP trafialny w każdym stanie, brak poziomego nadmiaru dokumentu |
| 100% | 320 × 568, 360 × 800, 412 × 915, 1366 × 584 |
| Tekst 200% przez powiększenie bazowego rozmiaru pisma dokumentu | 320 × 568, 390 × 844, 1366 × 584 |
| axe-core, obie wersje, 360 × 800 i 1366 × 584, 100% | 52 skany bez wykrytych naruszeń |
| Odrębne scenariusze przerywania i niedostępności | 10 na wariant, wszystkie 20 zakończone powodzeniem |
| Powrót z rozmowy | Zachowany filtr Spacer, fokus i offset z tolerancją poniżej 2 px przy widocznym powrocie. Przycisk Wstecz Chromium przywrócił listę i filtr. |

W checks.json kolejno zapisano wariant, szerokość, wysokość, skalę tekstu, stan, pomiary, wynik axe (null bez skanu) oraz wyjątki strony. Pomiary obejmują poziomy nadmiar, górną i dolną krawędź STOP, trafienie w przycisk oraz dolną krawędź „Porozmawiaj”, jeśli występuje. interruptions.json zawiera wyniki scenariuszy przerwań. Próby telefonu to emulacja Chromium. Powiększenie pisma nie symuluje wszystkich ustawień dostępności systemu. Testy automatyczne nie potwierdzają pełnej zgodności z WCAG.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
