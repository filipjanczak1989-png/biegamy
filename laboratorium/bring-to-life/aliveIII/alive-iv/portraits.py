from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=1366,height=768))
 p.goto(os.environ['LAB'])
 p.wait_for_selector('#talk:enabled')
 for k in ['O','A']:
  if k=='A':p.click('#preview')
  p.wait_for_timeout(330)
  p.locator('.art').screenshot(path='portrait-'+k+'.png')
