# Wiesław obok One 1.4.7

Wiesław jest opcjonalny. One działa bez niego i nie wie, że on istnieje. Połączenie nie zmienia ani jednego pliku nominacji `4a26efa24c374c6832dfd71c248f0777e93240ae`.

Model i czytnik są symulowane, mikrofon to atrapa, osoby są wymyślone. Koszt: zero.

| Dokument | Dla kogo |
|---|---|
| [KONTRAKT.md](KONTRAKT.md) | Klaudiusz I: operacje, sesja pomocnika, usunięcie konta |
| [WERDYKTY.md](WERDYKTY.md) | wszyscy: osiem osobnych ocen i to, czego nie wiemy |
| [ZDROWIE-BEZ-ROZMOWY.md](ZDROWIE-BEZ-ROZMOWY.md) | Klaudiusz I, Janusz, lekarz, psycholog |
| [ODBIOR.md](ODBIOR.md) | Astra III: niezależny odbiór krok po kroku |

## Uruchomienie

Potrzebny Node 24 i pełna kopia repozytorium. Dwa okna terminala, w katalogu `wieslaw-lab`.

Okno 1, próbne One (pierwsze użycie tworzy kopię z gita):

```bash
node obok/probne-one.mjs ../../one-147
```

Okno 2, z adresem wypisanym przez pierwsze:

```bash
node obok/uruchom.mjs --one http://127.0.0.1:PORT --bez-sprzetu
```

Na Windows drugie okno zastępuje `Start.cmd --one http://127.0.0.1:PORT`. Wiesław startuje wyłączony. Włącza go przycisk na górze, a plan i dziennik pokazuje mu osobny przycisk.

`--katalog <folder>` zapisuje pamięć i wybory na dysku. Bez niego wszystko znika po zamknięciu.

## Budowa pakietu

```bash
node obok/pakiet.mjs ../../wieslaw-obok
```

```bash
node obok/pakiet.mjs --sprawdz ../../wieslaw-obok
```

Pakiet ma w `MANIFEST.json` jeden numer rdzenia i skrót każdego pliku. Nie da się go zbudować z niezapisanymi zmianami.

## Dla Astry II

Widok działa z tym samym serwerem i kontraktem `/turn`, `/memory`. Podajesz go do `uruchom({widok2:{extra,index}})`, przykład w `proba-astra2.cjs`. W `versions.mjs` przypnij numer rdzenia z `MANIFEST.json` zamiast `af9e65eb`. Do `view.mjs` dopisz jedną linię z punktu 6 kontraktu.

## Wycofanie

Zamknij program Wiesława i usuń jego katalog danych. W One nie ma czego cofać.
