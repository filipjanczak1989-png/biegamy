from pathlib import Path
import subprocess as sp,json,sys,os,statistics,math
from playwright.sync_api import sync_playwright,expect
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
w,h=map(int,sys.argv[2:4])

srv="""import {serwer} from './one/serwer.mjs'
const s=serwer().listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+s.address().port))
process.stdin.resume(); process.stdin.on('end',()=>process.exit(0))"""
s=sp.Popen(['node','--no-warnings','--input-type=module','-e',srv],stdout=sp.PIPE,stdin=sp.PIPE,text=True)
url=s.stdout.readline().strip()
errors=[]
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ['BM_CHROMIUM'],args=['--enable-unsafe-swiftshader'] if os.getenv('BM_SOFT') else [])
    p=b.new_page(viewport=dict(width=w,height=h))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else (errors.append('external'),r.abort()))
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda m:print(m.text[:155]) if m.type=='error' else None)
    p.goto(url+'/world/index.html')
    p.set_default_timeout(20000)
    expect(p.locator('#start')).to_be_enabled(timeout=20000)
    if len(sys.argv)>4 and sys.argv[4]=='sceny':
        def change(k,v):
            p.eval_on_selector('#'+k,"(e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}));if(e.value!==v)throw Error(v)}",v)
        def snap(k):
            p.wait_for_timeout(450)
            p.screenshot(path=out/(k+'.png'))
        for i,sector in enumerate(['iten','gory','morze','miasto','stadion','polska']*2):
            change('szlak',sector)
            p.wait_for_timeout(260)
            assert p.locator('canvas').get_attribute('data-trasa')==sector
            print(i,sector,p.locator('canvas').get_attribute('data-scena'),flush=True)
        change('naped','symulator')
        change('tryb','trening')
        change('stroj','mieta')
        p.click('#start')
        for i,k in enumerate(['Blisko','Oczy','Bok','Panorama','Dron','Film','Pościg']):
            change('kamera',k)
            change('pogoda',['sucho','snieg','deszcz','sucho','mgla','liscie','kurz'][i])
            if i==3:change('grafika3','Potato')
            if i==5:change('grafika3','Low')
            if i==6:change('trener3','Obok')
            if p.inner_text('#pauza')=='Wznów':
                print('automatic pause',k)
                p.click('#pauza')
            p.wait_for_timeout(900)
            snap('cam'+str(i))
            print(k,p.inner_text('#metry'),p.locator('canvas').get_attribute('data-profil'),flush=True)
        if p.inner_text('#pauza')=='Wznów':p.click('#pauza')
        p.click('#pauza')
        d=p.inner_text('#metry')
        p.wait_for_timeout(800)
        assert d==p.inner_text('#metry')
        p.click('#pauza')
        p.wait_for_timeout(1200)
        assert d!=p.inner_text('#metry')
        p.evaluate('()=>{const t=performance.now();while(performance.now()-t<660){}}')
        p.wait_for_timeout(1200)
        print('pause',p.locator('canvas').get_attribute('data-pauza'))
        assert p.locator('canvas').get_attribute('data-pauza')=='klatka'
        print(p.evaluate("""async()=>{
          const {gra,ruch}=await import('/world/gra.mjs')
          const a=ruch(),g=gra()
          g.akcja('start')
          g.krok(.1,3)
          a.odczyt({t:100,osoby:1,jakosc:1,x:0,kadencja:0,gest:'stoj'},100)
          return [a.sprawdz(351),g.krok(.1,undefined),g.s.stan,g.s.m]
        }"""))
        p.click('#stop')
        change('trener3','Przy trasie')
        change('pogoda','sucho')
        for ww,hh,mode in [(390,844,'Trening'),(720,1280,'Studio'),(1280,720,'Transmisja')]:
            p.set_viewport_size({'width':ww,'height':hh})
            change('uklad',mode)
            change('pora','noc' if ww==1280 else 'zlota')
            snap(mode+'menu')
            p.click('#start')
            p.wait_for_timeout(1500)
            snap(mode)
            print(mode,p.inner_text('#metry'),flush=True)
            p.click('#stop')
        assert not errors,errors
        b.close()
        sys.exit(0)
    p.evaluate("""()=>{
      window.framesBM=[]
      let gl=document.querySelector('canvas').getContext('webgl2'),f=gl.fenceSync.bind(gl)
      gl.fenceSync=(...a)=>{framesBM.push(performance.now());return f(...a)}
      window.gpuName=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }""")
    print(p.evaluate('gpuName'),b.version,flush=True)
    if not p.locator('#konfiguracja').evaluate('e=>e.open'): p.locator('#konfiguracja > summary').click()
    p.select_option('#tryb','trening')
    p.select_option('#naped','symulator')
    for q in ['Potato','Low','Medium','High','Ultra']:
        if not p.locator('#konfiguracja').evaluate('e=>e.open'): p.locator('#konfiguracja > summary').click()
        p.select_option('#grafika',q)
        p.wait_for_timeout(1200)
        p.screenshot(path=out/(q+'-menu.png'))
        p.click('#start')
        p.wait_for_timeout(1700)
        if p.inner_text('#pauza')=='Wznów':p.click('#pauza')
        p.evaluate('framesBM.length=0')
        p.wait_for_timeout(12000)
        data=p.evaluate("""()=>({m:metry.textContent,heap:performance.memory.usedJSHeapSize,pause:document.querySelector('canvas').dataset.pauza,frames:framesBM})""")
        if not data['pause']:p.click('#pauza')
        data['stats']=json.loads(p.locator('canvas').get_attribute('data-scena'))
        (out/(q+'.json')).write_text(json.dumps(data))
        frames=data['frames']
        ms=sorted(t-s for s,t in zip(frames,frames[1:]))
        if ms:
            print(dict(medianFPS=1000/statistics.median(ms),
                       lowFPS=1000/statistics.mean(ms[-math.ceil(len(ms)*.01):]),
                       p95ms=ms[math.ceil(.95*len(ms))-1]))
        print(q,len(data['frames']),data['pause'],data['stats'],flush=True)
        p.click('#stop')
    assert not errors,errors
    b.close()
finally:
 s.stdin.close()
 s.wait()
