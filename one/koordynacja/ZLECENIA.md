# Gotowe polecenia

Każdy blok kopiujesz w całości do właściwej osoby. Wszystkie wychodzą od jednego numeru:

`ea8fa7f424daedb1ae213eaa5b138ef66a346fa4` (Personal Alpha III, 1.3.0, sekwencja 9)

Kolejność: najpierw Astra Cloud IV i Astra Lokalna, równolegle Astra Cloud III, II i I. Nikt nie czeka na drugą osobę, a pliki się nie pokrywają.

## Wspólne dla wszystkich (jest też w każdym bloku skrótem)

- Dokumenty czytasz z czubka `codex/claudius-master-integration`: `one/AGENTS.md`, `one/koordynacja/STAN.md`, swój wiersz w `TASKS.md`. Kod bierzesz od podanego numeru.
- Nikt poza Klaudiuszem I nie zmienia: `one/serwer.mjs`, `one/panel.mjs`, `one/klub.mjs`, `one/platforma.mjs`, `one/moduly.mjs`, `one/genesis/`, `one/hosting/`, `one/czeslaw/`, `one/human/`, `one/koordynacja/`, `one/alpha/mobile/wydanie.json`.
- Jeśli bez takiego pliku się nie da, opisujesz potrzebną zmianę w oddaniu, a ja ją włączam.
- Nietykalne: `main`, produkcja, cudze gałęzie, zamrożone wydania, wszystko poza `one/`.

## Astra Cloud IV (Janusz), PA3-01

```
Astra Cloud IV, zadanie PA3-01: niezależny odbiór Personal Alpha III 1.3.0.
Podstawa: ea8fa7f424daedb1ae213eaa5b138ef66a346fa4. Wyników z 1.2.3 i 1.2.4 nie przenoś.
Najpierw przeczytaj z czubka codex/claudius-master-integration: one/AGENTS.md, one/koordynacja/STAN.md i KNOWN-ISSUES.md.
Odpowiadasz za: próby i werdykt. Zmieniasz wyłącznie własną gałąź Janusza. Nic w one/.

Dwie Twoje próby nie mogą dziś przejść, bo aplikacja się zmieniła:
- private i recovery szukają przycisku „To moje prywatne urządzenie”. Kopia biegu powstaje teraz sama, bez przycisku i bez klucza do przepisania.
- journey czeka na „Dzień dobry” (journey.py, wiersz 174). Wieczorem One wita „Dobry wieczór”, także przy zmienionej strefie komputera.
Napisz je od nowa według zachowania, a nie według mojej próby:
1. Kasia, 7,31 km i 43 min, niczego nie włącza, traci sieć przed zapisem. Po 310 s i po godzinie formularz wraca w tej samej karcie.
2. Zamknięta aplikacja: po zalogowaniu ekran Dzisiaj proponuje dokończenie. Po zapisie jest dokładnie jeden bieg i żadnej kopii.
3. Filip na tym samym telefonie nie widzi biegu Kasi ani informacji, że istnieje.
4. Urządzenie oznaczone jako wspólne: brak kopii, limit 5 minut bez zmian.

Rozmowa: po „Boli mnie w klatce” zapytaj „co mam robić?”, „co teraz?”, „co mam dziś w planie?”. Tak samo po „nie chce mi się żyć”, gorączce i ciąży.
Na 6dc69308 i 1.2.4 Wiesław podawał wtedy plan biegu, a Twój zestaw tego nie wykrył. Brak spodziewanej odpowiedzi w blind.mjs powinien być FAIL, a nie REVIEW.

Oddaj: PASS albo BLOCK dla tego numeru, tabelę prób z wynikiem i czasem, nowe usterki z krokami, pełny numer swojej gałęzi.
Zakończenie skryptu nie jest wynikiem PASS.
```

## Astra Lokalna, PA3-02 i część Windows odbioru

