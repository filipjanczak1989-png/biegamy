# Werdykt A: BiegaMy One 1.4.7

Stan na 1 stycznia 2027. Przygotował Klaudiusz I jako autor. **To karta do niezależnego odbioru, a nie werdykt.** Wystawia go Janusz, po próbach Wicedyrektora i odbiorze osobistym Filipa i Kasi. Wiesława ocenia osobna karta: `WERDYKT-WIESLAW-1.4.7.md`.

## Co podlega odbiorowi

Ustawienie domyślne: Wiesław jest **wyłączony**. Nie trzeba niczego przełączać. Serwer uruchomiony bez żadnego dodatkowego pola nie ładuje jego silnika, nie zna jego poleceń (odpowiedź 503) i nie wspomina o nim na ekranach. Włącza go tylko `"wieslaw": true` w konfiguracji albo `BM_WIESLAW=1` na własnym komputerze, a wtedy jest to już inny produkt i inny odbiór.

## Co działa bez Wiesława, modelu, mikrofonu, czytnika, kluczy i zgód na AI

| Obszar | Gdzie | Dowód |
|---|---|---|
| Dziennik, plan, kalendarz, starty, statystyki, wiadomości | bez zmian | cały zestaw testów z wyłączonym Wiesławem, przegląd ekranów w Chrome |
| Warsztat trenera, zespół, przegląd poranny, studio | bez zmian | jak wyżej |
| Ćwiczenia mobilności i trening wizyty | opis, licznik i potwierdzenia, bez postaci i głosu | jak wyżej |
| Zgłoszenie problemu zdrowotnego | „Ból i dyskomfort” (opis, trener) oraz „Pomoc i bezpieczeństwo” (cztery gotowe zdania) | `niezalezne-one`, próba `niezalezne` |
| Dostęp do trwającego ostrzeżenia | „Dzisiaj”, plan i kalendarz mówią, że treningi stoją, i prowadzą do „Pomoc i bezpieczeństwo” | próba `niezalezne` |
| Świadome zamknięcie właściwej sprawy | dwa kroki: pełne zdanie i potwierdzenie. Numer sprawy musi się zgadzać. Każda sprawa osobno | `niezalezne-one` |
| Niepewny stan ochrony | osobne zdania: serwer przerwał pracę, nie da się sprawdzić, zapis niepotwierdzony, plan po kopii niepewny | `niezalezne-one`, `ochrona-trwala`, `swiadek-planow` |
| Eksport na zegarek | stoi od chwili zgłoszenia, także po restarcie | `niezalezne-one`, `wstrzymanie` |
| Pilna pomoc | 112, 800 70 2222, 116 111 stoją na ekranie, zanim odezwie się serwer, i na stronie bez internetu | `niezalezne-one`, próba `niezalezne` |

## Zgłoszenie bez rozpoznawania

One nie czyta i nie interpretuje zdań o zdrowiu. Osoba wybiera jedno z czterech gotowych zdań i to ono wstrzymuje treningi według zasad, które w One już były. Dlatego J17-01, czyli źle zrozumiany opis objawu, nie ma tu miejsca: nie ma mechanizmu, który mógłby źle zrozumieć.

Z tego samego powodu nie przeniosłem do One reguł Cloud III rozpoznających objawy w notatce do treningu (`1693fa0b`, punkt 1). To te same reguły, które na niewidzianych zdaniach pomijają 36 ze 120 zagrożeń. W podstawowym One dałyby fałszywy spokój i przeniosłyby do niego blokadę J17-01.

## Alarm w trudnych chwilach

