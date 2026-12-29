from lab import *
out=W/'wyniki'/sys.argv[1];out.mkdir()
with env('A4') as (b,u,sha):
 p=page(b,u);p.wait_for_url('**/index.html',timeout=20000)
 p.goto(u.replace('zawodnik.html','demo.html'))
 p.wait_for_timeout(600);put(out/'demo.json',dict(sha=sha,text=body(p)[:1500],buttons=p.locator('button:visible').all_text_contents()[:25]))
 p.screenshot(path=out/'demo.png')
 from datetime import datetime
 p.clock.set_fixed_time(datetime.fromisoformat('2026-12-29T01:01+01:00'))
 p.reload();p.wait_for_timeout(600)
 for key,action in [('night',''),('social','^Społeczność$'),('back','^Dziś$'),('reload',None)]:
  start=time.monotonic()
  try:
   if action:click(p,action)
   if action is None:p.reload()
   p.wait_for_timeout(550);v=p.evaluate(Path('measure.js').read_text())
   v.update(sha=sha,ms=int((time.monotonic()-start)*1000),steps=int(action!=''),local=p.evaluate('new Date().toString()'))
   put(out/(key+'.json'),v);p.screenshot(path=out/(key+'.png'))
  except Exception as e:(out/(key+'.err')).write_text(str(e)[:280])
