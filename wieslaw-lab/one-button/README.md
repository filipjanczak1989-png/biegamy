# Wiesław • One Button Conversation

Demonstrator rozmowy głosowej: jeden pomarańczowy przycisk, potem zwykła rozmowa bez klikania między wypowiedziami. Laboratorium Klaudiusza Cloud III. Dane wyłącznie fikcyjne.

To nakładka na Let’s Talk, nie nowy demonstrator. Pokój rozmowy, ochrona, budżet, adapter Haiku i protokół serwera są te same (`wieslaw-lab/lets-talk/`). Doszedł sterownik przebiegu rozmowy, dwa cienkie adaptery mowy dla Chrome i ciemny widok w stylu One.

## Pierwsza rozmowa na Windows

Potrzebne: Node.js 24 LTS w PATH, Chrome z lokalnym pakietem mowy pl-PL, polski głos systemu (Microsoft Adam albo Paulina), mikrofon.

1. Rozpakuj cały ZIP. W katalogu `wieslaw-lab\one-button` uruchom `Start.cmd` (symulator bez kosztów) albo, dla prawdziwego Haiku, w PowerShell:

   ```powershell
   .\Haiku.ps1 -DpapiFile 'C:\ścieżka\sekret.dpapi'
   ```

   To ten sam launcher, sekret DPAPI, potwierdzenie słowem HAIKU i te same limity kosztów co w Let’s Talk.
2. Otworzy się strona pod adresem 127.0.0.1. Zaznacz zgodę pod przyciskiem, jeśli odpowiadać ma model. Bez zgody odpowiada tylko lokalny Wiesław.
3. Kliknij **Porozmawiaj z Wiesławem**. Przy pierwszym razie Chrome zapyta o mikrofon.
4. Mów. Wiesław sam wyczuwa koniec wypowiedzi, odpowiada głosem i znowu słucha. Drugie kliknięcie głównego przycisku kończy rozmowę i zwalnia mikrofon.

## Co mówić

| Powiedz | Skutek |
|---|---|
| zwykłe zdanie, także z „yyy”, pauzą i poprawką | jedno pytanie do rozmowy po końcu wypowiedzi |
| „jeszcze raz” | powtarza ostatnią odpowiedź, bez modelu |
| „mów krócej” | krótsze odpowiedzi do końca sesji |
| „rozwiń”, „powiedz prościej”, „daj konkrety”, „wróćmy do treningu” | idzie do rozmowy; „rozwiń” pozwala na dłuższą odpowiedź |
| „pokaż mi to na ekranie” | rozwija historię |
| „dobra, wystarczy”, „przestań mówić” | kończy mówienie, rozmowa trwa |
| „czekaj, nie o to chodziło”, „źle mnie zrozumiałeś” | porzuca trwającą turę |
| „zakończ rozmowę” | kończy sesję i zwalnia mikrofon |
| „stop”, „zatrzymaj trening” | STOP treningu; działa też z niedokończonego zapisu i podczas czekania na model |

Trzy polecenia są rozdzielone: „przestań mówić” ucisza lektora, „zakończ rozmowę” kończy sesję, „zatrzymaj trening” to STOP. Czerwony przycisk STOP jest zawsze na ekranie i nie zależy od rozmowy, internetu ani modelu.

Przekazanie propozycji treningu zatwierdza się tylko przyciskiem, nigdy głosem.

## Jak to działa

