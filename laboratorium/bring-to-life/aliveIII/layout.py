from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width,height,scale,lite in [(320,568,1,False),(320,568,2,True),(360,800,1,False),(360,800,2,True),(1366,584,1,False),(1366,584,2,True)]:
  p=b.new_page(viewport=dict(width=width,height=height),is_mobile=width<500,has_touch=width<500,device_scale_factor=2 if width==360 else 1,reduced_motion='reduce' if lite else 'no-preference')
  p.set_default_timeout(6500)
  if lite:p.context.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':4})
  p.goto(os.environ['LAB']+('/#lite' if lite else '/'))
  p.wait_for_selector('#talk')
  p.evaluate("n=>document.documentElement.style.fontSize=n+'%'",scale*100)
  def snap(k):
   p.wait_for_timeout(200)
   v=p.evaluate("""()=>{const r=document.getElementById('stop').getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,r.x>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,document.getAnimations().length]}""")
   print(width,scale,k,v)
   p.screenshot(path=f'{width}-{scale}-{k}.png')
   assert v[0]==0 and v[1] and (not lite or not v[2])
  snap('start')
  p.click('#settings summary');snap('settings')
  p.click('#remember');p.wait_for_selector('#z-trwala')
  assert 'Korek' in p.inner_text('#known') and 'mlekiem' in p.inner_text('#known')
  snap('memory')
  p.keyboard.press('Escape')
  assert p.evaluate("document.activeElement.id==='remember'")
  p.click('#stop');p.wait_for_timeout(250);snap('stop')
  p.close()
 print('PASS')
