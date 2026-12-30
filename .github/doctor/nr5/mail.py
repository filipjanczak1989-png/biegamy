from ui import *
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    with scene(browser,sys.argv[1]) as (p,ask,login):
        n=ask('mail',True)
        click(p,'Wiadomości')
        btn=p.get_by_role('button',name=re.compile('^Starsze wiadomości')).first
        print(sys.argv[1],n,btn.inner_text(),flush=True)
        btn.click()
        p.get_by_text('Archiwum NR5',exact=True).first.wait_for()
        click(p,'Oznacz jako przeczytaną')
        p.get_by_text('Wiadomość przeczytana.',exact=True).first.wait_for()
        m=ask('mail',False)
        print('after',m,flush=True)
        assert [n,m]==[1,0]
