# Niezależny odbiór RC3

> Kartę następnego wydania (`codex/one-grand-convergence`) zawiera `GRAND-CONVERGENCE.md`. Części 1, 2, 4 i 5 tej karty obowiązują także tam.

Dla Astry Cloud. Lokalna Astra ma osobny pakiet: `PAKIET-WINDOWS.md`. Odbiór dotyczy jednego, zamrożonego commita, którego numer podaje Filip. Po nim nie dochodzą funkcje, tylko naprawy tego, co zatrzymasz. Poprawki po BLOCK dla `1d0ff4d3` i tydzień trenera mają osobną kartę: `ODBIOR-KILOMETRY.md`. Zgody na dane o zdrowiu też: `ODBIOR-ZGODY.md`. Prywatność obejrzał już drugi agent (`ODBIOR-PRYWATNOSC.md`), a ustalenia F1 i F2 są zamknięte i mają próby 6 i 7 w `privacy-odbior.test.mjs`. Każda zmiana kodu wymaga nowego odbioru. **Autor złożenia nie przyjmuje własnego kodu**, więc moje wyniki traktuj jako twierdzenia do sprawdzenia, a nie dowody.

Bez produkcji, prawdziwych osób i kluczy. Kodu RC3 nie poprawiaj. Usterkę opisz próbą, którą da się powtórzyć: kroki, oczekiwanie, wynik, SHA.

## 1. Odtworzenie

Czysty klon z pełną historią, Linux. Co musi być na komputerze, mówi `../SRODOWISKO-ODBIORU.md`. **Wynik z niekompletnego środowiska jest nieważny**, dlatego sprawdza je pierwsza komenda po instalacji i jedna z bramek.

```bash
export TZ=Europe/Warsaw BM_CHROMIUM=/ścieżka/do/chrome
git status --porcelain                                                   # pusto
node one/instaluj.mjs                                                    # Sprawdzono składniki 28 Błędy 0
node one/odbior-srodowisko.mjs                                           # Środowisko kompletne
node --test one/uprawnienia-polecen.test.mjs                             # role 303 poleceń na prawdziwym serwerze
node one/convergence/kandydat.mjs --logi /katalog/poza/repo              # 14 bramek, około 25 minut na dwóch rdzeniach
node one/convergence/kandydat.mjs --mutacje --logi /katalog/poza/repo    # ten sam katalog: dochodzi dziesięć zestawów mutacji, około 4 godzin
node one/hosting/vps/proba-instalatora.mjs                               # 19 kroków, wymaga też root, sshd, gpg, age, rsync
```

Przerwany przebieg wznawia ta sama komenda. Zestawów mutacji nie uruchamiaj równolegle z czymkolwiek: najdłuższe pliki prób przekraczają wtedy limit, a limit nie jest wynikiem.

Potem Twoje własne zestawy, bez zmian: Zero Ghosts, `rc2-gate`, `black-box`, `heritage/odbior-complete.py`.

## 2. Gdzie szukałbym błędów

Od najbardziej ryzykownych:

