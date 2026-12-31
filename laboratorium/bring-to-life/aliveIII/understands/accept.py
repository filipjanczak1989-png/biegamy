from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json
url=os.environ['LAB']
errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--js-flags=--max-old-space-size=96'])
 for width,height,scale in [(1366,584,1),(360,800,1),(360,800,2),(1366,584,2)]:
  if os.getenv('CASE') and os.getenv('CASE')!=f'{width}-{scale}':continue
  p=b.new_page(viewport=dict(width=width,height=height),is_mobile=width==360,has_touch=width==360,reduced_motion='reduce' if scale==2 else 'no-preference')
  p.set_default_timeout(7000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
  p.add_init_script("""Object.defineProperty(navigator,'deviceMemory',{value:4})
  window.calls=0
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{calls++;throw Error('mic')}
  window.SpeechRecognition=window.webkitSpeechRecognition=class{constructor(){calls++;throw Error('mic')}}
  if(window.speechSynthesis)window.speechSynthesis.speak=()=>{calls++;throw Error('tts')}""")
  c=p.context.new_cdp_session(p)
  if width==360:c.send('Emulation.setCPUThrottlingRate',{'rate':4})
  def go(path=''):
   p.goto(url+'/'+path)
   p.wait_for_selector('h1')
   p.evaluate('n=>document.documentElement.style.fontSize=n+"%"',scale*100)
  def shot(name,axe=False):
   p.wait_for_timeout(140)
   over=p.evaluate('document.documentElement.scrollWidth-innerWidth')
   assert over<=0,(width,scale,name,over)
   assert p.evaluate('calls===0') and not errors,errors
   if scale==1 or name in ('day','team','alive','stop'):
    p.screenshot(path=f'{width}-{scale}-{name}.png',full_page=True)
   if axe and width==1366 and scale==1:
    p.evaluate(Path(os.environ['AXE_JS']).read_text())
    issues=p.evaluate('async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])')
    print(name,'axe',issues)
    assert not issues
  def click(selector):
   p.click(selector)
   p.wait_for_timeout(110)
  go();shot('day',True)
  for route in ['week','brief','guard','watch','explain','confirm','review','privacy','late','studio']:
   p.evaluate('r=>location.hash=r',route)
   p.wait_for_timeout(100)
   shot(route)
  click('[href="#team"]');shot('team',True)
  for size in ('50','100','500'):
   p.select_option('#size',size)
   assert p.inner_text('#count').startswith(size+' ')
   assert 'Pilne' in p.inner_text('.ticket:first-child')
   print(width,scale,size,p.inner_text('#count'),p.evaluate('Array.from(document.querySelectorAll(".ticket")).filter(e=>e.getBoundingClientRect().bottom<=innerHeight).length'))
  p.select_option('#filter','1')
  click('#next')
  p.evaluate('scrollTo(0,480)')
  p.wait_for_timeout(350)
  target=p.locator('.ticket').nth(8)
  href=target.get_attribute('href')
  target.click()
  p.wait_for_selector('#open')
  shot('conflict',True)
  assert 'Alarm 112' not in p.inner_text('body')
  p.go_back();p.wait_for_selector('#tickets')
  p.wait_for_timeout(300)
  sc=p.evaluate('scrollY')
  assert p.input_value('#filter')=='1' and p.locator('.ticket').nth(8).get_attribute('href')==href
  p.reload();p.wait_for_selector('#tickets');p.wait_for_timeout(250)
  print('F5 scroll',sc,p.evaluate('scrollY'))
  assert abs(p.evaluate('scrollY')-sc)<2 and sc>0
  assert p.input_value('#size')=='500' and p.input_value('#filter')=='1'
  click('#tickets [href="'+href+'"]');click('#open');p.fill('#draft','Kontrola 607')
  click('#expire');shot('locked')
  assert not p.locator('textarea').count()
  click('#same');assert p.input_value('#draft')=='Kontrola 607'
  click('#revoke');p.wait_for_selector('#tickets')
  p.evaluate('r=>location.hash=r',href)
  p.wait_for_selector('text=Brak dostępu')
  go('#review')
  p.context.set_offline(True);click('#request')
  assert 'Nie wysłano' in p.inner_text('#result')
  p.context.set_offline(False);click('#request')
  p.wait_for_selector('text=oczekuje na ocenę')
  go('rozmowa.html');p.wait_for_selector('#talk:enabled')
  p.select_option('#lite','full') if scale==1 and width>400 else None
  shot('alive',True)
  click('#sample');p.wait_for_selector('body[data-voicing]')
  shot('long')
  if scale==2:assert p.evaluate('!document.querySelector(".mouth").getAnimations().length')
  click('#talk');assert p.evaluate('!document.body.dataset.voicing')
  click('#write summary');p.fill('#message','Co jutro w planie?');p.press('#message','Enter')
  p.wait_for_selector('body[data-voicing]');shot('typed')
  p.context.set_offline(True);p.wait_for_timeout(300)
  assert p.evaluate('!document.body.dataset.voicing')
  p.context.set_offline(False);p.wait_for_selector('#sample:visible')
  click('#sample');p.wait_for_selector('body[data-voicing]')
  p.evaluate("document.dispatchEvent(new Event('freeze'))")
  p.wait_for_timeout(300)
  p.evaluate("document.dispatchEvent(new Event('resume'))")
  p.wait_for_timeout(450)
  print('after simulated freeze',p.evaluate('[document.visibilityState,document.body.dataset.voicing]'))
  assert p.evaluate('!document.body.dataset.voicing')
  p.reload();p.wait_for_selector('#talk:enabled')
  assert p.evaluate('!document.body.dataset.voicing')
  p.evaluate('n=>document.documentElement.style.fontSize=n+"%"',scale*100)
  click('#talk');p.wait_for_selector('#joke:visible')
  shot('listen');click('#joke');p.wait_for_selector('body[data-voicing]');shot('joke')
  click('#stop');shot('stop')
  assert p.evaluate('!document.body.dataset.voicing&&!document.querySelector(".coach").getAnimations({subtree:true}).length')
  print('PASS',width,scale)
  p.close()
