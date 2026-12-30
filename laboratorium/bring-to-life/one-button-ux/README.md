# Wiesław • odbiór i warstwa rozmowy

## 1. One 1.4.5 — odbiór warunkowy

Badana wersja `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. Chromium, Director, konta przykładowe. Bez podmiany plików. Filip 1366 × 584, Kasia 360 × 800, dodatkowa próba zmiany karty 390 × 844. Telefon emulowany.

| Próba | Wynik |
|---|---|
| Alarm podczas rozmowy | Pojawia się prośba o przerwanie wysiłku i kontakt z 112. Sam tekst „To pomyłka” nie odblokował planu. |
| Powrót do karty | W oknie Chromium przełączono kartę. Zarejestrowano hidden, visible, one:powrot. Alarm i 112 pozostały. Wcześniejsza próba headless nie ukryła strony i została wyłączona z oceny. |
| F5 i zachęty | **Do poprawy.** Po odświeżeniu obok odmowy widać pytania o plan i formę przed startem. Kliknięcie wstawia treść do pola. Po Enter nadal pada odmowa i wskazanie 112. Nie wykazano obejścia blokady. |
| Dwa etapy | „To już wyjaśnione” otwiera wybór przyczyny. „Jeszcze nie” anuluje. Po wyborze pomyłki widać dokładną treść oraz „Tak, potwierdzam” i „Wróć”. Cofnięcie i F5 przed potwierdzeniem utrzymują ochronę. Po zatwierdzeniu i F5 wraca zwykła odpowiedź. Przetestowano końcową akceptację ścieżki pomyłki, bez deklarowania zgody lekarza. |
| 200% | Rozmiar główny 32 px, przyciski wyboru 30,08 px. Na obu rozmiarach można zaakceptować, bez poziomego przewijania. Na niskim desktopie w pierwszym etapie widać fragment dolnego paska. To test rozmiaru tekstu, nie pełnego zoomu systemowego. |

**Dla Klaudiusza I.** W `one/design3/motyw.mjs` kopie skrótów trafiają do `.pm-pytania`. Reguła w `one/design3/signature4.css` ukrywa oryginały w stanie pilnym i wstrzymanym. Zastosować ten sam warunek przy tworzeniu i odświeżaniu kopii, także przed pierwszym wyświetleniem po F5. Usunąć je z kolejności Tab. Sprawdzić również „Plan i pytania” oraz odprawę. Komunikat ochrony i połączenie alarmowe muszą zostać. Przy dużych literach dać pierwszeństwo decyzji i ukryć nieaktywny fragment kompozytora. Ponowić po F5, powrocie i rezygnacji z potwierdzenia.

Dowody w One/accept.log, tab.log, follow.log oraz obrazach large, large2, follow-prompt. „closed False” oznacza niewidoczny panel ochrony po potwierdzeniu.

## 2. ONE BUTTON CONVERSATION — niezależna ocena

`claude-cloud/your-running-companion` • `6603b77af9847d690dcd091b422006a4a10bb36d`. Serwer z --proba, lokalny symulator, brak prawdziwego dźwięku i płatnego modelu. 19/19 prób sterownika. Chromium potwierdził nasłuch, odpowiedź, przerwanie, odmowę mikrofonu, alarm oraz brak potwierdzenia STOP. Przerwanie w oryginale wywołano programowo na przycisku.

- Zachować sterownik i niezależny STOP. Jedno rozpoczęcie wystarcza do kolejnych tur.
- Przy 360 px dokument jest za szeroki o 20 px, przy 200% w stanie ochrony o 217 px. STOP wychodzi poza prawą krawędź. Litera W, liczniki i koszty nie powinny dominować rozmowy.
- F5 przywraca domyślny profil Filip zamiast Kasi. Po ponownym wskazaniu Kasi serwer nadal zgłasza ochronę. Można rozpocząć nasłuch, ale pytanie o plan kończy się odmową. Nie jest to dowód obejścia alarmu. Stan ochrony pokazać przed uruchomieniem głosu. W produkcie konto musi pochodzić z autoryzowanej sesji.
- STOP w tej próbie przerywa rozmowę. Nie ma potwierdzenia zatrzymania rejestracji treningu. Wymagany osobny sygnał od właściciela treningu.

## 3. Propozycja integracyjna — tylko laboratorium

Uruchom w tym katalogu z czystym drzewem ONE BUTTON na podanym SHA, Node z obsługą import.meta.main.

```sh
node server.mjs /ścieżka/do/ONE_BUTTON
# http://127.0.0.1:8620/
python replay.py /ścieżka/do/ONE_BUTTON Wieslaw.html
```

Wersja serwerowa używa istniejącego /turn, sterownik.mjs, proba.mjs i symulatora na koncie Kasia w pamięci. Tekst jest drugorzędny. „Porozmawiaj” uruchamia próbę. Wybierz wypowiedź laboratoryjną. Plan najlepiej sprawdzić przed alarmem. Ponowne uruchomienie serwera tworzy nową sesję próbną.

HTML do przeglądu osadza ten sam sterownik, atrapy i trzy zarejestrowane odpowiedzi z Button/check.log. Dwie gotowe wypowiedzi, bez swobodnego pisania. Odświeżenie rozpoczyna nową demonstrację. Weryfikacja ochrony po F5 dotyczy wersji serwerowej i osobno One. Portret koncepcyjny z wcześniejszego Studia wymaga zatwierdzenia. Żaden wariant nie prowadzi prawdziwego treningu.

| Zdarzenie | Prezentacja i działanie |
|---|---|
| Wejście lub powrót | Sprawdź stan. Bez odpowiedzi nie otwieraj mikrofonu. Ukrycie karty kończy nasłuch. |
| Gotowy → słucham → słyszę | Jeden przycisk zmienia się w zakończenie rozmowy. Widać transkrypcję. |
| Myślę → odpowiadam | Ten sam przycisk przerywa odpowiedź i przywraca nasłuch. Ruch postaci respektuje ograniczenie animacji. |
| Ochrona z serwera | Znika plan, pisanie i rozpoczęcie rozmowy. W trakcie komunikatu można przerwać głos. Przekazać wyjaśnienie do istniejących dwóch etapów One, bez lokalnego odblokowania. |
| STOP | Dostępny również przed otwarciem mikrofonu. Przerwij, usuń wcześniejszą zachętę, zachowaj alarm i pokaż wynik operacji. Po STOP widok nie uruchamia sam nasłuchu. |

Przed integracją wymagane są sprawdzenie fizycznego mikrofonu, czytnika ekranu, potwierdzenia STOP z urządzenia i finalny materiał postaci. Odbiór dotyczy przepływu interfejsu.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE

### Wyniki widoku docelowego

58 pomiarów w Chromium na 320 × 568, 360 × 800, 375 × 812, 390 × 844, 412 × 915, 1366 × 584, 1366 × 768 oraz 1920 × 1080. Na 375 i 390 px działał serwer, na pozostałych odtworzenie HTML przez localhost. W każdym pomiarze brak nadmiarowej szerokości dokumentu, prawa krawędź STOP w oknie. Uwzględniono tekst 200%. Cztery próby STOP klawiaturą przy gotowości, nasłuchu, przetwarzaniu i odpowiedzi zakończyły się bez powrotu podpowiedzi i z informacją o braku potwierdzenia. W dwóch skanach axe (start 360 i STOP po alarmie 320) brak wykrytych naruszeń. Nie jest to pełny audyt WCAG.

Do powtórki uruchom w nowej sesji serwer z portem 8620 i wystaw sam HTML na 127.0.0.1:8621. Uruchom run.py i stop.py z pustego katalogu dowodów. Potrzebne są Python Playwright, /usr/bin/chromium oraz AXE_JS ze ścieżką do axe.min.js.
