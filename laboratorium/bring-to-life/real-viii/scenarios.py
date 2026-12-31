from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 errors=[]
 url=os.environ['LAB']
 def page(w=1366,h=584,hash='',clock=False):
  p=b.new_page(viewport=dict(width=w,height=h))
  p.on('pageerror',lambda e: errors.append(e.stack))
  p.on('request',lambda r: errors.append(r.url) if not r.url.startswith(url+'/') else None)
  p.set_default_timeout(25000)
  if clock:p.clock.install()
  p.goto(url+'/#'+hash)
  p.wait_for_selector('#talk:enabled')
  return p
 def shot(name):
  print(name,p.inner_text('#label'),p.inner_text('#speaker'),p.get_attribute('body','data-pose'),errors)
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth && document.getElementById('stop').getBoundingClientRect().bottom<=innerHeight")
  p.screenshot(path=name+'.png',full_page=True)
 def say(s):
  if not p.is_visible('#message'):p.click('#write summary')
  p.fill('#message',s);p.press('#message','Enter')
 def play():
  p.wait_for_selector('body[data-voicing]')
  p.wait_for_timeout(175)
  assert p.locator('body[data-voicing]').count()
 def quiet():
  assert not p.locator('body[data-voicing]').count()
 p=page();shot('start')
 p.click('#talk');p.wait_for_selector('#plan');shot('listen')
 p.click('#joke');play();shot('laugh');p.click('#interrupt');quiet()
 p.close()
 p=page(360,800,'lite')
 p.click('#sound summary');p.select_option('#voiceMode','pisze-glos')
 p.select_option('#voices',label='Paulina')
 p.fill('#speed','1.1');shot('voice')
 p.click('#sound summary');say('Ile przebiegłem w zeszłym tygodniu?');play();shot('run')
 p.wait_for_selector('#remember');quiet();p.click('#diagnostics summary')
 assert 'Sports Brain III' in p.inner_text('#diagnostics');print(p.inner_text('#diagnostics')[:420],p.inner_text('#reply')[:130]);shot('source')
 p.click('#history');assert p.locator('#lines li').count()==1;shot('history')
 p.press('body','Escape')
 for i in range(5):
  say('Co mam dziś w planie?');play();p.click('#interrupt');quiet()
 print('interrupted x5')
 say('Opowiedz żart');play();p.context.set_offline(True);p.wait_for_timeout(450);quiet();assert p.is_disabled('form button');shot('offline')
 assert not p.locator('body[data-pending]').count()
 p.context.set_offline(False);p.wait_for_timeout(850);quiet()
 say('Co mam dziś w planie?');play();p.click('#stop');quiet();p.wait_for_timeout(350);shot('halt');p.close()
 p=page(hash='lektor=blad');say('Co mam dziś w planie?');p.wait_for_timeout(900);quiet();shot('error')
 assert 'błąd' in p.inner_text('#speaker').lower() or 'nie udało' in p.inner_text('#speaker').lower()
 p.close()
 p=page(360,800,clock=True);p.click('#talk');p.wait_for_selector('#plan')
 for sec in (10,55,1800):
  p.clock.fast_forward(sec*1000);p.wait_for_timeout(100);quiet();shot('pause'+str(sec))
 assert not p.locator('body[data-mic]').count()
 p.emulate_media(reduced_motion='reduce')
 p.evaluate("document.documentElement.style.fontSize='200%'");p.wait_for_timeout(300)
 assert p.locator('body[data-static]').count()
 shot('large')
 assert not errors,errors
 print('PASS')
