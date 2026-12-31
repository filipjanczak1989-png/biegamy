# Operation Native Run: The First Kilometer

Projekt laboratoryjny zatwierdzony przez Dyrektora 29.12.2026. Prowadzi i integruje Klaudiusz I. Nie dotyka wydania 1.4.0, `main` ani produkcji.

**Obecny stan: ostatnia sekcja, baza 4.** Działanie przy wygaszonym ekranie na prawdziwym telefonie nie jest potwierdzone. Nikt tego nie ogłasza bez protokołu z urządzenia.

## Gdzie co jest

| Co | Gdzie |
|---|---|
| Gałąź integracyjna, pisze tylko Klaudiusz I | `codex/native-run-integration` |
| Zamrożone bazy | `wydanie/native-run-baza-1` (`120ad29b`), `wydanie/native-run-baza-2` (`85ff727d`), `wydanie/native-run-baza-3` (`d423f164`), `wydanie/native-run-baza-4` |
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
| NR-01 | Klaudiusz Cloud | `native-run/wzorzec/` od razu, `native-run/android/silnik/` od bazy 2 | baza 1 | `claude-cloud/NR-01-running-engine` |
| NR-02 | Astra Cloud I | `native-run/dane/` | baza 1 | `astra-cloud-i/NR-02-every-meter-survives` |
| NR-03 | Astra Cloud II | `native-run/ekran/` | baza 1 | `astra-cloud-ii/NR-03-run-with-me` |
| NR-04 | Astra Cloud III | `native-run/android/app/`, `native-run/android/dziennik/` | baza 2 | `astra-cloud-iii/NR-04-keep-running` |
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

## Integracja dostaw, 30.12.2026

Polecenie Dyrektora i Wicedyrektora z 30.12.2026, 00:21: zielone światło na integrację laboratoryjną. Odbiór fizyczny pozostaje otwarty.

| Dostawa | Rewizja | Co weszło do aplikacji | Co nie weszło i dlaczego |
|---|---|---|---|
| NR-01 Klaudiusz Cloud | silnik `375a3e88`, dokumentacja `75f29d39` | cały silnik, przepisany do Kotlina krok po kroku, z tymi samymi stałymi i filtrem głosu | czujniki tętna i kadencji: kontrakt v1 nie ma takiego zdarzenia |
| NR-02 Astra Cloud I | `2cea32c2` | rozpoznanie nowszej wersji dziennika (NR02-03), uszkodzenie odróżnione od ucięcia (NR02-04), zatrzymanie przy braku miejsca | NR02-01 i NR02-02 dotyczą portu One i synchronizacji, czyli etapu B |
| NR-03 Astra Cloud II | `2ac6645b` | styl, układ, blokada, motywy, potwierdzenia. Ekran `native-run/aplikacja/` na prawdziwym moście | mapa, tętno, kroki, rozmowa, karta do udostępnienia: były atrapami, a aplikacja nie pokazuje zmyślonych danych |
| NR-04 Astra Cloud III | `6883bd87` | kolejka głosu z terminem ważności, cisza po odłączeniu słuchawek, przerwanie przy telefonie, dopuszczone pliki kroju i zdjęcia, skrócona treść na zablokowanym ekranie | druga baza SQLite z szyfrowaniem: dziennik ma być jeden. Szyfrowanie wraca jako decyzja przed etapem B |
| NR-06 Astra Lokalna | `816fb869` | kontrola statyczna paczki biegnie w budowie, liczniki do karty odbioru są na ekranie wyniku | |

NR-05 i NR-07 nie mają gałęzi. Wynik odbioru Wicedyrektora z polecenia: wektory 16/16, egzamin podstawowy 23/23, tajny 27/27, Ghost Runner A i B po 19/19, dodatkowe próby GPS 99/100. Setna próba to 8,29 m dryfu przy limicie 8 m, z prawidłowo ograniczoną oceną jakości. **Ten odbiór dotyczył wzorca w JavaScript.** Pakietów egzaminu nie mamy w repozytorium, więc na silniku w Kotlinie nikt ich jeszcze nie uruchomił. Narzędzie do tego jest gotowe: `native-run/zgodnosc/egzamin-rc11.mjs`.

### Dowód zgodności Kotlina ze wzorcem

`native-run/zgodnosc/porownaj.mjs` porównuje każde pole stanu, szczegółów i komunikatów. Dopuszcza 2 cm, 1 ms i 0,1 s/km, czyli samo zaokrąglenie.

| Zbiór | Zgodnych |
|---|---|
| Wektory i scenariusze NR-01 | 179/179 |
| Te same dzienniki, urwane w losowym miejscu | 537/537 |
| Losowe strumienie zdarzeń | 3000/3000 |
| Losowi biegacze z postojami, pauzami, lukami i dryfem | 1200/1200 |
| Egzamin sportowy NR-01 liczony przez Kotlina | 148/148 scenariuszy, 1177/1177 warunków |

