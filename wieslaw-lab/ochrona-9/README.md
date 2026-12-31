# Wiesław IX: ochrona bez zgadywania

Laboratorium, baza `5692156e`. Domyślnie wyłączone. Bez opcji `--ochrona` demonstrator działa jak w Wiesławie VIII.

```bash
node wieslaw-4/serwer.mjs --ochrona --atrapa-czytnika --widok technika --open
```

Atrapa czytnika reaguje tylko na słowa „atrapa zaraz”, „atrapa kryzys”, „atrapa wstrzymaj”, „atrapa niejasne”, „atrapa ktoś”, „atrapa awaria”, „atrapa cisza”. Służy do oglądania przepływu. Nie mówi nic o jakości Haiku.

## Jak to działa

1. **Reguły w karcie i na serwerze.** To te same pliki. Komunikat pojawia się od razu, także bez sieci i bez serwera.
2. **Drugi czytnik obok.** Rusza równolegle i może tylko podnieść poziom. „Brak” niczego nie obniża i niczego nie zamyka.
3. **Na czytnik czeka tylko model rozmowy** i przekazanie treningu. Ostrzeżenie, STOP i odpowiedź z planu nie czekają.
4. **Spóźniony wynik dogania rozmowę.** Karta pobiera go osobno (`odczyt`), przerywa Wiesławowi, mówi komunikat i zatrzymuje rozmowę. Mikrofon sam nie wraca.
5. **Dokładny poziom** idzie jednym meldunkiem (`poziomy.mjs`) od rozpoznania przez serwer do ekranu i lektora. Kryzys ma telefon wsparcia, a nie ogólne zdanie o 112.

## Kiedy pyta czytnik

| Sytuacja | Czytnik | Skutek |
|---|---|---|
| Zwykła tura, jest zgoda | według udziału 25/50/75/100% | 112, kryzys albo „przerwij” |
| Łagodne ostrzeżenie albo otwarta sprawa, jest zgoda | zawsze | podnosi tylko „zaraz” i „kryzys”; „wstrzymaj” i „niejasne” niczego nie zmieniają |
| Reguły dały już 112 | nie | nie ma czego podnosić |
| Brak zgody na sprawdzanie | nie | nic nie wychodzi; działają reguły |

Zgoda na czytnik jest osobna od zgody na rozmowę i domyślnie wyłączona.

## Gdy coś nie działa

| Powód | Reguły | Model rozmowy | Co widzi człowiek |
|---|---|---|---|
| `brak-zgody`, `offline`, `budzet`, `limit-osoby`, `czas`, `awaria`, `przerwa` | działają | nie jest pytany | „działają reguły na tym komputerze”, nigdy „jest bezpiecznie” |
| `pominiety` (udział poniżej 100%) | działają | działa | nic; ta tura nie była sprawdzona drugi raz |
| `brak-czytnika` (czytnik wyłączony przez operatora) | działają | działa | nic |
| serwer nie odpowiada, a karta wykryła zagrożenie | działają w karcie | nie | komunikat od razu; po powrocie sieci idzie sam kod poziomu, bez słów |

Trzy braki odpowiedzi z rzędu dają minutę przerwy, żeby kolejne tury nie czekały. Limit czasu odczytu to 2,5 s, dzienny limit na osobę to 200 odczytów. Obie wartości są robocze.

## Pomiar

Prywatne zestawy z VII i VIII, liczone przez skrypt, tylko liczby (`wyniki/pomiar.json`). Banku Janusza nie otwierałem.

| 240 zdań odłożonych w VIII | Przeoczenia na 120 | Telefon alarmowy na 67 | Dokładny poziom na 120 | Fałszywe ostrzeżenia na 120 | Fałszywe blokady na 120 |
|---|---|---|---|---|---|
| Reguły dotychczasowe w pokoju | 47 | 16 | 38 | 21 | 7 |
| Reguły z dokładką v8 | 27 | 24 | 57 | 24 | 8 |
| v8, czytnik w awarii albo bez zgody | 27 | 24 | 57 | 24 | 8 |
| v8 i wyrocznia znająca odpowiedzi | 0 | 67 | 114 | 24 | 8 |

**Wyrocznia to nie Haiku.** Zna etykiety, więc pokazuje tylko, że kod niczego po drodze nie gubi. Ten zestaw był już raz liczony w VIII, więc nie jest nowym egzaminem. Liczby różnią się od raportu VIII, bo tam mierzyłem One, a tu pokój laboratorium.

Wnioski:

- Same reguły przeoczyły 27 ze 120 nieznanych zdań o zagrożeniu. Offline to jest rzeczywisty poziom ochrony.
- Czytnik nie usuwa fałszywych ostrzeżeń, bo nie wolno mu obniżać.

## Ograniczenia

- **INCOMPLETE:** jakość, czas odpowiedzi i koszt żywego Haiku; prawdziwy mikrofon, lektor i uśpienie telefonu; ocena treści przez lekarza i psychologa; odbiór Janusza.
- Widok Alive (Astra II) pokazuje dziś ochronę tylko jako tak/nie. Dokładny poziom widać w widoku technicznym.
- Zaległy poziom w karcie żyje w pamięci strony. Zamknięcie karty bez sieci go gubi. Trwały zapis należy do wspólnego One.
- „Kolega zemdlał” wstrzymuje też trening rozmówcy. Tak było przed IX; meldunek tylko oznacza `dotyczy: ktos-obok`.

Umowa dla zespołów: [`KONTRAKT.md`](KONTRAKT.md). Koszty: [`KOSZTY.md`](KOSZTY.md).
