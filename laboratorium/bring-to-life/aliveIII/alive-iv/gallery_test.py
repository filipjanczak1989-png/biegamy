from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=320,height=568))
 p.set_content(Path('Galeria.html').read_text())
 for t,n in [('Kontakt',4),('Tryby',5),('Portret',2)]:
  p.get_by_text(t,exact=True).first.click()
  assert p.locator('figure:visible').count()==n
  assert p.evaluate("document.documentElement.scrollWidth===320 && [...document.images].every(x=>x.naturalWidth>0)")
 print('11/11')
