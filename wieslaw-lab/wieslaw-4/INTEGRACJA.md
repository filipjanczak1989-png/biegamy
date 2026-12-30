# ONE BUTTON IV • notatka integracyjna

Integracja z produktem zostaje u Klaudiusza I. Nic poza `wieslaw-lab/` nie zostało zmienione. Poniżej: co trzeba wiedzieć przy przenoszeniu i co należy do właścicieli innych plików.

## 1. Reguły prywatności, które musi zachować każda integracja

1. Każdy wpis pamięci ma znacznik `lokalne`. Wpis powstały z wypowiedzi bez zgody na model jest lokalny i zostaje taki po poprawce, edycji, potwierdzeniu, przywróceniu z kosza, restarcie i eksporcie. Odblokowuje go wyłącznie świadome udostępnienie na ekranie pamięci albo powtórzenie tej samej treści za zgodą.
2. Każda tura rozmowy niesie pochodzenie: `lokalne` (padła bez zgody na model albo odpowiedź użyła wpisu lokalnego) i `zakres` (`sport`: odpowiedź niosła dane One; `pamiec`: odpowiedź niosła wspomnienia).
3. Historia dla modelu jest składana przed każdym wywołaniem z aktualnych zgód. Odpowiedź, której zakres nie jest dziś dozwolony, jest zastępowana zdaniem „(Tę odpowiedź podałem lokalnie i nie ma jej w tym zapisie.)”. Tego znacznika kontrola stylu nie przepuści do rozmówcy.
4. Streszczenie rozmowy, epizody i refleksja po rozmowie powstają wyłącznie z wypowiedzi rozmówcy powiedzianych za zgodą. Rozmowa w całości bez zgody daje epizod lokalny.
5. Odpowiedź lokalna One („Jutro w planie…”) ma zakres `sport` także wtedy, gdy model w niej nie uczestniczył. To było źródło XXIII-02.

Kod: `dusza/pamiec.mjs` (`zapisz`, `popraw`, `sprostuj`, `tura`, `historia`, `zamknijSesje`, `cofnijTure`), `dusza/umysl.mjs` (`przed`, `odpowiedz`, `opisz`, `zamknij`).

## 2. Protokół klienta (dla każdego widoku)

`one-button/lacze.mjs` to gotowe łącze klienta. Zasady, które realizuje:

1. Epoka klienta rośnie przy zmianie konta, cofnięciu zgody, usunięciu rozmowy i STOP. Odpowiedź z wcześniejszej epoki nie jest pokazywana ani czytana.
2. Przerwanie przy zmianie konta idzie do konta, które turę zaczęło, nie do nowego.
3. STOP zawsze działa lokalnie. Jeśli serwer go nie potwierdził, klient mówi to wprost, pamięta zaległy STOP i wysyła go przed jakimkolwiek innym żądaniem.
4. Potwierdzenie doręczenia: pytanie z polem `receipts: true` dostaje w odpowiedzi `receipt`; klient potwierdza przyjętą odpowiedź polem `ack` w następnym żądaniu. Niepotwierdzona wymiana znika z rozmowy przy następnej turze i przy zamknięciu rozmowy. Bez `receipts` serwer zachowuje się jak dotąd.
5. Trzy osobne operacje: `interrupt` (przerwanie wypowiedzi, rozmowa trwa), zakończenie rozmowy po stronie klienta (mikrofon wyłączony, treningu nie dotyka), `stop` (zatrzymanie treningu i rozmowy).

Serwer (`lets-talk/server.mjs`) dodatkowo anuluje turę, gdy połączenie zostało zerwane przed odpowiedzią, oraz po 25 sekundach.

## 3. Dla Astry II (widok Alive III, pliki bez zmian)

Widok działa na rdzeniu IV bez modyfikacji; kopia jest w `alive-iii/` z sumami kontrolnymi, a serwer odmawia podania pliku o innej sumie.

