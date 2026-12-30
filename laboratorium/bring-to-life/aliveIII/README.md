# Wiesław • Alive V · Make Him Alive for Real

Lokalne laboratorium BiegaMy z kontami próbnymi. Korzystaj wyłącznie z danych przykładowych. Nie podawaj klucza. Odpowiedzi pochodzą z lokalnych reguł One i opcjonalnego symulatora Cloud III. Pakiet nie łączy się z płatnym modelem.

## Pierwsze uruchomienie na Windows x64

1. Rozpakuj cały ZIP do osobnego folderu i uruchom Start.cmd. W paczce jest przenośny Node.js 24.12.0 z licencją. Wymagany aktualny Chrome. Jeśli otworzy się inna przeglądarka, przeklej lokalny adres z konsoli do Chrome. Zostaw konsolę otwartą.
2. Wybierz **Test głosu**. Próba korzysta z lokalnej syntezy i nie włącza mikrofonu. W **Głos i tempo** sprawdzisz, dlaczego włączył się Lite lub tryb statyczny. W menu u góry zmienisz mimikę. Wybór ręczny dotyczy bieżącego adresu lokalnego. Ograniczenie ruchu w systemie ma zawsze pierwszeństwo.
3. Wypróbuj **Porozmawiaj** albo **Wolę napisać**. W Głos i tempo są trzy tryby Cloud III. „Piszę i czytam” wyłącza automatyczny odczyt. „Piszę, Wiesław odpowiada głosem” czyta bez nasłuchu. „Rozmawiam swobodnie” pozwala również mówić po naciśnięciu przycisku. Jeśli przycisk rozmowy zniknął, sprawdź ten wybór.
4. **Przerwij** zatrzymuje odpowiedź. **STOP** osobno kończy rozmowę i zgłasza żądanie zatrzymania treningu. Bez potwierdzenia urządzenia sprawdź stan na zegarku. W razie utraty łączności pozostaw kartę otwartą, by sterownik mógł ponowić STOP.
5. O jest nadal domyślny. Przycisk **Portret A** zmienia wyłącznie wygląd. Powrót przez **Portret O**. Historia ostatnich 30 par w tej karcie jest oddzielona od trwałych wspomnień i czyszczona m.in. po ukryciu karty. Pamięć próbna używa lokalnej bazy Pocket IV.

## Odsłuch z Filipem

Zacznij od Adama z tempem 0,95× i wysokością 1×. W drugim odsłuchu porównaj 1× i ten sam tekst. Zmień tylko jeden parametr naraz. Porównaj Paulinę, jeżeli jest zainstalowana. Głośność, wysokość i tempo dotyczą kolejnych odczytów. Głos systemowy może ograniczać zmianę wysokości. Zapisz ocenę naturalności i czy końcówki są wyraźne. Nie oceniaj jakości głosu wyłącznie na podstawie ruchu ust.

Brak głosu na liście oznacza, że Chrome nie zgłasza go jako polskiego głosu lokalnego. Dodaj go w ustawieniach mowy Windows i uruchom Chrome ponownie. Sprawdź poziom głośności, wyciszenie karty i wyjście dźwięku. Gdy brakuje pakietu rozpoznawania mowy, nadal można pisać. Diagnostyka głosu pokazuje czasy i zdarzenia bez zapisu wypowiedzi. W razie zajętego mikrofonu zakończ rozmowę w drugiej karcie.

## Astra Lokalna • odbiór urządzeń

- Windows 1366 × 584. Sprawdź wybór automatyczny i ręczny, start Adama, brak ruchu przed pierwszym zdarzeniem, powrót spojrzenia, żart, długie zdanie, przerwę i STOP w połowie zdania. Powtórz z wyłączonymi animacjami systemowymi. Nie wyłączaj preferencji dostępności wbrew użytkownikowi.
- Samsung M12. Na własnym urządzeniu testowym z autoryzowanym USB użyj przekierowania portu localhost w Chrome DevTools lub adb reverse tcp:PORT tcp:PORT, gdzie PORT to numer z konsoli. Otwórz ten sam adres 127.0.0.1 w Chrome telefonu. Po teście usuń przekierowanie. Nie wystawiaj serwera na sieć publiczną. Sprawdź dostępne lokalnie głosy telefonu, dotyk, powrót z tła i tekst 200%. Nie zakładaj dostępności Microsoft Adam na Androidzie.
- Po 10 i 30 minutach zanotuj zmęczenie wzroku w skali 0–10. Przerwij w razie dyskomfortu. Zapisz urządzenie, tryb, nazwę głosu, tempo, wysokość, czas startu, ewentualny kod błędu i wynik STOP. Nie przekazuj treści rozmów.

## Integracja

Punkt wyjścia Pocket II 75aa8276c8e24acaef3ebe74acc2807a452a0710. Cloud III GIVE HIM A VOICE 1106241dba1abaae9c9e369143dc29b7fe3f0d0b. Własny serwer montuje oryginalne lab, dusza, portySportsBrain, pamiecHttp, symulator3 i limity. Sterownik rozmowaGlosowa prowadzi także próbę i odczyt wiadomości z klawiatury. Widok obserwuje zdarzenia i nie tworzy własnej kolejki audio. Stan modelu i koszt są widoczne na ekranie, a szczegóły w diagnostyce odpowiedzi. Sygnał przepadla i wycofanie zgody zwalniają pole wpisywania.

Z repozytorium polecenie node build.mjs ŚCIEŻKA_DO_CZYSTEJ_BAZY_CLOUD_III NOWY_KATALOG buduje aplikację bez binariów. Pakiet Windows dodatkowo zawiera Galeria.html, dowody oraz win-x64/node.exe i LICENSE z oficjalnego archiwum node-v24.12.0-win-x64.zip. Na Linuxie użyj node server.mjs z katalogu paczki. Nie uruchamiaj samych modułów core.

### Przyszła synteza lokalna

expression(root, window, settings, notify) udostępnia port zdania i frame(owner, sample). Integrator przekazuje jako owner bieżący obiekt zdania powstały przez port.SpeechSynthesisUtterance. Adapter przyszłego lektora powinien przekazywać zdarzenia start, pause, resume, end oraz error na osi odtwarzania. Dopiero po start wolno wywołać frame z obiektem {amplitude: 0.6} albo {viseme: 'round'}. Obsługiwane kształty to closed, open, round i wide. Amplituda jest ograniczana do 0–1. To energia głosu lektora, nigdy sygnał mikrofonu. false oznacza pominiętą próbkę, m.in. obce zdanie, pauzę, statyczny widok lub zbyt mały odstęp. Po pierwszej przyjętej próbce sterowanie kształtem ust należy do sygnału zewnętrznego do końca zdania. Bez tego sygnału akcenty wyznaczają granice słów, a przed nimi ograniczona czasem szacunkowa sekwencja ruchów. Nie są to zmierzone fonemy.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
