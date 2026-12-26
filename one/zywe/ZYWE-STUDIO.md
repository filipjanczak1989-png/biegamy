# Żywe studio: jedno wejście do całego One

Jedno polecenie otwiera BiegaMy One takie, jakim ma być: studio pełne ludzi, trener z zespołem, zawodnicy z planem, Wiesław, Jezioro Świetlik i rosnące Miasto Dobra. Ludzie, nazwiska i treningi są zmyślone. Wszystko działa na jednym komputerze i tam zostaje.

```bash
node one/instaluj.mjs                                # raz, składniki wydania
node one/zywe/start.mjs --zegarek --port-8191        # otwórz adres, który się wypisze
```

Za pierwszym razem studio buduje dziesięć tygodni historii. Trwa to około 20 sekund, tyle samo na Linuksie i na Windows Server w GitHubie. Każdy następny start dogania dni, w których studio było wyłączone: ludzie trenują, trener planuje następny tydzień i ogłasza kolejne zawody, zajęcia się odbywają. Trening Filipa z dnia, w którym studio zamknięto przed wieczorem, dopisuje się sam, jeśli nikt go nie wpisał.

## Flagship: pełna inteligentna siłownia

```bash
node one/zywe/start.mjs --flagship
```

„BiegaMy Smart Fitness — Flagship Studio”: 500 klientów, 26 osób zespołu: 15 trenerów, 5 osób recepcji, 2 menedżerów, 2 techników, księgowość i właścicielka, a do tego administratorka. 12 bieżni, 10 rowerów, 6 orbitreków, 4 wioślarze, 20 stanowisk siłowych, 4 lustra, 3 sale, 5 ekranów i 2 recepcje. W historii są też plany siłowe i treningi przed lustrem, a Wiesław ma swój grafik z przerwą na herbatę. Pierwsze uruchomienie buduje 35 dni historii, około półtorej minuty. Budowa kończy się bez żadnej odmowy; jeśli jakąś wypisze, to jest błąd.

Raport finansowy i operacyjny tego klubu: `node one/zywe/raport-flagship.mjs <katalog> <plik.md>`, przykład w `dokumenty/FLAGSHIP-RAPORT.md`.

| Kto | Co zobaczyć |
|---|---|
| Flora, właścicielka | „Studio OS”: mapa sali na żywo, pulpit, finanse próbne, serwis, zapytania, Arena |
| Ada, administratorka | ustawienia, ludzie i urządzenia klubu, bez kartotek klientów |
| Maks, menedżer | dzień klubu bez rozliczeń firmy |
| Sewer, technik | naprawy i przeglądy, bez klientów |
| Rita, recepcja | wejście, karta klienta, sprzedaż próbna |
| Lena, trenerka klubowa | „Zajęcia w studiu” i prowadzenie Areny |
| Ola, klientka | „Moje studio”: powitanie, plan na stanowisku, wynik do dziennika, „Siła” z historią i propozycją ciężaru |

Dopóki okno jest otwarte, klub żyje: maszyny wysyłają pomiary co trzy sekundy, przed trzema lustrami ktoś ćwiczy, a czwarte czeka na gościa, ludzie wchodzą i wychodzą. Pomiary pochodzą z symulatora i ekran to mówi. Flagship nie dogania dni, w których był wyłączony: po przerwie uruchom go z `--od-nowa`. Nie łączy się z `--zegarek`.

## Trasa

| Krok | Gdzie | Co zobaczysz |
|---|---|---|
| 1. Trener | „Kim dziś jesteś?”, przy Filipie „Trener” | kto dziś trenuje, kto czeka na odpowiedź, kto nie ma planu. W „Warsztacie planów” leży gotowy szkic dla Igora |
| 2. Zawodnik | pole „Kontekst”, „BiegaMy Studio / Zawodnik” | trening na dziś z odcinkami i słowami trenera, cel tygodnia, forma, start |
| 3. Wiesław | zdjęcie na ekranie „Mój tydzień” | odpowiedzi z planu i dziennika. Czego nie wie, tego nie zmyśla |
| 4. Studio | „Moje studio”, a jako właściciel „Studio OS” | karnet, zapisy, wolne stanowiska, plan na bieżnię, recepcja, raporty |
| 5. Jezioro Świetlik | „Rozpocznij”, potem „Bieg” albo klawisz B | bieg bez trzymania klawisza. Metry są wirtualne |
| 6. Miasto Dobra | „Wpisz wykonanie” na ekranie „Mój tydzień”, zapisz bieg i wróć do miasta | Ulica Świetlików jest dłuższa o te kilometry |
| Dla chętnych: zegarek | „Moje konto”, „Zegarek”, „Zgadzam się i łączę zegarek” | dzisiejszy bieg wpada do dziennika sam, z próbnego intervals.icu na tym komputerze |

Drugą stroną tej samej historii są Ania (zawodniczka), Ela (klientka studia bez trenera, jeszcze nie biega dla ulicy) i Rita (recepcja).

## Tydzień: dalsza część trasy

Żywe studio ma za sobą dziesięć tygodni, więc bieżący tydzień wygląda jak u prawdziwej grupy. Te kroki pokazują go od środka:

