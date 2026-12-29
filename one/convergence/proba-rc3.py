"""RC3-06, RC3-07 i RC2-12 w prawdziwym interfejsie osobistej Alfy, bez skanera zdjęć. Dane zmyślone, tylko 127.0.0.1.
Kryteria odbioru: one/koordynacja/RC3.md. Serwer sprawdza osobno one/rc3-korekta-pliki.test.mjs."""
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo
import json, os, re, subprocess as sp, tempfile
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
WCZORAJ = (datetime.now(ZoneInfo('Europe/Warsaw')) - timedelta(days=1)).date()
PLIKI = """
import {writeFileSync} from 'node:fs'
import {swiatPrzebiegu,doFit,doGpx,doTcx} from './one/swiat-przebieg.mjs'
const [katalog,dzien]=process.argv.slice(-2),utc=n=>Date.parse(dzien+'T04:00:00Z')-n*864e5,bieg=(n,s)=>swiatPrzebiegu([{s,v:3}],{utc:utc(n),ziarno:n+3})
writeFileSync(katalog+'/bieg.fit',doFit(bieg(20,1500)))
writeFileSync(katalog+'/bieg.tcx',doTcx(bieg(21,1600)))
writeFileSync(katalog+'/bieg.gpx',doGpx(bieg(22,1700)))
"""
PODGLAD = """const f=window.fetch;window.__raz=null;window.__poszlo=[];window.fetch=(u,o)=>{try{const b=JSON.parse(o?.body??'null');
  if(b?.sesja&&'rewizja' in b)window.__s={sesja:b.sesja,rewizja:b.rewizja};if(b?.typ)window.__poszlo.push(b.typ)
  if(window.__raz&&b?.typ===window.__raz){window.__raz=null;return Promise.reject(new DOMException('signal timed out','TimeoutError'))}}catch{}return f(u,o)}"""
