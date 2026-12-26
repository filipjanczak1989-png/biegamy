# Signature Experience • przekazanie dla Klaudiusza I

Gałąź codex/astra-signature-experience powstała bezpośrednio na codex/one-grand-convergence-ii w wersji a05085e7282b18a01f61dbfd783335029e0d9f55. Poprzedni Design System jest już częścią tej bazy. Identyfikator docelowy jest w pliku START.md pakietu. Nie nakładać ponownie Design System 3.0 ani poprawki Centrum II na to drzewo.

## Odtworzenie

W osobnej kopii repozytorium z Git, Node 24.12.0 i npm pobrać gałąź lub zastosować One.patch od wskazanej bazy. W katalogu głównym uruchomić

```sh
node one/instaluj.mjs
node one/publiczne.mjs
node one/zywe/start.mjs --port-8191
```

Używać wyłącznie odrębnego katalogu danych syntetycznych. Lokalnie otworzyć http://127.0.0.1:8191/genesis i wybrać rolę. Host pozostaje na loopback. Warianty L pochodzą z pamięciowego serwer.mjs. Publiczne strony zaczynają się od /witaj. Galeria to osobny zbiór materiałów przeglądowych. Po rozpakowaniu działa również bez serwera przez index.html.

## Zmiany do połączenia

- design3/one.css importuje design3/signature4.css. publiczne.mjs dopuszcza dwa konkretne pliki. Po zmianie listy restartować gospodarza. Plik design3/share.mjs jest zależnością panelu, więc sprawdzić jego obecność również w procesie budowania paczek. Nie zmieniano CSP, zakresów sesji ani bazy.
- widok-startu.mjs wyświetla bieżący plan obok odprawy i celu. Pora pochodzi z zegara Europe/Warsaw. Na pierwszym miejscu start w dniu biegu, następnie najlepszy wynik z datą wczorajszą, potem cel. Rekord w danych nie przesądza, że wczoraj użytkownik poprawił poprzedni czas. Brak planu pozostaje odrębny od potwierdzonego odpoczynku. Odprawa pobierana jest niezależnie przez czeslawStart. Może się pojawić później niż plan. Polecenie zwraca także historię, której kafel nie wypisuje ani nie przechowuje. Warto udostępnić w przyszłości lżejszy odczyt samej odprawy.
- widok.mjs, widok-czeslawa.mjs, panel.mjs i studio/ekran/widok.mjs zachowują techniczny typ rozmowy. Studio pozwala otworzyć rozmowę z konta zawodnika, trenera, właściciela lub pracownika. Nie ma nowego kanału na urządzeniu współdzielonym. Widok analizy ma dostęp do rozmowy o treningu. W odpowiedzi analitycznej dla samego zawodnika bez znacznika zdrowia można dołączyć wykres ostatnich tygodni. Odczyt pochodzi z analiza, nie z interpretacji tekstu. To kontekst dziennika, a nie liczby wyodrębnione z wypowiedzi.
- Propozycje pokazują skutek zatwierdzenia z pola opis. Przyciski wywołują oryginalne polecenia. Obecną wartość pokazuje odpowiedź, jeżeli przekazał ją silnik. Nie każdy typ proponowanej zmiany ma strukturalne wartości przed i po. Historia i preferencje pozostają w obecnych granicach zgód.
- widok-planu.mjs używa raportTreningow także dla zakresu sezonu wybranego dwiema datami. Limit 371 dni włącznie wynika z plan-zawodnika.mjs. Kilometry dotyczą biegania. Przy niepełnym dystansie nie proponujemy eksportu jego sumy.
- widok-treningow.mjs, widok-analizy.mjs i heritage/galeria.mjs dodają eksport własnej aktywności, rekordu i ważnej odznaki. Podium korzysta z istniejących przyznań, między innymi pierwszy_krok, pierwsza_5tka, dwucyfrowy, half_marathon, maratonczyk, plan_ukonczony i powrot_silniejszy. Nie ustanawia progów. Niektóre pozycje katalogu nie mają aktywnej reguły. Obecne 21 i 42 km w opisach katalogowych nie są potwierdzeniem ukończenia oficjalnego półmaratonu ani maratonu.
- W World okno hosta po otrzymaniu potwierdzonego wyniku gry proponuje kartę z wyraźnym oznaczeniem wirtualnym. Nie wnioskuje, czy osoba ukończyła całą trasę. W skladniki.mjs etykiety dostarczanego HTML dostają nowe imię po weryfikacji przypiętych plików. Bez ingerencji w 3D, HUD, symulację ani kod sterujący. laboratorium.mjs zachowuje opisy ograniczeń pokazu.

## Kontrakty i zależności

Klaudiusz V i I • JEDEN-WIESLAW.md i INTEGRACJA-ALIVE.md wskazują media/czeslaw.webp do czasu dostawy. W sprawdzonym wydaniu nie ma czeslaw/alive/manifest.json, czeslaw/postac.mjs ani czeslaw/stany.mjs. Nie dodano innego wizerunku. Po wdrożeniu wspólnego komponentu zastąpić statyczny portret w odprawie i rozmowie. Wskaźnik pisania reaguje na pole tekstowe, wskaźnik oczekiwania na obietnicę serwera. Nie są to dane z mikrofonu. Animowana jest oprawa, nie twarz. Nie przekazywać postaci treści rozmów ani danych sportowych.

Klaudiusz II • POWIERZCHNIE.one ma glos=false. Odsłuch, mówienie i synchronizacja ust nie zostały uruchomione. Brak zatwierdzonego interfejsu natężenia humoru. Pozostawiono dostęp do obecnych preferencji stylu. Prywatne wypowiedzi, pytania i notatki nie są źródłem cytatu na grafice. Eksport puenty jest dostępny wyłącznie dla własnej odpowiedzi lokalnej asystenta bez znacznika zdrowia i tylko gdy silnik zwróci pole puenta.

Astra I • zmieniono etykiety nowych okien i wybrane miejsca wspólne. Zachować nazwy techniczne. Pełne przejście przez teksty CMS, warstwę językową silnika, Next, głos i starsze moduły jest odrębną pracą. Stare imię w dawnych rozmowach pozostaje, zgodnie z kontraktem. CSS i opisy demonstracyjne nie powinny usuwać ostrzeżeń o danych testowych, ograniczeniach ani braku zgody.

Astra III i Klaudiusz IV • sprawdzić wynik z pełnej wyprawy, ekrany współdzielone oraz wejście do rozmowy po zmianie organizacji. Zespół Windows • Centrum II jest na osobnej bazie a6ece78c67eb36b4a9d0ffdd5b971ec1f671776a. W pakiecie jest osobny patch dla one/delivery z portretem, zmianami etykiet i stylów oraz wpisem statycznym portret.webp. Nie zmienia docelowego SHA uruchamianego przez launcher. Aktualizacja wydania uruchamianego przez Centrum należy do jego właściciela.

To przekazanie dokumentacyjne. Żadne z tych uzgodnień nie jest przedstawiane jako zatwierdzone przez pozostałych autorów.
