# Przejście z BiegaMy.run do One

**Stan: narzędzia działają i są sprawdzone na wymyślonych danych. Nic nie zostało wykonane na prawdziwych.** Produkcyjnej bazy, kluczy, `main` ani nominowanego RC2 nie dotknąłem. Prawdziwe dane zatrzymuje zamek w kodzie (`one/migracja/decyzje.mjs`), a zdejmuje go tylko osobny commit po Twojej zgodzie.

## Co zobaczą ludzie

| Kto | Co się dzieje |
|---|---|
| Zawodnik z aplikacją na telefonie | Ta sama ikona i ten sam adres. Otwiera się One, bez hasła i bez nowej instalacji |
| Każdy przy pierwszym wejściu | Regulamin i polityka prywatności One do przyjęcia. Bez tego otwiera się tylko zakładka Moje dane |
| Zawodnik z trenerem | Najwyżej jedno pytanie: czy trener ma widzieć Twój plan i treningi, także te sprzed przejścia. Do odpowiedzi biegi czekają w historii. Kto kiedyś sam poprosił o tego trenera w aplikacji, pytania nie zobaczy |
| Trener | Loguje się kodem z aplikacji. Kto go jeszcze nie ma, ustawia go w One: Moje konto, Kod z aplikacji. Plan i treningi podopiecznych widzi po ich odpowiedzi, a nowe oceny i notatki pod treningami dopiero po osobnej zgodzie na odczucia |
| Osoba z zegarkiem | Raz łączy go ponownie w One. Treningi, które już przeszły, nie powtórzą się |
| Ktoś, kto właśnie pisze w starym ekranie | Dokończy. Stara aplikacja sama pokaże pasek „Nowa wersja” |
| Ktoś, komu tuż po przełączeniu ekran nie zareaguje | Wystarczy stuknąć jeszcze raz |
| Gość na stronie akcji, wyników albo dokumentów | Nic się nie zmienia, adresy działają dalej |
| Nowa osoba albo zapomniane hasło | Zakładanie konta i nowe hasło zostają na dotychczasowej stronie `index.html` |

## Twoje zgody, każda osobno

1. **Prawdziwe dane.** Commit, który otworzy zamek przejścia i tryb Bety.
2. **Rola do odczytu w starej bazie.** SQL wypisuje `biegamy-one przejscie beta rola`. Rola czyta wyłącznie kolumny z mapy, bez adresów e-mail, haseł, telefonów i danych o zdrowiu. Uruchamiasz go sam.
3. **Przeniesienie adresu biegamy.run na serwer.** Rekord w panelu domeny. Na razie dalej stara aplikacja.
4. **Przełączenie na One.**
5. **Zapis do starej bazy przy powrocie.** Plik SQL, który uruchamiasz sam.

**Kiedy.** Najprościej po zebraniu 12 500 km dla Fabianka. Licznik prowadzi stara baza i tak zostaje do końca akcji. Zegarek połączony w starej aplikacji zasila go sam, także po przełączeniu na One, bo trening zgłasza serwer intervals.icu, a nie strona. Brakować będzie tylko tego, co zna samo One: biegu z telefonu, z pliku GPX i z zegarka połączonego wyłącznie w One. Dopisuje je `biegamy-one przejscie beta licznik`, każdy trening raz. O treningi, które mogą się powtarzać, One pyta zawodników. Odznaki akcji przyznają za to tylko ekrany starej aplikacji, dlatego mimo wszystko polecam zaczekać.

## Tydzień wcześniej

Serwer z Betą już działa według `one/hosting/VPS.md`, z plikiem logowania zrobionym z `one/hosting/przejscie/logowanie-beta.przyklad.json`. Potrzebny jest tylko klucz publikowalny z panelu Supabase, ten sam, który jest w kodzie strony. Klucza tajnego One nie przyjmie.

1. Trenerzy ustawiają kod z aplikacji na dwóch urządzeniach.
2. W zgłoszeniu One w intervals.icu dopisujesz drugi adres powrotu: `https://biegamy.run/zegarek`. To osobne zgłoszenie, więc połączenia zegarków w starej aplikacji zostają nietknięte i po powrocie działają od razu.
3. W panelu Supabase tylko odczytujesz: ważność żetonu najwyżej 3600 s, CAPTCHA przy logowaniu wyłączona, `https://biegamy.run/index.html` na liście Redirect URLs.
4. Próba na sucho, bez jednego wiersza danych. Pokaże, czy baza ma wszystkie tabele i kolumny z mapy:

   ```bash
   biegamy-one przejscie beta rola       # SQL dla Ciebie, z miejscem na długie losowe hasło
   biegamy-one przejscie beta sprawdz
   ```

