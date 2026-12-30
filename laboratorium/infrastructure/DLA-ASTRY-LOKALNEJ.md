# Odbiór fizyczny • obecnie NOT TESTED

Wyniki zapisać osobno dla każdego SHA i urządzenia. Wystarczą model, wersja systemu i przeglądarki, kod APK, czas, oczekiwany/rzeczywisty rezultat i PASS/BLOCK/INCOMPLETE/NOT TESTED. Nie kopiować kodów, linków zaproszeń, danych zdrowotnych, zrzutów powiadomień ani tras.

- [ ] Windows i Galaxy M12. Sprawdzić automatyczny czas, wolne miejsce, blokadę ekranu i wersję Androida ≥9. Każde urządzenie tworzy własny klucz WireGuard. Do administratora przekazać tylko publiczną część.
- [ ] Przy wyłączonym VPN z Wi-Fi i LTE brak HTTPS do obu usług. Włączyć tunel, sprawdzić DNS i certyfikaty. Na Windows użyć Resolve-DnsName one.ruszamy.fun i Test-NetConnection one.ruszamy.fun -Port 443. Obie nazwy mają wskazać 10.77.0.1. Na Androidzie nie akceptować ostrzeżeń certyfikatu.
- [ ] Dwa konta próbne w osobnych profilach. Zrealizować każde zaproszenie tylko raz. Sprawdzić, czy prywatny fikcyjny wpis jednej osoby pozostaje niewidoczny dla drugiej. Wycofać zgodę i wylogować się, sprawdzić ekran po powrocie i przełączeniu użytkownika.
- [ ] Otworzyć One w Chrome i zainstalować PWA. Zrobić syntetyczny wpis. Odłączyć internet, sprawdzić stronę awaryjną i brak fałszywego potwierdzenia. Wznowić sieć i VPN, sprawdzić liczbę zapisów. Po zmianie SHA dokończyć szkic przed użyciem banera odświeżenia. Sprawdzić także powrót do poprzedniego wydania.
- [ ] Otworzyć prywatną stronę APK, porównać metadane. Na zaufanym stanowisku Get-FileHash -Algorithm SHA256 i apksigner verify --print-certs dla tego samego pliku. Zainstalować zgodnie z instrukcją na stronie. Po aktualizacji sprawdzić dane i cofnąć uprawnienie nieznanych źródeł. Bez konta GitHub, USB i wyłączania Play Protect.
- [ ] Przy dopuszczeniu Native Run sprawdzić parowanie syntetyczne, ponowienie po zerwaniu sieci i cofnięcie dostępu. Bez rejestrowania rzeczywistego GPS w TEST. Fizyczny restart hosta i przywrócenie po awarii prowadzi administrator podczas osobnego okna.

Każdy przeciek między kontami, konflikt podpisu, utrata lub podwójny zapis, publiczny dostęp bądź brak możliwości odtworzenia oznacza BLOCK. Zatrzymać próbę i zachować tylko zanonimizowany opis.
