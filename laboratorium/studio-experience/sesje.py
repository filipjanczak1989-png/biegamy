from playwright.sync_api import sync_playwright
from pathlib import Path
import os
out=Path(os.environ.get('OUT','/tmp/wieslaw-studio'))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=320,height=568))
 p.route('**/*',lambda r:r.fulfill(body=(out/'Studio.html').read_text(),content_type='text/html') if r.request.url.endswith('Studio.html') else r.abort())
 p.goto('http://127.0.0.1:8327/Studio.html')
 p.set_default_timeout(3200)
 def click(*seq):
  for a in seq:
   p.locator('[data-a='+a+']:visible').first.click()
   p.wait_for_timeout(120)
 click('voice','mute')
 p.wait_for_timeout(3800)
 assert p.inner_text('.signal')=='Gotowe'
 click('history')
 assert '45 minut' in p.inner_text('dialog')
 click('close','text')
 p.fill('#message','Co jutro?');p.keyboard.press('Enter');p.wait_for_timeout(1600)
 assert '10 km' in p.inner_text('.caption')
 click('training')
 for i in range(6):
  click('lesson'+str(i),'pause')
  p.wait_for_timeout(1050)
  assert p.inner_text('.clock')=='0:19'
  click('pause','next','repeat','finish','complete')
  assert p.inner_text('h1')=='Studio treningowe'
  print(i+1,'OK')
