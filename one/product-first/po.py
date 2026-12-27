"""Po biegu w Director II. Osobna próba po pomiarze liczby kliknięć."""
import os
os.environ['BM_PF_DIRECTOR']='1'
from baza import *
try:
    p=new()
    login(p,'Kasia')
    click(p,'Dodaj')
    for n,v in [('Dystans biegu (km)','4.32'),('Czas (minuty)','23')]:
        p.get_by_label(n,exact=True).filter(visible=True).first.fill(v)
    click(p,'Sprawdź bieg')
    click(p,'Zapisz bieg ręczny')
    assert 'Bieg zapisany' in body(p)
    print('Zapis z automatycznym startem',buttons(p)[:18])
    p.locator('.pf-ocena summary').first.click()
    print('Ocena',p.locator('.pf-ocena').inner_text()[:250])
    p.get_by_label('Samopoczucie').filter(visible=True).first.select_option(label='Ciężko')
    p.get_by_label('Notatka po treningu (opcjonalna)').filter(visible=True).first.fill('Prywatna końcówka.')
    click(p,'Zapisz ocenę')
    expect(p.get_by_text('Samopoczucie zapisane.',exact=True).first).to_be_visible()
    print('Ocena i notatka')
    click(p,'Udostępnij znajomym')
    p.locator('summary',has_text='Udostępnij ·').filter(has_text='4,32').first.click()
    p.get_by_label('Zgadzam się na publikację').filter(visible=True).check()
    click(p,'Opublikuj znajomym')
    a=new()
    login(a,'Ania Jarzębina')
    click(a,'Społeczność')
    post=a.locator('.pf-post').filter(has_text='4,32').filter(has_text='Kasia').first
    expect(post).to_be_visible()
    assert 'Prywatna końcówka' not in body(a)
    post.get_by_text('Skomentuj',exact=True).click()
    post.get_by_label('Komentarz',exact=True).fill('Gratulacje za bieg!')
    post.get_by_role('button',name='Dodaj komentarz').click()
    wait(a)
    expect(post).to_contain_text('Gratulacje za bieg!')
    print('Wpis i komentarz bez prywatnej notatki')
    assert not errors,errors
except Exception:
    print('Ekran',buttons(p)[:25],body(p)[:390])
    raise
finally:done()
