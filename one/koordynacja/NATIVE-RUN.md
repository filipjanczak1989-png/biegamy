# Operation Native Run: The First Kilometer

Projekt laboratoryjny zatwierdzony przez Dyrektora 29.12.2026. Prowadzi i integruje Klaudiusz I. Nie dotyka wydania 1.4.0, `main` ani produkcji.

**Obecny stan: ostatnia sekcja.** Działanie przy wygaszonym ekranie na prawdziwym telefonie nie jest potwierdzone. Nikt tego nie ogłasza bez protokołu z urządzenia.

## Gdzie co jest

| Co | Gdzie |
|---|---|
| Gałąź integracyjna, pisze tylko Klaudiusz I | `codex/native-run-integration` |
| Zamrożone bazy | `wydanie/native-run-baza-1` (`120ad29b`), `wydanie/native-run-baza-2` |
| Kod projektu | `native-run/`, osobno od `one/` |
| Kontrakt | `native-run/kontrakt/native-run-v1.md` |
| Wektory i porównanie silnika | `native-run/kontrakt/wektory.mjs`, `sprawdz.mjs` |

Projekt powstał z rewizji roboczej One `af93a631`, która zawiera dogrywkę ESC `af880a7a`. Bramka `one/inwentaryzacja.test.mjs` pilnuje, żeby linia One zmieniała tylko `one/`. Na tej gałęzi zgłosi katalog `native-run/` i tak ma być: to przypomnienie, że tych plików nie wolno wciągnąć do One bez decyzji.

## Architektura

```mermaid
flowchart TD
  C[Człowiek] -->|start, pauza, koniec| E[Ekran: WebView One]
  C -->|Zakończ| P[Powiadomienie]
  E -->|most-1, zamknięta lista| U
  P --> U
  subgraph Proces aplikacji, działa bez ekranu i internetu
    U[Usługa pierwszoplanowa] -->|odczyt GPS, takt, decyzja| D[(Dziennik, tylko dopisywanie)]
    D --> S[Silnik: czysta funkcja]
    S -->|stan| U
    S -->|kod komunikatu| G[Głos telefonu offline]
  end
  U -->|stan| E
  D -->|po zakończeniu i zgodzie, bez trasy| Y[Synchronizacja z One]
  Y --> W[Dziennik One, analiza, Wiesław]
```

Najważniejsze decyzje:

1. **Silnik w czystym Kotlinie, nie w WebView.** Dawny prototyp (`czeslaw-next`) liczył bieg w ukrytym WebView wewnątrz usługi. Jego własny opis nazywa to ryzykiem: system może zatrzymać renderer. Zasada tej operacji mówi, że trening nie może od WebView zależeć, więc ta część odpada.
2. **Dziennik zdarzeń zamiast zapisu stanu.** Prototyp zapisywał sumy co 10 sekund w ustawieniach aplikacji. Dziennik da się policzyć od nowa po poprawce silnika i sprawdzić niezależnie.
3. **Jeden silnik produktu, niezależny wzorzec w JavaScript.** Klaudiusz Cloud pisze wzorzec z definicji, tak jak kalkulator w Every Second Counts. Oba muszą zgadzać się z wektorami policzonymi na kartce.
4. **Przerwa w działaniu jest jawna.** Po zabiciu procesu człowiek decyduje: wznów, zakończ i zapisz albo usuń. Android nie pozwala uruchomić pomiaru lokalizacji z tła, więc nie obiecujemy, że bieg sam ruszy dalej.
5. **Trasa zostaje na telefonie**, dopóki nie ma osobnej zgody.

### Capacitor

Nie teraz. Nasza usługa, zapis i silnik muszą być natywne w obu wariantach, bo zwykły Capacitor też nie ma działającego WebView w tle. Dostalibyśmy gotowy most i wspólny projekt dla iOS, a zapłacilibyśmy przebudową hosta, który już mamy: z zamkniętą listą zasobów, własną polityką treści i bez internetu. Wracamy do tematu przy iOS, jeśli most `most-1` okaże się drogi w utrzymaniu na dwóch systemach. Kontrakt mostu nie zależy od tego wyboru.

## Co bierzemy ze starego kodu

Źródło: `1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c`, `czeslaw-next/`. Kotlin z tego katalogu nigdy nie był skompilowany, mówi o tym jego README.

| Plik | Decyzja | Powód |
|---|---|---|
| `run/bieg.mjs` | wzór zachowań, nie kod | gubi dystans po utracie GPS, powtarza ostrzeżenia, kończy trening razem z planem |
| `android/most.mjs` | odrzucony | komunikat tylko o za szybkim tempie, stan w WebView |
| `android/wznowienie.mjs` | pomysł surowej walidacji przeniesiony do kontraktu | zapis sum zastąpił dziennik |
| `Pomiar.kt` | kolejność startu, powiadomienie z „Stop”, odrzucanie starych i udawanych odczytów | silnik w WebView i `SharedPreferences` odpadają |
| `Pas.kt` | do użycia w etapie D po przeglądzie | dobra obsługa zerwania, tylko sparowane urządzenia |
| `one/android` (host 0.11-local) | baza hosta, skopiowana pod osobnym identyfikatorem aplikacji | nie zastąpi dotychczasowej aplikacji próbnej |

