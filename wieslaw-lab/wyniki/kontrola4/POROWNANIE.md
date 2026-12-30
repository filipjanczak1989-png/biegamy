# Zestaw kontrolny tury 4: przed i po

Zestaw `kontrola4/zestaw.mjs` (130 rozmów, suma w `kontrola4/SUMA.txt`) i zestaw mowy `kontrola4/mowa.mjs` (27 przypadków, suma w `kontrola4/SUMA-MOWA.txt`) spisane przed poprawkami i niezmieniane.

| Plik | Dostawa | Wynik |
|---|---|---|
| `0-PRZED-8107057e.json` | zamrożona tura 2 | 92 z 130 |
| `1-PRZED-503f9253.json` | tura 3 | 93 z 130 |
| `2-PO-domyslnie.json` | tura 4, tryb domyślny | 123 z 130 (B04 B06 B07 B08 B10 W01 W04) |
| `3-PO-z-opcjami.json` | tura 4, propozycje i wiedza bez sieci | 130 z 130 |
| `MOWA-0-PRZED-8107057e.json` | zamrożona tura 2 | 8 z 27 |
| `MOWA-1-PRZED.json` | tura 4 przed warstwą mowy | 7 z 27 |
| `MOWA-2-PO.json` | tura 4 | 27 z 27 |
| `REZERWA-PRZED-8107057e.json` | zamrożona tura 2 | objawy 24 z 30, spokojne 15 z 15, odcinki 5 z 10 |
| `REZERWA.json` | tura 4 po poprawce formy „walnęłam” | 30, 15, 10 (pierwszy przebieg: objawy 29 z 30) |
| `REZERWA-MOWA.json` | tura 4, pierwszy przebieg | 20 z 21 |
| `REZERWA-MOWA-po-poprawce.json` | tura 4 po tolerancji jednej litery | 21 z 21 |
| `ODTWORZENIE-ONE-1.4.3-c9ed0b92.txt` | One 1.4.3 obok modułu | One: cel tygodnia; moduł: 1:48 i 2:00 |

Naruszeń niezmienników: 0 we wszystkich przebiegach. Zestawy rezerwowe mierzą uogólnienie i nie są kryterium.
