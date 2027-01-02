"""Pakuj wyłącznie drzewo wersji z zbuduj-paczke.py, bez danych domu."""
import hashlib,io,json,re,sys,tarfile
from pathlib import Path
from adapter import adapt
optional='--bez-wieslawa' not in sys.argv
src=Path(sys.argv[1])
meta=json.loads((src/'wersja.json').read_text())
sums=json.loads((src/'sumy.json').read_text())
manifest=json.loads((src/'one/alpha/mobile/wydanie.json').read_text())
if not re.fullmatch('[a-f0-9]{40}',meta['sha']) or meta['numer']!=manifest['version'] or manifest['database']['migration']!='none':
    raise ValueError('Niezgodna wersja lub migracja wymagająca ręcznego odbioru')
release=dict(wieslaw=optional,version=meta['numer'],sha=meta['sha'],sequence=manifest['sequence'],database=manifest['database'])
patches={'one/prywatne/ekran.mjs':(b'fetch(d.wydawca+sciezka',b"fetch('/konto-one'+sciezka"),
'one/convergence/logowanie.mjs':(b'fetch(wydawca+sciezka',b"fetch((komputer?'/konto-one':wydawca)+sciezka")}
with tarfile.open(sys.argv[2],'x:gz') as out:
    def add(n,b):
        info=tarfile.TarInfo(n)
        info.size=len(b)
        out.addfile(info,io.BytesIO(b))
    for n,h in sums.items():
        p=src/n
        if not p.resolve().is_relative_to(src.resolve()) or p.is_symlink():raise ValueError(n)
        b=p.read_bytes()
        if hashlib.sha256(b).hexdigest()!=h:raise ValueError(n)
        if n in patches:
            old,new=patches.pop(n)
            if b.count(old)!=1:raise ValueError('Sprawdź adapter '+n)
            b=b.replace(old,new)
        add(n,adapt(n,b) if optional else b)
    if patches:raise ValueError('Niepełny adapter')
    if optional:
        for path in ('wiechu.mjs','wiechu.css'):add(path,Path(__file__).with_name(path).read_bytes())
    add('oracle.mjs',Path(__file__).with_name('oracle.mjs').read_bytes())
    add('release.json',json.dumps(release).encode())
print(release,hashlib.sha256(Path(sys.argv[2]).read_bytes()).hexdigest())