1. **Kopie z wcześniejszego wydania** (`hosting/kopie.mjs`: `usunPonownie`, `oddajBudowe`; `dane-osobowe.mjs`: `usunWiersze`). Nowszy kod usuwa osobę ze starej kopii i oddaje jej dawną budowę. Czy brakująca kolumna czytana jako NULL może kogoś przepuścić? Co po nagłym wyłączeniu między usunięciem a oddaniem budowy?
2. **Powrót między wydaniami** (`hosting/wydania.mjs`: `cofnij`). Konto usunięte przed aktualizacją, po niej i w trakcie. Rejestr z innego serwera. Druga lokalizacja, która widziała więcej.
3. **Licznik „Dla Fabianka”** (`migracja/biegi.mjs`, `licznik.mjs`). Ten sam bieg z trzech źródeł, biegi przy północy i zmianie strefy, dwa równe biegi jednego dnia, poprawka po obu stronach, plik uruchomiony dwa razy i przerwany w połowie. Czy da się dostać kilometry dwa razy albo zgubić bieg bez śladu w raporcie?
4. **Rozmowa z własnym tekstem.** Zmiana trenera, cofnięcie i ponowienie zgody, dwie organizacje, znaczniki HTML, treść po usunięciu konta w bazach, kopiach i cudzej kopii danych.
5. **Regulamin.** Każda droga wejścia, także otwarta strona w chwili zmiany treści, odnowienie sesji i rola operatora platformy.
6. **GPX.** Plik nakładający się z zegarkiem, telefonem i starą aplikacją. Ujemne i ogromne wartości. Organizacja, której operator cofnął dopuszczenie w trakcie.
7. **Awatar.** Widoczność przy profilu prywatnym, blokadzie i po odrzuceniu. Podmiana pliku w paczce z przejścia.
8. **Studio a treningi.** Czy wizyta, karnet albo World mogą dodać kilometry, odznakę albo postęp akcji?
9. **Rozmowa pod treningiem** (`rozmowa-treningu.mjs`). Kto widzi notatkę po zmianie trenera, cofnięciu i ponowieniu zgody, wycofaniu i przywróceniu treningu, w kopii danych i po usunięciu konta każdej ze stron.
10. **Jeden plan** (`platforma.mjs`, `terminy.mjs`). Czy da się jeszcze zapisać drugi plan starą drogą i czy trener, grupa, żywienie i prowadzenie mobilności widzą ten sam tydzień.
11. **Inne aktywności** (`dziennik-aktywnosci.mjs`). Czy rower albo siła mogą trafić do kilometrów biegowych, odznak albo akcji.
12. **Jedno wykonanie planu** (`wykonanie.mjs`, `plan-zawodnika.mjs`: `realizacja`). Czy da się doprowadzić do tego, że Historia, raport okresu i „Plan i wykonanie” mówią o jednym treningu co innego: zawodnikowi, trenerowi, po zmianie zgody i po wycofaniu biegu.
13. **Warsztat trenera** (`warsztat.mjs`, `zespol-trenera.mjs`). Plan dla wielu osób naraz, cofnięcie, zastąpienie, dwa urządzenia trenera, zawodnik, który w tym czasie coś zrobił albo cofnął zgodę. Kto poza autorem zobaczy notatkę, także w kopii danych i w błędach serwera.
14. **Forma i sygnały** (`forma.mjs`, `analiza.mjs`, `METODOLOGIA-FORMY.md`). Policz CTL, ATL i TSB własnym programem na tym samym dzienniku. Czy z liczb albo sygnałów trener odczyta ocenę, której mu nie pokazano. Czy brak danych gdzieś udaje zero.
15. **Dziennik żywieniowy i jadłospis** (`dziennik-jedzenia.mjs`, `mikro.mjs`, `jadlospis.mjs`). Wpis za dawny dzień, zmiana z dwóch urządzeń, usunięcie, cofnięcie zgody i kopia danych. Czy trener może dostać cokolwiek, zanim zapowie to treść zgody.
16. **Plan bez trenera** (`samodzielny.mjs`). Generator, kopia tygodnia i cofnięcie całości, gdy w tym czasie coś zmienił trener, drugie urządzenie albo import. Czy trener widzi start zapisany przed jego zgodą.
17. **Dawny plan i dawne treningi inne niż bieg** (`migracja/plan-dawny.mjs`, `terminy.mjs`: `zDawnych`, `dziennik-aktywnosci.mjs`: `zDawnych`). Dwa wczytania, między nimi zmiana w obu aplikacjach, zamiana dni, skasowany trening, zmiana trenera. Czy słowa trenera mogą zginąć, a rozliczenie i tak być zielone.
18. **Plan na zegarek** (`plan-zegarka.mjs`, `intervals.mjs`). Zerwane połączenie w każdym miejscu wysyłki, odwołanie, przełożenie i rozłączenie w tej samej chwili, dwie organizacje, drugi trener. Czy w kalendarzu osoby może zostać trening, o którym One nie wie, i czy ruszamy cokolwiek, czego nie wysłaliśmy.
19. **Rozmowy i zdjęcia** (`rozmowy.mjs`). Dostęp po zerwanej znajomości, blokadzie i zmianie profilu, zdjęcie po numerze, metadane, zgłoszenie i decyzja moderatora we własnej sprawie, limity.
20. **Starty** (`zawody.mjs`, `samodzielny.mjs`, `migracja/wczytaj.mjs`). Zapis z dwóch miejsc, zmiana terminu i odwołanie, wypisanie w starej aplikacji między dwoma wczytaniami. Czy ktoś dostanie dwa starty na te same zawody albo straci swój.
21. **Zakres odczuć.** Konta sprzed fazy II mają zgodę na plan i treningi. Czy na każdym ekranie i w każdym poleceniu trener przestał widzieć oceny i notatki, a zawodnik wie, dlaczego i gdzie to zmienić.
22. **Dane bez zatwierdzonego tekstu** (`convergence/zdrowie.mjs`: `dostepna`, `convergence/zgody-ai.mjs`, `brama-ai.mjs`, `genesis/zdarzenia.mjs`: `ZAKRESY_MIGRACJI`). Regeneracja i AI mają zgody w Genesis, ale w wydaniu są zamknięte. Czy jakąkolwiek drogą da się taką zgodę udzielić, zapisać takie dane, pokazać je trenerowi albo zawołać model. Czy przejście ze starej aplikacji dalej liczy te same skróty.
23. **Wkład do akcji po usunięciu konta** (`heritage/akcje.mjs`, hak `przedUsunieciem` w `convergence/dane-osobowe.mjs` i `hosting/kopie.mjs`). Usunięcie, ponowienie, przerwanie w połowie, odtworzenie dalekiej kopii. Czy suma może się zmienić albo wskazać osobę. Licznik nie jest jeszcze podłączony do serwera (M-12).
24. **Zgłaszanie bólu** (`bol.mjs`, `widok-bol.mjs`). Bez zatwierdzonego tekstu zamknięte w Becie, w laboratorium otwarte. Trener bez zakresu, z zakresem, ale bez zgody na treningi, i po zmianie trenera. Czy panel, poranny przegląd, forma albo raport zdradzają komuś bez zakresu, że ktoś zgłosił ból. Czy jakikolwiek ekran ocenia, rozpoznaje albo doradza.
25. **Profil sportowy i porównywarka** (`profil-sportowy.mjs`, `porownywarka.mjs`). Czy z odmowy da się odczytać decyzję drugiej osoby. Blokada, zerwana znajomość i prywatny profil przy otwartym porównaniu. Trener porównujący kogoś z okresu sprzed zgody. Porównywarka zawodników nie miała podłożonych danych w odbiorze prywatności.
26. **Pamięć panelu trenera** (`pamiec-osob.mjs`, `zespol-trenera.mjs`). Czy wynik policzony przed cofnięciem zgody, zmianą trenera, usunięciem konta albo zapisem z drugiego procesu może zostać pokazany później. Północ, nowa tabela, dwieście osób naraz.

