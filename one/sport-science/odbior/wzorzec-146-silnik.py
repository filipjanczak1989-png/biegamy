# Niezależny wzorzec do odbioru silnika One 1.4.6. Python 3, tylko biblioteka standardowa, ułamki dokładne (fractions), kalendarz z datetime.
#   python3 -I wzorzec-146-silnik.py > /tmp/wzorzec.json      dane wejściowe i oczekiwania w jednym pliku; ziarno stałe, dane zmyślone.
# Reguły przepisane z dokumentów One (DECYZJE-SPORTOWE.md, KONTRAKT-REALIZACJA.md, METODOLOGIA-FORMY.md), a nie z kodu.
import json, random, datetime as D
from fractions import Fraction as F
R=random.Random(146)
w={}
# 1. Progi 70 i 130: porównanie dokładne, próg włączny. znak: położenie wobec 70, 100 i 130.
def znak(a,b): return (a>b)-(a<b)
def prog(jest,mialo):
    p=F(100*jest,mialo)
    return {'jest':jest,'mialo':mialo,'znaki':[znak(p,70),znak(p,100),znak(p,130)],'klasa':'częściowo' if p<=70 else 'ponad plan' if p>=130 else 'wykonany','p':float(p)}
plany=[1000,3000,5000,6000,7777,8000,10000,12000,12345,15000,18000,21097,30000,42195]+[R.randrange(1000,60000) for _ in range(86)]
w['progi']=[prog(max(1,P*g//100+k),P) for P in plany for g in (70,100,130) for k in range(-6,7)]
w['progiCzas']=[prog(max(1,P*g//100+k),P) for P in (600,1200,1800,2400,3600,5400,7201) for g in (70,100,130) for k in range(-3,4)]
# 2. Monotonia: średnia dzienna ponad 2 odchylenia (populacyjne) = próg przekroczony. Bez pierwiastka: średnia² > 4 · wariancja.
def mono(t):
    sr=F(sum(t),7);var=sum((x-sr)**2 for x in t)/7
    return {'dni':t,'ponad':sr>0 and sr*sr>4*var,'m2':float(sr*sr/var) if var else None}
tyg=[[R.randrange(0,130) for _ in range(7)] for _ in range(3000)]
for _ in range(20000):
    b=R.randrange(30,90);tyg.append([max(0,b+R.randrange(-60,61)) for _ in range(7)])
tyg=[mono(t) for t in tyg]+[mono([0]*7),mono([50]*7),mono([1]+[0]*6)]
# wszystkie tygodnie, w których zapis z jednym miejscem po przecinku pokazuje 2,0, oraz próbka reszty
blisko=[t for t in tyg if t['m2'] and 1.95<=t['m2']**.5<2.05]
w['monotonia']=blisko+[t for t in tyg if t not in blisko][:2000] if len(blisko)<4000 else blisko
# 3. Tempo jednego biegu i zbioru: suma czasu przez sumę dystansu; ruch tylko gdy 0 < ruch ≤ czas.
def pol(x): return (2*x.numerator+x.denominator)//(2*x.denominator)   # połówka w górę
def bieg():
    m=R.randrange(800,43000);c=int(m*R.randrange(200,480)/1000);r=R.choice([None,None,0,c,c-R.randrange(1,max(2,c//5)),c+5])
    return {'grupa':'bieg','metry':m,'czas':c,**({'ruch':r} if r is not None else {})}
def ruch(b): return b.get('ruch') if b.get('ruch') and 0<b['ruch']<=b['czas'] else None
def zbior(n):
    l=[bieg() for _ in range(n)];r=[b for b in l if ruch(b)];S=lambda x,f:sum(f(b) for b in x)
    t=lambda s,m:pol(F(1000*s,m)) if m else None
    return {'biegi':l,'pojedyncze':[float(F(1000*(ruch(b) or b['czas']),b['metry'])) for b in l],'calkowite':t(S(l,lambda b:b['czas']),S(l,lambda b:b['metry'])),
      'wRuchu':t(S(r,ruch),S(r,lambda b:b['metry'])),'metry':S(l,lambda b:b['metry']),
      'spokojne':(None if n<3 else {'podstawa':'ruch','tempo':t(S(r,ruch),S(r,lambda b:b['metry']))} if len(r)>=3 else {'podstawa':'calosc','tempo':t(S(l,lambda b:b['czas']),S(l,lambda b:b['metry']))})}
w['tempo']=[zbior(R.randrange(1,9)) for _ in range(800)]
# 4. Dystanse: pełny dystans w całych metrach albo do 2% dłuższy.
DYS=[('100',100),('400',400),('1000 m',1000),('5 km',5000),('10 km',10000),('15 km',15000),('półmaraton',F(210975,10)),('30 km',30000),('maraton',42195),('50 km',50000)]
w['dystanse']=[{'nazwa':n,'nominalny':float(m),'metry':x,'jest':(int(m)<=x<=m*F(102,100))} for n,m in DYS for x in {int(m)-3,int(m)-1,int(m),int(m)+1,int(m*F(102,100))-1,int(m*F(102,100)),int(m*F(102,100))+1,int(m*F(102,100))+2}]
# 5. Rekordy: życiowy, roku i sezonu (od 1 listopada) dla każdej klasy źródła. Remis: wcześniejszy dzień.
KL={'zawody':'zawody','wpisany':'zawody','trening':'trening','odcinek':'trening','bieżnia':'bieżnia','world':'world'}
def sez(d): return (d.year,d.year+1) if d.month>=11 else (d.year-1,d.year)
def rek():
    dzis=D.date(2026,12,30) if R.random()<.5 else D.date(2026,R.randrange(1,13),R.randrange(1,28));l=[]
    for i in range(R.randrange(1,25)):
        n,m=R.choice([x for x in DYS if x[0] in ('5 km','10 km','półmaraton','maraton')]);d=dzis-D.timedelta(days=R.randrange(0,900))
        met=int(m)+R.choice([-3,0,0,10,int(m*2//100),int(m*2//100)+5]);l.append({'id':i,'metry':met,'setne':int(m)*R.randrange(20,24)+R.randrange(100),'dzien':d.isoformat(),'zrodlo':R.choice(list(KL))})
        if R.random()<.15: l.append({**l[-1],'id':100+i,'dzien':(d-D.timedelta(days=R.randrange(1,200))).isoformat()})
    ocz={}
    for n,m in DYS:
        for k in ('zawody','trening','bieżnia','world'):
            x=sorted([z for z in l if int(m)<=z['metry']<=m*F(102,100) and KL[z['zrodlo']]==k],key=lambda z:(z['setne'],z['dzien']))
            if not x: continue
            f=lambda c:next(([z['setne'],z['dzien']] for z in x if c(D.date.fromisoformat(z['dzien']))),None)
            ocz.setdefault(n,{})[k]={'zyciowy':[x[0]['setne'],x[0]['dzien']],'rok':f(lambda d:d.year==dzis.year),'sezon':f(lambda d:sez(d)==sez(dzis)),'ile':len(x)}
    return {'dzis':dzis.isoformat(),'wyniki':l,'ocz':ocz}
w['rekordy']=[rek() for _ in range(600)]
# 6. Odcinki: suma dystansu i czasu; po ostatnim powtórzeniu nie ma przerwy.
def jed():
    l=[];m=s=0
    for _ in range(R.randrange(1,6)):
        n=R.choice([1,1,3,5,8,10]);o={'rodzaj':R.choice(['Rozgrzewka','Bieg','Interwał','Schłodzenie']),'powtorzenia':n,'przerwa':0,'tempo':None}
        if R.random()<.5: o['metry']=R.choice([200,400,800,1000,2000]);m+=o['metry']*n
        else: o['sekundy']=R.choice([30,60,180,600]);s+=o['sekundy']*n
        if n>1:
            k=R.choice(['m','t','p','0']);x=R.choice([60,90,200])
            if k=='m': o['przerwa']=x;m+=x*(n-1)
            elif k=='t': o['truchtSek']=x;s+=x*(n-1)
            elif k=='p': o['postojSek']=x;s+=x*(n-1)
        l.append(o)
    return {'odcinki':l,'metry':m or None,'sekundy':s or None}
w['odcinki']=[jed() for _ in range(800)]
# 7. Okresy kalendarzowe: każdy dzień 2023–2028.
def okr(d):
    p=d-D.timedelta(days=d.isocalendar()[2]-1);k=(d.replace(day=28)+D.timedelta(days=4)).replace(day=1)-D.timedelta(days=1);a,b=sez(d)
    return {'d':d.isoformat(),'tydzien':[p.isoformat(),(p+D.timedelta(days=6)).isoformat()],'miesiac':[d.replace(day=1).isoformat(),k.isoformat()],'rok':[f'{d.year}-01-01',f'{d.year}-12-31'],'sezon':f'{a}/{b}'}
w['okresy']=[okr(D.date(2023,1,1)+D.timedelta(days=i)) for i in range((D.date(2029,1,1)-D.date(2023,1,1)).days)]
print(json.dumps(w,ensure_ascii=False))
