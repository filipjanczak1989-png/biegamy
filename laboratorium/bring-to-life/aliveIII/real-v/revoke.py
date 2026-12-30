from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for phase in ('listening','reading','typed','no-end'):
  p=b.new_page()
  p.set_default_timeout(9000)
  def wait(js):
   for _ in range(160):
    if p.evaluate(js):return
    p.wait_for_timeout(40)
   raise AssertionError(js)
  p.add_init_script(Path(__file__).with_name('events.js').read_text()+';Object.defineProperty(speechSynthesis,"speaking",{get:()=>playing})')
  if phase=='no-end':p.clock.install()
  p.goto(os.environ['LAB'])
  p.wait_for_selector('#talk:enabled')
  if phase=='no-end':
   p.click('#sample')
   wait('words.length>0')
   p.clock.run_for(121000)
   assert p.is_visible('#sample')
  else:
   p.click('#settings summary');p.check('#consent')
   if phase=='typed':
    p.click('#write summary');p.fill('#message','Co dziś w planie?');p.press('#message','Enter')
   else:
    p.click('#talk');wait('live.size===1')
    if phase=='reading':p.evaluate("say('Co dziś w planie?')")
   if phase!='listening':wait('words.length>0')
   p.click('#withdraw')
   wait("seen.includes('revoke:kasia')")
  assert p.evaluate("!snapshot().face&&!snapshot().playing&&!live.size")
  p.evaluate("endAll()");p.wait_for_timeout(1450)
  print(phase,p.evaluate("snapshot()"))
  assert p.evaluate("!snapshot().face&&!snapshot().playing&&!live.size&&!document.querySelector('.mouth').getAnimations().length")
  p.close()
 print('PASS')
