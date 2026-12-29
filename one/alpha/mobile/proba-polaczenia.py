"""Chromium. Próba odświeżania po serii zdarzeń online, bez serwera i kont."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
files = {name: root/name for name in ['kontrakt.mjs', 'mobile.mjs', 'glos-telefon.mjs']}
for name in ['pwa.mjs', 'bez-internetu.mjs']:
    files[name] = root.parents[1]/'convergence'/name

manifest = json.loads((root/'przyklad.json').read_text())
manifest.update(build='a'*64, files={'/'+name: 'b'*64 for name in
                ['panel.mjs','styl.css','mobile.css','mobile.mjs','kontrakt.mjs']})
plan = '''
const kopia={org:'test',konto:'a',id:1,zapisano:Date.now()}
export const aktualna=()=>kopia, wspolne=()=>false
export function przyPolaczeniu(f){window.startPlan=()=>f(kopia,()=>{})}
export async function synchronizuj(){window.ilePlan++;return true}
export async function usunPlan(){}
'''
html = '<meta name="one-plan-alpha" content="tak"><meta name="one-alpha" content="1.0.0" data-sequence="1" data-api="1" data-build="' + manifest['build'] + '"><header></header><main></main><script type=module src="/mobile.mjs"></script>'
checks = []

def route(r):
    path = r.request.url.removeprefix('http://127.0.0.1/')
    if not path:
        return r.fulfill(content_type='text/html', body=html)
    if path == 'bez-internetu.mjs':
        return r.fulfill(content_type='text/javascript', body=plan)
    if path in files:
        return r.fulfill(content_type='text/javascript', body=files[path].read_text())
    if path == 'alpha/release':
        checks.append(path)
        return r.fulfill(json=manifest)
    return r.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
    p = browser.new_page()
    p.route('**/*', route)
    p.on('pageerror', lambda e: print(e))
    p.clock.install()
    p.goto('http://127.0.0.1/')
    p.wait_for_timeout(350)
    assert len(checks) == 1
    p.evaluate('async()=>{window.ilePlan=0;await startPlan();window.ilePlan=0}')
    checks.clear()
    def event(name):
        p.evaluate('name=>dispatchEvent(new Event(name))', name)
    for _ in range(5):
        event('offline')
        p.clock.fast_forward(300)
        event('online')
        p.clock.fast_forward(1700)
        p.wait_for_timeout(100)
    p.clock.fast_forward(3500)
    p.wait_for_timeout(300)
    print('Automatyczne kontrole po pięciu powrotach', len(checks))
    assert len(checks) == 1
    print('Synchronizacje planu', p.evaluate('ilePlan'))
    assert p.evaluate('ilePlan') == 1
    event('online')
    p.locator('#one-mobile .a-actions button').nth(1).evaluate('b=>b.click()')
    p.wait_for_timeout(300)
    assert len(checks) == 2, 'ręczne sprawdzenie musi działać od razu'
    event('offline')
    p.clock.fast_forward(4000)
    p.wait_for_timeout(250)
    assert len(checks) == 2
    assert p.evaluate('ilePlan') == 1
    event('online')
    event('one-wyjscie')
    p.clock.fast_forward(3500)
    assert p.evaluate('ilePlan') == 1
    p.evaluate("""()=>{
      window.proba=()=>dispatchEvent(new Event('one-przed-aktualizacja',{cancelable:true}))
      const f=document.createElement('input')
      f.type='file'
      const d=new DataTransfer()
      d.items.add(new File(['test'],'test.tcx'))
      f.files=d.files
      document.querySelector('main').append(f)
    }""")
    assert not p.evaluate('proba()')
    p.evaluate("document.querySelector('main input').remove()")
    assert p.evaluate('proba()')
    print('Blokada wybranego pliku bez zdarzenia input OK')
    browser.close()
