# NR-01 — przejęcie, zgodność i lista do sprawdzenia na telefonie

## Dla integratora (Klaudiusz I)

Gałąź `claude-cloud/NR-01-running-engine`, baza `wydanie/native-run-baza-1` (`120ad29b9c47fd25321615bd99beb8a53b7baf93`).
W `NATIVE-RUN.md` gałąź NR-01 nazywa się `claude-cloud/native-run-matematyka`; pracowałem na nazwie z polecenia Dyrektora. Do decyzji integratora, która nazwa zostaje.

Zakres zmian: wyłącznie `native-run/wzorzec/`. Żadnej zmiany w `native-run/kontrakt/`, `one/`, Androidzie, manifestach, wydaniach.
Pierwszy commit gałęzi (`9c5cd422`) dodał szkic w `one/nr01/`; kolejny go stamtąd usunął, więc różnica względem bazy nie zawiera nic w `one/`.

Kolejność przejęcia:
1. `git diff --stat 120ad29b…HEAD` ma pokazać tylko `native-run/wzorzec/`.
2. `node native-run/kontrakt/sprawdz.mjs node native-run/wzorzec/odtworz.mjs` → 16/16.
3. `node --test native-run/kontrakt/kontrakt.test.mjs native-run/wzorzec/wzorzec.test.mjs` → 6 + 146.
4. Decyzje do podjęcia są w `PROPOZYCJE.md`. Żadna nie jest potrzebna, żeby wzorzec działał na v1.

Testy `native-run/` nie są dziś w żadnym workflow. Wpięcie ich do CI jest zmianą wspólną i należy do integratora (propozycja P8).

## Dla Astry III: jedna implementacja algorytmów

Wzorzec i silnik w Kotlinie mają dawać te same liczby z tych samych zdarzeń. Trzy stopnie zgodności, od najsłabszego:

```bash
node native-run/kontrakt/sprawdz.mjs <polecenie silnika>           # 16 wektorów kontraktu
node native-run/wzorzec/sprawdz-nr01.mjs <polecenie silnika>       # 15 wektorów z wynikiem policzonym ręcznie
node native-run/wzorzec/porownaj-silniki.mjs <polecenie silnika>   # 178 dzienników, pole po polu ze wzorcem
```

Polecenie silnika czyta dziennik ze standardowego wejścia i wypisuje `{"stan":{…},"komunikaty":[…]}`.
Tolerancje trzeciego stopnia: czasy i liczniki dokładnie, dystans 0,2 % + 1 m, chwile kilometrów i odcinków 1 s, czas ruchu 3 s.
Różnica większa niż tolerancja jest do wyjaśnienia w jednym z silników, nie do poszerzenia tolerancji.

Rzeczy, które łatwo zrobić inaczej i dostać inne liczby:
- wszystkie czasy z `t`, nigdy z czasu ściennego; arytmetyka na liczbach podwójnej precyzji, zaokrąglenie dopiero w wyniku;
- kolejność: najpierw upływ czasu (`uplyw`), potem zdarzenie, na końcu nadzór (odcinki na czas, luka, postój, tempo);
- szum: mediana z 25 reszt, reszta z trzeciej różnicy podzielona przez 20, wariancja = mediana / ln 2 / 2;
- średnia z odczytów z ostatnich 2,5 s (najwyżej trzy), włączana od zmierzonego szumu 0,5 m;
- postój liczony wstecz i przenoszony między szufladami czasu, nie „od teraz”;
- stan silnika musi się dać zapisać i odczytać w dowolnym miejscu bez zmiany wyniku (test „120 przebiegów losowych”).

Stałe są w jednym miejscu: `PROGI` w `silnik.mjs`. Proponuję, żeby Kotlin miał je w jednym pliku o tych samych nazwach.

## Czego wzorzec nie rozstrzyga (granice)

Kotlin, Android, uprawnienia, usługa pierwszoplanowa, źródło położeń, audio: Astra III. Wygląd: Astra II. Audyt danych: Astra I. Odbiór: Janusz.
Wzorzec nie mówi, skąd brać położenia ani jak często; mówi, co z nimi zrobić.

## Do sprawdzenia na telefonie

Tego symulacja nie pokaże. Każdy punkt to nagranie dziennika `native-run-v1` i porównanie z prawdą znaną skądinąd.

1. Bieżnia 400 m, pierwszy tor, 10 okrążeń: dystans wobec 4000 m, okrążenia z ręki wobec 400 m. Osobno telefon w ręce, na ramieniu, w kieszeni.
2. Prosta o znanej długości (atestowana trasa albo odcinek z mapy geodezyjnej), bieg i marsz.
3. Rzeczywisty szum: czy reszty trzeciej różnicy z prawdziwego odbiornika dają szum zgodny z rozrzutem na postoju. Jeśli odbiornik sam wygładza położenia, zmierzony szum będzie zaniżony i próg ruchu za niski.
4. Dryf na postoju: 10 i 30 minut leżenia telefonu pod gołym niebem, przy ścianie budynku, pod drzewami i w kieszeni stojącego człowieka. Ile metrów nabija,
   jaka jest ocena jakości, ile wynosi `dryfPostoju` wobec zgłaszanej dokładności. Symulacja zakłada dryf, który wymyśliłem; telefon pokaże prawdziwy.
   Osobno: bardzo wolny marsz (0,8 m/s) po odmierzonej prostej, ruszenie po kilku minutach stania, przejścia po 10 i 25 m między postojami, wahadło z nawrotem w miejscu.
5. Zgłaszana dokładność wobec rzeczywistej: czy 68 % odczytów mieści się w promieniu, który podaje telefon.
6. Tunel albo przejście podziemne o znanej długości: długość luki, szacunek, komunikaty.
7. Las i wysoka zabudowa: udział `metryOgraniczone`, ocena jakości, błąd wobec trasy z mapy.
8. Odczyty paczkami po wygaszeniu ekranu i w trybie oszczędzania energii: czy w ogóle występują i z jakim opóźnieniem.
9. Zabity proces i restart telefonu w czasie biegu: czy aplikacja zapisuje `przerwa` z właściwym zegarem i długością.
10. Przestawienie zegara i zmiana strefy czasowej w czasie biegu.
11. Wysokość: barometr wobec GPS, przewyższenie na podbiegu o znanej różnicy wysokości, płaska bieżnia.
12. Trening wzorcowy 6 × 800 m na bieżni: chwile zmiany odcinka wobec linii 800 m i 400 m, opóźnienie komunikatu wobec zdarzenia.
13. Uwagi o tempie w prawdziwym biegu: czy 10 s i dwa na odcinek są odbierane jako rozsądne.
14. Zużycie energii przy odczycie co sekundę przez 4 godziny.

Do czasu tych nagrań nie twierdzę, że telefon mierzy z określonym błędem. Twierdzę, że wzorzec z danych o znanej prawdzie wyprowadza liczby z błędem podanym w `wyniki/egzamin.md`.
