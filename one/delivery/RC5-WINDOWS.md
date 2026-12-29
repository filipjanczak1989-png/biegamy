# RC5 • oddzielenie zwykłego okna od pomiaru

Badany SHA d3617f9e8ec7ee3351771a27522d618a5e8830f0 (1.3.5, robocze, wyłącznie laboratorium). Obie gałęzie integratora wskazywały przy sprawdzeniu nominację 1.3.3. Nie wpisywać 1.3.5 do rejestru na podstawie tych prób.

## Potwierdzone

Filip widział intensywne miganie karty pomiarowej. Wiedząc, że tytuł karty pochodzi z rc2-12.py, można przypisać tę próbę do testu z 1.3.5. Zapis serwera i klienta potwierdził pełny SHA. Dawny --windows włączał Page.startScreencast i wykonywał Page.captureScreenshot z obszarem przeskalowanym do połowy mniej więcej co sekundę. To mogło zmienić obciążenie i zachowanie kompozytora. 110 próbek zachowano lokalnie. Ostatnie zdarzenie ukrycia nastąpiło podczas zamykania karty. TargetClosedError przerywa pomiar. Nie ustalono związku przyczynowego między miganiem i samym przechwytywaniem.

Próba zwykła • oddzielny profil Chrome, bez automatyzacji, narzędzi debugowania, zrzutów, osadzonych skryptów testowych ani mechanizmów Centrum. Uruchomiono ten sam SHA i sprawdzono manifest z serwera. Bez odczytu klienta przez CDP. Filip potwierdził brak widocznego migania przy drugim, zwykłym uruchomieniu. To pojedyncza obserwacja. Podczas otwierania zwykłej karty kończyła się niezależna próba aktualizacji w tle. Przy kolejnym sprawdzeniu pozostał jedynie serwer zwykłej aplikacji i jej własne okno, bez procesów prób. Pierwszą ocenę powtórzyć w spoczynku.

## Procedura po zwolnieniu komputera

Wolny pulpit potwierdza Filip. Zamknąć tylko własne zakończone próby, pozostawić prywatne okna. Sprawdzić RAM i obciążenie. W izolowanej kopii syntetycznej wywołać z projektowego Pythona rc2-12.py z pełnym SHA i --rc5 po ustawieniu BM_RC5_WOLNE=TAK wyłącznie w procesie próby. Bez nadpisywania serwera użytkownika. Nie uruchamiać razem z testami mobilnymi. Domyślne --windows już nie uruchamia ciągłego screencastu.

| Faza | Screencast | Zrzuty co około sekundę |
|---|---|---|
| A | nie | nie |
| B | nie | nie |
| C | tak | nie |
| D | nie | 24 |
| E | tak | 24 |
| A2 | nie | nie |

A i A2 wymagają zwykłego uruchomienia bez automatyzacji, przed i po pomiarze. B–E wykonuje skrypt bez zapisu obrazu. Liczniki DOM i przerw nie mierzą czarnych pikseli monitora. Powtórzenie ścieżki może oznaczać zwykłe odpytywanie. Porównanie różnych profili jest obciążone różnicą ustawień. Wymagany jeden odizolowany profil i ten sam SHA dla pełnej serii. Bez potwierdzenia wolnego pulpitu lub przy niskiej pamięci seria pozostaje niepełna.

Notować osobno obserwacje człowieka i zmiany viewportu, widoczności main, liczby zmian DOM, PID i czasu CPU procesów GPU i rendererów, dostępną pamięć oraz zdarzenia crash. Zmiana PID sama nie dowodzi awarii. Osobno skorelować z dziennikiem Windows. Nie uznawać braku czarnych JPEG za dowód braku migania na monitorze. Dopiero po kontroli powtórzyć z diagnostyką Centrum na zgodnej nominacji, następnie na faktycznie zainstalowanej PWA. Nie utożsamiać --app z instalacją PWA. Bez zmian sterowników i akceleracji.

## Klaudiusz I • osobny błąd TimeoutError

Na d3617f9e Wicedyrektor potwierdził utratę panelu i nawigacji po TimeoutError dla mojKalendarz. Lokalnie wcześniej odtworzono także na 1.3.3. Z Dzisiaj przejść na Trening, jednorazowo przerwać tylko odczyt mojKalendarz, pozostawić działające sprawdzenie uprawnień. Po potwierdzeniu sesji poprzednia karta i nawigacja powinny pozostać. Przy odmowie dostępu chroniona treść musi zniknąć. Porównać z 0b7b19c182ebc90972280793eb5a30a73c1f9093, gdzie integrator deklaruje poprawkę. Nie mieszać jej z diagnostyką obrazu.

## Inne próby poprzedzające wstrzymanie

1.3.5 • 42 składniki zgodne, 124 testy modułów bez porażek. Próba parowania na pętli zwrotnej dla dwóch kont przeszła. Egzamin ze sztucznymi manifestami A → B → C → B i BM_AWARIE=1 przeszedł dla dwóch kontekstów Chromium. Próba rzeczywistych wydań Git 1.3.0 → 1.3.3 potwierdziła zachowanie wpisów na dwóch profilach. Przy przejściu do 1.3.5 skrypt proba-wydan.py nie doczekał się selektora wejścia w wierszu 77. Powrót niewykonany. Bez wniosku o przyczynie i bez potwierdzenia na telefonach.

ASTRA LOKALNA — WINDOWS, VOICE & REAL DEVICES
