"""Rozmowa z programem w prawdziwym terminalu: python3 rozmowa.py <kroki.json> <program> [argumenty]
Potrzebna tylko próbie instalatora. Krok to {"gdy": wzorzec, "odpowiedz": tekst}, opcjonalnie {"kopiuj": [skad, dokad]} przed odpowiedzią.
{klucz:-8} w odpowiedzi to ostatnie znaki klucza AGE-SECRET-KEY pokazanego wcześniej na ekranie. Całość rozmowy trafia na wyjście."""
import json, os, pty, re, select, shutil, signal, sys, time

kroki = json.load(open(sys.argv[1], encoding='utf8'))
pid, fd = pty.fork()
if pid == 0:
    os.execvp(sys.argv[2], sys.argv[2:])
ekran, od, kres = '', 0, time.time() + 240
while True:
    if time.time() > kres:
        os.kill(pid, signal.SIGKILL)
        sys.exit('Limit czasu rozmowy\n' + ekran)
    if select.select([fd], [], [], 0.2)[0]:
        try:
            dane = os.read(fd, 65536)
        except OSError:
            break
        if not dane:
            break
        ekran += dane.decode('utf8', 'replace')
    if kroki and (m := re.search(kroki[0]['gdy'], ekran[od:])):
        k, od = kroki.pop(0), od + m.end()
        if 'kopiuj' in k:
            with open(k['kopiuj'][0], 'rb') as z, open(k['kopiuj'][1], 'ab') as do:
                shutil.copyfileobj(z, do)
        o = k['odpowiedz']
        if '{klucz:-8}' in o:
            o = o.replace('{klucz:-8}', re.findall(r'AGE-SECRET-KEY-[A-Z0-9]+', ekran)[-1][-8:])
        os.write(fd, (o + '\n').encode())
_, stan = os.waitpid(pid, 0)
sys.stdout.write(ekran.replace('\r\n', '\n'))
if kroki:
    sys.exit('Nie padło pytanie: ' + kroki[0]['gdy'])
sys.exit(os.waitstatus_to_exitcode(stan))
