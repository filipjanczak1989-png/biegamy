from probe import *
import shutil,mimetypes
from urllib.parse import urlparse
W=Path(os.environ.get('JANUSZ_IV_HOME','/workspace')).resolve()
@contextmanager
def env(tag):
 root=W/tag
 sha=git(root,'rev-parse','HEAD')
 assert not git(root,'status','--porcelain','--','one' if tag!='A4' else '.')
 with tempfile.TemporaryDirectory() as h,sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium')
  if tag=='A4':yield b,'http://127.0.0.1:8123/zawodnik.html',sha
  else:
   shutil.copytree(W/'seeds4'/tag,h,dirs_exist_ok=True)
   with studio(root,h) as u:yield b,u,sha
  b.close()
def page(b,u,person='Kasia',role=None,zone='Europe/Warsaw',width=390,video=None):
 c=b.new_context(locale='pl-PL',timezone_id=zone,viewport=dict(width=width,height=800),has_touch=True,service_workers='block',record_video_dir=video)
 def route(r):
  x=urlparse(r.request.url)
  if x.netloc!=urlparse(u).netloc and not ('zawodnik.html' not in u and x.hostname=='127.0.0.1'):return r.abort()
  if 'zawodnik.html' not in u:return r.continue_()
  path=(W/'A4'/x.path.lstrip('/')).resolve()
  if path.is_relative_to(W/'A4') and path.is_file():return r.fulfill(path=path)
  r.abort()
 c.route('**/*',route)
 c.add_init_script('window.jShift=0;new PerformanceObserver(l=>l.getEntries().forEach(x=>window.jShift+=x.value)).observe({type:"layout-shift",buffered:true})')
 p=c.new_page();p.set_default_timeout(5000);p.goto(u,wait_until='domcontentloaded')
 if 'zawodnik.html' not in u:
  p.locator('.osoby article',has=p.get_by_role('heading',name=person,exact=True)).get_by_role('button',name=role or ('Zawodnik' if person=='Filip' else 'Wejdź'),exact=True).click(timeout=15000)
  p.locator('.pf-view').first.wait_for(timeout=15000);p.wait_for_timeout(700)
 else:p.wait_for_timeout(800)
 return p
def click(p,s):p.get_by_role('button',name=re.compile(s,re.I)).filter(visible=True).first.click();p.wait_for_timeout(450);wait_text(p)
def body(p):return p.locator('body').inner_text()

def wait_text(p,include=None):
 for _ in range(90):
  s=body(p)
  if (not include or include in s) and not re.search('Czekam na odpowiedź|Aktualizuję…|Sprawdzam plan…',s):return
  p.wait_for_timeout(300)
 raise TimeoutError(include or 'Ładowanie')
