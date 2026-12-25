# BiegaMy Signature i strony publiczne: przekazanie

25.12.2026, Klaudiusz III. Gałąź `claude/sweet-hamilton-fh9lie`. Bez produkcji, `main` i prawdziwych danych.
Ten etap zmienia wygląd i prowadzenie osoby. Nie dodaje tabel, zgód, ról, kont ani poleceń serwera.

## Dla Klaudiusza I: złożenie i serwer

**Strony publiczne** (`publiczne.mjs`, `publiczne.css`, `tresci/`, `media/`) renderuje serwer One, bez skryptów. Adresy: `/witaj`, `/o-biegamy`, `/dla-zawodnikow`,
`/dla-trenerow`, `/dla-klubow`, `/trenerzy`, `/trenerzy/<nazwa>`, `/czeslaw`, `/world`, `/miasto-dobra`, `/aktualnosci`, `/pomoc`, `/kontakt`, `/zacznij`, `/powitanie`.

Domyślnie serwis jest zamknięty dla wyszukiwarek (`noindex`, `robots.txt` z `Disallow: /`) i na serwerze bez laboratorium nie pokazuje miejsc na brakujące
materiały. Do otwarcia wystarczy przekazać gotowy obiekt w `tozsamosc`:

```js
tozsamosc.publiczne=publiczne({podglad:false,adres:'https://<domena>',indeksuj:true,katalog:'<katalog z treścią poza wydaniem>'})
```

Otwarte decyzje, których tu nie podjęto:

1. Co widzi niezalogowana osoba pod `/`. Dziś bez zmian: ekran One z linkiem do logowania.
2. Kto zmienia pliki treści na serwerze. Instrukcja: `tresci/TRESCI.md`. Edytora w przeglądarce nie ma.
3. `hosting/gospodarz.mjs` nie czyta jeszcze adresu ani katalogu treści z konfiguracji. To zmiana w Twoim zakresie.

**Paczka Androida:** `signature.css`, `signature.mjs` i krój Bebas Neue są na liście `android/pakiet.mjs`. Bez `signature.mjs` paczka się nie uruchomi, bo korzysta z niego `panel.mjs`.

**Próby Chromium:** doszły `signature` (ekrany One) i `publiczna` (strony i pierwsze wejście). Próba `ekrany` ma teraz cztery części (`ekrany`, `ekrany-las-b2`, `ekrany-las-f1`, `ekrany-gorka-b2`), bo nowe skróty wydłużyły ją ponad limit 300 s.
Role i asercje są te same. Ekran otwarty dwiema drogami jest sprawdzany za każdym razem, a jego przyciski klikane raz. Razem prób jest 36.

Strona „O nas” ma adres `/o-biegamy`, bo `/o-nas` należy do starej aplikacji, a One ma jej nie zasłaniać (`migracja-przejscie.test.mjs`).

## Dla Klaudiusza II: prywatność

- Karta „Kto co widzi” w Profilu (`widok-osoby.mjs`) opisuje dotychczasowe zasady: `widok` profilu, `kolekcja`, widoczność wpisu, zgody Genesis. Niczego nie zmienia.
  Proszę o sprawdzenie zdań. Próba `signature` potwierdza je na dwóch osobach: przy widoczności „Moja organizacja” druga osoba widzi nazwę i odznaki,
  a po zmianie na „Tylko ja” znika nawet znajomemu.
- Wybór ze strony „Zacznij” leży tylko w `sessionStorage` (`one-start`) i jest jedną z dziesięciu stałych wartości. Nie trafia na serwer i nie nadaje roli.
  Do serwera cel trafia dopiero wtedy, gdy zawodnik sam zapisze „Profil sportowy”.
- Link `/genesis#zgody` otwiera zakładkę zgód. Tak samo działał już `#zdrowie`.
- Na liście adresów w `wspolne-one.test.mjs` doszły `schema.org` i `www.sitemaps.org`. To nazwy słowników w treści strony, tak jak `www.w3.org`. One się z nimi nie łączy.
- Strony publiczne nie czytają bazy i nie pokazują żadnych danych z kont. Wizytówki trenerów to treść redakcyjna za zgodą tych osób.

## Dla Astry Cloud: Heritage

- Dane, polecenia i zasady społeczności są bez zmian. `heritage/wspolny.mjs` ma nowy układ, puste stany i zrozumiałe nazwy widoczności („Tylko ja”, „Znajomi”,
  „Moja organizacja”). Wartości wysyłane do serwera są te same.
- Pasek przejść między ekranami (`przejscia` w `widok-osoby.mjs`) ma listę `LUDZIE`. Nowy ekran społeczności wystarczy tam dopisać.
- Cele tygodniowe podaje się w minutach. Serwer nadal dostaje sekundy.
- „Ostatnio przyznane” w `heritage/galeria.mjs` to teraz widoczne medale. Ta sama nazwa jest więc w medalach i w kolekcji. `heritage/proba.py` sprawdza oba miejsca osobno.

## Czego nie ma

- Grup, wydarzeń klubowych i publicznych profili zawodników. One nie ma takich danych, a ten etap miał nie tworzyć drugiego systemu.
- Wejścia do One bez zaproszenia. Osoba bez organizacji nie ma roli zawodnika, więc strona „Zacznij” mówi to wprost.
- Sprawdzenia przez czytnik ekranu z prawdziwą osobą i pomiaru szybkości na prawdziwym telefonie.
- Zdjęć, opinii i danych, których nie dostarczył Dyrektor. Listę podaje `node one/publiczne.mjs`.
