from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
E=Path(os.environ['E']);L=Path(os.environ['L'])
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM','/usr/bin/chromium'))
def page(w,h,locale='en-US'):
 p=b.new_page(viewport=dict(width=w,height=h),locale=locale);p.set_default_timeout(3000)
 p.on('pageerror',lambda e: print('ERROR',e))
 p.route('https://localhost/**',lambda r:r.fulfill(path=L/'Trening.html',content_type='text/html'))
 p.goto('https://localhost/')
 return p
def pic(p,name):
 p.wait_for_timeout(350);p.screenshot(path=E/'shots'/(name+'.png'))
if __name__=='__main__':
 p=page(1366,768)
 for i in range(1,16):
  p.select_option('#sample',str(i));p.wait_for_timeout(360)
  print(i,p.locator('.jr').inner_text()[:125].replace('\n',' '),p.locator('canvas').count())
  pic(p,'s'+str(i))
 b.close()
