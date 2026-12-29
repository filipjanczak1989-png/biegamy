"""RC III. ONE_LAB_URL to lokalny adres świeżej instancji Director na danych próbnych."""
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect


def sprawdz(p, szerokosc, wysokosc):
    p.set_viewport_size(dict(width=szerokosc, height=wysokosc))
    okno = p.locator('dialog.pf-add[open]')
    expect(okno).to_be_visible()
    p.evaluate("document.fonts.ready")
    p.wait_for_function("() => document.querySelector('dialog [data-pl=date]')")
    zamknij = okno.get_by_role('button', name='Zamknij', exact=True)
    expect(zamknij).to_be_in_viewport(ratio=1)
    assert okno.evaluate('d => d.scrollWidth <= d.clientWidth + 1'), szerokosc
    if szerokosc == 1366:
        okno.locator('[data-pole=dystans]').fill('7.31')
        okno.get_by_label('Czas (minuty)', exact=True).fill('43')
        expect(okno.locator('[data-pole=tempo]')).to_have_value('5:53')
        kontrola = okno.get_by_role('button', name='Sprawdź bieg', exact=True)
        expect(kontrola).to_be_in_viewport(ratio=1)
        assert okno.evaluate('d => d.scrollTop === 0')
        assert kontrola.evaluate("""e => {
          const r=e.getBoundingClientRect()
          return e.contains(document.elementFromPoint(r.left+r.width/2,r.bottom-3))
        }""")


if __name__ == '__main__':
    url = os.environ['ONE_LAB_URL']
    if urlparse(url).hostname not in ('127.0.0.1', 'localhost'):
        raise ValueError('Tylko lokalny Director')
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.getenv('BM_CHROMIUM'))
        p = b.new_page(locale='pl-PL', viewport=dict(width=1366, height=584))
        p.goto(url)
        osoba = p.locator('.osoby article', has=p.get_by_role('heading', name='Filip', exact=True))
        osoba.get_by_role('button', name='Zawodnik', exact=True).click()
        p.locator('.pf-add-link').first.click(timeout=20000)
        for w, h in [(320, 568), (360, 640), (390, 844), (430, 932), (1366, 584)]:
            sprawdz(p, w, h)
            print('OK', w, h)
        b.close()
