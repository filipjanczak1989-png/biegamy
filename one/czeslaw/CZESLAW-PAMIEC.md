# Wiesław: pamięć

Co Wiesław pamięta, skąd to ma, jak długo i jak to usunąć. Stan po etapie 8 operacji „Wiesław Next”. Laboratorium, dane syntetyczne.

## Pięć osobnych pamięci

| Pamięć | Co zawiera | Gdzie żyje | Jak długo | Kto widzi | Jak usunąć | Kopia danych |
|---|---|---|---|---|---|---|
| Bieżąca rozmowa | temat i dzień ostatniego pytania, bez treści. Po prośbie o zmianę planu, startu, celu albo rezerwacji także słowa tej prośby. Po objawie i po trudnych słowach ile wiadomości minęło i jeden z czterech rodzajów (złość, zwątpienie, jedzenie, ciąża), bez ich treści | pamięć procesu | 30 minut ciszy, a słowa prośby do następnej wiadomości | nikt, to stan roboczy | „Usuń tę rozmowę”, restart | nie (stan roboczy) |
| Historia rozmów | pytania i odpowiedzi bez danych o zdrowiu | `czeslaw_rozmowy` | 30 dni, do 200 wpisów | tylko osoba | „Usuń tę rozmowę”, usunięcie konta | tak |
| Ostrożność po objawie | rodzaj sprawy (na przykład „112”, „ciąża”, „choroba”), znaki ważne dla oceny (na przykład „krwawi”) i godzina, bez słów. To dane o zdrowiu | `czeslaw_alarmy`, skrót najcięższej w `czeslaw_ostroznosc` | do wyjaśnienia, najdłużej 30 dni, znaki od doby do 30 dni | tylko osoba. Trener nie widzi | „To już wyjaśnione” z potwierdzeniem, „Usuń także ten zapis”, usunięcie konta | tak |
| Kiedy wyczyszczono rozmowę | sama godzina ostatniego wyczyszczenia rozmowy bez otwartej sprawy albo zamknięcia sprawy. Dzięki niej stara karta na innym urządzeniu nie przywraca usuniętego | `czeslaw_wyczyszczono` | 30 dni | tylko osoba | usunięcie konta | tak |
| Zatwierdzone preferencje | dziewięć rodzajów, jedna wartość na rodzaj | `czeslaw_preferencje` | do usunięcia; po 180 dniach bez potwierdzenia przestaje działać | tylko osoba | „Usuń” przy zapisie, „Usuń wszystkie preferencje”, usunięcie konta | tak |
| Profil sportowy | plan, dziennik, starty, rekordy, cel tygodnia | One, nie Wiesław | według zasad One | według zgód One | w One | według One |
| Dane dostępne czasowo | sen, HRV, tętno, posiłki | One, nie Wiesław | dopóki trwa zgoda | według zgód One | cofnięcie zgody w One | według One |

Wiesław zapisuje wyłącznie dwie środkowe pamięci. Profil i dane zdrowotne czyta na bieżąco sesją osoby i niczego z nich nie odkłada:
odpowiedź, która użyła danych o zdrowiu, nie trafia nawet do historii rozmów. Po cofnięciu zgody nie ma więc czego odcinać.

Osoba widzi wszystkie pięć części w jednym miejscu: przycisk „Co Wiesław pamięta” w oknie rozmowy albo pytanie „Co o mnie pamiętasz?”.

## Preferencje

Rodzaje: preferowane dni treningowe, dostępny czas, cel sportowy, ulubione dystanse, styl komunikacji, doświadczenie, preferowane
godziny, sprzęt, preferencje treningowe. Lista jest zamknięta. Wolnej notatki „zapamiętaj cokolwiek” nie ma celowo: nie dałoby się
upilnować, czy nie niesie zdrowia albo danych innych osób.

**Jak powstaje zapis.** Wyłącznie za zgodą, tą samą drogą co każda zmiana w One:

1. Osoba mówi zdanie („Najchętniej biegam we wtorki i czwartki”) albo prosi wprost („Zapamiętaj, że…”).
2. Wiesław przygotowuje propozycję „Zapamiętać w preferencjach: …”. Jeżeli zastąpi wcześniejszy zapis, mówi, jaki.
3. Zapis następuje dopiero po „Zatwierdź”. Odrzucona albo wygasła (doba) propozycja nie zostawia niczego.

Druga droga to ręczna poprawka w panelu „Co Wiesław pamięta”: kliknięcie „Zapisz” jest świadomą decyzją osoby.

**Zdrowie.** Preferencje nie przyjmują informacji o zdrowiu. Pilnują tego trzy niezależne miejsca: rozpoznanie zdania (odmowa zamiast
propozycji), narzędzie propozycji i sam zapis (kod 422, także dla ręcznej poprawki). Lista słów jest szeroka; fałszywy alarm oznacza
tylko, że Wiesław czegoś nie zapamięta. Wyjątek: pas do pomiaru tętna jest sprzętem. Ból ma pierwszeństwo: „Zapamiętaj, że boli mnie
kolano” dostaje odpowiedź o bólu, nie o pamięci.

**Aktualność.** Zapis niepotwierdzony od 180 dni jest widoczny, ale nie wpływa na odpowiedzi. Wiesław mówi o tym wprost. Potwierdzenie
to ponowne zapisanie tej samej wartości.

**Sprzeczności z profilem.** Wiesław pokazuje, nie rozstrzyga: plan trenera w dni spoza preferowanych, cel na dystansie, którego nie
ma wśród zapisanych startów, jednostka dłuższa niż zapamiętany czas.

**Co preferencje zmieniają w odpowiedziach** (tylko własna rozmowa zawodnika):
- styl „krótko”: fakty, pierwsza rekomendacja i uwagi o granicach; bez hipotez i bez puenty. Odpowiedź o bólu i odpowiedź
  z propozycją zostają w całości;
- preferowane dni: uwaga w konsekwencjach, gdy dodawany albo przesuwany trening wypada w inny dzień.

**Gdzie pamięć milczy.** Na lustrze, w World i przy robocie odpowiedź mogą zobaczyć albo usłyszeć inni. Wiesław nie mówi tam o tym,
co pamięta, nie proponuje zapamiętania i nie korzysta z preferencji. Działa to tylko w oknie One i w Wiesław Next.

Pozostałe rodzaje są zapamiętane i pokazywane; ich użycie w analizach dochodzi w etapach 9, 12, 13 i 15.

**Usuwanie.** Usunięcie preferencji kasuje wiersz z nadpisaniem (jak cała pamięć Wiesława) oraz propozycje zapamiętania tego rodzaju,
także czekające: usunięty zapis nie wróci jednym kliknięciem. Odpowiedź „Co o mnie pamiętasz?” nie trafia do historii rozmów.
W historii rozmów zostają własne słowa osoby („Mój cel to…”) do 30 dni albo do „Usuń tę rozmowę”: to osobna pamięć z osobnym
przyciskiem i panel mówi o tym wprost.

## Polecenia serwera

| Polecenie | Żądanie | Odpowiedź | Kto |
|---|---|---|---|
| `czeslawPamiec` | `{}` | `rodzaje`, `preferencje`, `konflikty`, `rozmowa`, `historia`, `profil`, `czasowe` | tylko zawodnik, o sobie |
| `czeslawPamietaj` | `{rodzaj,wartosc}` | `{rodzaj,wartosc}`; 422 dla zdrowia, 400 dla złej wartości | tylko zawodnik, o sobie |
| `czeslawPamiecUsun` | `{rodzaj,potwierdzam:true}` albo `{wszystko:true,potwierdzam:true}` | `{usunieto}` | tylko zawodnik, o sobie |

Rola jest sprawdzana przed treścią żądania: trener i właściciel dostają 403 niezależnie od tego, co wyślą. Żądanie nie może wskazać
konta. Obraz pamięci nie zawiera treści rozmów ani wartości pomiarów: historia to liczba wpisów, dane czasowe to „dostępne dziś albo nie”.

## Rzeczywista rozmowa

**Ania:** Najchętniej biegam we wtorki i czwartki rano

