# Konta BiegaMy.run w One, bez ponownej rejestracji

**Odpowiedź: tak, da się zachować istniejące konta.** Nikt nie zakłada konta od nowa, nie zmienia e-maila ani hasła. One pyta o tożsamość to samo logowanie, z którego korzysta BiegaMy.run, i nie prowadzi własnej bazy haseł.

Wszystko poniżej sprawdziłem na próbnym wydawcy logowania, który działa na tym samym komputerze co One. **Z produkcją nic się nie łączyło, żadnych kluczy ani danych nie pobrano.**

## Jak to działa

1. Osoba wpisuje w One ten sam e-mail i hasło co w BiegaMy.run. Przeglądarka wysyła je **wprost do logowania BiegaMy.run** (Supabase Auth). Serwer One hasła nie widzi.
2. Logowanie oddaje podpisany żeton z niezmiennym numerem osoby (`sub`). Zmiana e-maila lub hasła tego numeru nie zmienia.
3. One pyta wydawcę, czy żeton jest prawdziwy i czy sesja nadal trwa (`GET /auth/v1/user`). Używa do tego publicznego klucza publikowalnego. **Nie ma i nie potrzebuje żadnego tajnego klucza, a klucza podpisu produkcji nie trzeba zmieniać.**
4. Pierwsze wejście wymaga jednorazowego zaproszenia, bo Beta jest zamknięta. Link wydaje Filip jednym poleceniem na serwerze (`biegamy-one zapros beta 5`), najwyżej na 20 miejsc. One pyta jeszcze tylko, jak osobę nazywać. Powstaje profil One pod losowym numerem, powiązany z kontem BiegaMy.run przez skrót, a nie przez adres.
5. Każde następne wejście trafia od razu do tego samego profilu.

## Czego One nie dostaje i nie zapisuje

Hasła, adresu e-mail, telefonu, żetonu odświeżania, danych z profilu BiegaMy.run. Próba w Chromium sprawdza to na wszystkich żądaniach wysłanych do One. W bazie One zostaje skrót SHA-256 pary „dostawca i numer osoby", kasowany razem z kontem.

## Zaproszenie

Samo konto BiegaMy.run nie wystarcza. Kod ma 80 bitów losowości, działa raz i przez 14 dni, a dziennik zna tylko jego skrót. Przepada dopiero razem z założeniem profilu, więc pomyłka przy haśle go nie zużywa. Usunięte konto oddaje miejsce, ale stary kod już nie wpuści. Liczbę miejsc zmienia tylko commit dyrektora (`one/hosting/decyzje.mjs`).

## Zabezpieczenia adaptera (`one/genesis/dostawca-biegamy.mjs`)

- Żeton przechodzi tylko z potwierdzeniem wydawcy. To wydawca zna klucz (dziś wspólny sekret HS256, kiedyś może ES256), wie, czy konto istnieje, czy nie jest zablokowane i czy sesja trwa. Wariant ze sprawdzaniem lokalnym kluczem publicznym (`sprawdzanie: "klucz"`) zostaje dla projektów z ES256.
- Zanim cokolwiek wyjdzie do sieci, One sprawdza wydawcę, odbiorcę, rolę `authenticated`, brak konta anonimowego, termin, czas wydania i poziom logowania. Klucze i adresy podane w samym żetonie nie mają znaczenia.
- Awaria logowania daje „logowanie nie odpowiada", nigdy „złe hasło". Najwyżej 10 pytań naraz i 120 na minutę.
- Klucz tajny wklejony przez pomyłkę zamiast publicznego zatrzymuje start serwera.
- Żeton działa raz i tylko przez 5 minut od wydania. Sesja One trwa do 30 minut i sama się odnawia świeżym żetonem, najdłużej 12 godzin od podania hasła.
- Wylogowanie, zmiana hasła, blokada albo usunięcie konta w BiegaMy.run zamykają drogę do One: nowego wejścia nie ma od razu, a otwarta sesja gaśnie najpóźniej po pół godzinie.
- Role z dostępem do danych innych osób (trener, właściciel, administrator, operator) wymagają drugiego składnika, także przy przełączaniu roli wewnątrz One. Zawodnikowi wystarcza hasło.
- Kopia danych i usunięcie konta wymagają ponownego podania hasła. Samo odświeżenie sesji nie wystarcza.

