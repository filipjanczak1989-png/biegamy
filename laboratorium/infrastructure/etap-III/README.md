# Maszyna3 • One TEST | 30.12.2026

**GO na audyt. NO GO na instalację do sprawdzenia warunków poniżej i osobnej decyzji Filipa.** Zapas CPU, RAM i miejsca wygląda obiecująco. Średnia CPU 0,35–0,45%, widoczna maksymalna średnia 1,3%, RAM 8,2% i load 0,10 nie mówią, co dzieje się z I/O w czasie kopii lub finiszu. Dodatkowy przydział A1 i Micro w sprawdzonym zakresie wynosi zero.

## Filip

1. Przekaż Astrze Lokalnej ten pakiet i nazwę istniejącego profilu SSH Maszyny3. Klucz zostaje na jej komputerze. Nie udostępniaj raportu surowego.
2. Udostępnij do lokalnego porównania monitoring 7 dni obejmujący szczyt wyników, radio i kopię. Potwierdź dostępne bez dopłat VPN, magazyn kopii, niezależnego świadka usunięć i Auth TEST. Nie zmieniaj planu Oracle ani Supabase.
3. Odbierz tylko podsumowanie kwalifikatora i listę braków. Wyniki i radio mają pierwszeństwo. Wynik GO techniczne wymaga jeszcze Twojej jawnej zgody na konkretne okno zmian.

## Astra Lokalna • teraz tylko odczyt

Na zaufanym komputerze z powłoką POSIX, OpenSSH i Pythonem 3.9+ otwórz rozpakowany katalog. Użyj zwykłego, istniejącego konta z wcześniej potwierdzonym kluczem hosta i dostępem bez pytania o hasło. Zastąp `maszyna3` własnym aliasem. Wymagany Linux z /usr/bin/python3 i nice na serwerze. Uruchom po sprawdzeniu sum.

```sh
sha256sum -c SHA256SUMS || exit 1
umask 077
D=$(mktemp -d)
printf 'Prywatny katalog lokalny %s\n' "$D"
sh ssh-audyt.sh maszyna3 > "$D/raport.json" &&
cp ocena.json "$D/ocena.json" &&
python3 -I -B kwalifikacja.py "$D/raport.json" "$D/ocena.json"
```

Skrypt płynie przez stdin bez instalacji, sudo, zapisu pliku na hoście, kontaktu z Docker API, skanowania sieci, żądań do aplikacji i testów obciążenia. Zwykła sesja SSH może pozostawić systemowy ślad logowania. Nie wyłączaj weryfikacji hosta. Brak uwierzytelnienia lub pusty raport oznacza STOP. Pierwsze NO GO jest oczekiwane. Raport zostaje w lokalnym katalogu tymczasowym poza Git.

1. Przejrzyj lokalny JSON. `mem_KiB`, `filesystems` i `short_sample` opisują stan teraz. `listeners` pokazuje protokół, zakres adresu, port i dostępne nazwy procesów. Przypisz działające usługi, proxy i Docker do wyników/radia. Ustal faktyczne ścieżki danych, rezerwacje portów i konta z dokumentacji operatora. Brak właściciela gniazda lub niewidoczny kontener wymaga potwierdzenia. Nie dodawaj konta do grupy docker.
2. Porównaj `timers`, `system_cron_times`, `cron_entries`, `backup_hints` z prywatnymi harmonogramami, zadaniami poza hostem i ostatnimi udanymi odtworzeniami. Kontrola widzi proste czasy crona systemowego, nie czyta crontabów użytkowników, plików proxy, kluczy ani treści kopii. Same nazwy zadań nie dowodzą sukcesu.
3. `history` czyta do 7 zakończonych dni z dostępnych plików sysstat do 16 MiB. Null oznacza brak odczytu. Nie instaluj agentów. Sprawdź lukę między próbkami i uzupełnij dane z istniejącego monitoringu. W lokalnym ocena.json wpisz dokładny `utc` z raportu jako `raport_utc`, liczbę pełnych dni, minimum MemAvailable w GiB oraz p95 CPU, iowait i sieci w procentach. Konserwatywnie użyj największego dziennego p95. Sieć odnieś do przepustowości maszyny. Średnia ani „mały ruch” nie wystarczą.
4. Wartości logiczne ustaw na `true` wyłącznie po potwierdzeniu odpowiednich punktów z [karty technicznej](ONE.md). Przy braku dowodu zostaw null. Powtórz ostatnie polecenie z bloku. Kod 1 oznacza NO GO, kod 0 kwalifikację do decyzji. Raport starszy niż 24 h odśwież. Nie wysyłaj plików z katalogu prywatnego ani zawartości dzienników.

**Progi lokalne** obejmują 2 CPU ARM64, systemd ≥252, cgroup v2, min. 5 GiB MemAvailable, CPU p95 ≤40%, iowait p95 <5%, sieć p95 <60%, brak OOM i aktywnego swapowania. Na lokalnym /srv po zarezerwowaniu 12 GiB i 100 tys. inodów musi pozostać ≥25% obu oraz ≥5 GiB wolnego miejsca. Są to założenia ochronne do sprawdzenia na kopii. Jeśli pakiet z retencją się nie zmieści, potrzebna jest ponowna kwalifikacja.

### Oracle

[Always Free Resources, Idle Compute Instances](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm#compute__idleinstances), sprawdzone 30.12.2026. Oracle może odzyskać A1, gdy w ciągu 7 dni jednocześnie CPU p95 <20%, wykorzystanie sieci <20% i RAM <20%. **Ryzyko jest realne**. Dane panelu nie rozstrzygają wszystkich trzech warunków. [FAQ Oracle](https://www.oracle.com/cloud/free/faq/) oddzielnie wymienia możliwość uznania konta za porzucone po co najmniej 30 dniach bezczynności. Sprawdzać komunikaty OCI i pocztę właściciela. Nie generować sztucznego obciążenia. One nie gwarantuje zachowania VM. Przed GO potwierdzić niezależne kopie i kolejność odzyskania na innym sprzęcie — wyniki, radio, na końcu TEST.
