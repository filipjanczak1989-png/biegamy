from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which("chromium"))
 for name in ('panel','measurement','verified'):
  for width in (360,1280):
   t=b.new_page(viewport=dict(width=width,height=820),offline=True)
   req=[]
   t.on("request",lambda r:req.append(r.url))
   t.set_content(Path(name+'.html').read_text())
   if name=='verified':assert 'Sprawdzone offline' in t.inner_text('body')
   if name=='measurement':assert 'Działa' in t.inner_text('body')
   for i in range(t.locator('option').count()):
    t.select_option('select',index=i)
    assert t.locator('article').count()==8
    assert t.evaluate('document.documentElement.scrollWidth <= innerWidth')
   assert not req
   t.close()
 b.close()
 print('PASS 360 / 1280 offline')
