"""Sama podmiana wiechu.mjs i wiechu.css w wydaniu Wicedyrektora: jego łatki, jego bramka oracle.mjs, prawdziwa przeglądarka.
python proba-oracle.py <One 4ea4f9fa> . Zastępnik Tailscale (nagłówki osoby i hosta) działa tylko w tej próbie, na 127.0.0.1."""
import http.client,json,os,shutil,subprocess as sp,sys,tempfile,threading,time
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
TU=Path(__file__).resolve().parent;ONE=Path(sys.argv[1]).resolve();ORA=ONE/'laboratorium/wicedyrektor/oracle';NODE=os.getenv('BM_NODE','node');HOST='one.test.ts.net'
sys.path.insert(0,str(ORA));from adapter import adapt
class Most(BaseHTTPRequestHandler):
  def log_message(s,*a):pass
  def idz(s):
    n={k.lower():v for k,v in s.headers.items()};n.update({'host':HOST,'tailscale-user-login':'test'})
    if 'origin' in n:n['origin']='https://'+HOST
    c=http.client.HTTPConnection('127.0.0.1',47313,timeout=30);c.request(s.command,s.path,s.rfile.read(int(n.get('content-length',0))),n);
    try:r=c.getresponse();b=r.read()
    except (http.client.HTTPException,OSError):return s.send_error(502)
    s.send_response(r.status)
    for k,v in r.getheaders():
      if k.lower() not in('transfer-encoding','connection','content-length'):s.send_header(k,v)
    s.send_header('content-length',str(len(b)));s.end_headers();s.wfile.write(b)
  do_GET=do_POST=do_HEAD=do_OPTIONS=do_PUT=do_PATCH=idz
def proba(b,url,jest):
  p=b.new_context(viewport={'width':390,'height':800},locale='pl-PL').new_page();p.set_default_timeout(12000);p.goto(url);p.locator('.osoba').get_by_text('Julia',exact=True).click();p.get_by_label('Hasło',exact=True).filter(visible=True).first.fill('proba-biegamy-1');p.keyboard.press('Enter');p.wait_for_selector('main h1')
  k=p.locator('nav.pf-nav');k.get_by_role('button',name='Trening',exact=True).click();p.get_by_role('button',name='Historia',exact=True).filter(visible=True).first.click();w=p.locator('[data-trening]').first;w.wait_for();z=w.get_by_role('button',name='Zapytaj Wiesława o ten bieg')
  if not jest:expect(w.get_by_role('button',name='Co sądzisz o tym biegu?')).to_be_visible();expect(z).to_have_count(0);return print('Bez modułu: dziennik działa, przycisku Wiesława nie ma.')
  z.click();x=p.locator('#wiechu-live');x.locator('.wl-log>div').nth(1).wait_for();expect(x.locator('[data-czeka]')).to_have_count(0);print('Co sądzisz →',x.locator('.wl-log>div').last.inner_text().replace('\n',' '))
  for q,ma in [('a miesiąc temu?','Wtedy ('),('a gdybym pobiegł półmaraton?','rachunek')]:
    n=x.locator('.wl-log>div').count();x.get_by_label('Pytanie do Wiesława').fill(q);p.keyboard.press('Enter');x.locator('.wl-log>div').nth(n+1).wait_for();expect(x.locator('[data-czeka]')).to_have_count(0);t=x.locator('.wl-log>div').last.inner_text();assert ma in t,t;print(q,'→',t.replace('\n',' '))
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
  d=Path(d);r=d/'wydanie';shutil.copytree(ONE,r,ignore=shutil.ignore_patterns('laboratorium','.git'))
  s=sp.Popen([NODE,'--no-warnings',str(TU/'proba-serwer.mjs'),str(r),str(d/'k')],stdin=sp.PIPE,stdout=sp.PIPE);assert s.stdout.readline();s.terminate();s.wait(20)
  latki={'one/prywatne/ekran.mjs':(b'fetch(d.wydawca+sciezka',b"fetch('/konto-one'+sciezka"),'one/convergence/logowanie.mjs':(b'fetch(wydawca+sciezka',b"fetch((komputer?'/konto-one':wydawca)+sciezka")}
  for n,(a,z) in latki.items():t=(r/n).read_bytes();assert t.count(a)==1,n;(r/n).write_bytes(t.replace(a,z))
  shutil.copy(ORA/'oracle.mjs',r);m=ThreadingHTTPServer(('127.0.0.1',0),Most);threading.Thread(target=m.serve_forever,daemon=True).start();b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'))
  for jest in [False,True]:
    if jest:
      for n in ['one/pierwsze.mjs','one/sport-science/panel-biegu.mjs']:(r/n).write_bytes(adapt(n,(r/n).read_bytes()))
      for n in ['wiechu.mjs','wiechu.css']:shutil.copy(TU/'gotowe'/n,r)
    (r/'release.json').write_text(json.dumps({'wieslaw':jest,'version':'proba','sha':'0'*40}))
    o=sp.Popen([NODE,'oracle.mjs'],cwd=r,env={**os.environ,'ONE_HOST':HOST,'ONE_USERS':'test','ONE_DATA':str(d/'k/dom')},stdout=sp.PIPE)
    try:assert b'gotowe' in o.stdout.readline();proba(b,'http://127.0.0.1:%d/'%m.server_port,jest)
    finally:
      for c in b.contexts:c.close()
      o.terminate();o.wait(20)
  b.close();print('Próba przeszła.')
