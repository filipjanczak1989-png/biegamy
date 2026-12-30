from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=360,height=800),reduced_motion='reduce')
 p.add_init_script(path=os.environ['AXE_JS'])
 p.goto(os.environ['LAB'])
 p.wait_for_selector('#talk')
 for test in ['start','settings','memory','stop']:
  if test=='settings':p.click('#settings summary')
  if test=='memory':p.click('#remember');p.wait_for_selector('#z-trwala')
  if test=='stop':p.press('#stop','Enter');p.wait_for_timeout(350)
  print(test,p.evaluate('async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])'))
  assert p.evaluate('document.getAnimations().length===0')
