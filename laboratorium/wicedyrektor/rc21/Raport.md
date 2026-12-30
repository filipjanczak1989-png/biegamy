# RC XXI • Ile Wiechu pamięta i ile kosztuje rozmowa

**Decyzja robocza** • Pozostać przy Haiku 5.5. Najpierw poprawić dobór kontekstu, komunikaty ograniczeń i obsługę odpowiedzi. Sprawdzić nowy charakter w ślepym porównaniu. Jakość żywego modelu pozostaje niezmierzona.

Badana wersja [ONE BUTTON II](https://github.com/filipjanczak1989-png/biegamy/tree/37a9e98184e3e5138235915afaaab0a5eeb0c188/wieslaw-lab), SHA 37a9e98184e3e5138235915afaaab0a5eeb0c188. Odczyt kodu oraz test funkcji lab() używanej przez one-button/serwer.mjs. Nie wiem, na której wersji rozmawiał Filip. Nie analizowałem jego prywatnej rozmowy. Koszt API 0 USD, bez sprzętu, głosu i prawdziwego modelu. Żadnej zmiany produktu.

## Co dociera do Haiku

W probe.mjs użyłem sztucznego adaptera z odpowiedzią „Opowiadaj dalej.”. Dla każdej z 12 niezależnych informacji otworzyłem świeży profil w trzech wariantach. Każde pytanie trafiło do adaptera. Sprawdziłem obecność kluczowej frazy w żądaniu przed wygenerowaniem odpowiedzi. Pełne przykłady w trace.json.

| Warunek | Fraza w żądaniu |
|---|---:|
| Od razu | 12/12 |
| Po pięciu dygresjach | 4/12 |
| Po 30 min i 1 ms bezczynności | 0/12 |

To zwykłe wypowiedzi bez polecenia trwałego zapisu. Preferencje w rdzen/pamiec.mjs mają osobny mechanizm. W lets-talk/lab.mjs 158–189 przekazywane są cztery ostatnie pary po maksymalnie 200 znaków na stronę i cztery tematy po 120 znaków. Film i jazz zajmują tę samą kategorię. Korekta może wyczyścić całą historię. Należy poprawiać konkretny fakt. Przerwanej odpowiedzi nie traktować jako w pełni usłyszanej.

## Skąd sztywne odpowiedzi

Dla „Co mam dzisiaj w planie?” adapter otrzymał kategorię week i dostępność, bez treści planu. One lokalnie podało jutrzejsze 9 km. Tekst modelu „Co chcesz omówić?” przeszedł, „Jasne. Co chcesz omówić?” odpadł przez kropkę. W rozmowie o jazzie neutralny tekst przeszedł, rok 1959 i tekst powyżej 220 znaków zostały odrzucone. To celowo dobrane przypadki graniczne, a nie częstość odrzuceń. Przy sporcie model ma zakaz podawania faktów, a jego wkład musi być pytaniem bez kropki i wykrzyknika.

Propozycja dla Cloud III i Cloud II. Dla prostego pytania podaj dokładny lokalny wynik i zakończ. Dla wyjaśnień One przygotowuje autoryzowane, niesensytywne znaczniki, np. „dzień wolny, następna jednostka spokojna”. Liczby i plan wstawia One po kontroli wersji i uprawnień. Model może utworzyć krótką reakcję bez pytania. Nie wyłączać walidacji zdrowia ani prywatności. Odróżnić styl od niedozwolonej treści. Nie ponawiać automatycznie odrzuconych generacji. W diagnostyce bez tekstu pokazać źródło odpowiedzi, powód odrzucenia, liczbę wspomnień i tokenów, koszt, opóźnienie i stan lektora.

## Powtarzalny błąd księgi laboratoryjnej

W lets-talk/model.mjs adapter ustanawia limit 100 wywołań na instancję transportu. W adapter/haiku-transport.mjs limit jest sprawdzany przed wysłaniem. W lets-talk/lab.mjs 168–184 rezerwacja jest zakładana wcześniej, wyjątek kończy turę bez rozliczenia. Atrapa HTTP raportowała po 500 tokenów wejścia i 20 wyjścia. Po 100 odpowiedziach spent i reserved wynosiły po 0,006 USD. Po trzech kolejnych próbach liczba żądań POST pozostała równa 100, spent wynosiło 0,006, a reserved już 0,0068724. To zawyżenie rezerwacji, bez rzeczywistego obciążenia konta. Użytkownik dostał ogólny komunikat o niedostępności.

Naprawa. Oddzielić limit wywołań od limitu dolarowego. Przed rezerwacją atomowo sprawdzić dostępność transportu. Dla potwierdzonego lokalnego braku wysyłki zwolnić rezerwację dokładnie raz. Przy niepewnym stanie po wysłaniu zatrzymać ją do rozliczenia. Nie ponawiać w ciemno. Test po naprawie powinien zachować licznik 100 i rezerwację bez wzrostu. Nie usuwać limitu. Sprawdzić także komunikat o wykorzystaniu wspólnego limitu dla dwóch profili.

## Pamięć za zgodą

memory.py sprawdza samo wyszukiwanie SQLite po ponownym otwarciu bazy, przy symulowanym wieku wpisów 29 dni i dwóch profilach. Wszystkie 12 faktów wpisano ręcznie jako zatwierdzone. Metoda porównuje początki słów, zwraca maksymalnie dwa rekordy. Wynik 10/12 na pierwotnych pytaniach i 5/12 na dodatkowych parafrazach z para.py. Pytania przygotował autor próby. To mały eksperyment, bez testu automatycznego wydobywania wspomnień. Warunki różnią się od poprzedniego pomiaru, nie liczyć przyrostu skuteczności modelu. Nie wykryto obcego rekordu w badanych zapytaniach. Sprawdzono odmowę bez zgody, wygaśnięcie, sprostowanie i usunięcie wpisu. Kod laboratoryjny nie ma kompletnej autoryzacji, szyfrowania, czyszczenia kopii ani kontroli danych wrażliwych. Upływ terminu tylko wyklucza rekord z odczytu. Przykładowe 30 dni to parametr eksperymentu.

Wersja docelowa powinna korzystać z konta ustalonego przez sesję One i wersjonowania w trwalosc/magazyn.mjs. Stosować małą kartę faktu z datą, źródłem, zgodą i zatwierdzonymi synonimami, np. rower i jednoślad. Oddzielić „byłem w kinie” od „chcę pójść”. Daty względne zapisywać z datą odniesienia. Domyślnie brak trwałego zapisu. Odrębnie zgoda na przekazanie do API. Użytkownik może przejrzeć, poprawić, usunąć i wyłączyć pamięć. Usuń również ze streszczeń, indeksu, buforów i odtworzonych kopii. Blokuj spóźnione zapisy. Alarmy, cudze profile i prywatne notatki pozostają poza tym mechanizmem. Przy niejasności dopytać. Najpierw ocenić słownik i prosty indeks, potem ewentualnie lokalne wyszukiwanie semantyczne. Nie potrzebujemy nowego serwera do tej próby.

Dwa wykorzystane wzorce open source, przegląd dokumentacji bez instalowania pakietów lub kopiowania kodu:
- [Mem0](https://github.com/mem0ai/mem0/blob/01e71093f862b7a76d83384433f7be3a955da06e/README.md) pokazuje filtr user_id i top_k. Zastosować ograniczenie do uprawnionego profilu przed wyszukiwaniem.
- [LangMem](https://github.com/langchain-ai/langmem/blob/fe6d15e70d8bb0747683be4ac251f7841d8fafad/README.md) rozdziela magazyn i konsolidację w tle. W One scalać zatwierdzone fakty lokalnie, bez kolejnego płatnego wywołania po każdej turze.

## Koszty i granice

[Cennik Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) dla Haiku 5.5 do 100 000 tokenów wejścia na żądanie podaje 0,10 USD za milion wejścia i 0,50 USD za milion wyjścia. Powyżej progu stawki 0,50 i 2,50 USD. Nie zakładam automatycznego odnowienia promocji ani konkretnego salda. [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) ma minimum 512 tokenów dla tego modelu. Obecna persona ma 722 znaki, co nie potwierdza osiągnięcia minimum. Nie dopisywać wypełniacza. Przy stałym prefiksie 600 tokenów, jednym zapisie 5 minut i 19 trafieniach, oszczędność to 0,001011 USD dziennie na osobę. Najpierw mierzyć trafienia i rozliczać również cache_creation_input_tokens i cache_read_input_tokens, których obecny model.mjs nie dodaje do kosztu.

Założenie do planowania, 20 tur dziennie przez 30 dni. Rozmowa 1000/60 tokenów, czytnik 1400/30, oba na każdą turę. Dla orientacji pełny JSON jednego przykładowego zapytania czytnika miał 2804 znaki. Liczby tokenów są założeniami, nie odczytem API. W praktyce odpowiedź lokalna może zmniejszać udział wywołań rozmowy. Przy włączonym czytniku nie ograniczać ochrony w celu oszczędności.

| Osób aktywnych codziennie | Rozmowa USD | Łącznie z czytnikiem USD |
|---:|---:|---:|
| 2 | 0,156 | 0,342 |
| 100 | 7,80 | 17,10 |
| 1000 | 78 | 171 |
| 10000 | 780 | 1710 |

Każde dodatkowe 100 tokenów wejściowych w każdej z 600 tur kosztuje 0,006 USD miesięcznie na osobę. 100 dodatkowych tokenów odpowiedzi to 0,03 USD. Zyskiem z selektywnej pamięci jest też ograniczenie nietrafnych wtrąceń. Nie oszczędzać przez skracanie wszystkich reakcji do pytania. Założyć limit organizacji, podlimity użytkowników, osobne księgi czytnika i rozmowy, rezerwację przed wysyłką i alarmy 50/80/95%. Wyczerpanie budżetu oznaczać jawnie. Brak oceny bezpieczeństwa nie oznacza zgody na trening. Kwoty w kalkulatorze bez podatków, kursu, hostingu, automatycznych streszczeń i dodatkowych wywołań.

## Powtórzenie

Obok folderu RC21 przygotuj repo RC21-src z podanym SHA. Node 24, Python 3 ze sqlite3. W kopii RC21 uruchom kolejno node probe.mjs, python3 memory.py i python3 para.py. Skrypt Node używa wyłącznie atrap, blokuje globalny fetch i przekazuje sztuczny identyfikator testowy. Pliki wynikowe zostaną zastąpione. Kalkulator.html działa bez bibliotek. W Chromium zweryfikowano jego zawartość przez set_content, gdy polityka przeglądarki odmówiła otwarcia file://. Dalszy test wymaga odrębnej zgody na użycie prawdziwego modelu. Propozycja testu w Charakter.md.
