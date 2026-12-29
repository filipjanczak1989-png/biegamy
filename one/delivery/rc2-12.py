"""Tylko ręcznie wskazany, czysty worktree One i świeża kopia danych syntetycznych PA3."""
import json, os, re, shutil, subprocess as sp, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

pelny=os.getenv('BM_RC212_PELNY')=='1'
root = Path.cwd()
def git(*args):
    return sp.check_output(['git', *args], text=True).strip()

sha = git('rev-parse', 'HEAD')
if len(sys.argv)!=3 or sys.argv[2] not in ("--obserwacja","--odswiezenia","--zaslona","--windows","--rc5") or sha!=sys.argv[1] or git('status','--porcelain'):
    sys.exit('Nie potwierdzono kopii')
rc5=sys.argv[2]=='--rc5'
if rc5 and (os.getenv('BM_RC5_WOLNE')!='TAK' or os.getenv('BM_RC212_BEZ_OKNA')=='1'):
    sys.exit('RC5 tylko po zakończeniu użytkowania i potwierdzeniu wolnego pulpitu')
film=sys.argv[2] not in ('--rc5','--windows')
seed = Path(os.environ['LOCALAPPDATA'])/'BiegaMy-Delivery'/('PersonalII-'+sha[:8])/'proba-bramy'
if not (seed/'stan.json').is_file():
    sys.exit('Brak syntetycznej historii')
