from pathlib import Path
import tempfile,sys,os,json,subprocess as sp
from playwright.sync_api import sync_playwright,expect
d=Path(__file__).parent.resolve()
out=d/sys.argv[1]
out.mkdir(exist_ok=True)
def ready(p):
 p.wait_for_timeout(500)
 expect(p.locator('[aria-busy=true],[inert]')).to_have_count(0,timeout=30000)
def snap(p,name):
 ready(p)
 print('stan',name,p.locator('#ds-jasny').is_checked(),p.evaluate("sessionStorage.getItem('one.design.motyw')"))
 if sys.argv[1]=='motyw':
  p.locator('#ds-jasny').set_checked('jasny' in name,force=True)
  p.wait_for_timeout(400)
  assert p.locator('#ds-jasny').is_checked()==('jasny' in name)
 s=p.evaluate("""()=>({w:innerWidth,doc:document.documentElement.scrollWidth,title:document.querySelector('main h1')?.innerText,theme:document.documentElement.dataset,small:[...document.querySelectorAll('button,a,input,select')].filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&e.getBoundingClientRect().height<24).map(e=>e.innerText.slice(0,22)),clip:[...document.querySelectorAll('button,h1,h2,select')].filter(e=>e.offsetWidth>0&&e.scrollWidth>e.clientWidth+3).map(e=>e.innerText.slice(0,24))})""")
 print(name,json.dumps(s,ensure_ascii=False),flush=True)
 p.screenshot(path=out/(name+'.png'))
def photo(b,role,theme,width,names):
 k=b.new_context(viewport={'width':width,'height':844 if width<1024 else 900},locale='pl-PL',timezone_id='Europe/Warsaw',has_touch=width<=768)
 k.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:','data:','blob:')) else r.abort())
 p=k.new_page()
 p.on('pageerror',lambda e: print('ERROR',e))
 p.goto(url)
 p.locator('#ds-jasny').set_checked(theme=='jasny',force=True)
 label=f'{role}-{theme}-{width}'
 if width==390 and role=='Zawodnik':snap(p,'start-'+theme)
 p.locator('.osoby article',has=p.get_by_role('heading',name='Filip',exact=True)).get_by_role('button',name=role,exact=True).click()
 p.wait_for_selector('header select')
 snap(p,label)
 if names:
  labels=p.evaluate("[...new Set([...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].map(b=>b.textContent.trim()))].filter(Boolean)")
  print('menu',role,labels)
  for n in labels:
   if n in ('Dziś','Pulpit','Całe menu','Mój dzień','Moje studio'):continue
   if sys.argv[1]!='ekrany' and n not in ['Czesław','Wiesław','Kalendarz','Studio OS']:continue
   p.goto(url)
   p.wait_for_selector('header select')
   ready(p)
   p.evaluate("n=>[...document.querySelectorAll('.sig-nawigacja button,.sig-menu button')].find(b=>b.textContent.trim()===n).click()",n)
   snap(p,label+'-'+n.replace('/','_'))
 k.close()
with tempfile.TemporaryDirectory() as t:
 s=sp.Popen(['node','one/zywe/start.mjs'],stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.STDOUT,text=True,env={**os.environ,'BM_ZYWE':t})
 try:
  for line in s.stdout:
   print(line.strip())
   if line.startswith('http://127.0.0.1:'):
    url=line.split()[0]+'/'
    break
  with sync_playwright() as pw:
   b=pw.chromium.launch(headless=True,executable_path=os.environ['BM_CHROMIUM'])
   for theme in ['ciemny','jasny']:
    for w in ([390,1366,320,360,768,1024,1440,1920] if sys.argv[1] in ('ekrany','motyw') else ([320,768] if sys.argv[1]=='retry' else [390,1366])):
     for r in ['Zawodnik','Trener','Właściciel']:
      if sys.argv[1]=='retry' and (theme!='jasny' or r!='Właściciel'):continue
      try:photo(b,r,theme,w,(theme=='ciemny' and w==390) or (theme=='jasny' and w==1366))
      except Exception as e:print('BŁĄD',r,theme,w,str(e)[:230])
   b.close()
 finally:
  s.stdin.close()
  s.wait(timeout=45)
