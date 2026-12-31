#!/usr/bin/env python3
# Niezależny wzorzec sum: lata według doby miejsca i doby warszawskiej, akcje z limitem dnia, rekordy. Tylko biblioteka standardowa, własna baza stref (zoneinfo), bez kodu One.
# Uruchomienie: python3 -I odbior/dziesiec-lat-wzorzec.py plik.jsonl [część] [ile części]
import sys,json
from datetime import datetime,timezone
from zoneinfo import ZoneInfo
from calendar import monthrange
Z={};WA='Europe/Warsaw'
def dzien(ms,s):
    z=Z.get(s) or Z.setdefault(s,ZoneInfo(s))
    return datetime.fromtimestamp(ms//1000,timezone.utc).astimezone(z).strftime('%Y-%m-%d')
DYST=[(5000,5000),(10000,10000),(21097.5,21097),(42195,42195)]
def chwila_konca(r,m):
    # Ostatnia chwila miesiąca według zegara w Warszawie.
    return int(datetime(r,m,monthrange(r,m)[1],23,59,59,999000,tzinfo=ZoneInfo(WA)).timestamp()*1000)
MIES=[(r,m,chwila_konca(r,m)) for r in range(2027,2037) for m in range(1,13)]
def stan(wersje,t):
    s=None
    for typ,metry,czas,aktywny,zap in wersje:
        if zap<=t:s=(metry,czas,aktywny)
    return s if s and s[2] else None
por=roz=osob=0;przyk=[]
def spr(co,nr,a,b):
    global por,roz
    por+=1
    if a!=b:
        roz+=1
        if len(przyk)<8:przyk.append([co,nr,a,b])
k,n=(int(sys.argv[2]),int(sys.argv[3])) if len(sys.argv)>3 else (0,1)
for i,linia in enumerate(open(sys.argv[1])):
    if i%n!=k:continue
    o=json.loads(linia);osob+=1;miejsce={};wawa={};naj={};akcja={};akcjaPo={}
    for id_,utc,strefa,zrodlo,wersje in o['wpisy']:
        dm,dw=dzien(utc,strefa),dzien(utc,WA)
        kon=stan(wersje,10**15)
        if kon:
            miejsce[dm[:4]]=miejsce.get(dm[:4],0)+kon[0];wawa[dw[:4]]=wawa.get(dw[:4],0)+kon[0]
            for nom,m in DYST:
                if kon[0]>=m and kon[0]<=nom*1.02:
                    if nom not in naj or (kon[1],dm)<naj[nom]:naj[nom]=(kon[1],dm)
            akcjaPo[dw]=akcjaPo.get(dw,0)+kon[0]
        r,m=int(dw[:4]),int(dw[5:7])
        if 2027<=r<=2036:
            s=stan(wersje,MIES[(r-2027)*12+m-1][2])
            if s:akcja[dw]=akcja.get(dw,0)+s[0]
    spr('lata',o['nr'],[[miejsce.get(str(r),0),wawa.get(str(r),0)] for r in range(2027,2037)],o['lata'])
    def mies(d):
        w={}
        for dz,x in d.items():w[dz[:7]]=w.get(dz[:7],0)+min(x,100000)
        return [w.get('%d-%02d'%(r,m),0) for r,m,_ in MIES]
    a,b=mies(akcja),mies(akcjaPo)
    for j,(x,y) in enumerate(o['akcje']):spr('akcja',[o['nr'],j],a[j],x);spr('akcja po',[o['nr'],j],b[j],y)
    for nom,_ in DYST:
        x=o['rekordy'].get(str(nom));spr('rekord',[o['nr'],nom],list(naj[nom]) if nom in naj else None,[x['setne']//100,x['dzien']] if x else None)
print(json.dumps({'osob':osob,'porownan':por,'roznic':roz,'przyklady':przyk},ensure_ascii=False))
sys.exit(1 if roz else 0)
