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

## Wyłączenie

- Osoba: „Zakończ” zamyka rozmowę i usuwa ją z pamięci strony. Nieużywany moduł nie wczytuje się wcale.
- Operator: `pack.py --bez-wieslawa` albo usunięcie obu plików. Przycisk mówi wtedy, że Wiesław jest niedostępny, a One działa dalej.

Umowa, obsługiwane pytania i ograniczenia: [KONTRAKT.md](KONTRAKT.md). Wyniki prób: ODBIOR.md (w następnym zapisie).
