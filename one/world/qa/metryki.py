"""Podsumowanie surowych szeregów z dluga.py lub ogony.py. Wszystkie czasy w ms."""
import math, statistics as st, json, sys
from pathlib import Path


def percentyl(x, p):
    return sorted(x)[math.ceil(len(x)*p)-1]


def stat(x):
    return dict(mediana=st.median(x), p95=percentyl(x,.95), p99=percentyl(x,.99), max=max(x))


def klatki(x):
    n=len(x)
    ogon=sorted(x,reverse=True)
    low=lambda p:1000/st.mean(ogon[:math.ceil(n*p)])
    return dict(n=n, medianaFPS=1000/st.median(x), low1=low(.01), low01=low(.001),
                ms=stat(x), zaciecia={str(t):sum(k>t for k in x) for t in (50,100,250,500)})


def sprzet(pr):
    return {k:stat([x[k] for x in pr]) for k in ('wywolania','trojkaty','geometries','textures','programy')}


def sesja(f):
    r=[json.loads(l) for l in f.read_text().splitlines()]
    wszystkie=[k for w in r for k in w['klatki']]
    bramy=[a[0]/1000 for a,b in zip(wszystkie[1:],wszystkie) if a[2]!=b[2]]
    return dict(sekundy=r[-1]['t'],metry=r[-1]['m'],**klatki([a/1000 for a,_,_ in wszystkie]),
                kompilacje=sum(k[1] for k in wszystkie),bramy=bramy,
                MB=stat([x['pamiec']/1e6 for x in r]),**sprzet([x['scena'] for x in r]),
                bufor=sorted(set((x['scena']['szerokosc'],x['scena']['wysokosc']) for x in r)),
                poziomy=sorted(set(x['scena'].get('poziom',0) for x in r)),
                budowa=r[-1]['scena'].get('budowa'))


def profil(f):
    d=json.loads(f.read_text())
    r=d['wyniki']
    for w in r:
        w['gc']=sum(max(0,min(w['koniec'],t+czas)-max(w['koniec']-w['dt'],t)) for _,t,czas in d['gc'])
    zdarzenia={}
    for k in ('brama','ladowanie','zmiana','kompilacje','gc'):
        lista=[w for w in r if w[k]>0]
        if lista:zdarzenia[k]=dict(ile=len(lista),koszt=stat([w[k] for w in lista]),klatka=stat([w['dt'] for w in lista]))
    return dict(**klatki([w['dt'] for w in r[1:]]),start=d['startMs'],**sprzet(r),MB=stat([w['heap']/1e6 for w in r]),
                bufor=[r[0]['szerokosc'],r[0]['wysokosc']],budowa=r[-1].get('budowa'),
                cpu={k:stat([w['cpu'][k] for w in r]) for k in r[0].get('cpu',{})},zdarzenia=zdarzenia,
                zasoby=d['zasoby'],gc=len(d['gc']),shaderMs=sum(w['ms'] for w in r),
                najwolniejsze=[{k:w[k] for k in ('i','j','dt','gc','brama','kompilacje','zmiana','wywolania')} for w in sorted(r[1:],key=lambda w:-w['dt'])[:10]])


if __name__=='__main__':
    print(json.dumps({Path(f).stem:(sesja if f.endswith('.jsonl') else profil)(Path(f)) for f in sys.argv[1:]},indent=2))
