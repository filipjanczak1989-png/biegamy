from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import os,threading,signal,tempfile,uuid
class Page(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  src={'/':None,'/bank.mjs':Path(os.environ['Q'])/'one/convergence/bez-internetu.mjs','/kolejka.mjs':Path('kolejka.mjs')}
  if self.path not in src:return self.send_error(404)
  self.send_response(200)
  self.send_header('Content-type','text/html' if self.path=='/' else 'text/javascript')
  self.end_headers();self.wfile.write(src[self.path].read_bytes() if src[self.path] else b'<meta name="one-plan-alpha" content="tak">')
server=ThreadingHTTPServer(('127.0.0.1',0),Page)
threading.Thread(target=server.serve_forever,daemon=True).start()
key=uuid.uuid4().hex
def init(p,account='filip'):
 p.goto('http://127.0.0.1:%s/'%server.server_port)
 p.evaluate("""async ([kod,konto])=>{
 const {kolejka}=await import('/kolejka.mjs')
 window.tx=(await import('/bank.mjs')).transakcjaKopii
 window.t=Date.now()
 window.bank=await kolejka({owner:JSON.stringify(['one-szkic-1-','bm',konto,'zawodnik']),kod,aktywny:()=>true,transakcjaKopii:tx,teraz:()=>window.t})
 }""",[key,account])
 return p
with tempfile.TemporaryDirectory() as prof,sync_playwright() as pw:
 def boot():
  return pw.chromium.launch_persistent_context(prof,executable_path='/usr/bin/chromium',args=['--disable-background-networking','--disk-cache-size=1','--disable-gpu','--disable-component-update'])
 c=boot();p=init(c.pages[0]);c.set_offline(True)
 op=p.evaluate("""async()=>{const r=await bank.szkic({km:'7,315',min:'43',nagrody:false});await bank.zlec(r.op,1,{utc:1797958800000,metry:7315,czas:2580,wersja:0,potwierdzam:true});return r.op}""")
 assert p.evaluate("!['filip','7,315','7315'].some(x=>JSON.stringify(localStorage).includes(x))")
 c.set_offline(False);p.reload();init(p);assert p.evaluate('(async()=> (await bank.lista())[0].op)()')==op
 print('PASS offline reload')
 p.close() if len(c.pages)>1 else None
 for i in range(3):
  b=c.browser.new_browser_cdp_session()
  pid=next(x['id'] for x in b.send('SystemInfo.getProcessInfo')['processInfo'] if x['type']=='browser')
  assert ('--user-data-dir='+prof).encode() in Path('/proc/%s/cmdline'%pid).read_bytes().split(b'\0')
  with c.expect_event('close',timeout=15000):os.kill(pid,signal.SIGKILL)
  c=boot();p=init(c.pages[0])
  r=p.evaluate('bank.lista()')
  assert len(r)==1 and r[0]['op']==op and r[0]['fields']['nagrody']==False and r[0]['q']['metry']==7315
  print('PASS SIGKILL',i+1)
 b=init(c.new_page(),'kasia');assert b.evaluate('bank.lista()')==[]
 p.close();p=init(c.new_page());assert p.evaluate('bank.lista()')[0]['op']==op
 print('PASS closed tab, second account')
 assert p.evaluate("""async()=>{let orig=Storage.prototype.setItem
 try{Storage.prototype.setItem=()=>{throw new DOMException('test','QuotaExceededError')};await bank.szkic({km:'9'});return false}
 catch{return true}finally{Storage.prototype.setItem=orig}}""")
 assert len(p.evaluate('bank.lista()'))==1
 print('PASS quota exception, last committed row retained')
 awaitable='async()=>{await tx(s=>{s.wspolne=true})}'
 b.evaluate(awaitable)
 assert p.evaluate('async()=>{try{await bank.lista();return false}catch{return true}}')
 b.evaluate('async()=>{localStorage.removeItem("one-wspolne-urzadzenie");await tx(s=>{s.wspolne=false})}')
 assert p.evaluate('bank.lista()')==[]
 print('PASS shared in second tab and back')
 c.close()
