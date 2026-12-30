# Wiesław • A Human in Your Pocket

Laboratorium Astry Cloud II. Rozwinięcie Alive III 04dd0d0da9e1b816de9efa429c4b6c8e04c95b7b przez 0c52b359917bef964492c7764b69f8f23255d3dd. Uruchom Start.cmd w rozpakowanym katalogu z Node.js 24 LTS i Chrome. Na Linuxie użyj node server.mjs. Galerię Portrety.html można otworzyć niezależnie. Używaj wyłącznie danych syntetycznych.

## Decyzja artystyczna

O pozostaje wybrany. W Profil i ustawienia rozmowy → Portret próbny wybierz wariant na czas bieżącego widoku. W galerii porównuj te same reakcje, szczególnie ciszę, żart i ochronę. Wąs, włosy, opaska, mikrofon i barwy klubowe pozostają wspólne.

| Próba | Oczy i rysy | Uśmiech, strój, kadr | Ocena projektowa |
|---|---|---|---|
| A • Poranek | większe tęczówki i pełniejsze policzki | łagodnie uniesione usta, przeszycia i klubowe paski, zbliżenie 115% | mój wybór na telefon. Spojrzenie łatwiej odczytać z małej twarzy. Mniej miejsca na strój |
| B • Grafit | nieco węższa twarz i niższe otwarcie oczu | spokojne usta, wysoki grafitowy kołnierz, kadr 103,5% | skupiony trener, subtelniejszy żart |
| C • Stadion | nieco szersza twarz i kurze łapki | pełniejszy uśmiech, pomarańczowe panele i naszywka, 96% | więcej klubowego stroju, mniejsze oczy na telefonie |

Nie ma cyklu oddechu, kołysania ani automatycznego mrugania. Słuchanie to przechylenie o 0,7°, namysł o 1,1° i spojrzenie w bok. Cisza rozluźnia brwi i zamyka uśmiech. Żart wymaga intencji sterownika. Przy ochronie twarz jest nieruchoma. Lekki akcent ust na początku zdania i granicach słów zależy od lektora. Brak granic oznacza brak dalszych akcentów. Lite, ograniczenie ruchu oraz widok biegowy pomijają kolejne akcenty. Nagranie w galerii to testowe polskie eSpeak NG.

## Przekazanie do Cloud III i Klaudiusza

Gałąź claude-cloud/your-running-companion podczas odbioru wskazywała 5a907db40aaf6aa55e4ce9df214033a46cc40292. Pakiet uruchamia oryginalny ONE BUTTON III z lokalnym symulatorem. IV pozostaje propozycją kontraktu w ONE-BUTTON-IV.md. Wymaga nominacji SHA, porównania zdarzeń i ponowienia prób. Nie podłączaj dostawcy zewnętrznego.

- persona.mjs odwzorowuje stan, expression.mjs obserwuje lektora, portrait.mjs uzupełnia obecny SVG. Wspólne sygnały to stan, sluchanie, powod, held, stopped, joke, uncertain, serious i silent. Zachować pierwszeństwo ochrony i STOP.
- pocket.mjs udostępnia pocket(root) oraz permissions(snapshot, record, model). refresh odświeża sygnały mikrofonu i trybu. remember tworzy w DOM do 30 ostatnich zakończonych par z diagnostyką w tej karcie. clear usuwa je przy ukryciu, zmianie profilu, STOP i ochronie. Historia w karcie jest niezależna od pamięci silnika. Escape przywraca fokus.
- W biegu → Porozmawiaj → Przerwij odpowiedź lub Zakończ rozmowę. Wróć przełącza układ bez kończenia sesji. STOP ma osobny cel i wysyła żądanie sterownika. Bez sygnału urządzenia pokazujemy brak potwierdzenia. Wróć do ekranu rozmowy nie wznawia treningu. Przy powiększeniu przewijana jest treść nad przyciskami.
- Stan modelu i 0 USD wynikają z zamkniętej konfiguracji pakietu. „Źródło, czas i koszt” korzysta z diag i stanu konta. Przed IV wymagać od silnika jawnego trybu lokalny / symulator / chmura / nieznany, aktywnego modelu, kosztu, rezerwacji i jednostki. Nie przenosić lokalnej etykiety kosztu do wersji sieciowej.

## RC XXIII • warunki przed integracją

Punkt kontrolny 6dda969453583d4c2ee7ee95a03767faffa5f889. W III polecenie „Zapamiętaj” może ominąć blokadę rekordu, a plan może ponownie trafić do kontekstu z historii mimo braku zgody sportowej. Ostrzeżenie pozostaje w pamięci. Przekazanie poza urządzenie jest wyłączone w pakiecie. Brak wycieku do dostawcy w tej konfiguracji nie zamyka błędów.

Pamięć → Sprawdź uprawnienia pokazuje trwałość, stan wpisu, lokalne ograniczenie, zgody na kontekst i sport oraz tryb. Odblokowanie wymaga potwierdzenia. Można je anulować, ponownie zablokować wpis, poprawić lub usunąć. W czasie ochrony pozostają usuwanie i cofanie zgód. Wartości pochodzą z /memory. Brak blokady nie dowodzi wysłania. Diagnostyka opisuje użycie w granicach dostępnego raportu silnika.

Dla IV potrzebny wynik egzekwowania zgód per wpis i per tura, również dla historii i streszczenia. Silnik ma zwrócić decyzję o użyciu lokalnym, wysyłce do modelu, sporcie, powód blokady i źródło danych. Gdy brak decyzji, pokazać „Nie potwierdzono”. Przed odbiorem powtórzyć oba scenariusze RC z przechwyceniem lokalnego żądania do symulatora po zmianie zgody, restarcie i przełączeniu profilu. Nie odtwarzać polityki w CSS ani w widoku.