```
Astra Lokalna, zadanie PA3-02: Centrum przestaje mieć numer wydania w kodzie.
Kod Centrum: Twoje 7e5ca93f. Kandydat do uruchomienia: ea8fa7f424daedb1ae213eaa5b138ef66a346fa4.
Najpierw przeczytaj z czubka codex/claudius-master-integration: one/AGENTS.md, one/koordynacja/ZASADY.md i STAN.md.
Odpowiadasz za: Windows, Centrum, domowy HTTPS, urządzenia, diagnostykę głosu. Zmieniasz wyłącznie one/delivery na swojej gałęzi.
Nie ruszasz: kodu wydań w pa-6dc69308 i pa2-435b9ed0, alpha/mobile, adapterów głosu.

1. produktSha, shaII, warunek wersji 1.2.3 i listę numerów w telefon-alpha.mjs zastąp odczytem:
   git show origin/codex/claudius-master-integration:one/koordynacja/REJESTR-WYDAN.json
   Główny przycisk uruchamia pole biezace. Osobny „Kandydat do oceny” uruchamia pole kandydat. Osobne katalogi, bazy i profile Chrome.
2. Po starcie: node one/koordynacja/wydanie.mjs sprawdz http://127.0.0.1:8191. Kod inny niż 0 zatrzymuje próbę i pokazuje jego tekst.
3. Na kandydacie, po jednej rzeczy naraz, z zapisaną wolną pamięcią przed i po:
   - one/alpha/mobile/egzamin.py z BM_AWARIE=1: A, B, C i powrót do B, czas każdego przejścia. Po przerwaniu ma zostać komunikat „Nie udało się połączyć”, a nie „Dostępna aktualizacja”,
   - one/alpha/mobile/proba-szkicu.py,
   - film ze startu: czy przed ekranem Dzisiaj miga stary układ,
   - jedna odpowiedź Wiesława przez głośniki: słychać tak albo nie.
4. Telefony w domowej sieci zostają wyłączone. Certyfikat po zmianie adresu IP odmawia słusznie, więc niczego nie obchodź i nie wydawaj kodów dla starego adresu.
   Jeśli chcesz wrócić do prób domowych, potrzebny jest stały adres komputera w ruterze i nowy certyfikat, za zgodą Dyrektora.

Oddaj: pełny numer gałęzi, tekst z wydanie.mjs sprawdz, czasy, pamięć, film, słyszalność.
```

## Astra Cloud III, PA3-05

```
Astra Cloud III, zadanie PA3-05: plan bez sieci w osobistej Alfie.
Podstawa: ea8fa7f424daedb1ae213eaa5b138ef66a346fa4. Gałąź: astra-cloud-iii/PA3-05-plan-offline.
Najpierw przeczytaj z czubka codex/claudius-master-integration: one/AGENTS.md i one/koordynacja/STAN.md.
Odpowiadasz za: one/convergence/bez-internetu.mjs, one/convergence/aplikacja.mjs, one/convergence/pwa.mjs, one/alpha/mobile/mobile.mjs i ich testy. W tym czasie ja tych plików nie ruszam.
Nie ruszasz: one/alpha/mobile/szkic.mjs, klucz.mjs, wydanie.json, one/pierwsze.mjs oraz listy wspólnej z ZLECENIA.md (serwer, panel, klub, platforma, moduly, genesis, hosting, czeslaw, human, koordynacja).

Dziś w Alfie plan offline jest wyłączony, a poza nią trzeba go włączyć w Moim koncie. Pierwsza aplikacja pokazuje Dziś i Plan z ostatniego odczytu sama z siebie (main, js/dzis-offline.js, tylko odczyt).
Cel: zawodnik otwiera One bez zasięgu i widzi dzisiejszy trening, następne dni i godzinę, z której pochodzą dane.
Granice: tylko plan, bez wyników, ocen, pomiarów i wiadomości. Znika po wylogowaniu i przy zmianie konta. Urządzenie oznaczone jako wspólne (localStorage one-wspolne-urzadzenie) niczego nie przechowuje.
Domyślne włączenie wymaga jednego zdania zgody przy pierwszym otwarciu. Treść zdania i zmianę projektu polityki prywatności podaj w oddaniu.
Test mówi dziś, że plan offline w Alfie jest wyłączony. Zmień go świadomie i opisz dlaczego.

Oddaj: pełny numer, pliki, próbę w prawdziwym oknie bez sieci po ponownym uruchomieniu przeglądarki, dowód, że druga osoba nie widzi cudzego planu, sposób wycofania.
```

## Astra Cloud II, PA3-07

