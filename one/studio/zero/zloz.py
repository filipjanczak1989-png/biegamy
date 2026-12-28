"""Złóż kopię odbiorową w NOWYM katalogu. Wymaga git, przygotowanych składników One i Node 24."""
from pathlib import Path
import subprocess, sys, json, hashlib, re
host='11157da3fc9e6dd20bfc6afa01a7be9819612850'
repo=Path(__file__).resolve().parents[3]
cel=Path(sys.argv[1]).resolve()
def git(*args):
    return subprocess.check_output(['git',*args],cwd=repo)
def zapisz(f,b):
    f.parent.mkdir(parents=True,exist_ok=True)
    f.write_bytes(b)

git('cat-file','-e',host+'^{commit}')
subprocess.run(['node','one/przygotuj.mjs'],cwd=repo,check=True)
cel.mkdir()
# Tylko zależności wykonawcze istniejącego Centrum.
kolejka=['one/delivery/'+n for n in ('nominacja.json','centrum.mjs','index.html','app.js','styl.css','sygnal.mjs','BiegaMy Centrum.vbs')]
kolejka+=['one/pwa/odbior/live-trasa.png','icon-192.png']
while kolejka:
    f=kolejka.pop()
    p=cel/f
    if p.exists():continue
    b=git('show',host+':'+f)
    zapisz(p,b)
    if f.endswith('.mjs'):
        for nazwa in re.findall(r"""^import .*?from\s*['"](\.[^'"]+)['"]""",b.decode(),re.M):
            if '/' in nazwa[2:] and nazwa!='../pwa/serwer.mjs':continue
            kolejka.append((p.parent/nazwa).resolve().relative_to(cel).as_posix())
subprocess.run(['git','apply',str(Path(__file__).with_name('centrum.patch'))],cwd=cel,check=True)
k=cel/'one/delivery/odbior'
for f,h in json.loads((repo/'one/wersje.json').read_text()).items():
    if not f.startswith(('world/','next-lokalny/','one/studio/')):continue
    sc=f if f.startswith('one/') else 'one/'+f
    b=(repo/sc).read_bytes().replace(b'\r',b'')
    if hashlib.sha256(b).hexdigest()!=h:raise ValueError(sc)
    zapisz(k/sc,b)
for f in ['one/skladniki.mjs','one/wersje.json','one/czeslaw/tozsamosc.mjs','one/convergence/imie.mjs','one/world/node_modules/three/LICENSE']:
    zapisz(k/f,(repo/f).read_bytes())
for n in ('rytm.mjs','ekran.mjs','radio.mjs','zrodla.mjs','potwierdzenie.mjs','trasa.mjs','styl.css'):
    f='one/studio/zero/'+n
    zapisz(k/f,(repo/f).read_bytes())
print(cel)
