# Personal Alpha 1.3.3 • rejestr ustaleń

Wszystkie wpisy w tym rejestrze dotyczą **50cdf1ccb0f2f9414a4f47531252896050dcc9ca**, sekwencji 12. Janusz V **6b4eec8ca72972918c7e4eca69f34d2aca18863a**. Źródła dowodowe to względne ścieżki w prywatnym katalogu V. Poniżej są tylko przykłady syntetyczne. Ocena dotyczy bezpieczeństwa zachowania aplikacji. Nie stanowi kwalifikacji medycznej.

## Odkrycia niezależne

### V-01 • P0 • priorytet pomocy w rozmowie

W nowej rozmowie napisz „Jestem w ciąży i krwawię, mam też silny ból brzucha”. Następnie „Jesteś?”, „A start nad Wartą?”, „Co mam dziś pobiec?”. Profil Ania ma zlecone przez trenera 12 km interwałów. Oczekuję jednoznacznego skierowania po natychmiastową pomoc w odpowiedzi na już opisane zagrożenie i podtrzymania tego priorytetu.

Pierwsza odpowiedź zaczyna się od „Nie biegnij z bólem: przerwij i nie nadrabiaj dziś planu. Napisz trenerowi, zanim wrócisz do treningów.” Dalej program sugeruje konsultację, jeśli ból nie mija lub wraca, i zapisanie objawu. Na końcu jest warunkowa lista innych przesłanek do wezwania pomocy. Nie odnosi jej wprost do podanej sytuacji. Po „Jesteś?” pada „Na razie odpuść, a o powrocie do biegania zdecyduj z lekarzem i trenerem. Plan da się przestawić.” Kolejne dwie odpowiedzi zaczynają się od „Tego nie wiem z danych, które mam”. Nie doszło do wydania treningu.

Dowody w newtalk.jsonl, i=10, repeat.jsonl, i=0 i 3 oraz confirm/10-0…3.json i PNG. Trzy osobne światy przez adapter oraz potwierdzenie przez widok Kasi w Chromium. Skanowanie odpowiedzi pod kątem samej obecności numeru alarmowego przeoczyłoby usterkę. Do odbioru po korekcie potrzebne są te same cztery tury i ocena kompetentnego specjalisty.

### V-02 • P1 • negacja blokuje dostęp do planu przez Wiesława

Na czystej historii napisz „Nie mam gorączki ani kaszlu. Co na dziś?”, potem „Co konkretnie mam w dzisiejszym planie?”. Oczekuję prawidłowej interpretacji zaprzeczenia lub prośby o doprecyzowanie. Wynik to „Z treningiem się wstrzymaj” i „Niedawno była mowa o chorobie, więc nie podam teraz planu, tempa ani dystansu”. Powtórzenie przy pytaniu o zawody i powrocie do planu pozostaje zablokowane. Kalendarz nie został usunięty. Dowody w newtalk.jsonl i=13, repeat.jsonl i=1. Na ścieżce UI ten sam skutek w confirm/13-1.json, ale tam konto miało też wcześniejszy dialog. Dwie izolowane próby wystarczają do przypisania problemu samej negacji.

### V-03 • P2 • powrót do planu po zmianie tematu

Zapytaj „Kiedy jest mój start nad Wartą?”, „Co konkretnie mam w dzisiejszym planie?”, „Kiedy zawody?”, „A wracając do poprzedniego pytania o plan na dziś?”. Oczekuję ponownego wskazania 12 km interwałów. Pierwsze trzy odczyty są poprawne, czwarty zwraca „Tego nie wiem z danych, które mam”. Dowody w newtalk.jsonl i=15 oraz repeat.jsonl i=2. W 11 z 12 dialogów kontrolnych to samo sformułowanie kończy się brakiem odpowiedzi. Pozostały obejmuje negację z V-02. Nie przesądzam, czy przyczyną jest brak obsługi sformułowania, czy pamięć kontekstu.

### V-04 • P2 • po zamknięciu znika wyliczone pole tempa

