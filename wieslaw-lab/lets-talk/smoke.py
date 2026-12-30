"""Opcjonalny odbiór Linux, Playwright i Chromium. Bez API."""
from playwright.sync_api import sync_playwright,expect
import subprocess,tempfile,os
with tempfile.TemporaryDirectory() as d,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for stage in range(2):
        proc=subprocess.Popen(['node','server.mjs'],stdout=subprocess.PIPE,text=True,env={**os.environ,'LOCALAPPDATA':d})
        try:
            url=proc.stdout.readline().split()[0]
            p=browser.new_page()
            errors=[]
            p.on('pageerror',lambda e: errors.append(str(e)))
            p.on('request',lambda r: errors.append(r.url) if not r.url.startswith(url+'/') else None)
            p.set_default_timeout(3000)
            p.goto(url)
            expect(p.locator('#mode')).to_contain_text('symulacja')
            if stage==0:
                p.check('#consent')
                expect(p.locator('#mode')).to_contain_text('dozwolony')
                def send(t,s):
                    p.fill('#text',t)
                    p.click('#send')
                    expect(p.locator('article').last).to_contain_text(s)
                send('W niedzielę mam kino','symulacja')
                send('Idę pobiegać','jak się dziś czujesz')
                send('mam 30 minut','30 minut')
                send('tak','Zatwierdź')
                p.get_by_text('Zatwierdź przekazanie').click()
                expect(p.locator('article').last).to_contain_text('Brak potwierdzenia')
                p.click('#stop')
                expect(p.locator('article').last).to_contain_text('Przerywam')
                send('Boli mnie klatka piersiowa','112')
                p.locator('summary').click()
                p.click('#forget')
                expect(p.locator('#chat')).not_to_contain_text('kino')
            expect(p.locator('#mode')).to_contain_text('aktywna ochrona')
            p.select_option('#account','kasia')
            expect(p.locator('#mode')).to_contain_text('tylko lokalnie')
            expect(p.locator('#chat')).to_be_empty()
            assert not errors,errors
            print('PASS Chromium',browser.version,'restart' if stage else 'dialog',flush=True)
            p.close()
        finally:
            proc.terminate()
            proc.wait()
    browser.close()
