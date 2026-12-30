from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,os
out=Path(sys.argv[1])
axe=os.environ.get('AXE')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 def page(c,name):
  p=c.new_page();p.set_default_timeout(4000)
  p.route('**/*',lambda r:r.fulfill(body=(out/(name+'.html')).read_text(),content_type='text/html'))
  p.goto('http://127.0.0.1:8431/'+name+'.html')
  p.evaluate('document.fonts.ready')
  return p
 def click(a):p.locator('[data-a="'+a+'"]:visible').first.click()
 def shot(a):p.screenshot(path=out/(a+'.png'))
 results=[]
 for w,h in [(320,568),(360,800),(390,844),(412,915),(1366,584),(1366,768),(1920,1080)]:
  for lite in [False,True]:
   c=b.new_context(viewport=dict(width=w,height=h))
   dev=c.new_page()
   if lite:c.add_init_script('Object.defineProperty(navigator,"deviceMemory",{get:()=>4})')
   else:c.add_init_script('Object.defineProperty(navigator,"deviceMemory",{get:()=>8})')
   name='Studio-World'+('-Lite' if lite else '')
   p=page(c,name)
   assert p.evaluate('light')==lite
   cd=c.new_cdp_session(p)
   if lite:cd.send('Emulation.setCPUThrottlingRate',{'rate':4})
   perf=[]
   for i in range(3):
    p.reload();p.wait_for_function('performance.getEntriesByName("first-contentful-paint").length>0')
    perf.append([p.evaluate('performance.getEntriesByName("first-contentful-paint")[0].startTime'),cd.send('Runtime.getHeapUsage')['usedSize'],p.evaluate('document.getAnimations().length')])
   ax=axe and w in [320,1366] and h!=768
   if ax:p.add_script_tag(path=axe)
   rows=[]
   for k in ['studio','robot','world','mirror','breath']:
    click(k)
    if k in ['world','mirror','breath']:click('play')
    p.wait_for_timeout(150)
    if (w in [390,1920,1366] and h!=768 and not lite) or (lite and w==360):shot(k+str(w))
    checks=p.evaluate('[document.documentElement.scrollWidth-innerWidth,document.querySelector("[data-a=talk]").getBoundingClientRect().bottom-innerHeight]')
    issues=p.evaluate('async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes[0].target])') if ax else None
    if max(checks)>0 or issues:print(w,h,lite,k,checks,issues,flush=True)
    rows.append([k,checks,issues])
   results.append([w,h,name,perf,rows])
   c.close()
 (out/'studio.json').write_text(json.dumps(results))
 c=b.new_context(viewport=dict(width=1366,height=584))
 p=page(c,'Studio-World')
 click('hosts');shot('hosts');p.keyboard.press('Escape')
 click('talk');p.click('form button');p.click('form .primary');p.wait_for_function("phase==='speak'");shot('speak');click('talk');assert p.evaluate("phase==='stop'")
 click('quiet');click('write');p.click('form .primary');p.wait_for_function("phase==='done'")
 click('mirror');click('play');click('halt');click('resumeNow');assert p.evaluate('playing')
 click('halt');click('end');assert p.evaluate('elapsed===24')
 p=page(c,'Coach');p.select_option('#size','100')
 p.fill('#search','a');p.evaluate('scrollTo(0,1250)');p.wait_for_timeout(250)
 click('simulate');shot('signal');assert p.evaluate('scrollY')==1250
 click('alerts');p.click('dialog [data-a^=quick]');shot('quick');p.click('dialog [data-a^=read-]')
 p.keyboard.press('Escape');p.wait_for_timeout(200)
 print('read',p.evaluate('scrollY'))
 p.close();p=page(c,'Coach');p.wait_for_timeout(300)
 print(p.evaluate('[scrollY,search.value,size.value]'))
 assert p.evaluate('[scrollY,search.value,size.value]')==[1250,'a','100']
