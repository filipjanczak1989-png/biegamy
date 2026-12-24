"""Jeden plan, rozmowa pod treningiem i dziennik w prawdziwym Chromium: trener na 390 px, zawodnik na 360 px, ekrany jak w Becie.
Tylko lokalny serwer z danymi prób. Każde żądanie poza jego adres i każda nieoczekiwana odmowa kończy próbę błędem."""
import os
from datetime import date, timedelta
from pathlib import Path
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright, expect

bledy = []

def gotowe(p):
    expect(p.locator('[inert]')).to_have_count(0)

def klik(p, nazwa):
    p.get_by_role('button', name=nazwa, exact=True).first.click()
    gotowe(p)

def foto(p, nazwa, calosc=True):
    # Ramka pokazuje się na zrzucie tylko w oknie, a nie na całej stronie. Skala 1: przy większej Chromium bez okna dzieli jej szerokość.
    if os.getenv('BM_ZRZUTY'):
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / (nazwa + '.png')), full_page=calosc)
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'przewijanie w poziomie: ' + nazwa

def konto(nazwa, szer):
    p = browser.new_context(viewport={'width': szer, 'height': 920}).new_page()
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status) + ' ' + r.url + ' ' + str(r.request.post_data)[:200]) if r.status >= 400 else None)
    def trasa(r):
        if r.request.url.startswith(url + '/'):
            return r.continue_()
        bledy.append(r.request.url)
        r.abort()
    p.route('**/*', trasa)
    p.set_default_timeout(9000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=nazwa).click()
    gotowe(p)
    return p

def jeden_plan(tr, a):
    klik(tr, 'Zawodnik 02')
    expect(tr.locator('main')).to_contain_text('Ten tydzień jest pusty')
    # Stara siatka ze szkicem zniknęła. Plan zmienia się wyłącznie w kalendarzu.
    for nazwa in ('Przygotuj szkic', 'Zamień dni', 'Zatwierdź zmianę'):
        expect(tr.get_by_role('button', name=nazwa)).to_have_count(0)
    klik(tr, 'Kalendarz treningowy')
    klik(tr, 'Zaplanuj cały tydzień')
    tr.get_by_label('Poniedziałek tygodnia').fill(start.isoformat())
    pola = tr.locator('fieldset.dzien-planu')
    typy = ['Spokojny bieg', 'Rower', 'Regeneracja', 'Trening siłowy', 'Dzień wolny', 'Długi bieg', 'Bieg ciągły']
    typy[dzis.weekday()] = 'Mobilność'
    for i, typ in enumerate(typy):
        d = pola.nth(i)
        d.get_by_label('Rodzaj treningu').select_option(typ)
        if typ != 'Dzień wolny':
            d.locator('input').fill('6' if 'ieg' in typ else '20')
        d.get_by_label('Opis trenera').fill('Wskazówka ' + str(i))
    klik(tr, 'Sprawdź tydzień')
    klik(tr, 'Zatwierdź tydzień')
    klik(tr, 'Wróć do planowania')
    for i in range(7):
        expect(tr.locator('.tydzien')).to_contain_text('Wskazówka ' + str(i))
    foto(tr, 'plan-trener')
    a.reload()
    a.locator('.konta button').filter(has_text='Zawodnik 02').click()
    gotowe(a)
    assert a.locator('.tydzien').inner_text() == tr.locator('.tydzien').inner_text(), 'trener i zawodnik widzą ten sam tydzień'
    foto(a, 'plan-zawodnik')
    klik(a, 'Kalendarz')
    ramka = a.frame_locator('iframe').locator('body')
    expect(ramka).to_contain_text('20 min · Wskazówka ' + str(dzis.weekday()))
    assert ramka.inner_text().upper().count('MOBILNOŚĆ') == 1, 'mobilność z kalendarza stoi raz'
    assert ramka.evaluate('innerWidth') > 300, 'kalendarz ma całą szerokość telefonu'
    a.wait_for_timeout(600)
    foto(a, 'plan-kalendarz', False)
    klik(a, 'Wróć do tygodnia')
    klik(a, 'Mój dzień')
    expect(a.locator('main')).to_contain_text('Dziś w kalendarzu trenera')
    expect(a.locator('main')).not_to_contain_text('Dodatkowo · Mobilność')
    foto(a, 'plan-moj-dzien')
    a.get_by_role('button', name='Ćwicz z Czesławem').click()
    expect(a.locator('.prowadzenie')).to_be_visible()
    klik(a, 'Wróć do tygodnia')

with Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--beta'], cwd=Path(__file__).parent, stdin=PIPE, stdout=PIPE, text=True) as server:
    try:
        url = server.stdout.readline().strip()
        assert url.startswith('http://127.0.0.1:')
        server.stdout.readline()
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
            tr = konto('Studio • trzy role', 390)
            a = konto('Zawodnik 02', 360)
            try:
                dzis = date.fromisoformat(tr.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
                start = dzis - timedelta(days=dzis.weekday())
                for etap in (jeden_plan,):
                    etap(tr, a)
                    assert not bledy, bledy
                    print('OK ·', etap.__name__.replace('_', ' '))
            except BaseException:
                for p in (tr, a):
                    print('-----', p.locator('body').inner_text()[:1500])
                print(bledy)
                raise
            finally:
                browser.close()
    finally:
        server.stdin.close()
        server.wait(timeout=20)