- **W4-01** (`view.mjs`): po odpowiedzi `{stale:true}` zmienna `pending` zostaje ustawiona, więc napis „Myślę…” i ukryte pole pisania trwają do odświeżenia strony. Nic nie wycieka. Propozycja: wyzerować `pending` i wywołać `render()` tam, gdzie `pytaj` zwraca `{stale:true}`, oraz w `clearTurn()`.
- Widok rozmawia z serwerem bezpośrednio przez `fetch('/turn')`. Żeby dostać zaległy STOP i potwierdzenie doręczenia, wystarczy zastąpić funkcję `request` wywołaniami `lacze.mjs` (interfejs: `pytaj`, `stan`, `wyslij`, `przerwij`, `zmienKonto`, `ustawZgode`, `usunRozmowe`, `stop`).
- Nowe powody wstrzymania ze sterownika: `uniewazniona`, `zgoda`, `polaczenie`. Widok nie ma dla nich podpowiedzi i pokazuje tekst domyślny.
- Wymagana wersja Node w `Start.cmd` Alive III to 24; pakiet IV działa od 22.

## 4. Dla Astry III (audio i współbieżność)

Jej zestaw `check146/iv/iii/check.py` uruchomiony bez zmian na `66a6de86`: HTTP 11/11, przeglądarka 26/27, zdarzenia mowy 11/12. Dzienniki: `wyniki/wieslaw-4/astra3/`.

- **W4-02, otwarte**: utrata sieci w chwili, gdy tura czeka na drugi czytnik. Serwer nie widzi zniknięcia klienta, bo emulowana utrata sieci nie zamyka połączenia, i wykonuje jedno wywołanie modelu. Rozmowa zostaje czysta, STOP jest lokalny i ponawiany. Możliwe domknięcie, do decyzji: po zakończeniu drugiego czytnika serwer czeka na świeży sygnał obecności klienta (do około 0,5 s) i dopiero wtedy woła model. Koszt: do pół sekundy opóźnienia w turach z drugim czytnikiem. Nie wprowadziłem tego bez uzgodnienia, bo zmienia czas odpowiedzi.
- Zmiana oczekiwania w jej kryterium GO, którą przyjąłem: po utracie połączenia rozmowa się wstrzymuje i nie wznawia sama (wcześniej wracała do słuchania). Opis w `../dokumenty/ZMIANY-SPECYFIKACJI.md`.
- Fizyczny mikrofon, echo, słuchawki, wskaźniki systemowe: nietestowane tutaj.

## 5. Sports Brain Cloud II 1.4.6

Kopia tylko do odczytu w `sports-brain-1.4.6/` (27 plików z `67146665e0d85b10174ae219f1a2d5cbebb2696f`, `MANIFEST.json` z sumami; test pilnuje, że nic nie zostało zmienione ani dodane). Most: `sports-brain/most.mjs`.

- Kontrakt danych `biegamy-dane-wieslawa-v1`; gospodarz dostarcza dane konta i trzyma wątek rachunku.
- Do rozmowy idą wyłącznie gotowe zapisy. Zdanie „dlaczego” jest składane tylko z pól `zapis`; czego Sports Brain nie wie (`nieWiadomo`), to Wiesław mówi wprost.
- Przy żywym modelu każda liczba w odpowiedzi na „dlaczego” jest sprawdzana funkcją `sprawdzWypowiedz` Cloud II; liczba spoza wyniku odrzuca odpowiedź modelu na rzecz zdania z zapisów.
- Narzędzia są tylko do odczytu. Zmiana planu nadal wymaga świadomego zatwierdzenia w One.
- W laboratorium źródłem danych jest konto syntetyczne. W produkcie dane konta poda One; most trzeba wtedy zasilić prawdziwym źródłem zamiast `zrodloSyntetyczne`.

## 6. Otwarte decyzje (bez zmian z mojej strony)

1. Fałszywe alarmy reguły części ciała w `rdzen/bezpieczenstwo.mjs` na zwrotach potocznych (10 w 391 turach egzaminu 30 dni, tyle samo co w III). Zabezpieczeń nie osłabiam bez decyzji integratora.
2. Retencja wpisów wywnioskowanych z rozmowy: 90 dni, chyba że użytkownik je potwierdzi. Po trzech miesiącach Wiesław nie pamięta niepotwierdzonych drobiazgów. To zamierzone; do decyzji, czy użycie wpisu w rozmowie ma go odświeżać.
3. Który wariant pamięci ma być domyślny po próbie na żywo: `dluga` czy `oszczedna`, z pamięcią podręczną dostawcy czy bez.
