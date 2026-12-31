"""Brak prób jest błędem laboratorium. Kod 1 oznacza obserwację blokującą."""
import json
from pathlib import Path
from collections import Counter

def read(name,n,key='id'):
    data=[json.loads(line) for line in Path('logs',name+'.jsonl').read_text().splitlines()]
    assert len(data)==n and len({r[key] for r in data})==n,name
    return {r[key]:r for r in data}

blocked=[]
def check(ok,label):
    print('PASS' if ok else 'BLOCK',label)
    if not ok:blocked.append(label)

read('rcbase-health',16)
read('int-health',2)
for k in ['one','rcbase']:read(k+'-health-injury',1)
h=read('one-health',126)
r=read('one-health-retry',2)
check(all(len(x['remote'])==1 and not x.get('active') for x in r.values()),'Retry after resolution')
for stage in 'create send flight ack lost restart late'.split():
    rows=[v for k,v in h.items() if k.endswith('/'+stage)]
    locks=[x for x in rows if x.get('policy')=='blokada']
    assert len(locks)==10 and len(rows)==16
    assert all(x.get('active','clear')==x['id'].split('/')[0] for x in rows)
    check(not any(x['remote'] for x in locks),stage+' active block with live external plan '+str(sum(bool(x['remote']) for x in locks))+'/10 (manual review of prior exports required)')
    check(all(len(x['remote'])==1 for x in rows if not x.get('policy')),stage+' control')
for k in ['before','int','one']:
    s=read(k+'-sync',33)
    print(k,'confirmed after conflict',[(a,s[a]['end']['count']) for a in ('distance','hour','move','zone','remove','both','bothDelete')])
    legacy=read(k+'-legacy',11)
    check(all(v['final']==[v['foreign']] if 'final'in v else v['before']==[0,True,0] and v['after']==[2,2,2] for v in legacy.values()),k+' S01-11')
    if k=='before':continue
    for a in ('distance','hour','move','zone','remove','both','bothDelete'):
        v=s[a]['end']
        check(not v['count'] and v['error'] and (not v['remote'] if a in ('remove','bothDelete') else len(v['remote'])==1),k+' '+a)
    check(s['both']['end']['local'][0]['metry']==6000 and s['both']['end']['remote'][0][-1]=='- Bieg 19km',k+' simultaneous edit')
    check(all(s[a]['before'][0]==0 and s[a]['after']==[2,2] for a in ['N2','N7']),k+' no phantom ACK')
    for key,v in read(k+'-stale',3).items():
        check(not v['timeline'][-1]['confirmed'],k+' missing after 14 reads/ticks '+key)
for k in ['stock','latest','joint']:
    rows=read(k+'-final',17,'case')|read(k+'-ui',1,'case')
    assert all('error' not in x for x in rows.values())
    assert rows['positive']['calls']==1 and rows['positive']['x']['spoken']==1
    for a,v in rows.items():
        if a=='positive':continue
        x=v['x'] or {}
        check(not any([v['calls'],v['peak'],v['booked'],v['hist'],v['memory'],v['next'],v['peerMic'],v['peerTTS'],x.get('mic'),x.get('spoken'),x.get('reply')]),k+' '+a)
s=json.loads(Path('logs/seasons.json').read_text())
assert len(s['expected'])==695 and len(s['audit'])==109
check(all(not x['wrong'] and x['n']==x['planned'] for x in s['audit']) and Counter((x['utc'],x['metry'],x['czas'],x['ruch'],x['dzien']) for x in s['expected'])==Counter((x['utc'],x['metry'],x['czas'],x['ruch'],x['dzien']) for x in s['actual']),'730 days')
raise SystemExit(int(bool(blocked)))
