"""Jeden plik, jedno wczytanie: podsumowanie, zapis, pełna karta, trasa, wykresy, odtwarzanie, powrót do trasy po ponownym otwarciu strony i plik z telefonu.
Przeglądarka ustawiona po angielsku. Tylko lokalny serwer i zmyślone pliki."""
import os
import re
import subprocess
import tempfile
from datetime import date, timedelta
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

def klik(p, nazwa, gdzie=None):
    (gdzie or p).get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('[inert]')).to_have_count(0)

def wybor(p, nazwa):
    return p.locator('label').filter(has_text=re.compile('^'+re.escape(nazwa))).locator('select').first

def rozwin(p, tekst, gdzie=None):
    d=(gdzie or p).locator('details').filter(has=p.locator('> summary', has_text=tekst)).first
    if d.get_attribute('open') is None:
        d.locator('> summary').click()
    expect(p.locator('[inert]')).to_have_count(0)
    return d

def foto(p, nazwa):
    if os.getenv('BM_ZRZUTY'):
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / (nazwa + '.png')), full_page=True)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), nazwa

def konto(nazwa, szer):
    p = browser.new_page(viewport={'width':szer,'height':920}, accept_downloads=True, locale='en-US')
    p.add_init_script(LICZ)
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status)+' '+r.url+' '+(r.request.post_data or '')[:160]) if r.status >= 400 else None)
    p.set_default_timeout(9000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=nazwa).click()
    expect(p.locator('[inert]')).to_have_count(0)
    return p

def ekran(p, nazwa):
    if p.get_by_role('button', name='Wróć do tygodnia', exact=True).count():
        klik(p, 'Wróć do tygodnia')
    if p.get_by_role('button', name='Całe menu', exact=True).count():
        klik(p, 'Całe menu')
    klik(p, nazwa)

def stan(p, tekst):
    expect(p.locator('[role=status]').filter(has_text=tekst).first).to_be_visible()

PLIKI="""
import {writeFileSync} from 'node:fs'
import {swiatPrzebiegu,interwaly,doFit,doGpx,doTcx} from '../swiat-przebieg.mjs'
const [katalog,dzien]=process.argv.slice(-2),utc=Date.parse(dzien+'T05:00:00Z')-864e5,z=(n,b)=>writeFileSync(katalog+'/'+n,b)
const bieg=(o,u)=>swiatPrzebiegu(o,{utc:u}),moj=bieg([{s:900,v:3},{s:90,stop:true},{s:600,v:3.6}],utc)
z('moj.fit',doFit(moj))
z('inny.gpx',doGpx(swiatPrzebiegu(interwaly({ile:4,s:232,v:4.3}),{utc:utc-9*864e5,ziarno:5})))
z('porownanie.gpx',doGpx(moj));z('porownanie.tcx',doTcx(moj))
const zly=bieg([{s:1800,v:2}],utc-7*864e5);zly.probki.forEach(x=>{x.d*=1.5});z('sprzeczny.tcx',doTcx(zly))
const hala=bieg([{s:1500,v:2.9}],utc-12*864e5);hala.probki.forEach(x=>{delete x.lat;delete x.lon});z('bieznia.fit',doFit(hala))
const t=bieg([{s:1200,v:3.1}],utc-3*864e5),pr=[];let d=0
for(let i=0;i<=1200;i++){d=i*3.1;pr.push([i,Math.round(d*10)/10,Math.round((52+d/111195)*1e6)/1e6,17,80])}
const trening={sesja:'5b1f0c52-7c2e-4a70-9a55-0a4c1d3f7e10',utc:utc-3*864e5,strefa:'Europe/Warsaw',rodzaj:'Bieg',metry:3720,szacowaneM:0,czas:1200,aktywny:1200,ruch:1200,przerw:0,przerwyS:0,jakosc:'pełna',aplikacja:'0.4-lab'}
z('telefon.json',JSON.stringify({v:1,typ:'biegamy-trening',trening,slad:{v:1,probki:pr,przerwy:[],okrazenia:[]}}))
z('telefon-bez-trasy.json',JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:{...trening,sesja:'5b1f0c52-7c2e-4a70-9a55-0a4c1d3f7e11',utc:utc-5*864e5}}))
"""