Pięć scenariuszy (G08, N01–N04) używa zdarzeń spoza v1 i nie jest zadawanych. Poprzedni silnik bazy 2 zgadzał się ze wzorcem w 4 dziennikach ze 178, choć przechodził 16 z 16 wektorów. Same wektory nie dowodzą więc zgodności.

Silnik zepsuty celowo w jednym miejscu (`usterki.mjs`): porównanie wykryło 15 z 15 usterek. Same wektory kontraktu nie wykryły żadnej.

## Stan

| | Baza 2 | Baza 3 |
|---|---|---|
| KOD GOTOWY | silnik szkieletowy, dziennik, usługa GPS, głos, host | silnik NR-01, ekran NR-03, rozgrzewka GPS, głos z zasadami NR-04, liczniki próby |
| LABORATORIUM PASS | wektory 16/16, dziennik 8/8, emulator 20/20 | zgodność ze wzorcem 4916/4916, egzamin 148/148, dziennik 12/12, ekran 24/24, kontrola statyczna zgodna, emulator Androida 14: 28/28 na `277c9c2f`. Wynik zamrożonego numeru jest w `PRZYDZIALY.md` na gałęzi integracyjnej |
| APK ZBUDOWANE | tak, 0.1-lab | tak, 0.2-lab, podpis próbny |
| URZĄDZENIE FIZYCZNE PASS | **nie, brak prób** | **nie, brak prób** |
| GOTOWOŚĆ DO CODZIENNEGO UŻYTKOWANIA | **nie** | **nie** |

### Emulator, co sprawdza `native-run/android/emulator/proba.mjs`

Emulator dostaje sztuczny GPS: ruch po prostej z prędkością 3 m/s. Ekran zgaszony, tryb samolotowy, brak ładowarki i wymuszone głębokie uśpienie systemu przez 3 minuty. Potem proces zabity sygnałem, bez ostrzeżenia.

| Sprawdzenie | Wynik na `277c9c2f` |
|---|---|
| Pomiar nie rusza bez pytania i odpowiedzi człowieka | tak |
| Pierwszy odczyt po starcie, z rozgrzanym odbiornikiem | 1,3 s, wcześniej 3,9 s |
| Dziennik przy zgaszonym ekranie, 3 minuty | najdłuższa dziura 1,3 s |
| Odczyty GPS przy zgaszonym ekranie | 144, najdłuższa luka 1,7 s |
| Strata po zabiciu procesu | 0,8 s |
| Dystans wobec drogi między odczytami | 687 z 693 m i 656 z 660 m |
| Drugi trening w tym samym procesie: plan, pauza, okrążenie, zmiana odcinka przy zgaszonym ekranie | tak |
| Marsz w pauzie poza dystansem | tak, 66 m |
| Po zabiciu: pomiar nie wraca sam, telefon o tym mówi, wznowienie z jawną przerwą | tak |
| Logi bez współrzędnych i identyfikatorów | tak |
| Głos | pięć zdań zleconych, zero wypowiedzianych: w emulatorze nie ma polskiego głosu. **Głosu nie sprawdził jeszcze nikt** |

W pierwszym przebiegu bazy 3 emulator dał 25 z 26. Próba porównywała dystans z całym czasem aktywnym, razem z sekundami bez odczytu na brzegach, i wyszło 650 z 683 m. Teraz to dwie liczby: silnik ma zgadzać się z drogą między odczytami do 2 %, a brzegi są podane osobno. Próg 2 % jest ten sam co w pierwszym treningu.

**Czego to nie dowodzi:** prawdziwego odbiornika GPS w kieszeni, baterii, nakładek producentów, które zamykają aplikacje, głosu w słuchawkach i chodzenia przez 30 minut.

### Ustalenia

| Nr | Co | Stan |
|---|---|---|
| NRU-01 | Zegar ruszał przed pierwszym odczytem GPS i początek drogi przepadał | poprawione: odbiornik łapie sygnał, gdy widać pytanie o start |
| NRU-02 | Czas ruchu nie był mierzony | poprawione: silnik NR-01 |
| NRU-03 | Średnia z trzech odczytów ścina zakręty | zmierzone przez NR-01: ALGORYTMY.md, punkt 8 |
| NRU-04 | Silnik i dziennik w jednym wątku z `fsync`, wolna pamięć telefonu niezmierzona | otwarte: „najdłuższa cisza dziennika” na karcie próby |
| NRU-05 | Zapis nie jest osobno szyfrowany | poprawione w bazie 4 |
| NRU-06 | Klucz podpisu zmienia się przy każdej budowie, więc nowa wersja wymaga odinstalowania i kasuje treningi | baza 4: narzędzie i próba gotowe, klucz zakłada Dyrektor (`native-run/podpis/PODPIS.md`) |
| NRU-07 | Konto, plan z One i synchronizacja nie są podłączone. Plan na ekranie jest wpisany na stałe | wysyłka gotowa poza aplikacją, na One prowadzi plik. Plan z One: otwarte |
| NRU-08 | Po ponownym uruchomieniu telefonu długość przerwy zależy od zegara ściennego | znane ograniczenie, jawne w wyniku |
| NRU-09 | Drugi trening zaczęty w ciągu 8 sekund od końca poprzedniego kończył się błędem: usługa trzymała stary silnik | poprawione, próba w emulatorze |
| NRU-10 | Aplikacja nie ma przycisku „źle się czuję”, a filtr głosu na taki sygnał czeka | zdarzenie `kontekst` w wersji 2 kontraktu |
| NRU-11 | Lista treningów liczy każdy od nowa z dziennika po otwarciu aplikacji. Przy wielu długich biegach może to trwać kilka sekund | otwarte, do zmierzenia na telefonie |

