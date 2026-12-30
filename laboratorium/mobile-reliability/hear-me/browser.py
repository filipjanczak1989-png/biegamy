from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
from pathlib import Path
import json,os
root=Path(__file__).resolve().parent
origin='http://127.0.0.1:8137'
with TemporaryDirectory() as profile,sync_playwright() as pw:
 for i in range(2):
    b=pw.chromium.launch_persistent_context(profile,executable_path=os.getenv('BM_CHROMIUM','/usr/bin/chromium'),args=['--autoplay-policy=no-user-gesture-required','--disable-background-networking'])
    p=b.pages[0]
    requests=[]
    def route(r):
        url=r.request.url
        if url==origin+'/':return r.fulfill(body='<title>PL</title>',content_type='text/html')
        if url==origin+'/player.mjs':return r.fulfill(path=root/'player.mjs',content_type='text/javascript')
        requests.append(url)
        if not i and url in [origin+'/clips/zonos'+str(j)+'.wav' for j in (0,1)]:
            return r.fulfill(path=root/url.split(origin+'/')[1],content_type='audio/wav')
        r.abort()
    p.route('**/*',route)
    p.goto(origin+'/')
    p.evaluate("""async()=>{window.calls=0;window.lab=(await import('/player.mjs')).player(async()=>{calls++});speechSynthesis.getVoices()}""")
    b.set_offline(True)
    p.wait_for_timeout(600)
    info=p.evaluate("""async()=>{
      let C=window.SpeechRecognition||window.webkitSpeechRecognition
      let local=!!C&&'processLocally' in C.prototype, status='unsupported'
      if(local&&C.available)try{status=await C.available({langs:['pl-PL'],processLocally:true})}catch(e){status=e.name}
      return {ua:navigator.userAgent,api:!!C,local,status,voices:speechSynthesis.getVoices().filter(v=>v.localService&&/^pl/i.test(v.lang)).length}
    }""")
    items=p.evaluate("""async()=>{
      const old=lab.ticket(), a=lab.play(0), blocked=await lab.play(0)
      const during=lab.accepts(old), first=await a, second=await lab.play(1)
      const cut=lab.play(1)
      await new Promise(done=>setTimeout(done,350))
      lab.stop()
      const cancelled=await cut
      await new Promise(done=>setTimeout(done,450))
      return {first,second,blocked,during,cancelled,late:lab.accepts(old),fresh:lab.accepts(lab.ticket()),calls}
    }""")
    print(json.dumps(dict(profileRestart=i,**info,**items,requests=requests)),flush=True)
    assert len(requests)==(0 if i else 2) and all(items[k]['hit']==bool(i) and items[k]['ms'] is not None for k in ('first','second'))
    assert items['cancelled']=='cancelled' and items['blocked']=='blocked' and items['calls']==3
    assert items['fresh'] and not items['during'] and not items['late']
    b.close()
