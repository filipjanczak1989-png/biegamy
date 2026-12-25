from playwright.sync_api import sync_playwright,expect
import sys,os,time
from pathlib import Path
out=Path(__file__).parent
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
 def start():
  p=b.new_page(viewport={'width':1050,'height':845})
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:','blob:','data:')) else r.abort())
  p.on('response',lambda r:print('http',r.status) if r.status>=400 else None)
  p.goto(sys.argv[1])
  p.get_by_text('Zawodnik',exact=True).first.click()
  p.wait_for_selector('header select')
  expect(p.locator('[aria-busy=true],[inert]')).to_have_count(0,timeout=30000)
  return p
 a=start();d=start()
 a.wait_for_timeout(5000)
 print('sesje',a.inner_text('body')[:240],d.inner_text('body')[:160])
 a.locator('[data-drzwi=jezioro]').click()
 f=a.frame_locator('iframe[title=World]')
 f.locator('#start:not([disabled])').wait_for(timeout=90000)
 f.locator('#grafika').select_option('Potato')
 f.locator('#tryb').select_option('trening')
 f.locator('#naped').select_option('symulator')
 f.locator('#start').click()
 f.locator('#kadencja').fill('140')
 a.wait_for_timeout(6000)
 print('przed',f.locator('#metry').inner_text())
 a.screenshot(path=out/'img'/'bieg.png')
 d.select_option('header select',index=0)
 d.wait_for_timeout(9000)
 print('po',a.inner_text('body')[:270],a.locator('iframe[title=World]').count(),d.inner_text('body')[:240])
 a.screenshot(path=out/'img'/'po-roli.png')
 if a.locator('iframe[title=World]').count():
  print('metry',f.locator('#metry').inner_text())
  f.locator('#stop').click()
  a.goto(sys.argv[1])
  a.wait_for_timeout(2000)
  print('powrót',a.inner_text('body')[:500])
 b.close()