LICZ = "document.addEventListener('change',e=>{if(e.target.type==='file'&&e.target.files.length)globalThis.__wyborow=(globalThis.__wyborow??0)+1},true)"
wyborow = lambda p: p.evaluate('globalThis.__wyborow??0')

def sekundy(t):
    m, s = t.split(':')[-2:]
    return int(m)*60+int(s)

def plik(d, nazwa):
    d.get_by_label('Plik z treningiem', exact=True).set_input_files(str(Path(katalog)/nazwa))

def odtwarzanie(p, d):
    expect(d.locator('[data-blok=mapa] canvas').first).to_be_visible(timeout=15000)
    expect(d.locator('figure[data-wykres]').first).to_be_visible()
    expect(d.locator('[data-gotowe=calosc]')).to_have_count(1)
    zegar = d.locator('.bm-metry strong').first
    d.locator('.bm-pasek label').filter(has_text='Szybkość').locator('select').select_option('50')
    d.get_by_role('button', name='Odtwórz', exact=True).click()
    p.wait_for_timeout(1500)
    d.get_by_role('button', name='Wstrzymaj', exact=True).click()
    a = sekundy(zegar.inner_text())
    assert a >= 20, a
    p.wait_for_timeout(600)
    assert sekundy(zegar.inner_text()) == a, 'wstrzymanie trzyma miejsce'
    d.get_by_role('button', name='Od początku', exact=True).click()
    expect(zegar).to_have_text('0:00')
    expect(d).to_contain_text('Odcinki')

def jeden_plik(p):
    ekran(p, 'Dziennik treningów')
    f = rozwin(p, 'Wczytaj plik treningu')
    guzik = f.get_by_role('button', name=re.compile('^Wybierz pliki'))
    expect(guzik).to_be_visible()
    expect(f).to_contain_text('Nie wybrano plików')
    assert not re.search(r'Choose|No file', p.evaluate('document.body.innerText'))
    # Przeglądarka sterowana przejmuje okno pliku dopiero chwilę po włączeniu nasłuchu. Bez tej chwili Enter otwiera okno, którego próba nie widzi.
    p.on('filechooser', lambda o: None)
    p.wait_for_timeout(500)
    guzik.focus()
    with p.expect_file_chooser() as okno:
        p.keyboard.press('Enter')
    okno.value.set_files(str(Path(katalog)/'moj.fit'))
    expect(f.locator('.sig-kafel').first).to_contain_text('Czas ruchu')
    expect(f.locator('.pl-plik')).to_contain_text('Otwarty: moj.fit')
    odtwarzanie(p, f)
    foto(p, 'plik-podglad')
    klik(p, 'Zapisz trening', f)
    z = f.locator('[data-blok=zapis-treningu]')
    expect(z).to_contain_text('zapisany w dzienniku')
    expect(z.get_by_role('heading', name='Szczegóły treningu')).to_be_visible()
    expect(z).to_contain_text('plik FIT')
    # Ta sama trasa i te same wykresy stoją dalej pod kartą. Drugiego wyboru pliku nie było.
    expect(f.locator('[data-blok=mapa] canvas').first).to_be_visible()
    assert wyborow(p) == 1, wyborow(p)
    foto(p, 'plik-po-zapisie')
    # Oglądanie mapy i wykresów to nie jest niezapisany formularz.
    f.locator('.bm-pasek label').filter(has_text='Szybkość').locator('select').select_option('10')
    p.wait_for_timeout(600)
    assert p.evaluate("!dispatchEvent(new Event('beforeunload',{cancelable:true}))") is False, 'wyjście z oglądania nie pyta o niezapisane zmiany'

