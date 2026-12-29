# Audyt techniczny, 28 grudnia 2026

Podstawa: 1.2.4 (dacf4d5c) i moja gałąź od niego. Pierwsza aplikacja: `main` 83ae1571. Janusz II: 6e6759b7. Każda liczba pochodzi z uruchomienia albo z repozytorium. Gdzie czegoś nie sprawdziłem, jest to napisane.

## Najważniejsze ustalenie

To, co ocenia Dyrektor w Centrum, i to, co można postawić na prawdziwym serwerze, to dziś dwa różne produkty. W laboratorium są: ekran Dzisiaj na starcie, Wiesław, Miasto Dobra, aktualizacje osobistej Alfy i do dzisiaj ochrona wpisanego biegu. Serwer z `hosting/` nie ma Wiesława, otwiera układ tygodnia i ma osobny mechanizm aktualizacji. Telefony działają tylko w laboratorium: przez domowy komputer, w domowej sieci i w sesji 60 minut. Dlatego kolejne poprawki Alfy nie przybliżały codziennego używania.

## Trzynaście odpowiedzi

**1. Co mamy.** Jeden proces Node bez zależności budowania, pięć plików SQLite, około 100 tysięcy wierszy kodu poza testami i 42 tysiące wierszy testów. Rdzeń (dziennik, plan, zgody, role, kopie, usuwanie konta) jest solidny.

**2. Kompletne:** dziennik i plan, zgody i uprawnienia, role, rozmowy, odznaki, analiza formy, kopie zapasowe z odtworzeniem, usuwanie konta, import FIT i GPX, przejście danych z pierwszej aplikacji na kopii.

**3. Demonstracje:** Miasto Dobra na wielu ulicach, Identity „Razem” dla dowolnej pary, Lustro z kamerą, siłownia na żywo, Arena.

**4. Tylko na danych przykładowych:** parowanie telefonów, Wiesław, World poza grą, urządzenia Studio OS, kasa i karnety z rozliczeniem, kanał aktualizacji osobistej Alfy.

**5. Niedokończone:** praca bez sieci w osobistej Alfie, głos na telefonie, Android, płatności, dwie osoby do odwołań, dokumenty prawne.

**6. Zdublowane:** dwa mechanizmy aktualizacji (`convergence/pwa.mjs` i `alpha/mobile/`), dwa ekrany startowe zawodnika (tydzień i Dzisiaj), trzy ścieżki głosu (`mowa.mjs`, `piper.mjs`, skrypt Centrum), dwa projekty ostrożności po objawie (już połączone), dwa rejestry wydań (już jeden).

**7. Gdzie jeden psuje drugiemu.** 1.2.4 powstało bez 22 moich poprawek, bo integrator nie wiedział, że istnieją. Skutek sprawdziłem na 1.2.4: po „Boli mnie w klatce” i „co mam robić?” Wiesław odpowiada „Dziś w planie: Spokojny bieg 8 km”. Tak samo po słowach „nie chce mi się żyć”. To najpoważniejsza usterka tego przeglądu, a poprawka czekała gotowa od 27 grudnia. Janusz jej nie złapał, bo pytał o powrót do biegu, a nie „co mam robić?”. Główny przycisk Centrum uruchamia 6dc69308 (1.0.2), osobny przycisk 1.2.3, Janusz odbierał 1.2.3, a zespół mówił o 1.2.4. Na 6dc69308 rozmowa po objawie kończy się tak samo źle. Najczęściej zderzają się `panel.mjs`, `czeslaw/silnik.mjs` i `pierwsze.mjs`.

**8. Prawdziwy dług:** `panel.mjs` ma 1900 wierszy i zna każdy ekran. `silnik.mjs` ma 740 wierszy z warunkami, których kolejność decyduje o bezpieczeństwie. Tryb laboratorium jest rozsiany po kodzie jako warunek, zamiast być jednym ustawieniem. 216 dokumentów i 262 tysiące słów. 378 gałęzi na GitHubie, z czego 251 już jest w `main`.

**9. Czy architektura jest właściwa.** Tak dla jednego klubu i kilkuset osób: jest tania, daje się skopiować jednym poleceniem i nie wymaga administratora. Nie dla wielu dużych klubów naraz: jeden proces i jedna baza oznaczają jedną maszynę i krótką przerwę przy aktualizacji. Pomiar z grudnia: przy 20 osobach zwykła odpowiedź 6 ms, najcięższy ekran dziennika sportowego do 0,9 s. Przepisywanie teraz byłoby błędem.

**10. Co uprościć:** jeden ekran startowy, jeden mechanizm aktualizacji, jedno ustawienie środowiska z listą modułów, `panel.mjs` podzielony przy okazji zmian, dokumenty skrócone. Do usunięcia nic, co działa: moduły doświadczalne mają zostać za wyłącznikiem.

