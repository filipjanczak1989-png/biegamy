from pathlib import Path
import os,json,subprocess
from playwright.sync_api import sync_playwright
out=Path(__file__).parent
from threading import Thread
from http.server import BaseHTTPRequestHandler,HTTPServer
class Panel(BaseHTTPRequestHandler):
 def do_GET(self):
  if self.path!='/':return self.send_error(404)
  self.send_response(200)
  self.send_header('Content-type','text/html; charset=utf-8')
  self.end_headers()
  self.wfile.write(Path('one/heritage/panel-ulicy.html').read_bytes())
host=HTTPServer(('127.0.0.1',0),Panel)
Thread(target=host.serve_forever,daemon=True).start()
src='http://127.0.0.1:'+str(host.server_port)+'/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],headless=True)
 p=b.new_page(viewport=dict(width=940,height=910))
 p.set_default_timeout(10000)
 p.route('**/*',lambda r:r.continue_() if r.request.url==src else r.abort())
 p.goto(src)
 for n,v in [('nazwa','Ulica stadionowa'),('org','bm'),('id','stadion'),('start','2026-03-01'),('koniec','2034-03-15'),('limit','10000'),('cel','25000'),('bieg','5000'),('grupy','[{"id":"a","nazwa":"Zespół testowy"}]'),('sponsorzy','[{"nazwa":"Sponsor testowy","tablica":true,"groszeKm":50,"limitGr":3000}]')]:
  p.locator('[name='+n+']').fill(v)
 p.check('[name=publikuj]')
 with p.expect_download() as d:p.click('button')
 d.value.save_as(out/'stadion.json')
 p.screenshot(path=out/'organizator.png',full_page=True)
 print(p.inner_text('[role=status]'))
 assert json.load(open(out/'stadion.json'))['okno']['celM']==25000
 subprocess.run(['node','one/heritage/ulica-cli.mjs',':memory:',out/'stadion.json','--zatwierdz'],check=True)
 print(p.evaluate("""()=>{let gl=document.createElement('canvas').getContext('webgl2');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"""))
