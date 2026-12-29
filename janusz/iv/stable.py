from lab import *
from datetime import datetime
out=W/'wyniki'/sys.argv[2];out.mkdir()
with env(sys.argv[1]) as (b,u,sha):
 p=page(b,u)
 p.set_default_timeout(22000)
 def ready():
  wait_text(p)
 def save(key):
  ready();p.wait_for_timeout(500);ready()
  d=p.evaluate(Path('measure.js').read_text())
  d.update(sha=sha,ms=int((time.monotonic()-start)*1000),local=p.evaluate('new Date().toString()'))
  put(out/(key+'.json'),d);p.screenshot(path=out/(key+'.png'))
 for key,btn,marker in [('social','^Społeczność','Treningi znajomych'),('home','^Dzisiaj','Dodaj'),('ask','^Wiesław$','Pytanie do Wiesława'),('today','^Dzisiaj','Dodaj'),('form','^Dodaj','Data biegu')]:
  try:
   start=time.monotonic()
   if key=='home':p.clock.set_fixed_time(datetime.fromisoformat('2026-12-29T01:01+01:00'))
   click(p,btn)
   if key=='ask':
    p.get_by_role('textbox',name=marker).first.fill('Co mam dzisiaj, a co jutro w planie?')
    click(p,'^(Zapytaj|Wyślij pytanie)$');p.wait_for_timeout(1100)
   else:wait_text(p,marker)
   save(key)
   if key=='social':
    result=p.get_by_text(re.compile(r'^Trening · .*km')).first
    if result.count():put(out/'content.json',result.evaluate('''e=>{let r=e.getBoundingClientRect();return {text:e.innerText,y:r.y,end:r.bottom,hit:e.contains(document.elementFromPoint(r.x+10,r.bottom-2))}}'''))
   if key=='form':
    p.get_by_label('Dystans biegu (km)',exact=True).first.fill('7.31')
    p.get_by_label('Czas (minuty)',exact=True).first.fill('43')
    p.locator('dialog input[type=time]').first.fill('07:17')
    p.wait_for_timeout(1200);p.context.set_offline(True)
    p.evaluate("window.dispatchEvent(new Event('blur'))")
    p.clock.set_fixed_time(datetime.fromisoformat('2026-12-30T06:00+01:00'))
    p.evaluate("window.dispatchEvent(new Event('focus'))")
    p.wait_for_timeout(1200);p.context.set_offline(False);p.wait_for_timeout(1600)
    save('online')
    put(out/'fields.json',p.locator('dialog input:visible').evaluate_all("els=>els.map(e=>[e.type,e.value])"))
  except Exception as e:(out/(key+'.err')).write_text(str(e)[:280])
 p.context.close()
