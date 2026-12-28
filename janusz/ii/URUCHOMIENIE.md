# Odbiór jednego SHA

Użyj osobnego czystego checkoutu zaufanego One i lokalnej gałęzi Janusza. Zależności to Node 24.12.0, Git, Python 3.12, Playwright z Chromium i FFmpeg oraz OpenSSL. W trybie release dodatkowo Caddy. Tylko lokalne laboratorium, wolny port 8191, żadnych baz osób ani poświadczeń produkcyjnych.

Przykład w Bash z katalogu repozytorium Janusza. Pierwsze trzy polecenia przygotowują nową kopię. Do powtórki na gotowym checkout wystarczy ostatnie polecenie z konkretnym SHA.

```bash
git fetch origin codex/personal-alpha-ii-integration
SHA=$(git rev-parse FETCH_HEAD)
git worktree add --detach "../one-$SHA" "$SHA"
(cd "../one-$SHA" && node one/instaluj.mjs)
python -m pip install -r janusz/requirements.txt
python -m playwright install chromium
python janusz/receive.py "../one-$SHA" "$SHA" --mode candidate
```

Dla wersji z raportu ustaw SHA na `435b9ed0ec85294e34c8fb07e8a5224a76eb23fc`. Po zmianie wersji powtórz procedurę z nowym SHA. receive.py tworzy prywatną bazę wzorcową na czas uruchomienia. Każdy worker dostaje jej kopię. Brak prywatnego klucza wdrożenia nie przeszkadza w teście private, który tworzy własny 32-bajtowy sekret laboratoryjny i usuwa go z katalogiem tymczasowym.

| Tryb --mode | Co sprawdza |
|---|---|
| express | Start i widok zawodnika |
| alpha_draft, recovery, private | Oddzielnie schowek, ochrona kodem, prywatny profil |
| paired, identity, ledger | HTTPS dwóch kont, Identity, zapis z utraconą odpowiedzią i restartem |
| blind, voice_lab | 100 rozmów, osobno syntetyczny tor głosu |
| lab, ui_lab, destination, channel | Kopie serwera, dokumenty przeglądarki, karta treningu i kanał aktualizacji |
| week, journey | Dziennik z siedmiu dat i eksploracja po etykietach |
| candidate | Odbiór Personal Alpha II wraz z testami modułów |
| full, release, night | Szeroki zestaw, dodatkowo PWA i dostawa w release, powtórki standard w night |

Każdy tryb jest jednorazowy. Nie instalowano harmonogramu ani usługi. Nocny tryb wykonuje pełną serię i trzy kolejne standardowe przebiegi. Do wznowienia dodaj `--resume /pełna/ścieżka/do/poprzedniego-przebiegu`. Zmiana SHA wymaga nowego odbioru. Poprzedni przebieg pozostaje nienaruszony. Ponowne użycie wymaga zgodności planu, SHA, zadania, katalogu i sum plików oraz wieku poniżej doby. Wznowienie sprawdzono dla kanału po ukończeniu pojedynczego zadania. Nie symulowano awarii zasilania Windows. Kontroluj lokalne miejsce na filmy.

```bash
python janusz/compare.py /ścieżka/przebieg-A /ścieżka/przebieg-B
python janusz/centrum.py "../one-$SHA" "$SHA"
```

Centrum Janusza udostępnia lokalny panel, historię, porównanie i dowody. Tryb paired uruchamiaj przez receive.py albo ustaw JANUSZ_SEED na katalog zawierający syntetyczne podkatalogi SHA przygotowane przez Director III. Przy braku zmiennej sam panel nie tworzy trwałego wzorca. To integracja z dotychczasowym panelem Janusza. Osobna instalacja Centrum Windows nie została zmieniona. Używaj jednego procesu odbioru na raz.

Czytaj result dla pojedynczej próby. DONE oznacza zakończenie wykonawcy. Ogólny status starej bramy A–Q pozostaje BLOCK, INCOMPLETE lub REVIEW przy braku niezależnej kwalifikacji. receive.py kończy się kodem 1 po FAIL, 2 bez pełnej kwalifikacji. Stary format sam nie dopuszcza wydania. Nie traktuj kodu zakończenia pojedynczego skryptu ani zielonego koloru jako zgody na wydanie.