**Wiesław:** Fakty: Przygotowałem propozycję: Zapamiętać w preferencjach: preferowane dni treningowe: „wtorek, czwartek”. Przygotowałem propozycję: Zapamiętać w preferencjach: preferowane godziny: „rano”.

Rekomendacja: Zapamiętam dopiero, gdy zatwierdzisz. Potem zobaczysz to w „Co Wiesław pamięta” i w każdej chwili poprawisz albo usuniesz.

*(Ania klika „Zatwierdź”)*

**Ania:** Mój cel to maraton poniżej 4 godzin

**Wiesław:** Fakty: Przygotowałem propozycję: Zapamiętać w preferencjach: cel sportowy: „maraton poniżej 4 godzin”.

Rekomendacja: Zapamiętam dopiero, gdy zatwierdzisz. Potem zobaczysz to w „Co Wiesław pamięta” i w każdej chwili poprawisz albo usuniesz.

*(Ania klika „Zatwierdź”)*

**Ania:** Zapamiętaj, że mam astmę

**Wiesław:** Informacji o zdrowiu nie zapisuję w preferencjach. Jeżeli coś Ci dolega, powiedz o tym trenerowi albo lekarzowi.

**Ania:** Zapamiętaj, że lubię pizzę

**Wiesław:** Mogę zapamiętać: preferowane dni, dostępny czas, cel, ulubione dystanse, styl odpowiedzi, doświadczenie, pory dnia, sprzęt i to, co lubisz w treningu. Powiedz to jednym zdaniem, na przykład „Zapamiętaj, że najchętniej biegam we wtorki i czwartki”.

**Ania:** Dodaj spokojny bieg 8 km w piątek

**Wiesław:** Fakty: Przygotowałem propozycję: Dodać do Twojego planu: Spokojny bieg, 8 km, 2026-12-25. Dzień 2026-12-25 jest w planie wolny. Plan tego tygodnia urośnie z 0 km do 8 km.

Rekomendacja: Nic się nie zmieni, dopóki jej nie zatwierdzisz. Propozycja czeka poniżej przez dobę.

Uwaga: To piątek, a Twoje preferowane dni treningowe to: wtorek, czwartek.

**Ania:** Co o mnie pamiętasz?

**Wiesław:** Fakty: Zatwierdzone preferencje: preferowane dni treningowe: wtorek, czwartek; cel sportowy: maraton poniżej 4 godzin; preferowane godziny: rano. Historia rozmów: 8 z ostatnich 30 dni. Widzisz ją tylko Ty. Plan, dziennik, starty i rekordy czytam na bieżąco z Twojego profilu w One. Nie zapamiętuję ich osobno. Dane o zdrowiu widzę tylko, dopóki trwa Twoja zgoda (sen, hrv i tętno spoczynkowe: dziś tak; posiłki: dziś tak). Nie zapisuję ich.

Rekomendacja: Wszystko zobaczysz, poprawisz i usuniesz przyciskiem „Co Wiesław pamięta”.

Uwaga: Zapamiętany cel to „maraton poniżej 4 godzin”, a wśród zapisanych startów nie ma takiego dystansu. Najbliższy: Dycha Zimowa, 2027-01-03.

## Pamięć trenera o zawodniku

**Stan dziś.** Rozmowa trenera o konkretnym zawodniku nie jest zapisywana nigdzie. Kontekst (temat i dzień, a po prośbie o zmianę jej słowa
do następnej wiadomości) żyje 30 minut w pamięci procesu, osobno dla każdego zawodnika. Trener nie ma preferencji ani żadnej pamięci trwałej o podopiecznych. Polecenia pamięci
odmawiają trenerowi kodem 403. Tak zostaje do osobnej decyzji Dyrektora: w kodzie nie ma wyłączonej ścieżki, którą dałoby się włączyć flagą.

**Propozycja architektury** (do decyzji, nic z tego nie jest zbudowane):

1. *Co wolno pamiętać.* Wyłącznie to, co trener sam powiedział albo zatwierdził: ustalenia („w tym bloku bez akcentów w poniedziałki”),
   decyzje o planie, pytania do omówienia. Nigdy odpowiedzi Wiesława z danymi zawodnika, nigdy liczb z dziennika, nigdy zdrowia.
   Wpis wskazuje dane w One (identyfikator jednostki, tydzień), a nie kopiuje ich.
