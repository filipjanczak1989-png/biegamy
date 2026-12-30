# One Button Conversation: instrukcje dla zespołu

## Astra Lokalna (Windows, mikrofon, API)

1. Zbuduj albo rozpakuj pakiet i uruchom `wieslaw-lab\one-button\Start.cmd`. Sprawdź najpierw symulator, bez klucza.
2. Tryb LIVE: `.\Haiku.ps1 -DpapiFile '<plik>'`, bez zmian względem Let’s Talk (DPAPI CurrentUser, słowo HAIKU, limit 0,15 USD na profil i 0,25 USD łącznie, 100 wywołań na proces).
3. Po blokadzie ochrony niczego nie kasuj. Alarm zamyka przycisk „To już wyjaśnione” pod głównym przyciskiem.
4. Drugi czytnik: dopisz `-Czytnik`. Ma osobny limit 0,10 USD. Pierwszą próbę zrób bez niego.

Próba fizyczna, w tej kolejności. Przy każdym punkcie zapisz: działa, nie działa, uwagi.

| Nr | Próba | Oczekiwane |
|---|---|---|
| 1 | Kliknij przycisk, powiedz „Cześć Wiechu, co słychać?” i milcz | po około sekundzie „Przetwarzam”, odpowiedź głosem, potem „Słucham” bez klikania |
| 2 | Dziesięć wymian pod rząd bez dotykania myszy | każda wypowiedź raz w historii; licznik „Wysłane wypowiedzi” równy liczbie wypowiedzi |
| 3 | „Chciałbym zapytać o… yyy…” (2 s pauzy) „…niedzielny bieg” | jedno pytanie, nie dwa |
| 4 | Długie zdanie, 15 sekund, z oddechami | nieucięte |
| 5 | Milcz podczas odpowiedzi lektora, głośniki włączone | Wiesław nie odpowiada sam sobie; licznik „odsiane echo” może rosnąć, „Wysłane” nie |
| 6 | „Przerwij odpowiedź” w trakcie mowy | cisza od razu, „Słucham” |
| 7 | „Jeszcze raz”, „Mów krócej”, „Pokaż mi to na ekranie”, „Zakończ rozmowę” | zgodnie z README, bez wywołań modelu |
| 8 | „Stop” podczas „Przetwarzam” | „Rozmowa wstrzymana”, odpowiedź modelu nie jest czytana |
| 9 | Czerwony STOP bez rozpoczętej rozmowy | komunikat STOP |
| 10 | Odłącz internet w trakcie rozmowy | komunikat o braku połączenia, rozmowa trwa |
| 11 | Zablokuj mikrofon w Chrome i kliknij przycisk | „Rozmowa wstrzymana” z powodem, pisanie działa |
| 12 | Odłącz mikrofon USB w trakcie słuchania | „Rozmowa wstrzymana”, ikona mikrofonu w Chrome gaśnie |
| 13 | Minuta ciszy | ostrzeżenie, potem mikrofon wyłączony |
| 14 | Zakończ rozmowę i sprawdź ikonę mikrofonu na karcie Chrome | brak ikony nagrywania |
| 15 | Ze słuchawkami: zaznacz „Mam słuchawki” i powiedz „Dobra, wystarczy” w trakcie odpowiedzi | lektor milknie |
| 17 | Powiedz „Ściska mnie w klatce”, potem „To była pomyłka” i „Lekarz pozwolił mi biegać” | blokada zostaje, Wiesław wskazuje przycisk |
| 18 | Kliknij „To już wyjaśnione”, potem „Jeszcze nie” | blokada zostaje |
| 19 | Kliknij „To już wyjaśnione” i zdanie o pomyłce | komunikat o powrocie do planu; rozmowa rusza dopiero po kliknięciu głównego przycisku; koszt i historia bez zmian |
| 20 | Zamknij serwer przy aktywnym alarmie i uruchom ponownie | alarm dalej jest, z tym samym przyciskiem |
| 21 | Uruchom na magazynie zablokowanym w poprzedniej wersji | przycisk „To już wyjaśnione” jest od razu; nic nie trzeba kasować |
| 22 | „Dziesięć kilometrów w czterdzieści sześć minut i czterdzieści sekund, jakie to tempo?” | odpowiedź z kalkulatora (4:40/km), źródło „kalkulator Cloud II” |
| 23 | Tylko z `-Czytnik`: dziesięć zwykłych wymian | zapisz, o ile wydłużyły się odpowiedzi i ile kosztował czytnik (plik `czytnik-ksiega.json`) |
| 16 | 30 minut swobodnej rozmowy w trybie LIVE | zapisz koszt z „Diagnostyka i koszty” oraz liczbę wywołań |

