from lab import *
from datetime import date,timedelta
from probe import login
out=W/'wyniki'/sys.argv[2];out.mkdir()
with env(sys.argv[1]) as (b,u,sha):
 for k,(user,kind) in enumerate([('Igor Modrzew','Spacer'),('Kasia','Rower'),('Filip','Trening siłowy')]):
  rows=[]
  try:
   p=page(b,u,person=user,width=360,video=str(out) if not k else None)
   for i in range(7):
    row=dict(sha=sha,user=user,kind=kind,status='INCOMPLETE',minutes=31+i,km=None)
    rows.append(row)
    click(p,'^Dodaj');click(p,'Rower, siła')
    f=lambda s:p.get_by_label(s,exact=True).filter(visible=True).first
    p.locator('select:visible').filter(has=p.locator('option',has_text='Spacer')).first.select_option(label=kind)
    day=f('Dzień');row['day']=str(date.fromisoformat(day.get_attribute('max'))-timedelta(days=6-i));day.fill(row['day'])
    f('Czas trwania (minuty)').fill(str(31+i))
    if f('Dystans (km, opcjonalnie)').count():
     row['km']=str(round(2.31+i/100,2) if not k else 14+i);f('Dystans (km, opcjonalnie)').fill(str(round(float(row['km']),2)))
    click(p,'^Zapisz trening$');p.wait_for_timeout(900);row['after']=body(p)[:2100]
    click(p,'^Dzisiaj$');row['today']=body(p)
    if i in (0,6):p.screenshot(path=out/f'{k}-{i}.png')
    p.reload();p.locator('.osoby article,.pf-view').first.wait_for(timeout=15000)
    if p.locator('.osoby article').count():login(p,user,'Zawodnik' if user=='Filip' else 'Wejdź')
    click(p,'^Trening$');p.wait_for_timeout(650);row['return']=body(p)[:2600]
    click(p,'^Dzisiaj$');put(out/f'{k}.json',rows)
  except Exception as e:
   (out/f'{k}.err').write_text(str(e)[:320]);put(out/f'{k}.json',rows)
  finally:
   if 'p' in locals():p.context.close()
