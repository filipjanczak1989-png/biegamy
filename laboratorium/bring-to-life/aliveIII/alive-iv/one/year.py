import time,os,re
from datetime import datetime
from playwright.sync_api import sync_playwright
url=re.search(r'http://127.0.0.1:\d+',open('../studioivclock.log').read())[0]
def clock(date):
 stamp=datetime.fromisoformat(date+'+01:00')
 open('/tmp/alive-clock-ms','w').write(str(int((stamp.timestamp()-time.time())*1000)))
 time.sleep(.4)
 for p in pages:p.clock.set_fixed_time(stamp)
def tap(t):
 p.get_by_text(t,exact=True).filter(visible=True).first.click();p.wait_for_timeout(650)
def report(label):
 for k,p in enumerate(pages):
  print(label,k,p.evaluate("""()=>[new Date().toLocaleString('pl-PL'),performance.timeOrigin,[...document.querySelectorAll('[data-dzis]')].map(e=>[e.dataset.dzien,e.innerText.slice(0,40)]),document.querySelector('main')?.innerText.slice(0,145)]"""))
  p.screenshot(path=f'year-{k}-{label}.png')
pages=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for k in (0,3):pages.append(b.new_page(viewport=dict(width=1366,height=584),timezone_id='Europe/Warsaw'))
 clock('2026-12-31T23:59:15')
 for p,k in zip(pages,(0,3)):
  p.set_default_timeout(12000)
  p.goto(url);p.wait_for_selector('.osoby article');p.locator('button').nth(k).click();p.wait_for_selector('main[aria-busy=false]');p.wait_for_timeout(950)
  for t in (['Trening','Więcej','Kalendarz'] if k else ['Pomiń','Cały kalendarz']):tap(t)
 report('before')
 clock('2027-01-01T00:00:15');p.wait_for_timeout(8000)
 report('after')
 for p in pages:
  p.evaluate("window.dispatchEvent(new Event('focus'))");p.wait_for_timeout(900)
 report('focus')
 for p in pages:
  tap('Następny tydzień');tap('Poprzedni tydzień')
 report('return')
 clock('2027-01-10T12:05:15');p.wait_for_timeout(7000)
 report('expired')
