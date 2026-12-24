"""Plan tygodnia i ręczny dziennik. Tylko lokalny serwer z danymi prób."""
import os
import subprocess
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect
from datetime import date, timedelta

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    expect(p.locator('[inert]')).to_have_count(0)

def foto(p, nazwa):
    if os.getenv('BM_ZRZUTY'):
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / (nazwa + '.png')), full_page=True)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), nazwa

def konto(nazwa, szer):
    p = browser.new_page(viewport={'width':szer,'height':920})
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.context.on('serviceworker', lambda w: bledy.append('worker '+w.url))
    p.on('response', lambda r: bledy.append(str(r.status)) if r.status >= 400 else None)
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
            tr=konto('Studio • trzy role',390)
            try:
                klik(tr,'Zawodnik 02')
                klik(tr,'Kalendarz treningowy')
                dzis=date.fromisoformat(tr.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
                start=dzis-timedelta(days=dzis.weekday())
                poprzedni=(start-timedelta(days=7)).isoformat()
                def tydzien(poniedzialek):
                    klik(tr,'Zaplanuj cały tydzień')
                    pola=tr.locator('fieldset.dzien-planu')
                    expect(pola).to_have_count(7)
                    pon=tr.get_by_label('Poniedziałek tygodnia')
                    pon.fill(poniedzialek)
                    for i,typ in enumerate(['Spokojny bieg','Rower','Regeneracja','Trening siłowy','Dzień wolny','Długi bieg','Dzień wolny']):
                        d=pola.nth(i)
                        d.get_by_label('Rodzaj treningu').select_option(typ)
                        if typ!='Dzień wolny':
                            d.locator('input').fill('5' if i in (0,5) else '35')
                        d.get_by_label('Opis trenera').fill('Wskazówka '+str(i)+' <bez pośpiechu>')
                    foto(tr,'tydzien-trener')
                    klik(tr,'Sprawdź tydzień')
                    klik(tr,'Zatwierdź tydzień')
                    expect(tr.locator('main')).to_contain_text('Wskazówka 6')
                tydzien(poprzedni)
                a=konto('Zawodnik 02',360)
                a.get_by_text('Dodaj bieg ręcznie',exact=True).click()
                for nazwa,v in [('Data biegu',poprzedni),('Start biegu','10:00'),('Dystans biegu (km)','5'),('Czas (minuty)','25')]:
                    a.get_by_label(nazwa,exact=True).fill(v)
                klik(a,'Sprawdź bieg')
                foto(a,'bieg-przeglad')
                klik(a,'Zapisz bieg ręczny')
                expect(a.locator('summary').filter(has_text='Wpis ręczny')).to_have_count(1)
                klik(a,'Historia')
                expect(a.locator('main')).to_contain_text('Wskazówka 3 <bez pośpiechu>')
                expect(a.locator('main')).to_contain_text('Wykonano 5 km')
                foto(a,'historia-tygodnia')
                tydzien(start.isoformat())
                klik(a,'Wróć do tygodnia')
                expect(a.locator('.tydzien')).to_contain_text('Wskazówka 4')
                foto(a,'aktualny-tydzien')
                klik(a,'Kalendarz')
                expect(a.frame_locator('iframe').locator('body')).to_contain_text('ROWER')
                expect(a.frame_locator('iframe').locator('body')).to_contain_text('35 min · Wskazówka 1 <bez pośpiechu>')
                foto(a,'kalendarz')
                assert not bledy,bledy
                print('OK · tydzień, opis, ręczny bieg, przypisanie, dwie sesje, bez obcych żądań')
            except Exception:
                for c in browser.contexts:
                    for p in c.pages: print(p.locator('body').inner_text()[:750])
                print(bledy)
                raise
            finally:
                browser.close()
    finally:
        server.stdin.close()
        server.wait(timeout=20)
