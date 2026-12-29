from lab import *
tag=sys.argv[1]
out=W/'wyniki'/sys.argv[2];out.mkdir()
measure=Path('measure.js').read_text()
with env(tag) as (b,u,sha):
 p=page(b,u,video=str(out))
 def snap(key,steps=0):
  wait_text(p)
  a=p.evaluate(measure)
  p.wait_for_timeout(550)
  v=p.evaluate(measure)
  v.update(sha=sha,steps=steps,ms=round(1000*(time.monotonic()-start)),shift=v['cls']-a['cls'],changed=a['title']!=v['title'],files=p.locator('input[type=file]').evaluate_all('els=>els.map(e=>e.accept)'),ocr=bool(re.search('skanuj|ocr|ze zdjęcia',v['text'],re.I)))
  put(out/(key+'.json'),v);p.screenshot(path=out/(key+'.png'))
 def act(key,s,steps):
  global start
  start=time.monotonic()
  try:click(p,s);snap(key,steps)
  except Exception as e:(out/(key+'.err')).write_text(str(e)[:500])
 start=time.monotonic();snap('start')
 act('form','^Zaloguj wynik' if tag=='A4' else '^Dodaj',1)
 if tag!='A4':
  el=p.locator('dialog input:visible').first
  if el.count():
   el.focus();p.set_viewport_size(dict(width=390,height=460));snap('keyboard',2);p.set_viewport_size(dict(width=390,height=800))
  act('other','Rower, siła',2)
  p.keyboard.press('Escape');p.wait_for_timeout(300)
  if p.locator('dialog:visible').count():p.keyboard.press('Escape')
  act('social','^Społeczność',1)
  act('back','^Dzisiaj',1)
  act('import1','^Dodaj',1)
  act('import2','Analizuj plik',2)
 else:
  p.keyboard.press('Escape')
  try:p.get_by_text('Społeczność',exact=True).last.click();snap('social',1)
  except Exception as e:(out/'social.err').write_text(str(e)[:240])
 start=time.monotonic();p.reload();p.wait_for_timeout(1500);snap('reload',1)
 if tag!="A4":
  from datetime import datetime
  p.clock.set_fixed_time(datetime.fromisoformat("2026-12-29T01:01:00+01:00"));act("nightTrain","^Trening$",1);act("night","^Dzisiaj$",2)
 p.context.close()
