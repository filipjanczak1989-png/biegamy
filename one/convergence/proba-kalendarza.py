"""Jeden kalendarz trenera. Konsultacja umówiona z ekranu stoi u trenera i u zawodnika, dwa terminy naraz to konflikt widoczny także przy włączonym
filtrze, odwołanie z jednej strony widać na drugiej, a dzienników zawodników w kalendarzu nie ma. Komputer i telefon."""
import os, subprocess
from datetime import date, timedelta
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

bledy = []


def strona(browser, url, konto, szer, rola=None):
    p = browser.new_context(viewport={'width': szer, 'height': 900}).new_page()
    p.on('pageerror', lambda e: bledy.append(str(e)))
    p.on('response', lambda r: bledy.append(str(r.status) + ' ' + (r.request.post_data or '')[:80]) if r.status >= 400 else None)
    p.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url + '/') else (bledy.append(r.request.url), r.abort()))
    p.set_default_timeout(12000)
    p.goto(url)
    p.locator('.konta button').filter(has_text=konto).click()
    gotowe(p)
    if rola:
        p.locator('header select').select_option(label=rola)
        gotowe(p)
    return p


def gotowe(p):
    expect(p.locator('[inert]')).to_have_count(0)
    expect(p.locator('main')).to_have_attribute('aria-busy', 'false')


def klik(p, nazwa, nr=0):
    p.get_by_role('button', name=nazwa, exact=True).nth(nr).click()
    gotowe(p)


def foto(p, nazwa):
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), nazwa
    if os.getenv('BM_ZRZUTY'):
        Path(os.environ['BM_ZRZUTY']).mkdir(parents=True, exist_ok=True)
        p.screenshot(path=str(Path(os.environ['BM_ZRZUTY']) / ('kalendarz-' + nazwa + '.png')), full_page=True)


