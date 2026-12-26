"""Próba pamiątki, wyzwania dnia, ciszy i alertu na samodzielnym serwerze World."""
from pathlib import Path
import os, subprocess, sys
from playwright.sync_api import sync_playwright, expect
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
host="""import {serwer} from './one/serwer.mjs'
const s=serwer().listen(0,'127.0.0.1',()=>console.log(s.address().port))
process.stdin.resume();process.stdin.on('end',()=>process.exit())"""
with subprocess.Popen(['node','--input-type=module','-e',host],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as srv:
 try:
  with sync_playwright() as pw:
   b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'),headless=True)
   p=b.new_page(viewport={'width':960,'height':650})
   errors=[]
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.on('console',lambda m:errors.append(m.text[:160]) if m.type=='error' else None)
   p.goto('http://127.0.0.1:'+srv.stdout.readline().strip()+'/world/index.html')
   expect(p.locator('#start')).to_be_enabled(timeout=20000)
   assert p.eval_on_selector('#cz-postac','e=>e.naturalWidth>0')
   if not p.locator('#konfiguracja').evaluate('e=>e.open'): p.locator('#konfiguracja > summary').click()
   p.select_option('#grafika','Potato')
   if not p.locator('#trasaPF').is_visible(): p.locator('#wybierzPF').click()
   p.click('#atlas summary')
   p.select_option('#szczegolna','234561')
   expect(p.locator('#etapy')).to_have_value('6')
   expect(p.locator('#marszruta')).to_have_value('234561')
   p.select_option('#szczegolna','dzien')
   expect(p.locator('#format')).to_have_value('wyzwanie')
   expect(p.locator('#kronika')).to_contain_text('Widok dnia')
   if not p.locator('#trasaPF').is_visible(): p.locator('#wybierzPF').click()
   p.click('#atlas summary')
   p.select_option('#szlak','iten')
   if not p.locator('#konfiguracja').evaluate('e=>e.open'): p.locator('#konfiguracja > summary').click()
   p.select_option('#tryb','rower')
   p.select_option('#naped','symulator')
   p.select_option('#czestosc','-1')
   p.click('#start')
   p.wait_for_timeout(900)
   if p.inner_text('#pauza')=='Wznów':p.click('#pauza')
   expect(p.locator('.trener')).to_be_hidden()
   p.evaluate('()=>{const t=performance.now();while(performance.now()-t<700){}}')
   expect(p.locator('canvas')).to_have_attribute('data-pauza','klatka')
   expect(p.locator('#alarm')).to_be_visible()
   p.screenshot(path=out/'cisza.png')
   p.click('#pauza')
   expect(p.locator('#alarm')).to_be_hidden()
   p.eval_on_selector('#kadencja',"e=>{e.value=e.max;e.dispatchEvent(new Event('input'))}")
   expect(p.locator('#kartka')).to_be_visible(timeout=130000)
   expect(p.locator('#kartka')).to_contain_text('800 m wirtualnie')
   expect(p.locator('#kartka')).to_contain_text('Balony')
   print(p.inner_text('#kartka'))
   p.screenshot(path=out/'kartka.png')
   assert not errors,errors
   b.close()
 finally:
  srv.stdin.close()
