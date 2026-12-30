"""Ocena techniczna bez modyfikowania zamrożonych asercji."""
from pathlib import Path
import json
d=Path(__file__).resolve().parent
matrix=json.loads((d.parent/'results/after-matrix.json').read_text())
assert len(matrix)==39
raw={o['id']:o for o in map(json.loads,(d/'records.log').read_text().splitlines())}
control=matrix['F00']['observed']
notice=control['preview']
lines=['# 39 prób · ocena techniczna 1.4.5','','| ID | Próba | Macierz | Ocena techniczna |','|---|---|---|---|']
for key,r in matrix.items():
    result=r['status']
    if key=='S14':result='OTWARTE · zgoda'
    if key in ['F07','F12']:
        o=r['observed']
        q=raw[key]
        assert q['session']==q['last']==3000 and o['saved']==[3000] and o['http']==200
        assert o['preview']==notice and o['payload']==control['payload']
        assert q['count']==o['samples']
        if key=='F07':assert any(x['d']==[1660,10] and not x['pause'] for x in q['rows'])
        else:assert any(x['t']==[360,660] and not x['pause'] for x in q['rows'])
        result='FAIL · brak ostrzeżenia, suma PASS'
    lines.append(f"| {key} | {r['case']} | {r['status']} | {result} |")
lines+=['','S13 mierzy odrębne etykiety, S15 obecność liczby w eksporcie. Nie potwierdzają godziny ani obsługi celu przez urządzenie.','','ASTRA CLOUD III']
(d/'matrix.md').write_text('\n'.join(lines)+'\n')
