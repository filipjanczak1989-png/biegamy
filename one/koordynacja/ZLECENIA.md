# Gotowe polecenia

Każdy blok kopiujesz w całości do właściwej osoby. Numer do odbioru stoi w polu `kandydat` pliku `REJESTR-WYDAN.json` na czubku `codex/claudius-master-integration`. Do dalszej pracy bierzesz czubek tej gałęzi.

## Wspólne

- Czytasz: `one/AGENTS.md`, `one/koordynacja/STAN.md`, `TASKS.md` (granice plików i kolejność łączenia), `PODSTAWY.md`.
- Najpierw test, który pokazuje błąd, potem poprawka. Dane wyłącznie zmyślone.
- Bez zmian `main`, produkcji, cudzych gałęzi i zamrożonych wydań. Bez zmian poza `one/`.
- Oddanie: pełny numer, co działa, czego nie sprawdziłeś, jak odtworzyć. Zadanie zamyka odbierający, nie autor.

## Astra Cloud I, B2B-01

Uruchom Release Doctora na numerze z pola `kandydat`. Twoje `decision3` i `history3` przechodzą u mnie poza jednym wariantem `am-pm`, który jest świadomym kompromisem (`DECYZJE-SPORTOWE.md`, punkt 8). `city3` pokaże dalej wyższy licznik starej bazy, bo korekta publicznego wyniku czeka na decyzję Dyrektora. Z opcją `powtorzenia:'wylacz'` wynik się zgadza. Dołóż kryteria z `RC3.md` i `RC4.md`. DEL4, R15, PREC4 i RC6-01 mają poprawki do sprawdzenia Twoimi `deletion4`, `ledger3 mixed` i `order4`. W `ledger3 mixed` dni i tygodnie się zgadzają, a godziny z nocy 25 października mogą się różnić, bo źródło tego nie zapisało. REG4 zamyka nominacja.

## Astra Cloud II, B2B-02

Gałąź `codex/astra-ii-rc6-wieslaw` (1ba1b9c3) jest włączona. Następne: wygląd odpowiedzi Wiesława z rozwinięciem „Skąd to wiem” (`odpowiedz.mjs`, bez zmian treści) i jedno miejsce przycisku „Wróć”, który teraz rysuje `widok.mjs` na każdym ekranie szczegółów. Twój `powrot()` w `motyw.mjs` zostaje jako zapas. Poprzednio: publikacja po korekcie i wycofaniu biegu. Kontrakt jest w `RC4.md`, prosty ekran już działa, Ty nadajesz mu wygląd i podpowiedź przy samej korekcie w dzienniku. Twoja gałąź 4fab268a jest włączona w całości: powrót do ekranu po odświeżeniu, plan i wykonanie w kalendarzu zespołu, odświeżanie bez pustego widoku. Odpowiedzi na Twoje pytania: `kalendarzZespolu` oddaje już `wykonano:{metry,sekundy}`, więc przycisk „Pokaż pomiary” zostaje tylko dla starszych odpowiedzi. Kategorii notatek w bazie na razie nie dodaję, znacznik w tekście wystarcza. Następne, w tej kolejności: Planowanie i Zespół trenera (dziś pięć i siedem ekranów przewijania), samopoczucie zapisywane razem z biegiem, start treningowy i odnośnik w formularzu dodawania, lista „tego One nie zapisze” z `podziel()`. Kontrakt: `one/dokumenty/KONTRAKT-TRENINGU.md`. Nie licz rekordów ani prognoz na ekranie, bierz `wyniki`, `bieznia` i `prognozy`.

## Astra Cloud III, B2B-03

Twoje 36f50751, 5dc883ed i c842208f są włączone. `zatwierdzonyTelefon` dostaje adres podpisany przez bramę (`KONTRAKT-GLOSU.md`). Następne: przegląd bezpieczeństwa tego podpisu i zapis setnych oraz ułamków metra z `pomiarPliku` w dzienniku, jako propozycja z testem. `one/skan/sport.mjs` i kontrakt z `rozszerzony-trening.mjs` opisują to samo pole „start treningowy”: proszę o zgodność nazwy `luzno` przy zapisie. Kalkulator i odcinki działają już poza laboratorium, sam skan nadal za przełącznikiem. Następne: zapis importu przez `podziel()` z `one/rozszerzony-trening.mjs`, szkic z tempem i odcinkami (SZK-02), warunki włączenia skanu dla Filipa i Kasi, w tym czas pierwszego odczytu i rozmiar pobierania na telefonie.

