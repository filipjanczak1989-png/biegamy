"""Lokalny przebieg testu 11 prób bez kamery. Dane obserwatora są fikcyjne."""
import subprocess,os,json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
proc=subprocess.Popen(['node',str(Path(__file__).with_name('serwer.mjs'))],stdout=subprocess.PIPE,text=True)
try:
 with sync_playwright() as pw,tempfile.TemporaryDirectory() as d:
  b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
  p=b.new_page()
  p.set_default_timeout(6000)
  p.add_init_script("Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia(){throw Error('Kamera niedozwolona')}}})")
  url=proc.stdout.readline().strip()
  err=[]
  p.on('pageerror',lambda e:err.append(str(e)))
  p.on('request',lambda r:err.append('sieć') if not r.url.startswith(url.split('#')[0]) else None)
  p.goto(url)
  def etap(e): expect(p.locator('body')).to_have_attribute('data-etap',e,timeout=14000)
  def dalej(): p.locator('#akcje button').first.click()
  etap('wybor')
  p.select_option('#plan',index=41);dalej()
  for nr,v in enumerate([20,10,10,10,20,60,19,0,0,0,0],1):
   etap('prezentacja')
   print(nr,p.locator('#dalej').inner_text(),flush=True)
   if nr==1:
    p.click('#opcje');p.select_option('#wejscie',index=1);p.click('#zamknij')
   dalej();etap('seria')
   if nr==1:p.wait_for_timeout(2650)
   dalej();etap('zapis')
   expect(p.locator('#pole')).to_be_hidden()
   expect(p.locator('#lab5')).to_be_hidden()
   p.fill('#obserwator','-1');p.click('#zatwierdz')
   expect(p.locator('#akcje button').first).to_be_disabled()
   p.fill('#obserwator',str(v))
   expect(p.locator('#pole')).to_be_hidden()
   p.click('#zatwierdz')
   expect(p.locator('#obserwator')).not_to_be_editable()
   p.fill('#pole',str(v));dalej()
   etap('przerwa' if nr<11 else 'podsumowanie')
   expect(p.locator('#wyniki6')).to_contain_text('('+str(nr)+')')
   if nr<11:dalej()
  with p.expect_download() as ev:p.click('#wyniki6 button')
  f=Path(d)/'raport.json';ev.value.save_as(f)
  w=json.loads(f.read_text())['serie']
  assert len(w)==11 and w[0]['automat']==1 and w[0]['roznica']==-19 and w[5]['jednostka']=='s',w
  assert not err,err
  print(json.dumps(w))
  dalej();etap('wybor');assert not p.locator('#wyniki6').count()
  b.close()
finally:proc.terminate()
