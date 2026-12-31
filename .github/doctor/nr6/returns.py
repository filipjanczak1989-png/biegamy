from menu import *
from ui import click
if __name__=='__main__':
    sha=sys.argv[1]
    clean(sha)
    with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
        create(Path(tmp))
        b=pw.chromium.launch(executable_path='/usr/bin/chromium')
        for user,entry,back,heading in [('ania','Wiadomości','Tydzień','MÓJ TYDZIEŃ'),('piotr','Zespół','Planowanie','PLANOWANIE'),('ewa','Podcast Studio','Pulpit','MIŁO CIĘ WIDZIEĆ!'),('op','Studio OS · pakiety funkcji','Pulpit','ORGANIZACJE')]:
            with ui.scene(b,sha,user) as (p,ask,login):
                def log(title,ok,what):print(json.dumps(dict(sha=sha,user=user,title=title,ok=ok,observed=what),ensure_ascii=False),flush=True)
                if user=='piotr':
                    for who in ['Konto ela','Konto ania']:
                        click(p,who)
                        p.wait_for_timeout(600)
                        current=p.locator('button[aria-pressed=true]:visible').all_inner_texts()
                        log(who,who in current,current)
                if user=='ewa':
                    click(p,'Wykorzystanie pakietu')
                    p.wait_for_timeout(500)
                    line=[l for l in p.locator('body').inner_text().splitlines() if 'Wykorzystanie, bez płatności' in l]
                    log('Wykorzystanie pakietu',bool(line),line)
                try:
                    click(p,entry)
                    p.wait_for_timeout(700)
                    first=headings(p)
                    click(p,back)
                    p.wait_for_timeout(650)
                    last=headings(p)
                    log(back,first!=last and heading in [x.upper() for x in last],[first,last])
                except Exception as e:log(back,False,str(e)[:185])
