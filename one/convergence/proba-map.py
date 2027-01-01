"""Trasa, wykresy i powtórka po zapisaniu biegu: od pliku w dzienniku do mapy, z karty treningu, z cudzym plikiem i bez modułu mapy. Tylko lokalny serwer i zmyślone pliki."""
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
    p = browser.new_page(viewport={'width':szer,'height':920}, accept_downloads=True)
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
import {swiatPrzebiegu,interwaly,doFit,doGpx} from '../swiat-przebieg.mjs'
const [katalog,dzien]=process.argv.slice(-2),utc=Date.parse(dzien+'T05:00:00Z')-864e5,z=(n,b)=>writeFileSync(katalog+'/'+n,b)
z('moj.fit',doFit(swiatPrzebiegu([{s:900,v:3},{s:600,v:3.6}],{utc})))
z('inny.gpx',doGpx(swiatPrzebiegu(interwaly({ile:4,s:232,v:4.3}),{utc:utc-9*864e5,ziarno:5})))
"""

def sekundy(t):
    m, s = t.split(':')[-2:]
    return int(m)*60+int(s)

def powtorka(p, d):
    expect(d.locator('[data-blok=mapa] canvas').first).to_be_visible(timeout=15000)
    expect(d.locator('figure[data-wykres]').first).to_be_visible()
    zegar = d.locator('.bm-metry strong').first
    d.locator('.bm-pasek label').filter(has_text='Szybkość').locator('select').select_option('50')
    d.get_by_role('button', name='Odtwórz', exact=True).click()
    p.wait_for_timeout(1500)
    d.get_by_role('button', name='Pauza', exact=True).click()
    a = sekundy(zegar.inner_text())
    assert a >= 20, a
    p.wait_for_timeout(600)
    assert sekundy(zegar.inner_text()) == a, 'pauza trzyma miejsce'
    d.get_by_role('button', name='Początek', exact=True).click()
    expect(zegar).to_have_text('0:00')
    expect(d).to_contain_text('Odcinki')

def po_zapisie(p):
    ekran(p, 'Dziennik treningów')
    f = rozwin(p, 'Dodaj bieg z pliku do dziennika')
    f.get_by_label('Plik do zapisania w dzienniku', exact=True).set_input_files(str(Path(katalog)/'moj.fit'))
    klik(p, 'Potwierdzam zapis FIT do dziennika', f)
    expect(f).to_contain_text('zapisany w dzienniku')
    d = rozwin(p, 'Zobacz trasę, wykresy i powtórkę tego biegu', f)
    powtorka(p, d)
    expect(d).not_to_contain_text('Uwaga')
    foto(p, 'mapa-po-zapisie')

def z_karty(p):
    ekran(p, 'Dziennik treningów')
    k = p.locator('.treningi > section').filter(has_text='plik FIT').first
    d = rozwin(p, 'Trasa, wykresy i powtórka biegu', k)
    expect(d).to_contain_text('Trasy nie przechowujemy')
    wejscie = d.get_by_label('Plik z treningiem', exact=True)
    wejscie.set_input_files(str(Path(katalog)/'inny.gpx'))
    expect(d).to_contain_text('inną godzinę startu')
    wejscie.set_input_files(str(Path(katalog)/'moj.fit'))
    expect(d).not_to_contain_text('inną godzinę startu')
    powtorka(p, d)
    foto(p, 'mapa-z-karty')

def bez_modulu(p):
    # Mapa się nie wczytała: wykresy, kilometry i kształt trasy zostają, a ekran mówi, czego brakuje.
    p.route('**/mapy/**', lambda r: r.abort())
    ekran(p, 'Dziennik treningów')
    d = rozwin(p, 'Analiza treningu z pliku')
    d.get_by_label('Plik z treningiem', exact=True).set_input_files(str(Path(katalog)/'moj.fit'))
    expect(d.locator('figure[data-wykres]').first).to_be_visible(timeout=15000)
    expect(d).to_contain_text('Powtórka biegu teraz się nie wczytała')
    expect(d.locator('[data-blok=mapa] svg')).to_be_visible()

bledy=[]
with tempfile.TemporaryDirectory() as katalog, Popen(['node','--no-warnings','proba-serwer.mjs','--beta'],cwd=Path(__file__).parent,creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0),stdin=PIPE,stdout=PIPE,text=True) as server:
    try:
        url=server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser=pw.chromium.launch(headless=True,executable_path=os.getenv('BM_CHROMIUM') or None)
            a=konto('Zawodnik 02',360)
            dzis=date.fromisoformat(a.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
            subprocess.run(['node','--no-warnings','--input-type=module','-e',PLIKI,'--',katalog,str(dzis)],cwd=Path(__file__).parent,check=True)
            wyslane=[]
            a.on('request', lambda r: wyslane.append((r.url, r.post_data or '')) if r.method == 'POST' else None)
            for krok in (po_zapisie,z_karty):
                krok(a)
                print('  '+krok.__name__, flush=True)
            # Położenie nie wychodzi z przeglądarki ani razem z zapisem biegu, ani przy oglądaniu trasy.
            for adres, tresc in wyslane:
                assert not re.search(r'"lat"|"lon"|trkpt|semicircle|52[.][0-9]{3}', tresc), tresc[:300]
            bez_modulu(konto('Zawodnik 02',1280))
            print('  bez_modulu', flush=True)
            assert not bledy,bledy
            print('OK · trasa, wykresy i powtórka po zapisaniu biegu, z karty treningu i bez modułu mapy')
    finally:
        server.stdin.close()
        server.wait(timeout=20)
