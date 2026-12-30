from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.goto(os.environ['LAB'])
 p.wait_for_selector('#talk:enabled')
 out=p.evaluate("""async()=>{
  const {expression}=await import('./expression.mjs')
  const face=expression(document.body)
  const u=new face.port.SpeechSynthesisUtterance('Próba')
  const s=name=>u.dispatchEvent(new Event(name))
  const emit=()=>face.frame(u,{amplitude:0.68})
  const result=[emit()]
  s('start')
  result.push(face.frame({}, {viseme:'open'}),emit())
  s('pause');result.push(emit())
  s('resume');result.push(face.frame(u,{viseme:'round'}))
  s('end');result.push(emit())
  return result
 }""")
 print('before / stale / amplitude / pause / viseme / end',out)
 assert out==[False,False,True,False,True,False]
 p.click('#sample')
 p.emulate_media(reduced_motion='reduce')
 p.wait_for_selector('body[data-motion=static]')
 assert p.is_disabled('#lite')
 p.emulate_media(reduced_motion='no-preference')
 p.wait_for_selector('body[data-motion=full]')
 print('PASS')
