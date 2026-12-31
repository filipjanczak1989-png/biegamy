"""Dwie karty jednego konta. Odpowiedź zatrzymywana po obliczeniu, przed doręczeniem."""
from playwright.sync_api import sync_playwright
import os,json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 ctx=b.new_context(viewport=dict(width=1366,height=584))
 errors=[]
 def tab():
  p=ctx.new_page()
  p.set_default_timeout(6500)
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(os.environ['LAB'])
  p.wait_for_selector('#talk:enabled')
  return p
 a=tab();c=tab()
 assert a.evaluate("wieslawObecnosc.karta")!=c.evaluate("wieslawObecnosc.karta")
 def consent(p):
  if not p.is_visible('#consent'):p.click('#settings summary')
  p.check('#consent')
  p.wait_for_timeout(200)
 def ask(p,text):
  if not p.is_visible('#message'):p.click('#write summary')
  p.fill('#message',text);p.press('#message','Enter')
 def mem(p):
  p.click('#remember');p.wait_for_selector('#z-trwala')
 def wipe(p):
  p.get_by_text('Kopia i usuwanie',exact=True).click()
  p.get_by_text('Usuń całą pamięć',exact=True).click()
  with p.expect_response(lambda r:r.url.endswith('/memory') and r.request.post_data_json['action']=='deleteAll') as res:
   p.get_by_text('Potwierdzam',exact=True).click()
  data=res.value.json()['wynik']
  assert not data['wpisy'] and not data['kosz'] and data['rozmowa']['wymian']==0
  return data['held']
 mem(a)
 for key in ['trwala','kontekst','sport']:
  a.click('#z-'+key);a.wait_for_selector('#z-'+key+':checked')
 a.select_option('#known select','konkret');a.wait_for_timeout(320)
 assert a.input_value('#known select')=='konkret'
 a.click('#back')
 consent(a);consent(c)
 ask(a,'Zapamiętaj, że mój pies wabi się Korek.')
 a.wait_for_selector('body[data-voicing]');a.click('#interrupt')
 mem(c);assert 'Korek' in c.inner_text('#known')
 print('Separate presence, style, memory PASS')
 late=[]
 def delay(r):
  if r.request.post_data_json.get('action')=='ask':
   res=r.fetch()
   assert res.status==200
   late.append((r,res))
  else:r.continue_()
 a.route('**/turn',delay)
 def pending():
  ask(a,'Co mam dziś w planie?')
  for _ in range(120):
   if late:break
   a.wait_for_timeout(40)
  assert late and a.is_visible('#interrupt')
 def release():
  r,res=late.pop()
  r.fulfill(response=res)
  a.wait_for_timeout(410)
  assert not a.locator('body[data-voicing],body[data-mic],body[data-pending]').count()
  assert not a.inner_text('#reply') and not a.locator('#lines li').count()
 pending()
 assert not wipe(c)
 a.wait_for_timeout(250)
 release()
 print('deleteAll on B, delayed result on A discarded PASS')
 c.click('#back')
 pending()
 c.uncheck('#consent') if c.is_visible('#consent') else (c.click('#settings summary'),c.uncheck('#consent'))
 a.wait_for_timeout(400);release()
 assert not a.is_checked('#consent')
 print('Revoke on B, delayed result on A discarded PASS')
 pending();a.click('#interrupt');release()
 print('Interrupt pending PASS')
 pending();a.click('#stop');release()
 print('STOP pending PASS')
 a.close();c.close()
 a=tab()
 ask(a,'Mam silny ból w klatce piersiowej')
 a.wait_for_selector('#resolve button')
 if a.is_visible('#interrupt'):a.click('#interrupt')
 mem(a);assert wipe(a)
 a.click('#back');a.reload();a.wait_for_selector('#resolve button')
 print('Protection after deleteAll and F5 PASS')
 a.click('#resolve button');a.locator('#resolve button').nth(1).click()
 with a.expect_response(lambda r:r.url.endswith('/turn') and r.request.post_data_json.get('action')=='resolve') as res:
  a.get_by_text('Tak, potwierdzam',exact=True).click()
 answer=res.value.json()['answer']
 a.wait_for_timeout(400)
 assert answer['wznawiaTrening']==False and a.inner_text('#reply')==answer['komunikatOchrony']
 assert a.locator('body[data-voicing]').count()
 print('Safety message and simulated read PASS',answer['stanWyjasnienia'])
 assert not errors,errors
 print('PASS')
