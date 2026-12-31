import asyncio,json,sys,csv,shutil
from playwright.async_api import async_playwright
url,proofs=json.load(sys.stdin)
assert url.startswith('http://127.0.0.1:')
js="""async ([i,proof,repeat])=>{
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
 if(pain.length!==1||pain[0].opis!=='RC31-'+i)throw Error('pain')
 const box=JSON.stringify(await api('skrzynka',{},sesja))
 const markers=box.match(/LIST-[0-9]+-END/g)||[]
 if(!markers.length||markers.some(x=>x!=='LIST-'+i+'-END'))throw Error('mail')
 window.endSession=async()=>{
 await entry({typ:'wyloguj',zeton})
 const ended=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({typ:'kontekst',q:{},sesja})})
 if(ended.status!==401)throw Error('logout')
 return ended.status}
 return [i,repeat,before[0].metry,plan[0].metry,pain.length,markers.length]
}"""
from pathlib import Path
import uuid
draft="""async ([i,key,save])=>{
 const d=await import('/draft.mjs')
 const owner=d.kontekst({konto:'runner'+i,org:'bm',rola:'zawodnik'})
 const vault=await d.sejf(key,owner,localStorage)
 if(save) await vault.zapisz(['2026-07-06','09:00','7.31','43','00','','DRAFT-'+i])
 try{return (await vault.czytaj())[6]}catch(e){if(e.message==='Brak')return null;throw e}
}"""
async def main():
 async with async_playwright() as pw:
  b=await pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--disable-background-networking'])
  print('Chromium',b.version,flush=True)
  async def family(n):
   ctx=await b.new_context(viewport={'width':360,'height':800},is_mobile=True,has_touch=True)
   try:
    p=await ctx.new_page()
    await p.route(url+'/probe',lambda r:r.fulfill(content_type='text/html',body='<meta name="one-plan-alpha" content="tak">'))
    for name,file in [('draft.mjs','alpha/mobile/szkic.mjs'),('bez-internetu.mjs','convergence/bez-internetu.mjs')]:
     await p.route(url+'/'+name,lambda r,req,f=file:r.fulfill(content_type='application/javascript',body=Path('../../../one/'+f).read_text()))
    await p.goto(url+'/probe')
    await p.evaluate("async()=>{await import('/draft.mjs');await import('/bez-internetu.mjs')}")
    keys=[str(uuid.uuid4()),str(uuid.uuid4())]
    rows=[]
    for step in range(4):
     who=step%2
     i=2*n+who
     if step: await p.reload()
     row=await p.evaluate(js,[i,proofs[i+500*(step//2)],step])
     await ctx.set_offline(True)
     args=[i,keys[who],False]
     assert await p.evaluate(draft,args)==(None if step<2 else 'DRAFT-'+str(i))
     if step<2: assert await p.evaluate(draft,[i,keys[who],True])=='DRAFT-'+str(i)
     await ctx.set_offline(False)
     rows.append(row+[await p.evaluate('()=>window.endSession()')])
    return rows
   finally:await ctx.close()
  with open('families.csv','w') as f:
   w=csv.writer(f,lineterminator='\n')
   w.writerow(['id','step','run','plan','pain','mailMarkers','logoutStatus'])
   for start in range(0,250,5):
    for rows in await asyncio.gather(*(family(i) for i in range(start,start+5))):w.writerows(rows)
    f.flush()
    if start%25==20:print('pairs',start+5,flush=True)
  await b.close()
asyncio.run(main())
