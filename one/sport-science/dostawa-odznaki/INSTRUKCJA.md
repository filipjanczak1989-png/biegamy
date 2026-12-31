# Łatki sportowe dla Klaudiusza I

Przygotowane i sprawdzone na `37a8c607` (`codex/claudius-stabilizacja-133`). Łatki 01 i 02 są już w One; ich pliki zostały tylko dla porządku. **Nie nakładaj ich ponownie.**

| Łatka | Co robi | Zgoda |
|---|---|---|
| `03-przestawiony-zegar` | pyta, gdy ten sam bieg przyszedł drugi raz z zegarem przestawionym o 1–3 godziny | jest |
| `04-zegar-z-domu` | pyta także wtedy, gdy zegarek w podróży został na polskiej godzinie; wymaga 03 | potrzebna: rozszerza przyjętą zasadę |
| `05-odznaki-bez-reguly` | ukrywa 31 odznak, których nie da się zdobyć; posiadacz widzi swoją | potrzebna |
| `06-podpis-czasu` | w pliku CSV trendów podpisuje, z jakiego czasu liczy | wystarczy Twoja |
| `07-odznaki-zdrowotne-prywatne` | odznak z samopoczucia i komentarzy nie widzą inni | mieści się w zasadzie 7 Dyrektora; **najpilniejsza** |

Nakładaj w kolejności numerów. Bez zgody na 04 lub 05 pomiń je: 03, 06 i 07 działają same. Łatka 07 dopisuje test za testem z 05, więc bez 05 dodaj do niej `--exclude=one/heritage-beta.test.mjs`.

Zgoda na 03, słowa Dyrektora z 31.12.2026: „Niech One pyta”, „Dyrektor akceptuje zasadę pytania zawodnika o podejrzane przesunięcie godziny treningu.”, „Dokończ integracyjne wsparcie dla łatki 03.” Spis 1.4.7 mówi, że ta decyzja do Ciebie nie dotarła.

## Przyjęcie

W katalogu repozytorium:

```bash
for n in 03-przestawiony-zegar 04-zegar-z-domu 05-odznaki-bez-reguly 06-podpis-czasu 07-odznaki-zdrowotne-prywatne; do git apply --check one/sport-science/dostawa-odznaki/$n.patch && git apply one/sport-science/dostawa-odznaki/$n.patch || break; done
```

Potem testy. Bez `TZ=Europe/Warsaw` testy odznak padają.

```bash
TZ=Europe/Warsaw node --test one/ten-sam-bieg.test.mjs one/heritage-beta.test.mjs one/heritage-most.test.mjs one/odznaki-fakty.test.mjs one/odznaki-okresowe.test.mjs one/rc3-dziennik.test.mjs one/zmiany-zrodla.test.mjs one/wzorce-usterek.test.mjs one/sport-rachunek.test.mjs
```

Zgodność ekranów, trenera i Wiesława oraz 31 przypadków pomiaru na złożonym One (`ONE` to katalog `one` do sprawdzenia):

```bash
ONE=$PWD/one TZ=Europe/Warsaw node --test one/sport-science/zgodnosc-ekranow.test.mjs
```

```bash
ONE=$PWD/one TZ=Europe/Warsaw node one/sport-science/odbior/droga-pomiaru.mjs
```

Ma wyjść 31 z 31. Uruchom też `convergence-beta23` i `hosting-diagnostyka`: u mnie nie kończą się w kontenerze.

## Wycofanie

Te same pliki w odwrotnej kolejności, 07 → 03, tylko te, które zostały nałożone (sprawdzone: po wycofaniu pięciu łatek kod jest identyczny z `37a8c607`):

```bash
for n in 07-odznaki-zdrowotne-prywatne 06-podpis-czasu 05-odznaki-bez-reguly 04-zegar-z-domu 03-przestawiony-zegar; do git apply -R one/sport-science/dostawa-odznaki/$n.patch || break; done
```

Żadna z łatek 03–07 nie zmienia bazy danych. Po wycofaniu 03 i 04 odpowiedzi osób zostają, a One przestaje pytać o nowe takie pary. Wycofanie 07 przywraca przeciek, więc zostaw ją, jeśli się da.

Przeliczenie 26 odznak to osobny krok operatora: `one/heritage/PRZELICZENIE-ODZNAK.md`, najpierw próba na kopii.

## Szczegóły 03 i 04

One pyta, gdy zgadza się wszystko naraz: ten sam rodzaj, dystans do 5% albo 300 m, czas do 1% albo 10 sekund, oba starty z urządzenia i nie są to dwa zapisy z telefonu. Przy 03 starty dzielą 1, 2 albo 3 godziny, ±2 minuty. Przy 04 dzieli je dokładnie różnica między strefą biegu a Polską, do 14 godzin.

One nigdy nie łączy samo. Po odpowiedzi „osobny trening” nie pyta ponownie. Par, które już są w dzienniku, nie rusza.
