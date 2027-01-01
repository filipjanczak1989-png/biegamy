import re
from playwright.sync_api import sync_playwright
import subprocess as sp,json,os,time
z=os.environ['E']
s=sp.Popen(['node','--no-warnings',os.path.join(os.path.dirname(__file__),'team.mjs')],stdin=sp.PIPE,stdout=sp.PIPE,text=True)
try:
 url,session=json.loads(s.stdout.readline())
 with sync_playwright() as pw:
  p=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM') or None).new_page(viewport=dict(width=1366,height=584))
  p.goto(url+'/odbior')
  p.evaluate("s=>sessionStorage.setItem('one-wejscie',s)",session)
  start=time.monotonic();p.goto(url);p.wait_for_selector('main h1',timeout=20000);p.wait_for_timeout(600)
  def pic(n):
   print(n,round(time.monotonic()-start,2),p.locator('main').inner_text()[:330])
   p.screenshot(path=z+'/shots/'+n+'.png')
  pic('team500')
  p.get_by_role('button',name='Zespół',exact=True).first.click(timeout=5500);p.wait_for_timeout(2000);pic('list500')
  p.get_by_label('Szukaj osoby').first.fill('biegacz500',timeout=4500);p.wait_for_timeout(2400);pic('filter500')
  p.get_by_role('button',name=re.compile('^(Pokaż grupę|Szukaj w grupie)$')).first.click();p.wait_for_timeout(1500);pic('single500');print('wynik', 'Osoba biegacz500' in p.locator('main').inner_text())
  print(p.locator('main').inner_text()[-360:])
finally:
 s.stdin.close();s.wait(20)
