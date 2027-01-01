"""Wyłącznie lokalne zasoby, awaria kanału pomiaru lub danych Centrum."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import tempfile,subprocess as sp,sys
here=Path(__file__).resolve().parent
def snapshot(b,src,name,after):
 p=b.new_page(viewport={'width':390,'height':844},locale='en-US',service_workers='block')
 url='http://127.0.0.1:4333/'
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def local(r):
    path=r.request.url.removeprefix(url) or 'index.html'
    f=src/path
    if r.request.method!='GET' or not f.resolve().is_relative_to(src) or not f.is_file():return r.abort()
    r.fulfill(path=f,**({'content_type':'text/javascript'} if f.suffix=='.mjs' else {}))
 p.route('**/*',local)
 if name=='telefon':
    p.add_init_script('window.NativeRun={wyslij:()=>JSON.stringify({v:1,ok:false,powod:"ServiceUnavailable"})}')
 p.goto(url)
 expected=('Nie udało się odczytać stanu treningu' if after else 'ServiceUnavailable') if name=='telefon' else ('Centrum niedostępne' if after else 'Centrum offline')
 expect(p.get_by_text(expected,exact=False).first).to_be_visible()
 if after:assert 'ServiceUnavailable' not in p.locator('body').inner_text()
 assert not errors,errors
 p.screenshot(path=str(here/'galeria'/(name+('-po' if after else '-przed')+'.png')))
 print(name,after,expected)
 p.close()
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for name,base,src in [('telefon','9ff22dfc83342cc5f27809fb4989ec464fb867cd',Path(sys.argv[1])),('centrum','52bb9d1db43859ea8beba84226b2e279f93d918c',Path(sys.argv[2]))]:
    for after in [False,True]:
        dest=Path(d)/name/str(after)
        dest.mkdir(parents=True)
        if name=='telefon':
            sp.run(['node','native-run/aplikacja/zloz.mjs',dest/'app'],cwd=src,check=True)
            dest=dest/'app'
            target='native-run/aplikacja/trening.mjs'
            if not after:(dest/'trening.mjs').write_bytes(sp.check_output(['git','show',base+':'+target],cwd=src))
        else:
            for n in ('index.html','app.js','styl.css'):
                target='one/delivery/'+n
                (dest/n).write_bytes((src/target).read_bytes() if after else sp.check_output(['git','show',base+':'+target],cwd=src))
        snapshot(b,dest,name,after)