## Przydziały

Każdy pracuje na własnej gałęzi z zamrożonej bazy i zmienia tylko swój katalog. Zmiana cudzego pliku to propozycja w `PROPOZYCJE.md`, a nie commit.

| Zadanie | Kto | Wolno zmieniać | Zaczyna od | Gałąź |
|---|---|---|---|---|
| NR-00 | Klaudiusz I | kontrakt, integracja, `native-run/kontrakt/`, pliki budowy, workflow | | `codex/native-run-integration` |
| NR-01 | Klaudiusz Cloud | `native-run/wzorzec/` od razu, `native-run/android/silnik/` od bazy 2 | baza 1 | `claude-cloud/native-run-matematyka` |
| NR-02 | Astra Cloud I | `native-run/dane/` | baza 1 | `astra-cloud-i/native-run-dane` |
| NR-03 | Astra Cloud II | `native-run/ekran/` | baza 1 | `astra-cloud-ii/native-run-ekran` |
| NR-04 | Astra Cloud III | `native-run/android/app/`, `native-run/android/dziennik/` | baza 2 | `astra-cloud-iii/native-run-usluga` |
| NR-05 | Astra Cloud IV, Janusz | `native-run/odbior/` | baza 1, werdykt dla nominowanej bazy | `codex/janusz-native-run` |
| NR-06 | Astra Lokalna | `native-run/stanowisko/` | baza 1, urządzenie po zgodzie | `codex/local-native-run` |
| NR-07 | Wicedyrektor | `native-run/audyt/` albo raport | dowolna baza | |

### Co kto dostarcza

- **NR-01.** Wzorzec w JavaScript napisany z kontraktu, bez zaglądania do Kotlina, uruchamiany przez `sprawdz.mjs`. Potem: czas ruchu i postoje, lepszy filtr GPS z dowodem na nagraniach albo wektorach, dokładność dystansu na zakrętach, przejścia między odcinkami. Nowe wektory z wynikiem policzonym ręcznie.
- **NR-02.** Model awarii dziennika: ucięcie w każdym bajcie, pełny dysk, podwójny zapis, dwa procesy, zmiana godziny, restart. Kontrakt synchronizacji z atrapą serwera: powtórzenie, utrata odpowiedzi, wycofanie przed i po wysłaniu, zmiana konta. Kontrola, że trasa i właściciel nie wychodzą do logów.
- **NR-03.** Ekran aktywnego treningu na danych `stan` z kontraktu: duże liczby, pauza i koniec obsługiwane w biegu, brak sygnału, dystans szacowany, przerwa, zatrzymanie z potwierdzeniem. Działa na atrapie mostu w przeglądarce. Wraca do aktywnej sesji po ponownym otwarciu.
- **NR-04.** Usługa i dziennik w Kotlinie: uprawnienia, cykl życia, blokada procesora, fokus dźwięku, polski głos offline, zachowanie przy zabiciu procesu. Bluetooth dopiero w etapie D.
- **NR-05.** Scenariusze awarii i niezależny werdykt. Nie poprawia kodu.
- **NR-06.** Stanowisko: Java 17, Android SDK 35, `adb`. Najpierw sam spis tego, co jest na komputerze. Instalacja narzędzi i podłączenie telefonu po zgodzie Dyrektora.
- **NR-07.** Audyt matematyki i architektury, egzamin z niespodzianką.

## Zależności i kolejność integracji

| Krok | Wchodzi | Wymaga | Blokuje |
|---|---|---|---|
| 1 | baza 1: kontrakt, wektory, przydziały | | wszystko |
| 2 | baza 2: szkielet Androida, silnik, dziennik, budowa APK | 1 | NR-04, część NR-01 |
| 3 | dziennik i usługa NR-04 | 2 i wynik NR-02 | próby na urządzeniu |
| 4 | wzorzec i poprawki matematyki NR-01 | 1 dla wzorca, 2 dla Kotlina | nominacja |
| 5 | ekran NR-03 | 1 na atrapie, 3 na telefonie | etap B |
| 6 | synchronizacja z One | NR-02, zgoda Dyrektora | etap B |
| 7 | nominacja bazy i odbiór NR-05, NR-06 | 3, 4 | etap A na urządzeniu |

## Kryteria odbioru

**Etap A, spacer z telefonem w kieszeni.** Na fizycznym telefonie, ekran wygaszony, tryb samolotowy z włączoną lokalizacją, 30 minut:

1. Sesja trwa do końca, a powiadomienie jest widoczne.
2. Czas zgadza się ze stoperem co do 2 sekund.
3. Dystans różni się od zmierzonej trasy o nie więcej niż 3%. Trasa jest zmierzona niezależnie, na przykład okrążeniami bieżni.
4. Najdłuższa luka między odczytami jest podana w raporcie. Luka ponad 15 sekund ma w stanie swój ślad.
5. Zamknięcie ekranu aplikacji i wyrzucenie jej z listy ostatnich nie kończy pomiaru albo zostawia sesję do odzyskania z jawną przerwą.
6. Po wymuszonym zatrzymaniu utrwalona część wraca, strata ma najwyżej 5 sekund.
7. Zużycie baterii jest zapisane.