27. **Cykl życia zgody zdrowotnej** (`genesis/most-one.mjs`: `poczatkiZakresow`, `platforma.mjs`: `poczatekZakresu`, opis i ograniczenia: `CYKL-ZGODY.md`). Pierwsze nadanie zakresu obejmuje nowe dane, ponowne nie odsłania dawnych, nowy trener niczego nie dziedziczy. Czy trener dostanie coś sprzed zgody inną drogą niż ekran tej osoby: panel, raport, analiza, cele żywieniowe, liczniki, odpowiedź serwera z dniem sprzed zgody. Czy ekran zawodnika mówi to samo, co trener naprawdę widzi. Co z danymi z tej samej milisekundy, po restarcie, po odtworzeniu kopii i po cofnięciu zegara serwera.

## 3. Moje zmiany w cudzych plikach, do przyjęcia albo odrzucenia

| Plik | Zmiana | Czyj |
|---|---|---|
| `.github/workflows/one-izolacja.yml` | jedyny plik poza `one/`. Bramka izolacji Klaudiusza II z dodatkowym krokiem: role każdego polecenia (`macierz-rol.mjs`, `uprawnienia-rejestr.json`) | prywatność |
| `one/heritage/wspolny.mjs` | przy trwającej akcji odnośnik do żywego licznika, a liczba podpisana dniem przejścia. W Becie dawne zawody pokazują tylko to, co minęło | Astra Cloud |
| `one/widok-treningow.mjs`, `one/rozmowa-treningu.mjs`, `one/convergence/tozsamosc.mjs` | bez zakresu odczuć ekran nie mówi już „Trener widzi ten wpis”, a trener dowiaduje się, że nie ma tej zgody. Zawodnik może ją dać od razu pod zgodą na zapisywanie (`centrum.mjs`) | Feature Parity II, prywatność |
| `one/plan-importu.mjs` | bieg ze starej aplikacji zalicza zadany trening tak samo jak bieg z zegarka | lokalna Astra |
| `one/widok.mjs`, `one/widok-fit.mjs` | lista „Moje wpisy FIT i GPX” pokazuje też biegi GPX bez planu, prosto z dziennika (RA3-WIN-01) | lokalna Astra |
| `one/styl.css` | kolor odnośników w treści | lokalna Astra |
| `one/world/swiat.mjs` | World 2.0 bez karty graficznej rysuje się jak Low, wykrywanie z poprawki RC2 | Astra Cloud |
| `one/panel.mjs`, `one/widok.mjs` | menu Signature bez Czesława Next i World, bo otwiera je wyłącznie Laboratorium. Ikony dla Dziennika treningów i Generatora planu | Astra Cloud |
| `one/styl.css` | pola ręcznego wpisu mieszczą się w telefonie 390 px razem z czcionką Signature | Astra Cloud, lokalna Astra |
| `one/rozmowa-treningu.mjs`, `one/widok-treningow.mjs` | odpowiedź trenera zostaje przy wycofanym treningu | Feature Parity II |
| `one/wykonanie.mjs`, `one/plan-zawodnika.mjs`, `one/okres.mjs`, `one/widok.mjs` | Historia i raport okresu biorą wynik z projekcji „Plan i wykonanie”. Automat nie poprawia wyboru zawodnika w bramce importów | Operation One, etap 1 |
| `one/warsztat.mjs`, `one/widok-trenera.mjs` | cofnięcie i zastąpienie całego planu omija treningi już zrobione | Operation One, etap 2 |
| `one/panel.mjs` | start trenera pokazuje też treningi dopisane przez zawodnika | lokalna Astra, Operation One |
| `one/terminy.mjs`, `one/dziennik-aktywnosci.mjs`, `one/widok-treningow.mjs` | wejście dla dawnego planu i dawnych treningów innych niż bieg. Zasady dnia, wersji i zgody te same, co przy zwykłym zapisie | lokalna Astra, Operation One |
| `one/samodzielny.mjs`, `one/widok-startow.mjs` | dawny cel bez dystansu na ekranie Starty (`dawneCele`, „Uzupełnij dystans”) | Operation One, etapy 5 i 7 |
| `one/dziennik-jedzenia.mjs`, `one/widok-zywienia.mjs` | cele z dni sprzed zgody na żywienie nie wychodzą do trenera, a jego ekran odróżnia dzień zakryty od pustego | prywatność, Operation One |
| `one/pomiar-biegu.mjs`, `one/odczucia.mjs` | przy biegu z planu zawodnik widzi, że trener nie ma oceny sprzed zgody i że pokaże ją ponowny zapis | prywatność, lokalna Astra |
| `one/convergence/proba-aktualizacji.mjs` | po aktualizacji słowa zawodnika dla trenera czekają na zgodę na odczucia i na ponowny zapis. Próba to nazywa i sprawdza, że nic nie zginęło | prywatność |
| `one/heritage/wspolny.mjs`, `one/heritage/spolecznosc.mjs` | kilometry i czas zamiast metrów i sekund. Nowy wpis z treningu brzmi „Trening · 12 km”, dawne zostają | Astra Cloud |
| `one/panel.mjs`, `one/widok.mjs`, `one/widok-fit.mjs`, `one/styl.css` | menu w stałych grupach, „Wróć” do poprzedniego ekranu, poranny przegląd, ból, profil i porównywarka, jednostki | lokalna Astra, Astra Cloud |
| `one/platforma.mjs`, `one/plan-importu.mjs`, `one/wykonanie.mjs` | trzy odczyty dla panelu i porównywarki, zapamiętane daty. Zasady bez zmian | lokalna Astra |
| `one/dziennik.mjs`, `one/bramka-fit.mjs`, `one/heritage/one.mjs` | przypisanie do planu nie jest poprawką pomiaru i nie wchodzi do społeczności (`PROBA-WYBOR-BIEGU.md`) | lokalna Astra, Astra Cloud |

## 4. Co jest warunkiem PASS

- Wszystkie bramki zielone na jednym SHA, w kompletnym środowisku, z logami. Bramka bez dowodu w logu jest niezaliczona.
- Usunięte konto nie wraca żadną drogą i nie zostaje w żadnej kopii, także zrobionej przez wcześniejsze wydanie.
- Żaden trening nie liczy się dwa razy: w dzienniku, w społeczności i w liczniku akcji.
- Nikt nie czyta cudzych danych: nowy trener, właściciel, operator, zawodnik z innej organizacji.
- Braki funkcjonalne z `RC3.md` są opisane zgodnie z prawdą. Jeśli znajdziesz brak, którego tam nie ma, to usterka odbioru.

## 5. Czego nie uznawać za dowód

Zielonych testów autora. Prób na danych syntetycznych jako odbioru Windows, Androida, iPhone'a, zegarka, OBS ani prawdziwego serwera. Wyniku na innym SHA.
