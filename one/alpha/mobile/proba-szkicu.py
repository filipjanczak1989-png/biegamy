"""JAN-003 w zwykłym oknie Chromium: bieg wpisany bez sieci, bez włączania czegokolwiek.
Uruchom z korzenia: python3 -u one/alpha/mobile/proba-szkicu.py [katalog na zrzuty]. Dane zmyślone, tylko 127.0.0.1."""
import json, os, re, subprocess, sys, tempfile
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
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

# Wczorajszy bieg nad ranem: próba nie zależy od godziny, także tuż po północy.
WCZORAJ = (datetime.now(ZoneInfo('Europe/Warsaw')) - timedelta(days=1)).date().isoformat()
def wpisz(p, km, minuty, start='05:10', otworz=True):
    if otworz:
        klik(p, re.compile('^Dodaj( aktywność)?$'))
    p.locator('input[type=date]:visible').first.fill(WCZORAJ)
    p.locator('[data-pole=dystans]:visible').first.fill(km)
    p.get_by_label('Czas (minuty)', exact=True).filter(visible=True).first.fill(minuty)
    p.locator('input[type=time]:visible').first.fill(start)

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
                p.add_locator_handler(p.locator('dialog.one-pytanie[open]'), lambda d: d.get_by_role('button').first.click())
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
        # Od 1.3.7: padł już odczyt wersji, więc nic nie wyszło z telefonu. Formularz zostaje na ekranie z polami.
        expect(p.locator('aside').first).to_contain_text('Nic nie zostało wysłane')
        expect(p.locator('[data-pole=dystans]:visible').first).to_have_value('7.31')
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
        # Na urządzeniu wspólnym formularz chowa się sam po dwóch pytaniach bez odpowiedzi. Na zajętej maszynie bywało to przed dotknięciem (odbiór 1.4.0, +58 h):
        # obie drogi kończą się tą samą kartą z odliczaniem i tylko ona się liczy.
        zapisz = q.get_by_role('button', name='Zapisz bieg ręczny', exact=True).filter(visible=True)
        expect(zapisz.or_(q.locator('.pf-odzysk')).first).to_be_visible()
        q.evaluate("()=>[...document.querySelectorAll('button')].find(e=>e.textContent==='Zapisz bieg ręczny'&&e.getClientRects().length)?.click()")
        expect(q.locator('.pf-odzysk')).to_contain_text('Do usunięcia szkicu')
        q.clock.fast_forward(310000)
        expect(q.locator('main')).to_contain_text('Szkic został usunięty')
        foto(q, '5-wspolne')
        c.set_offline(False)
        print('OK urządzenie wspólne: bez kopii, limit 5 minut zachowany', flush=True)
        c.close()

        # 3a. Sieć znika PRZED otwarciem formularza (przegląd PA3-10). Karta zamknięta bez zapisu.
        kopii = "Object.keys(localStorage).filter(k=>k.startsWith('one-szkic-')).length"
        def dokoncz(c, karta, km, minuty, metry):
            p = karta()
            wejdz(p, url, 'Kasia')
            expect(p.locator('.pf-niedokonczony')).to_contain_text(km.replace('.', ',') + ' km · ' + minuty + ' min')
            klik(p, 'Dokończ bieg')
            expect(p.locator('[data-pole=dystans]:visible').first).to_have_value(km)
            klik(p, 'Sprawdź bieg')
            klik(p, 'Zapisz bieg ręczny')
            expect(p.locator('main')).to_contain_text('Bieg zapisany')
            assert zapisane(p, metry) == 1 and p.evaluate(kopii) == 0
            p.close()
        c, karta = telefon('bez-sieci')
        p = karta()
        wejdz(p, url, 'Kasia')
        p.wait_for_timeout(1500)
        c.set_offline(True)
        wpisz(p, '9.21', '53', '03:20')
        expect(p.locator('.stan-kopii:visible')).to_contain_text('Zachowane na tym urządzeniu')
        klik(p, 'Sprawdź bieg')
        p.wait_for_timeout(700)
        zapis = p.get_by_role('button', name='Zapisz bieg ręczny', exact=True).filter(visible=True)
        if zapis.count():
            zapis.first.click()
        p.wait_for_timeout(5000)
        tekst = p.locator('body').inner_text()
        assert 'Nic nie znika' not in tekst and 'Szkic został usunięty' not in tekst, tekst[-600:]
        foto(p, '5a-bez-sieci')
        p.close()
        c.set_offline(False)
        dokoncz(c, karta, '9.21', '53', 9210)
        print('OK sieć zniknęła przed otwarciem formularza, karta zamknięta: bieg czeka na ekranie Dzisiaj', flush=True)

        # 3b. Sześć minut bez sieci: widok jest zamknięty, a bieg dalej da się wpisać i nie ginie.
        p = karta()
        wejdz(p, url, 'Kasia')
        p.wait_for_timeout(1500)
        c.set_offline(True)
        # Przez pierwsze pięć minut zostaje ostatni odczyt. Przesuwamy zegar strony, zamiast czekać.
        p.evaluate("()=>{const t=Date.now.bind(Date);Date.now=()=>t()+360000}")
        expect(p.get_by_role('heading', name='Wpisz bieg bez sieci')).to_be_visible(timeout=20000)
        p.evaluate("()=>{const t=Date.now.bind(Date);Date.now=()=>t()-360000}")
        assert 'km z' not in p.locator('main').inner_text(), 'plan i wyniki zostają zamknięte'
        p.locator('[data-bez-sieci] summary').first.click()
        wpisz(p, '8.42', '51', '01:15', otworz=False)
        expect(p.locator('.stan-kopii:visible')).to_contain_text('Zachowane na tym urządzeniu')
        foto(p, '5b-zamkniety-widok')
        p.close()
        c.set_offline(False)
        dokoncz(c, karta, '8.42', '51', 8420)
        print('OK bez sieci od sześciu minut: bieg wpisany i dokończony później', flush=True)

        # 3c. Dwie karty. Druga oznacza urządzenie jako wspólne, gdy pierwsza ma otwarty formularz i właśnie zapisuje kopie.
        a, b = karta(), karta()
        for x in (a, b):
            wejdz(x, url, 'Kasia')
        for proba in range(5):
            a.bring_to_front()
            wpisz(a, '5.0' + str(proba + 1), '30')
            expect(a.locator('.stan-kopii:visible')).to_contain_text('Zachowane')
            assert a.evaluate(kopii) == 1
            # Bez przerwy zmieniane pole: zapis jest w toku w chwili przełączenia.
            a.evaluate("()=>{const p=[...document.querySelectorAll('[data-pole=dystans]')].find(x=>x.offsetParent);let n=0;window.__pisz=setInterval(()=>{p.value=(5+(n++%90)/100).toFixed(2);p.dispatchEvent(new Event('input',{bubbles:true}))},3)}")
            b.bring_to_front()
            b.evaluate("async()=>{const m=await import('/szkic.mjs');await m.oznaczWspolne(true)}")
            b.wait_for_timeout(600)
            assert [a.evaluate(kopii), b.evaluate(kopii)] == [0, 0], 'po oznaczeniu nie ma żadnej kopii'
            a.evaluate('clearInterval(window.__pisz)')
            a.bring_to_front()
            a.wait_for_timeout(1500)
            foto(a, '5c-wspolne-' + str(proba))
            expect(a.locator('.stan-kopii:visible')).to_contain_text('wspólne')
            a.locator('[data-pole=dystans]:visible').first.fill('6.66')
            a.wait_for_timeout(300)
            assert a.evaluate(kopii) == 0
            a.reload()
            a.wait_for_selector('.osoby article, .pf-view')
            # Konto ma najwyżej dziesięć sesji. Kolejne przeładowania pierwszej karty zamykają najstarszą, czyli drugą, a ta wraca sama i wczytuje się raz.
            for podejscie in range(3):
                try:
                    b.wait_for_selector('.osoby article, .pf-view')
                    b.evaluate("async()=>{const m=await import('/szkic.mjs');await m.oznaczWspolne(false)}")
                    break
                except Exception as e:
                    if podejscie == 2 or 'navigation' not in str(e):
                        raise
            wejdz(a, url, 'Kasia')
        print('OK dwie karty: po oznaczeniu urządzenia jako wspólnego żadna karta nie zostawia kopii, także w trakcie zapisu', flush=True)
        # Formularz schowany na 12 godzin dostaje krótki limit, gdy urządzenie staje się wspólne.
        a.clock.install()
        wpisz(a, '4.44', '25')
        c.set_offline(True)
        a.clock.fast_forward(310000)
        a.clock.run_for(9000)
        expect(a.locator('.pf-odzysk')).to_contain_text('Formularz czeka w tej karcie')
        b.evaluate("async()=>{const m=await import('/szkic.mjs').catch(()=>null);localStorage.setItem('one-wspolne-urzadzenie','1')}")
        expect(a.locator('.pf-odzysk')).to_contain_text('Do usunięcia szkicu')
        a.clock.fast_forward(310000)
        expect(a.locator('main')).to_contain_text('Szkic został usunięty')
        c.set_offline(False)
        print('OK schowany formularz: krótki limit od chwili oznaczenia urządzenia', flush=True)
        c.close()

        # 3c. V-04 i RC3-03: wyliczone tempo, wpisane odcinki i czas w ruchu wracają po zamknięciu karty i zapisują się razem z biegiem.
        c, karta = telefon('serie')
        p = karta()
        wejdz(p, url, 'Kasia')
        wpisz(p, '7.31', '43', '13:10')
        tempo = lambda s: s.locator('[data-pole=tempo]:visible').first
        expect(tempo(p)).to_have_value('5:53')
        p.get_by_text('Powtórzenia, przerwy i międzyczasy', exact=True).filter(visible=True).first.click()
        for rodzaj, ile, metry, czas in (('powtórzenie', '4', '400', '1:40'), ('przerwę', '3', '0', '0:45'), ('międzyczas', None, '1000', '5:2')):
            klik(p, 'Dodaj ' + rodzaj)
            wiersz = p.locator('fieldset:visible', has=p.get_by_label('Dystans (m)', exact=True)).last
            if ile:
                wiersz.get_by_label('Liczba', exact=True).fill(ile)
            wiersz.get_by_label('Dystans (m)', exact=True).fill(metry)
            wiersz.get_by_label('Czas (min:ss)', exact=True).fill(czas)
        p.locator('[data-pole=ruch]:visible').first.fill('41:30')
        p.wait_for_timeout(700)
        expect(p.locator('.stan-kopii:visible')).to_contain_text('Zachowane na tym urządzeniu')
        assert not re.search('1:40|41:30|powtorzenie', json.dumps(p.evaluate("Object.entries(localStorage).filter(([k])=>k.startsWith('one-szkic-'))")))
        p.close()
        p = karta()
        wejdz(p, url, 'Kasia')
        klik(p, 'Dokończ bieg')
        expect(tempo(p)).to_have_value('5:53')
        pola = "()=>[...document.querySelectorAll('dialog[open] fieldset,details[open] fieldset')].filter(f=>f.querySelector('legend')&&f.offsetParent).map(f=>[f.querySelector('legend').textContent,...[...f.querySelectorAll('input')].map(x=>x.value)]).filter(x=>/^(Powtórzenie|Przerwa|Międzyczas)$/.test(x[0]))"
        assert p.evaluate(pola) == [['Powtórzenie', '4', '400', '1:40'], ['Przerwa', '3', '0', '0:45'], ['Międzyczas', '1000', '5:2']], p.evaluate(pola)
        expect(p.locator('[data-pole=ruch]:visible').first).to_have_value('41:30')
        # Niedokończony wiersz wraca niedokończony. Człowiek go kończy, a zmiana dystansu przelicza tempo.
        p.get_by_label('Czas (min:ss)', exact=True).filter(visible=True).last.fill('5:29')
        p.locator('[data-pole=dystans]:visible').first.fill('7.5')
        expect(tempo(p)).to_have_value('5:44')
        foto(p, '5c-serie')
        klik(p, 'Sprawdź bieg')
        klik(p, 'Zapisz bieg ręczny')
        expect(p.locator('main')).to_contain_text('Bieg zapisany')
        w = p.evaluate("""async()=>{const {sesja,rewizja}=window.__s,r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},
            body:JSON.stringify({typ:'treningi',q:{},sesja,rewizja})});const w=(await r.json()).wpisy.find(w=>w.metry===7500);return [w.czas,w.ruch,w.odcinkiReczne.map(o=>[o.ile,o.metry,o.czas])]}""")
        assert w == [2580, 2490, [[4, 400, 100], [3, 0, 45], [1, 1000, 329]]], w
        assert p.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('one-szkic-')).length") == 0
        c.close()
        print('OK odcinki, czas w ruchu i wyliczone tempo wracają po zamknięciu karty i zapisują się z biegiem', flush=True)

        # 3d. PA3-F1 i dwa formularze naraz: każda karta ma własną kopię, wyłączone sprawdzanie odznak wraca wyłączone, nowy wpis nie zastępuje dawnego.
        c, karta = telefon('dwa-formularze')
        a, b = karta(), karta()
        nagrody = lambda s: s.get_by_label(re.compile('^Po zapisie sprawdź odznaki')).filter(visible=True).first
        # Godziny wieczorne: w sobotę Kasia ma w danych próbnych długi bieg od rana i One słusznie pyta, czy to nie ten sam trening.
        for x, km, m, start in ((a, '4.11', '21', '20:10'), (b, '6.22', '33', '21:10')):
            x.bring_to_front()
            wejdz(x, url, 'Kasia')
            wpisz(x, km, m, start)
            expect(x.locator('.stan-kopii:visible')).to_contain_text('Zachowane na tym urządzeniu')
            assert not x.locator('.alpha-odzysk:visible').count(), 'żywy wpis z innej karty nie jest porzucony'
        nagrody(a).set_checked(False)
        for x, km in ((a, '4.12'), (b, '6.23'), (a, '4.13')):
            x.bring_to_front()
            x.locator('[data-pole=dystans]:visible').first.fill(km)
            x.wait_for_timeout(400)
            expect(x.locator('.stan-kopii:visible')).to_contain_text('Zachowane na tym urządzeniu')
        assert a.evaluate(kopii) == 2, 'dwa formularze, dwie kopie'
        foto(a, '5d-dwie-karty')
        a.close()
        b.close()
        trzecia = karta()
        wejdz(trzecia, url, 'Kasia')
        trzecia.wait_for_timeout(1500)
        wpisz(trzecia, '9.99', '59', '22:10')
        expect(trzecia.locator('.alpha-odzysk:visible')).to_contain_text('Masz niedokończone biegi (2). Najnowszy: 4,13 km')
        expect(trzecia.locator('.stan-kopii:visible')).to_contain_text('Zachowane na tym urządzeniu')
        assert trzecia.evaluate(kopii) == 3, 'nowy wpis ma własne miejsce'
        foto(trzecia, '5e-trzeci')
        klik(trzecia, 'Przywróć ten bieg')
        expect(trzecia.locator('[data-pole=dystans]:visible').first).to_have_value('4.13')
        assert not nagrody(trzecia).is_checked(), 'wyłączone sprawdzanie odznak zostaje wyłączone'
        assert trzecia.evaluate(kopii) == 2
        klik(trzecia, 'Sprawdź bieg')
        klik(trzecia, 'Zapisz bieg ręczny')
        # Czekamy na skutek, a nie na zegar: kopia znika dopiero po potwierdzeniu serwera.
        for _ in range(60):
            if trzecia.evaluate(kopii) == 1:
                break
            trzecia.wait_for_timeout(250)
        foto(trzecia, '5f-po-zapisie')
        assert [zapisane(trzecia, 4130), trzecia.evaluate(kopii)] == [1, 1], 'po zapisie zostaje tylko drugi bieg'
        trzecia.close()
        dokoncz(c, karta, '6.23', '33', 6230)
        print('OK dwa formularze naraz: dwie kopie, oba biegi zapisane po jednym razie, wybór odznak zachowany', flush=True)
        c.close()

        # 4. Trener układa prawdziwy plan siłowy: wiele pól, dwa bloki, zmieniona kolejność ćwiczeń. Sieć znika na pół godziny.
        c, karta = telefon('trener')
        t = karta()
        wejdz(t, url, 'Filip', 'Trener')
        klik(t, 'Zajęcia w studiu')
        klik(t, 'Plany siłowe')
        t.locator('summary', has_text='Ułóż nowy plan').click()
        d = t.locator('details', has=t.locator('summary', has_text='Ułóż nowy plan')).last
        def pole(nazwa, wartosc, nr=0):
            f = d.get_by_label(re.compile('^' + re.escape(nazwa))).nth(nr)
            if f.evaluate("e=>e.tagName") == 'SELECT':
                f.select_option(wartosc)
            else:
                f.fill(wartosc)
                f.press('Tab')
        def stan():
            return d.locator('input,select').evaluate_all("l=>l.map(e=>e.type==='checkbox'?e.checked:e.value)")
        pole('Nazwa planu', 'Siła przed maratonem')
        pole('Opis', 'Dwa razy w tygodniu')
        klik(t, 'Dodaj ćwiczenie')
        klik(t, 'Dodaj ćwiczenie')
        cwiczenia = d.get_by_label(re.compile('^Ćwiczenie 1')).first.locator('option').evaluate_all('l=>l.map(o=>o.value)')[:3]
        # Najpierw jedna kolejność, potem odwrotna, razem z powtórzeniami i ciężarem.
        for n in range(3):
            pole('Ćwiczenie ' + str(n + 1), cwiczenia[n])
            pole('Powtórzenia', str(5 + n), n)
        for n in range(3):
            pole('Ćwiczenie ' + str(n + 1), cwiczenia[2 - n])
            pole('Powtórzenia', str(7 - n), n)
            pole('Ciężar, kg', str(20 + 2.5 * n), n)
            pole('Uwaga dla klienta', 'Uwaga ' + str(n + 1), n)
        klik(t, 'Dodaj blok')
        pole('Powtórzenia', '12', 3)
        przed = stan()
        assert len(przed) > 30, len(przed)
        foto(t, '6-trener-plan')
        t.clock.install()
        d.get_by_label(re.compile('^Opis')).first.fill('Dwa razy w tygodniu, po biegu')
        d.get_by_label(re.compile('^Opis')).first.press('Tab')
        przed = stan()
        c.set_offline(True)
        for _ in range(60):
            t.clock.run_for(1000)
            t.wait_for_timeout(250)
            if t.locator('.pf-odzysk').count():
                break
        foto(t, '6-trener')
        expect(t.locator('.pf-odzysk')).to_contain_text('Formularz czeka w tej karcie')
        assert 'Nic nie znika' not in t.locator('.pf-odzysk').inner_text()
        t.clock.fast_forward(1800000)
        c.set_offline(False)
        klik(t, 'Odzyskaj formularz')
        expect(t.get_by_text('Ułóż nowy plan').first).to_be_visible()
        assert stan() == przed, 'każde pole i kolejność ćwiczeń'
        # Odzyskany formularz działa dalej: zmiana i zapis idą na serwer.
        pole('Powtórzenia', '11', 3)
        klik(t, 'Zapisz plan')
        t.wait_for_timeout(2500)
        plany = t.evaluate("""async()=>{const {sesja,rewizja}=window.__s,r=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json','X-One-API':'1'},
            body:JSON.stringify({typ:'studioOs',q:{typ:'planySily'},sesja,rewizja})});return r.json()}""")
        plan = [x for x in plany if x['nazwa'] == 'Siła przed maratonem']
        assert len(plan) == 1, [x['nazwa'] for x in plany]
        b = plan[0]['bloki']
        assert [x['nazwa'] for x in b[0]['cwiczenia']] == cwiczenia[::-1], b[0]
        assert [x['powt'] for x in b[0]['cwiczenia']] == [7, 6, 5] and [x['kg'] for x in b[0]['cwiczenia']] == [20, 22.5, 25], b[0]
        assert len(b) == 2 and b[1]['cwiczenia'][0]['powt'] == 11 and plan[0]['opis'] == 'Dwa razy w tygodniu, po biegu', b
        print('OK plan siłowy trenera wraca po pół godzinie bez sieci: ' + str(len(przed)) + ' pól, kolejność ćwiczeń i zapis', flush=True)
        c.close()
        assert not bledy, bledy[:3]
        print('OK: niedokończony bieg nie ginie, a wspólny telefon nie zdradza cudzego', flush=True)
    finally:
        proc.stdin.close()
        proc.wait(30)