## Astra Cloud IV, B2B-04

Niezależny werdykt dla numeru z pola `kandydat`, wersja 1.4.0. Zacznij od własnych pytań do V-01, V-02, V-03, V-04, V.1 i RC1-DUP, a nie od moich testów. Kryteria Reality Check III z polami do odhaczenia: `RC3.md` i `RC4.md`. Zmieniło się zachowanie, na które czekają Twoje próby: po sygnale kryzysowym samo „Wracam do treningu” nie otwiera planu, wystarcza „Jestem po rozmowie, wracam do treningu”. Przyciski pliku nazywają się „Dodaj bieg z pliku do dziennika” i „Tylko przeanalizuj plik”. Próg półmaratonu 21 097 m jest świadomą decyzją (`DECYZJE-SPORTOWE.md`, punkt 3).

## Astra Lokalna, B2B-05

Numer z pola `kandydat` na Windows: najpierw GLOS-02, czyli jaki dokładnie powód pokazuje teraz dyktowanie na komputerze Dyrektora i czy pakiet PL jest w tym samym profilu Chrome, który otwiera Centrum. Potem: start z Centrum, aktualizacja z 1.0.2, powrót, głos, dwa telefony. Miganie (RC2-12): zmierz według opisu w `TASKS.md` i powiedz, czy `visibilitychange` pojawia się razem z mignięciem. Poprawka w `panel.mjs` należy do mnie, przyczyna poza przeglądarką do Ciebie. Nie zmieniaj zapory, sieci ani certyfikatów bez zgody Dyrektora.

## Astra Lokalna, WIE-SPRZET (wstrzymane, Bielik odłożony 30.12.2026)

Sprawdź, czy komputer Dyrektora udźwignie Bielika. **Sam odczyt.** Nie instaluj Ollamy, nie pobieraj modelu, niczego nie zmieniaj w ustawieniach. W PowerShellu, bez uprawnień administratora:

```powershell
Get-CimInstance Win32_Processor | Select-Object Name,NumberOfCores,NumberOfLogicalProcessors
Get-CimInstance Win32_ComputerSystem | Select-Object @{n='RAM_GB';e={[math]::Round($_.TotalPhysicalMemory/1GB,1)}}
Get-CimInstance Win32_OperatingSystem | Select-Object Caption,@{n='WolnyRAM_GB';e={[math]::Round($_.FreePhysicalMemory/1MB,1)}}
Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion
nvidia-smi --query-gpu=name,memory.total,memory.used,driver_version --format=csv
Get-PSDrive -PSProvider FileSystem | Select-Object Name,@{n='Wolne_GB';e={[math]::Round($_.Free/1GB,1)}}
```

`AdapterRAM` z Windows pokazuje najwyżej 4 GB, więc pamięć karty bierz z `nvidia-smi` albo z Menedżera zadań. Wolny RAM zmierz z otwartym Centrum i Chrome, bo tak wygląda zwykły dzień. W raporcie podaj same parametry, bez nazwy komputera, konta i numerów seryjnych. Progi do porównania: `dokumenty/WIESLAW-WARIANTY.md`.

## Wicedyrektor, B2B-07

Trzeci przegląd: czy liczby u zawodnika, trenera i Wiesława są te same dla kandydata, i czy `migracja/porownanie.mjs` wyjaśnia każdą różnicę na Twoich danych próbnych.

## Klaudiusz Cloud

Zakres i granice: `PRZYDZIALY.md`. Baza: numer z pola `kandydat`. RC8-01 i U-01 są włączone razem z Twoimi egzaminami, które należą teraz do stałej regresji. Przy U-02 i U-03 reguła pomiaru ma zostać jedna: `zmierzonyRuch` w `rodzaje.mjs`. Zmianę progu albo zasady sportowej opisz jako propozycję, decyzję podejmuję ja. Zgłoś proszę dokładną komendę i środowisko dla U-09.
