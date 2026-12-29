"""Rzeczywista nawigacja One na syntetycznej bazie, bez usług zewnętrznych."""
from state import laboratory,ready,expect
import sys,subprocess
if subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()!=sys.argv[1] or subprocess.check_output(['git','status','--porcelain']):
    raise RuntimeError('Sprawdź wersję i czystość')
print(sys.argv[1],flush=True)
with laboratory() as p:
    p.set_viewport_size(dict(width=390,height=844))
    p.set_default_timeout(6500)
    p.reload()
    ready(p)
    p.locator('.sig-rozwin').wait_for()
    def go(name):
        back=p.get_by_role('button',name='Wróć do tygodnia',exact=True).first
        if back.is_visible():
            back.click()
            ready(p)
            print('Powrót przed',name,flush=True)
        nav=p.locator('.sig-nawigacja,.sig-menu')
        link=nav.get_by_role('button',name=name,exact=True).first
        if not link.is_visible() or link.evaluate("e=>!!e.closest('.sig-menu') && getComputedStyle(e.closest('.sig-menu')).maxHeight!=='none'"):
            p.locator('.sig-rozwin').click()
        link.click()
        ready(p)
        label={'Jedzenie':'Dodaj posiłek','Dziennik żywieniowy':'Pokaż dzień',
               'Porównywarka':'Zapisz wybór','Dziennik treningów':'Dodaj bieg ręcznie',
               'Starty':'Plan startu','Wiadomości':'Rozmowa ·','Sprzęt':'Dodaj buty albo inny sprzęt',
               'Kalendarz':'Poprzedni tydzień'}[name]
        expect(p.locator('main :is(button,summary):visible').filter(has_text=label).first).to_be_visible(timeout=6500)
        print(name,label,flush=True)
    for name in ['Jedzenie','Dziennik żywieniowy','Porównywarka','Dziennik treningów','Starty','Wiadomości','Sprzęt']:
        go(name)
    entry=p.locator('main details').filter(has_text='Dodaj buty albo inny sprzęt').last
    entry.locator('summary').first.click()
    print('Rodzaje',entry.locator('select').first.locator('option').all_text_contents(),flush=True)
    entry.locator('input[type=text]').first.fill('Pętla 135')
    entry.locator('input[type=number]').nth(0).fill('42.5')
    entry.locator('input[type=number]').nth(1).fill('41')
    entry.get_by_role('button',name='Dodaj sprzęt').click()
    ready(p)
    archive=p.get_by_role('button',name='Odłóż do archiwum · Pętla 135')
    expect(archive).to_be_visible()
    print('Zapis sprzętu',flush=True)
    archive.click()
    ready(p)
    restore=p.get_by_role('button',name='Przywróć do użycia · Pętla 135')
    expect(restore).to_be_visible()
    go('Kalendarz')
    go('Sprzęt')
    expect(restore).to_be_visible()
    restore.click()
    expect(archive).to_be_visible()
    p.reload()
    ready(p)
    go('Sprzęt')
    expect(archive).to_be_visible()
    print('Archiwum → kalendarz → przywrócenie → F5 → sprzęt zachowany')
