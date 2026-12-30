"""Simulated Web Speech events. Test the actual view including its default choice."""
import os
from playwright.sync_api import sync_playwright
baseline=os.getenv('BASELINE')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for ram,reduce in [(4,False),(8,False),(8,True),(4,True)]:
  p=b.new_page(viewport=dict(width=1366,height=584),reduced_motion='reduce' if reduce else 'no-preference')
  p.set_default_timeout(5000)
  p.add_init_script('Object.defineProperty(navigator,"deviceMemory",{value:'+str(ram)+'});'+"""
  class U extends EventTarget{constructor(t){super();this.text=t}}
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:U})
  Object.defineProperty(window,'speechSynthesis',{value:{addEventListener(){},cancel(){},getVoices:()=>[{name:'Microsoft Adam',lang:'pl-PL',localService:true}],speak(u){window.u=u}}})
  window.signal=name=>{u.dispatchEvent(new Event(name));u['on'+name]?.()}
  """)
  p.goto(os.environ['LAB'])
  p.click('#sample')
  data=p.evaluate("""()=>{signal('start');return [document.body.hasAttribute('data-lite'),document.body.dataset.motion,document.querySelector('.mouth').getAnimations().length,document.body.dataset.voicing]}""")
  print(ram,reduce,data)
  assert bool(data[2])==(not reduce and (not baseline or ram>4))
  p.evaluate("signal('pause')")
  assert p.evaluate("!document.querySelector('.mouth').getAnimations().length")
  p.evaluate("signal('resume')")
  p.click('#stop');p.evaluate("signal('start')")
  assert p.evaluate("!document.querySelector('.coach').getAnimations({subtree:true}).length")
  p.close()
