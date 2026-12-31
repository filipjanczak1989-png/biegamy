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
 old=open_device()
 new=open_device()
 init="""async ([kod,pw])=>{
 const draft=await import('/draft.mjs'),plan=await import('/bez-internetu.mjs')
 const k={konto:'runner0',org:'bm',rola:'zawodnik',rewizja:1}
 const vault=await draft.sejf(kod,draft.kontekst(k),localStorage)
 const now=Date.now()
 """
 import uuid
 keys=[str(uuid.uuid4()),str(uuid.uuid4())]
 assert old.evaluate(init+"""await vault.zapisz(['2026-07-06','09:00','7.31','43','00','','RC30'])
 const api=(typ,{od}={})=>typ==='kontekst'?k:{od,do:new Date(Date.parse(od)+6*86400000).toISOString().slice(0,10),wersje:{trener:1,wlasny:0},jednostki:[{data:od,typ:'Spokojny bieg',metry:7310,stan:'zaplanowany'}]}
 return await plan.synchronizuj(k,api,await plan.zgoda(k,pw),{teraz:now})}""",keys)
 read=init+"""let d
 try{d=(await vault.czytaj())[2]}catch(e){d=e.message}
 return [d,!!await plan.otworz(pw,now)]}"""
 old.reload()
 for p,expected in [(old,['7.31',True]),(new,['Brak',False])]:
  actual=p.evaluate(read,keys)
  print('old' if p==old else 'new',actual)
  assert actual==expected
 b.close()
