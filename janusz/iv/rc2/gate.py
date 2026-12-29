"""Brama nie zalicza nieskutecznego testera ani niepełnej sesji."""
from pathlib import Path
import sys,json,csv
root=Path(sys.argv[1])
def read(d):
 return json.loads((root/d/'result.json').read_text())
ok=True
with (root/'calibration.csv').open('w') as f:
 w=csv.writer(f);w.writerow(['case','seconds','frames','expected_detected','alarms'])
 for name in 'black blank dark missing reload rebuild wait requests screen stuck jump focus text'.split():
  try:
   r=read('controls/'+name);alerts=r['alerts']
   hit=r['verdict']=='PASS' if name=='dark' else name in alerts
   w.writerow([name,r['duration'],r['frames'],hit,','.join(alerts)])
   ok &= hit
  except Exception as e:ok=False;w.writerow([name,'','',False,str(e)])
state='PASS'
try:
 idle,active=read('idle'),read('active')
 if not ok or idle['sha']!=active['sha'] or idle['duration']<900 or active['duration']<150 or active['events'].get('done',0)<13 or {c['name'] for c in active['checks']}!={'minutes','distance','question','confirmation'}:
  state='INCOMPLETE'
 elif any(r['verdict']=='FAIL' for r in (idle,active)):state='BLOCK'
 elif any(r['verdict']!='PASS' or r['errors'] or r['events'].get('failed') or r['events']['httpFailure'] for r in (idle,active)):state='INCOMPLETE'
except Exception as e:print(e);state='INCOMPLETE'
print('calibration',ok,'RC2-12',state)
(root/'gate.json').write_text(json.dumps(dict(calibration=ok,continuity=state)))
sys.exit({'PASS':0,'BLOCK':1,'INCOMPLETE':2}[state])
