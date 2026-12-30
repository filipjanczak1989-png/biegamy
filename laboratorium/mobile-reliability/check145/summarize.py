"""Generate the matrix only from complete evidence. Never convert missing observations to PASS."""
import sys,json,re,hashlib
from pathlib import Path
from collections import Counter
D=Path('results')
mode=sys.argv[1]
meta=json.loads((D/f'{mode}.json').read_text())
cases={}
for suite,prefix,count in [('sync','S',24),('fit','F',15)]:
    log=(D/f'{mode}-{suite}.log').read_text()
    obs=[json.loads(line[4:]) for line in log.splitlines() if line.startswith('OBS ')]
    marks={key:(sign,name) for sign,key,name in re.findall(r'^([✔✖]) ([SF]\d\d) (.+?) \([\d.]+ms\)',log,re.M)}
    assert len(obs)==len(marks)==count,(suite,len(obs),len(marks))
    for o in obs:
        key=o['id']
        assert key not in cases and key.startswith(prefix)
        sign,name=marks[key]
        status='PASS' if sign=='✔' else 'FAIL'
        if prefix=='F':
            assert hashlib.sha256(Path('fixtures',key+'.fit').read_bytes()).hexdigest()==o['sha']
            if key in ['F07','F12'] and status=='PASS':status='REVIEW'
        cases[key]=dict(case=name,status=status,observed=o)
    assert bool(meta['exitCodes'][suite])==any(v[0]=='✖' for v in marks.values())
pwa=(D/f'{mode}-pwa.log').read_text()
assert 'BUILD '+meta['sha'] in pwa and 'OK  po zamknięciu' in pwa and meta['exitCodes']['pwa']==0
rev=json.loads(re.search(r'^WYDANIA (.*)$',pwa,re.M)[1])
assert [x[0] for x in rev.values()]==(['1.4.3','1.4.4','1.4.3'] if mode=='before' else ['1.4.4','1.4.5','1.4.4'])
assert list(rev.values())[-1][-1] is True
prior=json.loads((D/'before-matrix.json').read_text()) if mode=='after' else {}
out=['# '+mode.upper()+' · '+meta['sha'],'','| ID | Próba | Ocena | Poprzednio |','|---|---|---|---|']
for k,r in cases.items():
    out.append('| '+' | '.join([k,r['case'],r['status'],prior.get(k,{}).get('status','—')])+' |')
out+=['','## PWA · dwa profile Chromium','', ' → '.join(e[0]+' ('+str(e[2])+')' for e in rev.values()),'','F07 i F12 wymagają oceny ostrzeżenia o jakości próbek. Statusy dotyczą warunków laboratoryjnych. Brak potwierdzenia producenta i fizycznego zegarka.','','ASTRA CLOUD III — NEVER LOSE A RUN II']
(D/f'{mode}-matrix.json').write_text(json.dumps(cases,ensure_ascii=False,indent=2)+'\n')
(D/f'{mode}.md').write_text('\n'.join(out)+'\n')
print(Counter(r['status'] for r in cases.values()))
