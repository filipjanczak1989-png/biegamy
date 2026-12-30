# RADAR · katalog dla biegaczy

**Rekomendacja dla Klaudiusza I** — utrzymać jeden polski identyfikator ruchu. Powiązać źródła obce po przeglądzie wariantu i wyposażenia. W pierwszej kolejności ocenić dwa ćwiczenia z gumami i wersje łatwiejsze. Wstrzymać publikację mediów. Pakiet dotyczy laboratorium i nie stanowi gotowego planu treningowego.

[Katalog CSV](wyniki/katalog.csv) · [JSON](wyniki/katalog.json) · [Rejestr licencji](rejestr.csv) · [Bilans](wyniki/bilans.json) · [Kontrole](testy.txt) · [Macierz z osobną kolumną 1.4.3](rc143/macierz285.csv)

## Źródła i decyzje

1. RadarBM.zip — porównano 897 ID, nazw i pól sprzętu z katalog.csv. Zapis w wersja.txt zgadza się z pobranym dist/exercises.json, SHA-256 92bc8e1dc8f083023edfdf3e10eae7e829e9f64d3d3631d7d268b438b38dc248. Plan.md potraktowano jako materiał porównawczy. Nie wykonywano pilot.py ani poleceń z archiwum.
2. [Free Exercise DB, opis praw](https://github.com/yuhonas/free-exercise-db/blob/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/README.md#license--attribution) i [LICENSE](https://github.com/yuhonas/free-exercise-db/blob/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/LICENSE). Dane pochodzą z wrkout/exercises.json. Właściciel repozytorium wyraźnie ostrzega przed traktowaniem fotografii jako domeny publicznej. [Wątek 13](https://github.com/yuhonas/free-exercise-db/issues/13). Do zwolnienia blokady zdjęcia potrzebny jest dowód praw do konkretnego pliku i publikacji wizerunku, w tym komercyjnej. Brak takiego dowodu. Nie pobierano mediów.
3. [wger, licencje](https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/README.md#license). Kod AGPL-3.0-or-later dopuszcza zastosowania komercyjne z obowiązkami licencyjnymi, w tym przy modyfikacji i udostępnianiu przez sieć ofertą odpowiedniego kodu źródłowego użytkownikom. Dokumentacja CC BY-SA 4.0. Nie włączono kodu wger. Badane pliki fixtures zawierają 872 ruchy i 2035 tłumaczeń, osobno 276 komentarzy i 118 aliasów pominiętych w liczbie tłumaczeń. Ruchy według licencji CC BY-SA 3.0 / 4.0 / CC0 to 133 / 719 / 20. Tłumaczenia to 344 / 1606 / 85. [Zestawienie powiązań](wyniki/wger.csv) zawiera UUID, autorów i adresy licencji. Przykład 615 ma BY-SA 3.0, jego polskie tłumaczenie 2585 ma BY-SA 4.0. Dla 1544 brakuje autora, dla 325 podano adres serwisu. Przed wykorzystaniem treści ustalić pochodzenie, zachować oznaczenia i licencję materiału, opisać adaptację, sprawdzić zgodność ShareAlike. CC0 nie gwarantuje praw do wizerunku. Katalog zawiera polskie instrukcje One lub własne. Odnośniki do rekordów służą porównaniu.
4. [API](https://wger.de/api/v2/exerciseinfo/) — połączenie z chmury odrzucone przez pośrednika 403, także próba z limit=1. Bez wniosku o awarii samego serwisu. Brak dowodu co do aktualnej treści, liczności, wersji wdrożenia i warunków. [Kontrakt w kodzie](https://github.com/wger-project/wger/blob/d4ce46b9e8ea22bddc4173e06c246b31abed52c3/wger/exercises/api/serializers.py#L661) rozdziela tłumaczenia, obrazy, filmy i sprzęt. Przed następnym etapem pobrać publiczną próbkę, zapisać czas, skrót i wersję jeśli dostępna, porównać UUID, licencje, historię autorów i zmiany. Nie dziedziczyć praw z rodzica. Przy nieznanej licencji lub sprzeczności zablokować dany element. Brak uprawnienia do komercyjnej publikacji z samego dostępu do API.

## Porównanie i luki

One 1.4.3, pełny SHA w [bilansie](wyniki/bilans.json). one/silownia.mjs CWICZENIA ma 34 nazwy. one/studio/ruch.mjs RUCH zawiera je wszystkie i 10 dodatkowych. Oba pliki są identyczne w 1.4.2 i 1.4.3. one.mjs sprawdza każdą nazwę przez sprawdzPlan → doZestawu → sprawdzZestaw. Wszystkie 44 przeszły z zachowaniem ID, obcy klucz został odrzucony przez plan Studio. Sam walidator zestawu One dopuszcza tekst. Próba nie dowodzi obecności każdej nazwy w każdym selektorze ani zapisu sesji na urządzeniu.

- **R-01, P2, integrator**. Wyłącznie w słowniku Studio są Przysiad bez ciężaru, Przysiad z kettlem, Suwnica, Prostowanie nóg, Uginanie nóg, Wyciskanie siedząc, Rozpiętki, Wiosłowanie siedząc, Uginanie ramion i Prostowanie ramion. Kryterium przed wdrożeniem to odszukanie z obu ról i odtworzenie historycznego zestawu bez zmiany nazwy. Nie zakładać, że funkcja jest niedostępna w całym One.
- **R-02, P1, Studio**. Typ stanowiska nie określa kompletu sprzętu. „mata” w gdzie nie gwarantuje skrzyni, podestu, ławki ani kettla. Katalog oddziela stanowiska, wymaga i opcjonalnie. „Bez sprzętu” oznacza pustą listę wymagań dla wersji bazowej, nawet ściana lub mata wyklucza z filtra. Trudniejsza wersja wymaga ponownego sprawdzenia. Doprecyzowano opis wspięcia jednonóż i wariant przysiadu ze sztangą. Wybrane konkretne obciążenia to warianty laboratoryjne. Kryterium to brak propozycji bez koniecznych przyborów i zatwierdzenie techniki przez trenera.
- **R-03, P1, opiekun katalogu**. [Free](wyniki/sprzet.csv) ma 49 sygnałów w instrukcjach body only oraz osobno Chair_Squat. [wger](wyniki/wger-sprzet.csv) ma 66 sygnałów w tłumaczeniach z pustym sprzętem lub kodem 7. To przegląd słownikowy angielski i częściowo polski, z możliwymi przeoczeniami oraz fałszywymi trafieniami. Nie są to liczby potwierdzonych usterek. Przykład wger 408 opisuje ławkę i sztangę jedynie w trudniejszych odmianach mostka. Pusta lista sprzętu nie wystarcza do ustalenia braku wymagań.
- **R-04, P2, trener**. Z dziewięciu wskazań pilota pięć pasuje do ruchów bazowych (Bodyweight_Squat, Butt_Lift_Bridge, Dead_Bug, Plank i Side_Bridge). Dwa zachowano jako odrębne warianty (Bodyweight_Walking_Lunge i Single_Leg_Glute_Bridge). Dwa wstrzymano. Chair_Squat opisuje sztangę i stojaki mimo etykiety machine. Step-up_with_Knee_Raise wymaga podestu mimo body only. Własny wariant lab:step wymaga skrzyni. Dodatkowo Pushups oraz wger 2498 i 2798 wskazują jedne Pompki. Łącznie 8 odnośników Free i 10 wger. Nie łączono automatycznie pozostałych rekordów po nazwie.
- **R-05, P2, trener i integrator**. Do oceny 9 nowych ID lab: z pliku lab.txt. Marsz, zawias biodrowy, podpór na kolanach, praca w klęku, mostek jednonóż, wykrok chodzony, podest z uniesieniem kolana, kroki z gumą i Pallof z gumą. Warianty łatwiejsze i trudniejsze są opisami lub nazwami ćwiczeń. Wymagają oceny sportowej. Żadnego automatycznego zwiększania obciążeń. Część pozycji wzmacniających jest uzupełniająca. Skoki są odrębną grupą.

## Powtarzanie

Wymagane Python 3.11+, Node 24, Git, czysta zaufana kopia produktu spoza katalogu narzędzi. Uruchom w katalogu radar. Zmień ONE i ZIP na lokalne ścieżki. Zapis tylko do nowych katalogów poza One. Bez ZIP importer pominie porównanie archiwum. Drugie wykonanie zapełnionego cache działa bez sieci po usunięciu flagi --fetch.

```bash
ONE=/sciezka/do/one143
ZIP=/sciezka/do/RadarBM.zip
T=$(mktemp -d)
python3 -B importer.py --one "$ONE" --cache "$T/cache" --fetch --out "$T/wynik" --zip "$ZIP"
diff -qr wyniki "$T/wynik"
python3 -B test_radar.py
```

[Lock](lock.json) zawiera adresy i SHA-256 dziesięciu wejść. Po pierwszej kontroli sprzętu poprawiono brak jawnej linki w opisie wyposażenia Pallof. Następnie nowy cache odtworzył identyczny wynik. [11 prób narzędzia](testy.txt) obejmuje również odrzucenie niezgodnego skrótu, mediów, błędnego przypisania i duplikatów. Nie są audytem sportowym.

## Release Doctor · osobna próba robocza

Rejestr na 65bf4e3e3309e6ba68e909195a30f262e6966ba7 oraz c9ed0b92ed142693e4a43c4851cf67c519c0f3ad nadal wskazuje oficjalną nominację 1.4.0, 67ac501016b0b6adc14a75a888d15707eaa6a471. [Wynik 1.4.3](rc143/results.json) dotyczy wyłącznie kandydata do prób. Własne narzędzia e0a89b2d7803f34f1ff539b19f3aaf8d735eddb2. [Dane 5/5](rc143/goals14.txt), [Chromium 0/1](rc143/live14.txt). RC14-G przeszedł też w interfejsie. Po zmianie nazwy pozostało 30001, 0, 41002, 34997 m. RC14-B nadal BLOCK. Po 65 s zero odczytów, po F5 jedno zgłoszenie. Bez ponawiania egzaminów Janusza.

matrix.py w repozytorium nakłada tę obserwację na historyczne 285 pozycji. 277 pozycji bez powtórki ma NOT TESTED. Nie przenosić wyniku na późniejszą nominację. Dla niej wykonać z czystej kopii własny doctor14.py z pełnym SHA i nową ścieżką wyjścia według instrukcji w ../nlb142/RC14.md. Zaktualizować kolumnę po analizie nowych dowodów. Nie ustawiono monitorowania.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
