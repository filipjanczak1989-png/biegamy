# Dostawa odznak dla Klaudiusza I

Podstawa: `codex/claudius-stabilizacja-133`, commit `39789098`. Nic nie jest wprowadzone we wspólnym produkcie.

| Łatka | Co robi | Kiedy przyjąć |
|---|---|---|
| `01-dziewiec-odznak.patch` | podaje brakujące liczby dziewięciu odznakom, warunki bez zmian | rekomendowana przez Dyrektora |
| `02-odznaki-okresowe.patch` | liczy 26 odznak według daty aktywności | dopiero po decyzji Dyrektora; wymaga 01 |

## Kroki

1. `git apply one/sport-science/dostawa-odznaki/01-dziewiec-odznak.patch`
2. `node --test one/odznaki-fakty.test.mjs`, potem zwykły zestaw testów One.
3. Po decyzji Dyrektora: łatka 02 i `node --test one/odznaki-okresowe.test.mjs`.
4. Przy pierwszym przeliczeniu starsi użytkownicy dostaną kilka odznak naraz. Żeby nie zasypać skrzynki, wywołaj raz `wyciszSkrzynke(…, {tylko: SPORTOWE})` z `convergence/dawne.mjs`. Tego kroku nie ma w łatkach i nie był próbowany.
5. Brak migracji, nowych tabel i zmian w ekranie.

## Skąd biorą się liczby

| Odznaka | Źródło w One |
|---|---|
| Kiepski dzień, 7 uśmiechów, Wieczny optymista | ostatnia wersja oceny treningu; bieg z planu FIT ma ocenę przy odcinkach i liczy się raz |
| Pierwszy komentarz | własny tekst przy ocenie treningu oraz komentarze z BiegaMy.run |
| Pierwszy start | starty w stanie zapisany, ukończony, DNF albo DNS; sam plan nie wystarcza |
| Pliszka, Stary druh | relacje „znajomi” w społeczności |
| Coach whisperer | cała rozmowa z trenerem, w obie strony, tak jak liczy stara reguła |
| Spam friend | własne wiadomości do jednej osoby, bez wycofanych |

Do Heritage trafiają same liczby. Treść wiadomości, komentarzy i ocen zostaje w bazie klubu; test sprawdza, że nie ma jej w odpowiedzi.

## Do rozstrzygnięcia przy odbiorze

- **Oceny treningu są w One danymi o zdrowiu i mają osobną zgodę.** Trzy odznaki z nich korzystają. Przed włączeniem sprawdź, czy treść zgody obejmuje takie użycie i czy inni mogą zobaczyć „Kiepski dzień” w cudzej gablocie. Tego nie rozstrzygam.
- One nie ma osobnych komentarzy zawodnika pod treningiem. Najbliższy odpowiednik to tekst przy ocenie.
- Ocena „średnio” (`mid`) nie daje żadnej z trzech odznak, tak jak dawne „ok”.

## Jak działa łatka 02

- Do dotychczasowej oceny dochodzi drugie sprawdzenie: te same warunki po każdej aktywności, w kolejności jej dat.
- Data odznaki to dzień treningu, a nie dzień otwarcia aplikacji.
- Odznaka zapisana wcześniej zostaje ze swoją datą. Zapis istnieje raz na osobę i odznakę.
- Łatka liczy całą historię. Silnik przyjmuje też pole `od`, jeśli Dyrektor wybierze start od konkretnego dnia.
- Wycofanie: cofnij łatkę. Przyznane odznaki zostają w bazie.
