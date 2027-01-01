"""Odświeżenie strony (F5) nie gubi miejsca, a przy trwającym alarmie nie zostawia zachęt do treningu. Dane zmyślone, tylko 127.0.0.1.
Zawodnik i trener, pojedyncze F5 i drugie F5 w trakcie wczytywania. BM_BADANE wskazuje inną kopię do porównania, BM_ZBIERZ=1 liczy dalej po błędzie."""
from pathlib import Path
import os, re, subprocess as sp, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = Path(os.environ.get('BM_BADANE') or Path(__file__).resolve().parents[2])
WSZYSTKO = os.environ.get('BM_ZBIERZ') == '1'
wyniki = []
def sprawdz(nazwa, dobrze, szczegol=''):
    wyniki.append((nazwa, bool(dobrze)))
    print(('OK   · ' if dobrze else 'BŁĄD · ') + nazwa + ('' if dobrze else ' · ' + str(szczegol)[:400]), flush=True)
    if not dobrze and not WSZYSTKO:
        raise AssertionError(nazwa + ' · ' + str(szczegol)[:400])

with tempfile.TemporaryDirectory() as d, sync_playwright() as pw:
    alfa = Path(d) / 'alfa.json'
    alfa.write_text((ROOT / 'one/alpha/mobile/przyklad.json').read_text(encoding='utf-8'), encoding='utf-8')
    serwer = sp.Popen(['node', '--no-warnings', 'one/product-first/director.mjs'], cwd=ROOT, stdin=sp.PIPE, stdout=sp.PIPE, text=True,
                      env={**os.environ, 'BM_DIRECTOR_HOME': str(Path(d) / 'studio'), 'BM_ONE_ALPHA': str(alfa), 'BM_DIRECTOR_OPEN': '0'})
    try:
        url = next(l.split()[0] for l in serwer.stdout if l.startswith('http://127'))
        bledy = []
        b = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
        def wejdz(kto, przycisk):
            p = b.new_context(viewport={'width': 1366, 'height': 768}, locale='pl-PL', timezone_id='Europe/Warsaw').new_page()
            p.set_default_timeout(20000)
            p.on('pageerror', lambda e: bledy.append(str(e)[:200]))
            p.goto(url)
            p.wait_for_selector('.osoby article')
            k = p.locator('.osoby article', has=p.get_by_role('heading', name=kto, exact=True))
            k.get_by_role('button', name=przycisk).first.click()
            gotowe(p, 2500)
            return p
        def gotowe(p, ms=400):
            p.wait_for_timeout(150)
            p.wait_for_selector('main[aria-busy=false] h1, main[aria-busy=false] .pf-screen')
            p.wait_for_timeout(ms)
        ekran = lambda p: p.evaluate("document.querySelector('main').dataset.ekran??''")
        def f5(p, drugie=None):
            p.reload(wait_until='commit')
            if drugie is not None:
                p.wait_for_timeout(drugie)
                p.reload(wait_until='commit')
            gotowe(p, 2600)

        a = wejdz('Kasia', 'Wejdź')
        for t in ['Cele', 'Dziennik treningów', 'Plan i wykonanie']:
            for drugie in [None, 150, 700, 1400]:
                a.evaluate("n=>document.querySelector('main').pf.idz(n)", t)
                gotowe(a, 700)
                f5(a, drugie)
                sprawdz('zawodnik · ' + t + (' · F5' if drugie is None else ' · drugie F5 po ' + str(drugie) + ' ms'), ekran(a) == t, ekran(a))

        # Alarm: po F5 zostają słowa ochrony i telefon, a znikają gotowe pytania o plan i formę. Nie da się do nich dojść także klawiszem Tab.
        ZACHETY = """()=>[...document.querySelectorAll('.pm-pytania button,.cz-skroty button,.rc6-dalej button,.cz-podpowiedzi button')].filter(e=>e.checkVisibility?.()&&e.offsetHeight).map(e=>e.textContent)"""
        a.evaluate("document.querySelector('main').pf.idz('Wiesław')")
        gotowe(a, 1200)
        sprawdz('przed alarmem gotowe pytania są', len(a.evaluate(ZACHETY)) > 0)
        a.locator('.cz-pisz input').fill('Mam silny ból w klatce piersiowej i duszność')
        a.locator('.cz-pisz input').press('Enter')
        a.wait_for_selector('a[href="tel:112"]:visible')
        a.wait_for_timeout(800)
        sprawdz('w chwili alarmu nie ma zachęt', a.evaluate(ZACHETY) == [], a.evaluate(ZACHETY))
        f5(a)
        if ekran(a) != 'Wiesław':
            a.evaluate("document.querySelector('main').pf.idz('Wiesław')")
            gotowe(a, 1200)
        sprawdz('po F5 nie ma zachęt do planu ani formy', a.evaluate(ZACHETY) == [], a.evaluate(ZACHETY))
        widac = a.evaluate("()=>[...document.querySelectorAll('.cz-okno a[href=\"tel:112\"]')].some(e=>e.checkVisibility())")
        sprawdz('po F5 telefon 112 jest na ekranie bez zadawania pytania', widac, a.locator('.cz-okno').inner_text()[:300])
        sprawdz('po F5 nie ma też okna „Plan i pytania”', not a.get_by_role('button', name='Plan i pytania', exact=True).filter(visible=True).count())
        if os.environ.get('BM_ZRZUTY'):
            a.screenshot(path=os.environ['BM_ZRZUTY'] + '/alarm-po-f5.png')
        a.get_by_role('button', name='To już wyjaśnione', exact=True).first.click()
        a.get_by_role('button', name=re.compile('Lekarz wie, co mi dolegało')).first.click()
        a.get_by_role('button', name='Wróć', exact=True).last.click()
        a.wait_for_timeout(300)
        sprawdz('rezygnacja z potwierdzenia nie przywraca zachęt', a.evaluate(ZACHETY) == [], a.evaluate(ZACHETY))

        t = wejdz('Filip', re.compile('^Trener$'))
        print('role Filipa ·', t.evaluate("document.querySelector('main').dataset.rola"), '·', t.locator('body').inner_text()[:400].replace('\n', ' / '))
        if t.evaluate("document.querySelector('main').dataset.rola") != 'trener':
            t.close()
            raise SystemExit('Brak wejścia trenera: ' + str(b.contexts))
        def otworz(nazwa):
            t.get_by_role('button', name=nazwa, exact=True).first.click()
            gotowe(t, 700)
        for nazwa in ['Zespół', 'Poranny przegląd', 'Kalendarz']:
            for drugie in [None, 700, 1500]:
                otworz(nazwa)
                f5(t, drugie)
                sprawdz('trener · ' + nazwa + (' · F5' if drugie is None else ' · drugie F5 po ' + str(drugie) + ' ms'), ekran(t) == nazwa, ekran(t))
                t.get_by_role('button', name=re.compile('^(← )?Wróć')).first.click()
                gotowe(t, 700)
        osoby = t.locator('.zakladki button')
        if osoby.count() > 1:
            osoby.nth(1).click()
            gotowe(t, 700)
            wybrana = t.locator('.zakladki button[aria-pressed=true]').first.inner_text()
            f5(t)
            sprawdz('trener · pulpit wraca do wybranej osoby', t.locator('.zakladki button[aria-pressed=true]').first.inner_text() == wybrana)
        sprawdz('strona bez błędów', not bledy, bledy[:3])
        b.close()
    finally:
        serwer.stdin.close()
        serwer.wait(30)
zle = [n for n, ok in wyniki if not ok]
print('RAZEM ' + str(len(wyniki) - len(zle)) + '/' + str(len(wyniki)))
sys.exit(bool(zle))
