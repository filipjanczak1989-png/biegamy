import re,json,math,statistics
from pathlib import Path
out=Path('results')
def read(name):return list(map(json.loads,(out/(name+'.jsonl')).read_text().splitlines()))
def tokens(s):
    s=re.sub(r'\bsto siedemdziesiąt cztery\b','174',s.lower())
    s=re.sub(r'\bsto czterdzieści\b','140',s)
    words='zero jeden dwa trzy cztery pięć sześć siedem osiem dziewięć dziesięć jedenaście dwanaście trzynaście czternaście piętnaście'.split()
    d={w:str(i) for i,w in enumerate(words)}
    d.update(pięciu='5',trzydzieści='30',osiemset='800',dziewięćdziesiąt='90',czterdzieści='40',sto='100',siedemdziesiąt='70',kilometrów='km',kilometry='km',kilometr='km',metrów='m',minuty='min',minut='min',sekund='s')
    return [d.get(w,w) for w in re.findall(r'[^\W\d_]+|\d+',s)]
def edit(a,b):
    v=list(range(len(b)+1))
    for i,x in enumerate(a):
        u=[i+1]
        for j,y in enumerate(b):u.append(min(u[-1]+1,v[j+1]+1,v[j]+(x!=y)))
        v=u
    return v[-1]
def numbers(a):return [x for x in a if x.isdigit()]
def score(m):
    init,*rows=read(m)
    samples=rows[:60]
    reboot=read(m+'-restart')[1:]
    assert len(rows)==66 and len(reboot)==4 and len(set(x['name'] for x in rows))==66
    scores={}
    for mode in ['normal','fast','noise','all']:
        pairs=[(tokens(x['text']),tokens(x['heard']),x['category']) for x in samples if mode in ('all',x['mode'])]
        scores[mode]=dict(wer=round(100*sum(edit(a,b) for a,b,_ in pairs)/sum(len(a) for a,b,_ in pairs),2),
            exact=sum(a==b for a,b,_ in pairs),
            numeric=sum(numbers(a)==numbers(b) for a,b,_ in pairs if numbers(a)),
            distance=sum(numbers(a)==numbers(b) and ' '.join(a[-2:]) in [' '.join(b[i:i+2]) for i in range(len(b))] for a,b,k in pairs if k=='dystans'),
            pace=sum(numbers(a)==numbers(b) and 'min' in b and ('s' not in a or 's' in b) for a,b,k in pairs if k=='tempo'),
            cadence=sum(numbers(b)==['174'] for a,b,_ in pairs if '174' in a),
            neg=sum(b[:1]==['nie'] for a,b,k in pairs if k=='negacja'),
            falseNeg=sum('nie' in b for a,b,k in pairs if k!='negacja'))
    ms=sorted(x['ms'] for x in samples)
    cpu=sum(x['cpu'] for x in samples)
    seconds=sum(x['seconds'] for x in samples)
    return dict(**init,**scores,p50=round(statistics.median(ms),1),p95=ms[56],rssMiB=round(max(x['rss'] for x in rows)/1024,1),
        cpuSec=round(cpu/1000,2),cpuPercent=round(cpu*100/sum(ms)),rtf=round(sum(ms)/1000/seconds,3),audio=round(seconds,2),
        restart=sum(x['name']==y['name'] and x['heard']==y['heard'] for x,y in zip(reboot,samples)),
        probes={x['name']:x['heard'] for x in rows[60:]})
print(json.dumps([score(m) for m in ['vosk','one','ks','para','co']],ensure_ascii=False,indent=2))
