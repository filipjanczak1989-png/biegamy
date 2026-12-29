# Jak Wiesław ma rozumieć zwykłą mowę: trzy warianty

Stan na 29 grudnia 2026. Dokument do decyzji Dyrektora. Nic z wariantów B i C nie jest włączone, zamówione ani opłacone.

## Pomiar, od którego trzeba zacząć

Klaudiusz I ułożył 49 potocznych zdań po zamknięciu listy przykładów i zapytał o nie Wiesława tą samą drogą co okno rozmowy. Ocena jest ręczna: „dobrze” znaczy, że odpowiedź dotyczy pytania.

| Wersja | Dobrze | Uwagi |
|---|---|---|
| 1.4.0, same reguły | około 17 z 49 | 17 razy „Tego nie wiem z danych”, reszta obok pytania |
| po 1.4.0, reguły i najbliższe znaczenie (`czeslaw/domysl.mjs`) | około 19 z 49 | mniej „nie wiem”, trzy dopytania |

Na zdaniach, które autor widział wcześniej, wynik był wyższy: 34 z 60. To ważniejsze niż sama liczba: kolejne reguły poprawiają znane zdania, a nie rozumienie. Zestaw jest mały i ułożony przez autora kodu. Najlepszy zestaw to zdania Filipa i Kasi, zapisane bez patrzenia na aplikację.

## Zasada wspólna dla wszystkich wariantów

Model, jeśli powstanie, tylko tłumaczy zdanie na znaczenie z zamkniętej listy i parametry, na przykład „prognoza, 10 km”. Liczby zawsze bierze One z danych. Zmianę planu zawsze zatwierdza przycisk. Zdania o bólu, kryzysie i jedzeniu obsługują reguły, zanim cokolwiek trafi do modelu. Lista znaczeń już istnieje i działa bez modelu, więc praca nie przepada.

## Porównanie

| | A. Tylko reguły | B. Model na własnym komputerze lub serwerze | C. Model w chmurze, tylko do rozumienia |
|---|---|---|---|
| Rozumienie nowych zdań | słabe, patrz pomiar | prawdopodobnie dużo lepsze, niezmierzone | prawdopodobnie najlepsze, niezmierzone |
| Dane poza domem | nic | nic | samo zdanie, bez dziennika, nazwiska i zdrowia, po osobnej zgodzie |
| Koszt miesięczny | 0 zł | prąd domowego komputera albo mocniejszy serwer. Serwer do 50 zł prawdopodobnie nie wystarczy na płynną rozmowę | przy 20 osobach i 10 pytaniach dziennie rząd kilku dolarów (wyliczenie niżej) |
| Sprzęt | obecny | model 4,5 mld parametrów w zapisie 8-bitowym to około 5 GB pamięci, w pełnym 9,5 GB | obecny |
| Czas odpowiedzi | ułamek sekundy | niezmierzony. Bez karty graficznej zwykle sekundy | zwykle około sekundy, niezmierzony |
| Bez internetu | tak | tak, w domu | nie, wtedy wraca wariant A |
| Ryzyko | „nie wiem” i odpowiedź obok | wolno, obsługa modelu spada na zespół | zależność od dostawcy, zgody i dokumenty prawne |

Wyliczenie dla C: 20 osób × 10 pytań × 30 dni to 6000 pytań. Przy 3000 tokenów polecenia i 100 tokenów odpowiedzi oraz cenie 0,10 i 0,50 dolara za milion tokenów wychodzi około 2,10 dolara miesięcznie. Ceny trzeba sprawdzić u dostawcy w dniu decyzji.

Kandydat do B: Bielik v3, polska rodzina modeli o rozmiarach 1,5 i 4,5 mld parametrów, działająca przez Ollamę. Mniejszy ma licencję Apache 2.0. Licencję większego trzeba potwierdzić przed użyciem.

## Zalecenie

B jako próba na komputerze Dyrektora, z A jako stałym zapasem. Powód: żadne zdanie nie wychodzi z domu, nie ma kosztu, a jeden wieczór prób powie, czy rozumienie i szybkość wystarczają. C dopiero wtedy, gdy B okaże się za wolne, i po zgodzie na treść oraz dokumentach.

Próba B potrzebuje od Dyrektora: zgody na zainstalowanie Ollamy i pobranie modelu (kilka gigabajtów) na jego komputerze oraz 40 zdań od Filipa i Kasi. Kryterium: co najmniej 85% dobrych odpowiedzi na tych zdaniach, odpowiedź do trzech sekund, zero zmian planu bez przycisku i komplet dotychczasowych testów zdrowia.

## Źródła

- Raport Bielik v3 Small: https://arxiv.org/abs/2505.02550
- Bielik 4.5B w Ollamie, rozmiary plików: https://ollama.com/SpeakLeash/bielik-4.5b-v3.0-instruct
- Cennik Claude API: https://platform.claude.com/docs/en/about-claude/pricing
