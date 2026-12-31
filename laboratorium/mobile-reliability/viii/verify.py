from pathlib import Path
import json
def rows(name,count):
    path=Path('logs')/name
    data=[json.loads(line if path.suffix=='.jsonl' else line[4:]) for line in path.read_text().splitlines() if line.startswith(('OBS ','{'))]
    assert len(data)==count,(name,len(data))
    return {r['id']:r for r in data}
health=rows('qa-health.jsonl',126)
reviews=rows('review.log',50)
for phase in ('create','send','flight','ack','lost','restart','late'):
    g=[x for k,x in health.items() if k.endswith('/'+phase) and x.get('policy')=='blokada']
    assert len(g)==10 and all(x['active']==x['id'].split('/')[0] for x in g)
    print(phase,'lokalne, u pośrednika, potwierdzone',sum(len(x['local']) for x in g),sum(len(x['remote']) for x in g),sum(x['count'] for x in g))
for k,x in reviews.items():
    assert x['held'] and len(x['warnings'])==len(x['remote']),k
    if k.endswith('/create'):
        r=x['retry']
        assert [r['active'],r['bad'],r['valid']]==[409,409,200] and not r['before'] and len(r['final'])==1
sync=rows('qa-sync.jsonl',33)
for name in 'distance hour zone move both remove bothDelete'.split():
    f=sync[name]['end']
    print(name,[r['metry'] for r in f['local']],f['remote'],f['count'],bool(f['error']))
    assert not f['count'] and f['error']
for k,v in rows('qa-stale.jsonl',3).items():
    assert v['stable']==0
    print(k,'pierwsze zero',next(w['minutes'] for w in v['timeline'] if not w['confirmed']))
for a in rows('correct.log',5).values():
    assert a['fixed']==a['after'] and a['after']['meters']==[3041] and a['retry']==200
for a in rows('bounds.log',20).values():
    assert a['month']==5000 and a['week'][0]['metry']==5000 and a['records'][0][1]==1
    print(a['label'],'ostrzeżenie',bool(a['notes']),'kadencja',a['cad'] and round(a['cad']['srednia']))
for k,x in rows('db578595-life.log',8).items():
    if k=='L42':assert x['expected']==x['actual'] and x['unique']==38
    elif k in ('N2','N7'):assert x['before'][0]==0 and x['after']==[2,2]
for name,n in [('inbound',19),('db578595-sync',24),('db578595-legacy',6),('db578595-fit',15),('extended',6),('db578595-extra',7)]:
    assert len(rows(name+'.log',n))==n
