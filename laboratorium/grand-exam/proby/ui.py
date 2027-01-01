import os,re,tempfile,subprocess as sp, json,atexit,time
from pathlib import Path
from playwright.sync_api import sync_playwright
e=Path(os.environ['E']);d=tempfile.TemporaryDirectory()
(e/"shots").mkdir(exist_ok=True,parents=True)
if not (e/"147.json").exists():
 manifest=json.loads(Path("one/alpha/mobile/wydanie.json").read_text(encoding="utf-8"))
 manifest["sha"]="4a26efa24c374c6832dfd71c248f0777e93240ae"
 (e/"147.json").write_text(json.dumps(manifest),encoding="utf-8")
server=sp.Popen(['node','--no-warnings','one/product-first/director.mjs'],stdin=sp.PIPE,stdout=sp.PIPE,text=True,env={**os.environ,'BM_DIRECTOR_HOME':d.name,'BM_ONE_ALPHA':str(Path(e/'147.json').resolve()),'BM_DIRECTOR_OPEN':'0'})
def cleanup():
 server.stdin.close();server.wait(25)
atexit.register(cleanup)
u=next(l.split()[0] for l in server.stdout if l.startswith('http://127'))
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM') or None)
def new(w=360,h=800):
 p=b.new_page(viewport=dict(width=w,height=h),locale='pl-PL',timezone_id='Europe/Warsaw')
 p.set_default_timeout(3200);p.on('pageerror',lambda x:print('ERROR',str(x)[:90]));p.on('dialog',lambda a:a.accept());p.goto(u);p.wait_for_selector('.osoby article');return p
def info(n=550):print(p.locator('body').inner_text()[:n])
def shot(name,full=False):
 p.wait_for_timeout(350);p.screenshot(path=str(e/'shots'/(name+'.png')),full_page=full,timeout=9000)
def click(s,role='button'):
 z=p.get_by_role(role,name=s,exact=True).first if role else p.get_by_text(s,exact=True).first
 z.click();p.wait_for_timeout(650)
def size(w,h):p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(200)
def enter(n,t):
 p.locator('.osoby article',has=p.get_by_role('heading',name=n,exact=True)).get_by_role('button',name=t,exact=True).click()
 p.wait_for_selector('main h1',timeout=20000);p.wait_for_timeout(1300)
p=f=new(1366,584)
print('ready')
