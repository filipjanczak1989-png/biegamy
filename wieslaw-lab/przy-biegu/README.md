# Wiesław przy biegu

Otwierasz swój bieg, naciskasz „Zapytaj Wiesława o ten bieg” i rozmawiasz. Działa bez internetu dla samego pliku, bez modelu językowego, bez kosztów i bez mikrofonu.

Kierunek nazywa się w zleceniu „WIESŁAW XIII”. Numer XIII nosiła już wcześniejsza dostawa, więc ten folder nie ma numeru w nazwie.

## Uruchomienie

Potrzebny jest Node 24 i rozpakowane One (sprawdzone: `4ea4f9fa`, `c9343282`, `d586d7c6`).

```bash
node adapter.mjs <folder One> <nowy folder>
```

```bash
node proba-serwer.mjs <nowy folder> <pusty folder na dane> 8790 8791
```

Otwórz http://127.0.0.1:8790, wejdź jako Marek albo Julia (hasło `proba-biegamy-1`), potem Trening → Historia → „Zapytaj Wiesława o ten bieg”. Pliki do wczytania leżą w podfolderze `pliki`. Wszystkie dane są zmyślone. Zatrzymanie: Ctrl+C.

## Serwer M3, minimalna konfiguracja

Wydanie Wicedyrektora ma już przycisk i miejsce na ten moduł. Wystarczy podmienić dwa pliki w `laboratorium/wicedyrektor/oracle/` przed spakowaniem:

```bash
cp gotowe/wiechu.mjs gotowe/wiechu.css <One>/laboratorium/wicedyrektor/oracle/
```

Nie potrzeba nowych zależności, portów, tabel, kluczy ani zmiennych środowiska.

Ta podmiana jest sprawdzona na jego bramce `oracle.mjs` (`proba-oracle.py`), ale nie na samym M3.

## Wspólne One (Klaudiusz I)

`latka-one.patch` to 27 zmienionych wierszy w trzech plikach: `one/pierwsze.mjs`, `one/sport-science/panel-biegu.mjs`, `one/serwer.mjs`. Do tego dochodzą dwa pliki z `gotowe/` w `one/wiechu/`. To samo robi `adapter.mjs` w nowym folderze; oryginału nie rusza. Przycisk pojawia się tylko w trybie domowym (`data-dom`) i tylko u zawodnika przy jego własnym biegu.

## Próby

```bash
ONE=<One> node --test *.test.mjs
```

```bash
python proba-przegladarka.py <One z adaptera>
```

## Wyłączenie

- Osoba: „Zakończ” zamyka rozmowę i usuwa ją z pamięci strony. Nieużywany moduł nie wczytuje się wcale.
- Operator: `pack.py --bez-wieslawa` albo usunięcie obu plików. Przycisk mówi wtedy, że Wiesław jest niedostępny, a One działa dalej.

Umowa, obsługiwane pytania i ograniczenia: [KONTRAKT.md](KONTRAKT.md). Wyniki prób: [ODBIOR.md](ODBIOR.md).