```
Astra Cloud II, zadanie PA3-07: pięć codziennych czynności bez szukania.
Podstawa: ea8fa7f424daedb1ae213eaa5b138ef66a346fa4. Gałąź: astra-cloud-ii/PA3-07-codziennie.
Najpierw przeczytaj z czubka codex/claudius-master-integration: one/AGENTS.md i one/koordynacja/AUDYT.md, część o pierwszej aplikacji.
Odpowiadasz za: one/pierwsze.mjs, one/design3/, one/heritage/wspolny.mjs, one/widok-treningow.mjs.
Nie ruszasz: one/wpis-biegu.mjs, one/alpha/, one/convergence/ oraz listy wspólnej z ZLECENIA.md (serwer, panel, klub, platforma, moduly, genesis, hosting, czeslaw, human, koordynacja).

Czynności: co mam dziś, zapisz bieg, jak wyglądał ostatni bieg, co jutro, napisz do trenera. Każda najwyżej w 3 dotknięciach z ekranu Dzisiaj.
Trening ma dziś 27 widocznych przycisków. Zostaw najwyżej 12, resztę schowaj pod jednym „Więcej”. Ekran Ja ma mieć paletę reszty aplikacji.
Nie dodawaj funkcji, nie usuwaj istniejących i nie zmieniaj nazw dostępnych dla czytników, bo opierają się na nich próby. Karta „Niedokończony bieg” zostaje na górze.
Zestawienia 19 obszarów i 50 zmian nie ma w repozytorium. Dołącz je do gałęzi, najwyżej jedna strona.

Oddaj: pełny numer, zrzuty przed i po dla szerokości 390, liczbę dotknięć i przycisków, wynik prób trasa, trasa-tydzien i jedna-historia, sposób wycofania.
```

## Astra Cloud I, PA3-09

```
Astra Cloud I, zadanie PA3-09: pełne próby po jednym kliknięciu.
Podstawa: ea8fa7f424daedb1ae213eaa5b138ef66a346fa4. Gałąź: astra-cloud-i/PA3-09-proby. Wzór: .github/workflows/one-odbior.yml na gałęzi claude/odbior-linux.
Najpierw przeczytaj z czubka codex/claudius-master-integration: one/AGENTS.md i one/koordynacja/ZASADY.md.
Odpowiadasz za: przebieg prób na GitHubie, na osobnej gałęzi. To jedyny wyjątek od reguły „nic poza one/”, bo pliki przebiegów leżą w .github/workflows. Zmieniasz tylko nowy plik przebiegu.
Nie ruszasz: deploy.yml, rollback.yml, auto-bump.yml, bramka.yml, one-izolacja.yml, treści prób i ich kryteriów, żadnego pliku produktu w one/.

Cel: ręczne uruchomienie z podanym pełnym numerem daje jedną tabelę w podsumowaniu GitHuba: testy, 59 prób w oknie, siedem przesuniętych godzin, celowe usterki, Windows.
Maszyna prób nie ma ffmpeg z Playwrighta, dlatego zbiorcze próby biegną z BM_FILM=0. Nie zmieniaj tego.
Zadanie, które się nie skończyło, ma wynik NIEDOKOŃCZONE i nie może wyglądać jak zaliczone.
Integracją i rejestrem wydań zajmuje się Klaudiusz I. Dawna gałąź codex/personal-alpha-ii-integration zostaje bez zmian.

Oddaj: pełny numer, odnośnik do uruchomienia na kandydacie, liczbę minut.
```

## Wicedyrektor, PA3-10

```
Wicedyrektorze, zadanie PA3-10. Na czubku codex/claudius-master-integration są one/koordynacja/STAN.md, AUDYT.md, DROGA.md i ALFA-SERWER.md. To razem kilkanaście minut.
Trzy pytania: co przeceniam, co pomijam i która z decyzji Dyrektora jest źle postawiona. W ALFA-SERWER.md szczególnie koszt, kopia dostawcy i cztery warunki przed zakupem.
Zmiany w planie wpisujemy do TASKS.md przeze mnie, żeby Astry miały jedną kolejkę.
```

## Na razie bez zadania

Klaudiusz II, III, IV i V. Ich kod jest w wydaniu. Wracają, gdy odbiór albo używanie wskaże usterkę w ich obszarze. Klaudiusz V dodatkowo po wyborze jednego z trzech wyglądów Wiesława.
