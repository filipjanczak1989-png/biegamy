from pathlib import Path
import json
here=Path(__file__).resolve().parent
def read(directory,sha,suite,n):
    lines=(directory/'logs'/f'{sha}-{suite}.log').read_text().splitlines()
    assert lines[0].startswith(sha)
    rows=[json.loads(line) for line in lines if line.startswith('{')]
    m={(r['phase'],r['action']):r['ok'] for r in rows}
    assert len(m)==len(rows)==n
    return m
print('suite,phase,action,43db1d1b_II,5a907db4_II,5a907db4_III,5a907db4_III_ASR')
for suite,n in [('http',11),('ui',27)]:
    runs=[read(here.parent,'43db1d1b',suite,n),read(here.parent,'5a907db4',suite,n),read(here,'5a907db4',suite,n)]
    assert runs[0].keys()==runs[1].keys()==runs[2].keys()
    voice=read(here,'5a907db4','voice',12) if suite=='ui' else {}
    assert voice.keys()<=runs[0].keys()
    for key in runs[0]:
        print(suite,*key,*[{True:'PASS',False:'FAIL',None:'-'}[m.get(key)] for m in runs+[voice]],sep=',')
