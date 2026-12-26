# Studio OS: audyt i parytet

Stan na 25 grudnia 2026, podstawa `11ab4418`. Etap zero operacji „Inteligentna siłownia”. Dokument mówi, co było przed tą operacją, czego brakuje i co z tego dowozi gałąź `codex/studio-os-intelligent-gym`.

## Co działało przed operacją

| Obszar | Stan | Dowód |
|---|---|---|
| Lokalizacje, sale, stanowiska, zmiany, wyposażenie, zgłoszenia | działa | `studio-os-obiekt.test.mjs` |
| Karnety na czas, wejścia i pakiety, zawieszenie, anulowanie | działa | `studio-os-karnety.test.mjs` |
| Zajęcia z cyklem, kolejka, awans, zastępstwo, odwołanie | działa w dzienniku One | jw. |
| Rezerwacja stanowisk co kwadrans, limity, kolizje | działa | jw. |
| Wejście kodem QR na 90 sekund, kiosk, czytnik USB | działa | jw. |
| Centrum właściciela, retencja, CSV | działa, bez pieniędzy | `studio-os-centrum.test.mjs` |
| Dziewięć ról urządzeń, parowanie, stop | działa na symulatorze | `studio-os-urzadzenia.test.mjs` |
| Zajęcia na żywo, wyzwania, liga studiów | działa | `studio-os-zywe.test.mjs` |
| Marka, pakiety funkcji, gotowe zestawy | działa | `studio-os-produkt.test.mjs` |
| Izolacja organizacji i role | działa | `studio-os-dostep.test.mjs`, `izolacja-polecen.test.mjs` |

**Zintegrowane z One:** konta, role i zgody (Genesis), dziennik wizyt, kalendarz osoby, plan treningu, Wiesław (grafik, stanowiska, urządzenia), żywe studio.

**Tylko w laboratorium:** World, Arena, rozmowa z Wiesławem, a teraz także wszystko, co dokłada ta operacja.

## Czego brakowało prawdziwej siłowni

| Brak | Etap | Co powstaje na tej gałęzi |
|---|---|---|
| Rozrachunki klienta: należność, wpłata, zwrot, korekta | III | księga dopisywana, **symulacja** |
| Karnety z godzinami, rodzinne, firmowe, odnawialne, bony, kody | III | tak |
| Karta RFID, NFC, opaska, kod kreskowy | II | rejestr skrótów numerów; czytnik działający jak klawiatura |
| Limit osób, wyjścia, kto jest w środku, praca po awarii sieci | II | tak |
| Zapytania, próby, konwersja, pierwsze 30 dni | XI | tak |
| Mapa sali ze stanami | V | tak |
| Karta maszyny, koszty, gwarancja, dopuszczenie po naprawie | X | tak |
| Pomiary maszyn w jednym miejscu | VI | odczyt i symulacja |
| Raporty finansowe z metodologią | XII | na danych symulowanych |
| Czujniki sali | XIII | odczyt i symulacja |

## Czego brakuje do sprzedaży innym firmom

| Brak | Kto rozstrzyga |
|---|---|
| Polityka prywatności i umowa powierzenia obejmujące nowe dane | prawnik, Dyrektor |
| Regulamin usługi, zasady reklamacji i zwrotów w abonamencie | prawnik |
| Prawdziwe płatności: operator, umowa, rozliczenia | Dyrektor, księgowość |
| Wystawianie faktur i KSeF, kasa fiskalna | księgowość |
| Ceny pakietów i SLA | Dyrektor |
| Skala powyżej jednego serwera na 30 organizacji i 1500 osób | Klaudiusz I |
| Niezależny odbiór bezpieczeństwa | niezależna osoba |

## Co wymaga sprzętu

Bieżnie i rowery z FTMS, pas tętna, Kinect i Smart Mirror, czytniki RFID i NFC, czujniki CO₂. Kod jest sprawdzony na symulatorach i na bajtach ze specyfikacji. **Żadne fizyczne urządzenie nie było podłączone do tej gałęzi.**

