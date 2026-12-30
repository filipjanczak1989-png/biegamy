# Real Experience • propozycja integracji dla Cloud III

Widok kontynuuje 04dd0d0da9e1b816de9efa429c4b6c8e04c95b7b. Ostatni dostępny punkt claude-cloud/your-running-companion to ONE BUTTON III 5a907db40aaf6aa55e4ce9df214033a46cc40292. Współpraca z IV wymaga jeszcze zatwierdzenia sygnałów i próby na jego SHA. Nie przypisujemy wyników III do IV.

## Sygnały potrzebne od sterownika

Wejście pozostaje zgodne z naStan, naZapis i odpowiedzią pokoju w III. Funkcja pose w persona.mjs jest czystym odwzorowaniem stanu. Nie wymaga nowego API rozmowy. Do potwierdzenia przez Cloud III pozostają nazwy sygnałów w IV, zwłaszcza niepewność i jawna intencja żartu.

| Sygnał III | Reakcja w widoku | Kiedy znika |
|---|---|---|
| slucham, czekam lub silent podczas nasłuchu | spokojne słuchanie, lekki przechył bez kołysania | początek wypowiedzi |
| slysze | skupienie, zbliżenie brwi | koniec wypowiedzi |
| przetwarzam | namysł, spojrzenie w bok | odpowiedź lub anulowanie |
| naZapis dla użytkownika z niepewny oraz odpowiadam | zakłopotanie Wiesława przy prośbie o powtórzenie | zakończenie odpowiedzi |
| diag.zamiar lub intent równe zart oraz odpowiadam | cieplejszy uśmiech | zakończenie odpowiedzi |
| held | spokojna poważna twarz, brak ruchu ust, ochrona ma pierwszeństwo | wyłącznie stan zatwierdzony przez silnik |

Przy STOP portret nieruchomieje. Tryb rzeczowo tłumi zakłopotanie i żart. Brak sygnału nie wymaga analizy słów. Komponent nie rozpoznaje emocji użytkownika. Nie używa surowej treści rozmowy do ustalania reakcji. Alarm i STOP zachowują własne komunikaty. Wąski widok nadal oddaje przestrzeń treści ochronnej.

## Adapter lektora

Do wizualizacji wystarcza obiekt zdania wystawiający start, boundary z charIndex i opcjonalnie charLength, pause, resume, end oraz error. Dla IV proponuję pozostawić obserwację w istniejącym porcie ustaChrome. Jeżeli właściciel audio zmieni adapter, proszę o sygnał anulowania oraz identyfikator wypowiedzi do odrzucania zdarzeń spóźnionych. Nie są potrzebne próbki audio ani dodatkowy mikrofon.

Jedno zdanie ma jednego aktywnego właściciela. Pierwsze słowo dostaje krótki akcent po start. Granica zdania, identyczny lub cofnięty indeks i zdarzenia bliższe niż 72 ms nie tworzą kolejnego impulsu. Pauza zamyka usta. Wznowienie czeka na kolejne słowo. Bez boundary pozostaje wyłącznie początek zdania. Nie jest to synchronizacja fonemów. Po anulowaniu, błędzie lub ukryciu karty stare zdarzenia nie uruchamiają ruchu. Lite i ograniczenie ruchu zachowują statyczne warianty mimiki.

## Archiwalny odbiór Real Experience (wyniki bieżące w POCKET.md)

- Kontrola porównawcza Portrety.html wykorzystuje autorską kwestię testową oraz polski eSpeak NG 1.52.0. sample_pl.py pobiera granice słów z lokalnego wywołania syntezy. W testowanym odtworzeniu 8/8 impulsów, od 0 do 15 ms różnicy zegara odtwarzacza względem znacznika słowa. Pomiar dotyczy momentu zlecenia animacji. Nie obejmuje głośnika ani wyświetlacza. W Lite 0 impulsów.
- Test voice.py na rzeczywistym sterowniku i adapterach z symulowanym API przeglądarki obejmuje start, pauzę, wznowienie, granicę, przerwanie, spóźniony start i koniec. Oddzielny test endurance.py przy CPU ×4 w Chromium sprawdził 18 000 powtórzeń tego samego stanu bez zmiany atrybutów oraz 120 przyspieszonych sekwencji bez wzrostu liczby elementów DOM. Nie jest to rozmowa z człowiekiem ani test długotrwałego zużycia RAM.
- 16 sprawdzeń układu 360 × 800 i 1366 × 584 przy 100% oraz Lite przy 200%. Pełny STOP, brak przepełnienia w poziomie. Cztery skany axe bez wykrytych naruszeń. Sprawdzono ponownie pamięć, przełączanie kont i ochronę dostawy III.
- Pakiet nie zmienia mechanizmów rozmowy, pamięci, ochrony ani naliczania kosztów. Do odbioru na urządzeniach pozostają fizyczny Windows i Samsung M12. Sprawdzić polskie głosy z granicami słów i bez nich, przełączenie Lite w trakcie mówienia, powrót z tła, przerwanie i STOP. Komfort po długiej rozmowie wymaga oceny człowieka.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
