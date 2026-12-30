from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
out=Path(os.environ.get('OUT','/tmp/wieslaw-studio'));out.mkdir(exist_ok=True)
url=os.getenv('STUDIO','http://127.0.0.1:8327/laboratorium/studio-experience/')
matrix=[];errors=[];axe=[]
def click(*seq):
 for a in seq:
  p.locator('[data-a="'+a+'"]:visible').first.click()
  p.wait_for_timeout(65)
def check(name):
 sizes=p.evaluate("""()=>({width:document.documentElement.scrollWidth,height:document.body.scrollHeight,
 cta:document.querySelector('.primary')?.getBoundingClientRect().bottom,
 nav:document.querySelector('nav').getBoundingClientRect().top,
 small:[...document.querySelectorAll('button')].filter(e=>e.offsetWidth&&Math.min(e.offsetHeight,e.offsetWidth)<44).map(e=>e.innerText)})""")
 matrix.append([w,h,name,sizes])
 if sizes['width']>w or sizes['small'] or (name in ['talk','day','lite'] and sizes['cta']>sizes['nav']):errors.append(matrix[-1])
 if w in [390,1366] and h!=768:
  p.screenshot(path=out/f'po-{name}{w}.png')
  results=p.evaluate("async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])")
  axe.append([w,name,results])
  if results:errors.append(axe[-1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 for w,h in [(320,568),(360,800),(390,844),(412,915),(1366,584),(1366,768),(1920,1080)]:
  p=b.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
  p.set_default_timeout(3700)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  p.evaluate('document.fonts.ready')
  p.add_script_tag(path=os.environ['AXE'])
  check('talk')
  click('studio1');check('day')
  click('studio2');check('lite')
  assert p.evaluate('document.getAnimations().length')==0
  click('training');check('training')
  click('lesson0','pause');check('exercise')
  click('pause','repeat','next')
  p.reload();p.add_script_tag(path=os.environ["AXE"])
  assert "Krążenia ramion" in p.inner_text("h1") and "Postój" in p.inner_text("main")
  click('finish','close','finish','complete')
  for key in ['today','plan','diary','people','me']:
   click(key);check(key)
  click('diary','filter1','entry21')
  p.reload()
  p.add_script_tag(path=os.environ['AXE'])
  assert '9 grudnia' in p.inner_text('main')
  click('back')
  assert p.locator('[data-a=filter1]').get_attribute('aria-pressed')=='true'
  y=p.evaluate('scrollY')
  click('entry21');p.go_back();p.wait_for_timeout(150)
  assert abs(p.evaluate('scrollY')-y)<5,(w,p.evaluate('scrollY'),y)
  click('talk','settings');p.go_back();p.wait_for_timeout(150)
  assert not p.locator('dialog').is_visible()
  click('text');p.keyboard.press('Escape');p.wait_for_timeout(180)
  assert p.evaluate('document.activeElement.dataset.a')=='text'
  click('settings');p.select_option('#mic',index=1);p.check('#high');click('apply')
  assert 'Brak zgody' in p.inner_text('main')
  check('error')
  click('voice');p.select_option('#mic',index=0);click('apply','voice','voice')
  assert 'Przerwano' in p.inner_text('main')
  print(w,h,len(errors),flush=True)
  p.close()
 (out/'testy.json').write_text(json.dumps(dict(matrix=matrix,axe=axe,errors=errors),ensure_ascii=False,indent=1))
 print(errors[:5])
 assert not errors
