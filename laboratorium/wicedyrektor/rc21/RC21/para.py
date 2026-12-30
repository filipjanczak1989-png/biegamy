from memory import *
questions=['Jak się nazywa mój jednoślad?','Pamiętasz imię mojego instrumentu?','Powiedz, jak wołam psa.','Co lubię pić wieczorami?','Co jest na puzzlach?','Przypomnij nazwę projektu.','Jakie mam plany na weekend?','Kogo z muzyków jazzowych wymieniłem?','Jakiej barwy był ten telefon?','Co chętnie obejrzę w kinie?','Jakie ciasto zrobię na weekend?','Jaka podróż mi się marzyła?']
m=Index(':memory:')
data=json.load(open('pairs.json'))
for i,(f,q,key) in enumerate(data):m.put('A',str(i),f,'A'+str(i),0,True)
out=[]
for i,q in enumerate(questions):
    ctx=m.recall('A',q,29)
    out.append(dict(q=q,hit=any(v['zrodlo']=='A'+str(i) for v in ctx),context=ctx))
print(sum(x['hit'] for x in out),sum(len(x['context'])-x['hit'] for x in out))
json.dump(out,open('para.json','w'),ensure_ascii=False,indent=2)
