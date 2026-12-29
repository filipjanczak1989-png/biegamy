"""RC5 • krótka próba porównawcza wyłącznie w jednorazowym profilu One.
Nigdy nie przyłącza się do istniejącej karty. Nie zapisuje obrazu ani treści formularzy.
"""
import json
import os
import ctypes


def porownanie(p, c, system, event):
    if os.getenv('BM_RC5_WOLNE') != 'TAK':
        raise RuntimeError('Wymagany wolny pulpit')
    if not p.url.startswith('http://127.0.0.1:') or p.evaluate('document.hidden'):
        raise RuntimeError('Test wymaga aktywnej karty syntetycznej')
    p.evaluate("""() => {
        const panel=document.querySelector('main')
        if(!panel) throw Error('brak panelu')
        const s=window.rc5={resize:0, zaslona:0, widocznosc:0, zmiany:0, klatki:0, przerwa:0}
        let t=performance.now()
        new MutationObserver(l=>s.zmiany+=l.length).observe(panel,{childList:true,subtree:true})
        addEventListener('resize',()=>s.resize++)
        document.addEventListener('visibilitychange',()=>s.widocznosc++)
        requestAnimationFrame(function f(n){
            const w=getComputedStyle(panel)
            if(w.visibility==='hidden'||+w.opacity===0||!panel.offsetHeight)s.zaslona++
            s.klatki++
            if(!document.hidden)s.przerwa=Math.max(s.przerwa,n-t)
            t=n
            requestAnimationFrame(f)
        })
    }""")
    ruch=dict(zadania=0,ponowienia=0,blad=0,nawigacje=0)
    widziane=set()
    def zadanie(req):
        # Bez query, treści i adresów w raporcie. Powtórzenie nie przesądza o błędzie.
        klucz=(req.method,req.url.split('?')[0])
        ruch['zadania']+=1
        if klucz in widziane:ruch['ponowienia']+=1
        widziane.add(klucz)
    def licz(k):ruch[k]+=1
    p.on('request',zadanie)
    p.on('requestfailed',lambda _:licz('blad'))
    p.on('framenavigated',lambda f:licz('nawigacje') if f==p.main_frame else None)
    p.evaluate("window.addEventListener('offline',()=>window.rc5.offline=(window.rc5.offline||0)+1)")
    restart=[]
    p.on('crash',lambda _:restart.append('crash'))
    def proba():
        m=(ctypes.c_ulonglong*8)()
        m[0]=64
        ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
        if not m[2] or m[2] < 256*1048576:
            raise RuntimeError('Przerwano RC5 • mało wolnej pamięci')
        procesy=system.send('SystemInfo.getProcessInfo')['processInfo']
        stan=p.evaluate("""()=>({...window.rc5,win:[outerWidth,outerHeight,innerWidth,innerHeight],
               sw:!!navigator.serviceWorker?.controller,online:navigator.onLine,ukryta:document.hidden,nav:!!document.querySelector('.pf-nav')})""")
        if 'klatki' not in stan:raise RuntimeError('zmiana dokumentu')
        stan.update(ruch)
        event('rc5-stan',stan,m[2]//1048576,
              [[v['type'],v['id'],v['cpuTime']] for v in procesy if v['type'] in ('renderer','GPU','browser')])
    licznik=[0]
    def ack(x):
        c.send('Page.screencastFrameAck',{'sessionId':x['sessionId']})
        licznik[0]+=1
    c.on('Page.screencastFrame',ack)
    # A i A2 są obserwacjami w zwykłym Chrome, bez automatyzacji.
    for wariant in ('B','C','D','E'):
        film=wariant in ('C','E')
        zrzuty=wariant in ('D','E')
        widziane.clear()
        for k in ruch:ruch[k]=0
        p.evaluate("Object.assign(window.rc5,{resize:0,zaslona:0,widocznosc:0,zmiany:0,klatki:0,przerwa:0,offline:0})")
        event('rc5-start',wariant)
        print('RC5',wariant,flush=True)
        p.evaluate("v=>document.title='RC5 '+v+' • karta syntetyczna'",wariant)
        proba()
        n=0
        licznik[0]=0
        if film:
            c.send('Page.startScreencast',{'format':'jpeg','quality':75,'maxWidth':683,'maxHeight':321,'everyNthFrame':5})
        try:
            for i in range(24):
                if i==12:
                    druga=p.context.new_page()
                    try:
                        druga.bring_to_front()
                        p.wait_for_timeout(1500)
                        proba()
                    finally:
                        p.bring_to_front()
                        druga.close()
                if p.evaluate('document.hidden'):raise RuntimeError('przerwano, karta zakryta')
                if i in (4,8,16,20):p.mouse.wheel(0,320 if i in (4,16) else -320)
                if zrzuty:
                    clip=p.evaluate('()=>({x:0,y:0,width:innerWidth,height:innerHeight,scale:0.5})')
                    c.send('Page.captureScreenshot',{'format':'jpeg','quality':70,'clip':clip})
                    n+=1
                p.wait_for_timeout(1000)
                if i%4==3:proba()
        finally:
            if film:c.send('Page.stopScreencast')
            event('rc5-koniec',wariant,licznik[0],n,restart)
