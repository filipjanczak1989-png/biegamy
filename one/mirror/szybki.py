"""Próby prywatnego HOME bez zgody na kamerę, w tym ponowne otwarcie widoku."""
import os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
serwer=subprocess.Popen(['node',str(Path(__file__).with_name('serwer.mjs'))],stdout=subprocess.PIPE,text=True)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
  url=serwer.stdout.readline().strip()
  p=b.new_page(viewport=dict(width=1366,height=768))
  p.set_default_timeout(10000)
  err=[]
  p.on('pageerror',lambda e:err.append(str(e)))
  p.add_init_script("Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia(){throw Error('Brak zgody')}}})")
  p.goto(url)
  btn=p.locator('#szybki button')
  expect(btn).to_have_count(6)
  if os.getenv('BM_ZRZUTY'):p.screenshot(path=Path(os.environ['BM_ZRZUTY'])/'Szybki.png')
  btn.first.click()
  expect(p.locator('#sygnal')).to_contain_text('Stań bokiem')
  expect(p.locator('#zgoda')).to_be_visible()
  p.locator('#akcje button').first.click()
  expect(p.locator('body')).to_have_attribute('data-etap','seria',timeout=15000)
  expect(p.locator('#sygnal')).to_contain_text('NIEDOSTĘPNY')
  p.locator('#akcje button').first.click()
  expect(p.locator('#pole')).to_be_editable()
  assert not err,err
  b.close()
  print('OK HOME • start bez kamery, karta ustawienia, ręczna korekta')
finally:serwer.terminate()
