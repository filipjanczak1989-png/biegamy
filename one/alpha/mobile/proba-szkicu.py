"""JAN-003 w zwykłym oknie Chromium: bieg wpisany bez sieci, bez włączania czegokolwiek.
Uruchom z korzenia: python3 -u one/alpha/mobile/proba-szkicu.py [katalog na zrzuty]. Dane zmyślone, tylko 127.0.0.1."""
import json, os, re, subprocess, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

here = Path(__file__).resolve().parent
zrzuty = Path(sys.argv[1]) if len(sys.argv) > 1 else None
bledy = []

def wejdz(p, url, imie, przycisk='Wejdź'):
    p.goto(url)
    p.wait_for_selector('.osoby article, .pf-view')
    if p.locator('.osoby article').count():
        p.locator('.osoby article', has=p.get_by_role('heading', name=imie, exact=True)).get_by_role('button', name=przycisk, exact=True).click()
    p.wait_for_selector('main[data-ekran], main[data-rola]')
    # Ekran trenera dochodzi po kilku odczytach. Próba zaczyna się dopiero, gdy praca na ekranie się skończyła.
    p.wait_for_selector('main[aria-busy=false] h1')
    p.wait_for_function("()=>new Promise(ok=>{const m=document.querySelector('main'),n=m.innerHTML.length;setTimeout(()=>ok(m.getAttribute('aria-busy')==='false'&&m.innerHTML.length===n),700)})")

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).filter(visible=True).first.click()

def foto(p, nazwa):
    if zrzuty:
        zrzuty.mkdir(parents=True, exist_ok=True)
        p.screenshot(path=zrzuty / (nazwa + '.png'))

def wpisz(p, km, minuty):
    klik(p, re.compile('^Dodaj( aktywność)?$'))
    p.locator('[data-pole=dystans]:visible').first.fill(km)
    p.get_by_label('Czas (minuty)', exact=True).filter(visible=True).first.fill(minuty)

def zapisane(p, metry):
    return p.evaluate("""async metry=>{const {sesja,rewizja}=window.__s,r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},
        body:JSON.stringify({typ:'treningi',q:{},sesja,rewizja})});return (await r.json()).wpisy.filter(w=>w.metry===metry).length}""", metry)

