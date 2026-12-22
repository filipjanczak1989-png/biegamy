# Pusty projekt testowy Supabase dla One

**Stan: narzędzia gotowe i sprawdzone na atrapie z prawdziwym Postgresem. Projektu jeszcze nie ma, niczego nie utworzono i z niczym się nie połączono.** Utworzenie projektu wymaga zgody dyrektora.

Projekt służy wyłącznie do sprawdzenia logowania. One trzyma dane w swoich bazach na serwerze, więc baza tego projektu ma zostać pusta i zamknięta.

## Co robi Filip (cztery czynności)

1. W panelu Supabase tworzy projekt o nazwie `biegamy-one-test`, region Frankfurt. Hasło bazy może wygenerować panel, nie będzie potrzebne.
2. W ustawieniach konta (Account, Access Tokens) tworzy żeton dostępu, najlepiej z najkrótszym terminem.
3. W oknie terminala, w katalogu z kodem One, wpisuje jedno polecenie i wkleja żeton, gdy program o niego poprosi:

   ```bash
   node one/supabase-test/uruchom.mjs <numer projektu>
   ```

   Numer projektu to 20 liter z adresu panelu. Całość trwa kilka minut.
4. Usuwa żeton dostępu w panelu i odsyła plik `odbior-supabase.json`. Nie ma w nim żadnych tajemnic.

**Koszt.** Plan darmowy pozwala na dwa aktywne projekty, a dwa już są: produkcyjny i testowy starej aplikacji. Trzeci oznacza wstrzymanie testowego albo plan płatny. Wstrzymany projekt można wznowić. To decyzja Filipa.

## Co robi polecenie

1. **Odmawia**, gdy numer należy do produkcji albo do projektu testowego starej aplikacji, gdy nazwa projektu nie zawiera „one", gdy w bazie są tabele albo konta spoza domeny `example.*`.
2. Zamyka bazę (`zamkniecie.sql`): przeglądarka nie ma wejścia do schematu, a każda przyszła tabela sama dostaje RLS bez polityk, czyli zakaz.
3. Zapisuje ustawienia logowania z `ustawienia.mjs`, odczytuje je z powrotem i porównuje.
4. Uruchamia One na tym komputerze i przeprowadza odbiór na kontach syntetycznych. Nie wysyła żadnej wiadomości e-mail. Na końcu usuwa konta.

## Co sprawdza odbiór (17 kroków)

| Obszar z zadania | Krok |
|---|---|
| Uwierzytelnianie | ustawienia zgodne z repozytorium, zakładanie kont zamknięte, także anonimowe |
| RLS i izolacja organizacji | nowa tabela jest zamknięta sama z siebie; dwie organizacje rozdzielone w bazie projektu i w One; właściciel jednej nie wejdzie do drugiej |
| JWT i JWKS | pola żetonu, wydawca, odbiorca, poziom, czas życia; pięć rodzajów podróbek; żeton działa raz |
| Odnowienie i unieważnienie | odnowienie sesji One, kradziony żeton odświeżania zamyka sesję, wylogowanie, blokada |
| Hasło | zmiana hasła i reset linkiem zamykają stare sesje, konto One zostaje to samo |
| Istniejące identyfikatory | konto utworzone z narzuconym numerem UUID zachowuje go, zmiana adresu nie zmienia konta |
| Przejęcie konta | zajętego adresu nie da się przejąć; konto założone na adres po usuniętym nie dostaje jego profilu; rola z metadanych nic nie znaczy |
| Drugi składnik | bez niego rola właściciela zostaje zamknięta |
| Zmiana klucza podpisu | nowy klucz, stare żetony działają do końca, żeton odwołanego klucza nie działa |
| Prywatność | w bazach One nie ma adresów, haseł ani numerów z logowania; konta próbne usunięte |

Próba narzędzi bez projektu: `node --test one/supabase-test.test.mjs`. Atrapa odtwarza reguły z otwartego kodu Supabase Auth 2.200.0 i opisu Management API. **To nie jest odbiór.** Odbiorem będzie dopiero raport z prawdziwego projektu.

## Klucz podpisu produkcji: nie ruszamy

Wcześniej pisałem, że produkcję trzeba przestawić z HS256 na ES256. **To już nieaktualne.** One potwierdza żeton u wydawcy (`GET /auth/v1/user`), więc działa przy każdym kluczu, także przy wspólnym sekrecie.

Gdyby ktoś kiedyś chciał zmienić klucz z innego powodu, przegląd obecnego `main` pokazuje, od czego to zależy:

| Miejsce | Ile | Ryzyko |
|---|---|---|
| Funkcje z `verify_jwt = true` w `supabase/config.toml` | 33 | żeton sprawdza bramka Supabase przed kodem. Przed zmianą trzeba sprawdzić na projekcie testowym, czy przyjmuje ES256 |
| Funkcje pytające `auth.getUser()` | 19 plików | bez ryzyka, pytają wydawcę |
| Stare klucze `anon` i `service_role` (to też żetony HS256) | zapas w większości funkcji | odwołanie sekretu wyłącza je. Najpierw `sb_secret` wszędzie |
| Zadania cykliczne i wyzwalacze | nagłówek `x-push-secret` | niezależne od klucza podpisu |
| Kod sprawdzający żeton wspólnym sekretem | 0 | nie ma |

Zmiana klucza nie jest potrzebna do Bety, więc nie jest częścią tego pakietu.

## Potem: prawdziwe konta

Beta ma korzystać z istniejących kont BiegaMy.run. Do tego nie trzeba żadnej migracji użytkowników ani klucza tajnego: serwer One dostaje publiczny adres logowania i publiczny klucz publikowalny, które i tak są w kodzie strony. Przed podłączeniem trzeba w panelu produkcji **odczytać, nie zmieniać**:

- czas życia żetonu (JWT expiry): najwyżej 3600 sekund, bo dłuższy One odrzuci,
- czy przy logowaniu włączona jest CAPTCHA: formularz One jej nie obsługuje,
- czy działa drugi składnik TOTP: potrzebują go trenerzy i właściciele.

Podłączenie produkcyjnego logowania wymaga osobnej zgody dyrektora.
