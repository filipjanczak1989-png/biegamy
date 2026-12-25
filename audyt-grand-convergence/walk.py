from playwright.sync_api import sync_playwright
import subprocess as sp,os,sys,pathlib
out=pathlib.Path(__file__).resolve().parent
srv=sp.Popen(['node','--input-type=module','-e',"""import {serwer} from './one/serwer.mjs'
const s=serwer().listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
process.stdin.resume();process.stdin.on('end',()=>process.exit())"""],stdin=sp.PIPE,stdout=sp.PIPE,text=True)
url=srv.stdout.readline().strip()
def page(w=390,h=844):
 p=b.new_page(viewport=dict(width=w,height=h))
 p.set_default_timeout(3500)
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
 p.on('pageerror',lambda e:print('ERROR',e))
 p.goto(url)
 return p
def see(n='',size=700):
 p.wait_for_timeout(500)
 print(p.inner_text('body')[:size])
 if n:
  print(n,p.evaluate('[innerWidth,document.documentElement.scrollWidth]'))
  p.screenshot(path=out/'img'/(n+'.png'))
def c(x):
 p.get_by_text(x,exact=True).first.click()
 p.wait_for_timeout(400)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
 p=page()
 see('start')
 for line in sys.stdin:
  if line.strip()=='end':break
  print(line.strip())
  try:exec(line)
  except Exception as e:print(str(e)[:320])
  print('DONE',flush=True)
 b.close()
srv.stdin.close()
