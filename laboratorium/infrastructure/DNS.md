# DNS, VPN i odnowienie TLS

Zmiany dopiero po osobnej zgodzie. W Hostingerze sprawdzić, gdzie faktycznie są autorytatywne NS. Zachować eksport strefy i dotychczasowe TTL. Bez zmiany delegacji, poczty, apexu i biegamy.run.

|Nazwa|Publicznie po zgodzie|W tunelu|
|---|---|---|
|one.ruszamy.fun|A na IPv4 dedykowanego hosta, TTL 300|10.77.0.1, PWA i /v1|
|apk.ruszamy.fun|A na ten sam IPv4, TTL 300|10.77.0.1, odseparowany od service workera One|
|ruszamy.fun|zostawić bieżący stan|laboratorium później|
|api, coach, studio, world|bez wpisów|funkcje wewnątrz One, World osobno po pomiarach|

Bez wildcarda i AAAA. Sprawdzić kolizje CNAME, CAA, DNSSEC i proxy CDN. Caddy sam uzyskuje i odnawia certyfikaty. Potrzebuje publicznego TCP 80 dla HTTP-01, wyjścia 443 do ACME i trwałego /var/lib/caddy. Port 443 publicznie zamknięty, walidacja TLS-ALPN z Internetu nie zadziała. Sprawdzić dziennik uzyskania certyfikatów HTTP-01, nie otwierać 443 na świat. Nazwy pojawią się w publicznych rejestrach certyfikatów.

UFW i zapora dostawcy mają działać równocześnie. Z internetu tylko UDP 51820 i TCP 80 oraz SSH z administracyjnego IPv4 /32. W OCI sprawdzić sumę wszystkich NSG i security lists, również IPv6 i reguły obrazu. Zachować wymagane reguły usług platformy. Zapasowa konsola przed włączeniem zapory.

W tunelu DNS na 10.77.0.1 odpowiada lokalnie dla obu nazw i korzysta z resolvera systemowego dla innych. Uzgodnić ten wpływ na prywatność z testerami. Poza DNS przez VPN idzie tylko ruch do 10.77.0.1. Sprawdzić brak kolizji z LAN, prywatny DNS Androida oraz DoH przeglądarki. Jeśli zwracają publiczny IP, skonfigurować resolver dla TEST. Nie wyłączać weryfikacji TLS.

Odbiór z urządzenia poza VPN ma wykazać brak połączenia HTTPS. W VPN obie nazwy mają odpowiedzieć na 10.77.0.1 z prawidłowym certyfikatem. Po stabilizacji można zwiększyć TTL. Wycofanie przez zamknięcie UDP 51820 i TCP 80, zatrzymanie Caddy i przywrócenie tylko zmienionych rekordów z eksportu. Zachować dostęp administracyjny.