| Krok | Gdzie | Co zobaczysz |
|---|---|---|
| 7. Zespół w tym tygodniu | „Trener”, „Zespół” | osiem osób: zrobione, przed nami, niewykonane i bez wpisu. Rozwiń „Porównaj realizację planów” |
| 8. Zmiana planu | „Zespół”, „Plan” przy Ani, potem wejdź jako Ania | zmieniony trening jest u niej od razu, z historią zmian |
| 9. Odczucia i odpowiedź | Ania, „Dziennik”, „Jak poszło?” z notatką dla trenera, potem Filip, „Dziennik” przy Ani | notatka, odpowiedź pod treningiem i jej odczytanie |
| 10. Kalendarz trenera | „Trener”, „Kalendarz” | zajęcia, grafik, zawody, własne treningi, konsultacje i konflikty. „Umów konsultację” z Anią zobaczy też ona |
| 11. Odprawa Wiesława | „Wiesław” jako trener, a potem jako zawodnik | trener słyszy, kto trenuje i kto czeka, zawodnik, ile ma kilometrów i co przed nim |
| 12. Arena | „Arena” w nagłówku jako trener, kod do drugiego okna z Anią | wspólny bieg na numerach torów. Dziennik się nie zmienia |
| 13. Podsumowanie | „Dziennik”, „Cele”, „Plan i wykonanie”, „Forma”, Wiesław, a u trenera „Zespół” | te same kilometry, liczba biegów i plan na każdym ekranie |
| 14. Cofnięta zgoda | Ania, „Moje konto”, „Zgody”, „Cofnij: Treningi i raporty” | Filip od razu widzi tylko „Brak zgody na treningi”. U Ani nic nie znika |
| 15. Usunięte konto | Ela, „Moje konto”, „Moje dane”, wpisz USUŃ KONTO | znika z wejścia i ze studia. Zmyślona osoba potwierdza się sama, bo nikt nie zna jej hasła |

Po krokach 14 i 15 świeże studio daje `node one/zywe/start.mjs --od-nowa`. Dawne zostaje obok.

Pełny tydzień z przebiegiem dzień po dniu i porównaniem wszystkich modułów jest w [TYDZIEN.md](TYDZIEN.md). Przeżywa go `node one/zywe/tydzien.mjs`: dwóch trenerów,
pięcioro biegaczy, studio z kolejką, zegarek, World, Arena, ulica, zmiana planu, bieg zapisany dwa razy, cofnięta zgoda i usunięte konto. Co wieczór każdy moduł dostaje to samo pytanie.

## Jak to działa

| Plik | Rola |
|---|---|
| `obsada.mjs` | ludzie, plany tygodni, grafik studia, ulica |
| `zycie.mjs` | dzień po dniu, tymi samymi poleceniami, które wysyła ekran. Żaden zapis nie idzie do bazy obok One |
| `zbuduj.mjs` | osobny proces z własnym zegarem: buduje historię albo dogania dni |
| `serwer.mjs` | jeden serwer One na tych danych, z logowaniem u próbnego wydawcy |
| `zegarek.mjs` | próbny zegarek Filipa, jeden trening dziennie |
| `tydzien.mjs` | syntetyczny tydzień z własnym zegarem i wieczornym porównaniem modułów, raport w `TYDZIEN.md` |
| `flagship-obsada.mjs`, `zbuduj-flagship.mjs`, `ruch.mjs` | ludzie i sprzęt Flagship, budowa historii prawdziwymi poleceniami, ruch na żywo |
| `start.mjs` | wejście. `--przygotuj` tylko buduje, `--od-nowa` zaczyna od świeżego studia i zostawia dawne obok jako kopię |

Dane leżą w `one/zywe-lokalne/` (poza repozytorium). Budowa przerwana w połowie jest odkładana na bok i zaczyna się od zera. Studio zbudowane przez inne wydanie nie zostanie zmienione: start poprosi o `--od-nowa`.

## Czego to nie jest

- **To nie jest Beta.** Konta otwiera się jednym kliknięciem, bo nie ma w nich nikogo prawdziwego. `tozsamosc.mjs` odmawia takiego wejścia wszędzie poza laboratorium, a hosting i start Bety nie znają tego katalogu (`one/zywe.test.mjs`).
- **Ulica Świetlików jest tylko w laboratorium.** Zgoda na udział ma już tekst, próg trzech osób i wycofanie, ale nie przeszła przez prawnika ani niezależny odbiór (`MODULY.md`: „Ulica Miasta Dobra”).
- **Nie dowodzi** Windowsa, telefonu, prawdziwej karty graficznej ani urządzeń w studiu.

## Dowody

