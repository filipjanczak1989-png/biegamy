# Wiele studiów, klubów i trenerów: architektura wdrożeniowa

Stan na 25.12.2026. Beta to najwyżej 20 osób i ten dokument jej nie zmienia. Opisuje, co One już umie dla wielu organizacji, ile ich zmieści i co trzeba zrobić, zanim wejdą obce. Niczego nie kupiłem, nie wdrożyłem i nie założyłem.

## W skrócie

- **Jedna instalacja obsługuje wiele organizacji już dziś.** Kto biega u trenera i ćwiczy w studiu, ma jedno konto, jedną nazwę i jeden kalendarz. Dziennik treningów i plan są osobne w każdej organizacji, bo trener widzi tylko swoją (zadanie 6).
- **Granica sprzed zadań 1 i 2: 30 organizacji i 1500 osób na serwerze z dwoma rdzeniami.** Po nich 20 klubów po 1000 klientów działa płynnie na czterech rdzeniach (`dokumenty/STUDIO-OS.md`, „Skala”). Na dwóch rdzeniach nikt tego nie powtórzył.
- **Dziennik wizyt i odświeżanie ról nie rosną już z liczbą ludzi na serwerze.** Rośnie pamięć i czas startu: 100 tysięcy osób to 3,4 GB i pół minuty.
- **Serwera nie dzielimy na organizacje**, dopóki pomiar tego nie wymusi. Podział rozbiłby jedno konto i jeden kalendarz.

## Co ile kosztuje

`node one/hosting/pomiar-organizacji.mjs`, prawdziwy serwer One, 50 osób w każdej organizacji, pół roku cotygodniowych zajęć. Wyniki w `POMIAR-ORGANIZACJI.json`.

| Organizacje i osoby | Odczyt kalendarza | Zapis na zajęcia | Czekanie po zmianie roli albo zgody gdziekolwiek | Kopia zatrzymuje serwer | Pamięć |
|---|---|---|---|---|---|
| 1 i 50 | 15 ms | 7 ms | 27 ms | 0,1 s | 181 MB |
| 10 i 500 | 15 ms | 27 ms | 90 ms | 0,3 s | 245 MB |
| 30 i 1500 | 14 ms | 65 ms | 0,25 s | 0,6 s | 367 MB |
| 100 i 5000 | 15 ms | 157 ms | 0,7 s | 1,8 s | 531 MB |

One to jeden proces, więc czas zapisu i czekania dotyczy wtedy wszystkich naraz. Mocniejszy serwer pomoże tylko o tyle, o ile szybszy jest jeden rdzeń.

Kluby z tysiącem klientów, maszynami i raportami mierzy `hosting/pomiar-studia.mjs`. Po zadaniach 1 i 2 dwadzieścia takich klubów działa płynnie (`dokumenty/STUDIO-OS.md`, „Skala”).

Pomiar znalazł brak indeksu: przy każdym żądaniu baza czytała członkostwa wszystkich ludzi na serwerze. Po poprawce czekanie przy 100 organizacjach spadło z 1,8 do 0,7 s.

## Kto jak wchodzi

| Klient | Jak stoi w One | Zrobione | Niezrobione |
|---|---|---|---|
| Niezależny trener | organizacja „trener”, pakiet Coach Pro | zakłada ją sam i zaprasza zawodników | — |
| Klub | organizacja „klub” | role, trenerzy, społeczność, wyzwania | — |
| Studio | organizacja „studio” i Studio OS | karnety, recepcja, zajęcia, urządzenia, marka i logo | powiadomienia, płatności i faktury |
| Sieć studiów | jedna organizacja z wieloma lokalizacjami | personel widzi tylko swoje lokalizacje | jeden raport dla kilku osobnych organizacji. Między nimi działa dziś tylko liga |
| Klient pod własną domeną | ta sama instalacja, drugi adres | nic | adres w Caddy, w ustawieniach logowania i w odsyłaczach, osobna nazwa i ikona aplikacji na telefonie |
| Klient, który chce osobnych danych | osobna instalacja z tego samego wydania | instalator stawia dwa środowiska na jednym serwerze | dowolna liczba środowisk i wspólna lista instalacji. Osoba ma tam osobny profil One, choć loguje się tym samym kontem |

## Etapy

| Etap | Kiedy | Co trzeba |
|---|---|---|
| **A. Jedna instalacja** | do 30 organizacji i 1500 osób | nic ponad to wydanie i listę „Zanim wejdą obce organizacje” |
| **B. Ta sama instalacja, tańszy zapis** | przed 100 organizacjami | zadania 1 i 2, zrobione na gałęzi Studio OS, przed odbiorem |
| **C. Osobna instalacja dla dużego klienta** | gdy umowa wymaga osobnych danych | zadanie 3. Ten klient ma wtedy własny serwer, kopie i aktualizacje |
| **D. Podział według zadań, nie według organizacji** | gdy etap B przestanie wystarczać | konto, zgody i dziennik osoby zostają w jednym miejscu, a Studio OS przechodzi do osobnych procesów. Kalendarz osoby już dziś pyta moduły, a niczego sam nie przechowuje (`kalendarz-osoby.mjs`), więc ten podział go nie zmieni |

