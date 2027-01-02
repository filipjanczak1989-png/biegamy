"""From the repository with demo data. Optional benchmark requires 5 logical CPUs."""
import sys
import os
import time
import tempfile
import statistics
from pathlib import Path
from subprocess import Popen,PIPE,run
from playwright.sync_api import sync_playwright,expect

source=Path(sys.argv[1]).resolve()
here=Path(__file__).resolve().parent
one=here.parents[3]/'one'
benchmark=len(sys.argv)>2 and sys.argv[2]=='--race'
cpus=sorted(os.sched_getaffinity(0))
if benchmark:
    assert len(cpus)>=5
    os.sched_setaffinity(0,cpus[2:])
host=['taskset','-c',','.join(map(str,cpus[:2]))] if benchmark else []

def open_app(user,local):
    page=browser.new_page(viewport={'width':360,'height':800},has_touch=True)
    page.set_default_timeout(8000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(url)
    page.locator('.konta button').filter(has_text=user).click()
    expect(page.locator('[inert]')).to_have_count(0)
    page.get_by_role('button',name='Dziennik treningów',exact=True).first.click()
    expect(page.locator('[inert]')).to_have_count(0)
    d=page.locator('details.samodzielny-gpx').first
    d.locator('> summary').click()
    d.locator('input[type=file]').wait_for(state='attached')
    if local:
        d.get_by_text('Analizuj na urządzeniu',exact=True).click()
        d.locator('[data-lokalnie=gotowe]').wait_for()
    page.wait_for_timeout(600)
    requests=[]
    page.on('request',lambda r:requests.append((r.post_data_json or {}).get('typ','POST') if r.method=='POST' else r.method))
    return page,d,requests

def analyse(page,d,requests):
    d.locator('input[type=file]').set_input_files(source)
    d.locator('[data-gotowe=calosc]').wait_for()
    d.get_by_text('Co sądzisz o tym biegu?',exact=True).click()
    d.get_by_label('Zapytaj o ten bieg').fill('Który kilometr był najszybszy?')
    d.get_by_text('Zapytaj',exact=True).click()
    expect(d.locator('[data-blok=co-sadzisz]')).to_contain_text('4:54')
    d.get_by_text('Odtwórz',exact=True).first.click()
    page.wait_for_timeout(600)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors

def check():
    for local in (False,True):
        page,d,requests=open_app('Zawodnik 02',local)
        if local:page.context.set_offline(True)
        analyse(page,d,requests)
        print('lokalnie',local,'POST',len([r for r in requests if r!='GET']),'razem',len(requests),'błędy',len(errors),flush=True)
        if local:
            assert set(requests)<={'kontekst','obserwuj'},requests
            print('Tło sesji',requests)
            page.context.set_offline(False)
            d.get_by_text('Połącz z dziennikiem',exact=True).click()
            d.get_by_text('Zapisz trening',exact=True).click()
            expect(page.locator('body')).to_contain_text('Bieg FIT zapisany w dzienniku')
            print('Zapis po powrocie do dziennika OK')
        else: assert 'porownaj' in requests
        page.close()

def measure(folder):
    go=(here.parent/'lab/race.go').read_text().replace('"/disk/"','"./"')
    (folder/'race.go').write_text(go)
    run([os.getenv('GO','go'),'build','-o','race','race.go'],cwd=folder,check=True)
    tabs=[open_app(n,True) for n in ('Zawodnik 02','Zawodnik klubu')]
    ratios=[]
    for i in range(1,6):
        p95={}
        for tag in (('idle','view') if i%2 else ('view','idle')):
            for page,d,requests in tabs:requests.clear()
            with Popen(host+['./race',tag+str(i)],cwd=folder,stdout=PIPE,text=True,env={**os.environ,'GOMAXPROCS':'2'}) as race:
                t=time.monotonic()
                if tag=='view':
                    for tab,offset in zip(tabs,[.6,5.1]):
                        tab[0].wait_for_timeout(max(0,(offset+t-time.monotonic())*1000))
                        analyse(*tab)
                        tab[1].get_by_text('Zamknij podgląd',exact=True).click()
                    assert time.monotonic()-t<10.4
                tabs[0][0].wait_for_timeout(max(0,(10.4+t-time.monotonic())*1000))
                line=race.communicate(timeout=10)[0].strip()
                assert race.returncode==0
            traffic=tabs[0][2]+tabs[1][2]
            print(line,'session',len(traffic),flush=True)
            assert set(traffic)<={'kontekst','obserwuj'},traffic
            values=dict(x.split('=') for x in line.split()[2:])
            assert values['records']=='500' and values['frames']=='3200' and not errors
            p95[tag]=int(values['p95_us'])
        ratios.append(100*(p95['view']/p95['idle']-1))
    print('paired %',*[round(r,2) for r in ratios],'median',round(statistics.median(ratios),2),'below 10%',sum(r<10 for r in ratios))

errors=[]
with Popen(host+['node','--no-warnings','proba-serwer.mjs','--beta','--telefon'],cwd=one/'convergence',stdin=PIPE,stdout=PIPE,text=True) as server:
    try:
        url=server.stdout.readline().strip()
        with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
            browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
            if benchmark:measure(Path(tmp))
            else:check()
            browser.close()
    finally:
        server.stdin.close()
        server.wait(20)
