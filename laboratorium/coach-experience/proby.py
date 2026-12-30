"""Próby całego jednoplikowego demonstratora, bez sieci."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,time
out=Path(os.environ['OUT'])
url=(out/'Coach.html').as_uri()
report=[];metrics=[];issues=[];ax=[]
def start(w,h):
 global p
 p=b.new_page(viewport=dict(width=w,height=h),locale='pl-PL')
 p.set_default_timeout(3900)
 p.on('pageerror',lambda e:issues.append(str(e)))
 p.route('**/*',lambda r:r.fulfill(body=(out/'Coach.html').read_text(),content_type='text/html'))
 p.goto('http://127.0.0.1:8431/Coach.html')
 p.evaluate('document.fonts.ready')
 p.add_script_tag(path=os.environ['AXE'])
 p.evaluate("window.clicks=0;document.addEventListener('click',()=>clicks++,true)")
def click(*seq):
 for a in seq:
  p.locator('[data-a="'+a+'"]:visible').first.click()
  p.wait_for_timeout(85)
def size(n):p.select_option('#size',value=str(n))
def check(name,shot=False):
 w=p.viewport_size['width'];h=p.viewport_size['height']
 d=p.evaluate("""()=>({overflow:document.documentElement.scrollWidth-innerWidth,
 small:[...document.querySelectorAll('button')].filter(e=>e.offsetWidth&&Math.min(e.offsetHeight,e.offsetWidth)<44).map(e=>e.innerText),
 first:document.querySelector('.hero button')?.getBoundingClientRect().bottom})""")
 report.append([w,h,name,d])
 if d['overflow']>0 or d['small'] or (d.get('first') or 0)>h:issues.append(report[-1])
 if shot:
  p.screenshot(path=out/f'{name}-{w}.png')
  v=p.evaluate('async()=> (await axe.run()).violations.map(v=>[v.id,v.nodes.map(n=>n.target)])')
  ax.append([w,name,v])
  if v:issues.append(ax[-1])
def select(i):p.locator('[data-id="'+str(i)+'"]').check()
def back():p.go_back();p.wait_for_timeout(140)
def text(t):assert t in p.inner_text('body'),(t,p.inner_text('body')[:160])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for n in [5,15,50,100]:
  start(1366,768);size(n)
  t=time.monotonic();click('priority1')
  k=p.locator('tbody tr').count()
  click('person1');text('Prośba o rozmowę')
  click('contact','back');assert p.locator('tbody tr').count()==k-1
  click('priority2')
  m=p.locator('tbody tr').count()
  assert 'Niewidoczny' not in p.inner_text('tbody')
  click('priority3')
  z=p.locator('tbody tr').count()
  metrics.append(dict(n=n,contacts=k,missing=m,watch=z,clicks=p.evaluate('clicks'),time=round(time.monotonic()-t,2)))
  print(metrics[-1],flush=True)
  click('clear','columns');p.uncheck('[data-col=last]');click('apply')
  p.select_option('#group','1');p.select_option('#week','1')
  click('sets');p.fill('#label','Maraton');p.keyboard.press('Enter')
  click('clear','sets','use-0')
  assert p.input_value('#group')=='1' and p.input_value('#week')=='1'
  assert 'OSTATNI TRENING' not in p.inner_text('thead').upper()
  p.reload()
  assert p.input_value('#group')=='1'
  click('clear');p.select_option('#week','0')
  click('person5');text('tylko możliwość kontaktu')
  assert '42:16' not in p.inner_text('main')
  click('back');select(1);select(5)
  assert p.locator('[data-a=compare]').is_disabled()
  click('deselect')
  p.locator('#all').check();click('preview','report')
  assert p.evaluate('db.edits.length')==0
  click('approve')
  p.wait_for_timeout(760);p.reload()
  p.wait_for_function('!db.batches[0].running',timeout=55000)
  assert p.evaluate('db.edits.length===new Set(db.edits.map(x=>x.id)).size && db.edits.every(e=>!who(e.id).limited&&!who(e.id).read)')
  metrics[-1]['sent']=p.evaluate('db.edits.length')
  metrics[-1]['skipped']=n-metrics[-1]['sent']
  click('home','history');text('partia 1')
  p.close()
 (out/'poranek.json').write_text(json.dumps(metrics,indent=2))
 for w,h in [(320,568),(360,800),(390,844),(412,915),(768,1024),(1024,768),(1366,584),(1366,768),(1920,1080)]:
  start(w,h);size(50)
  film=w==390 or (w==1366 and h==768)
  check('pulpit',film)
  click('first');check('kontakt',film);click('back')
  click('priority2');check('braki',film);click('clear')
  click('columns');check('kolumny',film);p.keyboard.press('Escape')
  click('sets');check('filtry',film);p.keyboard.press('Escape')
  select(1);select(2);click('compare');check('para')
  back();select(3);select(4);click('compare');check('porownanie',film);back()
  select(5);assert p.locator('[data-a=compare]').is_disabled()
  click('preview');check('wdrozenie',film)
  p.select_option('#program','1');click('report');check('raport',film);click('approve')
  p.wait_for_function('!db.batches[0].running')
  check('partia',film);click('history');check('zmiany',film)
  click('home');p.fill('#search','Jan');p.wait_for_timeout(200)
  p.locator('tbody .person').last.scroll_into_view_if_needed()
  y=p.evaluate('scrollY')
  p.locator('tbody .person').last.click();p.wait_for_timeout(200);p.reload();back()
  assert p.input_value('#search')=='Jan'
  assert abs(p.evaluate('scrollY')-y)<6,(w,y,p.evaluate('scrollY'))
  print(w,h,len(issues),flush=True);p.close()
 (out/'uklad.json').write_text(json.dumps(dict(views=report,axe=ax,issues=issues),indent=1,ensure_ascii=False))
 print(issues[:3])
 assert not issues
