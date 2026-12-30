from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json
out=Path(sys.argv[1])
r=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for name,w,h in [('Wieslaw',1366,584),('Wieslaw-Lite',360,800)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=w<650,has_touch=w<650)
  p.route('**/*',lambda req:req.fulfill(body=(out/(name+'.html')).read_text(),content_type='text/html'))
  p.goto('http://127.0.0.1:8411/');p.set_default_timeout(3900)
  def act(a):p.locator('[data-a='+a+']:visible').first.click()
  def lab(a):act('lab');act(a)
  def expect(tag,js):
   assert p.evaluate(js),tag
   r.append([name,tag,'OK'])
  act('fresh');act('new');act('talk')
  p.wait_for_function("view==='thinking'",timeout=5500);act('interrupt')
  p.wait_for_timeout(2100);expect('anulowana odpowiedź',"running&&view==='home'")
  lab('uncertain');act('talk');p.wait_for_function("view==='review'",timeout=5500)
  expect('bez automatycznej wysyłki',"last===question&&draft.includes('wznów')")
  act('discard');act('write');p.fill('#msg','Próba')
  p.set_viewport_size(dict(width=w,height=340));p.evaluate('scrollTo(0,document.documentElement.scrollHeight)')
  expect('STOP po przewinięciu',"document.elementFromPoint(document.querySelector('#stop').getBoundingClientRect().x+12,22).closest('button')?.id==='stop'")
  act('stop');expect('STOP podczas pisania',"!running&&!draft&&view==='home'")
  p.set_viewport_size(dict(width=w,height=h));lab('fresh');act('new');act('talk');act('stop')
  p.wait_for_timeout(3600);expect('STOP podczas słuchania',"!running&&!last&&view==='home'")
  lab('fresh');act('new');act('write');p.fill('#msg','Który to odcinek?');act('send')
  p.wait_for_function("view==='speaking'");act('stop')
  p.wait_for_timeout(5350);expect('STOP podczas mówienia',"!running&&view==='home'&&!last.includes('trzeci')")
  lab('fresh');act('new');act('talk');p.evaluate('alarm()')
  p.wait_for_timeout(3500);expect('alarm podczas słuchania',"safety==='active'&&!running&&!last&&view==='home'")
  act('reason');p.select_option('#reason',index=1);act('confirm');p.check('#agree');p.context.set_offline(True)
  p.wait_for_function('!online');expect('zanik sieci podczas potwierdzenia',"safety==='active'&&view==='home'")
  p.context.set_offline(False);p.wait_for_function('online');expect('bez ponowienia po powrocie sieci',"!running&&safety==='active'&&view==='home'")
  act('back');p.select_option('#filter',label='Spacer');p.locator('[data-id="15"] button').click()
  expect('powrót z aktywnym alarmem',"!running&&safety==='active'&&!document.querySelector('#panel').innerText.includes('odcinek')")
  p.close()
  print(name,len(r),flush=True)
 (out/'interruptions.json').write_text(json.dumps(r,ensure_ascii=False))