def wroc_bez_zgody(p):
    # Nikt nie zgodził się na zapamiętanie, więc po ponownym otwarciu strony trasy nie ma i ekran mówi dlaczego.
    p.reload(); p.locator('.konta button').filter(has_text='Zawodnik 02').click(); expect(p.locator('[inert]')).to_have_count(0)
    ekran(p, 'Dziennik treningów')
    k = p.locator('.treningi > section').filter(has_text='plik FIT').first
    expect(p.locator('.szkic-pol:visible')).to_have_count(0)
    d = rozwin(p, 'Trasa, wykresy i odtwarzanie', k)
    expect(d).to_contain_text('nie została zapamiętana na tym urządzeniu')
    plik(d, 'inny.gpx')
    expect(d).to_contain_text('inną godzinę startu')
    expect(d.locator('[data-blok=zapamietaj-trase]')).to_have_count(0)
    plik(d, 'moj.fit')
    expect(d).not_to_contain_text('inną godzinę startu')
    klik(p, 'Zapamiętaj trasę na tym urządzeniu', d)
    expect(d).to_contain_text('Trasa zapamiętana')
    foto(p, 'plik-zapamietaj')

def wroc_z_pamieci(p):
    p.reload(); p.locator('.konta button').filter(has_text='Zawodnik 02').click(); expect(p.locator('[inert]')).to_have_count(0)
    ekran(p, 'Dziennik treningów')
    k = p.locator('.treningi > section').filter(has_text='plik FIT').first
    d = rozwin(p, 'Trasa, wykresy i odtwarzanie · na tym urządzeniu', k)
    odtwarzanie(p, d)
    assert wyborow(p) == 0, 'trasa otwiera się bez wybierania pliku'
    jawne = p.evaluate("""async()=>{const b=await new Promise(o=>{const r=indexedDB.open('one-slady');r.onsuccess=()=>o(r.result)}),t=b.transaction(['pliki','spis','klucze']),g=n=>new Promise(o=>{const r=t.objectStore(n).getAll();r.onsuccess=()=>o(r.result)}),[p,s,k]=[await g('pliki'),await g('spis'),await g('klucze')];let wyjety=true;try{await crypto.subtle.exportKey('raw',k[0])}catch{wyjety=false}return {plikow:p.length,fit:new TextDecoder('latin1').decode(p[0].dane).includes('.FIT'),spis:Object.keys(s[0]).sort().join(),wyjety}}""")
    assert jawne == {'plikow': 1, 'fit': False, 'spis': 'dzien,konto,rozmiar,wpis,zapisano', 'wyjety': False}, jawne
    foto(p, 'plik-z-pamieci')
    with p.expect_download() as pobrany:
        d.get_by_role('button', name='Pobierz oryginalny plik', exact=True).click()
    assert Path(pobrany.value.path()).read_bytes() == (Path(katalog)/'moj.fit').read_bytes()
    d.get_by_role('button', name='Usuń trasę z tego urządzenia', exact=True).click()
    p.locator('dialog.one-pytanie').get_by_role('button', name='Usuń').click()
    expect(p.locator('[inert]')).to_have_count(0)
    assert p.evaluate("async()=>{const b=await new Promise(o=>{const r=indexedDB.open('one-slady');r.onsuccess=()=>o(r.result)});return await new Promise(o=>{const r=b.transaction('pliki').objectStore('pliki').count();r.onsuccess=()=>o(r.result)})}") == 0

def poprawka(p):
    # Dystans poprawiony przez człowieka: dziennik ma jego liczbę, plik swoją, a ekran mówi, skąd różnica. Trasa na mapie się nie zmienia.
    ekran(p, 'Dziennik treningów')
    k = p.locator('.treningi > section').filter(has_text='plik FIT').first
    d = rozwin(p, 'Popraw dystans', k)
    d.get_by_label('Dystans biegu (km)', exact=True).fill('5,2')
    klik(p, 'Zapisz dystans', d)
    expect(p.locator('body')).to_contain_text('Dystans poprawiony na 5,2 km')
    k = p.locator('.treningi > section').filter(has_text='plik FIT').first
    expect(k).to_contain_text('5,2 km')
    d = rozwin(p, 'Trasa, wykresy i odtwarzanie', k)
    plik(d, 'moj.fit')
    expect(d.locator('[data-blok=mapa] canvas').first).to_be_visible(timeout=15000)
    expect(d.locator('[data-roznica-dystansu]')).to_contain_text('W dzienniku 5,2 km, w tym pliku 4,859 km. Dystans w dzienniku poprawiono ręcznie.')
    expect(d.get_by_role('img', name=re.compile('Mapa trasy. 4,86 km'))).to_be_visible()
    foto(p, 'plik-poprawiony-dystans')

