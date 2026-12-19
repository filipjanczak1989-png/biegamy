# Pierwsze ramię | koncepcja i budżet porównawczy

## Co wyceniamy

Punktem odniesienia jest makieta dydaktyczna na stole. Kwoty w PLN brutto odczytano z publicznych kart produktów podczas audytu. Mogą zmienić się przy zamówieniu. Nie sprawdzano wspólnej kompatybilności, udźwigu, dostępności magazynowej ani przydatności do pracy przy ludziach.

| Element | Kwota orientacyjna | Cel porównania |
|---|---:|---|
| [Zestaw edukacyjny Waveshare 16376](https://botland.com.pl/ramiona-robotow/14782-ramie-robota-4-dof-metal-robot-arm-kit-bluetoothwifi-dla-raspberry-pi-waveshare-16376-5904422322540.html) | 229,00 | Gabaryt i koszt małego ramienia z chwytakiem |
| [Raspberry Pi 4 B 2 GB](https://botland.com.pl/moduly-i-zestawy-raspberry-pi-4b/14646-raspberry-pi-4-model-b-wifi-dualband-bluetooth-2gb-ram-18ghz-5056561800332.html) | 339,90 | Komputer do prób komunikacji, bez funkcji zabezpieczających |
| [Monitor AOC 16T20E2, 15,6 cala](https://www.x-kom.pl/p/1515826-monitor-led-21-i-mniejszy-aoc-16t20e2.html) | 409,00 | Ekran postaci |

Ramię i komputer dają 568,90 zł. Razem z ekranem to 977,90 zł. Powielenie tego samego zestawu mechanicznego zwiększyłoby sumę do 1206,90 zł. To wyłącznie wariant kosztowy. Ramię wydawcze wymaga osobnego doboru po pomiarze przedmiotu, sił chwytu, zasięgu i zachowania po zaniku zasilania.

**Poza sumą** pozostają konstrukcja nośna, półka, tacka, chwytak do miękkich przedmiotów, mocowania, zasilanie, okablowanie, osłony, czujniki, niezależne zabezpieczenia, integracja, odbiór i robocizna. Nie określono kosztu kompletnego robota. Niczego nie zamówiono.

## Granice systemu

1. Ekran pokazuje tę samą postać co Studio. Aplikacja może żądać tylko zatwierdzonego gestu albo wydania z określonego gniazda. Współrzędne z [symulatora](model.mjs) mają jednostki ilustracyjne. Nie wolno ich przesyłać do napędów.
2. Przyszły niezależny sterownik interpretuje zamknięty [kontrakt gestów](../robot/README.md). Odrzuca nieznane polecenia, powtórki i spóźnione żądania. Potwierdzenie odbioru nie oznacza zakończenia ruchu. Powrót łączności nie wznawia ruchu.
3. Zabezpieczenia fizyczne wraz z zatrzymaniem awaryjnym muszą działać przy zawieszonej aplikacji i bez sieci. Ich dobór oraz procedurę bezpiecznego zatrzymania dla trzymanego przedmiotu powinien zatwierdzić projektant po analizie ryzyka. [Materiały o ocenie ryzyka robotów](https://www.osha.gov/otm/section-4-safety-hazards/chapter-4) stanowią tło metodyczne. Nie zastępują odbioru konstrukcji ani oceny wymagań lokalnych.

## Kolejność budowy po odrębnej decyzji

- Najpierw makieta nieruchoma 1:1 z lekkich elementów. Zmierzyć obrys ekranu, łuk sześciu gniazd, położenie tacki i odległość od użytkownika. Osobno zaznaczyć obszar ruchu łokcia i dłoni obu ramion.
- Do pierwszego ramienia wybrać gest bez przedmiotu. W wersji pasywnej sprawdzić skrajne położenia, dostęp do wyłącznika i punkty przycięcia. Nie dawać użytkownikowi dostępu do strefy ruchu.
- Przed zasileniem wymagać niezależnej oceny ryzyka, projektu zabezpieczeń, procedury prób w odgrodzonym stanowisku i zgody właściciela. Zweryfikować zatrzymanie, utratę komunikacji, blokadę ponownego startu i zanik zasilania.
- Drugie ramię rozpatrywać dopiero po odrębnym projekcie chwytu oraz kontroli upuszczenia. Podawanie wyłącznie na tackę, bez bezpośredniego kontaktu z dłonią człowieka. Obecny symulator nie sprawdza toru całej konstrukcji.
