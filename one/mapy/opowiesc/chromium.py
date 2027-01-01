from start import *
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import sys,time,tempfile,json,subprocess
s,url=server();Thread(target=s.serve_forever,daemon=True).start()
def browser(pw):
 return pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'),args=['--disable-background-networking'])
def run(b):
 errs=[]
 p=b.new_page(locale='en-US',viewport=dict(width=390,height=844),has_touch=True)
 p.set_default_timeout(5000)
 p.on('pageerror',lambda e: errs.append(e.stack))
 p.on('request',lambda r: errs.append('zewnętrzne') if not r.url.startswith(url.split('/mapy')[0]+'/') else None)
 p.goto(url)
 def click(n):p.get_by_role('button',name=n,exact=True).click()
 def scen(n):p.select_option('#trening',str(n))
 def check(i):
  expect(p.locator('.opowiesc input[type=range]')).to_have_value(str(i))
  assert p.evaluate("i=>[...document.querySelectorAll('.plot canvas,.mapa-trasy')].every(c=>+c.dataset.i===i)",i)
 click('Pokaż ten fragment');check(1500)
 expect(p.locator('.pomiary')).to_contain_text('6000 m')
 expect(p.locator('.pomiary')).to_contain_text('25:00')
 expect(p.locator('h2')).to_contain_text('Podbieg')
 assert p.locator('.plot canvas').count()==7
 p.get_by_label('Pokaż poprzedni bieg').check();p.get_by_label('Drugie wskazanie').select_option('miejsce');expect(p.locator('.opowiesc')).to_contain_text('obecnie 4:10');expect(p.get_by_label('Międzyczas')).to_have_value('km-7')
 click('Zapytaj Wiesława o ten fragment');expect(p.locator('aside')).to_contain_text('1500')
 print('Podbieg 6000–7000 m. Błąd na początku 0 s, 0 m. Pytanie 1500–1750 s.')
 for width,height in [(390,844),(844,390),(1280,920)]:
  p.set_viewport_size(dict(width=width,height=height));p.wait_for_timeout(350)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  p.screenshot(path=str(here/'dowody'/f'podbiegi-{width}.png'),full_page=True)
 for n in range(1,21):
  scen(n)
  if n==17:
   expect(p.locator('#blad')).to_contain_text('podsumowanie');continue
  assert p.locator('.opowiesc').count()==1,n
  assert p.locator('.mapa-rama').count()==int(n!=11),n
  if n==13:assert 'Tętno' not in p.locator('.wykresy').inner_text()
  if n==5:p.get_by_label('Międzyczas').select_option('powt-3');check(1000)
  if n==7:p.get_by_label('Międzyczas').select_option('lap-3');check(200)
  click('Pokaż ten fragment')
  assert not p.get_by_role('button',name='Wstrzymaj',exact=True).count()
  click('Wróć do całej trasy');check(0)
  print(n,'OK')
 scen(2);p.get_by_label('Międzyczas').select_option('km-1');click('Zapamiętaj A')
 p.get_by_label('Międzyczas').select_option('km-10');click('Zapamiętaj B')
 click('Pokaż A');check(0);click('Pokaż B');check(2250)
 p.get_by_label('Wyrównaj według').select_option('metry')
 p.screenshot(path=str(here/'dowody'/'porownanie.png'),full_page=True)
 p.get_by_label('Kontekst').select_option('20');check(2230)
 p.get_by_label('Szybkość').select_option('50');click('Odtwórz fragment')
 p.wait_for_timeout(300);click('Wstrzymaj');click('Wznów')
 click('Pokaż ten fragment');check(1480)
 click('Odtwórz fragment');scen(7);check(0);p.wait_for_timeout(150);check(0)
 p.get_by_label('Międzyczas').select_option('lap-3');check(200)
 c=p.locator('.mapa-rama canvas');c.scroll_into_view_if_needed()
 c.click(position={'x':c.bounding_box()['width']/2,'y':c.bounding_box()['height']/2})
 p.locator('.plot canvas').first.focus();p.keyboard.press('ArrowRight');p.keyboard.press('Enter')
 click('Ustaw A');click('+10 s');click('Ustaw B')
 p.uncheck('#wieslaw');assert not p.locator('aside').is_visible()
 p.get_by_label('Międzyczas').select_option('lap-2');check(100)
 print('A/B · sterowanie · kontekst · przerwanie · bez rozmowy OK')
 if (one/'swiat-przebieg.mjs').exists():
  with tempfile.TemporaryDirectory() as d:
   subprocess.run(['node','--input-type=module','-e',"""import {writeFileSync as zapisz} from 'node:fs'
import {trasaProbna,doNativeRun} from './mapy/trasy-probne.mjs'
import {doFit,doGpx,doTcx} from './swiat-przebieg.mjs'
const t=trasaProbna([{s:1800,v:3}])
for(const [n,b] of Object.entries({fit:doFit(t),gpx:doGpx(t),tcx:doTcx(t),json:JSON.stringify(doNativeRun(t))}))zapisz(process.argv.at(-1)+'/b.'+n,b)""",d],cwd=one,check=True)
   for typ in ['fit','gpx','tcx','json']:
    click('Zamknij trening')
    p.set_input_files('#plik',str(Path(d)/('b.'+typ)))
    expect(p.locator('.mapa-rama')).to_have_count(1)
    click('+10 s');click('Ustaw A');click('+10 s');click('Ustaw B')
    print(typ,'OK')
 click('Zamknij trening');expect(p.locator('.opowiesc')).to_have_count(0)
 assert not errs,errs
 print('OK',b.version)
if __name__=='__main__':
 with sync_playwright() as pw:run(browser(pw))
