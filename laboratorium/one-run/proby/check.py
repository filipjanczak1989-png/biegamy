from test import *
import csv,re
p=page(360,800)
axe=Path(os.environ['AXE_JS']).read_text()
p.evaluate(axe)
def audit(name):
 print(name,p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary.slice(0,170)])"""))
audit('front')
def but(name):p.get_by_role('button',name=name,exact=True).first.click()
p.select_option('#sample','1');p.wait_for_selector('.jr-intro');pic(p,'phone')
def matrix(name):
 for light in [False,True]:
  if light:p.click('#theme')
  for font in [100,150,200,300]:
   p.evaluate('f=>document.documentElement.style.fontSize=f+"%"',font)
   for w,h in [(320,568),(360,800),(390,844),(412,915),(768,1024),(1366,768),(1920,1080),(800,360),(1024,768)]:
    p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(65)
    a=p.evaluate("""()=>{const rect=e=>e.getBoundingClientRect(),all=[...document.querySelectorAll('button,summary,select,input')].filter(e=>e.getClientRects().length),bad=all.filter(e=>rect(e).x< -1||rect(e).right>innerWidth+1||rect(e).height<24||rect(e).width<24);return [document.documentElement.scrollWidth-innerWidth,Math.round(rect(document.querySelector('.jr-intro button')).top),bad.map(e=>e.textContent.slice(0,20)).join('|')]}""")
    out.writerow([name,light,font,w,h]+a)
    if a[0] or a[2]: print(name,light,font,w,*a)
    if w==320 and font==300 or w==360 and font==100 or w==1366 and font==100 or w==800 and font==150:pic(p,f'{name}{light}-{w}-{font}')
  p.set_viewport_size(dict(width=360,height=800));p.evaluate("document.documentElement.style.fontSize=''");audit(name+str(light))
  if light:p.click('#theme')
with open(E/'matrix.csv','w') as f:
 out=csv.writer(f);out.writerow(['widok','jasny','tekst','szer','wys','nadmiar','pierwszyY','problemy'])
 matrix('wynik');but('Wykresy');matrix('wykres');but('Okrążenia');matrix('rundy');but('Odtwarzanie');matrix('czas')
b.close()
