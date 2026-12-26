"""Widoki oraz film z lokalnego symulatora. Bez dostępu do urządzeń."""
import os,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
out=Path(os.environ.get('BM_ZRZUTY','/tmp/mirror'))
out.mkdir(exist_ok=True,parents=True)
m=subprocess.Popen(['node',str(Path(__file__).with_name('serwer.mjs'))],stdout=subprocess.PIPE,text=True)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
  size=dict(width=1366,height=768)
  ctx=b.new_context(viewport=size,record_video_dir=str(out),record_video_size=size)
  p=ctx.new_page()
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  url=m.stdout.readline().strip()
  p.on('request',lambda r: errors.append('obcy adres') if not r.url.startswith(url.split('#')[0]) else None)
  p.goto(url)
  def akcja():
   p.locator('#akcje button').first.click()
  def etap(e):
   expect(p.locator('body')).to_have_attribute('data-etap',e,timeout=10000)
  etap('wybor')
  p.select_option('#plan',index=40)
  akcja();etap('prezentacja');p.locator('#akcje button').nth(1).click();expect(p.locator('#seria')).to_contain_text('2 / 4')
  etap('prezentacja')
  p.click('#opcje')
  p.select_option('#wejscie',index=1)
  p.select_option('#widok',index=2)
  p.click('#zamknij')
  p.wait_for_timeout(1700)
  akcja()
  etap('odliczanie')
  etap('seria')
  expect(p.locator('#ile')).to_have_text('3',timeout=13000)
  p.screenshot(path=out/'podzial.png')
  akcja()
  etap('zapis')
  p.fill('#pole','4')
  akcja()
  etap('przerwa')
  p.wait_for_timeout(1700)
  akcja()
  etap('prezentacja')
  p.click('#opcje')
  p.select_option('#widok',index=0)
  p.click('#zamknij')
  p.wait_for_timeout(2400)
  film=p.video
  ctx.close()
  film.save_as(out/'Lustro.webm')
  film.delete()
  p=b.new_page()
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  etap('prezentacja')
  akcja()
  etap('seria')
  for w,h in [(1920,1080),(1080,1920),(1366,768),(768,1024),(390,844)]:
   p.set_viewport_size(dict(width=w,height=h))
   p.wait_for_timeout(300)
   p.screenshot(path=out/f'{w}.png')
   delta=p.evaluate('[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]')
   print(w,h,delta)
   assert max(delta)<=1
  p.click('#opcje')
  p.select_option('#widok',index=3)
  p.click('#zamknij')
  p.screenshot(path=out/'mini.png')
  assert not errors,errors
  b.close()
finally:
 m.terminate()