with subprocess.Popen(['node', '--no-warnings', 'proba-serwer.mjs', '--beta'], cwd=Path(__file__).parent, stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True) as serwer, sync_playwright() as pw:
    url = serwer.stdout.readline().strip()
    serwer.stdout.readline()
    b = pw.chromium.launch(headless=True, executable_path=os.getenv('BM_CHROMIUM') or None)
    try:
        t = strona(b, url, 'Studio • trzy role', 1366, 'BiegaMy Studio / Trener')
        dzis = date.fromisoformat(t.evaluate("new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date())"))
        # Cały przyszły tydzień: próba nie zależy od dnia, w którym ktoś ją uruchomi.
        pon = dzis + timedelta(days=7 - dzis.weekday())
        klik(t, 'Kalendarz')
        expect(t.get_by_role('heading', name='Kalendarz', exact=True)).to_be_visible()
        assert t.locator('.sig-nawigacja [aria-current]').inner_text() == 'Kalendarz'

        def umow(dzien, godzina, minuty, forma):
            t.locator('details.reczny>summary').click()
            f = t.locator('details.reczny')
            f.get_by_label('Z kim').select_option(label='Zawodnik 02')
            f.get_by_label('Dzień').fill(dzien.isoformat())
            f.get_by_label('Godzina').fill(godzina)
            f.get_by_label('Ile minut').fill(str(minuty))
            f.get_by_label('Forma').select_option(forma)
            f.get_by_role('button', name='Umów', exact=True).click()
            gotowe(t)

        umow(pon, '18:00', 45, 'telefon')
        d = t.locator('[data-dzien="%s"]' % pon.isoformat())
        expect(d).to_contain_text('18:00–18:45')
        expect(d).to_contain_text('Konsultacja · Zawodnik 02')
        expect(t.locator('[data-kolizje]')).to_have_count(0)
        umow(pon, '18:30', 30, 'wideo')
        expect(t.locator('[data-kolizje="1"]')).to_contain_text('1 konflikt terminów')
        expect(d.locator('[data-konflikt]')).to_have_count(2)
        foto(t, 'konflikt')
        # Filtr chowa wpisy, ale nie konflikt.
        klik(t, 'Moje treningi')
        expect(d.locator('[data-kalendarz]')).to_have_count(0)
        expect(t.locator('[data-kolizje="1"]')).to_be_visible()
        klik(t, 'Konsultacje')
        expect(d.locator('[data-kalendarz=konsultacja]')).to_have_count(2)
        # Zmiana terminu zdejmuje konflikt i nie tworzy trzeciej konsultacji.
        klik(t, 'Zmień', 1)
        t.locator('details.reczny').get_by_label('Godzina').fill('20:00')
        klik(t, 'Zapisz zmianę')
        expect(d.locator('[data-kalendarz=konsultacja]')).to_have_count(2)
        expect(d).to_contain_text('20:00–20:30')
        expect(t.locator('[data-kolizje]')).to_have_count(0)
        tekst = t.locator('main').inner_text()
        for zakazane in ('tętno', 'Tętno', 'RPE', 'samopoczucie'):
            assert zakazane not in tekst, zakazane
        # Miesiąc to te same wpisy, liczone po dniach. Filtr ekranu działa także w nim, a „Otwórz tydzień” prowadzi do właściwego dnia.
        klik(t, 'Wszystko')
        t.locator('.ds-miesiac>summary').click()
        t.get_by_label('Miesiąc', exact=True).fill(pon.strftime('%Y-%m'))
        klik(t, 'Pokaż miesiąc')
        wMiesiacu = t.locator('.ds-siatka button').nth(pon.day - 1)
        expect(wMiesiacu.locator('span')).to_have_text(str(d.locator('[data-kalendarz]').count()))
        klik(t, 'Moje treningi')
        expect(wMiesiacu.locator('span')).to_have_count(0)
        klik(t, 'Konsultacje')
        expect(wMiesiacu.locator('span')).to_have_text('2')
        wMiesiacu.click()
        expect(t.locator('.ds-miesiac')).to_contain_text('20:00–20:30 · Konsultacja · Konsultacja · Zawodnik 02')
        klik(t, 'Ten tydzień')
        expect(d).to_have_count(0)
        t.locator('.ds-miesiac>summary').click()
        t.get_by_label('Miesiąc', exact=True).fill(pon.strftime('%Y-%m'))
        klik(t, 'Pokaż miesiąc')
        wMiesiacu.click()
        klik(t, 'Otwórz tydzień')
        expect(d).to_be_focused()
        foto(t, 'miesiac')
        # Zawodnik: konsultacje są w jego planie, tym samym kalendarzem. Odwołuje jedną.
        z = strona(b, url, 'Zawodnik 02', 390)
        klik(z, 'Plan')
        klik(z, 'Następny tydzień')
        dz = z.locator('[data-dzien="%s"]' % pon.isoformat())
        expect(dz.locator('[data-kalendarz=konsultacja]')).to_have_count(2)
        expect(dz).to_contain_text('18:00–18:45 · Konsultacja z trenerem · telefon · umówiona')
        z.locator('.ds-miesiac>summary').click()
        z.get_by_label('Miesiąc', exact=True).fill(pon.strftime('%Y-%m'))
        klik(z, 'Pokaż miesiąc')
        assert int(z.locator('.ds-siatka button').nth(pon.day - 1).locator('span').inner_text()) >= 2, 'konsultacje są w miesiącu zawodnika'
        foto(z, 'zawodnik')
        klik(z, 'Odwołaj konsultację')
        expect(dz).to_contain_text('odwołana przez Ciebie')
        klik(t, 'Odśwież widok')
        klik(t, 'Następny tydzień')
        expect(d.locator('[data-odwolane]')).to_have_count(1)
        expect(d.locator('[data-odwolane]')).to_contain_text('odwołana przez zawodnika')
        # Ten sam ekran na telefonie i ten sam dzień na pulpicie.
        m = strona(b, url, 'Studio • trzy role', 390, 'BiegaMy Studio / Trener')
        klik(m, 'Kalendarz')
        klik(m, 'Następny tydzień')
        expect(m.locator('[data-dzien="%s"]' % pon.isoformat())).to_contain_text('Konsultacja · Zawodnik 02')
        foto(m, 'telefon')
        assert not bledy, bledy
        print('Kalendarz trenera: konsultacje z dwóch stron, konflikt mimo filtra, zmiana bez duplikatu, odwołanie i telefon')
    finally:
        b.close()
        serwer.stdin.close()