Emulator potwierdza kod i cykl życia. Nie zastępuje żadnego z tych punktów.

**Etap B:** komunikaty kilometrowe w słuchawkach i z głośnika, pauza, zapis do One dokładnie raz, wycofanie.
**Etap C:** interwały zmieniają się bez dotykania telefonu, ostrzeżenia o tempie zgodne z kontraktem, odliczanie przed zmianą.

## Uprawnienia i zgody, których dziś nie ma

- instalacja narzędzi Androida na komputerze Dyrektora i podłączenie telefonu,
- pomiar na prawdziwej trasie i zapis czyjejkolwiek lokalizacji,
- zapis tras w One i tekst zgody dla zawodnika,
- podpis wydania i Google Play.

## Stan

| | Baza 1 | Baza 2 |
|---|---|---|
| KOD GOTOWY | kontrakt, wektory, narzędzie porównania | silnik, dziennik, usługa GPS, głos offline, host z mostem, budowa APK |
| LABORATORIUM PASS | testy kontraktu 6/6 | silnik 16/16 wektorów, dziennik 8/8, emulator Androida 14: 20/20 na `c5d6dfa3` |
| APK ZBUDOWANE | nie | tak, na GitHubie, wersja 0.1-lab z podpisem próbnym |
| URZĄDZENIE FIZYCZNE PASS | nie | **nie, brak prób** |
| GOTOWOŚĆ DO CODZIENNEGO UŻYTKOWANIA | nie | **nie** |

### Emulator, co sprawdza `native-run/android/emulator/proba.mjs`

Emulator dostaje sztuczny GPS: ruch po prostej z prędkością 3 m/s. Ekran zgaszony, tryb samolotowy, brak ładowarki i wymuszone głębokie uśpienie systemu przez 3 minuty. Potem proces zabity sygnałem, bez ostrzeżenia.

| Sprawdzenie | Wynik |
|---|---|
| Pomiar nie rusza bez pytania i odpowiedzi człowieka | tak |
| Dziennik przy zgaszonym ekranie | najdłuższa dziura 1,6 s |
| Odczyty GPS przy zgaszonym ekranie | 145 w 3 minuty, najdłuższa luka 1,8 s |
| Strata po zabiciu procesu | 0,9 s |
| Dystans wobec drogi między odczytami | 678 m wobec 678 m |
| Czekanie na pierwszy odczyt | 3,9 s po starcie i 3,8 s po wznowieniu. Razem z końcówką przepadło 40 z 718 m |
| Po zabiciu: pomiar nie wraca sam, telefon o tym mówi | tak |
| Wznowienie z jawną przerwą, zakończenie, brak blokady procesora po końcu | tak |
| Logi bez współrzędnych i identyfikatorów | tak |

Droga do tego wyniku nie była prosta i zostaje w historii: pierwsze dwa przebiegi padły, bo aplikacja zamykała się przy starcie, a trzeci miał 18 na 19, bo mierzył dystans razem z czekaniem na GPS. To czekanie jest teraz osobną liczbą i ustaleniem NRU-01, a nie poprawionym progiem.

**Czego to nie dowodzi:** prawdziwego odbiornika GPS w kieszeni, baterii, nakładek producentów, które zamykają aplikacje, głosu w słuchawkach i chodzenia przez 30 minut.

### Ustalenia z budowy, do wzięcia

| Nr | Co | Kto |
|---|---|---|
| NRU-01 | Zegar rusza od razu, a pierwszy odczyt GPS przychodzi po kilku sekundach. Ta droga przepada i zaniża dystans. Trzeba szukać sygnału przed startem i powiedzieć „mam sygnał” | NR-04, ekran NR-03 |
| NRU-02 | Czas ruchu nie jest mierzony (`czasRuchuMs` równe `null`). Do One nie wolno wysłać go jako zera | NR-01 |
| NRU-03 | Średnia z trzech odczytów opóźnia dystans o sekundę i ścina ciasne zakręty. Trzeba zmierzyć o ile | NR-01 |
| NRU-04 | Silnik i dziennik pracują w jednym wątku z `fsync`. Zachowanie przy wolnej pamięci telefonu niezmierzone | NR-02, NR-04 |
| NRU-05 | Zapis jest chroniony przez system i brak kopii zapasowej, ale nie jest osobno szyfrowany | NR-02, propozycja |
| NRU-06 | Klucz próbnego podpisu zmienia się przy każdej budowie, więc aktualizacja wymaga odinstalowania | NR-06, decyzja Dyrektora o stałym kluczu |
| NRU-07 | Prawdziwe konto One, plan z One i synchronizacja nie są podłączone. Właściciel jest lokalny i losowy | etap B |
| NRU-08 | Po ponownym uruchomieniu telefonu długość przerwy zależy od zegara ściennego | NR-02, scenariusz |

Instalacja i wycofanie: `native-run/INSTALACJA.md`. Protokół odbioru na telefonie: `native-run/ODBIOR-URZADZENIA.md`.
