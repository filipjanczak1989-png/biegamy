"""Analiza wyłącznie JPEG z sesji kontrolowanej karty. Nie odczytuje historii, profilu ani obrazu pulpitu."""
import sys,json,subprocess as sp,statistics
from pathlib import Path
from collections import Counter
d=Path(sys.argv[1])
rows=[json.loads(l) for l in (d/'events.jsonl').read_text(encoding='UTF-8').splitlines()]
frames={a[2]:a[3] for a in rows if a[1]=='frame'}
js=[a[1:] for a in rows if isinstance(a[1],int)]
print('Zdarzenia',Counter(x[1] for x in js),Counter(x[1] for x in rows if isinstance(x[1],str)))
print('API',Counter((r[2],r[3],str(r[6:]) if r[2] in ('obserwuj','kontekst') else '') for r in js if r[1]=='api').most_common(18))
print('sygnaly',[(x[0],x[1:]) for x in js if x[1]=='cover' or (x[1]=='api' and x[2]=='obserwuj')][:12])
mem=[x[2] for x in rows if x[1]=='ramMiB']
if mem:print('RAM MiB',min(mem),max(mem))
if not frames:sys.exit('brak klatek')
# Rozmiar stały do ustalenia udziału ciemnych pikseli również na zmienionym ekranie.
p=sp.Popen(['ffmpeg','-hide_banner','-loglevel','error','-threads','1','-filter_threads','1','-i',str(d/'%06d.jpg'),'-vf','scale=160:80,format=gray','-f','rawvideo','-'],stdout=sp.PIPE)
dark=[];blank=[];metrics=[]
for i in range(len(frames)):
    raw=p.stdout.read(160*80)
    if len(raw)!=160*80:raise ValueError('brak klatki')
    # Odróżnij czerń całej klatki od pustego panelu z pozostawioną belką.
    middle=raw[15*160:70*160]
    lit=sum(c>32 for c in raw)
    content=sum(c>40 for c in middle)
    if lit<=len(raw)*.01:dark.append(i)
    if content<=len(middle)*.005:blank.append(i)
    metrics.append([i,frames[i],lit,content])
if p.wait()!=0:raise ValueError('ffmpeg')
(d/'pomiar.json').write_text(json.dumps(metrics))
print('Klatki, czas, czarne, bez tresci',len(frames),round(max(frames.values())-min(frames.values()),2),len(dark),len(blank))
print('Najciemniejsze',sorted(metrics,key=lambda m:m[3])[:5])
print('bez tresci',blank[:22])
for i in blank[:3]:
    at=1000*frames[i]
    print('przed',i,[(int(x[0]-at),*x[1:]) for x in js if at-600<x[0]<=at+100][-7:])