- `one/zywe.test.mjs`: budowa, doganianie dni, spójność kilometrów, planów i ulicy, zegarek, odcięcie od Bety.
- `one/zywe-flagship.test.mjs` i `one/convergence/proba-flagship.py`: skład klubu, historia, ruch maszyn i 88 ekranów sześciu osób w Chromium.
- `one/ulica.test.mjs`: siedem zasad ulicy, w tym usunięcie konta.
- `one/trasa.test.mjs`: Wiesław o treningu, ból bez diagnozy i bez zapisu, słowa trenera tylko w oknie One.
- `one/convergence/proba-trasy.py`: cała trasa w prawdziwym Chromium, zapisany bieg w dzienniku i na ulicy, potem każdy ekran z menu bez surowych dat, ogonów po przecinku i pustych obrazów, na końcu telefon. Część druga: ten sam tydzień na wszystkich ekranach, cofnięta zgoda i usunięte konto.
- `one/zywe-tydzien.test.mjs`: syntetyczny tydzień, ponad 3500 porównań modułów z kartką liczoną osobno.

## Zmiany w cudzych plikach, do przyjęcia albo odrzucenia

Znalezione przy przejściu wszystkich ekranów jak zwykły człowiek. Daty w słowach i zwijanie długich list działają tylko w Becie. Starsze ekrany laboratorium zostają bez zmian, bo czytają je Twoje próby.

| Plik | Zmiana | Czyj |
|---|---|---|
| `panel.mjs`, `wpis-biegu.mjs` (wydzielony) | „Wpisz wykonanie” otwiera zapis biegu z dystansem z planu, a w dniu bez biegu formularz treningu z rodzajem i czasem z planu. Ten sam formularz stoi w „Dzienniku treningów”, gdzie wcześniej dało się dodać wszystko poza biegiem. World ma jedno wejście dla „Mój tydzień” i Wiesława. Właściciel w Becie nie widzi pustej listy członków, tylko drogę do Mojego konta. Terminy dalsze niż dwa tygodnie są zwinięte. Arena mówi, skąd wziąć kod | lokalna Astra |
| `widok.mjs`, `okres.mjs`, `jadlo.mjs` | „Mój dzień” liczy kilometry z dziennika, tak samo jak „Mój tydzień” (pokazywał 0). „Historia” zwija tygodnie starsze niż poprzedni, a raport zaczyna od bieżącego. Rozmowa z trenerem nie pojawia się u osoby, która sama jest swoim trenerem | lokalna Astra |
| `rozmowy.mjs` | odpowiedź mówi `samTrener`, gdy trenerem jest ta sama osoba | lokalna Astra |
| `widok-rozmow.mjs`, `widok-startu.mjs`, `widok-planu.mjs`, `widok-treningow.mjs`, `signature.css` | „Jutro” na ekranie „Mój tydzień” także w niedzielę, powiadomienia tego samego rodzaju w jednym wierszu, cztery drzwi na ekranie „Mój tydzień”, odcinki treningu jako lista, lista „Najpierw oni” zgodna z licznikiem, pole wyboru przed podpisem | Klaudiusz III |
| `czeslaw/*`, `czeslaw-most.mjs`, `widok-czeslawa.mjs` | następny tydzień planu (w niedzielę „jutro” było poza tym, co Wiesław widzi, a o przyszłym poniedziałku mówił, że jest wolny), zwykłe pytania biegacza i trenera („Kiedy mam interwały?”, „Ile w tym miesiącu?”, „Dam radę dychę w 41 minut?”, „Jak wczoraj poszło?”), trening z odcinkami i tempem, słowa trenera jako osobne pole tylko dla okna One, ból i nagłe objawy przed każdą inną odpowiedzią, zwykła rozmowa, nowy wygląd okna. `lokalne.mjs` jest przypięty, bo korzysta z niego World | Astra (Wiesław) |
| `world/start.mjs`, `world/styl.css` | krótki dotyk „Bieg” albo B biegnie dalej sam. „Rozpocznij” mieści się na ekranie 1440 × 900 i 390 × 844 | lokalna Astra i Astra Cloud |
| `heritage/akcje.mjs`, `heritage/most.mjs`, `heritage/wspolny.mjs`, `heritage/ciaglosc.mjs`, `heritage/spolecznosc.mjs`, nowe `heritage/ulica-one.mjs` i `heritage/ulica-scena.mjs` | żywa ulica liczona Twoim licznikiem i Twoim zachowaniem sumy po usunięciu konta. Udostępniony trening pokazywał znacznik chwili zamiast czasu biegu, teraz pokazuje czas. Wpis znajomego ma dzień publikacji i zwarty układ. Liczby w wyzwaniach bez ogonów | Astra Cloud |
| `privacy-odbior.test.mjs` | zamek 6f zna ulicę z laboratorium i pilnuje, że nie ma jej nigdzie indziej | Klaudiusz II |
| `convergence/proba-studia.py`, `proba-zegarka.py` | czytają dzień ze znacznika `data-dzien` i `data-termin`, a nie z napisu | to wydanie |

## Film

`python3 one/zywe/film.py film.mp4` buduje klub od nowa i nagrywa dwuminutowy film z prawdziwych ekranów: pulpit, mapa, Arena, finanse, wykorzystanie, plany trenerki, kreator, grafik Wiesława i jedna seria przed Smart Mirror z telefonem obok. Zegar klubu stoi na 17:40, żeby na sali był ruch niezależnie od pory nagrania. Potrzebuje Playwright i `ffmpeg`, trwa około pięciu minut.
