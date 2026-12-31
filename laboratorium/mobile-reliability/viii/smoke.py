from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,os,subprocess,json
root=Path(os.environ['d'])/'vi-alive'
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 server=subprocess.Popen(['node','server.mjs'],cwd=root,stdout=subprocess.PIPE,text=True,env={'PATH':os.environ['PATH'],'LOCALAPPDATA':tmp,'HOME':tmp})
 try:
  origin=server.stdout.readline().split()[0]
  assert origin.startswith('http://127.0.0.1:')
  b=pw.chromium.launch(executable_path='/usr/bin/chromium')
  p=b.new_page()
  p.set_default_timeout(10000)
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
  p.add_init_script("""window.hardware=0
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{hardware++;throw Error('mic')}
  window.SpeechRecognition=window.webkitSpeechRecognition=class{constructor(){hardware++;throw Error('mic')}}
  if(window.speechSynthesis)window.speechSynthesis.speak=()=>{hardware++;throw Error('tts')}""")
  p.goto(origin);p.wait_for_selector('h1')
  p.goto(origin+'/rozmowa.html');p.wait_for_selector('#talk:enabled')
  p.click('#write summary');p.fill('#message','Co jutro w planie?');p.press('#message','Enter')
  p.wait_for_selector('body[data-voicing]')
  p.context.set_offline(True);p.wait_for_timeout(450)
  assert p.evaluate('!document.body.dataset.voicing')
  p.context.set_offline(False);p.reload();p.wait_for_selector('#talk:enabled')
  p.click('#talk');p.wait_for_selector('#joke:visible');p.click('#joke');p.wait_for_selector('body[data-voicing]')
  p.click('#stop');p.wait_for_timeout(1200)
  r=p.evaluate("""async()=>{const {ucho,usta}=await import('/visual.mjs');return {hardware,mic:ucho.aktywne(),playing:!!usta.mowi(),spoken:usta.powiedziane.length}}""")
  print(json.dumps(r))
  assert not any([r['hardware'],r['mic'],r['playing']]) and r['spoken']==1
  b.close()
 finally:
  server.terminate();server.wait()