5. Pierwsze prawdziwe wczytanie. Testerzy Bety zobaczą u siebie swoją historię, pozostali jeszcze nic. Ty dostajesz rozliczenie każdej osoby:

   ```bash
   biegamy-one przejscie beta eksport
   biegamy-one przejscie beta wczytaj --wlasciciel <Twój numer z tabeli athletes>
   ```

   Zdjęcia i awatary leżą poza bazą, więc pobiera się je osobno, na przykład programem Supabase na Twoim komputerze. Tego jednego polecenia nie uruchamiałem, bo łączy się z produkcją. Sprawdź tylko, czy w katalogu `pobrane` powstały `wpisy-zdjecia` i `biegamy-assets/avatars`, i skopiuj go na serwer:

   ```bash
   supabase storage cp -r ss:///wpisy-zdjecia pobrane --linked --experimental
   supabase storage cp -r ss:///biegamy-assets/avatars pobrane/biegamy-assets --linked --experimental
   biegamy-one przejscie beta obrazy /root/pobrane     # wybiera zatwierdzone, resztę pomija
   ```

   Następne `wczytaj` weźmie je samo. Zdjęcia przy wpisach widać od razu, awatary czekają na moderatora.

   Chcesz zacząć od samych testerów? Dopisz `--fala testerzy.txt`: jeden numer z tabeli `athletes` w wierszu. Reszta dojdzie przy następnym wczytaniu, już bez tej opcji.

## Dwa dni wcześniej: ten sam BiegaMy, tylko z naszego serwera

1. Poprzedniego dnia skróć w panelu domeny TTL rekordów biegamy.run do 300 sekund i usuń rekordy AAAA, jeśli są. Stara strona działa bez nich.
2. Przygotuj pliki dokładnie takie, jakie publikuje GitHub Pages, i uruchom przełączenie:

   ```bash
   biegamy-one strona przygotuj biegamy.run <commit z góry gałęzi main>
   biegamy-one strona stara
   ```

3. Drugie polecenie czeka i wypisuje, które rekordy zmienić. Zostaw jeden rekord A, z adresem serwera. Strona wstaje sama, gdy tylko domena na niego wskaże.

Między zmianą rekordu a certyfikatem mija zwykle do kilku minut. Kto ma aplikację na telefonie, nie zauważy, bo działa ona z pamięci. Najlepiej zrobić to rano, zanim ludzie wyjdą biegać. Powrót: poprzednie rekordy w panelu domeny.

Od tej chwili zmiana w `main` nie trafia już na stronę sama. Trzeba powtórzyć `strona przygotuj` z nowym commitem.

## Dzień przejścia

```bash
biegamy-one przejscie beta eksport     # świeża paczka
biegamy-one przejscie beta wczytaj     # One stoi kilkanaście sekund, przed zapisem powstaje kopia, na końcu ma być: ROZLICZENIE: ZGODNE
biegamy-one strona one                 # gdy coś nie odpowie, sama wraca stara aplikacja
```

Potem w edytorze SQL wstrzymaj dwa stare zadania, które piszą do ludzi na podstawie starej bazy:

```sql
select jobname, cron.alter_job(jobid, active := false) from cron.job where jobname in ('morning-brief-hourly','miesiac-karta');
```

Na koniec sam: otwórz ikonę na telefonie, sprawdź swoje treningi i rolę trenera, połącz zegarek.

**Następnego dnia** jeszcze raz `eksport` i `wczytaj`. To dogrywka: dopisze to, co ktoś zapisał w starym ekranie otwartym przed przełączeniem. Niczego nie powtórzy. Zapis podobny do biegu z One poczeka, aż zawodnik odpowie w Moim koncie, czy to ten sam trening.

## Powrót do starej aplikacji

```bash
biegamy-one strona stara               # od razu, nikt się nie loguje od nowa
biegamy-one przejscie beta powrot      # plik SQL z tym, co powstało w One
```

