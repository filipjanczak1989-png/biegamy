"""Lokalny Director z syntetycznym profilem. Symulowane Web Speech i źródło audio."""
from playwright.sync_api import sync_playwright
import sys,os,urllib.parse
url=sys.argv[1]
assert urllib.parse.urlparse(url).hostname=='127.0.0.1'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport=dict(width=1366,height=768))
 p.on('pageerror',lambda e: print('JS',e))
 p.set_default_timeout(7000)
 p.add_init_script("""window.starts=0;window.said=[];window.cancelled=0
 window.SpeechRecognition=class {
 static async available(){return 'available'}
 set processLocally(x){this.local=x} get processLocally(){return this.local}
 start(track){window.r=this;window.track=track;starts++;this.onstart()}
 abort(){}
 }
 window.pl=true
 speechSynthesis.getVoices=()=>[{voiceURI:'remote',lang:'pl',localService:false},...pl?[{voiceURI:'test',localService:true,lang:'pl-PL',name:'PL'}]:[]]
 window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}
 speechSynthesis.speak=u=>{if(track.readyState!=='ended')throw Error('mikrofon');window.u=u;said.push([u.voice.voiceURI,u.text]);u.onstart()}
 speechSynthesis.cancel=()=>cancelled++
 window.final=()=>{const a=[{transcript:'Co mam jutro w planie?'}];a.isFinal=true;r.onresult({results:[a]});r.onend();r.onend()}
 """)
 def czekaj(expr):
  for i in range(80):
   if p.evaluate(expr):return
   p.wait_for_timeout(75)
  raise AssertionError(expr)
 if '--baza' in sys.argv:
  import subprocess
  for f in ('widok-czeslawa.mjs','mowa.mjs'):
   data=subprocess.check_output(['git','show','6dc69308:one/'+f])
   p.route('**/'+f,lambda r,req,data=data:r.fulfill(body=data,content_type='text/javascript'))
 p.goto(url);p.locator('button').nth(1).click()
 p.locator('.pf-nav').get_by_text('Wiesław',exact=True).click()
 mic=p.locator('.cz-glos button')
 pole=p.locator('.cz-pisz input')
 mic.click();czekaj('starts===1')
 p.evaluate("r.onresult({results:[[{transcript:'Co mam'}]]})")
 assert pole.input_value()=='Co mam' and p.evaluate('said.length===0')
 n=p.locator('[data-kto=czlowiek]').count()
 p.evaluate('final()');p.wait_for_timeout(1450)
 print('One',p.locator('.cz-dymek').last.inner_text()[:100],'TTS',p.evaluate('said'),flush=True)
 assert p.locator('[data-kto=czlowiek]').count()==n+1
 if '--baza' in sys.argv:
  assert p.evaluate("said.length===0&&track.readyState==='ended'")
  sys.exit()
 assert p.evaluate("said.length===1&&said[0][0]==='test'&&track.readyState==='ended'")
 p.evaluate('u.onend()');p.wait_for_timeout(700);assert p.evaluate('starts===1')
 print(p.evaluate("async()=> (await import('/mowa.mjs')).stanProby()"))
 pole.fill('Jaki trening dzisiaj?');pole.press('Enter');p.wait_for_timeout(800);assert p.evaluate('said.length===1')
 p.get_by_role('button',name='Ustawienia rozmowy').click()
 p.get_by_text('Rozpocznij rozmowę swobodną',exact=True).click()
 czekaj('starts===2');p.evaluate('final()');czekaj('said.length===2')
 p.wait_for_timeout(650);assert p.evaluate('starts===2')
 p.evaluate('u.onend()');czekaj('starts===3')
 p.evaluate('final()');czekaj('said.length===3')
 mic.click();p.evaluate('u.onend()');p.wait_for_timeout(800);assert p.evaluate('starts===3&&cancelled===1')
 p.evaluate("pl=false;speechSynthesis.dispatchEvent(new Event('voiceschanged'))")
 mic.click();czekaj('starts===4');p.evaluate('final()');p.wait_for_timeout(900)
 print('brak PL',p.locator('.cz-kontekst').inner_text())
 assert 'Brak lokalnego głosu' in p.locator('.cz-kontekst').inner_text() and p.evaluate('said.length===3')
 mic.click();czekaj('starts===5')
 p.evaluate("r.onresult({results:[[{transcript:'Dokończ jutro'}]]});r.onerror({error:'network'});r.onend()")
 assert pole.input_value()=='Dokończ jutro' and p.evaluate("track.readyState==='ended'&&said.length===3")
 print('Szkic po błędzie STT zachowany')
 pole.fill('')
 mic.click();czekaj('starts===6')
 q=b.new_page();q.bring_to_front();p.wait_for_timeout(500);print('visibility',p.evaluate('document.visibilityState'))
 if not p.evaluate('document.hidden'):
  print('syntetyczne visibilitychange');p.evaluate("Object.defineProperty(document,'hidden',{value:true});document.dispatchEvent(new Event('visibilitychange'))")
 czekaj("track.readyState==='ended'")
 print('OK')
