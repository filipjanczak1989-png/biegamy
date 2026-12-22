"""Uruchamia polecenie tak ciasno, jak zrobi to plik usługi systemd: bez uprawnień, z tym samym filtrem wywołań systemowych,
z całym systemem tylko do odczytu i zapisem wyłącznie we wskazanych katalogach. Filtr czyta wprost z pliku usługi.
Potrzebuje systemd-analyze i python3-seccomp. Nie zastępuje próby na prawdziwym systemd.
  python3 piaskownica.py <plik usługi> <konto albo -> <katalogi do zapisu po przecinku> -- <polecenie> [argumenty]"""
import ctypes, errno, os, pwd, subprocess, sys
import seccomp

def zbior(nazwa, widziane):
    if nazwa in widziane:
        return set()
    widziane.add(nazwa)
    t = subprocess.run(['systemd-analyze', '--no-pager', 'syscall-filter', nazwa], capture_output=True, text=True, env={**os.environ, 'SYSTEMD_COLORS': '0'}).stdout
    wynik = set()
    for w in (l.strip().replace('\x1b[0m', '') for l in t.split('\n')[1:]):
        if w and not w.startswith('#'):
            wynik |= zbior(w, widziane) if w.startswith('@') else {w}
    return wynik

def z_uslugi(plik):
    dozwolone, wiersze = set(), [l.strip().split('=', 1) for l in open(plik, encoding='utf8') if '=' in l and l[0] not in '#;[']
    for wartosc in (v for k, v in wiersze if k == 'SystemCallFilter'):
        for nazwa in wartosc.lstrip('~').split():
            lista = zbior(nazwa, set()) if nazwa.startswith('@') else {nazwa}
            dozwolone = dozwolone - lista if wartosc.startswith('~') else dozwolone | lista
    assert len(dozwolone) > 200, 'pusty filtr'
    assert ['CapabilityBoundingSet', ''] in wiersze and ['ProtectSystem', 'strict'] in wiersze and ['NoNewPrivileges', 'yes'] in wiersze, 'usługa bez podstawowych zabezpieczeń'
    return dozwolone

plik, konto, zapis = sys.argv[1:4]
polecenie = sys.argv[sys.argv.index('--') + 1:]
dozwolone, zapis = z_uslugi(plik), [os.path.realpath(k) for k in zapis.split(',')]
libc = ctypes.CDLL(None, use_errno=True)
def wolaj(*a):
    if libc.mount(*[x.encode() if isinstance(x, str) else x for x in a]):
        raise OSError(ctypes.get_errno(), 'mount ' + str(a))
RDONLY, REMOUNT, BIND, REC, PRIVATE = 1, 32, 4096, 16384, 1 << 18
if libc.unshare(0x20000):
    raise OSError(ctypes.get_errno(), 'unshare')
wolaj('none', '/', None, REC | PRIVATE, None)
for k in zapis:
    wolaj(k, k, None, BIND | REC, None)
for punkt in [l.split()[1].encode().decode('unicode_escape') for l in open('/proc/self/mounts')]:
    if punkt not in zapis and not punkt.startswith(('/proc', '/sys', '/dev')):
        try:
            wolaj('none', punkt, None, REMOUNT | BIND | RDONLY, None)
        except OSError as e:
            if e.errno not in (errno.EINVAL, errno.ENOENT, errno.EPERM):
                raise
wolaj('tmpfs', '/tmp', 'tmpfs', 0, None)
try:
    open('/etc/proba-zapisu', 'w')
    sys.exit('system nie jest tylko do odczytu')
except OSError as e:
    assert e.errno == errno.EROFS, e
for u in range(64):
    libc.prctl(24, u, 0, 0, 0)
if konto != '-':
    p = pwd.getpwnam(konto)
    os.setgroups([])
    os.setresgid(p.pw_gid, p.pw_gid, p.pw_gid)
    os.setresuid(p.pw_uid, p.pw_uid, p.pw_uid)
os.umask(0o077)
libc.prctl(38, 1, 0, 0, 0)
f = seccomp.SyscallFilter(seccomp.ERRNO(errno.EPERM))
for nazwa in sorted(dozwolone):
    try:
        f.add_rule(seccomp.ALLOW, nazwa)
    except RuntimeError:
        pass
f.load()
os.execvp(polecenie[0], polecenie)
