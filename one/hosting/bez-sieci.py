"""Uruchamia polecenie w przestrzeni bez sieci zewnętrznej: działa wyłącznie 127.0.0.1.
Użycie: unshare -rn python3 one/hosting/bez-sieci.py <polecenie> ...
To mocniejszy dowód niż filtr ruchu: jądro nie ma dokąd wysłać pakietu, niezależnie od programu."""
import errno, fcntl, os, socket, struct, sys

s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
fcntl.ioctl(s, 0x8914, struct.pack('16sh', b'lo', 0x1 | 0x40))  # SIOCSIFFLAGS: IFF_UP | IFF_RUNNING
if [n for _, n in socket.if_nameindex()] != ['lo']:
    sys.exit('To nie jest przestrzeń bez sieci. Użyj unshare -rn.')
for adres, rodzina in (('192.0.2.1', socket.AF_INET), ('2001:db8::1', socket.AF_INET6)):
    try:
        socket.socket(rodzina, socket.SOCK_STREAM).connect((adres, 443))
        sys.exit('Połączenie na zewnątrz jest możliwe.')
    except OSError as e:
        if e.errno not in (errno.ENETUNREACH, errno.EADDRNOTAVAIL, errno.EAFNOSUPPORT):
            raise
print('Sieć zewnętrzna: niedostępna', flush=True)
os.execvp(sys.argv[1], sys.argv[1:])
