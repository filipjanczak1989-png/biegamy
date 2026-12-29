"""Izolowany test formularza i dwóch funkcji, bez dostępu do starych usług."""
import os, re, subprocess, sys
from playwright.sync_api import sync_playwright

old, one = sys.argv[1:]
def source(repo, sha, path):
    return subprocess.check_output(['git', '-C', repo, 'show', sha + ':' + path], encoding='utf8')

page = source(old, '51cdcf41e515ffefafd384bf5efecb4c2ace77b0', 'zawodnik.html')
files = {'http://localhost/'+name: source(one, '2e62810f67c4f9eda99bddf24d446ed650d0fc73', 'one/'+name)
         for name in ['wpis-biegu.mjs', 'rodzaje.mjs']}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
    tab = browser.new_page(service_workers='block', viewport={'width':390,'height':844})
    def local(route):
        url = route.request.url
        if url == 'http://localhost/':
            route.fulfill(content_type='text/html', body='<main></main>')
        elif url in files:
            route.fulfill(content_type='text/javascript', body=files[url])
        else:
            route.abort()
    tab.route('**/*', local)
    tab.goto('http://localhost/')
    functions = '\n'.join(re.search(r'function '+name+r'\(\) \{.*?\n\}', page, re.S)[0]
                           for name in ['calcTimeAuto','calcPaceAuto'])
    before = tab.evaluate("""()=>{"""+functions+"""
      const input=id=>{let e=document.createElement('input'); e.id='l-'+id; document.body.append(e); return e}
      const d=input('dist'),t=input('time'),p=input('pace')
      d.value=5;t.value='25:00';calcPaceAuto();const pace=p.value
      t.value='';p.value='4:30';calcTimeAuto();return [pace,t.value]
    }""")
    print(browser.version, '51cdcf41', before)
    assert before == ['5:00','0:22:30']
    tab.reload()
    tab.evaluate("""async()=>{
      const {wpisReczny}=await import('/wpis-biegu.mjs')
      function el(root,tag,text=''){const e=document.createElement(tag);e.textContent=text;root.append(e);return e}
      function przycisk(root,text,fn){el(root,'button',text).onclick=fn}
      wpisReczny(document.querySelector('main'),1,{el,przycisk}).open=true
    }""")
    for field,val in zip(tab.locator('input').all(),['2025-01-02','08:00','5','25','0']):
        field.fill(val)
    tab.locator('select').select_option('Start')
    tab.get_by_text('Sprawdź bieg').click()
    print('2e62810f',tab.locator('label').evaluate_all('xs=>xs.map(x=>x.firstChild.textContent)'),tab.locator('[aria-live]').inner_text())
    assert '5:00 min/km' in tab.locator('[aria-live]').inner_text()
    assert tab.locator('input').count()==6 and tab.locator('select').count()==1
    browser.close()
