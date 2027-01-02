# Stały podpis i aktualizacje

Propozycja Klaudiusza I dla Dyrektora. Klucz jeszcze nie istnieje: tworzy go Dyrektor, na swoim komputerze i po swojej decyzji.

## Po co

Android przyjmie nową wersję na starą tylko wtedy, gdy obie podpisał ten sam klucz. Do bazy 3 każda budowa miała inny klucz jednorazowy, więc aktualizacja wymagała odinstalowania, a to kasowało treningi.

## Gdzie leży klucz

| Wariant | Zaleta | Wada | Ocena |
|---|---|---|---|
| Plik z hasłem na komputerze Dyrektora i na pendrivie | Klucza nie ma w sieci ani u agentów. Nic się nie instaluje | Przed każdym wydaniem jedno polecenie na komputerze | **zalecany** |
| Sekret w GitHub Actions | Paczka wychodzi od razu podpisana | Repozytorium jest publiczne i wypycha do niego wielu agentów. Zmiana przebiegu na dowolnej gałęzi mogłaby użyć klucza, więc potrzebne są osobne środowisko i zatwierdzanie każdego użycia | na później |
| Klucz w repozytorium | żadna | Każdy mógłby podpisać podmienioną aktualizację | odrzucony |

Kto straci plik albo hasło, nie wyda już żadnej aktualizacji. Dlatego są dwie kopie pliku, a hasło leży w menedżerze haseł.

## Jednorazowo: założenie klucza

Potrzebny jest tylko Node, ten sam, którego używa One. W folderze repozytorium:

```powershell
node native-run/podpis/podpis.mjs klucz E:\biegamy-podpis.klucz
```

1. Wpisz dwa razy hasło, co najmniej 14 znaków. Nie widać go podczas pisania.
2. Skopiuj plik na drugi nośnik. Hasło zapisz w menedżerze haseł.
3. Sprawdź kopię: `node native-run/podpis/podpis.mjs kopia <plik na drugim nośniku>`.
4. Przekaż Klaudiuszowi tylko odcisk, czyli 64 znaki z ostatniego wiersza. Nie jest tajny. Trafi do `odcisk.json` i od tej chwili narzędzie odrzuci każdy inny klucz.

Pliku i hasła nie wysyłaj nikomu, także agentom. Narzędzie nie założy klucza w folderze Git.

## Przy każdym wydaniu

1. Pobierz z przebiegu na GitHubie załącznik `native-run-do-podpisu` i rozpakuj go.
2. Weź sumę z wiersza `SHA-256 PACZKI BEZ PODPISU` w logu budowy albo z raportu integratora, nie z pliku obok paczki.
3. Podpisz:

```powershell
node native-run/podpis/podpis.mjs podpisz biegamy-bieg-0.6-lab-niepodpisany.apk E:\biegamy-podpis.klucz <suma>
```

Powstaje `biegamy-bieg-0.6-lab.apk`. Dalej według `../INSTALACJA.md`.

## Co jest sprawdzone

- Podpis tworzy ten program, a sprawdza go `apksigner` Google i sam Android na emulatorze, przy każdej budowie.
- Następna wersja z tym samym podpisem wchodzi bez odinstalowania, a pliki treningów są bajt w bajt te same.
- Obcy podpis i starsza wersja są odrzucane.
- Zmiana jednego bajtu paczki unieważnia podpis.

Na prawdziwym telefonie nie sprawdzał tego jeszcze nikt.

## Google Play

Na później. Sklep przyjmie ten sam klucz albo wyda własny. W drugim przypadku przejście ze zwykłej instalacji do wersji ze sklepu wymagałoby jednego odinstalowania i powrotu treningów z kopii.
