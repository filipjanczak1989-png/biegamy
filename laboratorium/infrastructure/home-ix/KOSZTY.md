# Koszt pierwszego roku · 1 stycznia 2027

Kwoty w USD netto, bez promocji, kredytów, cache, zapasowego komputera i podatków. Miesiąc oznacza pierwszy miesiąc, rok jest sumą rosnących kosztów 12 miesięcy. To kalkulacja wariantu wynajmu, bez zakupów. Własny sprzęt do prób ma koszt dodatkowych usług 0 zł. Prąd i czas właściciela nie są bezpłatne.

|Osoby|One / mies.|One / rok|One i Wiesław / mies.|One i Wiesław / rok|
|---:|---:|---:|---:|---:|
|2|17|204|17,45|209,39|
|100|29|348|51,48|617,72|
|500|53|636|165,38|1 984,58|
|1000|101|1 212|325,76|3 909,16|
|5000|389|4 731,79|1 512,82|18 217,57|

## Cenniki odczytane 01.01.2027

- [DigitalOcean Basic](https://www.digitalocean.com/pricing/droplets) • odpowiednio 1/2/4/8 vCPU i 2/4/8/16 GiB RAM za 12/24/48/96 USD miesięcznie. W cenie dysk 50/80/160/320 GiB i transfer 2000/4000/5000/6000 GiB. Dla 5000 przyjęto cztery oddzielne instalacje po 96 USD. Nie dowiedziono podziału jednego klubu między hosty.
- [Spaces](https://www.digitalocean.com/pricing/spaces-object-storage) • osobny magazyn od 5 USD za 250 GiB i 1 TiB wyjścia, nadwyżka 0,02 USD/GiB i 0,01 USD/GiB transferu. Zwykła rotacja bez pełnego pobierania w każdym miesiącu. To punkt odniesienia cenowego. Niezależność administracyjna, inny region, ochrona przed cofnięciem i właściwości magazynu wymagają osobnego potwierdzenia. Cena nie obejmuje wysokiej dostępności ani gotowej usługi świadka.
- [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) • Claude Haiku 5.5 do 100 tys. tokenów na żądanie, 0,10 USD wejście i 0,50 USD wyjście za milion, powyżej odpowiednio 0,50 i 2,50. Ponownie sprawdzić w dniu decyzji.

## Założenia do zmiany

Wiesław V, commit 3279b02d, wieslaw-lab/wyniki/wieslaw-5/koszty-sesji.json, długa sesja 15 minut. Z 149 646 znaków atrapy oszacowano 68 021 tokenów wejścia w 23 wywołaniach oraz 23 × 60 wyjścia. Po 30 sesji na osobę, 0,224763 USD miesięcznie na użytkownika. Drugi czytnik opcjonalnie 1300 + 64 tokeny na wymianę, dodatkowo 0,11178 USD miesięcznie na osobę. Brak płatnej mowy, lokalny monitoring, budżet AI domyślnie zero. Nie są to faktury ani odczyty operatora modelu.

Model rezerwuje 0,1 GiB bazy i na osobę miesięcznie 0,4 MiB danych, 1 zdjęcie 1,5 MiB, 10 śladów po 0,05 MiB i 10 FIT po 0,15 MiB. Dzienniki rotowane 1 GiB + 0,001 GiB/os., 10 GiB systemu, miejsce na drugą kopię roboczą. 28 równoważników baz i 120% mediów poza hostem przy deduplikacji, transfer miesięczny 0,3 GiB/os. + 30 baz i przyrost mediów. Przekroczenie pakietu zatrzymuje obliczenia. Oddzielny narzut przesyłu świadka wymaga obserwacji. Nie sprawdzono tego profilu multimediów pod obciążeniem.

Aktualizacje i nadzór wymagają założonych 1/2/4/6/16 godzin miesięcznie. W tabeli własna praca ma stawkę 0 USD. W katalogu wyników `python3 cost.py --hour 25 --reader --ai-share 0.25 > moj.csv` zmienia stawkę i udział AI. Pliki cost.csv oraz reader.csv rozdzielają pozycje. GiB oznaczają stan na koniec okresu, outGiB to miesięczny ruch w tym miesiącu. Ceny usług są skumulowane. Nie utożsamiać dostępnej pojemności z odpowiednim czasem reakcji.
