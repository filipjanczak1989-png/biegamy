from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import sys,os,json,threading,functools
d=Path('one/czeslaw/alive').resolve()
b=(d/'full/wieslaw.glb').read_bytes()
g=json.loads(b[20:20+int.from_bytes(b[12:16],'little')])
nodes=g['nodes']
j={nodes[i]['name']:i for i in g['skins'][0]['joints']}
for side in ['r','l']:
 chain=lambda i:[nodes[n]['name'] for n in nodes[j[i]]['children']]
 print(side,chain('hand_'+side))
 for finger in ['index','thumb','pinky','middle','ring']:
  prev='hand_'+side
  for x in range(1,4):
   name=f'{finger}_0{x}_{side}'
   assert name in chain(prev) and name in j
   prev=name
assert not (d/'manifest.json').exists()
s=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(d)))
threading.Thread(target=s.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(s.server_port)+'/'
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],args=['--enable-unsafe-swiftshader'])
 p=br.new_page()
 refused=[]
 p.route('**/*',lambda r:r.continue_() if r.request.url.startswith((base,'blob:','data:')) else (refused.append(r.request.resource_type),r.abort()))
 p.on('pageerror',lambda e: print('ERROR',e))
 p.goto(base+'pokaz/?wariant='+('lite' if len(sys.argv)>1 else 'full'))
 p.wait_for_function('!!window.proba?.p',timeout=60000)
 def snap(n):
  p.wait_for_timeout(550)
  p.locator('#postac').screenshot(path='/tmp/odrzucony-'+n+'.png',timeout=9000)
 print(p.inner_text('#stanpostaci'))
 print('wariant',p.locator('#wariant [aria-pressed=true]').inner_text())
 if p.locator('#wariant [aria-pressed=true]').get_attribute('data-w')=='full':
  p.click('#kadr [data-w=postac]')
  for k in ['rozlozone','piatka','licz5']:
   p.click('#gesty [data-w='+k+']')
   snap(k)
  p.click('#kadr [data-w=twarz]')
  for k in ['radosc','troska']:
   p.click('#stany [data-w='+k+']')
   snap(k)
 if True:
  p.evaluate("""()=>{window.calls=[];for(let op of ['usta','mow','pauza','stan','zwolnij']){let old=proba.p[op];proba.p[op]=function(...args){calls.push([op,args]);return old.apply(this,args)}}}""")
  p.locator('#kwestie button').first.click()
  p.wait_for_timeout(5000 if len(sys.argv)>1 else 1700)
  print('codec',p.evaluate("[proba.audio.readyState,proba.audio.error?.message,proba.audio.canPlayType('audio/mp4')]",))
  print('audio',p.evaluate('[proba.audio.currentTime,proba.audio.duration,proba.audio.paused]'))
  p.click('#stany [data-w=spoczynek]')
  p.click('#pauza')
  p.click('#pauza')
 for w in ['lite','static','text']:
  p.evaluate('w=>proba.zmien(w)',w)
  print(w,p.inner_text('#stanpostaci'))
 print('zewnętrzne',refused,'wywołania',p.evaluate('window.calls'))
 br.close()
s.shutdown()