## Po operacji

Kolumna „Co powstaje” z pierwszej tabeli jest zrobiona w całości i działa w laboratorium. Opis funkcji i pomiar skali: [STUDIO-OS.md](STUDIO-OS.md). Droga do sprzedaży: [STUDIO-OS-COMMERCIAL-READINESS.md](STUDIO-OS-COMMERCIAL-READINESS.md). Lista dla prawnika, księgowej i specjalisty od maszyn: [STUDIO-OS-BEZPIECZENSTWO.md](STUDIO-OS-BEZPIECZENSTWO.md).

Tabele „Czego brakuje do sprzedaży” i „Co wymaga sprzętu” są nadal aktualne w całości.

## Rynek: co oferują inni

Źródła to publiczne strony i prasa branżowa, w większości materiały producentów. Nie sprawdzałem tych produktów w działaniu.

| Produkt | Co jest jego siłą | Potrzeba rynku, którą potwierdza |
|---|---|---|
| eFitness | sprzedaż w klubie, płatności cykliczne, aplikacja, komunikacja e-mail, SMS i push | klub kupuje najpierw obsługę umów i pieniędzy |
| PerfectGym | sieci klubów, płatności cykliczne, raporty; plany od 129 do 399 € za klub miesięcznie według Capterra | cena za lokalizację jest na tym rynku zrozumiała |
| GYMMANAGER | kluby samoobsługowe czynne całą dobę, umowy, zameldowania, aplikacja | wejście bez recepcji |
| Virtuagym | zarządzanie razem z planami treningu | klient chce planu, a nie tylko karnetu |
| Mindbody | rezerwacje i odkrywanie studiów; od 99 do 699 USD miesięcznie zależnie od źródła | zasięg i marketplace |
| Technogym | maszyny, aplikacja z trenerem AI, CRM na konsolach maszyn, ponad 150 integracji | dane z maszyn i podpowiedź w miejscu treningu |
| EGYM | maszyny siłowe z ustawieniami osoby, plany adaptacyjne, Wellpass | automatyczne wdrożenie nowej osoby |

Źródła: [PerfectGym, cennik](https://www.perfectgym.com/en/pg-pricing), [Capterra o PerfectGym](https://www.capterra.co.uk/reviews/143255/perfect-gym), [GYMMANAGER](https://gymmanager.io/en), [eFitness, aplikacja](https://apps.apple.com/pl/app/efitnessapp/id1054978020?l=pl), [Virtuagym w G2](https://www.g2.com/products/virtuagym/pricing), [Mindbody, koszty według konkurenta](https://www.exercise.com/learn/mindbody-software-cost), [Technogym, ekosystem](https://www.healthandfitness.org/technogym-ai-ecosystem-superior-results-for-users-and-new-opportunities-for-operators/), [Technogym, CRM](https://americanspa.com/technology/technogym-integrates-ai-driven-mywellness-crm-boost-revenue), [EGYM, wdrożenie Genius](https://us.egym.com/en-us/genius-implementation-guide).

### Gdzie oni są dziś lepsi

Prawdziwe płatności, fakturowanie, certyfikowany sprzęt, tysiące działających klubów, aplikacje w sklepach, całodobowe wsparcie. Tego nie da się nadrobić kodem.

### Gdzie BiegaMy może być lepsze

1. **Jedna historia sportowca.** Trening na maszynie, bieg w terenie i zajęcia trafiają do dziennika, który należy do osoby, a nie do klubu.
2. **Plan od prawdziwego trenera na każdej maszynie.** Bez wymiany sprzętu: tablet przy starej bieżni wystarcza.
3. **Prywatność, którą widać.** Klient czyta wszystko, co klub o nim zapisał. Właściciel nie widzi tętna ani planów.
4. **Wspólna zabawa na różnych poziomach.** Arena liczy udział w celu, a nie prędkość.
5. **Wiesław** odpowiada na podstawie faktów z systemu i mówi, czego nie wie.