with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    sp.run(['node', '--no-warnings', '--input-type=module', '-e', PLIKI, '--', d, str(WCZORAJ)], cwd=ROOT, check=True)
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0', 'BM_OCR_LAB': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        bledy = []
        def wejdz(szerokosc=390):
            p = b.new_page(viewport={'width': szerokosc, 'height': 844}, locale='pl-PL', timezone_id='Europe/Warsaw')
            p.set_default_timeout(20000)
            p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
            p.on('dialog', lambda x: x.accept())
            p.add_init_script(PODGLAD)
            p.goto(url)
            p.locator('.osoby article', has=p.get_by_role('heading', name='Kasia', exact=True)).get_by_role('button', name='Wejdź', exact=True).click()
            p.wait_for_selector('main[aria-busy=false] h1')
            p.wait_for_timeout(2500)
            return p
        def klik(p, nazwa):
            p.get_by_role('button', name=nazwa, exact=True).filter(visible=True).last.click()
        def biegi(p):
            return p.evaluate("""async()=>{const w=[];for(let od=0;od!==undefined;){const r=await (await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},
              body:JSON.stringify({typ:'treningi',q:od?{od}:{},...window.__s})})).json();w.push(...r.wpisy);od=r.dalej}return w.filter(x=>x.grupa==='bieg').map(x=>[x.dostawca,x.id,x.metry,x.czas,x.rodzaj,x.zrodloImportu??null,x.ruch??null])}""")
        p = wejdz()

        # RC2-12: jedno przekroczenie czasu przy zmianie ekranu nie zabiera tego, co widać.
        for szerokosc, okno in ((390, p), (1366, wejdz(1366))):
            for typ in ('mojKalendarz', 'tydzienPlanu'):
                dlugosc = okno.evaluate("document.querySelector('main').innerText.length")
                okno.evaluate('t=>{window.__raz=t}', typ)
                klik(okno, 'Trening')
                okno.wait_for_function("()=>window.__raz===null", timeout=15000)
                okno.wait_for_timeout(1500)
                assert okno.evaluate("document.querySelector('main').innerText.length") > min(300, dlugosc / 2), (szerokosc, typ, 'ekran zniknął')
                expect(okno.get_by_role('button', name='Trening', exact=True).filter(visible=True).last).to_be_visible()
                klik(okno, 'Trening')
                okno.wait_for_selector('main[aria-busy=false]')
                okno.wait_for_timeout(800)
                klik(okno, 'Dzisiaj')
                okno.wait_for_selector('main[aria-busy=false] h1')
                okno.wait_for_timeout(800)
        okno.close()
        print('OK RC2-12 przekroczony czas przy wejściu w Trening zostawia ekran i menu, druga próba działa', flush=True)

        # RC3-06: ten sam bieg drugi raz, z innym rodzajem.
        def wpisz(rodzaj=None):
            klik(p, 'Dodaj aktywność')
            okno = p.locator('dialog.pf-add[open]')
            okno.locator('input[type=date]').first.fill(str(WCZORAJ))
            okno.locator('[data-pole=dystans]').first.fill('7.315')
            okno.get_by_label('Czas (minuty)', exact=True).fill('43')
            okno.locator('input[type=time]').first.fill('13:20')
            if rodzaj:
                okno.locator('summary', has_text='rodzaj biegu').click()
                okno.locator('[data-pole=rodzaj]').select_option(rodzaj)
            klik(p, 'Sprawdź bieg')
            klik(p, 'Zapisz bieg ręczny')
            return okno
        przed = biegi(p)
        wpisz()
        expect(p.locator('main')).to_contain_text('Bieg zapisany')
        p.wait_for_timeout(1000)
        okno = wpisz('Start')
        expect(okno).to_contain_text('Ten bieg już jest w dzienniku')
        expect(okno).to_contain_text('Rodzaj w dzienniku: nie podano. W formularzu: Start. Drugi wpis nie powstanie.')
        moje = lambda: [w for w in biegi(p) if w[2] == 7315]
        assert [w[4] for w in moje()] == [None], moje()
        klik(p, 'Zmień rodzaj na „Start”')
        p.wait_for_selector('main[aria-busy=false]')
        p.wait_for_timeout(1500)
        po = biegi(p)
        assert [w[4] for w in po if w[2] == 7315] == ['Start'] and len(po) == len(przed) + 1, po
        p.goto(url)
        p.wait_for_selector('.osoby article, .pf-view')
        p.close()
        p = wejdz()
        assert [w[4] for w in biegi(p) if w[2] == 7315] == ['Start']
        okno = wpisz('Tempo')
        expect(okno).to_contain_text('Rodzaj w dzienniku: Start. W formularzu: Tempo.')
        klik(p, 'Zostaw wpis bez zmian')
        p.wait_for_timeout(1500)
        assert [w[4] for w in biegi(p) if w[2] == 7315] == ['Start']
        print('OK RC3-06 ekran pokazuje różnicę, zmiana dopiero po potwierdzeniu, jeden wpis, zostaje po ponownym wejściu', flush=True)

        # RC3-07: analiza i zapis to dwa osobne wybory. Skaner jest wyłączony, a pliki działają.
        assert p.evaluate("document.querySelector('meta[name=one-ocr-lab]')") is None
        if p.locator('dialog[open]').count():
            p.locator('dialog[open]').get_by_role('button', name='Zamknij', exact=True).click()
        def pliki(wybor):
            klik(p, 'Dzisiaj')
            p.wait_for_selector('main[aria-busy=false] h1')
            p.wait_for_timeout(600)
            klik(p, 'Dodaj aktywność')
            p.locator('.u-pliki > summary').filter(visible=True).click()
            klik(p, wybor)
            p.wait_for_selector('main[aria-busy=false]')
            p.wait_for_timeout(800)
        stan = biegi(p)
        pliki('Tylko przeanalizuj plik')
        p.get_by_label('Plik z treningiem', exact=True).set_input_files(str(Path(d) / 'bieg.tcx'))
        expect(p.locator('[data-blok=przebieg-pliku]')).to_contain_text('nic się nie zapisuje w dzienniku')
        p.wait_for_timeout(1500)
        assert biegi(p) == stan, 'sama analiza nie zapisuje'
        for format in ('fit', 'tcx', 'gpx'):
            znak = format.upper()
            stan = biegi(p)
            pliki('Dodaj bieg z pliku do dziennika')
            d1 = p.locator('.samodzielny-gpx').first
            pole = d1.locator('input[type=file]')
            pole.set_input_files(str(Path(d) / ('bieg.' + format)))
            expect(d1).to_contain_text('Źródło · plik ' + znak)
            expect(d1).to_contain_text('To jeszcze nie jest w dzienniku.')
            klik(p, 'Anuluj zapis ' + znak)
            assert biegi(p) == stan, znak + ': anulowanie zostawia dziennik bez zmian'
            for raz in (1, 2):
                pole.set_input_files(str(Path(d) / ('bieg.' + format)))
                klik(p, 'Potwierdzam zapis ' + znak + ' do dziennika')
                expect(d1).to_contain_text('Bieg ' + znak + ' zapisany w dzienniku' if raz == 1 else 'Ten ślad jest już w dzienniku.')
                p.wait_for_timeout(700)
            nowe = [w for w in biegi(p) if w not in stan]
            assert len(nowe) == 1 and nowe[0][5] == (None if format == 'gpx' else format) and (nowe[0][6] is not None) == (format == 'fit'), nowe
        ostatni = biegi(p)
        p.close()
        p = wejdz()
        assert biegi(p) == ostatni
        print('OK RC3-07 FIT, TCX i GPX: podgląd, anulowanie, jeden zapis ze źródłem, powtórka bez duplikatu, sama analiza bez zapisu', flush=True)
        assert not bledy, bledy[:3]
    finally:
        serwer.stdin.close()
        serwer.wait(30)
