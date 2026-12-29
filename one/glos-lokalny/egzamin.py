"""Syntetyczna próba akustyczna. Do silnika nie trafiają wzorce ani gramatyka."""
import ctypes as c, csv, sys, time, random, re, statistics, json, os
import espeakng_loader as e
import numpy as np
from scipy.signal import resample_poly
import psutil
from rozpoznaj import Polski
s=e.load_library()
rate=s.espeak_Initialize(2,0,e.get_data_path().encode(),0)
assert rate>0 and s.espeak_SetVoiceByName(b'pl')==0
chunks=[]
@c.CFUNCTYPE(c.c_int,c.c_void_p,c.c_int,c.c_void_p)
def callback(ptr,n,_):
    if ptr and n: chunks.append(c.string_at(ptr,n*2))
    return 0
s.espeak_SetSynthCallback(callback)
rng=np.random.default_rng(763)
def audio(text,speed,noisy):
    chunks.clear()
    s.espeak_SetParameter(1,speed,0)
    b=text.encode()
    assert s.espeak_Synth(b,len(b)+1,0,1,0,1,None,None)==0
    x=resample_poly(np.frombuffer(b''.join(chunks),dtype='<i2').astype(float),16000,rate)
    if noisy:x+=rng.normal(0,np.sqrt(np.mean(x*x))/10**(12/20),len(x))
    return np.clip(x,-32768,32767).astype('<i2').tobytes()+bytes(38400)

templates=[
 ('plan','Zaplanuj trening na {} minut','zaplanuj'),
 ('tempo','Jakie tempo na {} kilometrów','tempo'),
 ('puls','Tętno wzrosło o {} uderzeń','tętno'),
 ('przerwa','Przerwa powinna trwać {} sekund','przerw'),
 ('wynik','Pokaż wynik na {} kilometrów','wynik'),
 ('seria','Chcę wykonać {} powtórzeń','powtór'),
 ('czas','Bieg trwał {} minut','trwał'),
 ('oddech','Zróbmy {} spokojnych oddechów','oddech'),
 ('rower','Rower przez {} minut','rower'),
 ('spacer','Dzisiaj spacer przez {} minut','spacer')]
nums='pięć sześć siedem osiem dziewięć dziesięć jedenaście dwanaście piętnaście dwadzieścia trzydzieści czterdzieści'.split()
def dist(a,b):
    v=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        u=[i]
        for j,y in enumerate(b,1):u.append(min(u[-1]+1,v[j]+1,v[j-1]+int(x!=y)))
        v=u
    return v[-1]

def bench():
    proc=psutil.Process()
    t=time.perf_counter()
    model=Polski(sys.argv[1])
    print('model_ms',round((time.perf_counter()-t)*1000),flush=True)
    t0=time.perf_counter()
    with open('audio.csv','w',encoding='utf-8-sig',newline='') as f:
        out=csv.writer(f,delimiter=';')
        out.writerow('nr warunek wzorzec wynik słowa edycje liczba intencja ms_audio ms_obliczeń ms_fragment RSS_MiB auto'.split())
        for i in range(125):
            group=['czysto','szybko','szum'][((i//12)+i%12)%3] if i<120 else 'cisza'
            kind,temp,_=templates[(i//12)%10]
            n=nums[i%12]
            text=temp.format(n).lower() if i<120 else ''
            raw=audio(text,225 if group=='szybko' else 150,group=='szum') if text else bytes(64000)
            begin=time.perf_counter()
            model.start()
            first=''
            for j in range(0,len(raw),3200):
                res=model.accept(raw[j:j+3200])
                if res['text'] and not first:first=j//32+100
                if res['final']:break
            auto=res['final']
            if not auto:res=model.end()
            ms=round((time.perf_counter()-begin)*1000,1)
            got=res['text'].lower()
            a=text.split();b=got.split()
            intents=[key for key,_,stem in templates if stem in got]
            out.writerow([i,group,text,got,len(a),dist(a,b),int([w for w in b if w in nums]==[n]) if text else '',int(intents==[kind]) if text else '',len(raw)//32,ms,first,round(proc.memory_info().rss/1048576,1),int(auto)])
            f.flush()
            if i%10==0:print(i,round(time.perf_counter()-t0,1),flush=True)
if __name__=='__main__':bench()
