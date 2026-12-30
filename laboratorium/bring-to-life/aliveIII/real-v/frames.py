"""Measure SVG in Chromium with scripted, deliberately incomplete device signals."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright
stub=Path(__file__).with_name('events.js').read_text()
init=stub+"""
Object.defineProperty(navigator,'deviceMemory',{value:4})
Object.assign(speechSynthesis,{speaking:false,speak(u){words.push(u);window.last=u},cancel(){this.speaking=false}})
window.fire=(type,u=last)=>{
 if(['start','resume'].includes(type))speechSynthesis.speaking=true
 if(['error','end'].includes(type))speechSynthesis.speaking=false
 const e=Object.assign(new Event(type),{name:'word',charIndex:0,charLength:4})
 u.dispatchEvent(e);u['on'+type]?.(e)
}
window.mouth=document=>document.querySelector('.mouth')
window.rest=()=>!document.body.dataset.voicing&&!mouth(document).getAnimations().length
window.sampleHeights=async()=>{const h=[];for(let i=0;i<32;i++){
 await new Promise(resolve=>setTimeout(resolve,35))
 h.push(+mouth(document).getBoundingClientRect().height.toFixed(2))
}return h}
"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--js-flags=--max-old-space-size=96'])
 for version in ('before','after'):
  for width in (1366,360):
   p=b.new_page(viewport=dict(width=width,height=584 if width>400 else 800))
   p.set_default_timeout(10000)
   p.add_init_script(init)
   p.context.new_cdp_session(p).send('Emulation.setCPUThrottlingRate',{'rate':4})
   p.goto(os.environ['BEFORE' if version=='before' else 'LAB'])
   p.wait_for_selector('#talk:enabled')
   assert p.input_value('#lite')=='lite'
   if width>400:p.select_option('#lite','full')
   def snap(name):p.screenshot(path=f'{version}-{width}-{name}.png')
   snap('ready')
   p.click('#sample')
   p.wait_for_timeout(650)
   assert p.evaluate('rest()')
   p.evaluate("fire('start');fire('boundary')")
   p.wait_for_timeout(820)
   h=p.evaluate('sampleHeights()')
   print(version,width,'after lone boundary',len(set(h)),min(h),max(h))
   if version=='after':assert len(set(h))>4
   snap('reading')
   p.evaluate("fire('pause')")
   assert p.evaluate('rest()')
   p.evaluate("fire('resume');speechSynthesis.speaking=false")
   p.wait_for_timeout(520)
   print('no end, device silent, rest',p.evaluate('rest()'))
   if version=='after':assert p.evaluate('rest()')
   p.click('#talk')
   assert p.evaluate('rest()')
   if version=='after':
    p.click('#sample');p.evaluate("fire('start')")
    h=p.evaluate('sampleHeights()')
    print('zero boundaries',len(set(h)),min(h),max(h))
    assert len(set(h))>4
    p.evaluate("fire('error')")
    assert p.evaluate('rest()')
    for i in range(12):
     p.click('#sample')
     assert p.evaluate("""()=>{fire('start');document.querySelector('#talk').click();fire('start');return rest()}""")
    print('12 interruptions with late start passed')
    p.evaluate("document.documentElement.style.fontSize='200%'")
    assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
    p.click('#sample')
    assert p.evaluate("""()=>{fire('start');document.querySelector('#stop').click();fire('resume');return rest()}""")
    snap('stop')
   p.close()
 print('PASS')