def przecinek(p):
    # Przeglądarka jest po angielsku, a osoba pisze z przecinkiem.
    ekran(p, 'Dziennik treningów')
    d = rozwin(p, 'Dodaj bieg ręcznie')
    pole = d.get_by_label('Dystans biegu (km)', exact=True)
    pole.click()
    p.keyboard.type('10,5')
    assert pole.evaluate('x=>x.valueAsNumber') == 10.5, pole.evaluate('x=>x.value')
    pole.fill('')

def bieznia(p):
    # Bez trasy nie ma pustej mapy, a wpis z ręki nie udaje, że ma wykresy.
    ekran(p, 'Dziennik treningów')
    f = rozwin(p, 'Wczytaj plik treningu')
    plik(f, 'bieznia.fit')
    expect(f.locator('[data-gotowe=calosc]')).to_have_count(1)
    expect(f.locator('figure[data-wykres]').first).to_be_visible()
    expect(f.locator('[data-blok=mapa]')).to_have_count(0)
    expect(f).to_contain_text('nie ma trasy')
    klik(p, 'Zapisz trening', f)
    expect(f).to_contain_text('zapisany w dzienniku')
    foto(p, 'plik-bieznia')
    d = rozwin(p, 'Dodaj bieg ręcznie')
    d.get_by_label('Data biegu', exact=True).fill('2026-12-01')
    for nazwa, ile in (('Start biegu', '09:10'), ('Dystans biegu (km)', '6'), ('Czas (minuty)', '36')):
        d.get_by_label(nazwa, exact=True).fill(ile)
    klik(p, 'Sprawdź bieg', d); klik(p, 'Zapisz bieg ręczny')
    k = p.locator('.treningi > section').filter(has_text='wpis ręczny').first
    expect(k).to_be_visible()
    expect(k.locator('[data-trasa-wpisu]')).to_have_count(0)

def telefon(p):
    ekran(p, 'Dziennik treningów')
    f = rozwin(p, 'Wczytaj plik treningu')
    plik(f, 'telefon-bez-trasy.json')
    expect(f).to_contain_text('samo podsumowanie, bez trasy')
    expect(f.locator('[data-blok=mapa]')).to_have_count(0)
    expect(f.locator('figure[data-wykres]')).to_have_count(0)
    foto(p, 'plik-samo-podsumowanie')
    klik(p, 'Nie zapisuj, zamknij podgląd', f)
    expect(f).to_contain_text('Nic nie zapisano')
    plik(f, 'telefon.json')
    odtwarzanie(p, f)
    klik(p, 'Zapisz trening', f)
    expect(f).to_contain_text('Trening zapisany w dzienniku · 3,72 km')
    expect(f.get_by_role('heading', name='Szczegóły treningu')).to_be_visible()
    foto(p, 'plik-z-telefonu')

def te_same_liczby(p):
    # Dziennik i mapa czytają teraz ten sam odczyt. Liczby do zapisu muszą być takie jak z dawnego czytnika, bo po nich serwer poznaje powtórkę.
    for n in ('porownanie.gpx', 'porownanie.tcx', 'sprzeczny.tcx'):
        bajty = list((Path(katalog)/n).read_bytes())
        r = p.evaluate("""async([b,n])=>{const u=new Uint8Array(b),L=await import('/lapy.mjs'),J=await import('/jeden-plik.mjs');const slad={},d=J.jedenPlik(u,n).doDziennika(0);return [JSON.stringify([n.endsWith('tcx')?L.czytajTcx(u,slad):L.czytajGpx(u),slad.jakosc??null]),JSON.stringify([d.lapy,d.obok.jakosc??null])]}""", [bajty, n])
        assert r[0] == r[1], (n, r)
        assert ('slad' in r[1]) == (n == 'sprzeczny.tcx'), (n, r)

