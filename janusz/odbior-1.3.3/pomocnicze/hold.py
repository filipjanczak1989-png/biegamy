"""Osobny Chromium na wirtualnym ekranie. Bez emulacji fokusu i widoczności."""
from monitor import *
from websockets.sync.client import connect
import base64
out=W/sys.argv[2];out.mkdir()
root=W/sys.argv[1]
assert not git(root,'status','--porcelain','--','one')
with tempfile.TemporaryDirectory() as h,tempfile.TemporaryDirectory() as profile,(out/'native.jsonl').open('x') as f:
 def log(event,**kw):print(json.dumps(dict(event=event,ms=round(time.time()*1000),**kw),ensure_ascii=False),file=f,flush=True)
 shutil.copytree(W/'seeds4'/sys.argv[1],h,dirs_exist_ok=True)
 with studio(root,h) as u:
  log('start',sha=git(root,'rev-parse','HEAD'))
  proc=sp.Popen(['/usr/bin/chromium','--user-data-dir='+profile,'--remote-debugging-port=0','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--no-first-run','--no-default-browser-check','--no-sandbox','--disable-dev-shm-usage','--window-size=1366,850',u])
  try:
   port=Path(profile)/'DevToolsActivePort'
   for _ in range(150):
    if port.exists():break
    time.sleep(.1)
   number,path=port.read_text().splitlines()[:2]
   with connect('ws://127.0.0.1:'+number+path,max_size=10000000) as sock:
    seq=0;pending=[]
    def send(method,params=None,s=None):
     global seq
     seq+=1;msg=dict(method=method,id=seq,params=params or {})
     if s:msg['sessionId']=s
     sock.send(json.dumps(msg))
     while True:
      r=json.loads(sock.recv(timeout=12))
      if r.get('method')=='Fetch.requestPaused':
       req=r['params'];pending.append(req['requestId'])
       log('pause',op=json.loads(req['request'].get('postData','{}')).get('typ'))
      if r.get('id')==seq:
       if 'error' in r:raise RuntimeError(r['error'])
       return r['result']
    time.sleep(2)
    target=next(t['targetId'] for t in send('Target.getTargets')['targetInfos'] if t['type']=='page' and t['url'].startswith(u))
    s=send('Target.attachToTarget',dict(targetId=target,flatten=True))['sessionId']
    def js(code):
     r=send('Runtime.evaluate',dict(expression=code,returnByValue=True),s)
     if 'exceptionDetails' in r:raise ValueError(r['exceptionDetails']['text'])
     return r['result'].get('value')
    for _ in range(50):
     if js("!!document.querySelector('.osoby article')"):break
     time.sleep(.3)
    log('choices',value=js("[...document.querySelectorAll('.osoby article')].map(e=>e.innerText.slice(0,120))"))
    js("""[...[...document.querySelectorAll('.osoby article')].find(x=>x.textContent.includes('Filip')).querySelectorAll('button')].find(x=>x.textContent.trim()==='Zawodnik').click()""")
    for _ in range(60):
     if js("!!document.querySelector('.pf-view')"):break
     time.sleep(.4)
    time.sleep(2)
    status="""(()=>{let e=document.querySelector('.pf-view');return [Date.now(),document.hidden,e?.checkVisibility({visibilityProperty:true}),e?.innerText.length,document.body.classList.contains('ukryte')]})()"""
    def snap(key):
     image=send('Page.captureScreenshot',dict(format='jpeg',quality=82),s)
     (out/(key+'.jpg')).write_bytes(base64.b64decode(image['data']))
    log('before',value=js(status));snap('before')
    for i,delay in enumerate([0,180,500,1300,0]):
     other=send('Target.createTarget',dict(url='about:blank',newWindow=False))['targetId']
     send('Target.activateTarget',dict(targetId=other));time.sleep(.8)
     log('away',cycle=i,delay=delay,value=js(status))
     if delay:send('Fetch.enable',dict(patterns=[dict(urlPattern='*/v1',requestStage='Response')]),s)
     send('Target.activateTarget',dict(targetId=target));t0=time.monotonic()
     log('back',cycle=i,value=js(status))
     time.sleep(.12);log('capture',cycle=i,value=js(status));snap(str(i))
     for _ in range(55):
      v=js(status);log('sample',cycle=i,value=v)
      if delay and pending and time.monotonic()-t0>=delay/1000:
       send('Fetch.disable',{},s);pending.clear();log('release',cycle=i)
      if v[2] and not v[1] and (not delay or time.monotonic()-t0>=delay/1000+.1):break
      time.sleep(.04)
     if delay:send('Fetch.disable',{},s);pending.clear()
     send('Target.closeTarget',dict(targetId=other));time.sleep(2)
    snap('after')
  finally:
   proc.terminate();proc.wait(timeout=12)
