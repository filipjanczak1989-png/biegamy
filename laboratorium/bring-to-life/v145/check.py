from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,os
out=Path(sys.argv[1])
data=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for w,h,font in [(360,800,100),(1366,584,100),(320,568,200),(390,844,200),(1366,584,200),(320,568,100),(412,915,100)]:
  for lite in [False,True]:
   name='Wieslaw'+('-Lite' if lite else '')
   p=b.new_page(viewport=dict(width=w,height=h),is_mobile=w<650,has_touch=w<650,locale='pl-PL')
   errs=[];p.set_default_timeout(3900);p.on('pageerror',lambda e:errs.append(str(e)))
   p.route('**/*',lambda r:r.fulfill(body=(out/(name+'.html')).read_text(),content_type='text/html'))
   p.goto('http://127.0.0.1:8411/');p.evaluate('document.fonts.ready')
   if font==200:p.evaluate('document.documentElement.style.fontSize="200%"')
   axe=w in [360,1366] and font==100 and os.getenv('AXE')
   if axe:p.add_script_tag(path=axe)
   def act(a):
    p.locator('[data-a='+a+']:visible').first.click()
   def lab(a):
    act('lab');act(a)
   def ck(tag,v):
    assert p.evaluate('view')==v,(tag,p.evaluate('view'))
    if w in [360,390,1366] and (font==100 or tag in ['home','alarm','review','unknown']):p.screenshot(path=out/f'{name}-{w}-{font}-{tag}.png')
    dims=p.evaluate("""()=>{let b=document.querySelector('#stop').getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,b.top,b.bottom,document.elementFromPoint(b.x+8,b.y+8)?.closest('button')?.id,document.querySelector('#talk')?.getBoundingClientRect().bottom]}""")
    issues=p.evaluate('async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes[0].target])') if axe else None
    if dims[0]>0 or dims[3]!='stop' or issues or errs:print(name,w,font,tag,dims,issues,errs,flush=True)
    data.append([name,w,h,font,tag,dims,issues,errs])
   ck('unknown','home');act('fresh');act('new');ck('home','home')
   act('talk');ck('listen','listen');act('review');ck('review','review')
   p.fill('#msg','Który to odcinek?');act('send');ck('thinking','thinking')
   p.wait_for_function("view==='speaking'");ck('reply','speaking');act('interrupt')
   assert p.evaluate('running&&view==="home"')
   lab('mic');ck('mic','home');act('write');p.fill('#msg','Test');lab('net');ck('offline','home')
   act('write');assert p.input_value('#msg')=='Test';act('keep');lab('net');lab('mic')
   act('back');p.select_option('#filter',label='Spacer');p.evaluate('scrollTo(0,480)')
   item=p.locator('[data-id="13"] button');item.scroll_into_view_if_needed();top=item.bounding_box()['y']
   if w==360 and not lite:p.screenshot(path=out/'journal-before.png')
   item.click();act('back');p.wait_for_selector('#journal:visible')
   p.wait_for_timeout(80)
   if w==360 and not lite:p.screenshot(path=out/'journal-after.png')
   assert p.input_value('#filter')=='Spacer' and abs(item.bounding_box()['y']-top)<2 and item.evaluate('e=>e===document.activeElement'),(w,top,item.bounding_box())
   item.click();p.go_back();p.wait_for_selector('#journal:visible');assert p.input_value('#filter')=='Spacer'
   item.click();act('talk');lab('alarm');ck('alarm','home');assert p.evaluate("!running&&safety==='active'")
   act('write');p.fill('#msg','To pomyłka, wznów trening');act('send');act('stop')
   act('erase');ck('erase','erase');act('delete')
   assert p.evaluate("safety==='active'&&!last&&!running")
   act('reason');act('confirm');assert p.evaluate("view==='reason'")
   p.select_option('#reason',index=1);act('confirm');act('request');ck('confirm','confirm')
   p.check('#agree');act('request');act('result');act('missing');ck('pending','home')
   assert p.evaluate("safety==='pending'&&!running")
   act('result');act('accepted');ck('closed','home');assert p.evaluate("!running&&safety==='closed'")
   lab('restart');assert p.evaluate("safety==='unknown'&&!running")
   act('check');p.reload();assert p.evaluate("safety==='unknown'&&!running&&!last")
   p.close();print(name,w,font,'OK',flush=True)
   (out/'checks.json').write_text(json.dumps(data))
