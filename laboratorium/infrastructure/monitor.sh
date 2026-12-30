#!/bin/bash
# Z komputera kontrolnego w VPN. Kod różny od zera oznacza konieczność interwencji.
set -euo pipefail
for host in one.ruszamy.fun apk.ruszamy.fun; do
  ip=$(getent ahostsv4 "$host" | awk 'NR==1 {print $1}')
  [[ $ip == 10.77.0.1 ]] || { echo "DNS TEST: $host" >&2; exit 1; }
  timeout 12 openssl s_client -connect "$ip:443" -servername "$host" -verify_hostname "$host" -verify_return_error </dev/null 2>/dev/null |
    openssl x509 -noout -checkend 1209600
done
curl -fsS --noproxy '*' --max-time 10 https://one.ruszamy.fun/zdrowie | python3 -c 'import json,sys; sys.exit(json.load(sys.stdin).get("stan")!="ok")'
curl -fsS --noproxy '*' --max-time 10 https://apk.ruszamy.fun/ | grep -q 'BiegaMy Native Run'
echo 'PASS HTTPS, certyfikaty, One i strona APK'