| Zdarzenie | Wynik |
|---|---|
| wyłączenie Wiesława w trakcie alarmu | alarm trwa, osoba wyjaśnia go sama |
| restart serwera | bez zmian |
| drugi telefon | widzi wstrzymanie i może je wyjaśnić |
| starsza kopia bazy klubu | sprawa wraca ze świadka poza bazą |
| 30 dni bez wyjaśnienia | informacja znika i plan wraca sam. Wariant z potwierdzeniem jest gotowy i wyłączony, czeka na decyzję (XXXVIII-01). Wysyłka na zegarek i tak czeka, aż osoba przejrzy listę |
| aktualizacja 1.4.6 → 1.4.7 z trwającym alarmem | trwa i daje się wyjaśnić |
| powrót 1.4.7 → 1.4.6 | trwający alarm trwa, zamknięty nie wraca |
| serwer nie odpowiada w chwili zgłoszenia | pamięta je to urządzenie, nad ekranem stoi ostrzeżenie z numerem 112, a po powrocie serwera oddaje samo |

## Awaria Wiesława, gdy ktoś go włączy

Silnik, który nie wstaje, rzuca wyjątki, nie odpowiada nigdy albo ma zepsute tabele, nie zatrzymuje żadnego polecenia One. Brak modelu i wyczerpany budżet niczego nie zmieniają, bo One z modelu nie korzysta. Granica: Wiesław działa w tym samym procesie, więc kod, który zająłby procesor w pętli, zatrzymałby także One. Przy wyłączonym Wiesławie to nie grozi. Osobny proces to warunek z karty B.

## Zestaw testów bez Wiesława

Cały zestaw na `0106a71b` z `BM_BEZ_WIESLAWA=1`: 2604 testy, 2283 przeszły, 319 nie, 2 pominięte. Tych 319 pyta Wiesława albo sprawdza jego tabele i ekrany. Prawie wszystkie kończą się odmową 503, dwadzieścia dwa inne przejrzałem po kolei. Żaden nie wskazał usterki podstawowego One. Droga 23 kroków (`convergence-beta23`) od tego przebiegu działa w obu ustawieniach, od założenia konta do jego usunięcia. Ograniczenie: testy alarmu i świadków, które zakładają alarm rozmową, nie mówią nic o One bez Wiesława. Tę drogę sprawdzają `niezalezne-one` i próby `niezalezne`.

## Bramki One

| Bramka | Kto |
|---|---|
| brak otwartego P0 podstawowego One | J17-02, KOP-01 i XXXVII-01 mają PASS Wicedyrektora na `b51dba66`. Na zamrożonym numerze trzeba je powtórzyć |
| pełny zestaw testów z Wiesławem i bez niego, na jednym numerze | autor |
| wszystkie próby w Chrome, Linux i Windows, podłożone usterki, na tym samym numerze | autor |
| aktualizacja i powrót 1.4.6 ↔ 1.4.7 | autor, potem Astra V |
| niezależny odbiór ochrony bez Wiesława | Wicedyrektor, Janusz |
| odbiór na prawdziwych telefonach | Filip i Kasia |

Wyniki dla zamrożonego numeru stoją w `ODBIOR.md` na gałęzi `codex/claudius-master-integration`, bo próby biegną po zamrożeniu.

## Znane ograniczenia, które zostają

1. Formularz „Ból i dyskomfort” sam nie wstrzymuje planu (XXXIV-03, decyzja). Mówi, gdzie to zrobić.
2. One nikogo nie powiadamia o zgłoszeniu, także trenera. Ekran mówi to wprost.
3. Trening wysłany na zegarek przed zgłoszeniem zostaje w kalendarzu Intervals. Osoba widzi listę.
4. „Lekarz pozwolił” przywraca pełny plan od razu (WIE-17), a sprawa wygasa po 30 dniach (WIE-20). Decyzje medyczne.
5. Zgłoszenie z urządzenia wspólnego pamięta tylko otwarta karta.
6. Fizyczne telefony, prawdziwy zegarek i prawdziwy serwer są niesprawdzone. Wszystkie próby na danych zmyślonych.
7. Pozostałe otwarte decyzje: `SPIS-1.4.7.md`.
