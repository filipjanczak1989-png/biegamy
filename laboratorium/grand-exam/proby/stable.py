from ui import *
import csv
enter('Kasia','Wejdź')
p.evaluate(Path(os.environ['AXE_JS']).read_text())
c=p.context.new_cdp_session(p)
p.emulate_media(reduced_motion="reduce")
def matrix(name):
 for theme in ['ciemny','jasny']:
  p.evaluate("a=>{let i=document.querySelector('#ds-jasny');if(i.checked!==a)i.click()}",theme=='jasny')
  for font in [100]:
   p.evaluate('x=>document.documentElement.style.fontSize=x+"%"',font)
   for w,h in [(360,800)]:
    p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(900)
    a=p.evaluate("""()=>{let doc=document.documentElement,nav=document.querySelector('.pf-nav'),r=nav?.getBoundingClientRect(),scope=document.querySelector('dialog[open]')||document.querySelector('main'),items=[...scope.querySelectorAll('button,a,summary')].filter(e=>e.getClientRects().length),count=fn=>items.filter(e=>fn(e,e.getBoundingClientRect())).length;return [doc.scrollWidth-innerWidth,Math.round(r?.height||0),count((e,t)=>t.width<24||t.height<24),count((e,t)=>t.right>innerWidth+2||t.left< -2),count((e,t)=>e.scrollWidth>e.clientWidth+3&&getComputedStyle(e).overflowX=='hidden'),getComputedStyle(document.querySelector('main h1')||scope).fontSize]}""")
    writer.writerow([name,theme,font,w,h]+a)
    if (w==320 and font in [100,300] or w==800 and font==200 or w==1366 and font==300 or w==360 and font==150) and theme=='ciemny' or w==390 and font==100 and theme=='jasny':shot(f'{name}-{w}-{font}')
    if w==360 and font==100:
     print(name,theme,p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,125)])"""))
     if theme=='ciemny':
      ax=c.send('Accessibility.getFullAXTree')['nodes']
      print('AX',sum(x['role']['value']=='button' for x in ax),[x['name']['value'] for x in ax if x['role']['value']=='link' and '112' in x.get('name',{}).get('value','')])
  out.flush()
 p.evaluate("document.documentElement.style.fontSize='';document.querySelector('#ds-jasny').click()")
 size(360,800)
with open(e/'stable.csv','w') as out:
 writer=csv.writer(out);writer.writerow(['screen','theme','root','w','h','overflow','navH','small24','outside','clip','heading'])
 matrix('home')
 click('Dodaj aktywność');matrix('add');p.keyboard.press('Escape')
 click('Pomoc i bezpieczeństwo');matrix('help');click('Dzisiaj')
 click('Trening');matrix('plan');click('Historia');matrix('history')
click("Dzisiaj");click("Dodaj aktywność");c.send("Emulation.setCPUThrottlingRate",dict(rate=4));p.emulate_media(contrast="more",reduced_motion="reduce");size(360,420);p.evaluate("document.documentElement.style.fontSize='200%'");p.locator("dialog input:visible").first.focus();p.keyboard.press("Tab");shot("keyboard");print(p.evaluate("document.activeElement.outerHTML.slice(0,120)"));p.keyboard.press("Escape");print(p.locator("dialog[open]").count())
print('OK')
b.close()
