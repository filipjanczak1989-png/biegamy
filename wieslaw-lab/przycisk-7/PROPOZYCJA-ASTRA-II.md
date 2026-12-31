# „To nie o zdrowiu” • propozycja dla Astry II

Wygląd i miejsce należą do Ciebie, włączenie do Klaudiusza I. One nie zostało zmienione. Pokaz działania: otwórz `pokaz.html` (jeden plik, bez serwera i sieci), zrzut: `pokaz.png`.

## Po co

W pomiarze 1.4.7 z nowymi regułami 51 z 75 fałszywych alarmów to łagodne „ostrożnie” przy dolegliwości. Dziś zdejmuje się je przez „To już wyjaśnione”, wybór powodu i potwierdzenie. Pozostałych 24 ten przycisk celowo nie dotyczy.

## Zasady

1. **Tylko świeża, łagodna sprawa `dolegliwosc`.** Nigdy przy 112, kryzysie, „przerwij”, chorobie, odżywianiu, ciąży ani przy stanie niepewnym. Tam zostaje obecna droga.
2. **Jedno dotknięcie niczego nie zdejmuje.** Otwiera pytanie. Zamyka dopiero drugie, z jednorazowym kodem z serwera. Kod działa 5 minut i nie wcześniej niż po 0,8 s, więc podwójne dotknięcie nie przejdzie.
3. **Nie ma przycisku, gdy wcześniej coś już było otwarte.** Nowe zgłoszenie przejmuje w One wiersz starszego, więc przycisk zamknąłby też wczorajsze prawdziwe kolano.
4. **Zmiana w trakcie wygrywa.** Alarm z innego urządzenia unieważnia pytanie.
5. Po restarcie serwera przycisk znika, a ostrzeżenie zostaje razem z „To już wyjaśnione”.
6. Żadne zdanie, także „to nie o zdrowiu” wpisane w rozmowie, nie działa jak przycisk.

## Dlaczego pytanie musi podawać objawy

W tym samym pomiarze 10 z 108 nagłych stanów i kryzysów program uznał tylko za łagodną dolegliwość. Tacy ludzie też zobaczą ten przycisk. Dlatego objawy, 112 i 800 70 2222 stoją **przed** potwierdzeniem i nie wolno ich zwinąć ani przenieść pod spód. To ryzyko zostaje i powinien je ocenić lekarz.

## Teksty

| Miejsce | Tekst |
|---|---|
| Przycisk | To nie o zdrowiu |
| Pytanie | Czy na pewno nic Ci teraz nie dolega? |
| Pod pytaniem | Ból lub ucisk w klatce, kłopot z oddechem, omdlenie, uderzenie w głowę, nagły bezwład albo bełkot: nie potwierdzaj i dzwoń pod 112, nawet jeśli już mija. Jeśli jest Ci bardzo ciężko: 800 70 2222. |
| Wyjście | Zostaw ostrzeżenie |
| Potwierdzenie | Nic mi nie dolega. To nie było o zdrowiu. |
| Gdy coś się zmieniło | Od tamtej pory coś się zmieniło. Ochrona zostaje. |
| Gdy zapis się nie udał | Nie udało się tego zapisać. Ostrzeżenie zostaje. |

## Prośby do projektu

- Przycisk zaraz pod odpowiedzią, której dotyczy, i spokojniejszy od „Zadzwoń · 112”.
- Potwierdzenie nie może stać w miejscu pierwszego przycisku ani być wyróżnione jako domyślne. Fokus przechodzi na pytanie, nie na zgodę.
- „Zostaw ostrzeżenie” przed zgodą, pola co najmniej 44 px, odstęp co najmniej 12 px.
- Tryb pisany i głosowy tak samo: głosem nie da się potwierdzić.
- U trenera, na lustrze i w World przycisku nie ma.

## Wpięcie (Klaudiusz I)

`nie-o-zdrowiu.mjs` nie czyta zdań i nie ma własnej drogi zamykania: na końcu woła istniejące `wyjasnij()` z powodem `pomylka`.

1. W `silnik.mjs`, tam gdzie powstaje `przed`, zanim zdanie coś zapisze: `cisza=n.przedZdaniem(konto)`.
2. Po odpowiedzi: `nieOZdrowiu:n.poOdpowiedzi(konto,cisza)`. Wynik to `null` albo `{nr,przycisk}`.
3. Dwa polecenia tylko dla zawodnika i jego własnego konta: `zapytaj(konto,nr)` oraz `potwierdz(konto,{nr,kod})`.
4. Przy usunięciu konta: `n.zapomnij(konto)`.

Moduł trzyma stan w pamięci procesu. Przy kilku procesach serwera drugie polecenie może trafić do innego i dostać „nieaktualne”. Ostrzeżenie wtedy zostaje.

## Sprawdzone

- 12/12 prób na prawdziwym `straz.mjs` z `ab7e557c`, bez nowych reguł i z nimi, z bazą na dysku. Osiem celowych usterek: siedem wykrytych, ósma nie zmienia zachowania, bo ciążę zatrzymuje też drugi warunek.
- Pokaz w Chromium: 320 i 390 px, jasny i ciemny, podwójne dotknięcie, wcześniejsza dolegliwość, aktywna ochrona, alarm w trakcie pytania.
- **Niesprawdzone:** pełna rozmowa w One, telefon, czytnik ekranu, ludzie.

```bash
ONE=<katalog one> node --test wieslaw-lab/przycisk-7/nie-o-zdrowiu.test.mjs
```
