from pathlib import Path
import runpy, sys, json, base64, secrets, subprocess
from datetime import datetime,timedelta
from playwright.sync_api import sync_playwright,expect
source=Path('../../../one/prywatne/proba-domu.py').resolve()
helpers=runpy.run_path(str(source),run_name='m3_lab')
class S:
    url='https://one.test.ts.net/'
relay=subprocess.Popen(['docker','exec','-i',sys.argv[1],'/emu','/usr/local/bin/node','--input-type=module','-e',Path('lab/relay.mjs').read_text()],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
import http.server, threading, queue, ssl, tempfile
pending={}
lock=threading.Lock()
class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def do_GET(self):
        if self.headers.get("Host")!=S.url[8:-1] or not self.path.startswith("/") or self.path.startswith("//"):
            return self.send_error(403)
        if self.headers.get("Origin",S.url[:-1])!=S.url[:-1]:
            return self.send_error(403)
        headers={k.lower():v for k,v in self.headers.items() if k.lower() in ("authorization","apikey","content-type","accept")}
        if self.headers.get('Origin'):headers['origin']='https://one.test.ts.net'
        payload=self.rfile.read(int(self.headers.get("Content-Length",0)))
        token=secrets.token_hex(12)
        response=queue.Queue()
        msg=dict(id=token,path=self.path,method=self.command,headers=headers,body=base64.b64encode(payload).decode())
        with lock:
            pending[token]=response
            relay.stdin.write(json.dumps(msg)+'\n')
            relay.stdin.flush()
        try:
            reply=response.get(timeout=60)
            self.send_response(reply['status'])
            for k,v in reply['headers'].items():
                if k not in ('transfer-encoding','connection','keep-alive'):self.send_header(k,v)
            self.end_headers()
            self.wfile.write(base64.b64decode(reply['body']))
        except (BrokenPipeError,ConnectionResetError):pass
    do_POST=do_GET
def dispatch():
    for line in relay.stdout:
        msg=json.loads(line)
        with lock:pending.pop(msg['id']).put(msg)
threading.Thread(target=dispatch,daemon=True).start()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler)
S.url='https://127.0.0.1:'+str(server.server_port)+'/'
with tempfile.TemporaryDirectory() as d:
    subprocess.run(['openssl','req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',d+'/key','-out',d+'/cert'],stderr=subprocess.DEVNULL,check=True)
    ctx=ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(d+'/cert',d+'/key')
server.socket=ctx.wrap_socket(server.socket,server_side=True)
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 with sync_playwright() as pw:
    expect.set_options(timeout=90000)
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--ignore-certificate-errors','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    o=helpers['Okno'](b,S,390)
    p=o.p
    p.set_default_timeout(70000)
    p.on('pageerror',lambda e: print('Page error',str(e)[:80],flush=True))
    p.goto(S.url)
    p.wait_for_timeout(500)
    print('Panel konta',flush=True)
    try:o.zaloz('Adam',secrets.token_urlsafe(15))
    except Exception:
        print('Widok',p.locator('h1,h2,[role=alert]').all_text_contents()[:3],flush=True)
        raise
    print('Konto utworzone',flush=True)
    helpers['reczny'](o,'5','30',datetime.now()-timedelta(days=1))
    print('Formularz wysłany',flush=True)
    o.klik('Wiesław')
    d=p.locator('#wiechu-live')
    o.klik('Włącz Wiesława',d)
    d.locator('input').fill('Jakie miałem tempo?')
    d.locator('input').press('Enter')
    expect(d.locator('.wl-log p').last).to_contain_text('6:00')
    print(d.locator('.wl-log p').last.inner_text()[:250])
    o.klik('Wyłącz',d)
    expect(d).to_have_count(0)
    print('CHROMIUM OK')
    b.close()
finally:
 server.shutdown()
 relay.stdin.close()
 relay.wait(10)
