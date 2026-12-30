"""Accelerated presentation test. No turn, account or audio data is created."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for lite in [False,True]:
  p=b.new_page(viewport=dict(width=360,height=800),has_touch=True,is_mobile=True)
  p.context.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':4})
  p.goto(os.environ['LAB']+('/#lite' if lite else '/'));p.wait_for_selector('#talk')
  p.wait_for_timeout(500)
  print('lite',lite)
  result=p.evaluate("""async()=>{
    const {persona}=await import('./persona.mjs')
    const paint=persona(document.body,document.querySelector('#lite'))
    const log=[],test=(stan,signals)=>{paint({stan},signals);log.push(document.body.dataset.pose)}
    test('slucham',{});test('slysze',{});test('przetwarzam',{})
    test('odpowiadam',{uncertain:true})
    test('odpowiadam',{joke:true})
    test('odpowiadam',{joke:true,serious:true})
    test('odpowiadam',{joke:true,held:true})
    test('odpowiadam',{joke:true,stopped:true})
    test('czekam',{})
    paint({stan:'slucham'},{})
    const count=document.querySelectorAll('*').length
    const obs=new MutationObserver(()=>{})
    obs.observe(document.body,{attributes:true})
    for(let i=0;i<18000;i++)paint({stan:'slucham'},{})
    const rest=obs.takeRecords().length
    for(let i=0;i<120;i++){
     paint({stan:'slysze'},{})
     paint({stan:'przetwarzam'},{})
     paint({stan:'odpowiadam'},{joke:i%5===0})
     paint({stan:'slucham'},{})
    }
    obs.disconnect()
    return {log,rest,nodes:document.querySelectorAll('*').length-count}
  }""")
  print(result)
  assert result==dict(log=['listen','focus','think','unsure','smile','speak','still','still','quiet'],rest=0,nodes=0)
  p.wait_for_timeout(850)
  assert p.evaluate('document.getAnimations().length')==0
  p.close()
 print('PASS')
