"""Stationary 30-minute virtual-clock test. Does not assess human fatigue."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for lite in (False,True):
  p=b.new_page(viewport=dict(width=360,height=800),is_mobile=True,has_touch=True,device_scale_factor=2)
  p.clock.install()
  p.goto(os.environ['LAB']+('/#lite' if lite else '/'))
  p.wait_for_selector('#talk')
  p.evaluate("""async()=>{const {persona}=await import('./persona.mjs')
   persona(document.body,document.querySelector('#lite'))({stan:'czekam'},{})
  }""")
  p.wait_for_timeout(600)
  face=p.locator('.coach')
  baseline=face.screenshot()
  for i in range(1,31):
   p.clock.fast_forward(60000)
   assert p.evaluate("document.body.dataset.pose==='quiet' && !document.getAnimations().length")
   assert face.screenshot()==baseline
  print('Lite',lite,'30/30 identical face PNG, no active animation at checkpoints')
  p.close()