with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    config = Path(d) / 'wydanie.json'
    config.write_text(json.dumps(json.loads((here / 'przyklad.json').read_text(encoding='utf8'))), encoding='utf8')
    proc = subprocess.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=here.parents[2], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
        text=True, encoding='utf8', env=dict(os.environ, BM_DIRECTOR_HOME=str(Path(d) / 'studio'), BM_ONE_ALPHA=str(config), BM_DIRECTOR_OPEN='0'))
    try:
        for linia in proc.stdout:
            if linia.startswith('http://127.0.0.1:'):
                url = linia.split()[0]
                break
        else:
            raise RuntimeError('One nie wystartowało')
        def telefon(nazwa):
            c = pw.chromium.launch_persistent_context(Path(d) / nazwa, executable_path=os.environ.get('BM_CHROMIUM'), viewport={'width': 390, 'height': 844},
                is_mobile=True, has_touch=True, locale='pl-PL', timezone_id='Europe/Warsaw')
            def karta():
                p = c.new_page()
                p.set_default_timeout(15000)
                p.on('dialog', lambda x: x.accept())
                p.on('pageerror', lambda e: bledy.append(str(e)[:160]))
                p.add_init_script("""const f=window.fetch;window.fetch=(u,o)=>{try{const b=JSON.parse(o?.body??'null');if(b?.sesja&&'rewizja' in b)window.__s={sesja:b.sesja,rewizja:b.rewizja}}catch{}return f(u,o)}""")
                return p
            return c, karta

        # 1. Ścieżka z JAN-003, nic nie włączone: 7,31 km i 43 min, sieć znika przed zapisem.
        c, karta = telefon('kasia')
        p = karta()
        wejdz(p, url, 'Kasia')
        p.clock.install()
        wpisz(p, '7.31', '43')
        expect(p.locator('.stan-kopii:visible')).to_contain_text('Zachowane na tym urządzeniu')
        foto(p, '1-formularz')
        klik(p, 'Sprawdź bieg')
        c.set_offline(True)
        klik(p, 'Zapisz bieg ręczny')
        expect(p.locator('.pf-odzysk h1')).to_have_text('Zapis niepotwierdzony')
        for ile, po in [(310, '310 s'), (3300, 'godzinie')]:
            p.clock.fast_forward(ile * 1000)
            p.wait_for_timeout(400)
            expect(p.locator('body')).not_to_contain_text('Szkic został usunięty')
            expect(p.get_by_role('button', name='Odzyskaj formularz')).to_be_visible()
            print('OK formularz czeka po ' + po, flush=True)
        foto(p, '2-po-godzinie')
        c.set_offline(False)
        klik(p, 'Odzyskaj formularz')
        expect(p.locator('[data-pole=dystans]:visible').first).to_have_value('7.31')
        expect(p.get_by_label('Czas (minuty)', exact=True).filter(visible=True).first).to_have_value('43')
        print('OK pola wróciły w tej samej karcie', flush=True)

        # 2. Aplikacja zamknięta w połowie. Kopia na urządzeniu jest nieczytelna, a po zalogowaniu bieg czeka na ekranie Dzisiaj.
        p.close()
        q = karta()
        q.goto(url)
        q.wait_for_selector('.osoby article, .pf-view')
        kopie = q.evaluate("Object.entries(localStorage).filter(([k])=>k.startsWith('one-szkic-'))")
        assert len(kopie) == 1 and '7.31' not in json.dumps(kopie) and '43"' not in kopie[0][1], 'jedna zaszyfrowana kopia'
        wejdz(q, url, 'Filip', 'Zawodnik')
        q.wait_for_timeout(1500)
        expect(q.locator('.pf-niedokonczony')).to_have_count(0)
        klik(q, re.compile('^Dodaj( aktywność)?$'))
        q.wait_for_timeout(1200)
        expect(q.locator('.alpha-odzysk')).to_be_hidden()
        assert q.locator('[data-pole=dystans]:visible').first.input_value() != '7.31'
        print('OK inna osoba na tym samym telefonie nie widzi biegu ani informacji o nim', flush=True)
        q.close()
        q = karta()
        wejdz(q, url, 'Kasia')
        expect(q.locator('.pf-niedokonczony')).to_contain_text('7,31 km · 43 min')
        foto(q, '3-dzisiaj')
        assert zapisane(q, 7310) == 0
        klik(q, 'Dokończ bieg')
        expect(q.locator('[data-pole=dystans]:visible').first).to_have_value('7.31')
        expect(q.locator('.stan-kopii:visible')).to_contain_text('Bieg przywrócony')
        foto(q, '4-przywrocony')
        klik(q, 'Sprawdź bieg')
        klik(q, 'Zapisz bieg ręczny')
        expect(q.locator('main')).to_contain_text('Bieg zapisany')
        assert zapisane(q, 7310) == 1, 'dokładnie jeden wpis'
        assert q.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('one-szkic-')).length") == 0, 'po zapisie kopia znika'
        q.reload()
        q.wait_for_selector('.osoby article, .pf-view')
        wejdz(q, url, 'Kasia')
        q.wait_for_timeout(1200)
        expect(q.locator('.pf-niedokonczony')).to_have_count(0)
        print('OK zamknięta aplikacja: bieg dokończony z ekranu Dzisiaj, jeden wpis, kopia usunięta', flush=True)

        # 3. Urządzenie wspólne: kopii nie ma, a pola znikają po 5 minutach, jak dotąd.
        wpisz(q, '5.55', '31')
        expect(q.locator('.stan-kopii:visible')).to_contain_text('Zachowane')
        q.locator('.alpha-szkic summary:visible').first.evaluate('e=>{e.parentElement.open=true;e.scrollIntoView()}')
        foto(q, '4b-ochrona')
        klik(q, 'To wspólne urządzenie, nie zostawiaj kopii')
        expect(q.locator('.stan-kopii:visible')).to_contain_text('Kopii nie ma')
        q.locator('[data-pole=dystans]:visible').first.fill('5.56')
        q.wait_for_timeout(500)
        assert q.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('one-szkic-')).length") == 0
        q.clock.install()
        klik(q, 'Sprawdź bieg')
        c.set_offline(True)
        klik(q, 'Zapisz bieg ręczny')
        expect(q.locator('.pf-odzysk')).to_contain_text('Do usunięcia szkicu')
        q.clock.fast_forward(310000)
        expect(q.locator('main')).to_contain_text('Szkic został usunięty')
        foto(q, '5-wspolne')
        c.set_offline(False)
        print('OK urządzenie wspólne: bez kopii, limit 5 minut zachowany', flush=True)
        c.close()

        # 4. Trener pisze plan albo notatkę i traci sieć na pół godziny.
        c, karta = telefon('trener')
        t = karta()
        wejdz(t, url, 'Filip', 'Trener')
        t.evaluate("""()=>{const x=document.createElement('textarea');x.id='proba-pola';document.querySelector('main').append(x)}""")
        t.clock.install()
        t.locator('#proba-pola').fill('Notatka trenera bez sieci')
        c.set_offline(True)
        for _ in range(60):
            t.clock.run_for(1000)
            t.wait_for_timeout(250)
            if t.locator('.pf-odzysk').count():
                break
        foto(t, '6-trener')
        expect(t.locator('.pf-odzysk')).to_contain_text('Formularz czeka w tej karcie')
        t.clock.fast_forward(1800000)
        c.set_offline(False)
        klik(t, 'Odzyskaj formularz')
        expect(t.locator('#proba-pola')).to_have_value('Notatka trenera bez sieci')
        print('OK pole trenera wraca po pół godzinie bez sieci', flush=True)
        c.close()
        assert not bledy, bledy[:3]
        print('OK: niedokończony bieg nie ginie, a wspólny telefon nie zdradza cudzego', flush=True)
    finally:
        proc.stdin.close()
        proc.wait(30)
