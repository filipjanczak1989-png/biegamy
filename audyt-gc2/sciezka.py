from pathlib import Path
import tempfile,sys,os,subprocess
from playwright.sync_api import sync_playwright
base=Path('one/convergence/proba-trasy.py').resolve()
exec(compile(base.read_text().split('def trasa(b):')[0],str(base),'exec'))
def live():
 global s,url,p
 s=subprocess.Popen(['node','one/zywe/start.mjs'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,env={**os.environ,'BM_ZYWE':db})
 for l in s.stdout:
  if l.startswith('http://127.0.0.1:'):
   url=l.split()[0]+'/'
   p=okno(b,1280,900)
   return
 raise Exception('brak serwera')
def close():
 s.stdin.close()
 s.wait(timeout=45)
def home():dzis(p)
def visit(n):home();otworz(p,n)
def peek(n=500):
 p.wait_for_timeout(600)
 print(p.locator('main').inner_text()[:n])
def ask(q):
 print(pytaj(p,q))
def coach():
 home()
 p.locator('[data-drzwi=czeslaw]').click()
 gotowe(p)
def pause():p.wait_for_timeout(1100)
def restart():
 print('koniec sesji',len(bledy),'błędów',len(obce),'obcych')
 p.context.close()
 close()
 live()
with tempfile.TemporaryDirectory() as db,sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=os.environ['BM_CHROMIUM'])
 live()
 try:
  for line in sys.stdin:
   if line.strip()=='end':break
   print('>>',line.strip(),flush=True)
   try:exec(line);pause()
   except Exception as e:print('wyjątek',str(e)[:320])
   print('OKNO',flush=True)
 finally:
  print('błędy',len(bledy),'obce',len(obce))
  b.close()
  close()
