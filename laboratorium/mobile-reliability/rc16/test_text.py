from interpret import review
import json
from pathlib import Path
rows=json.loads(Path('results/labels.json').read_text())
assert len(rows)==len(set(x['text'] for x in rows))==216
for x in rows:
    a=review(x['text'])
    assert a['candidate']==x['target'] and a['action'] is None,(x,a)
for text in ['nie','Nie wiem czy zakończyć trening','zakończ bieg?','nie nie przerywaj treningu','nie mam gorączki ale boli mnie kolano','tempo 4:65','przerwij trening i zapisz','nie mam','dystans 1,5 km','boli mnie','zakończ bieg nie','czy mam gorączkę','kadencja 174 180','jeszcze -800 m','gorączka?','nie boli mnie kolano i mam gorączkę','nie zatrzymaj trening','tempo 4:5','dystans 500','zatrzymaj trening albo biegnij dalej']:
    assert review(text)['status']=='clarify',text
for kw in [dict(complete=False),dict(current=False),dict(playing=True)]:
    assert review('Zakończ trening',**kw)['status']=='discard'
print('PASS 216 reference texts, 20 ambiguous or unsupported, 3 discarded events')
