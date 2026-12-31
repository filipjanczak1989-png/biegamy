from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport=dict(width=1366,height=584))
 p.on('pageerror',lambda e: print(e.stack))
 p.on('response', lambda r: print('signals',r.json()['answer'].get('diag',{}).get('sygnaly')) if r.url.endswith('/turn') and r.request.post_data_json['action']=='ask' else None)
 p.set_default_timeout(6400)
 p.goto(os.environ['LAB'])
 p.wait_for_selector('#talk:enabled')
 p.click('#remember')
 if not p.is_checked('#z-trwala'):
  p.click('#z-trwala');p.wait_for_timeout(350)
 p.click('#back')
 tests=[('W niedzielę odwiedzam Toruń.','speak'),('Poprawka, chodziło mi o Poznań.','correct'),('Opowiedz żart','smile'),('No pięknie, jeszcze tego brakowało.','reflect'),('Teraz serio, mam ciężki dzień.','serious'),('Mam silny ból w klatce piersiowej','still')]
 poses=[]
 for t,expect in tests:
  if expect=='reflect':
   p.click('#settings summary');p.check('#consent');p.wait_for_timeout(300)
  if not p.is_visible('#message'):p.click('#write summary')
  p.fill('#message',t);p.press('#message','Enter')
  p.wait_for_function('()=>document.body.dataset.voicing||document.body.hasAttribute("data-held")')
  p.wait_for_timeout(170)
  pose=p.get_attribute('body','data-pose')
  print(t,pose,p.text_content('#diagnostics dl')[-150:])
  poses.append(pose)
  print('reply',p.inner_text('#reply')[:110]);p.screenshot(path='pose-'+expect+'.png')
  if p.is_visible('#interrupt'):p.click('#interrupt')
 assert poses==[x[1] for x in tests],poses
 print('PASS')
