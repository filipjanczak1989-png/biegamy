"""Próba na jednorazowym serwerze w pamięci, bez zapisu kodów i sesji."""
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
import shutil

def przycisk(p, nazwa):
    return p.get_by_role('button', name=nazwa, exact=True)

def klik(p, nazwa):
    przycisk(p, nazwa).click()
    expect(p.locator('#widok')).to_have_attribute('aria-busy','false')

def zaloguj(p,konto):
    p.goto(url)
    serwer.stdin.write(konto+'\n')
    serwer.stdin.flush()
    kod=serwer.stdout.readline().split()[-1]
    p.get_by_label('Konto').select_option(konto)
    p.get_by_label('Kod jednorazowy').fill(kod)
    klik(p,'Wejdź')
    expect(p.get_by_label('Nowy wpis')).to_be_visible()

def szerokosc(p):
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')

with Popen(['node','serwer.mjs','--demo'],cwd=Path(__file__).parent,stdin=PIPE,stdout=PIPE,text=True) as serwer:
    try:
        url=serwer.stdout.readline().split()[0]
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=shutil.which('chromium'),headless=True)
            print('Chromium',browser.version)
            a,b=[browser.new_page(viewport={'width':w,'height':844}) for w in [390,1280]]
            errors=[]
            for p,k in [(a,'demo'),(b,'b2')]:
                p.on('pageerror',lambda e: errors.append(str(e)))
                p.route('**/*',lambda route: route.continue_() if route.request.url.startswith(url+'/') else route.abort())
                zaloguj(p,k)
                szerokosc(p)
            klik(a,'Profile')
            a.get_by_role('article').filter(has_text='Zawodnik b2').get_by_text('Zaproś').click()
            expect(a.get_by_text('Cofnij zaproszenie')).to_be_visible()
            klik(b,'Profile')
            klik(b,'Przyjmij')
            klik(a,'Tablica')
            a.get_by_label('Nowy wpis').fill('Razem <b>5 km</b>')
            klik(a,'Opublikuj')
            klik(b,'Tablica')
            expect(b.get_by_text('Razem <b>5 km</b>')).to_be_visible()
            b.get_by_label('Komentarz').fill('Brawo!')
            klik(b,'Dodaj komentarz')
            klik(a,'Odśwież')
            expect(a.get_by_text('Brawo!')).to_be_visible()
            klik(a,'Cofnij udostępnienie')
            klik(b,'Odśwież')
            expect(b.get_by_text('Brawo!')).to_have_count(0)
            for n in ['Profile','Pojedynki','Cele','Odznaki','Akcje']:
                klik(a,n)
                szerokosc(a)
                if n=='Cele':
                    klik(a,'Zapisz cele')
                    expect(a.get_by_text('5 km · 50%',exact=False)).to_be_visible()
                if n=='Odznaki':
                    expect(a.locator('.kolekcja').get_by_role('heading',name='Pierwszy krok',exact=True)).to_be_visible()
                    # Gablota zastąpiła .sig-medale. Katalog zawiera również niezdobyte wzory.
                    gablota=a.locator('.bm-skarb')
                    gablota.get_by_role('combobox',name='Ostatnio przyznane').select_option(label='Pierwszy krok')
                    medal=gablota.locator('.bm-ekspozycja')
                    expect(medal.get_by_role('heading',name='Pierwszy krok',exact=True)).to_be_visible()
                    expect(medal).not_to_contain_text('WZÓR')
                    # Od Heritage VII obrazki ładują się dopiero w polu widzenia. decode() bez przewinięcia czeka bez końca.
                    for obrazek in a.locator('img').all():
                        obrazek.scroll_into_view_if_needed()
                    a.wait_for_function('[...document.images].every(i=>i.complete&&i.naturalWidth>0)')
                    assert a.evaluate('Promise.race([Promise.all([...document.images].map(i=>i.decode())).then(()=>true),new Promise((_,fail)=>setTimeout(()=>fail(Error("Limit dekodowania obrazów")),15000))])')
            # Drugie logowanie na tym samym koncie wygasza poprzednią kartę.
            c=browser.new_page(viewport={'width':320,'height':800})
            c.route('**/*',lambda route: route.continue_() if route.request.url.startswith(url+'/') else route.abort())
            zaloguj(c,'b2')
            szerokosc(c)
            klik(b,'Odśwież')
            expect(b.locator('#widok')).to_be_empty()
            expect(b.locator('#login')).to_be_visible()
            klik(a,'Wyloguj')
            expect(a.locator('#widok')).to_be_empty()
            assert not errors, errors
            browser.close()
            print('OK · profile, znajomi, wpis, komentarz, cofnięcie, cele, odznaki, stara sesja, wylogowanie')
    finally:
        serwer.stdin.close()
