from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
o=Path(sys.argv[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=360,height=800));p.set_default_timeout(4000)
 errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.route('**/*',lambda r:r.fulfill(body=(o/'Studio-World-Lite.html').read_text(),content_type='text/html'))
 p.goto('http://127.0.0.1:8431/')
 def click(a):p.locator('[data-a="'+a+'"]:visible').last.click()
 click('talk');p.click('form button');assert p.input_value('input')=='Co mam dziś w planie?'
 p.click('form .primary');p.wait_for_function("phase==='speak'");click('talk')
 click('maps');click('zone-1');click('download');click('close')
 p.wait_for_function("installed.size===1",timeout=12000);click('maps')
 assert '510 MB' in p.inner_text('dialog')
 p.screenshot(path=o/'saved360.png')
 click('deleteMap');click('remove');assert '850 MB' in p.inner_text('dialog')
 click('close');click('library')
 for i in range(16):
  click('pick-'+str(i));assert p.locator('.poses svg').count()==2
  click('preview');assert p.evaluate('playing&&chosen==='+str(i))
  click('halt');click('end');click('library')
 p.select_option('select:nth-of-type(1) >> nth=0',label='Uda')
 p.locator('select').nth(1).select_option(label='Bez sprzętu')
 p.locator('select').nth(2).select_option(label='Trudny')
 assert p.locator('.results button').count()==1
 click('pick-2');click('guide');click('world');click('close')
 assert p.evaluate("!playing&&mode==='mirror'")
 click('play');click('halt');click('resumeNow');assert p.evaluate('playing')
 click('talk');p.wait_for_selector('form input');p.set_viewport_size(dict(width=360,height=340))
 p.focus('input');p.wait_for_timeout(200)
 assert p.evaluate("document.querySelector('dialog [data-a=halt]').getBoundingClientRect().top>=0")
 click('halt');click('end');assert not errors,errors
 print('OK · Studio, mapy, 16 pokazów, filtry, powrót i Stop')