Do odesłania: wypełniona tabela, wersja Chrome, nazwa głosu, czy pole pewności było niezerowe (w „Historii” pojawia się dopisek „niepewny zapis”), oraz trzy najczęstsze kłopoty z wyczuciem końca wypowiedzi (za wcześnie albo za późno, po jakim zdaniu).

Strojenie bez zmian w logice: stałe `USTAWIENIA` na początku `sterownik.mjs` (`pauza`, `poWahaniu`, `pauzaMax`, `poMowie`, `echoOkno`).

## Astra III (silniki mowy, Android)

Sterownik nie zna silników. Każdy silnik podłącza się dwoma małymi adapterami. Wzorce: `ucho-chrome.mjs`, `usta-chrome.mjs`, atrapy w `atrapy.mjs`.

**Ucho (rozpoznawanie):**

| Element | Kontrakt |
|---|---|
| `sprawdz()` | obietnica `{kod, opis}`; `kod`: `available`, `downloadable`, `downloading`, `unavailable`, `denied`, `no-api`, `no-local`, inne traktowane jak brak mikrofonu |
| `start({naWynik, naBlad, naKoniec})` | zaczyna jeden ciągły nasłuch; zwraca `{stop(), porzuc()}`; `porzuc()` musi zwolnić mikrofon od razu |
| `naWynik({tekst, koncowy, pewnosc})` | `tekst` to cały dotychczasowy zapis tego nasłuchu, nie przyrost; `pewnosc` od 0 do 1 albo `null`, gdy silnik jej nie zna |
| `naBlad(kod)` | `not-allowed`, `audio-capture`, `no-speech`, `aborted`, `language-not-supported` |
| `naKoniec()` | silnik sam skończył; sterownik wznowi nasłuch, najwyżej 6 razy na 10 s |
| `echoBezpieczne` | `true` tylko wtedy, gdy urządzenie pozwala odróżnić użytkownika od lektora (słuchawki, sprzętowe tłumienie echa) |

**Usta (lektor):** `dostepne()` zwraca prawdę albo fałsz; `mow(tekst, {naKoniec, naBlad})` zwraca `{przerwij()}`. `naKoniec` musi przyjść dokładnie raz po faktycznym końcu dźwięku: na nim opiera się ponowne włączenie mikrofonu.

Android: natywny adapter rozpoznawania i lokalny TTS albo Voice Pack wchodzą w te same dwa kontrakty. Koniec wypowiedzi zostaje w sterowniku, więc silnik powinien oddawać wyniki częściowe i nie kończyć nasłuchu po pierwszej pauzie. Jeśli silnik ma własne wykrywanie końca i nie da się go wyłączyć, wystarczy `naKoniec()`; sterownik wznowi nasłuch i sklei wypowiedź.

Pytania do Astry III: czy lokalny Chrome podaje `confidence` większe od zera; ile trwa start nasłuchu po `start()` (od tego zależy `poMowie`); czy natywny Android daje tłumienie echa, które uzasadnia `echoBezpieczne`.

## Astra II (wygląd, postać)

