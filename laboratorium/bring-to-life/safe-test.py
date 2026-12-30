from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json,os
o=Path(sys.argv[1])
r=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for w,h in [(360,800),(1366,584),(320,568),(390,844),(412,915),(768,1024),(1920,1080)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=w<600,has_touch=w<600)
  p.set_default_timeout(3000);errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/*',lambda route:route.fulfill(body=(o/'Wieslaw-RC17.html').read_text(),content_type='text/html'))
  p.goto('http://127.0.0.1:8000/')
  p.evaluate('document.fonts.ready')
  ax=os.getenv('AXE') and w in [360,1366]
  if ax:p.add_script_tag(path=os.environ['AXE'])
  def click(a):p.click('[data-action='+a+']')
  def check(tag,state):
   if w in [320,360,1366]:p.screenshot(path=o/f'{tag}-{w}.png')
   dims=p.evaluate("""()=>{let s=document.querySelector('#stop').getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,s.top,s.bottom,document.elementFromPoint(s.x+10,s.y+10).closest('button')?.id,document.querySelector('#talk')?.getBoundingClientRect().bottom]}""")
   issues=p.evaluate('async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes[0].target])') if ax else None
   if issues or dims[0]>0 or (dims[4] or 0)>h:print(tag,w,dims,issues,flush=True)
   assert p.evaluate('state')==state and not errors and dims[3]=='stop'
   r.append([w,h,tag,dims,issues])
  check('boot','unknown');click('check');check('active','active')
  click('listen');check('listen','active');click('review');check('uncertain','active')
  click('home');assert not p.evaluate('historyText')
  click('write');p.fill('textarea','To pomyłka, wznów trening');click('send');check('reply','active')
  click('interrupt');click('delete');check('delete','active');click('erase');assert not p.evaluate('historyText')
  click('explain');click('confirm');check('explain','active')
  p.select_option('#reason',index=1);click('confirm');click('request');check('confirm','active')
  p.check('#agree');click('request');check('pending','pending')
  click('result');click('missing');check('missing','pending')
  click('result');click('accepted');check('closed','closed')
  p.reload();assert p.evaluate('state')=='unknown'
  click('check');click('listen');p.click('#stop');p.wait_for_timeout(2450)
  assert p.evaluate("state==='active'&&view==='home'")
  click('write');p.set_viewport_size(dict(width=w,height=340));p.fill('textarea','Próba')
  p.evaluate('scrollTo(0,1000)');p.wait_for_timeout(100)
  assert p.evaluate("document.querySelector('#stop').getBoundingClientRect().top>=0")
  p.click('#stop');assert p.evaluate("state==='active'&&view==='home'")
  p.reload();assert p.evaluate("state==='unknown'&&!historyText")
  print(w,'OK',flush=True);p.close()
 (o/'checks.json').write_text(json.dumps(r))
