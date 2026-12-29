from lab import *
from datetime import datetime,timedelta
from zoneinfo import ZoneInfo
out=W/'wyniki'/sys.argv[2];out.mkdir()
with env(sys.argv[1]) as (b,u,sha):
 for zone in ['Europe/Warsaw','America/New_York','Asia/Tokyo']:
  p=page(b,u,zone=zone)
  z=ZoneInfo(zone)
  for t in '00:00 01:01 04:59 05:00 06:00 11:59 12:00 17:59 18:00 22:00 23:59 2027-01-03T23:59 2027-01-31T23:59 2026-12-31T23:59 2027-03-28T01:59 2027-10-31T02:59'.split():
   d=datetime.fromisoformat('2026-12-29T'+t if len(t)==5 else t).replace(tzinfo=z)
   for jump in ([0,120] if len(t)>5 else [0]):
    when=datetime.fromtimestamp(d.timestamp()+jump,z)
    row=dict(sha=sha,zone=zone,time=when.isoformat(),jump=jump,status='INCOMPLETE')
    try:
     p.clock.set_fixed_time(when)
     if not jump:
      click(p,'^Trening$');click(p,'^Dzisiaj$')
     p.wait_for_timeout(650)
     s=body(p)
     row.update(local=p.evaluate('new Date().toString()'),text=s,ampm=re.findall(r'\d+:\d+\s*[AP]M\b',s),night=when.hour<5 or when.hour>=22)
     if row['night'] and 'Dzień dobry' in s or row['ampm']:row['status']='FAIL'
     if t=='01:01' or jump:p.screenshot(path=out/f'{zone.split("/")[-1]}-{t.replace(":","")}.png')
    except Exception as e:row['error']=str(e)[:150]
    with (out/'time.jsonl').open('a') as f:print(json.dumps(row,ensure_ascii=False),file=f)
  p.context.close()
