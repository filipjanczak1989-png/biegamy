"""Simulated Web Speech devices. No changes to the IV controller or adapter."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width,height,lite in [(1366,584,False),(360,800,True),(320,568,True)]:
  p=b.new_page(viewport=dict(width=width,height=height),is_mobile=lite,has_touch=lite,device_scale_factor=2 if lite else 1)
  p.set_default_timeout(6500)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  if lite:p.context.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':4})
  p.add_init_script(path=os.environ['AXE_JS'])
  p.add_init_script("""window.mics=0;window.words=[]
   class Ear{static available(){mics++;return Promise.resolve('available')}start(){mics++}stop(){}abort(){}}
   Ear.prototype.processLocally=false
   Object.defineProperty(window,'SpeechRecognition',{value:Ear})
   class Word extends EventTarget{constructor(t){super();this.text=t}}
   Object.defineProperty(window,'SpeechSynthesisUtterance',{value:Word})
   Object.defineProperty(window,'speechSynthesis',{value:{
    addEventListener(){},getVoices(){return ['Adam','Paulina','Remote'].map(name=>({lang:'pl-PL',name,localService:name!=='Remote'}))},
    cancel(){},speak(u){words.push(u);window.word=u}
   }})
   window.emit=type=>word.dispatchEvent(Object.assign(new Event(type),{charIndex:type==='boundary'?4:0,charLength:4}))
  """)
  p.goto(os.environ['LAB']+('/#lite' if lite else '/'))
  p.wait_for_selector('#talk:enabled')
  if width==320:p.evaluate("document.documentElement.style.fontSize='200%'")
  assert p.evaluate("document.body.dataset.finish==='O' && !document.getElementById('voices').innerText.includes('Remote')")
  p.screenshot(path=f'iv-{width}.png')
  p.click('#sound summary')
  p.select_option('#voices','Paulina')
  p.evaluate("""()=>{for(const [id,val] of [['speed',.85],['volume',.6]]){const el=document.getElementById(id);el.value=val;el.dispatchEvent(new Event('input'))}}""")
  p.screenshot(path=f'sound-{width}.png',full_page=True)
  assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
  issues=p.evaluate('async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])')
  print(width,'axe',issues)
  p.click('#sample')
  assert p.evaluate("word.voice.name==='Paulina' && word.rate===.85 && word.volume===.6 && !mics && !document.body.dataset.voicing")
  assert p.evaluate("""()=>{emit('start');return document.body.dataset.voicing==='yes' && document.querySelector('.mouth').getAnimations().length===1}""")
  assert 'Paulina' in p.inner_text('#speaker')
  p.click('#talk')
  p.evaluate("emit('start')")
  assert p.evaluate('!document.body.dataset.voicing && !mics')
  p.click('#write summary');p.fill('#message','Co dziś w planie?');p.press('#message','Enter')
  p.wait_for_function('()=>words.length===2')
  p.evaluate("emit('start')")
  assert p.evaluate("!mics && word.voice.name==='Paulina'")
  p.click('#preview')
  assert p.evaluate("document.body.dataset.finish==='A' && document.body.dataset.voicing==='yes'")
  p.click('#talk')
  p.click('#history')
  assert 'Co dziś w planie' in p.inner_text('#lines')
  p.keyboard.press('Escape')
  assert p.evaluate("document.querySelector('#speed').value==='0.85' && document.querySelector('#voices').value==='Paulina' && document.querySelector('#volume').value==='0.6'")
  p.select_option('#voiceMode','pisze');assert not p.is_visible('#talk')
  p.fill('#message','Co jutro w planie?');p.press('#message','Enter')
  p.wait_for_function("()=>document.querySelectorAll('#lines li').length===2")
  assert p.evaluate('words.length===2 && !mics')
  p.select_option('#voiceMode','pisze-glos');p.select_option('#voices','Adam')
  p.fill('#message','Co dziś w planie?');p.press('#message','Enter')
  p.wait_for_function('()=>words.length===3')
  assert p.evaluate("!mics && word.voice.name==='Adam'")
  p.click('#talk')
  p.click('#sample');p.evaluate("emit('start')")
  assert p.evaluate("word.voice.name==='Adam'")
  p.click('#stop');p.wait_for_timeout(400)
  p.evaluate("emit('resume')")
  assert p.evaluate("!document.body.dataset.voicing && !mics && !document.querySelector('#lines li')")
  assert 'Brak potwierdzenia' in p.inner_text('#receipt')
  assert not errors,errors
  print(width,'PASS simulation, test, typed, preview, history, muted reading, STOP')
  p.close()
