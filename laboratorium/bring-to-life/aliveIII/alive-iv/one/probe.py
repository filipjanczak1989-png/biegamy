from playwright.sync_api import sync_playwright
import re,sys,os
url=re.search(r'http://127.0.0.1:\d+',open('../studioivone.log').read())[0]
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
p=b.new_page(viewport=dict(width=1366,height=584),timezone_id='Europe/Warsaw')
p.set_default_timeout(5000)
p.goto(url);p.wait_for_selector('.osoby article')
def buttons():
 print(p.locator('button:visible').all_inner_texts()[:48])
def login(k):
 p.locator('button').nth(k).click();p.wait_for_selector('main[aria-busy=false]',timeout=15000);p.wait_for_timeout(650)
def tap(txt):
 p.get_by_text(txt,exact=True).filter(visible=True).first.click();p.wait_for_timeout(750)
if __name__=='__main__':
 if len(sys.argv)==1:print(p.inner_text('body')[:1100])
 else:
  login(int(sys.argv[1]))
  for t in sys.argv[2:]:tap(t)
  buttons()
