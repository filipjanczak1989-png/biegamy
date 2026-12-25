"""Wyłącznie w jednorazowej kopii, z lokalnym PostgreSQL 16 i Caddy 2.10.2."""
from pathlib import Path
import subprocess as sp
assert Path.cwd().name=='mut'
assert sp.check_output(['git','rev-parse','HEAD'],text=True).strip()=='11ab4418bb6c7429456e1543bd84a3d40f18633d'
assert not sp.check_output(['git','status','--porcelain'])
p=Path('one/hosting/vps/obsluga.mjs')
s=p.read_bytes()
a=b'  if(powod===null||pierwszyRaz)zapisz(STRONA'
assert s.count(a)==1
def run():
 return sp.run(['node','--test','--test-name-pattern=^przełączenie sprawdza prawdziwą odpowiedź','one/migracja-przejscie.test.mjs'],stdout=sp.PIPE,stderr=sp.STDOUT,text=True,timeout=180)
r=run()
print('BAZA',r.stdout,flush=True)
assert r.returncode==0 and 'pass 1' in r.stdout
try:
 p.write_bytes(s.replace(a,b'  if(powod===null)zapisz(STRONA'))
 r=run()
 print('MUTACJA 58',r.stdout,flush=True)
 assert r.returncode==1 and 'ERR_ASSERTION' in r.stdout and 'przygotowana' in r.stdout and 'stara' in r.stdout
finally:
 p.write_bytes(s)
