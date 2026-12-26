# Niezawodność: co się dzieje, gdy coś pada

Stan na 25.12.2026, wydanie rozwojowe z gałęzi `codex/one-nastepne`. Wszystko na wymyślonych osobach, na jednym komputerze z Linuksem. Wyniki dla dokładnego SHA podaje raport.

**Wniosek:** w próbach niczego nie zapisano dwa razy i nie zgubiono niczego, co serwer potwierdził. Jedyna znana strata: w World po nagłym końcu serwera albo przeglądarki przepada droga od ostatniej przerwy albo bramy.

## Co sprawdzono

| Próba | Jak | Wynik |
|---|---|---|
| Restart serwera podczas pracy | `proba-niezawodnosci.mjs`: osiem nagłych końców procesu i dwa zwykłe restarty, gdy dwoje trenerów na trzech urządzeniach, recepcja i sześcioro zawodników zapisuje naraz | Każda potwierdzona rzecz jest w plikach dokładnie raz. Trzy przebiegi z różnym losowaniem: 565, 464 i 369 czynności |
| Przerwany zapis | Ten sam przebieg. Proces ginie w losowej chwili, także w środku zapisu | Po starcie bazy są całe, a niedokończony zapis nie zostawia połowy |
| Utrata połączenia | Połączenie znika do 14 ms po wysłaniu, więc serwer mógł zdążyć, a człowiek o tym nie wie. Potem wysyła to samo jeszcze raz | 108, 85 i 74 takie przerwy, żadnego podwójnego biegu, wiadomości, wpisu, wyniku ani rezerwacji |
| Ponowne logowanie | Każde urządzenie loguje się od nowa po każdej przerwie | 144 logowania w przebiegu, każde na właściwą osobę i rolę |
| Kilku trenerów naraz | Dwoje trenerów, w tym jeden na dwóch urządzeniach, układa plany tym samym ludziom | Plany się nie nadpisują. Kto ma starą wersję tygodnia, dostaje odmowę i wczytuje nową |
| Miejsca na zajęciach i stanowiska | Zawodnicy i recepcja biorą ostatnie miejsca jednocześnie | Nigdy więcej osób niż miejsc. Lista zajęć zgadza się z kalendarzem każdej osoby |
| Punkty, odznaki, kilometry | Po ruchu porównanie z serwerem, na którym te same treningi zapisano spokojnie | Te same punkty i odznaki. Kilometry równe w dzienniku, społeczności, raporcie i u trenera |
| Odtworzenie kopii | Kopia zrobiona po ruchu, odtworzona w innym miejscu | Ten sam stan, osoba po osobie |
| Aktualizacja i powrót | `proba-wydan.mjs` z prawdziwymi procesami obu wydań: `11ab4418` i `3e2d6845` | `POWROT.md`, część 1. Z `11ab4418` powrót nie kosztuje żadnego zapisu |
| Serwer od zera do Bety | `vps/proba-instalatora.mjs`: instalacja, aktualizacja, powrót, usunięte konto, utrata serwera, druga lokalizacja | 20 z 20 |
| Telefon bez internetu | `proba-offline.py` w Chrome | Strona zapasowa, plan na życzenie, powrót bez udziału osoby |
| Awaria samego dziennika błędów | `diagnostyka.test.mjs`, `hosting-diagnostyka.test.mjs`: brak miejsca, brak praw, uszkodzony plik | One pracuje dalej, a nadzór o tym mówi |
| World: zmiany sektorów | `world/qa/wyprawa.py`: trzynaście zmian, nagły koniec serwera w trakcie wyprawy, wznowienie | Ten sam metr i ten sam odcinek planu. Jedno trofeum mimo powtórzonej mety |
| World: długa sesja | `world/qa/dluga.py`, w przeglądarce bez dotykania ekranu. Sam silnik gry: dwie godziny | Żadna brama nie zatrzymała jazdy, licznik się nie cofnął, pamięć strony i obrazu nie rosła, dziennik biegów nietknięty co do bajtu. Silnik po dwóch godzinach: 28 800 m, co do metra |
| World: dłużej niż jedna sesja | `convergence/proba-dlugiej-sesji.py` w żywym studiu. Sesja żyje 30 minut | 37 minut jazdy, 20 505 m, trzy odnowienia logowania, żadnej pauzy, jeden wynik |
| Cały tydzień platformy | `zywe-tydzien.test.mjs`, z restartem w środku tygodnia | 3593 porównania modułów, 0 różnic (`../zywe/TYDZIEN.md`) |

## Jak to powtórzyć

```bash
node one/hosting/proba-niezawodnosci.mjs --ziarno 7          # około 20 sekund, inne ziarno to inny przebieg
node one/hosting/proba-wydan.mjs <czysta kopia poprzedniego wydania po „node one/instaluj.mjs”>
node one/hosting/vps/proba-instalatora.mjs                   # root, około 4 minut
BM_CHROMIUM=<chrome> python3 one/world/qa/dluga.py           # 25 minut, pamięć i obraz
BM_CHROMIUM=<chrome> python3 one/convergence/proba-dlugiej-sesji.py  # 37 minut, logowanie odnawia się w trakcie jazdy
node --test one/niezawodnosc.test.mjs one/zywe-tydzien.test.mjs
```

Czy same próby coś łapią: `mutacje-serwera.mjs` usuwa po kolei ochronę przed podwójną wiadomością, biegiem, treningiem siłowym i rezerwacją oraz pilnowanie liczby miejsc. Każdą taką zmianę próba wykrywa.

## Co znalazły

1. **World na telefonie:** po wpisaniu własnej trasy pierwsze dotknięcie „Zapisz w ulubionych” przepadało, bo przycisk uciekał spod palca. Naprawione.
2. **Próba instalatora** od jakiegoś czasu nie przechodziła i nikt o tym nie wiedział, bo nic jej nie uruchamiało. Naprawiona i dołożona do bramki.
3. **Wiesław** po restarcie w środku tygodnia mówił o jednostkach, które dopiero będą, jak o opuszczonych. Naprawione w etapie tygodnia.

## Zasada, na której to stoi

Każda rzecz, którą człowiek wysyła, ma własny numer nadany na telefonie albo treść, po której serwer ją pozna. Drugie wysłanie dostaje odpowiedź „już jest”. Plan trenera numeru nie ma: po przerwie ekran wczytuje tydzień od nowa i trener widzi, że trening już stoi.

## Czego to nie dowodzi

Prawdziwego serwera, dysku, który zaczyna się psuć, słabego zasięgu w telefonie, długiej sesji na prawdziwej karcie graficznej i z prawdziwą bieżnią ani pracy przez wiele dni bez restartu. Obciążenie wieloma organizacjami opisuje `WIELE-ORGANIZACJI.md`.
