from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width,height,scale,lite in [(360,800,1,0),(1366,584,1,0),(360,800,2,1),(1366,584,2,1),(360,800,2,0),(1366,584,2,0),(360,800,1,1)]:
  p=b.new_page(viewport=dict(width=width,height=height),has_touch=width<500,is_mobile=width<500)
  p.set_default_timeout(4500)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)[:100]))
  def shot(name):
   assert not errors,errors
   result=p.evaluate("""()=>{const r=document.querySelector('#stop').getBoundingClientRect();return [document.body.dataset.pose,document.documentElement.scrollWidth-innerWidth,r.x>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,document.getAnimations().length]}""")
   print(width,scale,lite,name,result)
   p.screenshot(path=f'{width}-{scale}-{lite}-{name}.png')
   assert result[1]==0 and result[2] and (not lite or not result[3])
  def pose(v):p.locator(f'body[data-pose={v}]').wait_for()
  p.goto('http://127.0.0.1:8624/'+('Wieslaw-Lite.html' if lite else 'Wieslaw.html'))
  p.evaluate(f'document.documentElement.style.fontSize="{scale*100}%"')
  p.wait_for_timeout(380);shot('start')
  def axe():
   p.add_script_tag(path=os.environ['AXE_JS'])
   v=p.evaluate('async()=> (await axe.run()).violations.map(x=>[x.id,x.nodes.map(n=>n.target)])')
   print('axe',v)
  if width==360 and scale==1:axe()
  p.click('#remember');p.wait_for_timeout(950);shot('memory')
  if width==360 and scale==1:axe()
  p.keyboard.press('Escape');assert p.locator('#remember').evaluate('e=>document.activeElement===e')
  p.click('#talk');pose('listen');p.wait_for_timeout(370);shot('listen')
  p.click('#joke');pose('think');p.wait_for_timeout(355);shot('think')
  pose('smile');p.wait_for_timeout(170);shot('joke')
  p.click('#talk');pose('pause');shot('pause')
  p.click('#plan');pose('speak');shot('talk')
  p.click('#stop');p.wait_for_timeout(150);shot('stop')
  assert 'Brak potwierdzenia' in p.inner_text('#receipt')
  p.close()
