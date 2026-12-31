from playwright.sync_api import sync_playwright
import os,time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--js-flags=--max-old-space-size=96'])
 p=b.new_page(viewport=dict(width=360,height=800),is_mobile=True,has_touch=True)
 p.set_default_timeout(10000)
 p.goto(os.environ['LAB']+'/rozmowa.html#lite')
 p.wait_for_selector('#talk:enabled')
 c=p.context.new_cdp_session(p)
 c.send('Performance.enable')
 c.send('Emulation.setCPUThrottlingRate',{'rate':4})
 p.click('#sound summary')
 p.select_option('#voiceMode','pisze')
 p.click('#write summary')
 for i in range(1,101):
  p.evaluate("""i=>{const e=document.getElementById('message');e.value=i%2?'Co mam jutro w planie?':'Co mam dziś w planie?';e.form.requestSubmit()}""",i)
  p.wait_for_function("()=>!document.querySelector('#history').hidden && !document.querySelector('#write').hidden")
  if i in (1,30,50,100):
   c.send('HeapProfiler.collectGarbage')
   m={d['name']:d['value'] for d in c.send('Performance.getMetrics')['metrics']}
   print(i,'pairs',p.locator('#lines li').count(),'MiB',round(m['JSHeapUsedSize']/1048576,2),'listeners',m['JSEventListeners'])
  assert p.locator('#lines li').count()==min(i,30)
 p.click('#stop');p.wait_for_timeout(300)
 assert not p.locator('#lines li').count()
 print('PASS')
