from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,os,json
o=Path(sys.argv[1])
res=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for w,h in [(360,800),(1366,584),(320,568),(390,844),(412,915),(768,1024),(1920,1080)]:
  for suffix in ['','-Lite']:
   errors=[]
   c=b.new_context(viewport=dict(width=w,height=h))
   p=c.new_page();p.set_default_timeout(3000)
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.add_init_script('Object.defineProperty(navigator,"deviceMemory",{get:()=>8})')
   p.route('**/*',lambda r:r.fulfill(body=(o/('Studio-World'+suffix+'.html')).read_text(),content_type='text/html'))
   p.goto('http://127.0.0.1:8431/')
   if errors:raise Exception(errors)
   def click(a):p.locator('[data-a="'+a+'"]:visible').last.click()
   def check(name):
    if (w in [1366,360,320] and not suffix) or (suffix and w==390):p.screenshot(path=o/f'{name}{w}.png')
    m=p.evaluate('''()=>{let d=document.querySelector('dialog[open]')||document.documentElement,b=d.querySelector('[data-a=halt]')||document.querySelector('[data-a=talk]'),r=b.getBoundingClientRect();return [d.scrollWidth-d.clientWidth,r.height?Math.max(-r.top,r.bottom-innerHeight):0]}''')
    issues=p.evaluate('async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes[0].target])') if ax else None
    if errors or max(m)>0 or issues:print(w,suffix,name,m,errors,issues,flush=True)
    res.append([w,h,suffix,name,m,issues,errors])
   ax=os.getenv('AXE') and w in [360,1366] and not suffix
   if ax:p.add_script_tag(path=os.environ['AXE'])
   check('start');click('maps');click('zone-2');check('space');click('zone-1');click('download');click('pauseMap');check('map');click('cancelMap');click('close')
   click('library');check('list');p.fill('input','plank');assert p.locator('.results button').count()==2
   click('resetList');p.fill('input','pompki');click('pick-10');check('detail');click('variant-11');click('guide');check('guide')
   click('talk');p.wait_for_selector('form input');check('voice')
   p.fill('input','Co dalej?');p.click('form .primary');p.wait_for_function("phase==='speak'");click('talk');assert p.evaluate("phase==='stop'")
   click('play');click('write');click('halt');click('end');assert p.evaluate('elapsed===24&&!playing')
   click('library');click('pick-10');click('reflect');check('mirror');click('halt');click('end')
   click('world');click('play');click('talk');click('halt');click('end');assert p.evaluate('!active()&&!playing')
   if errors:raise Exception(errors)
   print(w,suffix,'OK',flush=True)
   c.close()
 (o/'rc16.json').write_text(json.dumps(res))