Plik SQL dopisuje do starej bazy biegi, plany, wpisy, znajomych i odznaki z One. Drugie uruchomienie nie dopisze nic. Stary rekord poprawia tylko wtedy, gdy od przejścia nikt go nie ruszył, a niczego nie kasuje. Listę spraw do decyzji wypisuje na ekranie, w tym osoby, które usunęły konto w One. Zadania z crona włącz tym samym poleceniem z `active := true`. Nowych zdjęć i awatarów z One ten plik nie zawiera.

Gdy One zostaje na stałe: `biegamy-one przejscie beta posprzataj` i ostatnia sekcja z polecenia `rola`.

## Co przechodzi

| Dorobek | Gdzie w One |
|---|---|
| Konta | to samo logowanie, bez rejestracji |
| Biegi z czasem i dystansem, a także rower, siła i reszta | dziennik, po odpowiedzi na pytanie o trenera |
| Plan na dziś i na później | kalendarz, ze słowami trenera, tempem, siłą i odpoczynkiem |
| Przyszłe zapisy na zawody i cele | „Starty”. Gdy stara aplikacja nie zna dystansu, One pyta o niego osobę |
| Minione plany, wyniki, cele, rekordy, rozmowy z trenerem | historia osoby, tylko dla niej |
| Odznaki | profil, z dawną datą, nic nie jest przyznawane drugi raz |
| Znajomi, obserwowani, blokady, wpisy, komentarze, brawa | Społeczność |
| Zdjęcia przy wpisach i awatary | Społeczność i profil, awatar po ocenie moderatora |
| Akcje i biegi charytatywne | historia osoby i Miasto Dobra. Trwająca akcja prowadzi do żywego licznika na swojej stronie |
| Połączenie z intervals.icu | numery treningów przechodzą, samo połączenie osoba zakłada w One na nowo |

## Czego One jeszcze nie ma

**Po przełączeniu wszystkich te rzeczy znikną ludziom z oczu, choć ich dane zostaną w starej bazie.** Trzeba je rozstrzygnąć wcześniej. Zamkniętej Bety to nie blokuje, bo stara aplikacja działa wtedy obok.

- Wejście bez zaproszenia. One zna dziś tylko zamkniętą Betę. Osoby przeniesione wchodzą normalnie, ale ktoś zupełnie nowy zobaczy prośbę o kod.
- Dawne tętno, samopoczucie, notatki po treningach z odpowiedziami trenera i posiłki. To dane o zdrowiu, więc zostają w starej bazie. Zanim ona zniknie, trzeba zdecydować: przenieść je za zgodą każdej osoby czy oddać jej w pliku.
- Dawna rozmowa z trenerem jest tylko do czytania, w historii. Nowa zaczyna się w Wiadomościach.
- Powiadomienia na telefon. Zgoda na nie zostaje zachowana.
- Poranny brief trenera i rozmowa z Czesławem. Raport tygodnia i miesiąca, generator planów i Jedzenie są.
- Pozostałe braki, każdy z właścicielem: `one/PARYTET.md`, część 4.3.
- Strona powitalna dla kogoś, kto trafia na biegamy.run pierwszy raz.

Dopóki stara baza istnieje, usunięcie konta to dwa kroki: w One i na stronie `usun-dane.html`. Narzędzie powrotu wypisuje osoby, które zrobiły tylko pierwszy.

## Dowody

```bash
node one/migracja/polecenie.mjs proba                    # całe przejście tam i z powrotem, 15 kroków
node one/migracja/polecenie.mjs proba --osob 300         # to samo na 300 osobach
node --test one/migracja-zrodlo.test.mjs one/migracja-one.test.mjs one/migracja-powrot.test.mjs one/migracja-licznik.test.mjs one/migracja-obrazy.test.mjs one/migracja-polecenie.test.mjs one/migracja-przejscie.test.mjs one/migracja-zamek.test.mjs
python3 one/hosting/przejscie/proba-pwa.py               # telefon: stara aplikacja, One, powrót, drugie przejście
python3 one/convergence/proba-historii.py                # jedno pytanie i historia na ekranie
node one/hosting/vps/proba-instalatora.mjs               # te same polecenia na próbnym serwerze
```

Baza w próbach jest wymyślona, ale zbudowana z prawdziwego schematu i ograniczeń z migracji w repozytorium. **Czego to nie dowodzi:** że prawdziwa baza nie ma tabeli dodanej ręcznie (pokaże to `sprawdz`), że Supabase pozwoli nowej roli czytać `auth.users`, oraz jak zachowa się iPhone. Dlatego pierwszy krok z prawdziwą bazą niczego nie pobiera.
