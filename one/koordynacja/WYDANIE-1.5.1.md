# 1.5.1 (sekwencja 31): bieg z telefonu, Dostawa B, część pierwsza

Następca 1.5.0. Budowa danych bez zmian, powrót kodu możliwy w obie strony.

| Co | Źródło | Uwagi integratora |
|---|---|---|
| Bieg z aplikacji „BiegaMy Bieg” na prywatny serwer | Klaudiusz I | droga bez ciasteczek i bez nagłówka Origin, tylko `/v1/bieg-z-telefonu`, tylko z tożsamością Tailscale i kluczem połączonego telefonu. Idzie podsumowanie, trasa zostaje w telefonie |
| „Zacznij bieg” na ekranie Dzisiaj | Klaudiusz I | tylko na Androidzie i tylko po połączeniu telefonu. Gdy aplikacji nie ma, otwiera się instrukcja |
| Ekran Dzisiaj, karta biegu, okno Wiesława | Astra II, `astra-cloud-ii/phone-first` `d67f789a` | „Regeneracja · sen i tętno” jest ukryta na prywatnym serwerze: bez zegarka prowadziła donikąd. „Jak rozpocząć bieg?” znika po połączeniu telefonu |
| Analiza zauważa poprawiony dystans | uwaga Cloud III | `rewizja` w dzienniku rośnie tylko przy zmianie rodzaju. Panel liczy teraz wersję z treści wpisu |

Aplikacja na telefon: Native Run 0.6-lab, gałąź `codex/native-run-next`. Wymaga 1.5.1 albo nowszego.