out = Path(tempfile.mkdtemp(prefix='One-RC212-'))
print(out.name,flush=True)
manifest = json.loads((root/'one/alpha/mobile/wydanie.json').read_text(encoding='utf-8'))
opis = out/'wydanie.json'
opis.write_text(json.dumps(dict(manifest,sha=sha)),encoding='utf-8')
with tempfile.TemporaryDirectory() as tmp:
    studio = Path(tmp)/'BiegaMy/Product-First-Director-III/studio'
    studio.mkdir(parents=True)
    for f in seed.iterdir():
        if f.is_file() and not f.is_symlink() and f.suffix in ('.sqlite','.json') and not f.name.startswith('telefony'):
            shutil.copyfile(f,studio/f.name)
    proc=sp.Popen(['node','--no-warnings','one/product-first/director.mjs'],stdin=sp.PIPE,stdout=sp.PIPE,
        text=True,encoding='utf-8',env={**os.environ,'BM_DIRECTOR_HOME':tmp,'BM_ONE_ALPHA':str(opis),
        'BM_DIRECTOR_OPEN':'0','BM_POSTAC':'','BM_ONE_LAN':'','BM_ALPHA_PAKIETY':''})
    try:
        url=next(l for l in proc.stdout if l.startswith('http://127.0.0.1:')).split()[0]
        if not re.fullmatch(r'http://127\.0\.0\.1:\d+',url):raise ValueError('origin')
        with sync_playwright() as pw:
            bez_okna=os.getenv('BM_RC212_BEZ_OKNA')=='1'
            b=pw.chromium.launch(channel='chrome',headless=bez_okna,args=['--start-maximized','--lang=pl-PL',
                '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
            try:
                p=b.new_page(locale='pl-PL',**({'viewport':{'width':1366,'height':641}} if bez_okna else {'no_viewport':True}))
                p.set_default_timeout(30000)
                import base64,time
                from datetime import datetime
                import ctypes
                events=open(out/'events.jsonl','w',encoding='utf-8')
                def event(*x):
                    events.write(json.dumps([int(time.time()*1000),*x])+'\n');events.flush()
                def msg(m):
                    if m.type=='debug' and m.text.startswith('RC2 '):event(*json.loads(m.text[4:]))
                    elif m.type=='error':event('console error',m.text.split(':')[0] if m.text.startswith('Failed to load resource:') else 'inne')
                p.on('console',msg)
                p.on('pageerror',lambda _:event('page error'))
                p.on('framenavigated',lambda frame:event('navigate') if frame==p.main_frame else None)
                p.add_init_script("(() => {\n const log=(...a)=>console.debug('RC2 '+JSON.stringify([Date.now(),...a]))\n const old=window.fetch\n const versions=new Map()\n const idx=x=>{if(x==null)return null;if(!versions.has(x))versions.set(x,versions.size+1);return versions.get(x)}\n window.fetch=async(...args)=>{\n  let typ='inne',v\n  const path=new URL(args[0]?.url||args[0],location.href).pathname\n  if(path==='/v1'){\n   try{const a=JSON.parse(args[1]?.body);typ=/^[a-zA-Z]+$/.test(a.typ)?a.typ:'v1';v=idx(a.rewizja)}catch{}\n  }else if(/^\\/alpha\\/(release|numer)$/.test(path))typ=path\n  else return old.apply(window,args)\n  const t=Date.now()\n  try{\n   const r=await old.apply(window,args)\n   if(['obserwuj','kontekst'].includes(typ)&&r.ok)r.clone().json().then(a=>log('api',typ,r.status,Date.now()-t,v,typeof a==='boolean'?a:idx(a.rewizja))).catch(()=>log('invalid',typ))\n   else log('api',typ,r.status,Date.now()-t,v)\n   return r\n  }catch(e){log('api',typ,e.name,Date.now()-t);throw e}\n }\n addEventListener('visibilitychange',()=>log('hidden',document.hidden))\n addEventListener('pageshow',()=>log('pageshow'))\n navigator.serviceWorker?.addEventListener('controllerchange',()=>log('worker'))\n let prev='',last=performance.now(),count=0\n function f(){\n  const m=document.querySelector('main'),nav=document.querySelector('.pf-nav [aria-current]'),d=document.querySelector('dialog[open]')\n  const x=document.activeElement,field=x?.matches('input,textarea')\n  const s=[document.body?.classList.contains('ukryte'),m?.children.length,m?.inert,m?.offsetHeight>0,\n   nav?.textContent?.trim()?.slice(0,20),!!d,field?x.value.length:-1,scrollY,d?.scrollTop,\n   document.body?.textContent?.includes('Sprawdzam plan…'),document.body?.textContent?.includes('Czekam na odpowiedź.')]\n  if(JSON.stringify(s)!==prev){log('dom',...s);prev=JSON.stringify(s)}\n  count++\n  if(performance.now()-last>5000){log('raf',count);last=performance.now();count=0}\n  requestAnimationFrame(f)\n }\n addEventListener('DOMContentLoaded',()=>{\n  new MutationObserver(()=>log('cover',document.body.classList.contains('ukryte'))).observe(document.body,{attributes:true,attributeFilter:['class']})\n  requestAnimationFrame(f)\n })\n})()")
                c=p.context.new_cdp_session(p)
                n=0
                def saveframe(x):
                    global n
                    c.send('Page.screencastFrameAck',{'sessionId':x['sessionId']})
                    ts=x['metadata'].get('timestamp',0)
                    (out/f'{n:06}.jpg').write_bytes(base64.b64decode(x['data']))
                    event('frame',n,ts);n+=1
                if film:c.on('Page.screencastFrame',saveframe)
                system=b.new_browser_cdp_session()
                gpu=system.send('SystemInfo.getInfo')['gpu']['featureStatus']
                print('GPU',gpu.get('gpu_compositing'),gpu.get('rasterization'),flush=True)
                def zasoby():
                    from ctypes import wintypes as w
                    k=ctypes.WinDLL('kernel32')
                    k.OpenProcess.restype=w.HANDLE
                    def pomiar(pid):
                        h=k.OpenProcess(0x410,False,pid)
                        if not h:return [0,0]
                        try:
                            pam=(ctypes.c_size_t*12)()
                            pam[0]=ctypes.sizeof(pam)
                            t=(ctypes.c_ulonglong*4)()
                            if not ctypes.windll.psapi.GetProcessMemoryInfo(w.HANDLE(h),ctypes.byref(pam),pam[0]):return [0,0]
                            if not k.GetProcessTimes(w.HANDLE(h),*(ctypes.byref(t,i*8) for i in range(4))):return [0,0]
                            return [pam[2]//1048576,round((t[2]+t[3])/1e7,3)]
                        finally:k.CloseHandle(w.HANDLE(h))
                    processes=system.send('SystemInfo.getProcessInfo')['processInfo']
                    event('zasoby',pomiar(proc.pid),[[v['type'],*pomiar(v['id'])] for v in processes])
                def sample(seconds):
                    global ostatni,ciagle,przerwy
                    end=time.monotonic()+seconds
                    while time.monotonic()<end:
                        p.wait_for_timeout(1000)
                        if sys.argv[2]=='--windows':
                            global n
                            if not p.evaluate('document.hidden'):
                                img=c.send('Page.captureScreenshot',{'format':'jpeg','quality':70,'clip':{'x':0,'y':0,**p.evaluate('()=>({width:innerWidth,height:innerHeight})'),'scale':0.5}})
                                (out/f'{n:06}.jpg').write_bytes(base64.b64decode(img['data']))
                                event('frame',n,time.time());n+=1
                            if not hasattr(sample,'last') or time.monotonic()-sample.last>=15:
                                zasoby()
                                sample.last=time.monotonic()
                        a=(ctypes.c_ulonglong*8)()
                        a[0]=64
                        ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(a))
                        event('ramMiB',a[2]//1048576)
                        if sys.argv[2]!='--odswiezenia':
                            teraz=time.monotonic()
                            if teraz-ostatni>15 or p.evaluate("document.hidden"):
                                event('przerwa',round(teraz-ostatni,1))
                                ciagle=teraz
                                przerwy+=1
                                if przerwy>120:raise SystemExit('Brak ciągłej widoczności')
                            ostatni=teraz
                event('server',sha,int(url.split(':')[-1]))
                event('bez_okna',bez_okna)
                p.goto(url+'/genesis')
                p.locator('.osoby article',has=p.get_by_role('heading',name='Filip',exact=True)).get_by_role('button',name='Zawodnik',exact=True).click()
                def gotowe():
                    p.wait_for_selector('main.pf:not([inert])')
                    p.wait_for_selector('.pf-nav [aria-current]')
                    p.wait_for_timeout(1200)
                    return p.locator('.pf-nav [aria-current]').first.inner_text().strip()
                def widok(n):
                    print(n,p.evaluate("""()=>{const t=document.body.innerText
                    const rect=b=>b.getBoundingClientRect()
                    const v=e=>e.offsetWidth&&e.offsetHeight
                    const save=[...document.querySelectorAll('button')].filter(e=>v(e)&&/zapisz/i.test(e.innerText))
                    return {ekran:[screen.width,screen.height],okno:[outerWidth,outerHeight],strona:[innerWidth,innerHeight],
                    przewijanie:document.documentElement.scrollHeight,overflow:document.documentElement.scrollWidth>innerWidth,
                    naglowki:[...document.querySelectorAll('h1,h2')].filter(e=>v(e)&&e.scrollWidth>e.clientWidth+1).length,
                    AMPM:/\\d ?[ap]m\\b/i.test(t),dataPL:/\\d{2}\\.\\d{2}\\.\\d{4}/.test(t),czas24:/\\b[012]?\\d:[0-5]\\d\\b/.test(t),
                    wersje:t.match(/\\b1\\.\\d+\\.\\d+\\b/g),zapis:save.map(e=>[Math.round(rect(e).bottom),rect(e).bottom<=innerHeight]),
                    powitanie:t.match(/Dzień dobry|Dobry wieczór|Dobrej nocy|Dobry ranek|Cześć|Jeszcze nie śpisz/i)?.[0]}}"""),flush=True)
                    p.screenshot(path=str(out/(n+'.png')))
                print('START',gotowe(),flush=True)
                if sys.argv[2]=='--windows':
                    p.evaluate("document.title='Pomiar RC2-12 • konto syntetyczne • proszę nie wpisywać danych'")
                m=p.request.get(url+'/alpha/release').json()
                assert m['sha']==sha and m['version']==manifest['version']
                assert p.locator('meta[name=one-alpha]').get_attribute('data-sha')==sha
                print('PWA',m['version'],sha,p.evaluate("navigator.serviceWorker.controller?.scriptURL===location.origin+'/one-sw.js'"),flush=True)
                if rc5:
                    from porownanie_rc5 import porownanie
                    porownanie(p,c,system,event)
                    sys.exit(0)
                widok('start')
                if film:c.send('Page.startScreencast',{'format':'jpeg','quality':75,'maxWidth':683,'maxHeight':321,'everyNthFrame':5})
                if sys.argv[2]=='--odswiezenia':
                    def nav(name):
                        event('klik',name)
                        p.locator('.pf-nav button').filter(has_text=re.compile('^'+name+'$')).first.click(timeout=8500)
                        p.wait_for_function("s=>document.querySelector('.pf-nav [aria-current]')?.innerText.trim()===s&&!document.querySelector('main').inert",arg=name,timeout=23000)
                        sample(2)
                    sample(8)
                    for i,nazwa in enumerate(['Społeczność','Trening','Ja']):
                        try:
                            nav(nazwa)
                            widok('ekran'+str(i))
                            event('wymuszone_odswiezenie',nazwa)
                            p.reload()
                            print('reload',nazwa,'->',gotowe(),flush=True)
                            sample(4)
                        except Exception as e:
                            print('nav',nazwa,type(e).__name__,flush=True)
                    sample(6)
                    if gotowe()!='Dzisiaj':nav('Dzisiaj')
                    event('kontrolowany_timeout')
                    p.evaluate("""()=>{const f=window.fetch;window.fetch=async(...a)=>{
                        if(a[1]?.body&&typeof a[1].body==='string'&&a[1].body.includes('"mojKalendarz"')){
                         window.fetch=f;throw new DOMException('Próba odczytu','TimeoutError')}
                        return f(...a)}}""")
                    try:nav('Trening')
                    except Exception:pass
                    sample(3)
                    print('reprodukcja',p.evaluate("()=>[!!document.querySelector('.pf-nav'),!!document.querySelector('.pf-screen'),document.body.innerText.includes('Sprawdź połączenie')]"),flush=True)
                    widok('po-bledzie')
                    if film:c.send('Page.stopScreencast')
                    print('frames',n,flush=True)
                else:
                    przerwy=0
                    t0=ciagle=ostatni=time.monotonic()
                    def report(what,*args):
                        print(what,*args,flush=True)
                        event(what,*args)
                    def go(nazwa):
                        event('klik',nazwa)
                        p.locator('.pf-nav button').filter(has_text=re.compile('^'+nazwa+'$')).first.click(timeout=6500)
                        p.wait_for_function("s=>document.querySelector('.pf-nav [aria-current]')?.innerText.trim()===s&&!document.querySelector('main').inert",arg=nazwa,timeout=20000)
                        sample(3)
                    def attempt(n,fn):
                        try:fn()
                        except Exception as e:report(n,type(e).__name__)
                    def fault():
                        event('kontrolowany_timeout')
                        p.evaluate("""()=>{const f=window.fetch;window.fetch=async(...a)=>{
                            if(a[1]?.body&&typeof a[1].body==='string'&&a[1].body.includes('"mojKalendarz"')){
                             window.fetch=f;window.symulacja=true;throw new DOMException('Próba odczytu','TimeoutError')}
                            return f(...a)}}""")
                        p.locator('.pf-nav button').filter(has_text='Trening').first.click()
                        sample(6)
                        report('po-bledzie',p.evaluate("()=>[!!window.symulacja,!!document.querySelector('.pf-nav'),!!document.querySelector('.pf-screen'),document.body.innerText.includes('Sprawdź połączenie'),document.body.innerText.includes('Połączenie na chwilę')]"))
                        widok('po-bledzie')
                    def form():
                        if gotowe()!='Dzisiaj':go('Dzisiaj')
                        p.get_by_role('button',name='Dodaj aktywność',exact=True).first.click(timeout=8000)
                        d=p.locator('dialog[open]').first
                        dist=d.locator('input[type=number]').nth(0)
                        dur=d.locator('input[type=number]').nth(1)
                        dist.fill('7.31',timeout=6500)
                        dur.fill('43')
                        dur.focus()
                        before=d.evaluate('e=>[e.scrollTop,scrollY]')
                        sample(30)
                        report('formularz',dist.input_value(timeout=1000)=='7.31',dur.input_value()=='43',dur.evaluate("e=>e===document.activeElement"),before,d.evaluate('e=>[e.scrollTop,scrollY]'))
                        widok('formularz')
                        d.evaluate('e=>e.scrollTop=e.scrollHeight')
                        sample(2)
                        widok('dol')
                        save=d.get_by_role('button',name='Zapisz bieg ręczny',exact=True)
                        if save.count()==0:
                            probe=d.locator('button').evaluate_all("bs=>bs.filter(b=>b.offsetWidth).map(b=>b.innerText).filter(t=>/zapisz|dalej|dodaj|sprawd/i.test(t))")
                            report('przyciski',probe)
                            d.get_by_role('button',name='Sprawdź bieg',exact=True).click(timeout=5000)
                        event('zapis')
                        save.click(timeout=6500)
                        sample(8)
                        report('wynik-zapisu',p.evaluate("document.body.innerText.includes('Bieg jest w dzienniku')"))
                        widok('po-zapisie')
                    def chat():
                        p.keyboard.press('Escape')
                        sample(2)
                        go('Wiesław')
                        field=p.locator('.cz-pisz input:visible,.cz-pisz textarea:visible').first
                        if not field.count():field=p.locator('main textarea:visible,main input[type=text]:visible,main input:not([type]):visible').first
                        for i,q in enumerate(['Co mam dzisiaj w planie?','A jutro?']):
                            field.fill(q,timeout=6000)
                            sample(9)
                            report('tekst',field.input_value()==q,field.evaluate('e=>e===document.activeElement'))
                            field.press('Enter')
                            sample(12)
                            widok('czat'+str(i))
                    sample(12)
                    if pelny:
                        if bez_okna or sys.argv[2]!='--windows':raise ValueError('wymagane widoczne okno')
                        report('spoczynek',0)
                        while time.monotonic()-ciagle<902:
                            sample(10)
                            report('spoczynek',int(time.monotonic()-ciagle),n)
                        report('aktywnie',0)
                        ciagle=ostatni=time.monotonic()
                    if sys.argv[2]=='--zaslona':
                        # Tylko karta syntetyczna. Osobna próba identycznego sygnału na dwóch wydaniach.
                        sample(4)
                        for cykl in range(3):
                            event('syntetyczne_zasloniecie',cykl)
                            try:
                                p.evaluate("""()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true})
                                Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'})
                                document.dispatchEvent(new Event('visibilitychange'))}""")
                                p.wait_for_timeout(300)
                                report('zaslona',cykl,p.evaluate("getComputedStyle(document.querySelector('main')).visibility"))
                                p.screenshot(path=out/f'zaslona{cykl}.png',timeout=3000)
                                p.wait_for_timeout(250)
                            finally:
                                p.evaluate("""()=>{delete document.hidden;delete document.visibilityState
                                document.dispatchEvent(new Event('visibilitychange'))}""")
                            sample(3)
                        ciagle=ostatni=time.monotonic()
                    elif sys.argv[2]=='--obserwacja':
                        attempt('timeout',fault)
                    attempt('formularz-próba',form)
                    attempt('rozmowa',chat)
                    for n1 in ['Społeczność','Trening','Ja','Dzisiaj']:
                        attempt(n1,lambda:go(n1))
                        sample(6)
                    while time.monotonic()-ciagle<910 and (sys.argv[2]!='--zaslona' or os.getenv('BM_RC212_DLUGA')=='1'):
                        if pelny:
                            for nazwa in ['Trening','Ja','Społeczność','Dzisiaj','Wiesław','Dzisiaj']:
                                if time.monotonic()-ciagle>=910:break
                                attempt(nazwa,lambda:go(nazwa))
                                for ods in [350,-350]:
                                    p.mouse.wheel(0,ods)
                                    sample(4)
                        else:sample(10)
                        report('monitor',int(time.monotonic()-ciagle),n,p.evaluate("()=>[document.hidden,!!document.querySelector('.pf-screen'),document.querySelector('.pf-nav [aria-current]')?.textContent?.trim()]"))
                    if pelny:
                        report('aktywnie',round(time.monotonic()-ciagle))
                        event('powrot')
                        karta=p.context.new_page()
                        karta.bring_to_front()
                        karta.wait_for_timeout(1200)
                        p.bring_to_front()
                        karta.close()
                        sample(4)
                        event('zwloka')
                        p.evaluate("""()=>{const f=window.fetch;window.fetch=async(...a)=>{
                            if(a[1]?.body&&typeof a[1].body==='string'&&a[1].body.includes('"mojKalendarz"')){
                                window.fetch=f;await new Promise(r=>setTimeout(r,1800));console.debug('RC2 '+JSON.stringify([Date.now(),'opoznienie',1800]))}
                            return f(...a)}}""")
                        attempt('z-opoznieniem',lambda:go('Trening'))
                        attempt('do-startu',lambda:go('Dzisiaj'))
                        event('offline')
                        try:
                            p.context.set_offline(True)
                            sample(8)
                        finally:p.context.set_offline(False)
                        event('online')
                        sample(9)
                        attempt('po-powrocie',lambda:go('Ja'))
                        attempt('timeout',fault)
                    if film:c.send('Page.stopScreencast')
                    report('koniec',n,round(time.monotonic()-ciagle))
            finally:
                b.close()
    finally:
        if proc.poll() is None:
            proc.stdin.close()
            proc.wait(timeout=45)
