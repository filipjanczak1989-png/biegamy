from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(320,568),(360,800),(390,844),(1366,584),(412,915),(1366,768),(1920,1080),(375,812)]:
  p=b.new_page(viewport=dict(width=w,height=h));p.set_default_timeout(4500)
  p.on('pageerror',lambda e:print('ERROR',str(e)[:120]))
  url='http://127.0.0.1:8620/' if w in [390,375] else 'http://127.0.0.1:8621/Wieslaw.html'
  def snap(k):
   x=p.evaluate("""[document.documentElement.scrollWidth-innerWidth,stopBtn().getBoundingClientRect().right<=innerWidth,document.body.dataset.stan,document.querySelector('#label').innerText];function stopBtn(){return document.getElementById('stop')}""")
   print(w,h,k,x)
   p.screenshot(path=f'{w}-{h}-{k}.png')
   assert x[0]==0 and x[1]
  def state(s):p.locator(f'body[data-stan={s}]').wait_for()
  def axe():
   p.add_script_tag(path=__import__('os').environ['AXE_JS'])
   print('axe',p.evaluate("async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])"))
  p.goto(url);p.wait_for_timeout(350);snap('start')
  if w==360:axe()
  if w==390:
   p.click('summary');p.fill('#message','Co mam dziś w planie?');p.click('form button');p.wait_for_timeout(450);snap('text')
  p.click('#talk');state('slucham');snap('listen');p.click('#plan')
  if '8621' in url:
   state('przetwarzam');snap('wait')
  state('odpowiadam');snap('talk')
  p.click('#talk');state('slucham')
  if w in [375,320,412]:
   p.click('#alarm');p.locator('body[data-held]').wait_for();snap('alarm')
   if w==375:
    p.reload();p.locator('body[data-held]').wait_for();snap('reload')
    assert not p.is_visible('#talk')
  p.click('#stop');p.wait_for_timeout(400);snap('stop')
  assert 'Brak potwierdzenia' in p.inner_text('#receipt')
  if w==320:axe()
  p.reload();p.evaluate('document.documentElement.style.fontSize="200%"');p.wait_for_timeout(220);snap('large')
  if p.is_visible('#talk'):
   p.click('#talk');snap('largeListen')
  p.close()
