from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(360,800),(1366,584)]:
  p=b.new_page(viewport=dict(width=w,height=h),is_mobile=w<500,has_touch=w<500)
  p.set_default_timeout(12000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.context.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':4})
  p.goto(os.environ['LAB']+'/#lite')
  def capture(name):
   assert not errors,errors
   result=p.evaluate("""()=>{const r=document.getElementById('stop').getBoundingClientRect();return [document.body.dataset.pose,document.documentElement.scrollWidth-innerWidth,r.x>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,document.getAnimations().length]}""")
   print(w,name,result)
   assert result[1:]==[0,True,0]
   p.screenshot(path=f'lite-{w}-{name}.png')
  p.click('#talk');p.locator('[data-pose=quiet]').wait_for()
  capture('quiet')
  p.click('#plan')
  p.locator('#diagnostics:visible').wait_for()
  p.click('#diagnostics summary')
  print(p.inner_text('#diagnostics'))
  assert 'USD' in p.inner_text('#diagnostics') and 'ms' in p.inner_text('#diagnostics')
  capture('details')
  p.locator('body[data-pose=listen]').wait_for()
  p.click('#talk')
  p.click('#remember');p.click('#erase button')
  capture('confirm')
  p.click('#erase button:last-child');p.click('#erase button')
  p.click('[data-confirm]');p.locator('#known').get_by_text('Usunięto rozmowę',exact=False).wait_for()
  capture('forgot')
  p.click('#back')
  assert not p.inner_text('#known') and not p.is_visible('#diagnostics') and not p.inner_text('#reply')
  p.click('#talk');p.click('#joke');p.locator('body[data-pose=smile]').wait_for()
  p.click('#stop');p.wait_for_timeout(500)
  assert not p.is_visible('#diagnostics')
  capture('stop')
  p.close()
 print('PASS')