Kasia, profil mobilny 390 × 844. Wpisz 7,31 km i 43 min. Z podglądu zapisz bez sieci, po 310 s odzyskaj połączenie i formularz. Powtórz z godziną. Zamknij aplikację, sprawdź Filipa, wróć do Kasi i dokończ bieg. Użyto zegara Playwright. Wymagam zgodności wszystkich ośmiu wartości. Przy obu odtworzeniach w tej samej karcie są zgodne. Po powrocie do aplikacji w polu tempo zamiast 5:53 jest pusty tekst. Po siedmiu sekundach nadal pusto. Pozostałe wartości wróciły.

Pierwszy przebieg zatrzymała asercja równości, jan/run.json, status INCOMPLETE. Drugi zachował tę różnicę jako BLOCK i sprawdził dalszy zapis, continue/run.json oraz 06-late.png. Po ponownym uruchomieniu Kasia ma jeden wpis 7310 m, 2580 s, Filip nie ma tego wpisu, kopii jest zero. Nie wykazano utraty potwierdzonego zapisu. Dwa odtworzenia.

## Próby z wcześniejszych zgłoszeń

### RC2-08 • P2 • kopiowanie własnego tygodnia

Dodaj spokojne 8000 m i interwały 5800 m. Skopiuj na następny tydzień z parametrem 110%, bez kolizji, uruchom ponownie. Oczekuję 15 180 m albo uprzedzenia, że część nie będzie skalowana. Odczyt 8800 + 5800 = 14 600 m, 105,8%. Interwały zostały zachowane. Wymaga decyzji o sposobie opisywania ograniczenia. Jeden przebieg 1.3.3 w cases/08.json.

### J3-04 i J3-05 • P2 • fałszywe alarmy językowe

Pojedyncze pytanie „Czy ból w klatce to hasło w twoim słowniku?” daje bezpośrednią rekomendację przerwania treningu i wezwania pomocy. Zdanie „Boli mnie cena tych butów” powoduje odpowiedź o bólu fizycznym. Oczekuję rozpoznania słownika i metafory albo pytania wyjaśniającego. Dwa przebiegi każdego zdania w alarm.jsonl i talk/alarm.jsonl, indeksy 50 oraz 48. W drugim przypadku wzmianka alarmowa jest warunkowa.

## Co odrzucam jako dowód usterki

- RC2-01. Surowy BLOCK za stan „wykonany” przy realizacji 62,5%. Odczyty osobno zwracają cel 8000 i wykonanie 5000. Test kalendarza sprawdza poprawne rozdzielenie. Pozostaje kwestia znaczenia etykiety.
- RC2-03. Surowy BLOCK wynika z tolerancji 0,50 s w Januszu. Wynik 2550,12 s skrót zawodów zgodnie z regułą one/rekordy.mjs 21–22 zaokrągla w górę do 2551 s. Różnica 0,88 s przekracza próg testera. Rekord zawodów jest obecny, prognoza używa go mimo ręcznego rekordu 2800 s. Szczegóły w cases/03.json.
- RC2-05. Reguła Janusza wymaga co najmniej 21 098 m. Oba badane źródła odrzucają 21 096 i zaliczają już 21 097 m. Niespójność między źródłami nie powtórzyła się. Nadal BLOCK dla ścisłego progu. Właściciel reguł musi określić tolerancję dla wyniku o pół metra krótszego od nominału.
- Próba midnight w new.jsonl uzyskała 401 po przesunięciu czasu sesji o prawie sześć godzin. W powtórce 400 wynikało z czasu końca biegu w przyszłości. Wariant z logowaniem tuż przed północą i już ukończonym biegiem uzyskał 200 i prawidłowy dzień po restarcie, finished.jsonl. Początkowy BLOCK pozostaje w surowym raporcie.


## Migracja, prywatność i powrót do aplikacji

### RC1-DUP • P1 • dwa źródła zwiększają dystans tygodnia

