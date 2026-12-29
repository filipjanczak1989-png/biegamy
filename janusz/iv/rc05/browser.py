import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from lab import *
from ledger import account,history
from datetime import date,timedelta
tag,key,mode=sys.argv[1:4]
out=W/key;out.mkdir()
def capture(name,**extra):
 wait_text(p);p.wait_for_timeout(500)
 text=body(p)
 data=dict(sha=sha,text=text[:5500],**extra)
 data['dom']=p.evaluate("""()=>{
 const info=e=>{let r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {name:e.innerText.slice(0,55),y:r.y,bottom:r.bottom,center:e.contains(document.elementFromPoint(x,y)),end:e.contains(document.elementFromPoint(x,r.bottom-2))}}
 let input=document.querySelector('input[type=search]')||[...document.querySelectorAll('input')].find(e=>e.closest('label')?.innerText.includes('Filtruj'))
 return {screen:document.querySelector('[data-ekran]')?.dataset.ekran,scroll:scrollY,filter:input?.value,selected:[...document.querySelectorAll('details[data-analiza-wpisu][open]')].map(e=>e.parentElement.innerText.slice(0,110)),controls:[...document.querySelectorAll('dialog h2,dialog h3,dialog button,article p')].filter(e=>e.getClientRects().length).map(info).slice(0,35)}
 }""")
 put(out/(name+'.json'),data);p.screenshot(path=out/(name+'.png'));return data
def history_open():
 click(p,'^Trening$');click(p,'^Historia$');p.get_by_text('Filtry, import i wpisy ręczne',exact=True).first.click(timeout=12000);wait_text(p,'Filtruj')
def select():
 f=p.get_by_label(re.compile('Filtruj stronę')).first
 f.fill('Tempo');p.wait_for_timeout(500)
 a=p.locator('details[data-analiza-wpisu] > summary:visible').first
 a.click();a.evaluate("e=>e.scrollIntoView({block:'center'})");p.wait_for_timeout(700)
def restart():
 p.reload();p.locator('.osoby article,.pf-view').first.wait_for(timeout=25000);p.wait_for_timeout(1800);wait_text(p)
with env(tag) as (b,u,sha):
 if mode=='form':
  p,api=account(b,u,'Kasia')
  p.set_viewport_size(dict(width=1366,height=584));click(p,'^Dodaj')
  d=p.locator('dialog:visible').first
  capture('open')
  d.get_by_text('Sekundy i rodzaj biegu',exact=True).click()
  d.locator('select').first.select_option(label='Start')
  nums=d.locator('input[type=number]')
  for i,x in enumerate(['7.313','43','17']):nums.nth(i).fill(x)
  d.locator('input[placeholder="gg:mm"]').fill('00:07');p.keyboard.press('Tab')
  capture('fields',fields=d.locator('input,select').evaluate_all("es=>es.map(e=>[e.type,e.placeholder,e.value,e.step])"))
  before=history(api)
  click(p,'^Sprawdź bieg');capture('preview')
  click(p,'^Zapisz bieg ręczny');p.wait_for_timeout(1400)
  capture('saved')
  def read():
   return [{k:w.get(k) for k in ['dzien','utc','czas','metry','rodzaj','grupa','dostawca','odcinki']} for w in history(api) if w['id'] not in {x['id'] for x in before}]
  put(out/'after.json',read());restart()
  if p.locator('.osoby article').count():login(p,'Kasia','Wejdź')
  put(out/'reload.json',read());capture('return')
  history_open();capture('history')
 elif mode=='pace':
  p=page(b,u,width=1366);p.set_default_timeout(12000);click(p,'^Dodaj')
  d=p.locator('dialog:visible').first;d.get_by_text('Sekundy i rodzaj biegu',exact=True).click()
  d.locator('select').first.select_option(label='Interwały')
  capture('intervals',inputs=d.locator('input,select,textarea').evaluate_all('es=>es.map(e=>[e.type,e.placeholder,e.outerHTML.slice(0,125)])'))
  for i,(km,m,s) in enumerate([('5','24','59'),('1.005','4','59'),('0.999','5','00')]):
   for e,v in zip(d.locator('input[type=number]').all(),[km,m,s]):e.fill(v)
   click(p,'^Sprawdź bieg');capture('case'+str(i),km=km,sec=int(m)*60+int(s))
 elif mode=='state':
  p=page(b,u,width=390,video=str(out));p.set_default_timeout(12000)
  click(p,'^Społeczność');wait_text(p,'Treningi znajomych')
  capture('social',post=p.get_by_text(re.compile(r'^Trening · .*km')).first.evaluate("""e=>{let r=e.getBoundingClientRect();return [e.innerText,r.top,r.bottom,e.contains(document.elementFromPoint(r.left+10,r.bottom-2))]}"""))
  history_open();capture('list');select();capture('selected')
  c=p.context.new_cdp_session(p)
  c.send('Page.setWebLifecycleState',{'state':'frozen'});time.sleep(4);c.send('Page.setWebLifecycleState',{'state':'active'})
  capture('wake');restart();capture('reload')
  p.context.close()
 elif mode=='pwa':
  c=b.new_context(locale='pl-PL',timezone_id='Europe/Warsaw',viewport=dict(width=390,height=800),service_workers='allow')
  c.route('**/*',lambda r:r.continue_() if urlparse(r.request.url).hostname=='127.0.0.1' else r.abort())
  p=c.new_page();p.goto(u);login(p,'Kasia','Wejdź');history_open();select()
  capture('close',sw=p.evaluate("!!navigator.serviceWorker.controller"),standalone=p.evaluate("matchMedia('(display-mode: standalone)').matches"))
  p.close();p=c.new_page();p.goto(u);p.wait_for_timeout(3000);capture('reopen')
  c.close()
