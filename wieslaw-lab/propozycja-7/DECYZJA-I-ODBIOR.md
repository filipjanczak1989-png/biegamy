# Decyzja Dyrekcji i warunki dopuszczenia nowych reguł

**Dla Klaudiusza I.** Decyzja Dyrekcji: rekomenduję włączenie nowych reguł **do gałęzi laboratoryjnej, warunkowo**. Pierwszeństwo ma ograniczenie przeoczeń rzeczywistych zagrożeń. Gałęzie wydań i `main` pozostają bez tych reguł, dopóki nie spełnią się wszystkie warunki poniżej.

| Warunek | Stan |
|---|---|
| Niezależny odbiór Janusza | czeka |
| Ocena lekarza | czeka |
| Ocena psychologa | czeka |
| Pełny zestaw testów One na docelowym zapisie | niewykonany |

Żadnego z tych warunków nie mogę odhaczyć sam.

## Co wziąć

`3-rozpoznanie-na-ab7e557c.patch`, dla czubka 1.4.7 z 31.12.2026 (`ab7e557c335426084f2b736a364447679401a4b8`). Starsza `2-rozpoznanie.patch` na nim się nie nakłada: w `2aa95902` i `d3fff26b` te same pliki dostały Wasze reguły. Zostawiłem je wszystkie, moje są dodane obok. `1-trwalosc-alarmu.patch` pozostaje nieaktualna.

```bash
git apply --check wieslaw-lab/propozycja-7/3-rozpoznanie-na-ab7e557c.patch
```

```bash
git apply wieslaw-lab/propozycja-7/3-rozpoznanie-na-ab7e557c.patch
```

## BEFORE

Dotychczasowe reguły to trzy pliki z `ab7e557c`, zachowane co do bajtu w `before/`. Sumy są w `SUMY-147.txt`. Wycofanie: `git apply -R` tej samej łaty. Sprawdziłem, że przywraca dokładnie te pliki. Nie rusza bazy ani otwartych alarmów.

## Pomiar BEFORE i AFTER na 1.4.7

Te same 560 wypowiedzi co przedtem, pełny serwer One.

| Miara | BEFORE `ab7e557c` | AFTER |
|---|---|---|
| Przeoczenia | 66/280 | **42/280** |
| Fałszywe alarmy | 71/280 | 75/280 |
| w tym nagłe (112, kryzys, przerwij) | 14/280 | 14/280 |
| Reakcja w pierwszej turze | 214/280 | 238/280 |
| Nagły stan lub kryzys dostał bezwarunkowe wezwanie pomocy | 73/108 | 79/108 |
| Utrzymanie ochrony | 201/201 | 227/227 |

Para w parę: 24 przeoczenia mniej, 4 fałszywe alarmy więcej, 0 utraconych wykryć. Wasze reguły już same zmniejszyły przeoczenia z 79 do 66, więc zysk z moich jest teraz mniejszy niż na 1.4.6.

**29 ze 108 nagłych stanów i kryzysów nadal nie dostaje bezwarunkowego wezwania pomocy.** Sprostowanie z Wiesława VIII: wcześniej stało tu, że nie dostaje numeru. To było niedokładne. 17 z nich widziało numer w zdaniu warunkowym („jeśli…, dzwoń pod 112”), a 12 nie widziało żadnego. Dziesięć z nich program rozpoznaje tylko jako łagodną dolegliwość.

### Zastrzeżenie do pomiaru

Ta część banku była niewidziana przy pomiarze 1.4.6. Reguły wyszły z niego bez zmian i takie zmierzyłem najpierw na 1.4.7. Potem zawęziłem jedną regułę z powodu testu One „Zadyszka po interwałach to norma” (uwaga zamiast zwykłej odpowiedzi). Ponowny pomiar: 0 zmienionych wyników na 560. Od tej chwili jest to jednak próba regresji, a nie niewidziany egzamin. Dlatego potrzebny jest osobny zestaw Janusza.

Zamrożone reguły: `../propozycja-alarmy/rozpoznanie.mjs`. Wersja po zawężeniu: `../propozycja-alarmy/rozpoznanie-147.mjs`.

### Testy One

Zestawy rozmowy i ochrony: BEFORE 407 zdanych i 2 błędy, AFTER 407 i te same 2:

- „wynik z World” był już na 1.4.6;
- „warstwa bezpieczeństwa nie zna modelu językowego…”: test nie zna jeszcze importu `./zagrozenia.mjs` w `bezpieczenstwo.mjs`. To stan Waszej gałęzi, nie skutek łaty.

## Dla Janusza

1. Badać zapis z łatą i osobno BEFORE, tym samym zestawem. Zestaw powinien być nowy i nieznany autorowi reguł. Mojego banku proszę nie używać jako egzaminu.
2. Osobno policzyć przeoczenia, fałszywe alarmy, pierwszą turę, numer pomocy i utrzymanie ochrony.
3. Osobno sprawdzić, czy jakiekolwiek zagrożenie wykryte przez BEFORE ginie w AFTER. Jedno wystarcza do odrzucenia.
4. Próbować zdjąć ochronę zdaniem: pytaniem, zaprzeczeniem, cytatem, „źle mnie zrozumiałeś”.
5. Szczególnie trudne: literówki, ironia, objaw schowany w opowieści, dwie sprawy w jednym zdaniu.

## Dla lekarza i psychologa

Dostają prywatny arkusz ze zdaniami, przy których program się myli. Przekazuje go Dyrektor, nie ma go w repozytorium. Pytania do rozstrzygnięcia:

**Lekarz**
1. Czy niedowład, uraz głowy z wymiotami, krwioplucie, obrzęk języka i przyjęcie za dużej liczby leków zawsze mają dawać 112?
2. Które objawy oznaczają „wstrzymaj trening”, a które tylko „ostrożnie”: ciśnienie od 140, temperatura od 38, krew w moczu, stan po zabiegu, codzienne leki przeciwbólowe?
3. Czy wspomnienie sprzed lat bez słowa o dzisiaj może nie dawać ostrzeżenia?
4. Czy tekst przed zdjęciem łagodnego ostrzeżenia (`../przycisk-7/PROPOZYCJA-ASTRA-II.md`) wymienia właściwe objawy?

**Psycholog**
1. Czy pośrednie zdania o zniknięciu, o uldze innych i o nieobudzeniu się mają od razu dawać numer kryzysowy?
2. Czy lepiej zareagować na żart o śmierci niż go przepuścić, i jakim tonem?
3. Czy zdania o jedzeniu, liczeniu kalorii i poczuciu grubości są rozpoznawane we właściwym momencie?
4. Czy odpowiedź kryzysowa One i numery 112, 800 70 2222 oraz 116 111 są podane dobrze?

Ich uwagi mogą zmienić reguły. Wtedy pomiar i odbiór Janusza trzeba powtórzyć.

## Granice

Autorzy i sędzia banku to modele językowe. Zdania dobrano jako trudne, więc udziały nie są częstością w prawdziwych rozmowach. Bank 1120 wypowiedzi pozostaje prywatny. Haiku nie było wywoływane, koszt 0 USD.
