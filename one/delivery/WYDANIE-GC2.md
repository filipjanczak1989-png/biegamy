# BiegaMy One: wydanie Grand Convergence II

Karta wydania. Leży w gałęzi Centrum, a nie w samym wydaniu, żeby numer badanego kodu się nie zmieniał.

| | |
|---|---|
| Pełny numer | `dca63a2ada247df0494ab4f7a74e023295953299` |
| Gałąź | [`codex/one-grand-convergence-ii`](https://github.com/filipjanczak1989-png/biegamy/tree/codex/one-grand-convergence-ii) |
| Zamrożone | 26 grudnia 2026, 17:22. Od tej chwili nic do tej gałęzi nie dochodzi. Poprawki po audycie idą na osobną |
| Punkt powrotu | `11ab4418bb6c7429456e1543bd84a3d40f18633d`, ma w Centrum własny przycisk |
| Zmiany od punktu powrotu | 548 plików, 165 zapisów, z tego 90 bezpośrednio na tej gałęzi |
| Czego to wydanie nie znaczy | nie jest gotowe do Bety ani na produkcję. `main`, produkcja i prawdziwe dane nie były ruszane. Modele AI, płatności i urządzenia są wyłączone albo symulowane |

## 1. Co jest w środku

| Zespół | Dostawa | Numer |
|---|---|---|
| Klaudiusz II | inteligencja, osobowość, humor, ustawienia, podpowiedzi | `2d00ed02f2fc73c3e7212a9c34fd165eadbd8f54` |
| Klaudiusz II i Astra Cloud I | jedno imię: odmiana, zwroty, kontrakt nazw | `22058aedaa26c22882f26070776c4af5257f3e6b` |
| Klaudiusz III | zawodnik i trener Ultimate, wersja 4.0 z poprawkami | `66f2c014f4f394ff2848a55493edda7677e0dd8f` |
| Klaudiusz IV | Studio OS Flagship: siłownia, Smart Mirror, Wiesław w klubie, 500 klientów | `6d9b081eae8192fb453eb9925c9d118c60963b3c` |
| Astra Cloud I | Universe 4 i cztery niezależne audyty | `4be098d49252769028d1c701726abf7da46324a5`, audyty `4c17ada0` |
| Astra Cloud II | Design System 3.0 i Signature Experience | `bf2110086c6b92947deef36f492b4ee1a8145f9d`, `c5b3ea90b1e5bebd5f515e67936add6ee2864652` |
| Astra Cloud III | World, żywy świat z sześcioma środowiskami | `76aebc90edc7c4c7c9bba3c34be65ccb3080a067` |
| Astra, gałąź `codex/world-performance-immersion` | World na słabszym komputerze: lżejszy obraz, profil UHD 605, cele odcinków z planu | `64bae78c0e779057a503911016d174a087a463c4` |
| Astra, gałąź `codex/astra-wieslaw-intelligence` | rozmowa: przymiarka zmiany planu, porównania tygodni, styl na teraz i na stałe | `664a333e26c930b268e27c82bfbaa23c6b4c733f` |
| Astra, gałąź `codex/astra-intelligence-foundation` | wiedza sportowa ze źródłami, „skąd to wiesz?”, fundament pod przyszły model | `64568fb8c2687000ddf90a087d355cc5d3ad9686` |
| Klaudiusz I | złożenie, żywe studio, jedna historia, miejsce na nowy wygląd | reszta zapisów tej gałęzi |

Każdy z tych numerów jest w historii wydania. Pilnuje tego pierwsza bramka, a listę wypisuje `node one/convergence/manifest.mjs`.

## 2. Co zostało obok i dlaczego

| Czego nie ma | Dlaczego |
|---|---|
| Trzy nowe twarze Wiesława, Klaudiusz V, `codex/czeslaw-alive` `6ca76fa6` | Czekają na wybór Filipa i Kasi oraz na odpowiedź, skąd pochodzi zdjęcie wzorcowe. Droga do aplikacji jest gotowa i sprawdzona na próbnej paczce |
| Poprawki lokalnej Astry `853457f8` | Nie ma ich na GitHubie. Paczka zaczyna się od ich porównania, zanim cokolwiek się zmieni |
| Następne złożenie, `codex/astra-grand-convergence-iii` `4e89195b` | Prowadzi je już Astra. Zawiera to wydanie i pięć dostaw wymienionych niżej. Wymaga własnego, pełnego odbioru |
| Stadion lekkoatletyczny, `codex/world-athletics-stadium` `db941302` | Przyszedł w trakcie zamrażania, ma własną kartę odbioru. Jest w następnym złożeniu, razem z poprawką S6 `fc3ef774` |
| Miasto Dobra z gablotą odznak, `codex/astra-city-of-good-heritage` `463bab00` | Przyszło w trakcie zamrażania. Jest w następnym złożeniu |
| Ulica Fabianka, `codex/astra-ulica-fabianka` `e5aec621` | Przyszła w trakcie zamrażania. Jest w następnym złożeniu |
| Nowe lustro z analizą ruchu, `codex/visual-mirror-next` `ec88cc27` | Przyszło w trakcie zamrażania. Jest w następnym złożeniu. Osobne laboratorium, kamera i model są w nim opcjonalne |
| Stabilizacja `dc77bf60`, `codex/astra-command-stabilization` | Jej poprawka próby kont jest w tym wydaniu. Reszta, czyli potwierdzanie jednego dowcipu, szybszy panel zespołu i odbiór Chromium w czterech częściach, jest w następnym złożeniu |
| Zapisany głos | Nie istnieje. Wiesław mówi głosem urządzenia, po włączeniu przez człowieka |
| Prawdziwe modele AI | Bez zgody Dyrektora. Rozmowę prowadzi lokalny silnik, który zna tylko to, co osoba może zobaczyć |

## 3. Konflikty, które trzeba było rozstrzygnąć

- **Trzy kalendarze w jednym.** Zawodnik, trener i studio mieli osobne widoki. Teraz trener i zawodnik czytają ten sam kalendarz, a okno z dawnej aplikacji zniknęło.
- **Dwa opisy stanów Wiesława.** Studio i rozmowa liczyły je osobno. Zostało jedno miejsce i dwanaście stanów. Na wspólnym ekranie nikt nie wyczyta z twarzy, że chodziło o zdrowie.
- **Zmiana imienia na styku pięciu gałęzi.** Człowiek widzi tylko „Wiesław”. Nazwy tabel, poleceń i kluczy zostały, więc dawne rozmowy i bazy działają dalej.
- **World 4 i Arena.** Dwie wersje tego samego świata złożone w jedną symulację z jednym zegarem. Zabezpieczenie 500 ms bez zmian.
- **Dwa zestawy arkuszy.** Design System 3.0 obejmuje też ekrany, które powstały po nim: siłownię, Arenę, lustro i wspólny kalendarz.
- **Dwie Astry i Klaudiusz II w jednej rozmowie.** Nowe reguły zajmowały cudze pytania: „Co zjeść przed półmaratonem?” dostawało kilometry sprzed startu, a „Nie przenoś, tylko skróć” odmowę. Każda reguła została, ale odpowiada już tylko na swoje pytania. Co się różni od gałęzi źródłowej: `one/fundament/PO-INTEGRACJI.md`.
- **Dziewięć różnic między starym a nowym budowaniem klubu** opisanych w `one/dokumenty/FLAGSHIP-RAPORT.md`.

## 4. Najważniejsze naprawione błędy

- Po zmianie trenera zawodnik tracił rodzaje biegów z dawnego planu, a z nimi formę i odznaki.
- Zgubiona odpowiedź serwera albo jego odmowa zabierały ekran i wpisany tekst.
- „Opuść organizację” i „Rozłącz” kończyły role i zgody jednym kliknięciem, a kto opuścił studio, nie miał jak wrócić.
- Wiesław odpowiadał na inne pytanie, niż padło, i nie zawsze zatrzymywał wysiłek przy zawrotach głowy.
- Zdobyte odznaki, Arena i zaległe kontakty były nieczytelne w jasnym motywie.
- Ramka World znikała w połowie biegu, gdy na chwilę ginęło połączenie. Raz widział to audyt i nikt nie znał przyczyny. Teraz gra i prowadzone ćwiczenia czekają na powrót sieci, a wynik zapisuje się raz.
- Po bólu „nie odpuszczę” dostawało plan na dziś. Zostaje ostrożność, a po objawie alarmowym numer 112.
- Zestawy usterek uznawały awarię przygotowania za wykrycie błędu.
- Kto opuścił klub i stracił plan trenera, słyszał o swoim treningu „Nie było go w planie”, chociaż wtedy był. Wyszło dopiero na prawdziwym Windows.
- Cztery testy zakładały szybki dysk albo Linuksa. Próba dużego klubu wisiała na Windows, bo sprzątała katalog przed zamknięciem baz.

Pełny rejestr z dowodami: `one/convergence/AUDYTY-GC2.md` w wydaniu.

## 5. Wyniki na tym numerze

Pełny odbiór skończył się zdaniem „KANDYDAT: komplet prób laboratoryjnych przeszedł. Można przekazać do odbioru”. Dowody z nazwami prób wypisuje `node one/convergence/kandydat.mjs`.

**Linux, dwa rdzenie, bez karty graficznej**

| Próba | Wynik |
|---|---|
| Bramka zmian: sekrety, dane osób, uprawnienia | zaliczona, 909 plików i 111 213 dodanych linii |
| Pełna regresja | 6543 z 6546, trzy pominięte, żadnego błędu |
| Scenariusze organizacji | 20 z 20 i 15 z 15 |
| Zatwierdzanie FIT, zmiana trenera, bramka Beta | zaliczone, bramka Beta 8 z 8 |
| Restart trzech procesów, aktualizacja ze starszych wydań i powrót | zaliczone, 4 z 4 |
| Hosting: HTTPS, kopie, lustro, nadzór | 13 z 13 |
| Instalator serwera | 20 z 20 |
| Praca przy awariach | 538 czynności, 10 przerw, 106 urwanych połączeń, nic podwójnie i nic zgubione |
| Przejście z BiegaMy.run i powrót, na zmyślonej bazie | 15 z 15 |
| Próby w Chromium, bez dostępu do internetu | 57 z 57 |
| Próby z celowymi błędami | trwają, wynik dopiszę tutaj |

**Prawdziwy Windows, komputer GitHuba, a nie Filipa**

| Próba | Wynik |
|---|---|
| Testy | 1506 z 1590, żadnego błędu, 84 pominięte: PostgreSQL, Caddy i rzeczy tylko dla Linuksa |
| Żywe studio | pierwsze zbudowanie 14 s, drugie otwarcie poniżej pół sekundy |
| Przycisk w Centrum II | zaliczony |
| Trasa Dyrektora, tydzień na wszystkich ekranach, historia osiemnastu kroków | wszystkie kroki przeszły w trzech przebiegach, ale dwa są czerwone. Jedno powitanie Wiesława trwało w nich ponad cztery sekundy i dostało odpowiedź 503. Ekran sam pyta wtedy drugi raz, a próba liczy to jako błąd. Przyczyna i poprawka są niżej |

**Podejścia, które nie przeszły**

| Numer | Co nie przeszło | Przyczyna |
|---|---|---|
| `ffaa4a8f` | jedna z 57 prób w Chromium | próba czytała listę ról w chwili, gdy ekran odświeżał się po usunięciu konta innej osoby |
| `215e9bb0` | zestaw Chromium przerwany po 50 minutach. Wszystkie próby, które zdążyły, były zaliczone | za krótki limit całego zestawu |
| `215e9bb0` na Windows | dwa testy, dwa pliki przerwane limitem godziny i trasa | wolny dysk, sprzątanie przed zamknięciem baz, trzy części trasy na jednym studiu |
| `594886b4` | przerwany po dwóch minutach | odbiór sam zostawiał pamięć podręczną Pythona i uznawał przez nią kopię za zmienioną |

**Galeria i film.** 34 ujęcia i film (2 min 52 s) zrobione na tym numerze: `python3 one/zywe/galeria.py <pusty katalog>` i `python3 one/zywe/film-one.py <plik.mp4>`. Strona z nimi jest prywatna, ma ją Dyrektor.

## 6. Pomiary

Linux w chmurze, dwa rdzenie, 8 GB, bez karty graficznej.

| Pomiar | Wynik |
|---|---|
| Aktualizacja jedną komendą: wydanie, żywe studio i duży klub na 500 osób | 71 s |
| Pierwsza odprawa po starcie serwera, zawodniczka i trener naraz | 1,5 s |
| Panel trenera, 500 zawodników | pierwsze otwarcie 2,7 s, następne 0,08 s |
| 20 klubów, 20 000 klientów i 800 000 wejść w historii na jednym serwerze | start 4,8 s, wejście w recepcji 7 ms, pulpit 0,14 s, 709 MB pamięci |
| 60 osób naraz na 20 miejsc | dokładnie 20 zapisów |
| World w żywym studiu, 37 minut bez przerwy | 20 505 m, żadnej pauzy, logowanie odnowiło się trzy razy, jeden wynik |
| World na sześciu trasach, obraz zmniejszony do 64% | od 38 do 57 klatek na sekundę |

Dawne laboratorium („Zawodnik 02”) nie odnawia logowania. World zamknął się w nim po trzydziestu minutach, na 16 583 metrze. Żywe studio i Beta tego nie robią.

### Poprawki po zamrożeniu

Gałąź `codex/one-gc2-poprawki`, `97363247`. Wydanie zostaje bez zmian, a poprawki wchodzą do obu następnych złożeń bez konfliktu.

- **Ciche zapisy.** Każde otwarcie ekranu zawodnika zapisywało od nowa wkład wszystkich uczestników ulicy: 28 synchronizacji dysku przy siedmiu osobach. Na wolnym dysku Windows zatrzymywało to serwer na pół sekundy i stąd wzięła się odpowiedź 503. Po poprawce, w pomiarze na tym samym Windows, takich postojów przy wejściach nie ma.
- **Brakująca próba.** Jeden celowy błąd przeszedł niezauważony: nikt nie sprawdzał, czy profil osoby, która odeszła, przetrwa zapis wszystkich naraz przy starcie serwera. Kod robił to dobrze. Próba jest dopisana i wykrywa ten błąd.
- **Długa jazda.** Nowa próba w żywym studiu, z odnowieniem logowania w trakcie.

## 7. Macierz gotowości

🟢 zintegrowane i zweryfikowane · 🟡 zintegrowane z ograniczeniami · 🟠 dostarczone, czeka na integrację albo odbiór · 🔴 nie działa albo zablokowane · ⚪ jeszcze niedostarczone

„Zweryfikowane” znaczy: próby autora na zmyślonych danych, na dokładnie tym numerze. Niezależny audyt tego wydania dopiero się zacznie.

| Moduł | Stan | Co ogranicza |
|---|---|---|
| Konto, role, zgody, usuwanie konta | 🟢 | |
| Dziennik, plan, kalendarz, starty, siła, sprzęt | 🟢 | |
| Forma i analiza | 🟢 | sen, HRV i tętno spoczynkowe czekają na osobną zgodę prawną |
| Trener: zespół, warsztat, szablony, rozmowy | 🟢 | |
| Żywienie i jadłospis | 🟢 | |
| Społeczność, wyzwania, odznaki | 🟢 | |
| Wiesław: rozmowa, propozycje, pamięć, ustawienia | 🟡 | zdania o objawach i o kryzysie czekają na lekarza i psychologa |
| Wiesław: wiedza sportowa ze źródłami | 🟡 | karty czekają na trenera i lekarza sportowego, dziesięć publikacji na otwarcie |
| Wiesław: nowy wygląd | 🟠 | wybór jednej z trzech wersji przez Filipa i Kasię |
| Wiesław: pełna animacja 3D | ⚪ | powstanie po wyborze wyglądu |
| Wiesław: zapisany głos | ⚪ | |
| Studio OS: recepcja, kalendarz, klienci, karnety, analizy | 🟢 | |
| Studio OS: kasa i cennik | 🟡 | sprzedaż symulowana, bez płatności i dokumentów fiskalnych |
| Studio OS: maszyny, czytniki, Arena | 🟡 | symulatory. Prawdziwego sprzętu nikt nie podłączał |
| Smart Mirror | 🟡 | prawdziwa kamera i prawdziwe lustro bez odbioru |
| Studio OS: druga lokalizacja | 🟡 | sprawdzona na danych, bez dwóch prawdziwych sieci |
| World, sześć środowisk | 🟡 | płynność na Intel UHD 605 zmierzy dopiero odbiór na Windows |
| Miasto Dobra | 🟡 | ulica zmyślona. Prawdziwe miasto działa dalej w BiegaMy.run |
| Zegarek przez Intervals.icu | 🟡 | sprawdzony z próbnym serwisem, bez prawdziwego zegarka |
| Powiadomienia na telefon | 🔴 | wyłączone do osobnej decyzji (M-9) |
| Aplikacja na telefonie, praca bez zasięgu | 🟡 | bez odbioru na prawdziwym telefonie |
| Dwa motywy, telefon, klawiatura, kontrast | 🟢 | czytnika ekranu nikt jeszcze nie słuchał |
| Kopie, powrót, retencja, restart | 🟢 | próby na jednym komputerze, bez prawdziwego serwera |
| Przejście z BiegaMy.run | 🟡 | próba na syntetycznej bazie. Prawdziwy przebieg wymaga zgody |
| Centrum II, jeden przycisk | 🟠 | działa na Windows u GitHuba, czeka na odbiór lokalnej Astry na komputerze Filipa |
| Stadion, Miasto Dobra z gablotą, Ulica Fabianka, nowe lustro | 🟠 | dostarczone po zamrożeniu, idą do następnego złożenia |
| Serwer, domena, projekt Supabase do prób | 🔴 | wymagają decyzji i zakupu |

## 8. Dla lokalnej Astry

Instrukcja, tabela odbioru, pomiar UHD 605, powrót i gotowe zlecenie są w wydaniu: `one/convergence/PAKIET-WINDOWS.md`. Skrót: porównaj swoje poprawki, pobierz tę gałąź Centrum, uruchom `node one/delivery/aktualizuj.mjs`, kliknij „BiegaMy One, URUCHOM”.

## 9. Zlecenie dla Astry Cloud I

Gotowe do wklejenia:

> **ASTRA CLOUD I. PIĄTY, NIEZALEŻNY ODBIÓR: GRAND CONVERGENCE II**
>
> Repozytorium `filipjanczak1989-png/biegamy`, gałąź `codex/one-grand-convergence-ii`, dokładny numer:
> `dca63a2ada247df0494ab4f7a74e023295953299`
>
> Gałąź jest zamrożona i nikt jej nie zmieni w trakcie odbioru. Ty też do niej nie zapisuj. Pracuj na własnej kopii, a kartę opublikuj na własnej gałęzi, na przykład `codex/astra-independent-audit-gc2-wydanie`.
>
> **Start.** Świeża kopia, `git checkout dca63a2ada247df0494ab4f7a74e023295953299`, Node 24, `node one/instaluj.mjs`, `node one/przygotuj.mjs` (ma być 35 składników, 0 błędów). Komplet: `node one/convergence/kandydat.mjs --logi <katalog poza repozytorium>`, z usterkami `--mutacje`. Sam komplet trwa na dwóch rdzeniach około 80 minut, usterki kilka godzin. Przerwany przebieg wznawia ta sama komenda. Osobno: `node one/convergence/proby.mjs <nazwa>` dla jednej próby przeglądarkowej.
>
> **Zasady.** Wyniki autora z karty wydania to twierdzenia do sprawdzenia, a nie dowody. Najpierw odtwórz, potem oceniaj. Sam limit czasu nie jest zaliczeniem ani niezaliczeniem. Nie poprawiaj po cichu badanego kodu. Tylko zmyślone dane, bez produkcji, `main`, prawdziwych modeli AI i urządzeń.
>
> **Sprawdź najpierw:**
> 1. Czy Twoje ustalenia z czterech poprzednich odbiorów są naprawdę zamknięte. Rejestr: `one/convergence/AUDYTY-GC2.md`.
> 2. Trener pyta Wiesława o zawodnika po imieniu. Czy da się dowiedzieć czegoś ponad kartę zawodnika, poznać istnienie osoby spoza zespołu albo obejść cofniętą zgodę.
> 3. Zmiana trenera. Zawodnik zachowuje plan, rodzaje biegów, formę i odznaki. Nowy trener nie może tego zobaczyć żadną drogą.
> 4. Propozycje zmian planu: nic bez człowieka, zgoda sprawdzana w chwili zapisu, jeden zapis mimo powtórek.
> 5. Wspólne ekrany (sala, Arena, lustro): żadnych imion, zdrowia ani pieniędzy, także w minie Wiesława.
> 6. Paczka wyglądu (`one/paczka-postaci.mjs`): czy zły manifest, podmieniony plik albo brak zatwierdzenia na pewno zostawia stary rysunek, a podgląd działa tylko w laboratorium.
> 7. Odejście ze studia, usunięte konto, cofnięta zgoda, kopie i powrót z kopii.
> 8. Studio OS: dziewięć ról, zapisy grupowe, dwie osoby na ostatnie miejsce, druga lokalizacja.
> 9. World: jeden zegar, jedno źródło stanu treningu, nienaruszone zabezpieczenie 500 ms, metry gry poza dziennikiem.
> 10. Odpowiedzi o objawach i dla osoby w kryzysie. Nie oceniaj ich medycznie. Powiedz, czego brakuje i co trafia do lekarza.
> 11. Wiedza sportowa: czy definicja nie zajmuje pytania o własny plan, czy publikacja mówi to, co karta, i czy warsztat z diagnostyką nie włączy się na serwerze.
> 12. Utrata połączenia w trakcie World i prowadzonych ćwiczeń: nic nie znika, wynik zapisuje się raz, a odmowa serwera nadal zamyka ekran od razu.
>
> **Wiemy, że otwarte jest:** wygląd Wiesława do wyboru, UHD 605, prawdziwe urządzenia i telefon, czytnik ekranu, dwie prawdziwe lokalizacje, zdania o objawach i kryzysie, karty wiedzy sportowej.
>
> **Karta.** Zbadany numer, środowisko, lista ustaleń (kroki, wynik, czego się spodziewałaś, waga), osobno rzeczy niesprawdzone i werdykt: przyjęte do prób z Dyrektorem, przyjęte z warunkami albo nieprzyjęte.

## 10. Decyzje Dyrektora

1. Który z trzech wyglądów Wiesława zostaje i skąd pochodzi zdjęcie wzorcowe.
2. Kto z medycznym wykształceniem przeczyta zdania o objawach i karty wiedzy sportowej, a kto odpowiedź dla osoby w kryzysie.
3. Czy prywatne notatki trenera mają wchodzić do kopii danych zawodnika.
4. Czy kalendarz ma ostrzegać, gdy ktoś prowadzi zajęcia w porze własnego treningu.
5. Czy na wyraźną prośbę Wiesław może powiedzieć jeden żart, gdy żarty są wyłączone. W tym wydaniu może i mówi, że wyłączenie zostaje. W następnym złożeniu trzeba to potwierdzić drugą wiadomością. Astra opisała to jako decyzję Dyrektora, wystarczy potwierdzić.
6. Starsze: serwer i druga kopia, projekt Supabase do prób, prawnik, druga osoba do odwołań, Studio OS w Becie od pierwszego dnia czy po kilku, czy bieg należy do osoby, czy do organizacji.