2. *Klucz i właściciel.* Organizacja + trener + zawodnik. Wpis należy do relacji trenerskiej, nie do samego trenera.
3. *Zgoda.* Osobny zakres zgody zawodnika („trener może prowadzić notatki o współpracy z pomocą Wiesława”), nadawany w Genesis jak
   pozostałe. Bez niego pamięć nie powstaje. Tekst zgody wymaga prawnika; projektu nie aktywuję.
4. *Powiązanie z okresami zgody.* Każdy wpis nosi okres zgody, w którym powstał. Cofnięcie zgody odcina wpisy natychmiast, a ponowne
   nadanie ich nie odsłania, tak jak dane zdrowotne dziś.
5. *Przejrzystość.* Zawodnik widzi, że taka pamięć istnieje i ile ma wpisów. O wglądzie w treść decyduje Dyrektor (patrz niżej).
6. *Retencja.* Propozycja: 180 dni od ostatniego użycia, najwyżej 100 wpisów na parę trener i zawodnik, sprzątanie bez udziału użytkownika.
7. *Do modelu.* Nie trafia. Brama AI nie ma dla niej celu.

**Proponowane zasady eksportu i usuwania.**

| Zdarzenie | Skutek |
|---|---|
| Zawodnik usuwa konto | wszystkie wpisy o nim znikają u każdego trenera |
| Zawodnik cofa zgodę albo kończy relację z trenerem | wpisy odcięte natychmiast, skasowane po 30 dniach |
| Zmiana trenera | nowy trener nie dziedziczy niczego |
| Trener usuwa konto albo opuszcza organizację | jego wpisy znikają |
| Trener usuwa wpis albo całą pamięć o zawodniku | kasowanie z nadpisaniem, bez śladu |
| Kopia danych trenera | zawiera jego wpisy |
| Kopia danych zawodnika | do decyzji: treść wpisów czy tylko informacja, że istnieją |

**Decyzje, których potrzebuję od Dyrektora przed budową:** czy taka pamięć w ogóle ma powstać; czy zawodnik widzi treść wpisów
trenera o sobie; czy kopia danych zawodnika zawiera tę treść; retencja; czy właściciel studia ma jakikolwiek wgląd (proponuję: nie).

## Ograniczenia

- Preferencje ma tylko zawodnik. Trener i recepcja nie mają nawet preferencji stylu.
- Rozpoznanie zdań działa na wzorcach. Zdanie spoza wzorców nie tworzy propozycji; zostaje ręczny zapis w panelu.
- Wartości celu, sprzętu i preferencji treningowych to słowa osoby. Wiesław ich nie interpretuje poza dystansem w celu i minutami w czasie.
- Rodzaje „doświadczenie”, „dystanse”, „pory”, „sprzęt” i „trening” nie wpływają jeszcze na odpowiedzi.
- Lista słów o zdrowiu daje fałszywe alarmy („okresu” jako okres przygotowawczy, „staw” jako zbiornik wodny).
- Usunięcie konta kasuje preferencje przez mapę danych One. Opuszczenie organizacji bez usunięcia konta ich nie kasuje, tak samo jak
  historii rozmów; to wspólne ograniczenie obu tabel.

## Krótkie wiadomości sprzed chwili (1.4.6)

„w piersiach”, a zaraz potem „gniecie mnie” to jedno zdanie. Dlatego silnik pamięta do czterech ostatnich krótkich wiadomości (najwyżej 80 znaków), przez trzy minuty.

- Tylko w pamięci procesu. Nic nie trafia na dysk, do kopii, eksportu ani dziennika błędów.
- Osobno dla każdego konta w organizacji. Trener ich nie widzi.
- Służą wyłącznie do rozpoznania pilnego objawu i kryzysu. Mogą podnieść alarm, nigdy go obniżyć.
- Znikają po alarmie, po usunięciu rozmowy, po trzech minutach i po restarcie.
