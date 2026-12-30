#!/bin/bash
# Tylko nowy wydzielony host, konsola dostawcy i zamknięte 443 w sieci dostawcy.
set -euo pipefail
[[ $EUID == 0 && $# -ge 3 && $# -le 5 && ! -e /etc/wireguard/wg0.conf ]]
admin=$1; shift
python3 -c 'import ipaddress,sys; ipaddress.IPv4Address(sys.argv[1])' "$admin"
for peer in "$@"; do [[ $peer =~ ^[A-Za-z0-9+/]{43}=$ ]]; done
[[ $(printf '%s\n' "$@" | sort -u | wc -l) == $# ]]
apt-get update
apt-get install -y wireguard-tools ufw dnsmasq-base
# Brak odziedziczonych reguł otwierających 443, 8291 itp.
[[ $(LC_ALL=C ufw status) == "Status: inactive" ]]
[[ $(LC_ALL=C ufw show added | grep -c '^ufw ' || :) == 0 ]]
grep -q '^IPV6=yes' /etc/default/ufw
ufw default deny incoming
ufw default deny routed
ufw allow from "$admin" to any port 22 proto tcp
ufw allow 80/tcp
ufw allow 51820/udp
for spec in 443/tcp 53/udp 53/tcp; do
  ufw allow in on wg0 from 10.77.0.0/29 to 10.77.0.1 port "${spec%/*}" proto "${spec#*/}"
done
ufw --force enable
umask 077
install -d -m700 /etc/wireguard
{
  printf '[Interface]\nAddress = 10.77.0.1/29\nListenPort = 51820\nPrivateKey = '
  wg genkey
  n=2
  for peer in "$@"; do
    printf '\n[Peer]\nPublicKey = %s\nAllowedIPs = 10.77.0.%d/32\n' "$peer" "$n"
    n=$((n+1))
  done
} > /etc/wireguard/wg0.conf
umask 022
cat >/etc/systemd/system/ruszamy-dns.service <<'UNIT'
[Unit]
Requires=wg-quick@wg0.service
After=wg-quick@wg0.service
[Service]
ExecStart=/usr/sbin/dnsmasq -k -C /dev/null --bind-dynamic --listen-address=10.77.0.1 --host-record=one.ruszamy.fun,apk.ruszamy.fun,10.77.0.1 --local=/one.ruszamy.fun/ --local=/apk.ruszamy.fun/
Restart=on-failure
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now wg-quick@wg0 ruszamy-dns
wg show wg0 public-key
