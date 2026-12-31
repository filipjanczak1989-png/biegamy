import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path('../../../one')
modules={'draft.mjs':'alpha/mobile/szkic.mjs','bez-internetu.mjs':'convergence/bez-internetu.mjs','odcinki.mjs':'odcinki.mjs'}
def route(r):
 name=r.request.url.split('/')[-1]
 if name in modules:
  r.fulfill(content_type='application/javascript',body=(root/modules[name]).read_text())
 elif name=='probe':
  r.fulfill(content_type='text/html',body='<meta name="one-plan-alpha" content="tak">')
 else:
  r.abort()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 def open_device():
  ctx=b.new_context(is_mobile=True)
  ctx.route('**/*',route)
  page=ctx.new_page()
  page.goto('http://127.0.0.1:8123/probe')
  return page
 for i in range(12):
  old=open_device()
  second=old.context.new_page()
  second.goto(old.url)
  for p in (old,second):
   p.evaluate("""async()=>{window.d=await import('/draft.mjs');window.plan=await import('/bez-internetu.mjs')}""")
  old.evaluate("""async()=>{
    const k={konto:'runner0',org:'bm',rola:'zawodnik',rewizja:1}
    window.key=d.nowyKod()
    window.own=d.kontekst(k)
    window.v=await d.sejf(key,own,localStorage)
    window.fields=['2026-07-06','09:00','7.31','43','00','','RC31']
    await v.zapisz(fields)
    if((await v.czytaj())[6]!=='RC31')throw Error('control')
    window.pw=crypto.randomUUID()
    const api=(typ,{od}={})=>typ==='kontekst'?k:{od,do:new Date(Date.parse(od)+6*86400000).toISOString().slice(0,10),wersje:{trener:1,wlasny:0},jednostki:[{data:od,typ:'Spokojny bieg',metry:7310,stan:'zaplanowany'}]}
    if(!await plan.synchronizuj(k,api,await plan.zgoda(k,pw))||!await plan.otworz(pw))throw Error('control plan')
  }""")
  old.context.set_offline(True)
  second.evaluate('()=>d.oznaczWspolne(true)')
  result=old.evaluate("""async()=>{
    let save='ok'
    try{await v.zapisz(fields)}catch(e){save=e.message}
    return [d.wspolne(),save,(await d.miejsca(key,own,localStorage)).length,!!await plan.otworz(pw)]
  }""")
  old.context.set_offline(False)
  old.reload()
  after=old.evaluate("""async()=>{const m=await import('/bez-internetu.mjs');await m.transakcjaKopii()
    return [m.wspolne(),Object.keys(localStorage).filter(k=>k.startsWith('one-szkic-1-')||k==='one-plan-bez-internetu').length]}""")
  print(i,result,after,flush=True)
  assert result==[True,'Wspólne',0,False] and after==[True,0]
  old.context.close()
 b.close()
