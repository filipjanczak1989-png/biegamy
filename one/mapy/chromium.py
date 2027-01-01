"""Pełny lokalny serwer One, syntetyczny odczyt, brak zewnętrznych usług."""
from pathlib import Path
from subprocess import Popen,PIPE,run
from tempfile import TemporaryDirectory
import os,json
from playwright.sync_api import sync_playwright,expect
here=Path(__file__).resolve().parent
fixtures="""
import {writeFileSync as write} from 'node:fs'
import {trasaProbna,doNativeRun} from './trasy-probne.mjs'
import {doFit,doGpx,doTcx,swiatPrzebiegu} from '../swiat-przebieg.mjs'
const t=trasaProbna([{s:1800,v:3}])
for(const [n,b] of Object.entries({fit:doFit(t),gpx:doGpx(t),tcx:doTcx(t),json:JSON.stringify(doNativeRun(t)), 'hala.tcx':doTcx(swiatPrzebiegu([{s:600,v:3}],{gps:false}))}))write(process.argv.at(-1)+'/b.'+n,b)
"""
with TemporaryDirectory() as tmp,sync_playwright() as pw,Popen(['node','--no-warnings','proba-serwer.mjs','--beta','--bez-plikow'],cwd=here.parent/'convergence',stdin=PIPE,stdout=PIPE,text=True) as server:
 try:
    run(['node','--input-type=module','-e',fixtures,tmp],cwd=here,check=True)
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
        p.route('**/*',route);p.goto(url)
        def click(n):p.get_by_role('button',name=n,exact=True).first.click()
        p.locator('.konta button').filter(has_text='Zawodnik 02').click()
        expect(p.locator('[inert]')).to_have_count(0)
        for n in ['Wróć do tygodnia','Całe menu']:
            if p.get_by_role('button',name=n,exact=True).count():click(n)
        click('Dziennik treningów')
        d=p.locator('details').filter(has=p.locator('> summary',has_text='Analiza treningu z pliku')).first
        if d.get_attribute('open') is None:d.locator('> summary').click()
        for ext in ['fit','gpx','tcx','json','hala.tcx']:
            p.get_by_label('Plik z treningiem',exact=True).set_input_files(str(Path(tmp)/('b.'+ext)))
            click('Odtwarzanie bez GPS' if ext=='hala.tcx' else 'Mapa i odtwarzanie')
            z=p.locator('.bm-trasa')
            expect(z).to_be_visible()
            assert bool(z.locator('canvas').count())==(ext!='hala.tcx')
            pos=z.locator('input[type=range]').first
            pos.evaluate("e=>{e.value=60;e.dispatchEvent(new Event('input'))}")
            assert p.locator('.celownik').count()
            z.get_by_text('Odtwórz',exact=True).click()
            p.wait_for_function("()=>Number(document.querySelector('.bm-trasa input[type=range]').value)>60")
            z.get_by_text('Pauza',exact=True).click()
            assert z.evaluate('e=>e.scrollWidth<=e.clientWidth')
            if ext=='fit':
                z.screenshot(path=str(Path(os.getenv('BM_MAPY_PNG',here/'dowody-II'))/f'fit-{w}.png'))
            p.get_by_label('Początek fragmentu',exact=True).evaluate("e=>{e.value=30;e.dispatchEvent(new Event('input'))}")
            assert '0:30' in p.locator('[data-blok=fragment]').inner_text()
            print('Replay' ,w,ext,flush=True)
            click('Usuń otwarte trasy z widoku')
            expect(z).to_have_count(0)
        p.evaluate("""async z=>{
          const {replayTelefonu}=await import('./mapy/telefon.mjs')
          const host=document.body.appendChild(document.createElement('section')), c=new AbortController()
          const sesja=z[0].sesja
          const v=await replayTelefonu(host,{most:async()=>({ok:true,v:1,przebieg:{zdarzenia:z}}),sesja,maDostep:s=>s===sesja,signal:c.signal})
          if(!host.querySelector('canvas'))throw Error('brak trasy')
          c.abort()
          if(v.stan()||host.querySelector('canvas'))throw Error('po sesji')
          host.remove()
        }""",json.loads((Path(tmp)/'b.json').read_text()))
        print('Kontrakt mostu i odłączenie',w)
        p.evaluate("""async bytes=>{
          const fit=new Uint8Array(bytes)
          const aside=document.body.appendChild(document.createElement('aside'))
          window.asideTest=aside
          const {zbior,indeks}=await import('./mapy/zbior.mjs'),{przygotuj}=await import('./mapy/przestrzen.mjs'),{zPliku}=await import('./mapy/zrodla.mjs')
          window.ctrl=new AbortController()
          const linie=indeks(przygotuj(zPliku(fit,'a.fit')))
          const l=Array.from({length:1825},(_,i)=>({id:i+1,osoba:'A',typ:'bieg',dzien:new Date(Date.UTC(2021,0,i+1)).toISOString().slice(0,10),zatwierdzona:true,metry:5400,linie:structuredClone(linie)}))
          const t=performance.now()
          zbior(aside,l,{osoba:'A',signal:ctrl.signal,dostep:()=>true})
          window.czas=performance.now()-t
        }""",list((Path(tmp)/'b.fit').read_bytes()))
        a=p.locator('aside').last
        print(w,'1825 tras ms',p.evaluate('czas'))
        a.locator('input[type=checkbox]').check()
        a.locator('select').first.select_option('2024')
        assert '366 / 366' in a.locator('p').inner_text()
        p.evaluate('ctrl.abort()')
        assert not a.locator('canvas').count()
        p.close()
    p=b.new_page(service_workers='block')
    p.route('**/*',route)
    p.route('**/mapy/widok.mjs',lambda r:r.abort())
    p.goto(url)
    p.locator('.konta button').filter(has_text='Zawodnik 02').click()
    expect(p.locator('[inert]')).to_have_count(0)
    for n in ['Wróć do tygodnia','Całe menu']:
        if p.get_by_role('button',name=n,exact=True).count():click(n)
    click('Dziennik treningów')
    d=p.locator('details').filter(has=p.locator('> summary',has_text='Analiza treningu z pliku')).first
    if d.get_attribute('open') is None:d.locator('> summary').click()
    p.get_by_label('Plik z treningiem',exact=True).set_input_files(str(Path(tmp)/'b.fit'))
    click('Mapa i odtwarzanie')
    expect(p.get_by_text('Nie udało się otworzyć odtwarzania',exact=False)).to_be_visible()
    expect(p.locator('[data-blok=mapa] svg').first).to_be_visible()
    assert p.locator('[data-blok=wykresy] svg').count()>1
    print('Brak modułu · analiza zachowana')
    assert not bad,bad
    print('OK Chromium',b.version)
 finally:
    server.terminate()
