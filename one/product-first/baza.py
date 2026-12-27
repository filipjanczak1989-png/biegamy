from pathlib import Path
import tempfile,sys,os,json,time,re
from playwright.sync_api import sync_playwright
import subprocess
from subprocess import Popen,PIPE,STDOUT
from playwright.sync_api import expect
def gotowe(p):
    expect(p.locator('[aria-busy=true]')).to_have_count(0, timeout=20000)
    expect(p.locator('[inert]')).to_have_count(0, timeout=20000)

class Serwer:
    """Żywe studio w osobnym procesie, na tym samym katalogu. zabij() to nagły koniec, jak odcięty prąd: bez pożegnania i bez zapisu w ostatniej chwili."""
    def __init__(self, katalog):
        self.katalog, self.proces = katalog, None
    def postaw(self):
        global url
        director = os.getenv('BM_PF_DIRECTOR') == '1'
        polecenie = ['node', '--no-warnings', 'one/product-first/director.mjs'] if director else ['node', '--no-warnings','--import='+str(Path(__file__).resolve().with_name('obsada.mjs')), 'one/zywe/start.mjs']
        self.proces = Popen(polecenie, cwd=GLOWNY, env={**os.environ, 'BM_DIRECTOR_HOME': self.katalog, 'BM_ZYWE': self.katalog}, stdin=PIPE, stdout=PIPE, stderr=STDOUT, text=True, encoding='utf-8',
                            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        wydruk = []
        for linia in self.proces.stdout:
            wydruk.append(linia.strip())
            if linia.startswith('http://127.0.0.1:'):
                break
        adres = re.match(r'http://127\.0\.0\.1:\d+', wydruk[-1] if wydruk else '')
        assert adres, wydruk
        url = adres.group(0) + '/'
    def zabij(self):
        self.proces.kill()
        self.proces.wait(20)
    def zamknij(self):
        if self.proces.poll() is None:
            self.proces.stdin.close()
            try:
                self.proces.wait(20)
            except subprocess.TimeoutExpired:
                self.proces.kill()

GLOWNY=Path.cwd()
tmp=tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
srv=Serwer(tmp.name)
srv.postaw()
pw=sync_playwright().start()
b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],args=['--disable-background-networking','--enable-unsafe-swiftshader'])
out=Path(os.environ['DOWODY']);out.mkdir(parents=True,exist_ok=True)
errors=[]
def new():
 ctx=b.new_context(viewport={'width':1280,'height':820},timezone_id='Europe/Warsaw',locale='pl-PL',record_video_dir=str(out) if os.getenv('FILM') else None,record_video_size={'width':1280,'height':820})
 ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('http://127.0.0.1:', 'data:', 'blob:')) else r.abort())
 p=ctx.new_page()
 p.set_default_timeout(5000)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:140]) if e.type=='error' else None)
 p.goto(url)
 return p
def wait(p,n=200):
 p.wait_for_timeout(n)
 gotowe(p)
def click(p,name):
 p.get_by_role('button',name=name,exact=True).filter(visible=True).first.click()
 wait(p)
def login(p,name):
 p.locator('.osoby article',has=p.get_by_role('heading',name=name,exact=True)).get_by_role('button',name='Wejdź',exact=True).click()
 p.wait_for_selector('header select')
 wait(p)
def menu(p,name):
 c=p.locator('.sig-nawigacja button,.sig-menu button').filter(has_text=re.compile('^'+re.escape(name)+'$'))
 if not c.filter(visible=True).count():click(p,'Całe menu')
 c.filter(visible=True).first.click()
 wait(p)
def body(p):return p.locator('body').inner_text()
def buttons(p):return p.locator('button:visible').all_inner_texts()
def done():
 for ctx in b.contexts:ctx.close()
 b.close()
 pw.stop()
 srv.zamknij()
 tmp.cleanup()