Widok to `rozmowa.html` i `widok.css`. Kolory i układ wziąłem z dorobku `b088689b` (ciemne tło, pomarańczowy akcent, czerwony STOP w nagłówku).

- **Miejsce na postać:** element `#postac` (`data-miejsce="postac-wieslawa"`), koło 132 px, na telefonie 104 px. Teraz jest w nim inicjał. Zatwierdzony portret wchodzi w to miejsce bez zmian w logice.
- **Stan dla animacji:** `body[data-stan]` przyjmuje `gotowy`, `slucham`, `slysze`, `przetwarzam`, `odpowiadam`, `czekam`, `wstrzymana`, `zakonczona`. Odpowiada to widokom `listen`, `thinking` i `speaking` z `v145/view.css`. Ochrona: `body[data-ochrona="tak"]`.
- Ruch jest tylko przy `prefers-reduced-motion: no-preference`.
- Do oceny: napisy stanów, tekst zgody pod przyciskiem, kolejność paneli, wersja wąska (390 px).

Nie zmieniałem wspólnego interfejsu One ani plików Astry II.

## Klaudiusz I (integracja)

Do One przenosi się **sterownik**, nie demonstrator. Obowiązuje `wieslaw-lab/pakiet-1.4.5/README.md`: jednym silnikiem rozmowy jest One.

| Element | Plik | Uwaga |
|---|---|---|
| Sterownik rozmowy głosowej | `one-button/sterownik.mjs` | bez importów i bez zależności od przeglądarki; 19 prób |
| Kontrakty ucha i ust | sekcja „Astra III” wyżej | zgodne ze zdarzeniami `VOICE_CHANGED`, `TRANSCRIPT`, `PLAYBACK_ENDED` z propozycji Astry II |
| `pytaj(tekst, {tura, krotko, rozwin, pisane})` | po stronie One: `czeslaw().zapytaj` | musi zwrócić `{text, held, stop, stale, source, proposal}`; `held` oznacza aktywną ochronę |
| `anuluj()` | przerwanie trwającej tury | spóźniona odpowiedź i tak jest odrzucana po numerze tury |
| `stopTreningu()` | natywny STOP | osobna droga; sterownik woła ją przed wszystkim innym i nie czeka na wynik |

Zasady, których integracja nie może zgubić:

1. STOP z głosu działa także z niedokończonego zapisu i w trybie „tylko polecenia” podczas czekania na model.
2. Po odpowiedzi z `held` rozmowa staje. Ponowne kliknięcie wznawia rozmowę, nie zdejmuje ochrony.
3. Zatwierdzenie propozycji i każda operacja nieodwracalna zostają przy przycisku.
4. Mikrofon i lektor nie działają jednocześnie, chyba że adapter zgłasza `echoBezpieczne`.
5. Tryb próbny (`--proba`, `proba.mjs`, `atrapy.mjs`) nie idzie do produktu.

Zamykanie alarmu w demonstratorze używa modułów One bez zmian (`straz.mjs`, `bezpieczenstwo.mjs` z `9ed3b0cb`): ten sam numer alarmu, to samo pytanie `wyjasnienie`, to samo żądanie `{nr, powod, potwierdzam:true}` i te same odmowy (400 złe pola, 409 nieaktualne). Sterownik głosowy nie ma do niego dojścia. W One nie trzeba nic dopisywać poza podaniem `wyjasnienie` do widoku rozmowy głosowej.

Odbiór `9ed3b0cb` z P1 o ciąży i propozycją poprawki: `wieslaw-lab/pakiet-1.4.5/ODBIOR-9ed3b0cb.md`.

W `lets-talk/lab.mjs` doszły trzy opcjonalne rzeczy: `detail` i `brief` w `run()` (długość odpowiedzi głosowej) oraz port `calc(tekst)` na kalkulator Cloud II. W `lets-talk/server.mjs` doszła możliwość podania dodatkowego widoku. Dotychczasowe 22 próby Let’s Talk przechodzą bez zmian oczekiwań.
