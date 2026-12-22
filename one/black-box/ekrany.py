"""Rozszerza oryginalną próbę bez zmiany jej asercji i izolacji sieci."""
from pathlib import Path
import runpy
import tempfile
import shutil
import sys

qa = Path(__file__).resolve().parents[1] / 'qa-rc2'
marker = "                            check(screen)"
more = """
                            if screen == 'Profil':
                                a.locator('summary').filter(has_text='Moje decyzje').click()
                                expect(a.get_by_text('Brak decyzji na tej stronie.')).to_be_visible()
                            if screen == 'Odznaki':
                                cards=a.locator('.kolekcja article')
                                expect(cards).to_have_count(12)
                                first=cards.first.locator('h3').inner_text()
                                forward=a.get_by_role('button',name='Następne odznaki')
                                assert forward.bounding_box()['height'] >= 44
                                forward.press('Enter')
                                assert first != cards.first.locator('h3').inner_text()
                                assert a.evaluate("document.activeElement.getAttribute('role')==='status'")
                                click('Poprzednie odznaki')
                                assert first == cards.first.locator('h3').inner_text()
                                search=a.get_by_label('Szukaj odznaki')
                                search.fill('nieistniejąca-odznaka-qa')
                                expect(cards).to_have_count(0)
                                search.fill('')
                                expect(cards).to_have_count(12)
"""
with tempfile.TemporaryDirectory() as work:
    copy = Path(work) / 'qa'
    shutil.copytree(qa, copy)
    check = copy / 'widoki.py'
    source = check.read_text()
    assert source.count(marker) == 1
    check.write_text(source.replace(marker, more + marker))
    runpy.run_path(str(check), run_name='__main__')