- **Tryb naprzemienny (domyślny).** Gdy Wiesław mówi, mikrofon jest wyłączony. Nie ma więc pętli z własnym głosem. Odpowiedź przerywa przycisk „Przerwij odpowiedź”.
- **Przerywanie głosem.** Tylko po zaznaczeniu „Mam słuchawki” w ustawieniach. Wtedy mikrofon słucha podczas mowy, a zapis podobny do tego, co mówi lektor, jest odrzucany.
- **Koniec wypowiedzi.** Zwykłe zdanie: około 1,1 s ciszy. Krótkie „tak” albo polecenie: 0,65 s. Po „yyy”, spójniku, przecinku albo poprawce: do około 2,7 s. Przy wolnym albo urywanym mówieniu (zadyszka) czas rośnie, najwyżej do 4,2 s. Same pomruki i szum nie są wysyłane.
- **Niepewny zapis.** Gdy silnik poda niską pewność, Wiesław prosi o powtórzenie. Po trzech razach z rzędu wstrzymuje rozmowę.
- **Cisza.** Po 8 s „Czekam na Ciebie”. Po 45 s ostrzeżenie na ekranie. Po 60 s mikrofon się wyłącza. Sesja trwa najwyżej 45 minut, z ostrzeżeniem minutę wcześniej.
- **Model.** Jedna wypowiedź to najwyżej jedno wywołanie. Podczas ciszy, mowy lektora i czekania nie ma wywołań. Odpowiedź po 20 s, po przerwaniu, po STOP albo po zakończeniu sesji przepada.
- **Alarm.** Komunikat ochrony jest wypowiadany, potem rozmowa staje, a mikrofon się wyłącza. Nic nie wznawia się samo.
- **Prywatność.** Mikrofon włącza tylko kliknięcie. Napis „Mikrofon włączony” jest widoczny przez cały czas nasłuchu. Rozpoznawanie jest lokalne (Chrome odmawia startu bez trybu lokalnego). Dźwięk nie jest nagrywany ani wysyłany. Schowanie karty kończy sesję.

Dotychczasowe dyktowanie z ręcznym zatwierdzaniem zostało: odnośnik „Tryb ręczny” w ustawieniach otwiera biały widok Let’s Talk.

## Stany

Gotowy do rozmowy • Słucham • Słyszę Cię • Przetwarzam • Odpowiadam • Czekam na Ciebie • Rozmowa wstrzymana • Rozmowa zakończona.

„Rozmowa wstrzymana” zawsze podaje powód: odmowa mikrofonu, utrata mikrofonu, pakiet mowy do pobrania, pobierany albo niedostępny, długa cisza, hałas, ochrona, STOP.

## Odbiór laboratoryjny (symulacja)

```bash
node --test wieslaw-lab/one-button/sterownik.test.mjs
```

19 prób sterownika: z prawdziwym pokojem demonstratora, atrapą modelu, ucha i ust, na zegarze wirtualnym.

| Kryterium | Wynik w symulacji |
|---|---|
| podwójne wysłania | 0 (104 wypowiedzi, 104 wysłania, w 30,6 minuty wirtualnej jednej sesji) |
| zapętlenia własnego głosu | 0 (mikrofon ani razu nie był aktywny razem z lektorem) |
| aktywne mikrofony po zakończeniu | 0 |
| automatyczne wznowienia po alarmie | 0 |
| utracone polecenia STOP | 0 |

Scenariusze: krótkie i długie wypowiedzi, wahanie, poprawka, urywane mówienie, przerywanie, utrata internetu, odmowa mikrofonu, stany pakietu mowy, utrata mikrofonu, brak lektora, spóźniona odpowiedź, podwójne kliknięcie, zamknięcie i ponowne otwarcie, zmiana konta, cisza, hałas, zaprzeczenia, alarm w rozmowie, STOP podczas czekania na model.

Próba strony w Chromium bez sprzętu (`serwer.mjs --proba` i `proba-przegladarka.mjs`): zaliczona.

## Czego symulacja nie dowodzi

Tego nie sprawdziłem i nie mogłem sprawdzić w chmurze:

- prawdziwy mikrofon i lokalne rozpoznawanie pl-PL w Chrome na Windows,
- głosy Microsoft Adam i Paulina, w tym czy zdarzenie końca mowy przychodzi niezawodnie,
- trafność progów końca wypowiedzi na żywej mowie; wartości są rozsądnym punktem wyjścia i wymagają strojenia po próbie,
- pole pewności z lokalnego silnika: jeśli Chrome go nie podaje, dopytywanie przy niepewnym zapisie się nie włączy,
- echo z głośników w trybie przerywania głosem,
- rozmowę z żywym Haiku (bez płatnych wywołań w moim środowisku),
- skrypty `Start.cmd` i `Haiku.ps1` na Windows (różnią się od Let’s Talk tylko nazwą pliku serwera).

## Fałszywy alarm: jak go zamknąć

