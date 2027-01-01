# One 1.4.8: następca do odbioru

Sekwencja 25, gałąź `codex/claudius-stabilizacja-133`. **Nie jest nominowane.** Nominacją pozostaje 1.4.7, `4a26efa24c374c6832dfd71c248f0777e93240ae`. Wydanie do prób na danych zmyślonych.

## Co nowego dla biegacza

- **Jeden plik, jedno wczytanie.** Podsumowanie, trasa, wykresy, odtwarzanie, zapis i karta treningu z tego samego pliku. Szczegóły: `dokumenty/JEDEN-PLIK.md`.
- **Mapa i odtwarzanie.** Moduł Astry Cloud I, własny rysunek na siatce. Bez podkładu z internetu i bez wysyłania położenia.
- **Trasa na tym urządzeniu**, tylko po osobnej zgodzie przy danym treningu.
- **Po polsku** także w przeglądarce ustawionej na angielski: wybór pliku, pytania „tak czy nie”, podpowiedzi przy polach, przecinek w liczbach.
- **Numer 112 na stałe w menu**, także przy dużym tekście i po odświeżeniu strony (Astra Cloud II).
- **„Popraw dystans” w karcie treningu.** Dotąd poprawka była tylko w „Importy i porównania”.
- **Pomiar telefonem** nazywa się „Pomiar biegu na Androidzie” i stoi przy treningu z planu.

## Co poprawia

| Zgłoszenie | Przed | Po | Test |
|---|---|---|---|
| F16-PLAN, F20 | sprzeczny plik z planu dawał rekord | rekord czeka na potwierdzenie osoby | `fit-calosc`, `sprzeczny-slad` |
| Cloud II, 09 | znak „do wyjaśnienia” ginął przy tych samych liczbach i ponownym imporcie | zostaje | `sprzeczny-slad` |
| Cloud II, 10 | przerwa 40 s wyłączała sprawdzanie śladu | porównanie pomija samą przerwę | `sprzeczny-slad` |
| Cloud II, 12 | TCX nie był sprawdzany | tak samo jak FIT | `jeden-plik`, próba `mapy` |
| Cloud II, 15 | po zamianie pomiaru 13,5 km mogło stać się 25,7 km | One pamięta porę nowego pomiaru | `zamiana-pory` |
| słaby pomiar z telefonu | mógł zostać rekordem | rekord czeka na potwierdzenie | `convergence-bieg-z-telefonu` |
| Astra II, 1 i 2 | 112 poza ekranem przy dużym tekście, brak skrótu po odświeżeniu | stałe miejsce w menu | próby `ochrona`, `niezalezne` |
| Astra III, status | „Potwierdzone w kalendarzu” bez daty sprawdzenia | podana godzina i to, że zaglądamy co 12 godzin | `plan-na-zegarek` |
| Astra III, utracona odpowiedź | „Nie udało się wysłać planu” | „Nie wiemy, czy plan dotarł” | `plan-na-zegarek` |

Zielony test autora nie zamyka zgłoszenia. Zamyka je powtórka zespołu, który je otworzył.

## Czego nie ma

- Synchronizacji trasy między urządzeniami i trasy dla trenera.
- Porównania dwóch biegów na mapie (gotowe w laboratorium Astry Cloud I).
- Wiesława. Jest wyłączony, tak jak w 1.4.7.
- Zmian w zasadach ochrony. Sprawa 30 dni po alarmie czeka na Dyrektora.

## Uruchomienie, aktualizacja, powrót

Jak w `WYDANIE-1.4.7.md`, z gałęzią następcy. Nowych tabel nie ma. Po powrocie do 1.4.7 zapamiętane trasy zostają w przeglądarce nieużywane i wracają po ponownej aktualizacji, a znak niepewnego pomiaru 1.4.7 czyta tak samo. Po powrocie do 1.4.6 włącza się Wiesław, a alarm wyjaśnia się tylko w rozmowie z nim.
