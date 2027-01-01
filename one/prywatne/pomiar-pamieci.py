"""Ile pamięci zajmuje każda część BiegaMy. Linux: PSS, czyli strony współdzielone policzone raz. Wynik jest z tej maszyny, a nie z komputera Dyrektora.
python one/prywatne/pomiar-pamieci.py"""
import json,os,re,subprocess as sp,sys,tempfile,time
from pathlib import Path
src=Path(__file__).with_name('proba-domu.py').read_text(encoding='utf-8');sys.argv=['x'];__file__=str(Path(__file__).with_name('proba-domu.py'));exec(compile(src.split("\nif __name__=='__main__'")[0],'proba-domu','exec'))
def drzewo(pid):
  d={};
  for p in Path('/proc').iterdir():
    if p.name.isdigit():
      try:d.setdefault(int((p/'stat').read_text().rsplit(')',1)[1].split()[1]),[]).append(int(p.name))
      except OSError:pass
  w,k=[],[pid]
  while k:x=k.pop();w.append(x);k+=d.get(x,[])
  return w
def pss(pidy):
  n=0
  for p in pidy:
    try:n+=int(re.search(r'^Pss:\s+(\d+)',Path('/proc/%d/smaps_rollup'%p).read_text(),re.M).group(1))
    except (OSError,AttributeError):pass
  return n/1024
wynik={}
def miara(nazwa,s,pid):
  time.sleep(4);wynik[nazwa]=[round(pss([s.p.pid])),round(pss(drzewo(pid)))];print('%-46s serwer %4d MB   przeglądarka %4d MB'%(nazwa,*wynik[nazwa]),flush=True)
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
  s=Serwer(Path(d)/'dom');KAT=pliki(Path(d)/'pliki',s('czas')['teraz']);globals()['KAT']=KAT
  b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'),args=['--lang=en-US','--disable-background-networking']);c0=b.new_context();c0.new_page()
  pid=next(int(x) for x in sp.run(['pgrep','-f','remote-debugging-pipe'],stdout=sp.PIPE,text=True).stdout.split() if Path('/proc/%s/stat'%x).exists() and 'type=' not in Path('/proc/%s/cmdline'%x).read_text())
  miara('przeglądarka z pustą kartą',s,pid);c0.close()
  o=Okno(b,s);o.p.goto(s.url);o.p.wait_for_selector('h1,h2');miara('ekran logowania',s,pid)
  o.zaloz(*FILIP);miara('„Mój tydzień”',s,pid)
  o.ekran('Dziennik');miara('dziennik',s,pid)
  f=zPliku(o,'zegarek.fit','5,759');miara('plik FIT, mapa i wykresy',s,pid)
  f.locator('.bm-pasek label').filter(has_text='Szybkość').locator('select').select_option('10');o.klik('Odtwórz',f);time.sleep(3);miara('odtwarzanie biegu',s,pid);o.klik('Wstrzymaj',f)
  o.klik('Co sądzisz o tym biegu?',f);miara('„Co sądzisz o tym biegu?”',s,pid)
  o.ekran('Dzisiaj');miara('powrót na „Dzisiaj”',s,pid);b.close();s.koniec()
print(json.dumps(wynik,ensure_ascii=False))
