"""Próba toru wideo. Pusty strumień z canvas. Bez dostępu do aparatu."""
import os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
m=subprocess.Popen(['node',str(Path(__file__).with_name('serwer.mjs'))],stdout=subprocess.PIPE,text=True)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
  p=b.new_page()
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.add_init_script("""Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{
   const c=document.createElement('canvas'),d=c.getContext('2d')
   c.width=640;c.height=480
   setInterval(()=>{d.fillStyle='#ff0000';d.fillRect(0,0,320,480)},60)
   window.testStream=c.captureStream(12)
   return window.testStream
  }}})""")
  url=m.stdout.readline().strip()
  p.on('request',lambda r: errors.append('obcy adres') if not r.url.startswith(url.split('#')[0]) else None)
  p.goto(url)
  p.locator('#akcje button').first.click()
  expect(p.locator('body')).to_have_attribute('data-etap','prezentacja')
  p.click('#opcje')
  p.click('#kamera')
  expect(p.locator('#stop')).to_be_visible(timeout=20000)
  expect(p.locator('#dane')).to_contain_text('jedna osoba',timeout=10000)
  expect(p.locator('#akcje button').first).to_be_disabled()
  piksel="document.querySelector('#ekran').getContext('2d').getImageData(510,200,1,1).data[0]"
  p.wait_for_function(piksel+'>220')
  p.click('#opcje')
  p.check('#publiczne')
  p.click('#zamknij')
  p.wait_for_function(piksel+'===0')
  p.click('#stop')
  assert p.evaluate("testStream.getTracks().every(t=>t.readyState==='ended')")
  expect(p.locator('#akcje button').first).to_be_enabled()
  assert not errors,errors
  print('OK • canvas 640×480, odwrócenie, pusty kadr, blokada startu, prywatność, zamknięcie strumienia')
  b.close()
finally:
 m.terminate()
