# Prywatny TEST

Telefon lub komputer → WireGuard → prywatny DNS → Caddy HTTPS → gospodarz TEST na loopback → pięć baz SQLite na lokalnym wolumenie. Caddy obsługuje także odrębny origin APK z katalogu tylko do odczytu. Przeglądarka i serwer korzystają z odrębnego Auth TEST. Kopie idą po SSH do drugiej lokalizacji, świadek usunięć przez HTTPS do trzeciej.

**Wariant podstawowy, warunkowy.** Oddzielny A1 Frankfurt 2 OCPU / 12 GB / 50 GB tylko po potwierdzeniu ceny i limitów. Maszyna wyników poza zakresem. Dziś planistycznie liczymy zero wolnych pełnych A1 na Free.

**Awaryjnie bez czynszu.** Dedykowany istniejący komputer x86-64 lub ARM64 z Debianem 12/13 lub Ubuntu 24.04, 2 rdzenie, 4 GB RAM i 50 GB. Potrzebuje stabilnego łącza, publicznego IPv4, przekierowania 80 TCP i 51820 UDP, działającego powrotu po zaniku prądu oraz oddzielnego miejsca kopii. Przy CGNAT albo braku uprawnień do routera pozostaje laboratorium lokalne lub późniejszy VPS za zgodą. Bez instalatora serwera na codziennym Windowsie. Energia i odnowienie domeny są oddzielnymi kosztami.

Systemd wykorzystuje istniejące jednostki One, powiadomienia o rozruchu, kontrolę usług, atomowe przełączenie symlinku i konta Unix. Unikamy drugiego mechanizmu migracji i portów publikowanych poza UFW. Jedna instancja pisząca. PostgreSQL rozważyć po pomiarze blokad zapisów, wymogu wielu węzłów lub przekroczeniu okna kopii. Zmiana wymaga projektu spójności pięciu baz i rejestru usunięć.

Dostępność ogranicza jeden host. Prywatny TEST może mieć przerwy. Dla realnych sportowców potrzebne będą niezależny odbiór, ochrona danych, alerty poza hostem i sprawdzony plan awarii. Nie łączyć starego BiegaMy z nowymi bazami.
