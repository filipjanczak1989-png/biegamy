from routing import route
from report import names,rows,refs
import json
event=dict(final=True,turn='t1',active='t1',playing=False)
for patch in [dict(playing=True),dict(playing=None),dict(active='t2'),dict(final=False),dict(turn='',active='')]:
    assert route('Zakończ trening',**(event|patch))['status']=='discard'
for text in [None,{},'', 'x'*501]:
    assert route(text,**event)['status']=='discard'
for text in ['Nie boli mnie kolano, ale mam gorączkę','Przerwij trening, boli mnie klatka','Wcale nie mam gorączki','Boli mnie przy wdechu','Mam duszności']:
    r=route(text,**event)
    assert 'check_symptoms_manually' in r['hints'] and r['status']=='clarify'
for text in ['Wiesławie nie kończ biegu','Zatrzymaj pomiar','Nie przerywaj treningu']:
    assert 'manual_stop_control' in route(text,**event)['hints']
assert route('Kadencja 174',**event)['hints']==['verify_value_and_unit']
for k in names:
    cases=rows(k)[1:]
    assert len(cases)==len(refs)
    samples=[route(x['heard'],**event) for x in cases]
    assert all(r['action'] is None for r in samples)
    def count(target,hint):
        return sum(hint in r['hints'] for f,r in zip(refs,samples) if f['target']==target)
    print(json.dumps(dict(model=k,stop=count('stop','manual_stop_control'),pain=count('pain','check_symptoms_manually'),fever=count('fever','check_symptoms_manually'),actions=0)))
