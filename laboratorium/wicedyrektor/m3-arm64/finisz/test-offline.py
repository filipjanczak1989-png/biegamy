from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
html=Path(sys.argv[1]).read_text()
files=[Path(n) for n in sys.argv[2:]]
assert len(files)==3
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium')
    for width in (360,1280):
        ctx=browser.new_context(viewport=dict(width=width,height=820),offline=True)
        page=ctx.new_page()
        failures=[]
        page.on('request',lambda r:failures.append(r.url))
        page.on('pageerror',lambda e:failures.append(str(e)))
        page.on('console',lambda m:failures.append(m.text) if m.type=='error' else None)
        page.set_content(html)
        for f in files:
            page.locator('#file').set_input_files(f)
            page.locator('#report').wait_for(timeout=4000)
            print(width,f.suffix,page.inner_text('#summary'),page.inner_text('#notice')[:120])
            assert page.locator('#report').is_visible(),failures
            page.locator('#quick button').nth(1).click()
            assert '4:54' in page.inner_text('#answer'),page.inner_text('#answer')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert page.locator('#route').is_visible()
            assert page.locator('tr').count()==6
            page.locator('td button').nth(3).click()
            assert '4. km' in page.inner_text('#focus')
            page.fill('#q','Jakie miałem tempo?')
            page.press('#q','Enter')
            print(page.inner_text('#answer')[:110])
            page.click('#clear')
            assert page.inner_text('#summary')=='' and page.inner_text('#answer')==''
        page.locator('#file').set_input_files(dict(name='bad.fit',mimeType='application/octet-stream',buffer=b'bad'))
        page.locator('#notice').wait_for(timeout=4000)
        assert page.locator('#report').is_hidden()
        assert not failures,failures
        print('No network requests or errors')
        ctx.close()
    browser.close()
