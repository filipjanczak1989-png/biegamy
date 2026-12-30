# Demonstrator Let’s Talk a One 1.4.5: zestawienie różnic

Demonstrator: `wieslaw-lab/lets-talk/` z `fbed13c1`. One: kandydat 1.4.5, `720dde0d`. Stan na 30.12.2026.

## W skrócie

Demonstrator pokazuje rozmowę, której One 1.4.5 jeszcze nie ma: żywy model, zgodę na chmurę i luźną rozmowę z pamięcią w sesji. Wszystko inne, co demonstrator robi, One 1.4.5 robi już samo i zwykle dokładniej. Demonstrator stoi na laboratorium z tury 2 i nie zna ani 1.4.5, ani ochrony z tur 3 do 8.

## Architektura

| | Demonstrator | One 1.4.5 |
|---|---|---|
| Silnik tury | `lab().run()` nad starym rdzeniem `wieslaw()` z tury 2 | `czeslaw().zapytaj` w `one/czeslaw/silnik.mjs` |
| Z One importuje | cztery pomocnicze funkcje (`metryZTekstu`, `wolnoWyslac`, `daneOTempie`, `CENNIK`) | to jest One |
| Model | bezpośrednio do dostawcy przez `adapter/haiku-transport.mjs`; domyślnie symulator | brama i router istnieją, dostawcy są atrapami, most nie przekazuje rozmówcy |
| Narzędzia dla modelu | brak; narzędzie wybiera wyrażenie regularne po stronie programu | odczyty One (`narzedzia.mjs`) |
| Tożsamość | dwa profile wybierane w oknie, bez uwierzytelnienia | sesja serwera, organizacja, konto, rola |
| Magazyn | próbny SQLite w profilu Windows, nieszyfrowany | baza One |

## Funkcje

| Funkcja | Demonstrator | One 1.4.5 | Kto ma rację przy integracji |
|---|---|---|---|
| Luźna rozmowa z modelem | tak, za zgodą | nie (lokalne odpowiedzi, model niepodłączony) | brakuje w One |
| Zgoda na chmurę i jej cofnięcie | pole w oknie, `revoke()` przerywa zapytanie | brak zatwierdzonego tekstu i przełącznika | brakuje w One |
| Spóźniona odpowiedź | odrzucana po stop, cancel, revoke, forget, alert | odrzucana po limicie czasu | uzupełnić w One |
| Koszt | z `usage`, rezerwa przed wywołaniem, limit konta 0,15 USD i całości 0,25 USD | koszt nominalny na wywołanie | uzupełnić w One |
| Pamięć treści rozmowy w sesji | 4 pary i 4 stałe tematy | temat sportowy i dzień | uzupełnić w One |
| Historia rozmów | brak | 30 dni, 200 wpisów, panel, eksport | One |
| Preferencje | notatki starego rdzenia | zamknięta lista, „Zatwierdź”, 180 dni | One |
| Propozycja treningu | własna, `confirm(id)`, `host.accept` | `propozycje.mjs`, `czeslawZatwierdz`; propozycja sprzed alarmu jest nieważna | One |
| Liczby sportowe | lokalny rdzeń; model dodaje tylko pytanie | lokalne; `jednostki.mjs` Cloud II w starszej wersji | One, po aktualizacji kalkulatora |
| Głos | dyktowanie i odczyt w Chrome, Voice Pack lokalnie | poza tym porównaniem (Astra III) | bez zmian |

## Bezpieczeństwo

| | Demonstrator | One 1.4.5 |
|---|---|---|
| Reguły wykrywania | strażnik z tury 2 i ponowna ocena starym rdzeniem | `alarmy.mjs`, `kryzys.mjs`, literówki z 1.4.5 |
| Poziomy | jeden: pełna blokada | siedem rodzajów spraw, blokada albo ostrożność |
| Dolegliwość bez nagłego objawu („boli mnie kolano”) | pełna, trwała blokada | ostrożność: plan z ostrzeżeniem |
| Zamknięcie alarmu | niemożliwe | przycisk z powodem i numerem sprawy; wygasa po 30 dniach |
| Usunięcie rozmowy | blokada zostaje | alarm zostaje; da się go usunąć drugim potwierdzeniem |
| Alarm z drugiego urządzenia | nie dotyczy (jeden proces) | numer sprawy chroni przed zamknięciem nowszego alarmu starym potwierdzeniem |
| Nieczytelny magazyn | `safety` inne niż `clear` blokuje | stan `nieznany` blokuje |
| Drugi czytelnik | `host.secondReader`, wywoływany synchronicznie | brak punktu zaczepienia |
| Wynik na zestawach D i E | 35 i 38 groźnych pominięć | 49 i 47 groźnych pominięć |

Uwaga do ostatniego wiersza: demonstrator ma mniej pominięć, bo blokuje przy każdym sygnale zdrowotnym, a nie dlatego, że lepiej rozumie zdania. Szczegóły w `README.md`, sekcja „Zgodność ochrony”.

## Wada znaleziona w demonstratorze

`host.secondReader` był wywoływany bez oczekiwania na wynik. Sieciowy czytelnik zwraca obietnicę, więc stan nigdy nie byłby równy `clear` i **każda wypowiedź zakładałaby trwałą blokadę**. W próbach tego nie było widać, bo atrapy odpowiadały od razu. Poprawione w tej dostawie: wynik jest oczekiwany, a jawna awaria odczytu (`unavailable`) zostawia turę bez modelu i bez trwałej blokady. Wyjątek i nieznany stan blokują jak wcześniej.

## Co zmieniłem w demonstratorze

- Stoi teraz na gałęzi `claude-cloud/your-running-companion` i na obecnym silniku laboratorium: 22 z 22 prób. Ochrona z tur 3 do 8 działa w nim bez zmian w jego kodzie.
- Asynchroniczny drugi czytelnik i most `reader.mjs` do kontraktu `wieslaw-drugi-czytelnik-v1`.
- Gałęzi `claude-cloud/lets-talk` nie ruszałem.

Czego nie zmieniłem: demonstrator dalej ma własną pętlę tury i trwałą, niezdejmowalną blokadę. Jest narzędziem do prób Astry Lokalnej, nie kandydatem do One.
