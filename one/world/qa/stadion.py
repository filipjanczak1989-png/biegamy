"""One, zawodnik demonstracyjny. Pełne 9800 m z ponownym logowaniem po wygaśnięciu sesji."""
import os,subprocess,sys,tempfile,json,time
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
out=Path(sys.argv[1])
dlugi='--dlugi' in sys.argv
host="""import {serwer} from './one/serwer.mjs'
import {klub} from './one/klub.mjs'
import {seriaSQLite} from './one/seria-sqlite.mjs'
import {DatabaseSync} from 'node:sqlite'
const [,dir]=process.argv
const s=serwer(null,seriaSQLite(dir+'/serie.sqlite'),undefined,null,klub(dir+'/klub.sqlite'),null,new DatabaseSync(dir+'/heritage.sqlite',{timeout:5000}))
s.listen(0,'127.0.0.1',()=>console.log(s.address().port))
process.stdin.resume();process.stdin.on('end',()=>process.exit(0))"""
with tempfile.TemporaryDirectory() as dir,subprocess.Popen(['node','--no-warnings','--input-type=module','-e',host,dir],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as srv:
 try:
  url='http://127.0.0.1:'+srv.stdout.readline().strip()
  with sync_playwright() as pw:
   b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
   p=b.new_page(viewport=dict(width=1000,height=840))
   p.on('pageerror',lambda e: print('ERROR',str(e)[:160],flush=True))
   zapisy=[]
   def odpowiedz(r):
    if r.url!=url+'/v1':return
    q=r.request.post_data_json
    if r.status==401:print('401',q['typ'],flush=True)
    if q['typ']=='atlas' and q.get('q',{}).get('op')=='stadion':
     z=q['q']['z']
     print(round(time.monotonic()-pocz),r.status,round(z['m'],2),round(z['t'],2),z['nr'],z['meta'],flush=True)
     if r.status==200:zapisy.append(z)
   p.on('response',odpowiedz)
   f=p.frame_locator('iframe[title=World]')
   def l(k):return f.locator('#'+k)
   def wejdz(powrot=False):
    if not powrot:p.goto(url)
    p.get_by_text('Zawodnik 02',exact=True).first.click()
    p.get_by_text('World',exact=True).first.click()
    expect(l('ath')).to_be_enabled(timeout=40000)
    l('ath').click(timeout=10000)
   wejdz()
   l('attyp').select_option('1' if dlugi else '3')
   if not dlugi:l('atd').select_option('100')
   l('atkmh').fill('18' if dlugi else '36')
   l('atlampa').select_option('4')
   p.screenshot(path=out/'one-menu.png')
   pocz=time.monotonic()
   l('athStart').click()
   p.wait_for_timeout(5800)
   p.screenshot(path=out/'one-bieg.png')
   wznowiono=False
   if '--restart' in sys.argv and not dlugi:
    if l('athPause').inner_text()=='Wznów':
     l('athPause').click()
     p.wait_for_timeout(4500)
    l('athPause').click()
    expect(l('athPause')).to_have_text('Wznów')
    for _ in range(50):
     if zapisy:break
     p.wait_for_timeout(100)
    assert 0<zapisy[-1]['m']<100
    wygasla='--wygasla' in sys.argv
    if wygasla:
     # Wymuszony HTTP 401 obejmuje tylko bieżący odczyt. Wznowienie korzysta z serwera.
     def odmowa(route):
      if route.request.post_data_json['typ']=='kontekst':route.fulfill(status=401,body='{}')
      else:route.continue_()
     p.route('**/v1',odmowa)
     expect(p.locator('iframe[title=World]')).to_have_count(0,timeout=10000)
     expect(p.locator('aside')).to_contain_text('Wznów zapis')
     expect(p.locator('main')).not_to_contain_text('Zawodnik 02')
     p.screenshot(path=out/'wygasla.png')
     p.unroute('**/v1',odmowa)
     p.get_by_role('button',name='Wybierz konto',exact=True).click()
    wejdz(wygasla)
    l('athResume').click()
    expect(l('atkmh')).to_have_value('36')
    wznowiono=True
   while time.monotonic()-pocz<(2400 if dlugi else 100):
    p.wait_for_timeout(1500)
    if zapisy and zapisy[-1]['meta']:break
    if not p.locator('iframe[title=World]').count():
     assert dlugi and not wznowiono and zapisy
     print('Ponowne logowanie',zapisy[-1]['m'],flush=True)
     wejdz()
     l('athResume').click()
     expect(l('atkmh')).to_have_value('18')
     wznowiono=True
     continue
    if l('athPause').inner_text(timeout=3000)=='Wznów':
     print('Pauza',l('athCount').inner_text(),flush=True)
     l('athPause').click()
   assert zapisy and zapisy[-1]['meta']
   assert abs(zapisy[-1]['m']-(9800 if dlugi else 100))<1e-5
   (out/('9800.json' if dlugi else '100.json')).write_text(json.dumps(zapisy[-1],indent=2))
   wejdz()
   l('athHistory').locator('summary').first.click()
   l('athList').locator('summary').first.click(timeout=10000)
   tekst=l('athList').inner_text()
   assert ('9800 m' if dlugi else '100 m') in tekst.replace(' ','').replace(' ','')
   assert ('32:40.00' if dlugi else '0:10.00') in tekst
   print(tekst[:460])
   p.screenshot(path=out/('one-9800.png' if dlugi else 'one-100.png'))
   print('OK',wznowiono)
   b.close()
 finally:srv.stdin.close()
