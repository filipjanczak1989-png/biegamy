from monitor import *
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import threading
BASE="""<!doctype html><meta charset="utf-8"><style>
html{background:#08090b;color:white;font:24px sans-serif}
body{margin:0} header{padding:18px;background:#282c36} main{padding:45px}
article{min-height:180px;background:#20313c;margin:18px 0;padding:24px;border-left:8px solid orange}
input{font-size:28px;padding:12px}
</style><header>Janusz IV • test syntetyczny</header>
<main data-ekran="Dzisiaj"><h1>Dobry wieczór, Filip</h1>
<input value="ustalony opis testowy">
<div id="alert"></div><section></section></main>
<script>
const main=document.querySelector('main'),field=document.querySelector('input'),statusBox=document.querySelector('#alert')
document.querySelector('section').innerHTML='<article>Plan i historia treningów • 8 km<br>Treść kontrolna • 5 km w dzienniku • brak danych prywatnych. Dzisiaj i jutro.</article>'.repeat(6)
field.focus()
</script>"""
FAULTS={
 'dark':'void 0',
 'black':"const e=document.createElement('div');e.style='position:fixed;inset:0;background:#000;z-index:111';document.body.append(e);setTimeout(()=>e.remove(),500)",
 'blank':"const e=document.createElement('div');e.style='position:fixed;inset:0;background:white;z-index:111';document.body.append(e);setTimeout(()=>e.remove(),500)",
 'missing':"main.style.visibility='hidden';setTimeout(()=>main.style.visibility='',520)",
 'reload':"if(!sessionStorage.used){sessionStorage.used='1';location.reload()}",
 'rebuild':"let n=0,id=setInterval(()=>{let s=document.querySelector('section');s.replaceWith(s.cloneNode(true));if(++n===5)clearInterval(id)},650)",
 'focus':'field.blur()',
 'text':"field.value=''",
 'jump':"scrollTo(0,480)",
 'wait':"let n=0,id=setInterval(()=>{statusBox.innerText='Czekam na odpowiedź';setTimeout(()=>statusBox.innerText='',410);if(++n===4)clearInterval(id)},780)",
 'requests':"let n=0,id=setInterval(()=>{fetch('/poll');if(++n===12)clearInterval(id)},160)",
 'screen':"main.dataset.ekran='Profil';main.querySelector('h1').innerText='Profil'",
 'stuck':"statusBox.innerText='Ładowanie…'"
}
if __name__=='__main__':
 root=W/sys.argv[1];root.mkdir()
 class Server(BaseHTTPRequestHandler):
  def log_message(self,*a):pass
  def do_GET(self):
   f=root/(urlparse(self.path).path.strip('/')+'.html')
   if f.parent!=root or not f.exists():self.send_response(204);self.end_headers();return
   self.send_response(200);self.send_header('Content-type','text/html;charset=utf-8');self.end_headers();self.wfile.write(f.read_bytes())
 srv=ThreadingHTTPServer(('127.0.0.1',0),Server)
 threading.Thread(target=srv.serve_forever,daemon=True).start()
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium')
  for case,js in FAULTS.items():
   (root/(case+'.html')).write_text(BASE+'<script>window.inject=()=>{'+js+'}</script>')
   def inject(p,log):
    p.wait_for_timeout(1700)
    log('fault',case=case)
    p.evaluate('()=>{window.inject()}')
   try:monitor(b,f'http://127.0.0.1:{srv.server_port}/{case}',root/case,'synthetic',14 if case=='stuck' else 6.5,'control',inject)
   except Exception as e:print(case,str(e)[:200],flush=True)
  b.close()
 srv.shutdown()
