from assemble import *
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for width in [360,1280]:
  p=b.new_page(viewport={'width':width,'height':750})
  p.set_content((A/'index.html').read_text())
  assert p.locator('details').count()==910
  p.locator('#status').select_option('BLOCK')
  assert p.locator('details').count()==obj('../stats.json')['checks']['BLOCK']
  p.locator('#status').select_option('')
  p.locator('#q').fill('XI-journal')
  assert p.locator('details').count()==1
  p.locator('summary').click()
  assert p.locator('dd a').first.get_attribute('href')=='evidence/suite/XI/journal.log'
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print(width,'OK',b.version)
