"""Kontrola pochodzenia i kompletności, nie ocena produktu. Testy wyłącznie na kopiach."""
from assemble import *
import tempfile,shutil
def require(b,msg):
 if not b:raise ValueError(msg)
def verify(a):
 data=json.loads((a/'matrix.json').read_text())
 h,*base=rows(D/'nr11/mapa.csv')
 hist=rows(D/'nr11/historia.csv')[1:]
 require(len(data)==len(base)+1==911,'liczba')
 require(len(set(r[0] for r in data[1:]))==910,'duplikat')
 meta=json.loads((a/'evidence/suite/X/run.json').read_text())
 require(meta['finished'] is True,'przerwano')
 require(meta['product']==S==meta['pin']['nomination']['sha'],'nominacja')
 require((a/'evidence/extra/start/before').read_text().strip()==(a/'evidence/extra/start/after').read_text().strip()==S,'HEAD')
 for n,(r,prev) in enumerate(zip(data[1:],base)):
  require(r[-17]==S,'SHA')
  require(r[:17]==prev and r[-1]==hashlib.sha256(json.dumps(prev,ensure_ascii=False).encode()).hexdigest(),'oczekiwanie')
  if n<675:require(r[17:68]==hist[n][1:],'historia')
  require(r[-16] in ('PASS','FAIL','BLOCK',NT,NA,'INCOMPLETE'),'stan')
  if r[-16]!=NT:
   e=a/'evidence'/r[-14]
   require(bool(r[-14]) and e.is_file() and e.read_bytes().strip() and e.resolve().is_relative_to((a/'evidence').resolve()),'dowód')
  require(all(r[j] for j in [-7,-6,-5,-4,-3]),'opis')
 require(rows(a/'matrix.csv')==data,'csv')
 manifest=json.loads((a/'seal.json').read_text())
 for f,d in manifest.items(): require(sha(a/f)==d,'skrót '+f)
def seal():
 dump('seal.json',{str(f.relative_to(A)):sha(f) for f in sorted(A.rglob('*')) if f.is_file() and f.name not in ['seal.json','mutacje.json','README.md'] and '__pycache__' not in f.parts})
def mutations():
 verify(A)
 result=[]
 for tag in ['dowód','SHA','liczba','duplikat','oczekiwanie','przerwano','stan','skrót']:
  with tempfile.TemporaryDirectory() as tmp:
   a=Path(tmp)/'copy'
   shutil.copytree(A,a)
   verify(a)
   rows1=json.loads((a/'matrix.json').read_text())
   r=next(r for r in rows1 if r[-16]=='PASS')
   if tag=='dowód':(a/'evidence'/r[-14]).write_bytes(b' ')
   if tag=='SHA':r[-17]='0'*40
   if tag=='liczba':rows1.pop()
   if tag=='duplikat':rows1[2]=rows1[1]
   if tag=='oczekiwanie':r[8]='stare oczekiwanie'
   if tag=='przerwano':
    f=a/'evidence/suite/X/run.json'
    f.write_text(json.dumps({**json.loads(f.read_text()),'finished':False}))
   if tag=='stan':r[-16]=''
   if tag=='skrót':(a/'evidence'/r[-14]).write_text('PASS')
   (a/'matrix.json').write_text(json.dumps(rows1,ensure_ascii=False,indent=1))
   try: verify(a)
   except ValueError as err:
    require(str(err).startswith(tag),str(err))
    result.append(dict(fault=tag,caught=str(err),control='OK'))
   else:raise ValueError('fałszywy PASS '+tag)
 dump('mutacje.json',result)
 print(len(result),'wykrytych, tyle samo kontroli bez alarmu')
if __name__=='__main__':
 if '--seal' in sys.argv:seal()
 mutations()