## Czego nie przenosimy automatycznie i dlaczego

| Co | W BiegaMy.run | Propozycja |
|---|---|---|
| Rola zawodnika | wiersz w `athletes` z `user_id` | Zaproszenie do organizacji. Osoba przyjmuje je jednym przyciskiem |
| Rola trenera | wiersz w `coaches` | Trener sam zakłada organizację. Rola z wpisu w metadanych konta (`user_metadata.role`) nie jest dowodem, bo użytkownik może ją zmienić |
| Relacja z trenerem | `athletes.coach_id` | Zarządca organizacji łączy osoby po przyjęciu zaproszeń |
| Zgody | brak odpowiednika sześciu zakresów One | Zawodnik udziela ich w One. Niczego nie zakładamy za niego |
| Historia treningów | `training_logs` i pokrewne | Osobny projekt z decyzją, podstawą prawną i próbą na kopii. Nie warunkuje wejścia do Bety |

Możliwy jest też drugi wariant: operator wcześniej łączy listę kont z profilami One, a osoba po zalogowaniu od razu widzi swoją organizację. Wymaga to pobrania danych produkcyjnych, więc czeka na osobną zgodę.

## Co trzeba zrobić przed podłączeniem

1. Próba z **osobnym, pustym projektem Supabase** i kontami syntetycznymi: jedno polecenie, opis w `one/supabase-test/SUPABASE-TEST.md`. Mój próbny wydawca odtwarza kod źródłowy i dokumentację, a nie działający system. Tylko prawdziwy projekt potwierdzi zgodność.
2. Odczytać w panelu produkcji trzy ustawienia (czas życia żetonu, CAPTCHA, drugi składnik). Niczego nie zmieniać.
3. Adres logowania i klucz publikowalny w konfiguracji serwera oraz osobny commit otwierający tryb `beta` po zgodzie dyrektora.
4. Trenerzy włączają kod z aplikacji na dwóch urządzeniach, w BiegaMy.run albo w One: Moje konto, Kod z aplikacji. Właściciele i pracownicy bez konta trenera robią to w One. Gdy ktoś zgubi oba urządzenia, usuwa je operator w panelu Supabase, w danych tego konta.

## Otwarte

- Osoba, która usunie konto w BiegaMy.run, traci możliwość logowania do One, ale jej dane w One zostają do czasu wykonania polecenia `usun … konto-macierzyste`. Docelowo BiegaMy.run powinno wysyłać do One podpisane powiadomienie. To zmiana w produkcji, więc jej nie robiłem.
- Żeton nie mówi, czy konto **ma** włączony drugi składnik, tylko czy go użyto. Dlatego regułę opieramy na roli.
- Konto z włączonym kodem zmieni zapomniane hasło dopiero po usunięciu urządzeń przez operatora. Tak działa Supabase: nowe hasło wymaga wtedy sesji potwierdzonej kodem.

## Próby

```bash
node --test one/genesis-logowanie.test.mjs          # adapter: kontrakt, podrobione i niepasujące żetony, rotacja kluczy
node --test one/genesis-wydawca.test.mjs            # potwierdzanie u wydawcy: HS256, ES256, unieważnienie, awarie, limity
node --test one/convergence-sesje.test.mjs          # odnawianie, wylogowanie i zmiana hasła na prawdziwym serwerze One
node --test one/convergence-logowanie.test.mjs      # kod z aplikacji: dwa urządzenia, włączenie w One, właściwa sesja przy wylogowaniu
node --test one/supabase-test.test.mjs              # narzędzia pustego projektu testowego
python3 one/convergence/proba-konta.py              # cała droga w Chromium
node one/convergence/start.mjs --demo --konta       # ręcznie: konta i hasła wypisze terminal
```

Źródła o Supabase: [klucze podpisu](https://supabase.com/docs/guides/auth/signing-keys), [pola żetonu](https://supabase.com/docs/guides/auth/jwt-fields), [drugi składnik](https://supabase.com/docs/guides/auth/auth-mfa).