Instalacja i wycofanie: `native-run/INSTALACJA.md`. Pierwszy spacer: `native-run/PIERWSZY-SPACER.md`. Pełny protokół odbioru: `native-run/ODBIOR-URZADZENIA.md`.
| NRU-12 | Nowy plik sesji nie miał utrwalonego wpisu w katalogu, więc po nagłym zaniku zasilania mógł zniknąć | poprawione w bazie 4 |
| NRU-13 | Ekran pytający w chwili startu mógł wziąć powstający trening za zamknięty i po błędzie zapisu nie pokazać go jako przerwanego | poprawione w bazie 4 |
| NRU-14 | P0. Gdy telefon przerwał usuwanie w połowie, usunięty trening zostawał na liście i trafiał do nowej kopii zapasowej. Znalazła Astra Cloud III (RC XIV) | poprawione po bazie 4: znak usunięcia wygrywa z plikiem na liście, w odczycie, w kopii i przy powrocie z kopii, a usuwanie kończy się przy następnym otwarciu. Zamrożona baza 4 ma tę usterkę |
| NRU-15 | P1. Starsza kopia wczytana po utracie całej pamięci aplikacji przywraca także treningi usunięte po jej zrobieniu, bo telefon nie pamięta już, że je usunięto | otwarte. Ekran powinien to powiedzieć przed wczytaniem |

## Baza 4: aktualizacja bez utraty treningów

Wersja 0.3-lab, numer 3. Baza 3 zostaje zamrożona do porównania i czeka na próby w terenie.

| Cel | Co jest | Czego nie ma |
|---|---|---|
| Stały podpis | Budowa oddaje paczkę bez podpisu, podpisuje ją właściciel klucza jednym poleceniem Node | Klucza. Zakłada go Dyrektor |
| Aktualizacja | Próba na Androidzie 13: następna wersja na poprzednią, pliki treningów bajt w bajt te same, przerwany trening dalej czeka, obcy podpis i starsza wersja odrzucone | Próby na M12 |
| Szyfrowanie | Każda sesja własnym kluczem, klucz główny w Android Keystore | |
| Kopia | Plik z hasłem, powrót po odinstalowaniu, usunięte nie wracają | Kopii automatycznej |
| Synchronizacja | Kolejka i kontrakt `synchro-1`, sprawdzone z prawdziwym serwerem One przez zawodną sieć | W aplikacji nie ma internetu. Włączenie wymaga serwera i decyzji Dyrektora |
| Droga na One już teraz | „Podsumowanie do pliku”, wczytywane w One w zakładce Telefon | Zakładki Telefon nie ma w 1.4.0 ani 1.4.1. Będzie w następnym kandydacie |
| Mapy i Wiesław | Polecenie mostu `przebieg`, tabela nazw zdarzeń | Samych modułów. Czekają na odbiór |

Wyniki zamrożonego numeru są w `PRZYDZIALY.md` na gałęzi integracyjnej.

## Zgodność z One 1.4.7 (1 stycznia 2027)

Gałąź zawiera cały kandydat One 1.4.7. Nic ze starszej kopii nie zostało: `git diff` względem niego pokazuje w `one/` tylko trzy dokumenty koordynacji. Cztery pliki, które na tablicy Wicedyrektora miały „NIE”, są teraz z 1.4.7.

Paczka wie, z którego One powstała. Pełny numer i skróty dziesięciu plików mostu leżą w `native-run/zgodnosc/one.json`, budowa je sprawdza i wpisuje numer do opisu obok APK. Podmieniony plik mostu zatrzymuje budowę. Sprawdzenie: `node native-run/zgodnosc/one.mjs`.

Jeden bieg z telefonu, zegarka i pliku FIT: próba w `one/jeden-bieg.test.mjs`. Zostaje jeden wpis, One pyta o pomiar, a prawdziwy drugi bieg tego dnia zapisuje się osobno. Fizycznego GPS to nie potwierdza.
