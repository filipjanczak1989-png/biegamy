"""Observe genuine Chromium events. Requires local Polish Speech Dispatcher voice."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-speech-dispatcher'],ignore_default_args=['--mute-audio'])
 p=b.new_page()
 p.set_default_timeout(10000)
 p.add_init_script("""window.events=[]
 const speak=speechSynthesis.speak.bind(speechSynthesis)
 speechSynthesis.speak=u=>{
  for(const name of ['start','end','boundary','error'])u.addEventListener(name,e=>events.push({
    event:e.type,index:e.charIndex,voice:u.voice.name,rate:u.rate,volume:u.volume,
    speaking:!!document.body.dataset.voicing,animations:document.querySelector('.mouth').getAnimations().length}))
  return speak(u)
 }""")
 p.goto(os.environ['LAB'])
 p.wait_for_selector('#talk:enabled')
 p.wait_for_function('()=>speechSynthesis.getVoices().some(v=>v.localService&&v.lang.startsWith("pl"))')
 p.click('#sound summary')
 p.press('#speed','ArrowLeft');p.press('#volume','ArrowLeft')
 p.click('#sample')
 p.wait_for_function("()=>events.filter(e=>e.event==='end').length>=2")
 print('SAMPLE',p.evaluate('events'))
 p.evaluate('events.length=0')
 p.click('#write summary');p.fill('#message','Co jutro w planie?');p.press('#message','Enter')
 p.wait_for_function("()=>events.some(e=>e.event==='end')")
 p.wait_for_selector('#history:visible')
 log=p.evaluate('events')
 print('TYPED',log)
 assert any(e['event']=='start' and e['speaking'] and e['animations'] for e in log)
 assert log[-1]['event']=='end' and not log[-1]['speaking'] and not log[-1]['animations']
 assert all(abs(e['rate']-.95)<1e-6 and abs(e['volume']-.95)<1e-6 for e in log)
 print('PASS local synthesis, ALSA null output')