**11. Czy testy oznaczają jakość.** Częściowo. Dobrze pilnują danych, zgód i obliczeń. Słabo pilnują tego, co irytuje człowieka. 6620 zielonych testów nie zauważyło, że bieg znika po pięciu minutach, ani że na serwerze nie ma Wiesława. Próba aktualizacji telefonu do dziś nie należała do odbioru. Teraz należy.

**12. Przed zamkniętą Betą:** etapy 1 do 3 z `DROGA.md`, prawnik, lekarz i psycholog, przejście kont na kopii, moderator i zastępca.

**13. Przed produkcją:** wyniki Bety, próba przejścia wszystkich osób z powrotem, prawdziwe płatności po osobnym audycie, dyżur.

## Bezpieczeństwo i dane

- Uprawnienia, izolacja i mapa danych mają działające bramki. Nowe polecenie bez wpisu nie przejdzie.
- Brama parowania telefonów słucha tylko na własnym komputerze, sprawdza źródło, ma jednorazowe zaproszenie i ciasteczko niedostępne dla skryptów. Do domowej próby wystarcza. Do codziennego używania się nie nadaje: 60 minut sesji i certyfikat urzędu instalowany na telefonie.
- Kopie, szyfrowana druga lokalizacja, odtworzenie i nieodwracalne usunięcie konta są sprawdzone na komputerze próbnym, nigdy na prawdziwym serwerze.
- Wiesław nie używa zewnętrznego modelu. Eksperyment Astry II z małym modelem lokalnym dał 1 poprawną odpowiedź na 15 i słusznie nie wszedł.
- Zdania o zdrowiu i kryzysie nie były czytane przez lekarza ani psychologa.

## Pierwsza aplikacja jako wzorzec

Zestawienia 19 obszarów Astry Cloud II nie ma w repozytorium, więc oceniam jej kod, a nie dokument. W gałęzi jest pięć commitów i 312 dodanych wierszy, w większości trafnych: powrót do miejsca wyjścia, analiza zaraz po zapisie, wspólny język.

| | Pierwsza aplikacja | One |
|---|---|---|
| Menu | 5 pozycji: Dziś, Plan, Log, Wiadomości, Profil | 5 pozycji, ale za nimi 26 ekranów |
| Bez sieci | Dziś i Plan z ostatniego odczytu, z godziną danych | Nic w osobistej Alfie, plan po włączeniu w Koncie na serwerze |
| Zapis biegu | jeden ekran, zdjęcie z zegarka, dodatki po zapisie | jeden formularz, sprawdzenie przed zapisem |
| Start | jeden plik HTML 1 MB, treść od razu | 56 żądań przed wejściem i 88 po wejściu, od 1.3.0 z pamięci telefonu |
| Dane | Supabase, reguły w bazie | własny serwer, zgody i role w kodzie |

Do zachowania z pierwszej: odczyt bez sieci sam z siebie, pięć miejsc bez drugiego poziomu, zapis jako jedna czynność. Tego w przebudowie zabrakło. One jest niepotrzebnie skomplikowane tam, gdzie pokazuje ustawienie zamiast decyzji: ochrona szkicu miała dwa tryby, klucz do przepisania i notatkę, która nigdzie nie trafiała. Zniknęły.

Bezpieczna droga: pierwsza aplikacja działa bez zmian, One dorównuje jej w pięciu codziennych czynnościach, dopiero potem ktokolwiek się przenosi. Nie proponuję przepisywania żadnej z nich.

## Janusz

Uruchomiłem Janusza II na dwóch numerach, bez zmian w jego kodzie.

| Pytanie | Odpowiedź |
|---|---|
| Czy uruchamia aplikację | Tak, prawdziwy serwer i prawdziwy Chrome |
| Czy bada właściwy numer | Tak, sprawdza czysty katalog i numer przed każdą próbą i po niej |
| Czy wykrywa utracone operacje | Tak dla biegu. JAN-003 wykrył u mnie tak samo jak u siebie |
| Czy rozpoznaje puste i niedokończone próby | Tak. Urwane próby oznaczył jako INCOMPLETE, a nie jako zaliczone |
| Czy odróżnia błąd próby od błędu aplikacji | Nie sam. Zatrzymane próby (pięć w dwóch przebiegach) wymagały człowieka |
| Czy wznawia po awarii | Ma mechanizm z sumami plików. Nie sprawdzałem go |
| Czy działa na Windows | Według Astry Lokalnej z przerwami. Sam nie sprawdzałem |
| Czy wymaga nadzoru | Tak. Połowa wyników to REVIEW do przeczytania |
| Czy mówi prawdę | Tak. Nie znalazłem zawyżonego wyniku |

Najsłabszy punkt: w 1000 pytań do Wiesława brak spodziewanej odpowiedzi nie jest porażką, tylko REVIEW. W jego własnych danych 50 na 100 pytań o start nie dostało daty. Taki wynik powinien sam zatrzymywać wydanie. Odbiór ma pozostać u Astry Cloud IV. Ja zgłaszam uwagi, a nie poprawiam jego kodu.
