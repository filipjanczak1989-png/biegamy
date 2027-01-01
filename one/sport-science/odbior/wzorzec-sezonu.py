#!/usr/bin/env python3
# Niezależny wzorzec sezonu i pięciu lat. Sama biblioteka standardowa: datetime, calendar, statistics, fractions, zoneinfo. Bez kodu One.
# python3 -I odbior/wzorzec-sezonu.py plik.jsonl            porównanie, kod 0 tylko przy zgodności
# python3 -I odbior/wzorzec-sezonu.py plik.jsonl --sabotaz  każdy celowy błąd wzorca musi dać różnicę
import sys,json,calendar,statistics
from fractions import Fraction
from collections import defaultdict,Counter
from datetime import datetime,date,timedelta,timezone
from zoneinfo import ZoneInfo
from math import floor
WA=ZoneInfo('Europe/Warsaw');D=date.fromisoformat
WAGA={'Spokojny':1.5,'Długi':2.5,'Tempo':3.5,'Interwały':4.5,'Progresja':3.0,'Regeneracja':1.0}
BLEDY=['dzień w UTC','tydzień od niedzieli','rok ISO zamiast kalendarzowego','sezon od października','luty zawsze 28 dni','czas ruchu w miejsce całkowitego','tempo ze średniej temp','zgubiony jeden metr','rekord krótszy o metr','rekord: późniejszy przy remisie','plan: odwrócony ułamek','plan: razem z niezrobionymi','monotonia: odchylenie z próby','but: bez korekty','but: ostatni dzień bez archiwum','odznaki: próg o kilometr niższy','odznaki: dzień otwarcia','przewyższenie bez progu','kilometr: postój w tempie','kilometr: suma bez końcówki']
pol=lambda x:floor(x+Fraction(1,2)) # zaokrąglenie jak w przeglądarce: połówka w górę
def wzorzec(o,b=None):
    w={};dz=[];W=[]
    for utc,m,c,r,rodz in o['wpisy']:
        d=datetime.fromtimestamp(utc//1000,timezone.utc).astimezone(timezone.utc if b=='dzień w UTC' else WA).date();dz.append(d);W.append((d,utc,m,c,r,rodz))
    w['dni']=[str(d) for d in dz]
    def S(l):
        m=sum(x[2] for x in l)-(1 if b=='zgubiony jeden metr' and l else 0);r=sum(x[4] for x in l) if l and all(x[4] for x in l) else None
        c=sum((x[4] or x[3]) if b=='czas ruchu w miejsce całkowitego' else x[3] for x in l)
        t=None if not r else (statistics.fmean(1000*x[4]/x[2] for x in l) if b=='tempo ze średniej temp' else 1000*r/m)
        return [m,c,r,None if t is None else round(t,6),len(l)]
    rok=lambda d:d.isocalendar()[0] if b=='rok ISO zamiast kalendarzowego' else d.year
    w['lata']={str(y):S([x for x in W if rok(x[0])==y]) for y in range(2026,2032)}
    sez=lambda d:(lambda y:'%d/%d'%(y,y+1))(d.year if d.month>=(10 if b=='sezon od października' else 11) else d.year-1)
    g=defaultdict(list)
    for x in W:g[sez(x[0])].append(x)
    w['sezony']={k:S(v) for k,v in g.items()}
    pierwszy=min(dz)
    pon=lambda d:d-timedelta((d.isoweekday()%7) if b=='tydzień od niedzieli' else d.weekday())
    def gran(k,d):
        if k=='tydzien':return pon(d),pon(d)+timedelta(6)
        if k=='miesiac':return d.replace(day=1),d.replace(day=28 if b=='luty zawsze 28 dni' and d.month==2 else calendar.monthrange(d.year,d.month)[1])
        return date(d.year,1,1),date(d.year,12,31)
    for k,ile in (('tydzien',104),('miesiac',60),('rok',15)):
        l=[];d=date(2031,12,31)
        for _ in range(ile):
            a,z=gran(k,d)
            if z<pierwszy:break
            q=[x for x in W if a<=x[0]<=z];l.insert(0,[str(a),str(z),sum(x[2] for x in q),len(q),sum(x[4] or x[3] for x in q)]);d=a-timedelta(1)
        w[k]=l
    w['plan']=[]
    for dd,k,*_ in o['odp']['plan']:
        a,z=gran(k,D(dd));q=[p for p in o['plan'] if str(a)<=p['data']<=str(z)];j=[p for p in q if p['wykonanie']]
        pl=sum(p['plan'] for p in (q if b=='plan: razem z niezrobionymi' else j));wy=sum(p['wykonanie']['metry'] for p in j)
        pr=None if not pl else pol(Fraction(pl,wy)*1000 if b=='plan: odwrócony ułamek' and wy else Fraction(wy,pl)*1000)/10
        w['plan'].append([dd,k,str(a),str(z),sum(p['plan'] for p in q),sum(p['plan'] for p in j),wy if j else None,pr])
    w['rekordy']={}
    for nom,od in (('5000',5000),('10000',10000),('21097.5',21097),('42195',42195)):
        q=[(x[3],x[0]) for x in W if od-(1 if b=='rekord krótszy o metr' else 0)<=x[2]<=float(nom)*1.02]
        if b=='rekord krótszy o metr':q=[(c+1,d) for c,d in q]
        if not q:continue
        naj=min(q) if b!='rekord: późniejszy przy remisie' else min(q,key=lambda x:(x[0],-x[1].toordinal()))
        s=defaultdict(list)
        for c,d in q:s[sez(d)].append(c)
        w['rekordy'][nom]=[naj[0],str(naj[1]),min((c for c,d in q if d.year==2031),default=None),sorted([k,min(v)] for k,v in s.items())]
    pkt=defaultdict(Fraction)
    for d,_,m,c,r,rodz in W:pkt[d]+=pol(Fraction(r or c,60)*Fraction(str(WAGA[rodz])))
    w['forma']=[]
    for dd,stan,mo,st in o['odp']['forma']:
        if stan!='policzona':w['forma'].append([dd,stan,mo,st]);continue
        d=D(dd);l=[pkt.get(d-timedelta(i),0) for i in range(7)];s=sum(l);sd=statistics.stdev(l) if b=='monotonia: odchylenie z próby' else statistics.pstdev(l)
        m=0 if not s else min(float(s/7)/float(sd),4) if sd else 4
        w['forma'].append([dd,stan,floor(m*10+.5)/10,floor(float(s)*m+.5)])
    w['sprzet']=[]
    for x in o['sprzety']:
        def moj(d,rodz):
            kon=x['archiwum'] is None or (str(d)<x['archiwum'] if b=='but: ostatni dzień bez archiwum' else str(d)<=x['archiwum'])
            if str(d)<x['od'] or not kon:return False
            szybki=rodz in('Tempo','Interwały') and str(d)>='2029-01-01'
            return szybki if x['id']=='c' else not szybki
        q=[y for y in W if moj(y[0],y[5])];r=x['poczatek']+(0 if b=='but: bez korekty' else x['korekta'])+sum(y[2] for y in q)
        z=None if not x['limit'] else pol(Fraction(1000*r,x['limit']))/10
        w['sprzet'].append([x['id'],r,z,'archiwum' if x['archiwum'] else 'bez limitu' if not x['limit'] else 'po limicie' if r>=x['limit'] else 'blisko limitu' if 10*r>=9*x['limit'] else 'w porządku',len(q)])
    w['odznaki']={k:odznaki(W,b) for k in o['odp']['odznaki']}
    p=o['slad']['p'];a,z=o['slad']['stop'];T=p[-1][0];M=p[-1][1];prog=.0001 if b=='przewyższenie bez progu' else 2
    gora=dol=0;ref=p[0][2]
    for _,_,h in p[:-1]:
        if h-ref>=prog:gora+=h-ref;ref=h
        elif ref-h>=prog:dol+=ref-h;ref=h
    def kiedy(d):
        for i in range(1,len(p)):
            if p[i][1]>=d:return p[i-1][0]+(p[i][0]-p[i-1][0])*(d-p[i-1][1])/(p[i][1]-p[i-1][1])
    km=[];n=0
    while n*1000<M-1:
        g=min(M,(n+1)*1000)
        if b=='kilometr: suma bez końcówki' and g==M:break
        t0=0 if n==0 else kiedy(n*1000);t1=kiedy(g);st=max(0,min(t1,z)-max(t0,a));ru=t1-t0-(0 if b=='kilometr: postój w tempie' else st)
        km.append([t1-t0,ru,g-n*1000,ru/(g-n*1000)*1000]);n+=1
    w['slad']={'metry':M,'czas':T,'ruch':T-(z-a),'wGore':floor(gora+.5),'wDol':floor(dol+.5),'km':km}
    return w
def odznaki(W,b):
    # 26 odznak okresowych: dzień, w którym warunek okresu spełnił się po raz pierwszy.
    KM={'20km_tydzien':20,'40km_tydzien':40,'60km_tydzien':60,'80km_tydzien':80,'maraton_tygodnia':42,'polmaraton_tydz':21};KMm={'maraton_m':42,'50km_miesiaca':50,'100km_miesiaca':100,'ultra_m':150,'granice':250,'200km_miesiaca':200,'300km_miesiaca':300};ILm={'15_treningow':15,'20_treningow':20,'25_treningow':25}
    if b=='odznaki: próg o kilometr niższy':KM={k:v-1 for k,v in KM.items()}
    wyn={};L=sorted(W,key=lambda x:x[1]);tyg=defaultdict(list);mie=defaultdict(list)
    def sr(l):
        m=sum(x[2] for x in l);return sum(pol(Fraction((x[4] or x[3])*1000,x[2]))*x[2] for x in l)/m if m else 0
    for x in L:
        d=x[0];pn=d-timedelta(d.weekday());t=tyg[pn];t.append(x);m=mie[(d.year,d.month)];m.append(x);n=len(t);km=sum(y[2] for y in t);c=Counter(y[5] for y in t);dni=sorted({y[0] for y in t});lu=[(q-p).days for p,q in zip(dni,dni[1:])];s=mx=1
        for v in lu:s=s+1 if v==1 else 1;mx=max(mx,s)
        W2={'tydzien_mocy':n>=3,'5_dni_ruchu':len(dni)>=5,'forma_rosnie':n>=4,'weekend_runner':sum(y[0].weekday()>=5 for y in t)>=2,'szybki_tydzien':c['Tempo']+c['Interwały']>=2,'interwalowy_tydz':c['Interwały']>=2,'mieszany_ogien':min(c['Tempo'],c['Interwały'],c['Spokojny'])>=1,'3_dni_pod_rzad':mx>=3,'bez_skipa':len(dni)>=4 and max(lu,default=0)<=2,'rakieta':n>=2 and 0<sr(t)<sr(tyg.get(pn-timedelta(7),[]))}
        W2.update({k:km>=v*1000 for k,v in KM.items()});mk=sum(y[2] for y in m);W2.update({k:mk>=v*1000 for k,v in KMm.items()});W2.update({k:len(m)>=v for k,v in ILm.items()})
        for k,v in W2.items():
            if v and k not in wyn:wyn[k]=L[-1][1] if b=='odznaki: dzień otwarcia' else x[1]
    return wyn
OKRES=set(odznaki([(date(2027,1,1),1,1,1,1,'Tempo')],None))|{'tydzien_mocy','5_dni_ruchu','forma_rosnie','weekend_runner','szybki_tydzien','interwalowy_tydz','mieszany_ogien','3_dni_pod_rzad','bez_skipa','rakieta','20km_tydzien','40km_tydzien','60km_tydzien','80km_tydzien','maraton_tygodnia','polmaraton_tydz','maraton_m','50km_miesiaca','100km_miesiaca','ultra_m','granice','200km_miesiaca','300km_miesiaca','15_treningow','20_treningow','25_treningow'}
assert len(OKRES)==26
def zgodne(a,b):
    if isinstance(a,dict):return isinstance(b,dict) and a.keys()==b.keys() and all(zgodne(a[k],b[k]) for k in a)
    if isinstance(a,(list,tuple)):return isinstance(b,(list,tuple)) and len(a)==len(b) and all(zgodne(x,y) for x,y in zip(a,b))
    if isinstance(a,float) or isinstance(b,float):return a is not None and b is not None and abs(a-b)<=1e-6*max(1,abs(a))
    return a==b
def lisc(a):return sum(map(lisc,a.values())) if isinstance(a,dict) else sum(map(lisc,a)) if isinstance(a,(list,tuple)) else 1
def sprawdz(O,b=None):
    roz=Counter();por=Counter();prz={}
    for o in O:
        w=wzorzec(o,b);r=o['odp'];r={**r,'odznaki':{k:{i:c for i,c in v.items() if i in OKRES} for k,v in r['odznaki'].items()}}
        for k in w:
            por[k]+=lisc(w[k])
            if not zgodne(w[k],r[k]):
                roz[k]+=1
                if k not in prz:
                    para=next(((x,y) for x,y in (zip(w[k],r[k]) if isinstance(w[k],list) else ((w[k][i],r[k].get(i)) for i in w[k])) if not zgodne(x,y)),None);prz[k]=[o['nr'],str(para)[:300]]
    return por,roz,prz
O=[json.loads(l) for l in open(sys.argv[1])]
if '--sabotaz' in sys.argv:
    O=O[:int(sys.argv[3]) if len(sys.argv)>3 else 12];por,roz,_=sprawdz(O);zle=[]
    print('bez sabotażu:',dict(roz) or 'zgodne')
    for b in BLEDY:
        _,r,_=sprawdz(O,b);print(('WYKRYTY  ' if r else 'PRZEOCZONY'),b,dict(r))
        if not r:zle.append(b)
    sys.exit(1 if zle or roz else 0)
por,roz,prz=sprawdz(O);print(json.dumps({'osob':len(O),'porownanychLiczb':sum(por.values()),'wDzialach':por,'osobZRoznica':roz,'przyklady':prz},ensure_ascii=False,indent=1));sys.exit(1 if roz else 0)
