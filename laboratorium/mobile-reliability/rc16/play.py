"""Offline local WAV → HTMLAudioElement. No microphone, synthetic local files only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import os,json
with TemporaryDirectory() as profile,sync_playwright() as pw:
 for i in range(2):
    b=pw.chromium.launch_persistent_context(profile,executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'),args=['--autoplay-policy=no-user-gesture-required','--disable-background-networking'])
    p=b.pages[0]
    requests=[]
    origin='http://127.0.0.1:8137/'
    def handle(r):
        url=r.request.url
        if url==origin:return r.fulfill(body='<title>PL</title>',content_type='text/html')
        requests.append(url)
        if not i and url in [origin+str(n)+'.wav' for n in range(4)]:
            return r.fulfill(path=Path('clips')/url[len(origin):],content_type='audio/wav')
        r.abort()
    p.route('**/*',handle)
    p.goto(origin)
    b.set_offline(True)
    readings=p.evaluate("""async()=>{
        const store=await caches.open('rc16-fixed-1')
        const results=[]
        for (let i=0;i<4;i++){
            const start=performance.now(), path=i+'.wav'
            let res=await store.match(path)
            const hit=!!res
            if(!res){
                res=await fetch(path)
                await store.put(path,res.clone())
            }
            const url=URL.createObjectURL(await res.blob())
            const a=new Audio(url)
            await new Promise((ok,fail)=>{
                const id=setTimeout(()=>fail(Error('playback timeout')),10000)
                a.onplaying=()=>results.push({i,hit,ms:performance.now()-start})
                a.onended=()=>{clearTimeout(id);ok()}
                a.onerror=fail
                a.play().catch(fail)
            })
            URL.revokeObjectURL(url)
        }
        return results
    }""")
    print(json.dumps(dict(restart=i,requests=len(requests),values=readings)),flush=True)
    assert len(readings)==4 and all(x['hit']==bool(i) for x in readings) and len(requests)==(0 if i else 4)
    b.close()
