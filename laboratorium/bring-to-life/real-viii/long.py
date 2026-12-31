from playwright.sync_api import sync_playwright
import os,time
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--js-flags=--max-old-space-size=96'])
 p=b.new_page(viewport=dict(width=360,height=800),is_mobile=True,has_touch=True)
 p.set_default_timeout(10000)
 p.on('pageerror',lambda e: print("error",e.stack))
 p.on('response',lambda r:print(r.status,r.url) if r.status>=400 else None)
 p.goto(os.environ['LAB']+'/rozmowa.html#lite')
 p.wait_for_selector('#talk:enabled')
 c=p.context.new_cdp_session(p)
 c.send('Performance.enable')
 c.send('Emulation.setCPUThrottlingRate',{'rate':4})
 assert p.locator("body[data-lite]").count()
 p.click('#sound summary')
 p.select_option('#voiceMode','pisze')
 for i in range(1,1001):
  p.evaluate("""i=>{const e=document.getElementById('message');e.value=i%2?'Co mam jutro w planie?':'Co mam dziś w planie?';e.form.requestSubmit()}""",i)
  p.wait_for_function("i=>document.querySelector('#lines li strong')?.textContent.includes(i%2?'jutro':'dziś') && !document.body.hasAttribute('data-pending')",arg=i)
  if i in (1,100,250,500,750,1000):
   c.send('HeapProfiler.collectGarbage')
   m={d['name']:d['value'] for d in c.send('Performance.getMetrics')['metrics']}
   print(i,'pairs',p.locator('#lines li').count(),'MiB',round(m['JSHeapUsedSize']/1048576,2),'listeners',m['JSEventListeners'])
  assert p.locator('#lines li').count()==min(i,30)
 p.click('#stop');p.wait_for_timeout(300)
 assert not p.locator('#lines li').count()
 print('PASS')
