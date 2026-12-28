"""Trening z planu w World: cele odcinków widać w panelu One, licznik dochodzi do końca, a po powrocie jest przy wyniku gry.
One na lokalnej bazie demonstracyjnej. Tylko odpowiedź o planie ma podstawione krótkie odcinki, żeby próba trwała sekundy.
  BM_CHROMIUM=<chrome> python3 one/world/qa/plan.py <katalog na zrzuty>
"""
import os, subprocess, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
host="""import {serwer} from './one/serwer.mjs'
import {klub} from './one/klub.mjs'
import {seriaSQLite} from './one/seria-sqlite.mjs'
import {DatabaseSync} from 'node:sqlite'
const [,dir]=process.argv
const s=serwer(null,seriaSQLite(dir+'/serie.sqlite'),undefined,null,klub(dir+'/klub.sqlite'),null,new DatabaseSync(dir+'/heritage.sqlite',{timeout:5000}))
s.listen(0,'127.0.0.1',()=>console.log(s.address().port))
process.stdin.resume();process.stdin.on('end',()=>process.exit(0))"""
lista=[dict(powtorzenia=1,przerwa=0,tempo=None,rodzaj='Rozgrzewka',sekundy=3),
       dict(powtorzenia=2,przerwa=0,tempo=330,tempoDo=350,strefa=3,kadencja=156,rodzaj='Interwał',metry=14,postojSek=2),
       dict(powtorzenia=1,przerwa=0,tempo=None,rodzaj='Schłodzenie',sekundy=3)]
with tempfile.TemporaryDirectory() as dir, subprocess.Popen(['node','--no-warnings','--input-type=module','-e',host,dir],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True) as srv:
    try:
        url='http://127.0.0.1:'+srv.stdout.readline().strip()
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM') or None)
            p=b.new_page(viewport=dict(width=1160,height=900))
            errors=[]
            def test(r):
                if not r.request.url.startswith(url+'/'):
                    errors.append('zewnętrzny URL')
                    return r.abort()
                if r.request.url==url+'/v1' and r.request.post_data_json['typ']=='dzien':
                    odp=r.fetch()
                    d=odp.json()
                    d['tydzien']['biegowy']=[[dict(typ='Bieg',metry=28,odcinki=lista)] for _ in range(7)]
                    return r.fulfill(response=odp,json=d)
                r.continue_()
            p.route('**/*',test)
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.goto(url)
            p.get_by_text('Zawodnik 02',exact=True).first.click()
            def world():
                p.get_by_text('World',exact=True).first.click()
                f=p.frame_locator('iframe[title=World]')
                expect(f.locator('#start')).to_be_enabled(timeout=40000)
                return f
            f=world()
            expect(f.locator('#format option[value=plan]')).to_be_enabled(timeout=8000)
            f.locator('#konfiguracja summary').first.click()
            for k,v in [('grafika','UHD605'),('tryb','trening'),('naped','symulator'),('czestosc','-1'),('format','plan')]:
                f.locator('#'+k).select_option(v)
            f.locator('#dopasuj').click()
            f.locator('#start').click()
            expect(p.get_by_text('Plan · 2/5',exact=False)).to_be_visible(timeout=40000)
            expect(p.get_by_text('5:30–5:50/km · Z3',exact=False).first).to_be_visible()
            f.locator('#strefa').select_option('3')
            p.screenshot(path=out/'plan.png')
            expect(f.locator('#roznica')).to_contain_text('Odcinki ukończone',timeout=60000)
            f.locator('#stop').click()
            expect(p.get_by_text('Wynik wirtualny zapisany',exact=False).first).to_be_visible(timeout=20000)
            p.get_by_text('Wróć do tygodnia',exact=True).first.click()
            expect(p.get_by_text('5 / 5 odcinków planu ukończonych w symulacji',exact=True)).to_be_visible(timeout=15000)
            p.screenshot(path=out/'powrot.png')
            expect(world().locator('#czestosc')).to_have_value('-1')
            assert not errors,errors
            print('OK · One → 5/5 → One · UHD605 na rendererze testowym · cisza po powrocie')
            b.close()
    finally:
        srv.stdin.close()