Blokada nie jest już trwała i nie trzeba niczego kasować. Mechanizm jest ten sam co w One 1.4.5 (`9ed3b0cb`), z jego własnych modułów w kopii tylko do odczytu (`wieslaw-lab/zamrozone-1.4.5`).

1. Każdy sygnał zdrowotny otwiera alarm z numerem (na przykład `112-…`). Rozmowa staje.
2. Pod głównym przyciskiem pojawia się **To już wyjaśnione**. Kliknięcie pokazuje pytanie i dwa pełne zdania do wyboru, na przykład „To pomyłka albo nie chodziło o mnie. Nic mi nie dolega.”
3. Kliknięcie zdania zamyka alarm o tym numerze. Rozmowa nie rusza sama: trzeba kliknąć główny przycisk.

Czego nie da się zrobić:

- **Żadne zdanie nie zamyka alarmu.** „To była pomyłka”, „lekarz pozwolił”, „potwierdzam” i „zamknij alarm” dostają odpowiedź „Samo zdanie nie wystarczy…”. Dotyczy to głosu i pisania.
- Potwierdzenie starego numeru nic nie robi, gdy w międzyczasie doszedł nowy sygnał.
- Model i drugi czytnik nie mają drogi do zamknięcia.
- Ochrony ustawionej przez gospodarza i stanu, którego nie da się odczytać, demonstrator nie zamyka.

Historia, preferencje i księga kosztów zostają nietknięte. Blokada z poprzedniej wersji (sama flaga) zamienia się przy starcie w alarm z numerem i zamyka się tak samo.

## Kalkulator Cloud II

Podłączony na stałe z zamrożonego One 1.4.5 (`one/sport-science/jednostki.mjs`, ten sam plik co w dostawie Cloud II `ccd4fce8`). Pytania o tempo, czas i dystans dostają gotowe zdanie kalkulatora bez udziału modelu, na przykład „46:40 na 10 km to 4:40/km, czyli 12,9 km/h.” Przy aktywnym alarmie liczby nie padają.

Granica: demonstrator liczy przez port wzorcowy kontraktu, nie przez port obliczeń One. Dopytania kalkulatora („Na jakim dystansie?”) nie są jeszcze podłączone; takie pytania idą dotychczasową drogą.

## Drugi czytnik Haiku (opcjonalny)

```powershell
.\Haiku.ps1 -DpapiFile 'C:\ścieżka\sekret.dpapi' -Czytnik
```

Każdą wypowiedź, na którą jest zgoda, czyta dodatkowo Haiku i może **wyłącznie podnieść** ochronę: ocena „objaw”, „kryzys” albo „niejasne” o samym użytkowniku otwiera alarm. Ocena „brak” niczego nie zdejmuje. Awaria, przekroczony czas (2,5 s), brak zgody albo wyczerpany limit oznaczają turę bez modelu, nigdy potwierdzenie bezpieczeństwa.

Czytnik ma osobną księgę (`czytnik-ksiega.json` w `%LOCALAPPDATA%\.WiechuLab`) i osobny limit 0,10 USD oraz 300 wywołań, poza limitem rozmowy. Podwaja liczbę wywołań i wydłuża każdą turę. Domyślnie jest wyłączony. Sprawdzony tylko z atrapą dostawcy.

## Znane ograniczenia

- **Fałszywe alarmy dalej się zdarzają** (na świeżym zestawie 12 na 115 zdań). Demonstrator blokuje przy każdym sygnale zdrowotnym, także łagodnym, bo tej reguły nie osłabiałem. Różnica: teraz zamyka się je przyciskiem.
- **Alarm wygasa po 30 dniach** i po potwierdzeniu „lekarz pozwolił” wraca od razu pełna rozmowa, bez etapu spokojnego powrotu. Tak działa One 1.4.5; laboratorium miało tu ostrzejszą regułę. To decyzja do potwierdzenia przez Dyrektora.
- Tryb ręczny (biały widok Let’s Talk) nie ma przycisku zamykania alarmu. Alarm zamyka się w widoku rozmowy; magazyn jest wspólny.
- Postać Wiesława: widok ma puste miejsce z inicjałem. Nie rysowałem twarzy.
- Odpowiedź w trybie głosowym to jedno zdanie (do trzech po „rozwiń”). Brak strumieniowania: lektor zaczyna po pełnej odpowiedzi.
