"""Próba Personal Alpha na tymczasowym Directorze, bez dostępu do usług zewnętrznych."""
import os
os.environ['BM_PF_DIRECTOR'] = '1'
import baza as lab
from playwright.sync_api import expect

def konto(imie):
    p = lab.new()
    p.set_viewport_size({'width': 360, 'height': 800})
    osoba = p.locator('.osoby article', has=p.get_by_role('heading', name=imie, exact=True))
    osoba.get_by_role('button', name='Zawodnik' if imie == 'Filip' else 'Wejdź', exact=True).click()
    expect(p.locator('.pf-hero')).to_be_visible(timeout=20000)
    lab.wait(p)
    return p

def sprawdz(p):
    expect(p.locator('.pf-screen:visible')).to_have_count(1)
    expect(p.locator('main')).to_have_attribute('data-ekran', 'Dzisiaj')
    lab.click(p, 'Forma i analiza')
    expect(p.locator('[data-forma]')).to_be_visible()
    p.go_back()
    expect(p.locator('.pf-next')).to_be_visible()
    p.locator('.pf-next').click()
    lab.wait(p)
    expect(p.locator('[data-dzien]:visible:not([data-dzis])')).to_have_count(1)
    expect(p.locator('[data-dodaj-dzien]')).to_be_hidden()
    lab.click(p, 'Dzisiaj')

try:
    f, k = konto('Filip'), konto('Kasia')
    sprawdz(f)
    lab.click(k, 'Społeczność')
    wpis = k.locator('.pf-post').filter(has=k.get_by_role('heading', name='Filip', exact=True)).first
    wpis.get_by_text('Skomentuj', exact=True).click()
    tekst = 'Jak poszła końcówka?'
    wpis.locator('.pf-komentarz input').fill(tekst)
    wpis.get_by_text('Dodaj komentarz', exact=True).click()
    expect(wpis).to_contain_text(tekst)
    lab.click(f, 'Społeczność')
    lab.click(f, 'Powiadomienia')
    lab.click(f, 'Wpis z komentarzem')
    cel = f.locator('.pf-post[data-wybrany]')
    expect(cel).to_contain_text(tekst)
    cel.get_by_role('button', name='Odpowiedz · Kasia').click()
    expect(cel.locator('.pf-komentarz input')).to_have_value('@Kasia ')
    cel.get_by_text('Profil · Kasia', exact=True).first.click()
    expect(f.locator('.sig-osoby [data-wybrany]')).to_contain_text('Kasia')
    f.go_back()
    expect(f.locator('.pf-post[data-wybrany]')).to_contain_text(tekst)
    print('OK · właściwy wpis, adresat i powrót')
    for p in (k, f):
        p.context.close()
    lab.srv.zamknij()
    lab.srv.postaw()
    f = konto('Filip')
    sprawdz(f)
    lab.click(f, 'Społeczność')
    lab.click(f, 'Powiadomienia')
    lab.click(f, 'Wpis z komentarzem')
    expect(f.locator('.pf-post[data-wybrany]')).to_contain_text(tekst)
    assert not lab.errors, lab.errors
    print('OK · Dzisiaj, plan i wpis po ponownym uruchomieniu serwera')
finally:
    lab.done()
