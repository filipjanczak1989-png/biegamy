"""Symulacja brutto zużycia, przed podatkami. Dane tylko z lokalnego pomiaru."""
from pathlib import Path
import math,csv,sys,json
d=Path(sys.argv[1])
m=json.loads((d/'model.jsonl').read_text().splitlines()[-1])
fx=4.1433
for nazwa,rozmiar in [('sredni','mean'),('p95','p95')]:
 i,o,znaki=m[rozmiar]
 with (d/('koszty-'+nazwa+'.csv')).open('w',encoding='utf-8-sig') as f:
  w=csv.writer(f,delimiter=';')
  w.writerow(['osoby','pytania/dzień','tury/miesiąc','pln serwery','pln pamięć','pln STT','pln TTS','pln LLM','pln razem głos API','pln/os głos API','pln/os głos lokalny i model API','pln/os lokalny głos i reguły'])
  for n in [10,100,1000,10000,100000]:
   for q in [5,20,50]:
    a=n*q*30
    serwer=12*math.ceil(a/500000)
    storage=5+max(0,2*a*4096/2**30-250)*.02
    stt=a*8/60*.017
    tts=a*znaki*16/1e6
    llm=a*((i+300)*.1+o*.5)/1e6
    podst=serwer+storage
    razem=podst+stt+tts+llm
    w.writerow([n,q,a]+[f'{x*fx:.4f}'.replace('.',',') for x in [serwer,storage,stt,tts,llm,razem,razem/n,(podst+llm)/n,podst/n]])
