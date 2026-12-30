from playwright.sync_api import sync_playwright
from pathlib import Path
import os
out=Path(os.environ['OUT'])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=390,height=844))
 p.set_default_timeout(3900)
 p.route('**/*',lambda r:r.fulfill(body=(out/'Coach.html').read_text(),content_type='text/html'))
 p.goto('http://127.0.0.1:8431/Coach.html')
 def act(*names):
  for key in names:
   p.locator('[data-a="'+key+'"]:visible').first.click()
   p.wait_for_timeout(120)
 for i in [1,2,3]:p.check(f'[data-id="{i}"]')
 act('compare')
 assert p.locator('.comp .card').count()==3
 act('back','deselect','priority2')
 p.check('#all')
 act('preview')
 p.uncheck('[data-include="2"]')
 act('report')
 assert 'Decyzja trenera' in p.inner_text('main')
 act('back')
 assert not p.is_checked('[data-include="2"]')
 act('report','approve')
 p.wait_for_function('!db.batches[0].running')
 assert p.evaluate('db.edits.length===3&&db.edits.every(e=>e.id!==2)')
 act('home','priority2')
 p.select_option('#week','1')
 p.select_option('#group','1')
 p.reload()
 assert p.input_value('#week')=='1' and p.input_value('#group')=='1'
 p.select_option('#size','5')
 act('batches')
 assert 'Nie uruchomiono' in p.inner_text('main')
 p.select_option('#size','15')
 act('batches')
 assert 'Partia 1' in p.inner_text('main')
 print('PASS 3 osoby, wykluczenie, cofnięcie raportu, tydzień, zmiana scenariusza')
