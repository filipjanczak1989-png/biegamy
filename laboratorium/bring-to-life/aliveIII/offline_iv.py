"""Simulate one lost STOP request without dropping the page."""
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.set_default_timeout(5000)
 p.goto(os.environ['LAB'])
 p.wait_for_selector('#talk:enabled')
 log=[]
 def intercept(r):
  action=r.request.post_data_json['action']
  log.append(action)
  if action=='stop' and log.count('stop')==1:return r.abort()
  r.continue_()
 p.route('**/turn',intercept)
 p.click('#stop');p.wait_for_timeout(500)
 print(p.inner_text('#receipt'))
 assert not p.is_visible('#talk') and 'nie potwierdził' in p.inner_text('#receipt')
 p.click('#return')
 p.wait_for_selector('#talk:enabled')
 print(log)
 assert log[log.index('stop')+1:][:2]==['stop','state']
 print('PASS')
