"""Non-destructive round trips on synthetic accounts in the inherited lab fixture."""
import sys,tempfile,json,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'nr6'))
from menu import create,ui,headings,sync_playwright
assert __debug__ and not os.getenv('NR5_OVERLAY')
with tempfile.TemporaryDirectory() as temp,sync_playwright() as pw:
    create(Path(temp))
    b=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for actor,back,targets in [
        ('ania','Kalendarz','Dziennik treningów|Plan i wykonanie|Sprzęt|Odznaki|Wiadomości|Miasto Dobra|Społeczność|Jedzenie|Starty|Ból i dyskomfort|Profil|Pomoc i bezpieczeństwo'),
        ('piotr','Zespół','Notatki i bloki|Warsztat planów|Rozmowy|Starty zawodnika'),
        ('ewa','Pulpit','Arena|Wykorzystanie pakietu'),('op','Pulpit','Studio OS · pakiety funkcji')]:
        with ui.scene(b,sys.argv[1],actor) as (p,ask,login):
            for target in targets.split('|'):
                r=dict(actor=actor,via=back,target=target,sha=sys.argv[1],status='INCOMPLETE')
                try:
                    p=login(actor,p)
                    p.wait_for_timeout(1200)
                    def go(name):
                        ui.click(p,name)
                        p.wait_for_timeout(560)
                        return headings(p)
                    r['prior']=go(back)
                    r['new']=go(target)
                    r['details']=p.locator('main summary:visible').all_inner_texts()[:10]
                    r['return']=go(back)
                    if r['prior'] and r['new'] and r['prior']!=r['new'] and r['return']==r['prior']:r['status']='PASS'
                except Exception as e:r['error']=str(e).splitlines()[0][:130]
                print(json.dumps(r,ensure_ascii=False),flush=True)
    b.close()
