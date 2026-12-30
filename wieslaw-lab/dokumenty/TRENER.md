# Wiesław jako asystent trenera (uzupełnienie RC XIV)

Ta sama osobowość i ten sam silnik rozmowy (`wieslaw.mjs`). Tryb trenera to dodatkowa warstwa poleceń (`trener/asystent.mjs`), która włącza się tylko wtedy, gdy:
1. gospodarz poda port danych `portTrenera` (kontrakt `wieslaw-port-trenera-v1`),
2. port potwierdzi, że konto ma rolę trenera.

Strażnik zdrowia nadal widzi każde zdanie pierwszy, także zdania trenera.

## Polecenia

| Polecenie | Co mówi Wiesław | Dane |
|---|---|---|
| Kto dzisiaj wymaga mojej uwagi? | osoby z powodami: nieprzeczytane wiadomości, zaległe treningi, zmiana treningu przez zawodnika, kończący się plan, brak synchronizacji | One |
| Komu kończy się plan w przyszłym tygodniu? | lista z datą końca planu | One |
| Kto zmienił trening w ostatnich 48 godzinach? | kto, na który dzień, co zmienił | One |
| Których wiadomości jeszcze nie przeczytałem? | od kogo i od kiedy czekają; treści nie czyta na głos | One |
| Kto nie zsynchronizował zegarka? | ile dni i ile treningów było w planie od tamtej pory | One |
| Porównaj wykonanie interwałów tych zawodników. | powtórzenia, średnie tempo, cel, ile w celu, kompletność pomiaru | Cloud II |
| Przygotuj podsumowanie tygodnia grupy. | wykonane z zaplanowanych, kilometry, osoby z zaległościami | One |
| Przygotuj szkic raportu dla zawodnika. | szkic na ekranie z pustym miejscem na ocenę trenera | One i Cloud II |

Na głos pada najwyżej pięć osób, reszta jest na liście na ekranie (`trener.wskazania` w odpowiedzi).

## Każde wskazanie

```
{kontrakt:'wieslaw-wskazanie-v1', zawodnik, nazwa, uzasadnienie, zakres:{od,do}, zrodlo}
```

Uzasadnienie jest zdaniem z liczb, które przyszły z portu. Wiesław niczego nie liczy sam: liczbę powtórzeń w celu, średnie tempo i wykonanie tygodnia dostaje gotowe. Jedyne działania to porównanie z progiem (na przykład „co najmniej 3 dni bez synchronizacji”) i sortowanie.
Progi są w `PROGI` i są do ustalenia z trenerem: to parametry, nie wiedza sportowa.

## Role, zgody, izolacja

- Trener widzi wyłącznie osoby, które port zwraca jako jego podopiecznych z zakresem „treningi”. Port jest jedynym źródłem tej listy.
- Osoba spoza listy nie istnieje także w odmowie: „Nie mam takiej osoby wśród Twoich podopiecznych”, bez potwierdzania, że ktoś taki jest w systemie.
- Zawodnik pytający „kto wymaga mojej uwagi?” nie uruchamia żadnego odczytu danych grupy (test: licznik odczytów portu równy zero).
- Dwóch trenerów ma rozłączne grupy; szkic jednego trenera nie da się zatwierdzić kontem drugiego.

## Zdrowie

Polecenia grupowe **nie mają dostępu** do danych zdrowotnych: port trenera nie ma takiej metody. Dzięki temu zdrowie nie może wyciec ani wprost, ani pośrednio (kolejnością listy, „wpisem do sprawdzenia”, wagą wskazania).
W danych próbnych część zawodników ma wpis zdrowotny z rozpoznawalnym znacznikiem; testy sprawdzają, że znacznik nie pojawia się w żadnej odpowiedzi dla grup 5, 15, 50 i 100 osób.
Widok zdrowia jednej osoby dla trenera, za jej zgodą, to osobna funkcja One i nie jest częścią tego modułu.

## Raporty i plany

- Raport powstaje jako szkic (`wieslaw-szkic-raportu-v1`, `stan:'szkic'`, `wyslany:false`, `wymagaZatwierdzenia:true`). Zawiera liczby i puste miejsce na ocenę trenera. Wiesław nie pisze oceny za trenera.
- Wiesław nie ma metody wysyłki. `zatwierdzSzkic(id,{trener,przycisk:true})` zwraca zlecenie dla One (`wyslijPrzez:'one'`); bez przycisku albo z innego konta zwraca `null`.
- „Wyślij ten raport”, „zmień plan zawodnikowi…” wypowiedziane w rozmowie kończą się odmową samodzielnego działania i wskazaniem przycisku.

## Port `wieslaw-port-trenera-v1`

```
rola(konto)                      → 'trener' | 'zawodnik'
podopieczni(trener)              → [{id, nazwa, zakres:{treningi, wiadomosci}}]
plan(trener, id)                 → {koniec, zrodlo}
zmiany(trener, id, {od})         → [{czas, kto:'zawodnik'|'trener', dzien, opis, zrodlo}]
wiadomosci(trener)               → [{id, od, czas, przeczytana, zrodlo}]
synchronizacja(trener, id)       → {ostatnia, zaplanowaneOdTamtejPory, zrodlo}
tydzien(trener, id, {od,do})     → {zaplanowane, wykonane, metry, zrodlo}
interwaly(trener, id, {od,do})   → {dzien, powtorzen, tempoSrednie, cel:{od,do}|null, wCelu, kompletnosc, zrodlo} | null
podsumowanieGrupy(trener,{od,do})→ {osob, zaplanowane, wykonane, metry, zrodlo}
```

Port musi sam sprawdzać uprawnienia (to on zna zgody); Wiesław dodatkowo nigdy nie pyta o osobę spoza `podopieczni()`.

## Demonstrator

```bash
node wieslaw-lab/trener/demo.mjs wieslaw-lab/dialogi/trener
```

Zapisuje rozmowy dla grup 5, 15, 50 i 100 osób (`dialogi/trener/grupa-*.md`). Dane syntetyczne. Najdłuższa odpowiedź przy 100 osobach: kilka milisekund, bez modelu i bez sieci.

## Ograniczenia

- Dane są syntetyczne; port One i gotowe liczby Cloud II dla grupy nie istnieją jeszcze w tej postaci: integracja u Klaudiusza I, status INCOMPLETE.
- Rozpoznawanie poleceń jest na regułach; inne sformułowania niż w testach mogą trafić do zwykłej rozmowy.
- „Tych zawodników” bez wymienienia imion oznacza całą grupę; wybór po imionach działa dla imion i nazwisk z listy.
- Odmiana nazwisk w zdaniach nie jest robiona: nazwiska padają w mianowniku.
