import asyncio,json,sys,csv,shutil
from playwright.async_api import async_playwright
url,proofs=json.load(sys.stdin)
assert url.startswith('http://127.0.0.1:')
js="""async ([i,proof,repeat])=>{
 if(localStorage.length || sessionStorage.length || document.cookie)throw Error('dirty')
 localStorage.setItem('device',String(i))
 const api=async(typ,q,sesja)=>{
  const rewizja=sesja&&typ!=='kontekst'?(await api('kontekst',{},sesja)).rewizja:undefined
  const r=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
  if(!r.ok)throw Error(typ+' '+r.status)
  return r.json()
 }
 const entry=q=>api('wejscie',q)
 const {konto,zeton}=await entry({typ:'zaloguj',dostawca:'test',dowod:proof})
 if(konto!=='runner'+i)throw Error('identity')
 const {sesja}=await entry({typ:'wejdz',zeton,org:'bm',rola:'zawodnik'})
 const list=async()=> (await api('treningi',{},sesja)).wpisy
 const before=await list()
 const plan=(await api('tydzienPlanu',{od:'2026-07-13'},sesja)).jednostki
 const pain=(await api('bol',{},sesja)).zgloszenia
 if(before.length!==1||before[0].metry!==5000+i||before[0].czas!==1600+i||before[0].dzien!=='2026-07-05')throw Error('run')
 if(plan.length!==1||plan[0].metry!==6200+i||plan[0].data!=='2026-07-14')throw Error('plan')
 if(pain.length!==Number(i%10===0)||pain.some(p=>p.opis!=='RC30-'+i))throw Error('pain')
 await entry({typ:'wyloguj',zeton})
 return [i,repeat,before[0].metry,before[0].czas,plan[0].metry,pain.length]
}"""
async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--disable-background-networking'])
  print('Chromium',b.version,flush=True)
  async def phone(k):
   ctx=await b.new_context(viewport={'width':360,'height':800},is_mobile=True,has_touch=True)
   try:
    p=await ctx.new_page()
    await p.route(url+'/probe',lambda r:r.fulfill(content_type='text/html',body='<title>RC30</title>'))
    await p.goto(url+'/probe')
    return await p.evaluate(js,[k%500,proofs[k],int(k>=500)])
   finally:
    await ctx.close()
  with open('phones.csv','w') as f:
   w=csv.writer(f,lineterminator='\n')
   w.writerow(['id','reinstall','metres','seconds','planned','pain'])
   for start in range(0,len(proofs),5):
    w.writerows(await asyncio.gather(*(phone(k) for k in range(start,min(start+5,len(proofs))))))
    f.flush()
    if start%50==45: print('profiles',start+5,flush=True)
  await b.close()
asyncio.run(main())