def bez_modulu(p):
    # Mapa się nie wczytała: wykresy, kilometry i kształt trasy zostają, a ekran mówi, czego brakuje.
    p.route('**/mapy/**', lambda r: r.abort())
    ekran(p, 'Dziennik treningów')
    d = rozwin(p, 'Wczytaj plik treningu')
    plik(d, 'inny.gpx')
    expect(d.locator('figure[data-wykres]').first).to_be_visible(timeout=15000)
    expect(d).to_contain_text('Odtwarzanie teraz się nie wczytało')
    expect(d.locator('[data-blok=mapa] svg')).to_be_visible()

def wspolne(p):
    # Oznaczenie urządzenia jako wspólnego kasuje zapamiętane trasy, także te z innych treningów.
    ile = "async()=>{const S=await import('/slad-lokalny.mjs');return (await S.spis('b2')).length}"
    p.evaluate("async()=>{const S=await import('/slad-lokalny.mjs');await S.zapamietaj('b2','fit/x',new Uint8Array(500).fill(7),{nazwa:'Śrem.fit',dzien:'2026-12-01'})}")
    assert p.evaluate(ile) == 1
    assert 'rem.fit' not in p.evaluate("async()=>{const b=await new Promise(o=>{const r=indexedDB.open('one-slady');r.onsuccess=()=>o(r.result)}),q=b.transaction(['pliki','spis']);const g=n=>new Promise(o=>{const r=q.objectStore(n).getAll();r.onsuccess=()=>o(r.result)}),[x]=await g('pliki'),[s]=await g('spis');b.close();return new TextDecoder('latin1').decode(x.podpis)+JSON.stringify(s)}")
    p.evaluate("async()=>{const m=await import('/szkic.mjs');await m.oznaczWspolne(true)}")
    assert p.evaluate("localStorage.getItem('one-wspolne-urzadzenie')") == '1'
    assert p.evaluate(ile) == 0
    ekran(p, 'Dziennik treningów')
    d = rozwin(p, 'Wczytaj plik treningu')
    plik(d, 'inny.gpx')
    klik(p, 'Zapisz trening', d)
    expect(d).to_contain_text('oznaczone jako wspólne')
    expect(d.get_by_role('button', name='Zapamiętaj trasę na tym urządzeniu')).to_have_count(0)

bledy=[]
with tempfile.TemporaryDirectory() as katalog, Popen(['node','--no-warnings','proba-serwer.mjs','--beta','--telefon'],cwd=Path(__file__).parent,creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0),stdin=PIPE,stdout=PIPE,text=True) as server:
    try:
        url=server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,executable_path=os.getenv('BM_CHROMIUM') or None,args=['--lang=en-US'])
            a=konto('Zawodnik 02',360)
            dzis=date.fromisoformat(a.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
            subprocess.run(['node','--no-warnings','--input-type=module','-e',PLIKI,'--',katalog,str(dzis)],cwd=Path(__file__).parent,check=True)
            wyslane=[]
            a.on('request', lambda r: wyslane.append((r.url, r.post_data or '')) if r.method == 'POST' else None)
            for krok in (jeden_plik,wroc_bez_zgody,wroc_z_pamieci,poprawka,przecinek,bieznia,telefon,te_same_liczby):
                krok(a)
                print('  '+krok.__name__, flush=True)
            # Położenie nie wychodzi z przeglądarki ani razem z zapisem biegu, ani przy oglądaniu trasy.
            for adres, tresc in wyslane:
                assert not re.search(r'"lat"|"lon"|trkpt|semicircle|52[.][0-9]{3}', tresc), tresc[:300]
            for krok in (bez_modulu,wspolne):
                krok(konto('Zawodnik 02',1280))
                print('  '+krok.__name__, flush=True)
            assert not bledy,bledy
            print('OK · jeden plik: podgląd, zapis, karta, trasa, odtwarzanie i powrót do trasy')
    finally:
        server.stdin.close()
        server.wait(timeout=20)
