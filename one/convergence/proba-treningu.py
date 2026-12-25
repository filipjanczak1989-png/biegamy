"""Trening opisany słowami: zawodnik i trener, telefon i komputer. Tylko lokalny serwer z danymi prób."""
import os
import subprocess
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

WZOR='3 km spokojnie + 3 × (4 × 400 m po 78–80 s, przerwa 200 m truchtu między powtórzeniami), przerwa między seriami 3 min + 2 km schłodzenia.'

def klik(p, nazwa, gdzie=None):
    (gdzie or p).get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('[inert]')).to_have_count(0)

def foto(p, nazwa):
    if os.getenv('BM_ZRZUTY'):
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / (nazwa + '.png')), full_page=True)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), nazwa

def konto(nazwa, szer):
    p = browser.new_page(viewport={'width':szer,'height':920})
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status)+' '+r.url) if r.status >= 400 else None)
    def trasa(r):
        if r.request.url.startswith(url+'/'):
            return r.continue_()
        bledy.append(r.request.url)
        r.abort()
    p.route('**/*', trasa)
    p.set_default_timeout(9000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=nazwa).click()
    expect(p.locator('[inert]')).to_have_count(0)
    return p

bledy=[]
with Popen(['node','--no-warnings','proba-serwer.mjs'],cwd=Path(__file__).parent,creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0), stdin=PIPE,stdout=PIPE,text=True) as server:
    try:
        url=server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,executable_path=os.getenv('BM_CHROMIUM') or None)
            a=konto('Zawodnik 02',360)
            klik(a,'Plan i wykonanie')
            formularz=a.locator('details').filter(has=a.locator('> summary',has_text='Zaplanuj własny trening')).last
            formularz.locator('> summary').click()
            formularz.get_by_text('Opisz trening słowami',exact=True).click()
            pole=formularz.get_by_label('Trening',exact=True)
            # Niezrozumiany fragment nie znika po cichu i nie zapisuje się jako trening.
            pole.fill('8 x 400 m bokiem')
            klik(a,'Przelicz trening',formularz)
            expect(formularz).to_contain_text('Nie rozumiem: „bokiem”')
            pole.fill(WZOR)
            klik(a,'Przelicz trening',formularz)
            podglad=formularz.locator('[data-blok=trening]')
            for t in ['11,6 km','12','4,8 km, z przerwami 6,6 km','15:36 – 16:00','co najmniej 21:36 – 22:00','Bez pełnej sumy']:
                expect(podglad).to_contain_text(t)
            expect(formularz.locator('select').first).to_have_value('Interwały')
            podglad.get_by_text('Część po części · 25').click()
            expect(podglad.locator('li')).to_have_count(25)
            foto(a,'trening-zawodnik')
            klik(a,'Dodaj do planu',formularz)
            karta=a.locator('.jednostka').filter(has_text='3 × (4 × 400 m w 78–80 s')
            expect(karta).to_have_count(1)
            karta.get_by_text('Struktura treningu',exact=True).click()
            expect(karta.locator('[data-blok=trening]').first).to_contain_text('11,6 km')
            foto(a,'trening-w-planie')
            # Po odświeżeniu struktura jest w edytorze i daje się zmienić.
            a=konto('Zawodnik 02',1280)
            klik(a,'Plan i wykonanie')
            karta=a.locator('.jednostka').filter(has_text='3 × (4 × 400 m w 78–80 s')
            zmiana=karta.locator('details').filter(has=a.locator('> summary',has_text='Zmień własny trening'))
            zmiana.locator('> summary').click()
            zmiana.get_by_label('Trening',exact=True).fill('2 km rozgrzewki + 5 x 1000 m tempo 4:00-4:10, przerwa 2 min truchtu + 2 km schłodzenia')
            klik(a,'Przelicz trening',zmiana)
            klik(a,'Zapisz zmianę planu',zmiana)
            expect(a.locator('.jednostka').filter(has_text='5 × 1 km tempo 4:00–4:10/km')).to_have_count(1)
            tr=konto('Studio • trzy role',1280)
            klik(tr,'Warsztat planów')
            nowy=tr.locator('details').filter(has=tr.locator('> summary',has_text='Nowy szkic lub szablon'))
            if nowy.get_attribute('open') is None:
                nowy.locator('> summary').click()
            nowy.locator('input').first.fill('Serie')
            klik(tr,'Utwórz szkic',nowy)
            dodaj=tr.locator('details').filter(has=tr.locator('> summary',has_text='Dodaj trening do tygodnia'))
            dodaj.locator('> summary').click()
            dodaj.get_by_text('Opisz trening słowami',exact=True).click()
            dodaj.get_by_label('Trening',exact=True).fill(WZOR)
            klik(tr,'Przelicz trening',dodaj)
            klik(tr,'Dodaj trening',dodaj)
            expect(tr.locator('[data-jednostka-szkicu]')).to_contain_text('3 × (4 × 400 m w 78–80 s')
            foto(tr,'trening-warsztat')
            assert not bledy,bledy
            print('OK · trening ze słów: niezrozumiane, sumy, zapis, odczyt i zmiana')
    finally:
        server.stdin.close()
        server.wait(timeout=20)
