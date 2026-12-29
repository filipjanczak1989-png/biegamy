"""PA3-07. Z katalogu repozytorium: DOWODY=/tmp/pa3 python one/design3/codziennie.py"""
import os
from pathlib import Path
import sys
from playwright.sync_api import expect

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'product-first'))
os.environ['BM_PF_DIRECTOR'] = '1'
import baza as lab


def konto(imie):
    p = lab.new()
    p.set_viewport_size({'width': 390, 'height': 844})
    osoba = p.locator('.osoby article', has=p.get_by_role('heading', name=imie, exact=True))
    osoba.get_by_role('button', name='Zawodnik' if imie == 'Filip' else 'Wejdź', exact=True).click()
    expect(p.locator('.pf-hero')).to_be_visible(timeout=20000)
    lab.wait(p)
    return p


try:
    p = konto('Filip')
    lab.click(p, 'Trening')
    # Cały tydzień naraz (Klaudiusz I, 29.12.2026). Lista dni to treść, a pozostałych przycisków nadal jest najwyżej 12.
    assert p.locator('button:visible:not(.pf-tydzien button)').count() <= 12, lab.buttons(p)
    wybor = p.get_by_role('list', name='Plan tygodnia')
    dni = wybor.get_by_role('button')
    expect(dni).to_have_count(7)
    wybrany = lambda: wybor.evaluate("e=>[...e.querySelectorAll('button')].findIndex(b=>b.getAttribute('aria-pressed')==='true')")
    indeks = wybrany()
    dni.nth(indeks + 1 if indeks < 6 else indeks - 1).focus()
    p.keyboard.press('Enter')
    expect(p.locator('[data-dzien]:visible:not([data-dzis])')).to_have_count(1)
    dni.nth(indeks).focus()
    p.keyboard.press('Enter')
    expect(p.locator('[data-dzis]:visible')).to_have_count(1)
    # Kolejność pozostałych akcji może się zmienić.
    p.locator('.pf-screen>.pf-links').first.evaluate('e=>e.prepend(e.lastElementChild)')
    for i in range(7):
        dni.nth(i).click()
        dzien = p.locator('[data-dzien]:visible')
        expect(dzien).to_have_count(1)
        assert dzien.get_attribute('data-dzien') == p.locator('[data-dzien]').nth(i).get_attribute('data-dzien')
    niedziela = dzien.get_attribute('data-dzien')
    lab.click(p, 'Następny tydzień')
    assert wybrany() == 6
    lab.click(p, 'Poprzedni tydzień')
    expect(dzien).to_have_attribute('data-dzien', niedziela)
    lab.click(p, 'Dziś')
    expect(p.locator('[data-dzis]:visible')).to_have_count(1)
    wiecej = p.get_by_role('button', name='Więcej', exact=True)
    wiecej.focus()
    p.keyboard.press('Enter')
    expect(p.locator('.sig-dni button:visible')).to_have_count(7)
    expect(p.get_by_text('Pokaż raport', exact=True)).to_be_visible()
    p.keyboard.press('Escape')
    expect(wiecej).to_be_focused()
    lab.click(p, 'Następny tydzień')
    expect(dni).to_have_count(7)
    lab.click(p, 'Dzisiaj')
    p.get_by_text('Ostatni bieg', exact=True).click()
    expect(p.locator('[data-wybrany] [data-analiza-wpisu][open]')).to_be_visible()
    klucz = p.locator('[data-wybrany]').first.get_attribute('data-trening')
    p.locator('[data-wybrany]').get_by_text('Plan na następny dzień', exact=True).first.click()
    expect(wybor).to_be_visible()
    p.go_back()
    expect(p.locator('[data-wybrany]')).to_have_attribute('data-trening', klucz)
    expect(p.locator('[data-wybrany] [data-analiza-wpisu][open]')).to_be_visible()
    p.go_back()
    expect(p.locator('.pf-next')).to_be_visible()
    p.locator('.pf-next').click()
    expect(p.locator('[data-dzien]:visible:not([data-dzis])')).to_have_count(1)
    k = konto('Kasia')
    lab.click(k, 'Napisz do trenera')
    expect(k.locator('textarea[maxlength="1000"]')).to_be_focused()
    # PA 1.3.3 · skrót ma wybrać spacer, nawet gdy pierwszy na liście jest trening siłowy.
    e = konto('Ela Kalina')
    lab.click(e, 'Zapisz spacer')
    wpis = e.locator('[data-wpis=inny]')
    expect(wpis.locator('select').first).to_have_value('Spacer')
    wpis.locator('[data-pole=minuty]').fill('22')
    expect(wpis.locator('output.u-wysilek')).to_have_text('Spacer · 22 min')
    wpis.get_by_role('button', name='Zapisz trening', exact=True).click()
    expect(e.locator('.u-zapis h2')).to_have_text('Spacer · 22 min')
    lab.click(e, 'Zobacz dzień')
    expect(e.locator('.pf-hero')).to_contain_text('Spacer')
    expect(e.locator('.pf-week')).to_contain_text('22:00')
    assert not lab.errors, lab.errors
    print('OK · tydzień, klawiatura, raport, powrót, analiza, jutro i rozmowa')
finally:
    lab.done()
