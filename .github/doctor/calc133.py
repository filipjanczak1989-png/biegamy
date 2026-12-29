"""Izolowany test formularza i dwóch funkcji, bez dostępu do starych usług."""
import os, re, subprocess, sys
from playwright.sync_api import sync_playwright,expect

old, one = sys.argv[1:]
def source(repo, sha, path):
    return subprocess.check_output(['git', '-C', repo, 'show', sha + ':' + path], encoding='utf8')

page = source(old, '51cdcf41e515ffefafd384bf5efecb4c2ace77b0', 'zawodnik.html')
files = {'http://localhost/'+name: source(one, os.environ.get('DOCTOR_SHA','50cdf1ccb0f2f9414a4f47531252896050dcc9ca'), 'one/'+name)
         for name in ['wpis-biegu.mjs', 'rodzaje.mjs','wartosci-treningu.mjs','odczucia.mjs']}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('BM_CHROMIUM'))
    tab = browser.new_page(service_workers='block', viewport={'width':390,'height':844})
    def local(route):
        url = route.request.url
        if url == 'http://localhost/':
            route.fulfill(content_type='text/html', body='<html data-beta><main></main>')
        elif url in files:
            route.fulfill(content_type='text/javascript', body=files[url])
        else:
            route.abort()
    tab.route('**/*', local)
    tab.goto('http://localhost/')
    functions = '\n'.join(re.search(r'function '+name+r'\(\) \{.*?\n\}', page, re.S)[0]
                           for name in ['calcTimeAuto','calcPaceAuto'])
    tab.add_script_tag(content=source(old,'51cdcf41e515ffefafd384bf5efecb4c2ace77b0','js/dzis-nowy.mjs'))
    tab.evaluate("""()=>document.querySelector('main').innerHTML=BM_DZIS.treningHtml([{id:1,type:'Interwały',distance_km:5,coach_id:'lab',status:'planned',description:'Dwa razy 2 km'}],'10 °C')""")
    expect(tab.get_by_role('button',name='Zaloguj wynik')).to_be_visible()
    print('Karta dawnego Dziś',tab.locator('main').inner_text()[:210])
    tab.reload()
    # Prawdziwe pola formularza. Izolujemy funkcje arytmetyczne od ostrzeżeń i odczytu profilu.
    for field,fn in [('dist','calcBothAuto'),('time','calcPaceAuto'),('pace','calcTimeAuto')]:
        markup=re.search('<input [^>]*id="l-'+field+'"[^>]*>',page)[0]
        tab.locator('main').evaluate('(m,h)=>m.insertAdjacentHTML("beforeend",h)',re.sub('oninput="[^"]+"','oninput="'+fn+'()"',markup))
    tab.add_script_tag(content=functions+'\n'+re.search(r'function calcBothAuto\(\) \{.*?\n\}',page,re.S)[0])
    tab.locator('#l-dist').fill('5')
    tab.locator('#l-time').fill('24:59')
    print(browser.version,'stare 24:59 / 5',tab.locator('#l-pace').input_value())
    tab.locator('#l-time').fill('25:00')
    expect(tab.locator('#l-pace')).to_have_value('5:00')
    tab.locator('#l-pace').fill('4:30')
    expect(tab.locator('#l-time')).to_have_value('0:22:30')
    tab.reload()
    tab.evaluate("""async()=>{
      const {wpisReczny}=await import('/wpis-biegu.mjs')
      function el(root,tag,text=''){let e=document.createElement(tag);e.textContent=text;root.append(e);return e}
      function przycisk(root,text,fn){el(root,'button',text).onclick=fn}
      wpisReczny(document.querySelector('main'),1,{el,przycisk}).open=true
    }""")
    d=tab.locator('[data-pole=dystans]')
    t=tab.locator('input[type=number]').nth(1)
    s=tab.locator('input[type=number]').nth(2)
    pace=tab.locator('[data-pole=tempo]')
    d.fill('5')
    t.fill('25')
    expect(pace).to_have_value('5:00')
    t.fill('24')
    s.fill('59')
    expect(pace).to_have_value('5:00')
    print('One 24:59 / 5',pace.input_value())
    t.fill('')
    s.fill('0')
    pace.fill('4:30')
    expect(t).to_have_value('22')
    expect(s).to_have_value('30')
    print('One 5 × 4:30',t.input_value(),s.input_value())
    browser.close()
