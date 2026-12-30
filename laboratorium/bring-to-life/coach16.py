from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
o=Path(sys.argv[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for w,h in [(1366,584),(360,800)]:
  p=b.new_page(viewport=dict(width=w,height=h));p.set_default_timeout(4000)
  p.on('pageerror',lambda e: print(e))
  p.route('**/*',lambda r:r.fulfill(body=(o/'Coach.html').read_text(),content_type='text/html'))
  p.goto('http://127.0.0.1:8431/')
  p.select_option('#size','100')
  if w==1366:assert p.evaluate("[...document.querySelectorAll('tbody tr')].filter(e=>e.getBoundingClientRect().bottom<=innerHeight).length")==8
  p.click('[data-a=person1]');p.click('[data-a=studioLibrary]')
  f=p.frame_locator('iframe')
  f.locator('[data-a=pick-3]').click();f.locator('[data-a=variant-4]').click()
  p.screenshot(path=o/f'coach{w}.png')
  p.click('dialog [data-a=close]')
  p.locator('iframe').wait_for(state='detached')
  print(w,'OK')
