"""Simulated browser events only. Both Cloud III adapters, controller and room are unchanged."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=1366,height=584))
 p.set_default_timeout(7000)
 p.on('pageerror',lambda e: print('ERROR',e))
 p.add_init_script("""Object.defineProperty(navigator,"permissions",{value:{query:async()=>({state:"prompt"})}});class Ear{
  static available(){return Promise.resolve('available')}
  start(){window.ear=this}stop(){}abort(){}
 }
 Ear.prototype.processLocally=false
 Object.defineProperty(window,'SpeechRecognition',{value:Ear})
 class Word extends EventTarget{constructor(t){super();this.text=t}}
 Object.defineProperty(window,'SpeechSynthesisUtterance',{value:Word})
 Object.defineProperty(window,'speechSynthesis',{value:{
  addEventListener(){},getVoices(){return [{lang:'pl-PL',name:'test',localService:true}]},
  cancel(){},speak(u){window.word=u}
 }})
 window.emit=(name)=>word.dispatchEvent(Object.assign(new Event(name),{charIndex:name==='boundary'?4:0,charLength:4}))
 window.say=t=>{window.word=null;ear.onresult({results:[{0:{transcript:t,confidence:.95},isFinal:true}]})}
 """)
 p.goto(os.environ['LAB'])
 def snap(name):
  p.screenshot(path='voice-'+name+'.png')
  print(name,p.evaluate('document.body.dataset.pose'))
 def motion(expected):
  actual=p.evaluate("document.querySelector('.mouth').getAnimations().length")
  assert actual==expected,(expected,actual)
 def ask(text):
  p.locator('body[data-pose=listen]').wait_for()
  p.evaluate('t=>say(t)',text)
  p.locator('body[data-stan=odpowiadam]').wait_for()
  motion(0)
 p.click('#talk');p.wait_for_timeout(500);snap('listen')
 ask('Opowiedz żart');p.evaluate("emit('start')");motion(1);snap('joke')
 p.evaluate("emit('pause')");motion(0)
 p.evaluate("emit('resume')");motion(0)
 p.evaluate("emit('boundary')");motion(1)
 p.click('#talk');motion(0);snap('break')
 p.evaluate("emit('boundary');emit('start');emit('resume')");motion(0)
 ask('Co mam dziś w planie?')
 p.evaluate("emit('start')");motion(1)
 p.evaluate("emit('end');word.onend()");motion(0)
 p.click('#stop');p.wait_for_timeout(250);motion(0);snap('stop')
 assert 'Brak potwierdzenia' in p.inner_text('#receipt')
 print('PASS')
