from lab import *
from ledger import account,history
from datetime import date,timedelta
tag,key=sys.argv[1:3]
kind,user=sys.argv[3:5] if len(sys.argv)>3 else ('Spacer','Igor Modrzew')
out=W/'wyniki'/key;out.mkdir()
with env(tag) as (b,u,sha):
 p,api=account(b,u,user,True)
 p.set_default_timeout(25000)
 def idle():
  p.wait_for_timeout(700)
  wait_text(p)
 def entries():
  return [dict((k,x.get(k)) for k in ['dzien','czas','metry','rodzaj']) for x in history(api) if x.get('rodzaj')==kind]
 put(out/'before.json',entries())
 for i in range(7):
  idle();click(p,'^Dodaj');click(p,'^'+('Siła' if kind=='Trening siłowy' else kind)+'$')
  p.locator('select:visible').filter(has=p.locator('option',has_text='Spacer')).first.select_option(label=kind)
  f=lambda s:p.locator("[data-wpis=inny]:visible").get_by_label(s,exact=True).filter(visible=True).first
  dt=p.locator('[data-wpis=inny] input[type=date]:visible').first;day=str(date.fromisoformat(dt.get_attribute('max'))-timedelta(days=6-i));dt.fill(day)
  f('Czas trwania (minuty)').fill(str(31+i))
  if kind!='Trening siłowy':f('Dystans (km, opcjonalnie)').fill(f'2.{31+i}')
  click(p,'^Zapisz trening$');idle()
  wait_text(p,kind)
  put(out/f'{i}.json',dict(sha=sha,dzien=day,metry=None if kind=='Trening siłowy' else 2310+10*i,czas=60*(31+i),rodzaj=kind,after=entries()))
  click(p,'^Dzisiaj$');idle()
 p.screenshot(path=out/'today.png');put(out/'today.json',dict(text=body(p)))
 p.context.close()
 p,api=account(b,u,user,True)
 p.set_default_timeout(25000);idle();click(p,'^Trening$');idle()
 wait_text(p,kind)
 put(out/'restart.json',dict(rows=entries(),text=body(p)));p.screenshot(path=out/'history.png')
