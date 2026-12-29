"""Osobne sesje, bez wprowadzania danych do formularza."""
from state import laboratory,ready,expect
import sys,subprocess
if subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()!=sys.argv[1] or subprocess.check_output(['git','status','--porcelain']):
    raise RuntimeError('Sprawdź wersję i czystość')
print(sys.argv[1],flush=True)
fail=[]
for previous in [None,'Ja','Forma i analiza']:
    with laboratory() as p:
        p.set_viewport_size(dict(width=390,height=844))
        def click(label):
            p.get_by_role('button',name=label,exact=True).first.click(timeout=5500)
            ready(p)
        click('Układ dnia')
        if previous:
            click(previous)
            click('Dzisiaj')
        click('Dodaj aktywność')
        heading=p.get_by_role('heading',name='Dodaj aktywność',exact=True).first
        expect(heading).to_be_visible()
        p.reload()
        p.get_by_role('button',name='Dzisiaj',exact=True).first.wait_for(timeout=10000)
        ready(p)
        try:
            expect(heading).to_be_visible()
        except AssertionError:
            fail.append(previous)
        print(previous,'po F5',p.locator('h1:visible,h2:visible,h3:visible').all_inner_texts()[:3],flush=True)
if fail:
    raise AssertionError(f'D09 brak otwartego formularza po F5. Poprzednie ekrany {fail}')
