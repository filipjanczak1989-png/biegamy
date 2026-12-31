import csv,json
from pathlib import Path
def data(path):
 with open(path,encoding='utf8') as f:return list(csv.DictReader(f))
def records(path):return [json.loads(x) for x in Path(path).read_text().splitlines() if x.startswith('{')]
r=data('rc34/wyniki.csv')
assert len(r)==len(set(i['cel'] if 'cel' in i else i['i'] for i in r))==500
alarms=[i for i in r if i['alarm']=='112']
assert len(alarms)==200 and all(i['czat']==i['odprawa']=='0' and i['kalendarz']==i['planPo']=='1' for i in alarms)
assert all(i['alarm']==i['poRestarcie'] for i in r)
quotes=json.loads(Path('rc34/cytaty.json').read_text())
for k in ['Lekki','Umiarkowany','Silny']:
 for field in ['reply','brief']:
  q=quotes[k][field]
  assert q.index('zgłoszony ból')<q.index('Interwały')
watch=records('rc35/zegarek.log')
assert {i['mode']:len(i['events']) for i in watch}==dict(kontrola=1,alarm=0,poEksporcie=1,kolano=1,uraz=0)
assert all(i['first']==0 for i in watch if i['mode'] in ['alarm','uraz'])
print('XXXIV 500/500, alarm 200, eksport 0/2, trzy poziomy bólu z ostrzeżeniem w próbkach')
r=data('rc35/pelne.csv')
assert len(r)==len(set(i['cel'] for i in r))==500
assert all(i[k]=='403' for i in r for k in ['old','before','sub','back'])
assert all(i['stale']=='409' and i['active']==i['calendar']=='-' for i in r)
for i in r:
 assert i['sun']==i['past']==('-' if int(i['i'])%10==0 else '9000')
 for d in [0,7,14,20]:assert i['read'+str(d)]==i['write'+str(d)]==('403' if d and int(i['i'])%10==0 else '200')
 assert i['alarm']==('112' if int(i['i'])%10==1 else '-')
cases=records('rc35/konflikt.log')
assert len(cases)==4
for c in cases:
 if c['variant']=='tenSam':assert c['stale']==409
 else:assert c['after']['active']==c['restart']['active']==[]
print('XXXV 500 odmów 409, 0 samoczynnych powrotów, 450 wpisów zastępcy w historii')
