"""Próba portu systemowego. Zegar Playwright, zdarzenia słów z lokalnego eSpeak NG."""
from playwright.sync_api import sync_playwright
import json,os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 url=os.environ['LAB']
 p=b.new_page()
 p.goto(url);p.wait_for_selector('#talk:enabled');p.wait_for_timeout(650)
 print('Local Polish voices on this machine:',p.evaluate("speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('pl')).map(v=>v.name)"))
 p.screenshot(path='linux.png')
 p.close()
 p=b.new_page(viewport=dict(width=1366,height=584))
 p.clock.install()
 errors=[]
 p.on('pageerror',lambda e: errors.append(e.stack))
 p.add_init_script("""window.motions=0;window.lines=[];window.hits=0;window.miss=0
 const orig=Element.prototype.animate
 Element.prototype.animate=function(...a){if(this.matches('.mouth'))motions++;return orig.apply(this,a)}
 class Utterance extends EventTarget{constructor(text){super();this.text=text}}
 const syn=Object.assign(new EventTarget(),{speaking:false,paused:false,
 getVoices:()=>[{name:'Niedozwolony',localService:false,lang:'pl-PL'},{name:'Polski test',localService:true,lang:'pl-PL'}],
 speak(line){
  window.active=line
  lines.push([line.text,line.voice.name,line.rate,line.pitch])
 },
 cancel(){this.speaking=false;window.active=null}})
 Object.defineProperty(window,'speechSynthesis',{value:syn})
 Object.defineProperty(window,'SpeechSynthesisUtterance',{value:Utterance})
 window.fire=(type,i,n)=>{
  const u=active
  if(type==='start'||type==='resume')syn.speaking=true
  if(type==='end')syn.speaking=false
  const e=Object.assign(new Event(type),{name:'word',charIndex:i,charLength:n})
  const start=motions
  u.dispatchEvent(e);u['on'+type]?.(e)
  if(type==='boundary'){if(motions>start)hits++;else miss++}
 }""")
 p.goto(url);p.wait_for_selector('#talk:enabled')
 p.click('#sound summary')
 assert 'Niedozwolony' not in p.inner_text('#voices')
 p.screenshot(path='profiles.png',full_page=True)
 for key,d in json.load(open('timings.json')).items():
  p.select_option('#rhythm',key)
  p.evaluate("()=>{lines=[];hits=miss=motions=0;document.querySelector('#sample').click()}")
  p.clock.run_for(440)
  assert p.evaluate("motions===0&&!!active")
  time=0;pos=0
  for i,(ms,start,n) in enumerate(d['words']):
   p.clock.run_for(ms-time);time=ms
   if i==0 or start>=end:
    if i:p.evaluate("fire('end')")
    line,v,r,h=p.evaluate("lines.at(-1)")
    assert v=='Polski test' and (r,h)==(d['speed'],d['pitch']),(r,h)
    pos=start;end=start+len(line)
    p.evaluate("fire('start')")
   p.evaluate('([a,b])=>fire("boundary",a,b)',[start-pos,n])
  p.clock.run_for(d['ms']-time)
  p.evaluate("fire('end')")
  print(key,p.evaluate("({hits,miss,lines:lines.length})"),'delayed start and end')
  assert p.evaluate("hits===12&&!miss&&!active?.more&&!document.body.dataset.voicing&&!document.querySelector('.mouth').getAnimations().length")
 p.evaluate("document.querySelector('#sample').click();fire('start');fire('pause')")
 p.clock.run_for(2200)
 assert p.evaluate("!document.body.dataset.voicing&&!document.querySelector('.mouth').getAnimations().length")
 p.evaluate("fire('resume');window.old=active;document.querySelector('#stop').click();old.dispatchEvent(new Event('start'))")
 assert p.evaluate("!document.body.dataset.voicing&&!document.querySelector('.mouth').getAnimations().length")
 print('Pause, resume, STOP, late start PASS')
 assert not errors,errors
