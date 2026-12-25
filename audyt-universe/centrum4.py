"""Wyłącznie osobny, pusty katalog wydania. Nie przyjmuje kodów od użytkownika."""
from pathlib import Path
from subprocess import Popen,PIPE
from urllib.request import Request,urlopen
import json,re
assert not list(Path('one/convergence').glob('*.sqlite*')),'Wymagana świeża kopia bez baz'
for i in range(2):
    p=Popen(['node','--no-warnings','one/convergence/start.mjs','--demo','--universe'],stdin=PIPE,stdout=PIPE,text=True)
    try:
        for line in p.stdout:
            m=re.match(r'^(http://127\.0\.0\.1:\d+) • wspólna sesja',line)
            if m:break
        assert m
        origin=m[1]
        assert b'data-atlas' in urlopen(origin,timeout=10).read()
        p.stdin.write('b2\n')
        p.stdin.flush()
        kod=re.fullmatch(r'Kod jednorazowy ([a-f0-9]{24})',p.stdout.readline().strip())[1]
        sesja=None
        def post(typ,q):
            req=Request(origin+'/v1',data=json.dumps(dict(typ=typ,q=q,sesja=sesja,rewizja=0)).encode(),headers={'Origin':origin,'Content-Type':'application/json'})
            return json.load(urlopen(req,timeout=10))
        sesja=post('demo',dict(konto='b2',kod=kod))
        if not i:post('atlas',dict(op='ulubione',droga=[0,5,0]))
        assert post('atlas',dict(op='stan'))['ulubione']==[[0,5,0]]
        print('Start One, Genesis i odczyt ulubionych OK',i+1,flush=True)
    finally:
        p.stdin.close()
        p.wait(timeout=15)
