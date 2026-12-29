from lab import *
from ledger import account,history
from datetime import date,timedelta
tag,key=sys.argv[1:3]
out=W/'wyniki'/key;out.mkdir()
people=[('Igor Modrzew','puste konto'),('Kasia','Kasia'),('Filip','Filip')]
with env(tag) as (b,u,sha):
 for k,(user,scenario) in [(1,people[1])]:
  rows=[]
  try:
   p,api=account(b,u,user)
   for i in range(7):
    row=dict(sha=sha,user=user,scenario=scenario,dayNo=i+1,status='INCOMPLETE',metry=3010+100*k+10*i,czas=1800+60*i)
    rows.append(row)
    try:
     click(p,'^Dodaj( aktywność)?$')
     f=lambda name:p.get_by_label(name,exact=True).filter(visible=True).first
     day=str(date.fromisoformat('-'.join(reversed(f('Data biegu').input_value().split('.'))))-timedelta(days=7-i))
     row['dzien']=day
     def read():
      return [{a:x.get(a) for a in ('dzien','metry','czas','rodzaj','start','godzina')} for x in history(api) if x.get('dzien')==day and x.get('metry')==row['metry']]
     row['before']=read()
     f('Data biegu').fill('.'.join(reversed(day.split('-'))));p.keyboard.press('Tab');f('Czas (minuty)').fill(str(30+i))
     p.locator('dialog input[placeholder="gg:mm"]').first.fill('07:17')
     f('Dystans biegu (km)').fill(str(row['metry']/1000))
     p.get_by_text('Sekundy i rodzaj biegu',exact=True).filter(visible=True).first.click()
     p.locator('[data-pole=rodzaj]:visible').first.select_option('Tempo')
     click(p,'^Sprawdź bieg'); click(p,'^Zapisz bieg ręczny')
     p.wait_for_timeout(650)
     if p.get_by_role("button",name="To osobny trening, zapisz go").count():
      row["warning"]=body(p)[-510:];click(p,"^To osobny trening, zapisz go")
     p.get_by_text(re.compile('^Bieg zapisany')).first.wait_for(timeout=9000)
     row['after']=read()
     if i in (0,6):p.screenshot(path=out/f'{k}-{i}.png')
     p.reload();p.locator('.osoby article,.pf-view').first.wait_for()
     if p.locator('.osoby article').count():login(p,user,'Zawodnik' if user=='Filip' else 'Wejdź')
     row['reopen']=read()
     row['status']='PASS' if not row['before'] and row['after']==row['reopen'] and len(row['after'])==1 and row['after'][0]['czas']==row['czas'] and row['after'][0]['rodzaj']=='Tempo' else 'FAIL'
    except Exception as e:
     p.screenshot(path=out/f"error-{i}.png");row["text"]=body(p);row["error"]=str(e)[:250];break
    finally:put(out/f'{k}.json',rows)
   p.context.close()
  except Exception as e:(out/f'{k}.err').write_text(str(e)[:300])
