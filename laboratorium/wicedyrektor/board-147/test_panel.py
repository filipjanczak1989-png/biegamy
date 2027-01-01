from pathlib import Path
from playwright.sync_api import sync_playwright
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.set_default_timeout(4000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 z=json.loads(Path('live.json').read_text())
 h=z['one']
 reg=dict(kandydat=h,wydania=[dict(sha=h,sekwencja=24,stan='kandydat')])
 mode='ok'
 def serve(r):
  if r.request.url.startswith('http://localhost/'):return r.fulfill(content_type='text/html',body=Path('Panel.html').read_text())
  if mode=='offline':return r.abort()
  r.fulfill(json=reg if r.request.url.split('?')[0].endswith('WYDAN.json') else z,headers={'Access-Control-Allow-Origin':'*'})
 p.route('**/*',serve)
 p.goto('http://localhost/')
 p.wait_for_function("document.querySelector('#sync').textContent.includes('Pobrano')")
 p.click('[value=zespol]')
 p.fill('#q','Janusz')
 z['revision']+=1
 z['team'][7][2]='INCOMPLETE'
 def update():
  p.click('#refresh')
  p.wait_for_function("!document.querySelector('#refresh').disabled")
 update()
 assert p.locator('#list .tag').inner_text()=='INCOMPLETE'
 assert p.locator('#q').input_value()=='Janusz'
 z['revision']-=1
 update()
 assert 'starszą kopię' in p.inner_text('#sync')
 z['revision']+=2
 z['one']='0'*40
 update()
 assert 'Pokazuję zapis' in p.inner_text('#sync')
 z['one']=h
 z['refs']['author'][1]='javascript:alert(1)'
 update()
 assert 'Pokazuję zapis' in p.inner_text('#sync')
 reg['kandydat']='1'*40
 update()
 assert 'rozbieżność' in p.inner_text('#sync')
 mode='offline'
 p.reload()
 p.wait_for_function("document.querySelector('#sync').textContent.includes('Ostatni odczyt')")
 assert p.locator('#list').inner_text().count('INCOMPLETE')>=1
 assert not errors,errors
 print('OK')
