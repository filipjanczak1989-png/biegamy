# RC XXII i Haiku • odbiór oddzielny od One 1.4.6

[RC XXII](https://github.com/filipjanczak1989-png/biegamy/tree/ced69355662e1ccd8e4a5c2ca33033fd6ef6773e/laboratorium/wicedyrektor/rc22) bada demonstrator. Powtórzyłem test.mjs i http.mjs z identycznego źródła w dwóch izolowanych kopiach z Node 24.22.3 i atrapą. Brak transmisji do dostawcy. [Powtórzenie](rc22.sh) wymaga lokalnych obiektów Git, uruchomienia z katalogu etapu V przez `bash rc22.sh ../../..`.

| Kod demonstratora | Wynik ogólny | Stare wywołania po revoke, forget, stop, interrupt | Stary tekst w następnej turze |
|---|---|---|---|
| 37a9e981 | 26/36 | 4/4 | 4/4 |
| 43db1d1b | 30/36 | 0/4 | 0/4 |

W pierwszej wersji identyfikator powstawał po oczekiwaniu na czytnik. Na [gałęzi autora](https://github.com/filipjanczak1989-png/biegamy/blob/43db1d1b955964c495945271ef8777aa05f1949a/wieslaw-lab/lets-talk/lab.mjs#L94-L106) zapis rewizji poprzedza oczekiwanie. Przy powrocie czytnika stara tura jest odrzucana. W pięciu próbach anulowania w fazie modelu spóźniona odpowiedź nie trafia do rozmowy. Dodatkowe regresje autora 3/3, w tym późny alarm i limit wywołań. Pozostałe sześć niespełnionych oczekiwań dotyczy personalizacji. **XXII-01 przeszedł te konkretne próby w demonstratorze.** Nie zamykam odbioru zintegrowanego produktu ani głosu. XXII-02 i XXII-03 nadal wymagają sprawdzenia źródła pamięci, korekt pojedynczych faktów i przestrzegania stylu bez wymyślania wspólnej historii.

## Warunki przyszłego backendu

[Instrukcja integratora](https://github.com/filipjanczak1989-png/biegamy/blob/89af1372c5be677d8138c7fb42779bc0fb2f0b5b/one/koordynacja/INTEGRACJA-ONE-BUTTON.md) oddziela tę funkcję od 1.4.6. Jedyny model to Haiku. Flaga wyłączona, limity 0 i brak klucza. Zachować warunki sekretów i pomiaru usage z etapu IV. Nie ufać polom account ani consent przesłanym przez demonstrator. Właściciel, organizacja, sesja, rola, osobowość, cel i zgody muszą pochodzić z serwera.

1. Przed pierwszym await utworzyć numer tury i zapisać rewizję zgody oraz sesji. Po każdym await i przed rezerwacją, przekazaniem transportowi, dalszym modelem, zapisem, odpowiedzią i wypowiedzeniem porównać wersje z aktualnym źródłem. Dwie zgody domyślnie wyłączone — przekazanie do modelu i trwała pamięć. Ponowne „tak” nie przywraca wcześniejszej tury.
2. Cofnięcie na dowolnym urządzeniu unieważnia wszystkie objęte zgodą tury i kolejki, w tym czytnika, retry, mowę i zapis pamięci. Przerwać transport w miarę możliwości. STOP i interrupt zatrzymują turę i lektora, nie oznaczają końca treningu ani usunięcia poprzedniej historii. Wylogowanie i zmiana konta czyszczą lokalny stan i cache odpowiedzi. Każda sesja po wznowieniu sprawdza aktualny stan, bez odtwarzania starej kolejki.
3. Nie zgubić opóźnionego sygnału niebezpieczeństwa. Utrwalić tylko wyższy alarm dla właściwego konta bez tekstu. Spóźnione clear nie zamyka sprawy. Zamknięcie wyłącznie świadomym potwierdzeniem bieżącego numeru. Przy braku budżetu lub awarii pokazać brak oceny i zachować lokalną ochronę, bez uznawania sytuacji za bezpieczną. Nie można wycofać już ujawnionej treści.
4. Najpierw limit liczby wywołań, następnie w jednej transakcji limit kwoty globalny i na osobę, dzienny oraz miesięczny. Osobne księgi logiczne reader i chat, wspólny pułap. Na nową fazę osobny idempotentny identyfikator. Nie wysyłać ponownie po restarcie. Liczyć wejście, zapis i odczyt cache oraz wyjście, bez treści.

| Moment anulowania | Księgowanie |
|---|---|
| Przed rezerwacją lub przy limicie wywołań | Zero rezerwacji i nowych wywołań |
| Zarezerwowane, potwierdzony brak wysyłki | Jednokrotne released, obciążenie 0 |
| Wysłane, niepewny wynik, timeout lub restart | unknown, pełna rezerwa do uzgodnienia z dostawcą, bez retry |
| Wiarygodne usage po anulowaniu | settled raz, zwrot różnicy, bez zwracania odpowiedzi ani pamięci |
| Koszt przekracza rezerwację lub dane sprzeczne | Wstrzymać nowe wywołania, zachować rezerwę i ręcznie uzgodnić oba liczniki. Nie ukrywać nadwyżki w rachunku. |

5. „Zapomnij” usuwa wskazane treści, streszczenia, propozycje, cache i bufory mowy. Odwołanie zgody na model nie stanowi polecenia skasowania niezależnie zatwierdzonych preferencji. Jedyny trwały zapis personalizacji to czeslawPamietaj One. Bez drugiej bazy wspomnień. Dla usunięcia trwałego wymagać potwierdzenia operacji i zapisu minimalnego znacznika usunięcia poza przywracaną kopią. Sprawdzić po restarcie i odtworzeniu, także w eksporcie, plikach WAL i kopiach. Nie zakładać, że samo usunięcie konta pokrywa operację „zapomnij”. Bez dowodu nie udostępniać odtworzonego stanu.
6. Przywracając po awarii najpierw zablokować AI. Uzgodnić księgę z nowszym stanem poza kopią, cofnąć zgodę domyślnie, nie uruchamiać zaległych tur. Ponowny start dopiero po uzgodnieniu niepewnych kosztów. Przy wycieku lub nieskutecznym STOP odciąć adapter, zachować lokalną obsługę One.

[tury.py](tury.py) jest modelem do testów pojedynczego koordynatora na atrapach z fikcyjnymi identyfikatorami. Symuluje transakcje, anulowanie, restart i rozliczenia. Nie zastępuje produkcyjnej autoryzacji, trwałych zgód, transportu ani koordynacji między procesami. Obserwator późnego alarmu dotyczy wyłącznie lokalnego czytnika i nie ma uprawnień do wysyłki. Integrację ze wspólnym mechanizmem limitów i szeregowanie cofnięcia względem startu transportu sprawdzić w docelowym adapterze. Osobno wymagane testy audio z instrukcji integratora.
