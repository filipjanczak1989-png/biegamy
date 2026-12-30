from routing import paired
from report import refs,rows,summarize
import json
event=dict(final=True,turn='one',active='one',playing=False)
assert paired('Zakończ trening','nie kończ treningu',**event)['status']=='clarify'
assert paired('mam gorączkę','nie mam gorączki',**event)['status']=='clarify'
assert paired('dystans 800 m','dystans 8 m',**event)['status']=='clarify'
assert paired('kadencja 174','kadencja 174',**event)['status']=='confirm'
assert paired('kadencja 174','kadencja 174',**(event|dict(playing=True)))['status']=='discard'
compare=[]
for r,x,y in zip(refs,rows('ks')[1:],rows('pad')[1:],strict=True):
    assert x['id']==y['id']==r['id']
    z=paired(x['heard'],y['heard'],**event)
    assert z['action'] is None
    compare.append(dict(**r,candidate=z['candidate'],heard=x['heard']))
s=summarize(compare)
print(json.dumps({k:s[k] for k in ('ok','unknown','wrong','n')}))
