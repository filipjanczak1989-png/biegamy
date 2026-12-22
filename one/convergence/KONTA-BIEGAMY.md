# Konta BiegaMy.run w One, bez ponownej rejestracji

**Odpowiedź: tak, da się zachować istniejące konta.** Nikt nie zakłada konta od nowa, nie zmienia e-maila ani hasła. One pyta o tożsamość to samo logowanie, z którego korzysta BiegaMy.run, i nie prowadzi własnej bazy haseł.

Wszystko poniżej sprawdziłem na próbnym wydawcy logowania, który działa na tym samym komputerze co One. **Z produkcją nic się nie łączyło, żadnych kluczy ani danych nie pobrano.**

## Jak to działa

1. Osoba wpisuje w One ten sam e-mail i hasło co w BiegaMy.run. Przeglądarka wysyła je **wprost do logowania BiegaMy.run** (Supabase Auth). Serwer One hasła nie widzi.
2. Logowanie oddaje podpisany żeton z niezmiennym numerem osoby (`sub`). Zmiana e-maila lub hasła tego numeru nie zmienia.
3. One sprawdza podpis kluczem **publicznym**. Nie ma i nie potrzebuje żadnego tajnego klucza.
4. Przy pierwszym wejściu One pyta tylko, jak osobę nazywać. Powstaje profil One pod losowym numerem, powiązany z kontem BiegaMy.run przez skrót, a nie przez adres.
5. Każde następne wejście trafia od razu do tego samego profilu.

## Czego One nie dostaje i nie zapisuje

Hasła, adresu e-mail, telefonu, żetonu odświeżania, danych z profilu BiegaMy.run. Próba w Chromium sprawdza to na wszystkich żądaniach wysłanych do One. W bazie One zostaje skrót SHA-256 pary „dostawca i numer osoby", kasowany razem z kontem.

## Zabezpieczenia adaptera (`one/genesis/dostawca-biegamy.mjs`)

- Wyłącznie podpisy ES256 i RS256. Wspólny sekret (HS256) jest odrzucany już przy starcie: kto umie sprawdzić taki żeton, umie go też wystawić.
- Sprawdzane: wydawca, odbiorca, rola `authenticated`, brak konta anonimowego, termin, czas wydania, poziom logowania. Klucze i adresy podane w samym żetonie nie mają znaczenia.
- Żeton działa raz i tylko przez 5 minut od wydania. Sesja One trwa do 30 minut i żyje w pamięci serwera.
- Rotacja kluczy bez przerwy. Gdy logowanie nie odpowiada, dotychczasowe klucze działają najwyżej dobę.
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

1. **Sprawdzić w panelu Supabase, jakim kluczem podpisywane są żetony.** Jeśli to wciąż wspólny sekret, trzeba przejść na klucz ES256. Według dokumentacji Supabase otwarte sesje użytkowników przy tym zostają, a starego sekretu nie wolno unieważnić od razu po zmianie. To zmiana w produkcji, więc robi ją Filip.
2. Próba z **osobnym, pustym projektem Supabase** i kontami syntetycznymi. Mój próbny wydawca odtwarza dokumentację, a nie działający system, i tylko prawdziwy projekt potwierdzi zgodność.
3. Adres One i klucz publiczny w konfiguracji serwera oraz osobny commit otwierający tryb `beta` po zgodzie dyrektora.
4. Trenerzy włączają drugi składnik w BiegaMy.run, zanim dostaną zaproszenie.

## Otwarte

- Osoba, która usunie konto w BiegaMy.run, traci możliwość logowania do One, ale jej dane w One zostają do czasu wykonania polecenia `usun … konto-macierzyste`. Docelowo BiegaMy.run powinno wysyłać do One podpisane powiadomienie. To zmiana w produkcji, więc jej nie robiłem.
- Zmiana hasła w BiegaMy.run nie zamyka otwartej sesji One. Trwa ona najwyżej 30 minut.
- Żeton nie mówi, czy konto **ma** włączony drugi składnik, tylko czy go użyto. Dlatego regułę opieramy na roli.

## Próby

```bash
node --test one/genesis-logowanie.test.mjs          # adapter: kontrakt, 47 podrobionych lub niepasujących żetonów, rotacja kluczy
python3 one/convergence/proba-konta.py              # cała droga w Chromium
node one/convergence/start.mjs --demo --konta       # ręcznie: konta i hasła wypisze terminal
```

Źródła o Supabase: [klucze podpisu](https://supabase.com/docs/guides/auth/signing-keys), [pola żetonu](https://supabase.com/docs/guides/auth/jwt-fields), [drugi składnik](https://supabase.com/docs/guides/auth/auth-mfa).
