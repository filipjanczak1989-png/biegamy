from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--js-flags=--max-old-space-size=96'])
 for mode in ['lite','full']:
  p=b.new_page(viewport=dict(width=1366,height=584))
  errors=[]
  p.on('pageerror',lambda e: errors.append(e.stack))
  p.set_default_timeout(12000)
  p.clock.install()
  p.add_init_script("""let seed=71;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
   Object.defineProperty(navigator,'deviceMemory',{value:4})
   window.counts={blink:[],look:0,mouth:0}
   const move=Element.prototype.animate
   Element.prototype.animate=function(...args){
    if(this.matches('.eyes'))counts.blink.push(performance.now())
    else if(this.matches('.mouth'))counts.mouth++
    else if(args[0][0]?.translate)counts.look++
    return move.apply(this,args)
   }""")
  p.goto(os.environ['LAB'])
  p.wait_for_selector('#talk:enabled')
  assert p.input_value('#lite')=='lite'
  if mode=='full':p.select_option('#lite','full')
  p.click('#sound summary');p.select_option('#voiceMode','pisze-glos');p.click('#sound summary')
  def send():
   p.evaluate("""()=>{let m=document.querySelector('#message');m.value='Co mam dziś w planie?';m.form.requestSubmit()}""")
   p.wait_for_function("()=>document.body.dataset.voicing==='yes'")
  def idle():
   assert p.evaluate("()=>!document.querySelector('[data-voicing],[data-pending],[data-mic]')&&!document.querySelector('.mouth').getAnimations().length")
  start=p.evaluate('performance.now()')
  for i in range(120):
   send()
   p.clock.run_for(30000)
   idle()
   if (i+1)%30==0:print(mode,'turns',i+1,p.evaluate('counts.blink.length'))
  data=p.evaluate('counts')
  duration=p.evaluate('performance.now()')-start
  times=data.pop('blink')
  intervals=[y-x for x,y in zip(times,times[1:])]
  print(mode,'virtual seconds',round(duration/1000),'blinks',len(times),'per minute',round(len(times)*60000/duration,2),'interval min/max ms',round(min(intervals)),round(max(intervals)),data)
  assert len(times)>50 and (mode=='full' or data['look']==0) and data['mouth']>100
  send();p.evaluate("document.dispatchEvent(new Event('freeze'))");p.clock.fast_forward(180000);idle()
  p.evaluate("document.dispatchEvent(new Event('resume'))");p.wait_for_timeout(250);idle()
  print(mode,'freeze / 180 seconds / resume PASS')
  for i in range(50):
   send()
   p.clock.run_for(180)
   p.evaluate("document.querySelector('#interrupt').click()")
   idle()
   p.clock.run_for(900)
   idle()
  print(mode,'50 interrupts PASS',errors)
  assert not errors
  p.close()
