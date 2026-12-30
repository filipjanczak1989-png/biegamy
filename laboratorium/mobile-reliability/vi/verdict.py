import json,sys
from pathlib import Path
def data(key,n,obs=False):
    items=[json.loads(line[4:] if obs else line) for line in Path('logs/'+key).read_text().splitlines() if line.startswith('OBS ' if obs else '{')]
    assert len(items)==n,(key,len(items),n)
    return items
fail=[]
def check(key,ok):
    print(key,'PASS' if ok else 'REVIEW')
    if not ok:fail.append(key)
for mode in ['iii','iv']:
    for group,n in [('multi',16),('isolate',6),('delete',1)]:
        for x in data(group+'-'+mode+'.jsonl',n):
            if 'error' in x:
                assert x['case']=='window'
                x=data('window-'+mode+'.jsonl',1)[0]
            key=mode+' '+group+' '+x['case']
            if x['case']=='positive':
                assert x['calls']==1 and x['hist'] and x['peak'] and x['next'] and x['x']['spoken']
                continue
            check(key,x['calls']==0 and not x['hist'] and x['next'] is False and x['peak']==[] and x['booked']==0 and not x['peerMic'] and not x['peerTTS'] and (not x['x'] or not x['x']['mic'] and not x['x']['spoken']))
    for name,n in [('alive',18),('typed',9),('extra',4),('combos',14)]:
        rows=data(mode+'-'+name+'.jsonl',n)
        for x in rows:
            if 'case' in x:check(mode+' '+name+' '+x['case']+' '+x.get('mode',''),x['ok'] is True)
for x in data('direct.jsonl',3):check('direct '+x['case'],x['ok'])
for x in data('sync.log',11,True):
    k=x['id'];a=x['end'];l=a['local'];r=a['remote']
    if 'cancel' in k.lower():ok=not l and not r and not a['count'] and not a['error']
    else:
        ok=len(l)==len(r)==a['count']==1 and r[0][1]==l[0]['dzien']+'T00:00:00' and r[0][2] is None and r[0][3]=='- Bieg '+str(l[0]['metry']//1000)+'km'
        if k in ['both','bothDelete']:ok=bool(a['error'] or x['pending']['error'])
    check('calendar '+k,ok)
for x in data('fit.log',20,True):
    assert x['points']==[None,38]
    assert x['month']==5000 and x['meters']==[5000] and x['week'][0]['metry']==5000
    check('FIT '+x['label'],x['label'] not in ['cad494','cad496','cad498','cad506','cad508','gps0','gps0.001','gps1.99','gps2','gps2.01'] or bool(x['notes']) or not x['records'][0][1])
y=data('year.log',54)
assert y[-1]['actual']==365 and y[-1]['meters']==1892355 and not any(x['missing'] or x['wrong'] or x['duplicate'] for x in y)
print('Year PASS')
print('REVIEW',len(fail))
sys.exit(int(bool(fail)))
