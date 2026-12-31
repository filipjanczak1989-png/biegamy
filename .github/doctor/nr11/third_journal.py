from pathlib import Path
import tempfile,sys,os,json
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'nr6'))
from menu import create,ui,sync_playwright
assert __debug__ and not os.getenv('NR5_OVERLAY')
with tempfile.TemporaryDirectory() as temp,sync_playwright() as pw:
    create(Path(temp))
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    with ui.scene(b,sys.argv[1]) as (p,ask,login):
        p.wait_for_timeout(1200)
        f,val,check,save=ui.form(p,'run',True)
        ui.click(p,check)
        ui.click(p,save)
        p.wait_for_timeout(750)
        def verify():
            runs=ask('runs','ania')
            print(sys.argv[1],runs,flush=True)
            assert runs==[[5427,2160]]
        p.reload()
        p.wait_for_timeout(1200)
        p.wait_for_selector('main[aria-busy=false]')
        ui.info(p)
        if p.get_by_text('Centrum odbioru',exact=True).count():
            print('relogin after F5')
            p=login('ania',p);p.wait_for_timeout(1200)
        if p.get_by_role('button',name='Dziennik treningów',exact=True).first.is_visible():ui.click(p,'Dziennik treningów')
        p.get_by_text('Analiza i porównanie',exact=True).first.click()
        print(p.locator('details[open] button:visible').all_inner_texts(),flush=True)
        with p.expect_download() as e:ui.click(p,'Pobierz dziennik (CSV)')
        content=e.value.path().read_text(encoding='utf-8-sig')
        print(content[:290],flush=True)
        verify()
        ui.click(p,'Wróć do tygodnia')
        p.get_by_role('button',name='Otwórz dziennik',exact=True).first.wait_for()
        print('RETURN OK')
    b.close()
