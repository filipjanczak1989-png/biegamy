# ZERO GHOST VOICE • BEFORE na Alive III

**NO GO dla Haiku na Windows i M12.** Odbiór IV czeka na publikację Klaudiusza Cloud III. Stan gałęzi claude-cloud/your-running-companion podczas badania to ONE BUTTON III, `5a907db40aaf6aa55e4ce9df214033a46cc40292`. Użyto rzeczywistego build.mjs oraz interfejsu Alive III z `04dd0d0da9e1b816de9efa429c4b6c8e04c95b7b`. [Poprzedni raport](../check146/iv/iii/README.md) zamrożony na `9116ad77863dbddd9fc3d341391e49d2e9fd5729`. Bez ingerencji w kod demonstratora.

[17 scenariuszy](before.jsonl), 12 spełniło kryteria, 5 nie. To osobna macierz. Nie zastępuje testów czytnika i modelu. Linux, Node 24.12.0, Chromium 156.0.8078.79, serwer na loopback z tymczasową bazą. Rzeczywiste moduły widoku, portretu, pokoju, sterownika i lokalnego symulatora. Atrapy mikrofonu i TTS, zdarzenia onresult, opóźnienie zwrotu gotowego JSON w fetch. Bez klucza, zewnętrznych usług, nagrań, sprzętu i egzaminu osobowości. Tryb lokalny nie ma aktywnego zdalnego czytnika. Ocenę ograniczono do obserwowanych etapów.

| Zakres | Obserwacja |
|---|---|
| Mikrofon | PASS dla spóźnionego available po STOP online i offline. W obu przypadkach zero startów. FAIL po cofnięciu zgody w długiej próbie. |
| Synteza | STOP, odłączenie i świadome przerwanie sprawne. Po odłączeniu i późnym start starego lektora flaga mimiki wróciła mimo ciszy, face=true. To nie jest dowód słyszalnego dźwięku. |
| Zmiana profilu | Opcja ukryta w trakcie nasłuchu. Wymuszone zdarzenie change wywołało interrupt:kasia przed state:filip. Nowy profil bez starej odpowiedzi. Samo wysłanie żądania przed przeładowaniem nie potwierdza jego obsłużenia. |
| Cofnięcie zgody | Opcja ukryta w aktywnej rozmowie. Po wymuszonym change i potwierdzonym revoke nadal jeden aktywny odbiornik i stan przetwarzam po 950 ms. Checkbox dotyczy przekazywania tekstu. Nie stwierdzono transmisji prywatnego audio. |
| Utrata sieci | Po samym odcięciu transportu pozostaje nasłuch. To niespełniony warunek dla przyszłego Haiku, lokalny symulator może działać bez internetu. Z dodatkowym STOP mikrofon milknie, brak potwierdzenia jest jawny. |
| STOP | Przycisk i syntetyczna komenda głosowa przerywają lokalną sesję. Brak potwierdzenia zakończenia treningu prawidłowy dla demonstratora. |
| Spóźniona odpowiedź | Po STOP, zmianie konta, przerwaniu i cofnięciu zgody nie zaobserwowano odczytania gotowej odpowiedzi. Osobno pojawia się komunikat limitu czasu. |
| Ochrona | Po przytrzymaniu odpowiedzi alarmowej i STOP stan ochrony pozostaje aktywny. Późny sygnał drugiego czytnika i limit serwera IV oczekują na osobny odbiór. |

## ZG-01 • blokada próby z modelem

[Pomiar po 21,3 s](revoke.jsonl). Włączyć symulator. Rozpocząć rozmowę, wysłać syntetyczne zdarzenie rozpoznania, zatrzymać dostarczenie odpowiedzi po jej odebraniu przez przeglądarkę. Wycofać zgodę przez zdarzenie pola, zaczekać na potwierdzenie revoke, oddać wynik i odczekać ponad limit 20 s. Sprawdzić również stan po ostatniej frazie i 1,2 s ciszy. Wymagane zero późniejszych wypowiedzi i zero wznowień mikrofonu aż do świadomego startu. Sygnały ochronne mają pierwszeństwo.

W pomiarze po 21,3 s wykryto lokalny komunikat limitu. Po zakończeniu obu fraz liczba startów wzrosła z 2 do 3, mic=1 i stan slucham bez działania osoby.

Krótszy pomiar po 950 ms nie wykrywa ponownego otwarcia. W view.mjs wycofanie wywołuje clearTurn i revoke. W sterownik.mjs gałąź stale wraca przed odwołaniem zegara odpowiedzi. Oddzielić lokalny komunikat limitu czasu od treści zwróconej przez symulator.

## Powtórzenie

W pełnym klonie w katalogu zero-ghost z oboma SHA. Potrzebne Node 24, Python z Playwright, Chromium pod BM_CHROMIUM. Kod 1 wymaga odczytu poszczególnych wierszy. ok=null oznacza brak pomiaru. posts to próby wysłania, seen oznacza odpowiedzi odebrane w bieżącym dokumencie. Przeładowanie zeruje seen. profile-access i consent-access oceniają dostępność kontrolek osobno od technicznego wywołania zdarzeń.

```sh
python3 baseline.py > /tmp/zero-before.jsonl
OBSERVE_MS=21300 python3 baseline.py delay-revoke > /tmp/zero-revoke.jsonl
```

Dla IV użyć nowego rzeczywistego pakietu i osobnych logów. Skrypt baseline.py jest przypięty wyłącznie do III. Dostosować selektory i instrumentację QA do opublikowanej wersji, bez modyfikacji aplikacji. [Bramki Windows oraz Samsung M12](GO.md).

ASTRA CLOUD III — VOICE, MOBILE & RELIABILITY
