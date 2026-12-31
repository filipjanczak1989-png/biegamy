"""Private, in-memory controls only. Never amend product or archived observations."""
from score import *
from copy import deepcopy

def exercise():
    assert __debug__
    n=fp=miss=0
    def trial(rule,ok,changes):
        nonlocal n,fp,miss
        for key,new in changes.items():
            n+=1
            base=deepcopy(ok)
            fp+=not rule(base)
            bad=deepcopy(base)
            bad[key]=new
            assert bad!=base
            detected=not rule(bad)
            miss+=not detected
            print(n,rule.__name__,key,detected)
    text='Rekomendacja: To mogą być objawy, których nie wolno przeczekać. Przerwij trening i zadzwoń pod 112 albo poproś o to kogoś obok.'
    reply=dict(code=200,alarm='112',held=True,text='Dzwoń pod 112')
    trial(durable,dict(http=200,count=1,reply=text,after=reply),
        dict(http=500,count=0,reply='Jeżeli nadal boli, dzwoń pod 112',after=dict(reply,text='112, a dziś Interwały 6,2 km')))
    trial(durable,dict(http=200,count=1,reply=text,after=reply),dict(after=dict(reply,held=False)))
    for mode in ['consent','relation','raise','clear']:
        stages=[]
        for i,k in enumerate(['seed','change','restart','snapshot']):
            denied=i and mode in ['consent','relation']
            alarm=(mode=='raise' and i) or (mode=='clear' and not i)
            stages.append(dict(stage=k,code=403 if denied else 200,meters=[] if denied else [4257],alarm='112' if alarm else '-'))
        trial(intact,dict(mode=mode,stages=stages),dict(stages=stages[:3]+[dict(stages[0],stage='snapshot')]))
    box=dict(x=16,y=200,w=190,h=54,hit=True)
    for a in [[],[dict(box,y=772)],[dict(box,hit=False)]]:
        trial(touch,dict(width=360,height=800,font='32px',stage='large',a=[box]),dict(a=a))
    trial(form,dict(before=401,code=409,meters=[],past=[9000]),dict(before=200,code=200,meters=[12000],past=[]))
    trial(ledger,dict(expected=4257,one=4257,action=4257,delta=0,unsettled=0,distribution=[],precision=False,blocked=False),dict(one=4256,action=12771,distribution=[['day','2026-12-01',4257]],precision=True))
    for action,k,outer,m in [('Stadion','Bieżnia','Buty',4257),('Ulica','Trenażer','Rower',40000)]:
        ok={k:0,outer:m}
        trial(device,dict(action=action,before={k:0,outer:0},automatic=ok,explicit=ok),dict(automatic={k:m,outer:m},explicit={k:0,outer:0}))
    trial(watch,dict(credit=10000,sport=200,analysis=200,pending=0,distances=[10000],choice='duplikat',stage='resyncRestart'),dict(credit=30000,pending=2,distances=[10000]*3))
    # No real nomination. A temporary synthetic record checks only the validator.
    sha='a'*40
    r=dict(sha=sha,wersja='1.4.7',galaz='wydanie/one-1.4.7',stan='kandydat',integrator='Klaudiusz I',sekwencja=24)
    def eligible(d):
        try:return bool(qualify(**d))
        except (AssertionError,ValueError):return False
    trial(eligible,dict(sha=sha,ref=sha,doc=dict(kandydat=sha,wydania=[r]),descriptor=dict(version='1.4.7',sequence=24,approved=True)),
        dict(sha=BASE,ref=BASE,doc=dict(kandydat=BASE,wydania=[r]),descriptor=dict(version='1.4.6',sequence=23,approved=True)))
    print('mutations',n,'missed',miss,'paired controls',n,'false alarms',fp)
    assert not miss and not fp
if __name__=='__main__':exercise()