Przejścia na inną bazę danych dziś nie zalecam. Kosztowałoby więcej niż zadania 1 i 2, a usunęłoby te same dwa ograniczenia.

## Zadania

1. **Dziennik wizyt jako tabela dopisywana. Zrobione na `codex/studio-os-intelligent-gym`, czeka na odbiór.** Właściciel dziennika One: lokalna Astra, z zespołem Studio OS.
   - Dziś każdy zapis na zajęcia zapisuje od nowa wizyty wszystkich organizacji. Przy 100 to około 35 MB na jedno kliknięcie.
   - Kontrakt: `seria-sqlite.mjs` dostaje tabelę `wizyty(nr, org, wpis)`, zapis dopisuje wiersz w tej samej transakcji co migawkę profili, a odtworzenie czyta wiersze po kolei. Treść i kolejność wpisów bez zmian. Usunięcie konta zamienia numer osoby w wierszach, tak jak dziś w migawce.
   - Numer budowy bazy rośnie, więc powrót do starszego wydania zapyta o zgodę.
   - Odbiór: przy 100 organizacjach zapis trwa najwyżej dwa razy tyle co przy jednej, a po restarcie stan jest identyczny.
2. **Odświeżanie tylko zmienionych organizacji. Zrobione na `codex/studio-os-intelligent-gym`, czeka na odbiór.** Klaudiusz I, Genesis.
   - Dziś zmiana roli, zgody albo nazwy konta przelicza ludzi ze wszystkich organizacji.
   - Kontrakt: dziennik Genesis mówi, których organizacji dotyczą nowe zdarzenia. Zdarzenie bez organizacji dotyczy wszystkich, w których osoba ma rolę. Gdy nie da się tego ustalić, przeliczamy wszystko.
   - Odbiór: wszystkie próby cofniętej zgody i odebranej roli bez zmian, a czekanie przy 100 organizacjach poniżej 0,1 s.
3. **Osobna instalacja klienta.** Klaudiusz I, hosting. Dowolna liczba nazwanych środowisk zamiast dwóch, każde z własnymi portami, kluczem kopii i drugą lokalizacją.
4. **Eksport i odtworzenie jednej organizacji.** Klaudiusz I. Dziś kopia obejmuje całą instalację, więc nie da się cofnąć jednego klubu bez cofania pozostałych ani przenieść klienta do osobnej instalacji. To warunek etapu C dla kogoś, kto już pracuje w One.
5. **Limit osób w pakiecie.** Klaudiusz I. Pakiet ma liczbę zawodników i trenerów, ale przyjęcie zaproszenia jej nie sprawdza. Pilnowane są tylko lokalizacje i urządzenia. Najpierw decyzja Filipa, co widzi klub po przekroczeniu.

6. **Jeden dziennik osoby w kilku organizacjach.** Decyzja Filipa, potem lokalna Astra i Klaudiusz I.
   - Dziś bieg zapisany w klubie nie istnieje w studiu i odwrotnie. Forma, kilometry i odznaki liczą się w każdej organizacji osobno, a zegarek łączy się z jedną.
   - Propozycja: bieg należy do osoby, a organizacja widzi go tylko za jej zgodą, tak jak dziś trener. Kalendarz już tak działa: osoba widzi całość, a żadna organizacja nie dowiaduje się o drugiej.
   - W Becie nie ma to znaczenia, dopóki działa w niej jedna organizacja.

## Zanim wejdą obce organizacje

| Co | Kto | Stan |
|---|---|---|
| Umowa powierzenia danych: studio i klub decydują o danych swoich klientów, a BiegaMy je przechowuje | Filip i prawnik | pytania w `convergence/DO-KONSULTACJI-PRAWNEJ.md`, część 10 |
| Koniec współpracy: co dostaje organizacja, a co zostaje u zawodnika | Filip i prawnik | zawodnik zachowuje swoją historię. Zamknięcie organizacji działa, eksport dla niej nie istnieje |
| Druga osoba, która umie obsłużyć serwer | Filip | brak |
| Wsparcie i godziny | Filip | nieustalone |
| Regulamin dla firm i cennik | Filip i prawnik | brak. One nie nalicza i nie fakturuje |
| Zadania 1 i 2 | jak wyżej | zrobione, przed odbiorem |
| Zadania 5 i 6 | jak wyżej | do zrobienia |
| Próba pod obciążeniem na docelowym serwerze | Klaudiusz I | po zakupie serwera |

## Co chroni organizacje przed sobą

- Organizację daje sesja, nigdy treść żądania. Bramki sprawdzają każde polecenie dla każdej roli i dla obcego studia: `izolacja-polecen`, `uprawnienia-polecen`, `studio-os-dostep`.
- Operator platformy widzi organizacje, pakiety i zużycie, a nie nazwiska.
- Liga między studiami pokazuje wynik dopiero od pięciu osób.
- Moduł można wyłączyć na całym serwerze (`wylaczone`), a funkcje studia osobno dla każdej organizacji.

**Niesprawdzone:** prawdziwy serwer, zdjęcia i lata historii w bazie, ruch wieczornych godzin szczytu z wielu studiów naraz.
