"""Accelerated 30-minute idle contact and long sequence of synthetic turns."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--js-flags=--max-old-space-size=96'])
 for mode in ('full','lite','static'):
  p=b.new_page(viewport=dict(width=360,height=800),is_mobile=True,has_touch=True)
  p.clock.install()
  p.add_init_script("""window.counts={}; const orig=Element.prototype.animate
   Element.prototype.animate=function(...args){
    const cl=this.matches('.eyes')?'blink':this.matches('.mouth')?'mouth':'pupil'
    counts[cl]=(counts[cl]||0)+1;return orig.apply(this,args)}
  """)
  p.goto(os.environ['LAB'])
  p.wait_for_selector('#talk:enabled')
  p.select_option('#lite',mode)
  c=p.context.new_cdp_session(p)
  c.send('Performance.enable')
  def stats():
   c.send('HeapProfiler.collectGarbage')
   m={d['name']:d['value'] for d in c.send('Performance.getMetrics')['metrics']}
   return [round(m['JSHeapUsedSize']/1048576,2),m['Nodes'],m['Documents'],m['JSEventListeners']]
  a=stats()
  for i in range(30):p.clock.run_for(60000)
  z=stats()
  print(mode,a,z,p.evaluate('counts'))
  assert p.evaluate("!!counts.blink")==(mode!='static')
  assert p.evaluate("!!counts.pupil")==(mode!='static')
  p.click('#stop');p.wait_for_timeout(250)
  before=p.evaluate('counts')
  p.clock.run_for(120000)
  assert before==p.evaluate('counts')
  assert p.evaluate("!document.querySelector('.coach').getAnimations({subtree:true}).length")
  p.close()
 print('PASS')