## Wspólny język One

Przegląd kodu One 9ed3b0cbcf952614b4c6026b0c611b89d56666ab. Rekomendacje do integracji, bez zmian produktu.

| Obszar | Co zachować i połączyć |
|---|---|
| One i widok-czeslawa.mjs | Na grafitowym tle jedno pomarańczowe działanie z czasownikiem. Historia i Pamięć jako drugorzędne tekstowe przyciski. Czerwony STOP zachowuje nazwę i położenie niezależnie od awarii sieci |
| Dziennik i dziennik-aktywnosci.mjs | Zachować rozróżnienie biegu i pozostałych aktywności. W pytaniu o wpis pokazać rodzaj, datę i dostępny dystans albo czas. Przenieść wzorzec powrotu z fokusem. Otwarcie wpisu nie nadaje zgody sportowej |
| widok-planu.mjs | „Zobacz w planie” prowadzi do konkretnego dnia. „Zapisz zmianę planu” dopiero po porównaniu. Oddzielać podgląd od działania tak jak w potwierdzeniu odblokowania |
| widok-trenera.mjs | Wykorzystać kontekstowe nazwy akcji z imieniem zawodnika. Przywracać filtr i wiersz po zamknięciu. Nie przenosić historii prywatnej do widoku zespołu |

Wydzielać status tekstowy z kropką, grupę drugorzędnych działań, listę definicji uprawnień i osobną strefę STOP. Styl demonstratora obejmuje body i header, więc przed integracją ograniczyć selektory do kontenera rozmowy. Zachować widoczny fokus, etykiety i czytelność bez koloru.

## Wyniki i odtwarzanie

Chromium 156.0.8078.79 na Linuxie, Node 24.22.3. Testy automatyczne Playwright Python bez płatnych wywołań. Dowody w katalogu proby. Każdy log pochodzi z syntetycznego profilu.

| Próba | Wynik |
|---|---|
| layout | 24/24. Start, ustawienia, pamięć i STOP. 320 × 568, 360 × 800 z dotykiem i DPR 2, 1366 × 584. Bez przewijania poziomego, STOP w całości. 100% standard, 200% rozmiaru bazowego w Lite z ograniczeniem ruchu i czterokrotnym spowolnieniem CPU |
| pocket | 6/6 wariantów biegowych, oba rozmiary tekstu dla każdego ekranu. Środki przycisków osiągalne i oddzielone. Przy 320 × 568 i 200% rozmowa ma wysokość 76 px, STOP 84 px. W trzech próbach po STOP widoczny brak potwierdzenia. Skontrolowano Enter, Escape, powrót fokusu, blokadę, anulowanie, odblokowanie oraz ponowne zamknięcie dostępu |
| axe i pocket | axe-core 4.14.1 bez wykrytych naruszeń w 4 stanach zwykłych i 6 biegowych. Wirtualny czytnik Guidepup odnalazł nazwy STOP, Porozmawiaj, Historia i Pamięć. Po korekcie nazwy Pamięć i dodaniu fokusu przewijanego obszaru powtórzono skany |
| check | Edycja, usunięcie, przywrócenie pamięci, dwa profile, powrót ochrony po F5, wyjaśnienie i STOP w pamięci |
| voice i board | Symulowane zdarzenia przeglądarki z oryginalnym sterownikiem. Przerwanie i STOP wygaszają usta. W galerii 8 akcentów dla próbki polskiej i 0 w Lite |
| endurance i still | Przy CPU ×4 po 18 000 powtórzeń słuchania brak ponownych zapisów atrybutów body, po 120 cyklach bez przyrostu liczby elementów. Wirtualne 30 minut ciszy w każdej wersji, 60/60 identycznych próbek PNG względem początku danej wersji |

W repozytorium ustaw LAB na adres lokalnej instancji, AXE_JS na axe.min.js. Dla READER_JS zbuduj przez esbuild --bundle --platform=browser plik z importem {virtual} z @guidepup/virtual-screen-reader 0.38.0 oraz przypisaniem window.reader=virtual. W pierwszej czystej instancji uruchom kolejno check.py, layout.py, endurance.py i voice.py. W drugiej, z odrębnym LOCALAPPDATA, uruchom pocket_test.py, accessibility.py i quiet.py. Porównanie portretów opisuje README. W paczce skrypty są w testy. Do ponownego testu porównania udostępnij katalog z Portrety.html na lokalnym porcie 8690.

Nie testowano fizycznego M12 ani Windows. Profil 360 × 800 przy DPR 2 przybliża ekran 720 × 1600. Wymaga sprawdzenia na urządzeniu pamięci, polskiego lektora, czytelności w słońcu i gestów TalkBack oraz na Windows z NVDA. Powiększenie dotyczy tekstu bazowego, nie całego interfejsu systemowego. Skany nie dowodzą pełnej zgodności WCAG.

### Próba komfortu z człowiekiem

Na siedząco, w tej samej jasności ekranu, przeprowadź dwie sesje w różne dni. Zmień kolejność Lite i standardu pomiędzy uczestnikami. Przeplataj swobodną rozmowę, dłuższe słuchanie i ciszę. Przed startem oraz po 10, 20 i 30 minutach zanotuj zmęczenie wzroku i rozproszenie w skali 0–10, przymus odwracania wzroku oraz błędy odczytu stanu mikrofonu. Pozwól zakończyć w każdej chwili, przerwij przy dyskomforcie. Osobno sprawdź, czy uczestnik po STOP wie, że urządzenie nie potwierdziło zatrzymania. Do czasu tych prób wnioski o komforcie pozostają hipotezą.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
