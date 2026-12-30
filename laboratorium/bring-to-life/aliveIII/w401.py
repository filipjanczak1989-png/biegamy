"""Delay the genuine response, then revoke consent before delivery."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.set_default_timeout(5000)
 p.goto(os.environ['LAB'])
 p.wait_for_selector('#talk:enabled')
 p.click('#settings summary');p.check('#consent')
 p.click('#write summary');p.fill('#message','Opowiedz mi coś o starych płytach.')
 def delay(r):
  if r.request.post_data_json['action']!='ask':return r.continue_()
  answer=r.fetch()
  assert answer.ok
  if os.environ.get('RC_UI'):p.click('#withdraw')
  else:p.evaluate("""()=>{const c=document.querySelector('#consent');c.checked=false;c.onchange()}""")
  p.wait_for_timeout(300)
  r.fulfill(response=answer)
 p.route('**/turn',delay)
 p.press('#message','Enter');p.wait_for_timeout(1100)
 print(p.inner_text('#label'),'talk enabled',p.is_enabled('#talk'),'writer',p.is_visible('#write'),'reply',repr(p.inner_text('#reply')))
 assert p.is_enabled('#talk') and p.is_visible('#write') and not p.inner_text('#reply') and not p.locator('#lines li').count()
 p.unroute('**/turn')
 if not p.is_visible('#message'):p.click('#write summary')
 p.fill('#message','Co mam jutro w planie?');p.press('#message','Enter')
 p.wait_for_function("()=>document.getElementById('reply').textContent.length>0")
 print('PASS next turn',p.inner_text('#reply'))
