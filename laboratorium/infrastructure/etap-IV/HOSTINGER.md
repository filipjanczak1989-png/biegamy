# Hostinger • dopiero po zgodzie na DNS

Zachowujemy prywatny TEST z etapu III. Nie wskazuj publicznego IP Maszyny3 i nie zmieniaj serwerów nazw, rekordów domeny głównej, poczty, wyników ani radia.

1. W [hPanel](https://hpanel.hostinger.com/) wybierz **Domains → DNS → ruszamy.fun → DNS records**. W części paneli jest to **DNS / Nameservers**. Sprawdź, czy DNS rzeczywiście obsługuje Hostinger. Gdy strefa jest gdzie indziej, przerwij. Wyeksportuj strefę do prywatnego katalogu operatora.
2. Odszukaj one, apk, wildcard *, CAA oraz obecne wpisy _acme-challenge. Nie nadpisuj istniejących usług. Jeżeli wildcard kieruje te nazwy do publicznego adresu, wstrzymaj publikację do rozwiązania konfliktu. Nie wybieraj Quick setup ani tworzenia publicznej witryny.
3. Na niezależnym kontrolerze certyfikatów rozpocznij dwa osobne zamówienia ACME DNS-01. Gdy klient poda wartości, wybierz Add record i dla każdego ustaw Type **TXT**, Name z tabeli, Value dokładnie z danego wyzwania oraz TTL 300 s lub najniższy dozwolony. Sprawdź podgląd pełnej nazwy przed zapisem. Nie wstawiaj klucza TLS do DNS.

| Name w publicznej strefie | Value |
|---|---|
| _acme-challenge.one | bieżąca wartość TXT klienta dla one.ruszamy.fun |
| _acme-challenge.apk | bieżąca wartość TXT klienta dla apk.ruszamy.fun |

4. Sprawdź TXT na każdym autorytatywnym NS, np. `dig @NAZWA_NS TXT _acme-challenge.one.ruszamy.fun +short`. Powtórz dla apk. Dopiero po zgodności kontynuuj ACME. Po wydaniu usuń wyłącznie własne wartości wyzwań. Ustaw automatyczne odnowienie na kontrolerze, alarm 30 i 14 dni przed końcem i test odnowienia. Ręczne dodanie TXT samo nie odnawia certyfikatu. Przy braku bezpiecznej automatyzacji wyznacz operatora odnowień przed GO. Bez tokenu DNS na M3.
5. Umieść łańcuchy PEM i odpowiadające im klucze wyłącznie w root-web/etc/tls jako one.pem, one.key, apk.pem, apk.key. Właściciel root, grupa m3one-web, tryb 0640. Przy odnowieniu zweryfikuj SAN i pary, podmień atomowo oraz zrestartuj wyłącznie m3one-web. Publiczne certyfikaty ujawniają nazwy w Certificate Transparency.
6. **Wyłącznie w prywatnym resolverze VPN** dodaj dwie dokładne odpowiedzi A z szablony/dns.private. Obie nazwy → 10.77.0.1, TTL 60. Nie przejmuj reszty strefy. Bez publicznego A, AAAA i CNAME dla tych nazw. Na telefonie sprawdź, czy Private DNS lub DoH nie pomija resolvera VPN.
7. Po wdrożeniu w VPN zweryfikuj HTTPS bez pomijania kontroli TLS na obu adresach. Poza VPN obie strony mają być nieosiągalne. Publiczne zapytania A/AAAA nie mogą zwracać adresów. W razie błędu cofnij tylko nowe wpisy TEST, zachowaj resztę strefy.

[Instrukcja Hostinger](https://www.hostinger.com/support/1583249-how-to-manage-dns-records-at-hostinger/) · [DNS-01](https://letsencrypt.org/docs/challenge-types/#dns-01-challenge)
