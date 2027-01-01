"""Pełny lokalny serwer One, syntetyczny odczyt, brak zewnętrznych usług."""
from pathlib import Path
from subprocess import Popen,PIPE,run
from tempfile import TemporaryDirectory
import os,json,sys
from playwright.sync_api import sync_playwright,expect
here=Path(__file__).resolve().parent
fixtures="""
import {writeFileSync as write} from 'node:fs'
import {trasaProbna,doNativeRun} from './trasy-probne.mjs'
import {doFit,doGpx,doTcx,swiatPrzebiegu} from '../swiat-przebieg.mjs'
const t=trasaProbna([{s:1800,v:3}])
for(const [n,b] of Object.entries({fit:doFit(t),gpx:doGpx(t),tcx:doTcx(t),json:JSON.stringify(doNativeRun(t)), 'hala.tcx':doTcx(swiatPrzebiegu([{s:600,v:3}],{gps:false}))}))write(process.argv.at(-1)+'/b.'+n,b)
"""
with TemporaryDirectory() as tmp,sync_playwright() as pw,Popen(['node','--no-warnings','proba-serwer.mjs','--beta','--bez-plikow'],cwd=Path(sys.argv[1])/'one/convergence',stdin=PIPE,stdout=PIPE,text=True) as server:
 try:
    run(['node','--input-type=module','-e',fixtures,tmp],cwd=here.parent,check=True)
    b=pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'))
    url=server.stdout.readline().strip().rstrip('/')+'/'
    assert url.startswith('http://127.0.0.1:')
    server.stdout.readline()
    bad=[]
    def route(r):
        if not r.request.url.startswith(url) or any(t in (r.request.post_data or '') for t in ['<trkpt','"lat"', '"lon"', '"zdarzenia"']):
            bad.append('poza kontraktem');return r.abort()
        r.continue_()
    for w in [360,1024]:
        p=b.new_page(viewport={'width':w,'height':750},service_workers='block')
        p.set_default_timeout(10000)
        p.on('pageerror',lambda e: bad.append(str(e)))
        p.route('**/*',route);p.add_init_script("sessionStorage.setItem('opowiesc','1')");p.goto(url)
        def click(n):p.get_by_role('button',name=n,exact=True).first.click()
        p.locator('.konta button').filter(has_text='Zawodnik 02').click()
        expect(p.locator('[inert]')).to_have_count(0)
        for n in ['Wróć do tygodnia','Całe menu']:
            if p.get_by_role('button',name=n,exact=True).count():click(n)
        click('Dziennik treningów')
        d=p.locator('details').filter(has=p.locator('> summary',has_text='Analiza treningu z pliku')).first
        if d.get_attribute('open') is None:d.locator('> summary').click()
        for ext in ['fit','gpx','tcx','hala.tcx']:
            p.get_by_label('Plik z treningiem',exact=True).set_input_files(str(Path(tmp)/('b.'+ext)))
            z=p.locator('.opowiesc')
            expect(z).to_be_visible(timeout=5000)
            if ext!='fit':p.get_by_label('Otwarty trening').first.select_option(index=['fit','gpx','tcx','hala.tcx'].index(ext))
            expect(z).to_be_visible()
            z.get_by_label('Międzyczas').select_option('km-2')
            expect(z.locator('h2')).to_contain_text('Kilometr 2')
            assert float(p.get_by_label('Początek fragmentu',exact=True).first.input_value())>0
            assert z.locator('.plot canvas').count()>0
            assert bool(z.locator('.mapa-rama').count())==(ext!='hala.tcx')
            if ext=='fit':
                z.screenshot(path=str(here/'dowody'/f'one-{w}.png'))
            print('One ·',ext,w,'OK')
        p.close()
    assert not bad,bad
    print('OK',b.version)
 finally:
    server.terminate()
