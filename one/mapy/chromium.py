"""Test lokalnej integracji z oryginalnym ekranem plików. Bez połączeń z usługami."""
from pathlib import Path
import tempfile,subprocess,shutil,json
from playwright.sync_api import sync_playwright
here=Path(__file__).resolve().parent
one=here.parent
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    d=Path(tmp)/'one'
    d.mkdir()
    for name in ['widok-przebiegu.mjs','index.html','serwer.mjs']:shutil.copy(one/name,d)
    subprocess.run(['git','apply',str(here/'integracja.patch')],cwd=tmp,check=True)
    b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--disable-gpu'])
    url='http://127.0.0.1:8123/'
    bad=[]
    def route(r):
        path=r.request.url.removeprefix(url)
        if path=='':
            return r.fulfill(content_type='text/html',body='<meta charset=utf-8><meta name=viewport content="width=device-width"><link rel=stylesheet href="mapy/mapa.css"><main></main><aside></aside>')
        f=(d if path=='widok-przebiegu.mjs' else one)/path
        if not r.request.url.startswith(url) or not f.is_file() or f.suffix not in ['.css','.mjs']:
            bad.append(path);return r.abort()
        r.fulfill(path=f,content_type='text/css' if path.endswith('css') else 'text/javascript')
    for w in [360,1024]:
        p=b.new_page(viewport={'width':w,'height':750},service_workers='block')
        p.on('pageerror',lambda e: bad.append(str(e)))
        p.route('**/*',route);p.goto(url)
        p.evaluate("""async()=>{
          const {widokPrzebiegu}=await import('./widok-przebiegu.mjs')
          const el=(p,t,n='',c='')=>p.appendChild(Object.assign(document.createElement(t),{textContent:n,className:c}))
          const przycisk=(p,n,f)=>Object.assign(el(p,'button',n),{onclick:f})
          const lista=(p,n,o,v)=>{let s=el(el(p,'label',n),'select');for(let [v,k] of o)s.add(new Option(k,v));s.value=v;return s}
          await widokPrzebiegu(null,{root:document.querySelector('main'),el,przycisk,lista,api:async()=>({})})
          const {doFit}=await import('./swiat-przebieg.mjs'),{trasaProbna}=await import('./mapy/trasy-probne.mjs')
          const fit=doFit(trasaProbna([{s:1800,v:3}]))
          const input=document.querySelector('[type=file]'),dt=new DataTransfer()
          dt.items.add(new File([fit],'probe.fit'));input.files=dt.files;await input.onchange()
          const {zbior,indeks}=await import('./mapy/zbior.mjs'),{przygotuj}=await import('./mapy/przestrzen.mjs'),{zPliku}=await import('./mapy/zrodla.mjs')
          window.ctrl=new AbortController()
          const linie=indeks(przygotuj(zPliku(fit,'a.fit')))
          const l=Array.from({length:1825},(_,i)=>({id:i+1,osoba:'A',typ:'bieg',dzien:new Date(Date.UTC(2021,0,i+1)).toISOString().slice(0,10),zatwierdzona:true,metry:5400,linie:structuredClone(linie)}))
          const t=performance.now()
          zbior(document.querySelector('aside'),l,{osoba:'A',signal:ctrl.signal,dostep:()=>true})
          window.czas=performance.now()-t
        }""")
        if bad: raise Exception(bad)
        assert p.locator('.bm-trasa canvas').count(),p.locator('main').inner_text()[:250]
        print(w,'1825 tras ms',p.evaluate('czas'))
        p.locator('aside input[type=checkbox]').check()
        p.locator('aside select').first.select_option('2024')
        assert '366 / 366' in p.locator('aside p').inner_text()
        p.evaluate('ctrl.abort()')
        assert not p.locator('aside canvas').count()
        p.locator('.bm-trasa input[type=range]').evaluate("e=>{e.value=60;e.dispatchEvent(new Event('input'))}")
        assert p.locator('.celownik').count()
        p.locator('svg:has(.celownik)').first.evaluate("s=>s.dispatchEvent(new PointerEvent('pointermove',{clientX:s.getBoundingClientRect().left+s.clientWidth/2,pointerType:'mouse'}))")
        assert p.locator('.bm-trasa input[type=range]').evaluate('e=>+e.value')>300
        p.locator('.bm-trasa canvas').first.evaluate("""c=>{
          const rect=c.getBoundingClientRect(); window.przed=document.querySelector('.bm-trasa input[type=range]').value
          for(let x=rect.width/2;x>0;x-=6){
            c.dispatchEvent(new PointerEvent('pointermove',{clientX:rect.left+x,clientY:rect.top+rect.height/2,pointerType:'mouse'}))
          }
        }""")
        assert p.locator('.bm-trasa input[type=range]').evaluate('e=>e.value!==window.przed')
        for k in ['predkosc','kadencja','tempo','tetno','wysokosc']:
            p.locator('.bm-trasa select').first.select_option(k)
            p.wait_for_timeout(50)
        p.get_by_label('Szybkość',exact=False).first.select_option('50')
        p.get_by_text('Początek',exact=True).first.click()
        for low in [False,True]:
            p.locator('.bm-trasa input[type=checkbox]').last.set_checked(low)
            p.get_by_text('Wznów' if low else 'Odtwórz',exact=True).first.click()
            print(w,low,p.evaluate("""async()=>{
              const pos=document.querySelector('.bm-trasa input[type=range]'),t=performance.now(),a=+pos.value
              let n=0,v=a,k=0
              while(performance.now()-t<2200){
                await new Promise(requestAnimationFrame);n++;if(v!=+pos.value){v=+pos.value;k++}
              }
              return {frames:n,updates:k,ms:performance.now()-t,replay:v-a,overflow:document.querySelector('.bm-trasa').scrollWidth-document.querySelector('.bm-trasa').clientWidth}
            }"""))
            p.get_by_text('Pauza',exact=True).first.click()
        assert p.locator('.bm-trasa input[type=range]').first.evaluate('e=>+e.value')>150
        assert p.locator('.bm-trasa').evaluate('e=>e.scrollWidth<=e.clientWidth')
        p.close()
    assert not bad,bad
    print('OK Chromium',b.version)
