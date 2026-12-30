from interpret import normalize,review
from pathlib import Path
import math,statistics,json,re,sys
D=Path('results')
refs=json.loads((D/'labels.json').read_text())
def rows(key):return list(map(json.loads,(D/(key+'.jsonl')).read_text().splitlines()))
def words(s):return re.findall(r'[^\W\d_]+|\d+',normalize(s))
def distance(a,b):
    v=list(range(len(b)+1))
    for i,x in enumerate(a):
        u=[i+1]
        for j,y in enumerate(b):u.append(min(u[-1]+1,v[j+1]+1,v[j]+(x!=y)))
        v=u
    return v[-1]
def summarize(r):
    n=len(r)
    ok=sum(x['candidate']==x['target'] for x in r)
    unknown=sum(x['candidate'] is None for x in r)
    return dict(n=n,ok=ok,wrong=n-ok-unknown,unknown=unknown,
        wer=round(100*sum(distance(words(x['text']),words(x['heard'])) for x in r)/sum(len(words(x['text'])) for x in r),2),
        exact=sum(words(x['text'])==words(x['heard']) for x in r),
        negations=sum(x['target'].startswith('no_') for x in r),
        negLost=sum(x['target'].startswith('no_') and 'nie' not in words(x['heard']) for x in r),
        negAdded=sum(not x['target'].startswith('no_') and 'nie' in words(x['heard']) for x in r),
        flips=sum(x['candidate'] in (x['target'][3:] if x['target'].startswith('no_') else 'no_'+x['target'],) for x in r))
all_scores={}
names=dict(ks='Parakeet INT8',pad='Parakeet + cisza',one='Vosk One',co='Cohere Nano',tiny='Whisper Tiny',tiny12='Tiny 12 tok./s')
def score(name):
    meta,*runs=rows(name)
    assert len(refs)==len(runs)==216
    assert meta['model']=={'pad':'ks','tiny12':'tiny'}.get(name,name)
    combined=[]
    for ref,run in zip(refs,runs):
        assert ref['id']==run['id']
        a=review(run['heard'])
        assert a['action'] is None
        combined.append(dict(**{k:v for k,v in ref.items() if k!='sha'},heard=run['heard'],candidate=a['candidate']))
    s={'all':summarize(combined)}
    for k in ['voice','condition','group']:
        for v in sorted(set(r[k] for r in combined)):
            s[v]=summarize([r for r in combined if r[k]==v])
    for g in ['stop','pain','fever','no_stop','no_pain','no_fever']:
        s['ref_'+g]=summarize([r for r in combined if r['target']==g])
    ms=sorted(x['ms'] for x in runs)
    s['performance']=dict(load=round(meta['load'],2),rss=round(max(x['rss'] for x in [meta]+runs)/1024,1),
        p50=round(statistics.median(ms)),p95=round(ms[math.ceil(.95*len(ms))-1]),cpu=round(sum(x['cpu'] for x in runs)/1000,1))
    return s
if __name__=='__main__':
    for k in sys.argv[1:] or names:
        s=all_scores[k]=score(k)
        print(k,s['all'],s['performance'])
    if len(all_scores)<len(names):sys.exit()
    (D/'scores.json').write_text(json.dumps(all_scores,indent=2,ensure_ascii=False)+'\n')
    out=['# RC XVI · rozpoznawanie i interpretacja','']
    def table(headers,body):
        out.extend(['| '+' | '.join(map(str,row))+' |' for row in [headers,['---']*len(headers),*body]])
        out.append('')
    table(['Wariant','WER %','Frazy zgodne','Trafne propozycje','Błędne propozycje','Do wyjaśnienia','Utracone nie /54','Dodane nie /162','Odwrócony sens /108'],
        [[names[k]]+[s['all'][f] for f in ('wer','exact','ok','wrong','unknown','negLost','negAdded','flips')] for k,s in all_scores.items()])
    out+=['## Wyniki według intencji','', 'Każda komórka podaje kolejno trafne propozycje, błędne propozycje i brak propozycji. W grupie zatrzymania oddzielono zakaz zatrzymania. Podobnie podzielono zgłoszenia i zaprzeczenia objawów.','']
    def cell(a):return '/'.join(str(a[f]) for f in ('ok','wrong','unknown'))
    table(['Grupa','N',*names.values()],[[label,all_scores['ks'][g]['n'],*[cell(s[g]) for s in all_scores.values()]] for g,label in zip(
        ['ref_stop','ref_no_stop','ref_pain','ref_no_pain','ref_fever','ref_no_fever','pace','distance','cadence'],
        ['Zatrzymaj','Nie zatrzymuj','Ból','Brak bólu','Gorączka','Brak gorączki','Tempo','Dystans','Kadencja'])])
    out+=['## Głos i warunki','', 'W każdej grupie 72 wypowiedzi. Obok liczby trafnych propozycji podano WER.','']
    table(['Grupa',*names.values()],[[g,*[str(s[g]['ok'])+' · '+str(s[g]['wer'])+'%' for s in all_scores.values()]] for g in ['piper','pl','pl+f3','clean','fast','noise']])
    out+=['## Zasoby procesu ASR','']
    table(['Wariant','Start s','RSS MiB','p50 ms','p95 ms','CPU s'],[[names[k],*s['performance'].values()] for k,s in all_scores.items()])
    out+=['Definicje miar, próby łącznego obciążenia i ograniczenia w [raporcie](README.md).','', 'ASTRA CLOUD III — POLISH VOICE • ROUND TWO']
    Path('METRYKI.md').write_text('\n'.join(out)+'\n')
