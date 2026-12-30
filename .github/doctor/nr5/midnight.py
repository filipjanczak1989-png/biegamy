from ui import *
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    with scene(browser,sys.argv[1]) as (p,ask,login):
        ask('time',125999000)
        p.clock.set_fixed_time('2026-12-31T22:59:59Z')
        token=ask('login','ania')
        def refresh():
            p.evaluate("s=>sessionStorage.setItem('one-wejscie',s)",token)
            p.reload()
            p.wait_for_timeout(450)
        refresh()
        form(p,'run',False)
        a=p.get_by_label('Data biegu').first.input_value()
        print('before',a,flush=True)
        ask('time',126000000)
        p.clock.set_fixed_time('2026-12-31T23:00:00Z')
        refresh()
        p.wait_for_timeout(450)
        form(p,'run',False)
        b=p.get_by_label('Data biegu').first.input_value()
        print('after',b,flush=True)
        assert [a,b]==['31.12.2026','01.01.2027']