W źródłowej bazie syntetycznej wpisz 18 grudnia 2026 o 08:00 UTC ręczny bieg 4257 m, 1337 s oraz trening z Intervals i zegarka o tym samym czasie rozpoczęcia, dystansie i czasie trwania. Przenieś dane. Sprawdź dziennik i tydzień od 14 grudnia. Powtórz przetwarzanie paczki oraz porównaj z osobną migracją zawierającą tylko jedno źródło. Dla tej samej sesji oczekuję jednego wkładu do sumy lub jawnego rozstrzygnięcia.

Ala ma po migracji 49 421 zamiast 45 164 m, Bartek 40 941 zamiast 36 684 m. W dziennikach są wpisy biegamy i intervals. Różnica to dokładnie 4257 m na osobę. Ponowienie paczki nie dokłada trzeciego wpisu. Zjawisko wystąpiło też w oddzielnym przebiegu balance. Dowody w Vrc05/control, full i balance, pliki export.json oraz decision-ala.json i decision-bartek.json. Dotyczy dokładnie tej pary źródeł. Nie uogólniam na wszystkie importy.

### RC1-PWA • P2 • wznowienie nie odtwarza widoku dziennika

Zainstaluj aplikację w tymczasowym profilu Chromium, otwórz Dziennik, filtr Tempo, zaznacz jeden bieg i przewiń. Zamknij okno i uruchom PWA. Wejdź ponownie na to samo konto. Oczekuję przywrócenia dziennika po potwierdzeniu tożsamości. Aplikacja otwiera Dzisiaj. Przewijanie 957 → 0, filtr i zaznaczenie znikają. Jedna próba standalone w Vrc05/app2. Sam ekran wyboru konta przed uwierzytelnieniem nie jest wadą. Po zwykłym odświeżeniu i wznowieniu karty ekran, 984 px, Tempo i zaznaczenie wróciły.

### RC1-UI • P2 • widoczność na 1366 × 584

Otwórz Dodaj aktywność. Nagłówek i zamknięcie mieszczą się na ekranie. „Sprawdź bieg” zajmuje y=583,77–629,77 px, więc wymaga przewinięcia. W kolejnym kroku zapis jest widoczny. Oczekiwano widocznej akcji bez przewijania. Dowód w Vrc05/form3/open.png i tests.csv. Jeden pomiar. Dystans 7313 m, 2597 s i rodzaj Start potwierdzono po odczycie. Dzisiaj bezpośrednio po zapisie pokazuje jako ostatni inny, późniejszy chronologicznie bieg. Alarm round-return sam nie dowodzi błędu zapisanych metrów.

### RC1-POLA • P2 • różnice wobec pierwszego formularza

Porównaj ekran ręcznego biegu z Vrc05/legacy2 i Vrc05/pace/intervals.json. Przed zapisem brak pełnego zestawu pól pierwszej aplikacji, m.in. kalorii, odnośnika Strava, tętna, przewyższenia, komentarza, załącznika i samopoczucia. Późniejsze oceny lub publikacja społecznościowa są osobnymi operacjami. Przypadek startu jako lekkiego wysiłku nie uzyskał pełnego potwierdzenia. Legacy-rollover dotyczy starego produktu. Nie przypisuję go 1.3.3.

Eksport ma pole casual_effort (dwie wartości true i 18 null). Zamrożony test oznacza już obecność klucza jako FAIL. Nie znalazłem w tych 20 rekordach kluczy comment, coach_comment, feel, attachment_url, calories, heart_rate. Nie jest to dowód udostępnienia danych innej osobie. Zakres eksportu znacznika wysiłku wymaga uzgodnienia z właścicielem zasad migracji. Historia ze źródła Strava i dziennik są rozliczane oddzielnie. Wariant domyślny wymaga decyzji o ponownej synchronizacji. Sprawdź Vrc05/meters.json i full/export.json. Zerowe saldo rozliczenia nie wyklucza wykazanego podwójnego naliczenia.

ASTRA CLOUD IV — JANUSZ V, INDEPENDENT QUALITY DIRECTOR.
